import Foundation
import JavaScriptCore
import SwiftUI

// What the screen draws, as worked out by bridge.js.
struct Snapshot: Decodable {
    struct View: Decodable { let id: String; let label: String; let west: Double; let east: Double; let south: Double; let north: Double }
    struct Choice: Decodable, Identifiable { let id: String; let label: String }
    struct Line: Decodable { let color: String; let coords: [[Double]] }
    struct Dot: Decodable { let color: String; let lat: Double; let lon: Double; let name: String? }
    struct Layer: Decodable, Identifiable { let id: String; let name: String; let color: String; let on: Bool; let detail: String }
    struct Settings: Decodable { let style: String; let cycle: Int; let ticker: Bool }
    let view: View
    let views: [Choice]
    let lines: [Line]
    let dots: [Dot]
    let layers: [Layer]
    let settings: Settings
    let miles: Int
    let trips: Int
    let ticker: String
    let styleLabel: String
    let cycleLabel: String
    let hasSample: Bool
    let note: String?
}

@MainActor
final class Store: ObservableObject {
    @Published private(set) var snap: Snapshot?
    @Published var toast: String = ""
    @Published private(set) var address: String = ""
    /// Bumped each time the map should move to a new view, so the screen can animate it.
    @Published private(set) var viewTick = 0

    private let js = JSContext()!
    private var server: PhoneServer?
    private var cycleTimer: Timer?
    private var toastTimer: Timer?
    var menuOpen = false

    init() {
        js.exceptionHandler = { _, e in print("JavaScript error:", e?.toString() ?? "?") }
        for name in ["core", "bridge"] {
            if let url = Bundle.main.url(forResource: name, withExtension: "js"), let src = try? String(contentsOf: url) {
                js.evaluateScript(src, withSourceURL: url)
            }
        }
        call("load", Storage.loadData(), Storage.loadSettings())
        startServer()
        restartCycle()
        if snap?.hasSample == true {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
                self?.show("These are made-up sample trips. Press the middle of the remote to add your own.", seconds: 8)
            }
        }
    }

    // ---------- talking to bridge.js ----------
    @discardableResult
    private func call(_ fn: String, _ args: String...) -> Snapshot? {
        var names: [String] = []
        for (i, a) in args.enumerated() {
            let n = "__arg\(i)"
            js.setObject(a, forKeyedSubscript: n as NSString)
            names.append(n)
        }
        guard let out = js.evaluateScript("JSON.stringify(TVB.\(fn)(\(names.joined(separator: ","))))")?.toString(),
              let bytes = out.data(using: .utf8) else { return nil }
        do {
            let s = try JSONDecoder().decode(Snapshot.self, from: bytes)
            let oldView = snap?.view
            snap = s
            if oldView?.id != s.view.id || oldView?.west != s.view.west || oldView?.north != s.view.north { viewTick += 1 }
            save(bytes)
            if let n = s.note, !n.isEmpty { show(n) }
            return s
        } catch {
            print("Couldn't read the snapshot:", error)
            return nil
        }
    }

    private func save(_ snapshotJSON: Data) {
        guard let obj = try? JSONSerialization.jsonObject(with: snapshotJSON) as? [String: Any] else { return }
        if let d = obj["data"], let j = try? JSONSerialization.data(withJSONObject: d) { Storage.saveData(j) }
        if let s = obj["settings"], let j = try? JSONSerialization.data(withJSONObject: s) { Storage.saveSettings(j) }
        if let p = obj["phone"], let j = try? JSONSerialization.data(withJSONObject: p) { server?.state = j }
    }

    // ---------- actions ----------
    func step(_ dir: Int) { call("step", String(dir)); restartCycle() }
    func setView(_ id: String) { call("setView", id); restartCycle() }
    func nextStyle() { call("nextStyle") }
    func nextCycle() { call("nextCycle"); restartCycle() }
    func toggleTicker() { call("toggleTicker") }
    func toggle(_ id: String) { call("toggle", id) }

    func show(_ text: String, seconds: Double = 5) {
        toast = text
        toastTimer?.invalidate()
        toastTimer = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { [weak self] _ in
            Task { @MainActor in self?.toast = "" }
        }
    }

    private func restartCycle() {
        cycleTimer?.invalidate()
        let secs = snap?.settings.cycle ?? 0
        guard secs > 0 else { return }
        cycleTimer = Timer.scheduledTimer(withTimeInterval: Double(secs), repeats: true) { [weak self] _ in
            Task { @MainActor in
                guard let self, !self.menuOpen else { return }
                self.call("step", "1")
            }
        }
    }

    // ---------- the phone page ----------
    private func startServer() {
        let token = Storage.token()
        let s = PhoneServer(token: token) { [weak self] message in
            Task { @MainActor in self?.call("handle", message) }
        }
        s.onReady = { [weak self] port in
            Task { @MainActor in self?.address = LocalNet.address().map { "http://\($0):\(port)/?k=\(token)" } ?? "" }
        }
        if let snapJSON = js.evaluateScript("JSON.stringify(TVB.snapshot().phone)")?.toString() {
            s.state = Data(snapJSON.utf8)
        }
        s.start()
        server = s
    }

    func refreshAddress() {
        if let port = server?.port { address = LocalNet.address().map { "http://\($0):\(port)/?k=\(Storage.token())" } ?? "" }
    }
}

// The trips are kept in the app's own storage on the Apple TV. tvOS may clear the Caches folder when it runs
// short of space, so a copy also goes in the app's settings when it is small enough (tvOS allows about 500 KB there).
enum Storage {
    private static let dataKey = "tm-data", settingsKey = "tm-settings", tokenKey = "tm-token"
    private static var file: URL {
        FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("travel-map.json")
    }

    static func loadData() -> String {
        if let d = try? Data(contentsOf: file), let s = String(data: d, encoding: .utf8) { return s }
        return UserDefaults.standard.string(forKey: dataKey) ?? "{}"
    }
    static func saveData(_ json: Data) {
        try? json.write(to: file, options: .atomic)
        if json.count < 400_000 { UserDefaults.standard.set(String(data: json, encoding: .utf8), forKey: dataKey) }
    }
    static func loadSettings() -> String { UserDefaults.standard.string(forKey: settingsKey) ?? "{}" }
    static func saveSettings(_ json: Data) { UserDefaults.standard.set(String(data: json, encoding: .utf8), forKey: settingsKey) }

    /// The code at the end of the phone address, so only someone who can see the TV can send to it.
    static func token() -> String {
        if let t = UserDefaults.standard.string(forKey: tokenKey), t.count == 6 { return t }
        let chars = Array("abcdefghjkmnpqrstuvwxyz23456789")
        let t = String((0..<6).map { _ in chars.randomElement()! })
        UserDefaults.standard.set(t, forKey: tokenKey)
        return t
    }
}
