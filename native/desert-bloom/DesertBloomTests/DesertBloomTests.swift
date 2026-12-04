import XCTest
@testable import DesertBloom

final class DesertBloomTests: XCTestCase {
    override func setUp() {
        Library.rootOverride = FileManager.default.temporaryDirectory.appendingPathComponent("bloom-tests-\(UUID().uuidString)")
    }
    override func tearDown() {
        if let d = Library.rootOverride { try? FileManager.default.removeItem(at: d) }
        Library.rootOverride = nil
    }

    func testScreensAreInsideTheApp() throws {
        let dir = try XCTUnwrap(Bundle.main.url(forResource: "desert-bloom", withExtension: nil))
        for f in ["index.html", "style.css", "core.js", "store.js", "app.js", "icon.svg", "icons/icon-180.png"] {
            XCTAssertTrue(FileManager.default.fileExists(atPath: dir.appendingPathComponent(f).path), f)
        }
    }

    func testFileKinds() {
        XCTAssertEqual(SchemeHandler.mime(for: "js"), "text/javascript")
        XCTAssertEqual(SchemeHandler.mime(for: "HTML"), "text/html")
        XCTAssertEqual(SchemeHandler.mime(for: "svg"), "image/svg+xml")
        XCTAssertEqual(SchemeHandler.mime(for: "jpg"), "image/jpeg")
    }

    func testPhotoNamesCannotLeaveTheFolder() {
        XCTAssertTrue(Library.isSafeId("p-abc123_t"))
        XCTAssertFalse(Library.isSafeId("../log"))
        XCTAssertFalse(Library.isSafeId("a/b"))
        XCTAssertFalse(Library.isSafeId(""))
        XCTAssertNil(Library.photoURL("../../x"))
    }

    func testSavesAndReadsTheLog() throws {
        XCTAssertNil(Library.readDB())
        try Library.writeDB("{\"version\":1,\"sightings\":[]}")
        try Library.writeDB("{\"version\":1,\"sightings\":[1]}")
        XCTAssertEqual(Library.readDB(), "{\"version\":1,\"sightings\":[1]}")
        XCTAssertEqual(try String(contentsOf: Library.previousURL, encoding: .utf8), "{\"version\":1,\"sightings\":[]}", "keeps the version before the last save")
        try Library.putPhoto("test-photo", data: Data([1, 2, 3]))
        XCTAssertTrue(FileManager.default.fileExists(atPath: Library.photoURL("test-photo")!.path))
        Library.deletePhoto("test-photo")
        XCTAssertFalse(FileManager.default.fileExists(atPath: Library.photoURL("test-photo")!.path))
    }
}
