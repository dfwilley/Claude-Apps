import Foundation
import WebKit
import UniformTypeIdentifiers

/// Serves the app's screens from inside the app (desertbloom://app/...) and your plant photos from the app's folder
/// (desertbloom://app/_files/photos/...). Nothing is loaded from the internet.
final class SchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "desertbloom"
    let bundleDir: URL
    init(bundleDir: URL) { self.bundleDir = bundleDir }

    static func mime(for ext: String) -> String {
        switch ext.lowercased() {
        case "js", "mjs": return "text/javascript"
        case "css": return "text/css"
        case "html": return "text/html"
        case "svg": return "image/svg+xml"
        case "webmanifest", "json": return "application/json"
        default: return UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return fail(task, 400) }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let rel = String(path.dropFirst())
        let fileURL: URL?
        if rel.hasPrefix("_files/") {
            let rest = rel.dropFirst("_files/".count)
            let parts = rest.split(separator: "/")
            if parts.count == 2, parts[0] == "photos", parts[1].hasSuffix(".jpg") {
                fileURL = Library.photoURL(String(parts[1].dropLast(4)).removingPercentEncoding ?? "")
            } else { fileURL = nil }
        } else {
            let candidate = bundleDir.appendingPathComponent(rel).standardizedFileURL
            fileURL = candidate.path.hasPrefix(bundleDir.standardizedFileURL.path) ? candidate : nil
        }
        guard let f = fileURL, let data = try? Data(contentsOf: f) else { return fail(task, 404) }
        let mime = Self.mime(for: f.pathExtension)
        let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                   headerFields: ["Content-Type": mime, "Content-Length": "\(data.count)", "Cache-Control": "no-cache"])!
        task.didReceive(resp); task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
    private func fail(_ task: WKURLSchemeTask, _ code: Int) {
        let resp = HTTPURLResponse(url: task.request.url ?? URL(string: "desertbloom://app/")!, statusCode: code, httpVersion: "HTTP/1.1", headerFields: nil)!
        task.didReceive(resp); task.didReceive(Data()); task.didFinish()
    }
}
