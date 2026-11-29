import Foundation
import Network

// A tiny web server on the home Wi-Fi, the same one the Fire TV version had. A phone opens its page
// (travel-map/phone.html), picks KML or KMZ files, and they are handed to the map. It answers only with
// the code shown on the TV, and only on the local network.
final class PhoneServer: @unchecked Sendable {
    private static let maxBytes = 40 * 1024 * 1024
    private let token: String
    private let deliver: (String) -> Void
    private let queue = DispatchQueue(label: "phone-server")
    private var listener: NWListener?
    private(set) var port: UInt16?
    var onReady: ((UInt16) -> Void)?
    /// What's on the map, as JSON, for the phone page's list.
    var state = Data("{}".utf8)

    init(token: String, deliver: @escaping (String) -> Void) {
        self.token = token
        self.deliver = deliver
    }

    func start(port p: UInt16 = 8765) {
        guard p < 8775, let nwPort = NWEndpoint.Port(rawValue: p), let l = try? NWListener(using: .tcp, on: nwPort) else {
            if p < 8775 { start(port: p + 1) }
            return
        }
        l.newConnectionHandler = { [weak self] c in self?.accept(c) }
        l.stateUpdateHandler = { [weak self] st in
            guard let self else { return }
            switch st {
            case .ready: self.port = p; self.onReady?(p)
            case .failed: l.cancel(); self.listener = nil; self.start(port: p + 1)
            default: break
            }
        }
        l.start(queue: queue)
        listener = l
    }

    // ---------- one request ----------
    private func accept(_ c: NWConnection) {
        c.start(queue: queue)
        read(c, buffer: Data())
    }

    private func read(_ c: NWConnection, buffer: Data) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 1 << 20) { [weak self] chunk, _, done, error in
            guard let self else { return }
            var buf = buffer
            if let chunk { buf.append(chunk) }
            if let end = buf.range(of: Data("\r\n\r\n".utf8)) {
                let head = String(decoding: buf[..<end.lowerBound], as: UTF8.self)
                let length = Self.contentLength(head)
                if length > Self.maxBytes { return self.reply(c, json: #"{"ok":false,"error":"That file is too big (over 40 MB)."}"#) }
                let body = buf[end.upperBound...]
                if body.count >= length { return self.respond(c, head: head, body: Data(body.prefix(length))) }
            }
            if done || error != nil || buf.count > Self.maxBytes + 65536 { c.cancel(); return }
            self.read(c, buffer: buf)
        }
    }

    private static func contentLength(_ head: String) -> Int {
        for line in head.split(separator: "\r\n") {
            let parts = line.split(separator: ":", maxSplits: 1)
            if parts.count == 2, parts[0].trimmingCharacters(in: .whitespaces).lowercased() == "content-length" {
                return Int(parts[1].trimmingCharacters(in: .whitespaces)) ?? 0
            }
        }
        return 0
    }

    private func respond(_ c: NWConnection, head: String, body: Data) {
        let first = head.split(separator: "\r\n").first.map(String.init) ?? ""
        let parts = first.split(separator: " ").map(String.init)
        guard parts.count >= 2 else { c.cancel(); return }
        let method = parts[0]
        let comps = URLComponents(string: "http://tv" + parts[1])
        let path = comps?.path ?? "/"
        let query = Dictionary((comps?.queryItems ?? []).map { ($0.name, $0.value ?? "") }, uniquingKeysWith: { a, _ in a })

        if method == "GET" && (path == "/" || path == "/index.html") {
            let page = Bundle.main.url(forResource: "phone", withExtension: "html").flatMap { try? Data(contentsOf: $0) } ?? Data()
            return send(c, code: 200, type: "text/html; charset=utf-8", body: page)
        }
        guard query["k"] == token else {
            return send(c, code: 403, type: "text/plain; charset=utf-8", body: Data("Open the address shown on the TV.".utf8))
        }
        if method == "GET" && path == "/state" { return send(c, code: 200, type: "application/json; charset=utf-8", body: state) }
        guard method == "POST" else { return send(c, code: 404, type: "text/plain", body: Data()) }

        switch path {
        case "/upload":
            let text: String?
            if body.count > 1 && body[body.startIndex] == 0x50 && body[body.startIndex + 1] == 0x4B { text = KMZ.kml(from: body) }
            else { text = String(data: body, encoding: .utf8) ?? String(data: body, encoding: .isoLatin1) }
            guard let text else { return reply(c, json: #"{"ok":false,"error":"That KMZ file has no KML inside, or it is damaged."}"#) }
            let msg: [String: Any] = ["type": "kml", "name": query["name"] ?? "", "text": text]
            if let j = try? JSONSerialization.data(withJSONObject: msg) { deliver(String(decoding: j, as: UTF8.self)) }
            reply(c, json: #"{"ok":true}"#)
        case "/place", "/action":
            guard var o = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any] else { return reply(c, json: #"{"ok":false}"#) }
            if path == "/place" { o["type"] = "place" }
            let type = o["type"] as? String ?? ""
            if ["place", "toggle", "delete"].contains(type), let j = try? JSONSerialization.data(withJSONObject: o) {
                deliver(String(decoding: j, as: UTF8.self))
            }
            reply(c, json: #"{"ok":true}"#)
        default:
            send(c, code: 404, type: "text/plain", body: Data())
        }
    }

    private func reply(_ c: NWConnection, json: String) {
        send(c, code: 200, type: "application/json; charset=utf-8", body: Data(json.utf8))
    }

    private func send(_ c: NWConnection, code: Int, type: String, body: Data) {
        let status = code == 200 ? "OK" : code == 403 ? "Forbidden" : "Not Found"
        var out = Data("HTTP/1.1 \(code) \(status)\r\nContent-Type: \(type)\r\nContent-Length: \(body.count)\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n".utf8)
        out.append(body)
        c.send(content: out, completion: .contentProcessed { _ in c.cancel() })
    }
}

// The Apple TV's address on the home network, such as 192.168.1.23.
enum LocalNet {
    static func address() -> String? {
        var list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0, let first = list else { return nil }
        defer { freeifaddrs(list) }
        var best: String?
        for p in sequence(first: first, next: { $0.pointee.ifa_next }) {
            let i = p.pointee
            guard let sa = i.ifa_addr, sa.pointee.sa_family == UInt8(AF_INET), (i.ifa_flags & UInt32(IFF_LOOPBACK)) == 0,
                  (i.ifa_flags & UInt32(IFF_UP)) != 0 else { continue }
            var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard getnameinfo(sa, socklen_t(sa.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST) == 0 else { continue }
            let ip = String(cString: host), name = String(cString: i.ifa_name)
            if ip.hasPrefix("169.254.") { continue }
            if name == "en0" || name == "en1" { return ip }   // Ethernet or Wi-Fi
            if best == nil { best = ip }
        }
        return best
    }
}
