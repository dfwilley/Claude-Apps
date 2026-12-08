import SwiftUI
import WebKit

/// The Flight SCNR Companion screens, bundled inside the app. They are the same files as the web version
/// (the flightscnr-companion folder), so a change there changes the iPhone app too. The iPhone side shows
/// them, copies commands to the clipboard, and does the one thing a web page is not allowed to do: ask the
/// Pi on the home Wi-Fi whether it is awake. Links (the Pi's own pages and the project's wiki) open in Safari.
struct CompanionView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CompanionController { CompanionController() }
    func updateUIViewController(_ vc: CompanionController, context: Context) {}
}

final class CompanionController: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        let paper = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 11/255, green: 17/255, blue: 14/255, alpha: 1) : UIColor(red: 238/255, green: 243/255, blue: 239/255, alpha: 1) }
        view.backgroundColor = paper
        let cfg = WKWebViewConfiguration()
        var start = "(function mark(){ var d = document.documentElement; if (d) d.classList.add('in-app'); else document.addEventListener('DOMContentLoaded', mark); })();"
        if ProcessInfo.processInfo.arguments.contains("-resetForUITest") { start = "localStorage.clear();" + start }
        cfg.userContentController.addUserScript(WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(self, name: "probe")
        cfg.userContentController.add(self, name: "copy")
        let dir = Bundle.main.url(forResource: "flightscnr-companion", withExtension: nil)!
        cfg.setURLSchemeHandler(SchemeHandler(bundleDir: dir), forURLScheme: SchemeHandler.scheme)
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.accessibilityIdentifier = "companionWeb"
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "\(SchemeHandler.scheme)://app/index.html")!))
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        // Only the app's own screens may ask.
        guard message.frameInfo.isMainFrame else { return }
        if message.name == "copy", let text = message.body as? String {
            UIPasteboard.general.string = text
            return
        }
        // The live check: {id, url}. The answer goes back to window.FSCNative.done(id, result).
        guard message.name == "probe", let body = message.body as? [String: Any],
              let id = body["id"] as? String, id.range(of: "^c[0-9]+$", options: .regularExpression) != nil,
              let url = body["url"] as? String else { return }
        // During the automatic screenshot test there is no Pi to ask, so answer "no reply" straight away.
        if ProcessInfo.processInfo.arguments.contains("-resetForUITest") {
            web.evaluateJavaScript("window.FSCNative && window.FSCNative.done('\(id)', \(ProbeResult().json));", completionHandler: nil)
            return
        }
        Probe.run(url) { [weak self] result in
            self?.web.evaluateJavaScript("window.FSCNative && window.FSCNative.done('\(id)', \(result.json));", completionHandler: nil)
        }
    }

    // Only the app's own screens open inside the app. Any other link opens in Safari: the project's pages
    // (https) and the Pi's own pages on the home network (plain http, which is all the Pi offers).
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let s = url.scheme ?? ""
        if s == SchemeHandler.scheme || s == "about" || s == "data" { return decisionHandler(.allow) }
        if s == "https" || (s == "http" && HomeNetwork.isHomeURL(url.absoluteString)) { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }
    // Links marked to open in a new window come here; send them the same way.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, let s = url.scheme, s == "https" || (s == "http" && HomeNetwork.isHomeURL(url.absoluteString)) { UIApplication.shared.open(url) }
        return nil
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
