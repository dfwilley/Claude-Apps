import SwiftUI
import WebKit

/// The Desert Season Cards screens, bundled inside the app. They are the same files as the web version
/// (the desert-season folder), so a change there changes the iPhone app too. The iPhone side shows them,
/// answers their "OK" boxes, and opens the phone's Share sheet for "Share this card". Nothing is loaded
/// from the internet; the source links open in Safari.
struct CardsView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CardsController { CardsController() }
    func updateUIViewController(_ vc: CardsController, context: Context) {}
}

final class CardsController: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        let paper = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 28/255, green: 22/255, blue: 18/255, alpha: 1) : UIColor(red: 246/255, green: 239/255, blue: 228/255, alpha: 1) }
        view.backgroundColor = paper
        let cfg = WKWebViewConfiguration()
        var start = "(function mark(){ var d = document.documentElement; if (d) d.classList.add('in-app'); else document.addEventListener('DOMContentLoaded', mark); })();"
        if ProcessInfo.processInfo.arguments.contains("-resetForUITest") { start = "localStorage.clear();" + start }
        cfg.userContentController.addUserScript(WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(self, name: "share")
        let dir = Bundle.main.url(forResource: "desert-season", withExtension: nil)!
        cfg.setURLSchemeHandler(SchemeHandler(bundleDir: dir), forURLScheme: SchemeHandler.scheme)
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.accessibilityIdentifier = "cardsWeb"
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "\(SchemeHandler.scheme)://app/index.html")!))
    }

    /// "Share this card": the screen sends the card as plain text, and the phone's Share sheet takes it from there.
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "share", let text = message.body as? String else { return }
        let sheet = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 120, width: 1, height: 1)
        present(sheet, animated: true)
    }

    // Only the app's own screens open inside the app. A web link (the sources) opens in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let s = url.scheme ?? ""
        if s == SchemeHandler.scheme || s == "about" || s == "data" { return decisionHandler(.allow) }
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
