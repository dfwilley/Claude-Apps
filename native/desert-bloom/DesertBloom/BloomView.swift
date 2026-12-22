import SwiftUI
import WebKit
import CoreLocation
import MapKit

/// The Sonora Blooms screens, bundled inside the app. They are the same files as the web version (the desert-bloom
/// folder), so a change there changes the iPhone app too. The iPhone side adds what a web page can't do well:
/// keeping the log and photos as files in the app's own folder, the phone's location, and the share sheet.
struct BloomView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> BloomController { BloomController() }
    func updateUIViewController(_ vc: BloomController, context: Context) {}
}

final class BloomController: UIViewController, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate, CLLocationManagerDelegate {
    private var web: WKWebView!
    private let locator = CLLocationManager()
    private var locationReplies: [Int] = []

    override func viewDidLoad() {
        super.viewDidLoad()
        let args = ProcessInfo.processInfo.arguments
        // The screenshot test works in a scratch folder so it never touches a real log.
        if args.contains("-resetForUITest") { Library.rootOverride = FileManager.default.temporaryDirectory.appendingPathComponent("bloom-uitest-\(UUID().uuidString)") }
        let paper = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 23/255, green: 19/255, blue: 15/255, alpha: 1) : UIColor(red: 246/255, green: 240/255, blue: 228/255, alpha: 1) }
        view.backgroundColor = paper
        let cfg = WKWebViewConfiguration()
        // Tells the screens they are inside the app, so the "Add to Home Screen" tip is left out.
        var start = "(function mark(){ var d = document.documentElement; if (d) d.classList.add('in-app'); else document.addEventListener('DOMContentLoaded', mark); })();"
        if args.contains("-demoForUITest") { start = "window.__bloomDemo = true;" + start }
        // The build number, shown under About so the owner can tell which build is on a device.
        let build = (Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "").filter { $0.isNumber || $0 == "." }
        if !build.isEmpty { start = "window.__bloomBuild = '\(build)';" + start }
        cfg.userContentController.addUserScript(WKUserScript(source: start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(WeakHandler(self), name: "desertbloom")
        let dir = Bundle.main.url(forResource: "desert-bloom", withExtension: nil)!
        cfg.setURLSchemeHandler(SchemeHandler(bundleDir: dir), forURLScheme: SchemeHandler.scheme)
        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.accessibilityIdentifier = "bloomWeb"
        view.addSubview(web)
        locator.delegate = self
        locator.desiredAccuracy = kCLLocationAccuracyBest
        web.load(URLRequest(url: URL(string: "\(SchemeHandler.scheme)://app/index.html")!))
    }

    // Only the app's own screens open inside the app. A web link (Maps, the sources) opens outside it.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let s = url.scheme ?? ""
        if s == SchemeHandler.scheme || s == "blob" || s == "about" || s == "data" { return decisionHandler(.allow) }
        if s == "https" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }
    // A link that asks for a new window (the sources, Open in Maps) also opens outside the app.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, url.scheme == "https" { UIApplication.shared.open(url) }
        return nil
    }

    // MARK: Messages from the screens
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let cmd = m["cmd"] as? String, let id = m["id"] as? Int else { return }
        switch cmd {
        case "readDB":
            reply(id, value: Library.readDB())
        case "writeDB":
            guard let json = m["json"] as? String else { return replyError(id, "Nothing to save") }
            DispatchQueue.global(qos: .userInitiated).async {
                do { try Library.writeDB(json); self.reply(id, value: true) } catch { self.replyError(id, error.localizedDescription) }
            }
        case "readCache":
            reply(id, value: Library.readCache())
        case "writeCache":
            guard let json = m["json"] as? String else { return replyError(id, "Nothing to save") }
            DispatchQueue.global(qos: .utility).async {
                do { try Library.writeCache(json); self.reply(id, value: true) } catch { self.replyError(id, error.localizedDescription) }
            }
        case "putPhoto":
            guard let pid = m["photoId"] as? String, let b64 = m["base64"] as? String, let data = Data(base64Encoded: b64) else { return replyError(id, "Bad photo") }
            DispatchQueue.global(qos: .userInitiated).async {
                do { try Library.putPhoto(pid, data: data); self.reply(id, value: true) } catch { self.replyError(id, error.localizedDescription) }
            }
        case "deletePhoto":
            if let pid = m["photoId"] as? String { Library.deletePhoto(pid) }
            reply(id, value: true)
        case "share":
            guard let name = m["name"] as? String, let b64 = m["base64"] as? String, let data = Data(base64Encoded: b64) else { return replyError(id, "Nothing to share") }
            let safe = name.replacingOccurrences(of: "/", with: "-")
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
            do { try data.write(to: url, options: .atomic) } catch { return replyError(id, error.localizedDescription) }
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 80, width: 1, height: 1)
            sheet.completionWithItemsHandler = { _, _, _, _ in self.reply(id, value: true) }
            present(sheet, animated: true)
        case "location":
            locationReplies.append(id)
            switch locator.authorizationStatus {
            case .notDetermined: locator.requestWhenInUseAuthorization()   // the answer arrives in locationManagerDidChangeAuthorization
            case .denied, .restricted: failLocation("Location is turned off for Sonora Blooms. Turn it on in Settings, or just type the place.")
            default: locator.requestLocation()
            }
        case "notify":
            // Reminders for monitored plants: the whole set each time.
            let items = (m["items"] as? [[String: Any]]) ?? []
            Reminders.shared.replace(with: items) { allowed in self.reply(id, value: ["allowed": allowed]) }
        case "notifyTest":
            Reminders.shared.test((m["item"] as? [String: Any]) ?? [:]) { allowed in self.reply(id, value: ["allowed": allowed]) }
        case "pendingOpen":
            // The screens are up: from now on a tapped reminder opens its plant straight away.
            Reminders.shared.open = { [weak self] find in self?.web.evaluateJavaScript("window.__bloomOpenFind && window.__bloomOpenFind('\(find)')") }
            reply(id, value: Reminders.shared.takePending())
        case "map":
            // The map inside the app: every find as a pin showing its photo, or one pin to drag to a better spot.
            guard let list = m["pins"] as? [[String: Any]] else { return replyError(id, "Nothing to show on the map") }
            let pins: [PlantPin] = list.compactMap { p in
                guard let pid = p["id"] as? String, let lat = p["lat"] as? Double, let lon = p["lon"] as? Double, abs(lat) <= 90, abs(lon) <= 180 else { return nil }
                var photo: UIImage?
                if let name = p["photoId"] as? String, let url = Library.photoURL(name) { photo = UIImage(contentsOfFile: url.path) }
                else if let b64 = p["photoData"] as? String, let data = Data(base64Encoded: b64) { photo = UIImage(data: data) }
                return PlantPin(id: pid, name: (p["name"] as? String) ?? "", lat: lat, lon: lon, photo: photo)
            }
            guard !pins.isEmpty else { return replyError(id, "No plant here has a saved spot yet.") }
            var start: MKCoordinateRegion?
            if let span = m["span"] as? Double, span > 0, let first = pins.first { start = MKCoordinateRegion(center: first.coordinate, latitudinalMeters: span, longitudinalMeters: span) }
            let screen = MapScreen(pins: pins, editId: m["edit"] as? String, focusId: m["focus"] as? String, start: start) { value in self.reply(id, value: value) }
            let nav = UINavigationController(rootViewController: screen)
            nav.modalPresentationStyle = .fullScreen
            present(nav, animated: true)
        default:
            replyError(id, "Unknown request \(cmd)")
        }
    }

    // MARK: Location — asked for only when a location button is tapped, or a new find is started (it marks where you stand)
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard !locationReplies.isEmpty else { return }
        switch manager.authorizationStatus {
        case .notDetermined: break
        case .denied, .restricted: failLocation("Location is turned off for Sonora Blooms. You can still type the place.")
        default: manager.requestLocation()
        }
    }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let here = locations.last else { return }
        let value: [String: Any] = ["lat": here.coordinate.latitude, "lon": here.coordinate.longitude, "acc": max(0, here.horizontalAccuracy)]
        let ids = locationReplies; locationReplies = []
        for id in ids { reply(id, value: value) }
    }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        failLocation("Couldn't get a location fix. You can still type the place.")
    }
    private func failLocation(_ msg: String) {
        let ids = locationReplies; locationReplies = []
        for id in ids { replyError(id, msg) }
    }

    // MARK: Replies to the screens
    private func reply(_ id: Int, value: Any?) {
        let v = value ?? NSNull()
        guard let d = try? JSONSerialization.data(withJSONObject: v, options: [.fragmentsAllowed]), let s = String(data: d, encoding: .utf8) else { return replyError(id, "Bad reply") }
        DispatchQueue.main.async { self.web.evaluateJavaScript("window.__bloomReply(\(id), true, \(s))") }
    }
    private func replyError(_ id: Int, _ msg: String) {
        let d = (try? JSONSerialization.data(withJSONObject: msg, options: [.fragmentsAllowed])) ?? Data("\"error\"".utf8)
        let s = String(data: d, encoding: .utf8) ?? "\"error\""
        DispatchQueue.main.async { self.web.evaluateJavaScript("window.__bloomReply(\(id), false, \(s))") }
    }

    // MARK: the screens' "OK" and "Are you sure?" boxes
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
