import SwiftUI
import WebKit

@main
struct ProfileScanApp: App {
    var body: some Scene {
        WindowGroup {
            ScanView()
                .ignoresSafeArea()
        }
    }
}

/// The Profile Scan screens, bundled inside the app. They are the same files as the web version (the profile-scan
/// folder), so a change there changes the iPhone app too. The iPhone side shows them, answers their alerts, and
/// hands a finished DXF to the Share sheet (Save to Files, AirDrop, Mail...). The photo is worked on in the web view
/// on the phone; nothing is loaded from or sent to the internet.
struct ScanView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> ScanController { ScanController() }
    func updateUIViewController(_ vc: ScanController, context: Context) {}
}

final class ScanController: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        let paper = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 18/255, green: 26/255, blue: 43/255, alpha: 1) : UIColor(red: 246/255, green: 242/255, blue: 234/255, alpha: 1) }
        view.backgroundColor = paper
        let cfg = WKWebViewConfiguration()
        var start = "(function mark(){ var d = document.documentElement; if (d) d.classList.add('in-app'); else document.addEventListener('DOMContentLoaded', mark); })();"
        start = "window.PS_APP = {version: \"\(Self.appVersion)\", build: \"\(Self.buildNumber)\"};" + start
        if ProcessInfo.processInfo.arguments.contains("-resetForUITest") { start = "try { localStorage.clear(); } catch (e) {}" + start }
        cfg.userContentController.addUserScript(WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(WeakHandler(self), name: "profilescan")
        let dir = Bundle.main.url(forResource: "profile-scan", withExtension: nil)!
        cfg.setURLSchemeHandler(SchemeHandler(bundleDir: dir), forURLScheme: SchemeHandler.scheme)
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.accessibilityIdentifier = "scanWeb"
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "\(SchemeHandler.scheme)://app/index.html")!))
    }

    // MARK: Messages from the screens
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let cmd = m["cmd"] as? String, let id = m["id"] as? Int else { return }
        switch cmd {
        case "share":
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(Self.safeName((m["name"] as? String) ?? ""))
            do {
                try ((m["text"] as? String) ?? "").write(to: url, atomically: true, encoding: .utf8)
                let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                sheet.popoverPresentationController?.sourceView = view
                sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
                present(sheet, animated: true)
                reply(id, true)
            } catch { reply(id, false) }
        default:
            reply(id, false)
        }
    }
    /// The version and build shown on the About page; the build is the GitHub build number, set by the workflow.
    static var appVersion: String { (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "").filter { $0.isNumber || $0 == "." } }
    static var buildNumber: String { (Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "").filter { $0.isNumber || $0 == "." } }

    /// A plain file name ending in .dxf: letters, digits, spaces, dots, dashes and underscores only.
    static func safeName(_ raw: String) -> String {
        let allowed = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: " ._-"))
        var base = String(raw.unicodeScalars.filter { allowed.contains($0) }).trimmingCharacters(in: .whitespaces)
        if base.lowercased().hasSuffix(".dxf") { base = String(base.dropLast(4)) }
        if base.isEmpty || base.hasPrefix(".") { base = "Profile Scan" }
        return base + ".dxf"
    }
    private func reply(_ id: Int, _ ok: Bool) {
        web.evaluateJavaScript("window.__psReply && window.__psReply(\(id), \(ok ? "true" : "false"))")
    }

    // Only the app's own screens open inside the app.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let s = url.scheme ?? ""
        if s == SchemeHandler.scheme || s == "blob" || s == "about" || s == "data" { return decisionHandler(.allow) }
        if s == "https" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() }); present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) }); present(a, animated: true)
    }
}

/// Avoids a retain cycle between the web view and its message handler.
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ uc: WKUserContentController, didReceive m: WKScriptMessage) { target?.userContentController(uc, didReceive: m) }
}
