import Foundation

/// The rule for which addresses the live check may ask: plain http to a name ending in .local, or to a
/// number in the home-network ranges. It matches isHomeUrl in flightscnr-companion/core.js; change both together.
enum HomeNetwork {
    static func isPrivateIP(_ host: String) -> Bool {
        let parts = host.split(separator: ".", omittingEmptySubsequences: false)
        guard parts.count == 4 else { return false }
        var p: [Int] = []
        for s in parts {
            guard !s.isEmpty, s.count <= 3, s.allSatisfy({ $0.isASCII && $0.isNumber }), let n = Int(s), n <= 255 else { return false }
            p.append(n)
        }
        return p[0] == 10 || (p[0] == 172 && (16...31).contains(p[1])) || (p[0] == 192 && p[1] == 168) || (p[0] == 169 && p[1] == 254)
    }

    static func isHomeURL(_ text: String) -> Bool {
        guard text.range(of: #"^http://[a-z0-9.-]+(:\d{1,5})?(/\S*)?$"#, options: .regularExpression) != nil,
              let url = URL(string: text), url.scheme == "http", url.user == nil, let host = url.host else { return false }
        if host.range(of: #"^\d{1,3}(\.\d{1,3}){3}$"#, options: .regularExpression) != nil { return isPrivateIP(host) }
        return host.range(of: #"^[a-z0-9-]+\.local$"#, options: .regularExpression) != nil
    }
}

/// What one live check found.
struct ProbeResult {
    var ok = false
    var status = 0
    var ms = 0
    var body = ""

    /// The reply handed back to the screen, as JSON text.
    var json: String {
        let obj: [String: Any] = ["ok": ok, "status": status, "ms": ms, "body": body]
        let data = (try? JSONSerialization.data(withJSONObject: obj)) ?? Data("{}".utf8)
        return String(data: data, encoding: .utf8) ?? "{}"
    }
}

/// Asks the Pi for one page and times the reply. Nothing is sent but the request itself; no cookies, nothing kept.
enum Probe {
    static let session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 8
        c.timeoutIntervalForResource = 10
        c.waitsForConnectivity = false
        c.requestCachePolicy = .reloadIgnoringLocalCacheData
        return URLSession(configuration: c)
    }()

    static func run(_ text: String, done: @escaping (ProbeResult) -> Void) {
        guard HomeNetwork.isHomeURL(text), let url = URL(string: text) else { return done(ProbeResult()) }
        let started = Date()
        session.dataTask(with: url) { data, response, _ in
            var r = ProbeResult()
            r.ms = Int(Date().timeIntervalSince(started) * 1000)
            if let http = response as? HTTPURLResponse {
                r.status = http.statusCode
                r.ok = (200..<400).contains(http.statusCode)
                // Only the first part of the reply is passed on; the counter page is small.
                if let data = data { r.body = String(decoding: data.prefix(20_000), as: UTF8.self) }
            }
            DispatchQueue.main.async { done(r) }
        }.resume()
    }
}
