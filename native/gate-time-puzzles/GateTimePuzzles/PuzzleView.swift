import SwiftUI
import WebKit

/// The Gate Time Puzzles screens, bundled inside the app. They are the same files as the web version
/// (the gate-time-puzzles folder), so a change there changes the iPhone app too. The iPhone side only
/// shows them and answers their "Are you sure?" questions. Nothing is loaded from the internet.
struct PuzzleView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> PuzzleController { PuzzleController() }
    func updateUIViewController(_ vc: PuzzleController, context: Context) {}
}

final class PuzzleController: UIViewController, WKUIDelegate, WKNavigationDelegate {
    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        let paper = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 14/255, green: 21/255, blue: 32/255, alpha: 1) : UIColor(red: 244/255, green: 241/255, blue: 234/255, alpha: 1) }
        view.backgroundColor = paper
        let cfg = WKWebViewConfiguration()
        // Tells the screens they are inside the app, so the "Add to Home Screen" tip is left out.
        var start = "(function mark(){ var d = document.documentElement; if (d) d.classList.add('in-app'); else document.addEventListener('DOMContentLoaded', mark); })();"
        // The screenshot test starts from a clean slate each time.
        if ProcessInfo.processInfo.arguments.contains("-resetForUITest") { start = "localStorage.clear();" + start }
        cfg.userContentController.addUserScript(WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let dir = Bundle.main.url(forResource: "gate-time-puzzles", withExtension: nil)!
        cfg.setURLSchemeHandler(SchemeHandler(bundleDir: dir), forURLScheme: SchemeHandler.scheme)
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.accessibilityIdentifier = "puzzleWeb"
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "\(SchemeHandler.scheme)://app/index.html")!))
    }

    // Only the app's own screens open inside the app. A web link would open in the phone's browser.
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
