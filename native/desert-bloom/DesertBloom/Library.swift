import Foundation

/// Where Sonora Blooms keeps your log: the app's own Documents folder on this iPhone (included in your iPhone backup,
/// and visible in the Files app under On My iPhone > Sonora Blooms).
/// Documents/DesertBloom/log.json — every sighting, the plants you added, your places, and the plants you saved to find again (with their visits)
/// Documents/DesertBloom/log.previous.json — the version before the last save, just in case
/// Documents/DesertBloom/photos/<id>.jpg — the photos (and a small copy of each, <id>_t.jpg, for lists)
enum Library {
    /// Tests point this at a scratch folder so they never touch the real log.
    static var rootOverride: URL?
    static var root: URL {
        let docs = rootOverride ?? FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        let dir = docs.appendingPathComponent("DesertBloom", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir.appendingPathComponent("photos"), withIntermediateDirectories: true)
        return dir
    }
    static var dbURL: URL { root.appendingPathComponent("log.json") }
    static var previousURL: URL { root.appendingPathComponent("log.previous.json") }

    /// Photo names come from the app's screens; only letters, digits, - and _ are allowed so a name can't point outside the folder.
    static func isSafeId(_ id: String) -> Bool {
        !id.isEmpty && id.count < 80 && id.unicodeScalars.allSatisfy { $0.isASCII } && id.allSatisfy { $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" }
    }
    static func photoURL(_ id: String) -> URL? {
        guard isSafeId(id) else { return nil }
        return root.appendingPathComponent("photos").appendingPathComponent(id + ".jpg")
    }

    static func readDB() -> String? { try? String(contentsOf: dbURL, encoding: .utf8) }

    /// Documents/DesertBloom/shared-list.json — the plants shared by everyone, as last fetched, for reading with no signal.
    static var cacheURL: URL { root.appendingPathComponent("shared-list.json") }
    static func readCache() -> String? { try? String(contentsOf: cacheURL, encoding: .utf8) }
    static func writeCache(_ json: String) throws { try Data(json.utf8).write(to: cacheURL, options: [.atomic]) }

    static func writeDB(_ json: String) throws {
        let fm = FileManager.default
        if fm.fileExists(atPath: dbURL.path) {
            try? fm.removeItem(at: previousURL)
            try? fm.copyItem(at: dbURL, to: previousURL)
        }
        try Data(json.utf8).write(to: dbURL, options: [.atomic])
    }

    static func putPhoto(_ id: String, data: Data) throws {
        guard let url = photoURL(id) else { throw NSError(domain: "DesertBloom", code: 1, userInfo: [NSLocalizedDescriptionKey: "Bad photo name"]) }
        try data.write(to: url, options: [.atomic])
    }

    static func deletePhoto(_ id: String) {
        if let url = photoURL(id) { try? FileManager.default.removeItem(at: url) }
    }
}
