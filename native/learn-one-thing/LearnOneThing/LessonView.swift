import SwiftUI
import WebKit

/// The Learn One Thing Tonight screens, bundled inside the app. They are the same files as the web version
/// (the learn-one-thing folder), so a change there changes the iPhone app too. The iPhone side shows them,
/// answers their "Are you sure?" questions, sets the evening reminder and opens the Share sheet for backups.
/// Nothing is loaded from the internet.
struct LessonView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> LessonController { LessonController() }
    func updateUIViewController(_ vc: LessonController, context: Context) {}
}

final class LessonController: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        let paper = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 18/255, green: 26/255, blue: 43/255, alpha: 1) : UIColor(red: 245/255, green: 240/255, blue: 230/255, alpha: 1) }
        view.backgroundColor = paper
        let cfg = WKWebViewConfiguration()
        // Tells the screens they are inside the app, so the "Add to Home Screen" tip is left out.
        var start = "(function mark(){ var d = document.documentElement; if (d) d.classList.add('in-app'); else document.addEventListener('DOMContentLoaded', mark); })();"
        // The screenshot test starts from a clean slate each time.
        if ProcessInfo.processInfo.arguments.contains("-resetForUITest") { start = "localStorage.clear();" + start }
        cfg.userContentController.addUserScript(WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(WeakHandler(self), name: "lot")
        let dir = Bundle.main.url(forResource: "learn-one-thing", withExtension: nil)!
        cfg.setURLSchemeHandler(SchemeHandler(bundleDir: dir), forURLScheme: SchemeHandler.scheme)
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.accessibilityIdentifier = "lessonWeb"
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "\(SchemeHandler.scheme)://app/index.html")!))
    }

    // MARK: Messages from the screens
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let cmd = m["cmd"] as? String, let id = m["id"] as? Int else { return }
        switch cmd {
        case "remind":
            Reminder.set(on: (m["on"] as? Bool) ?? false, hour: (m["hour"] as? Int) ?? 19, minute: (m["minute"] as? Int) ?? 30) { ok in self.reply(id, ok) }
        case "share":
            let name = ((m["name"] as? String) ?? "learn-one-thing-backup.json").replacingOccurrences(of: "/", with: "-")
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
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
    private func reply(_ id: Int, _ ok: Bool) {
        web.evaluateJavaScript("window.__lotReply && window.__lotReply(\(id), \(ok ? "true" : "false"))")
    }

    // Only the app's own screens open inside the app; the calendar files are for the web version.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let s = url.scheme ?? ""
        if s == SchemeHandler.scheme || s == "blob" || s == "about" || s == "data" { return decisionHandler(.allow) }
        if s == "https" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    // The screens' "OK" and "Are you sure?" boxes.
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
