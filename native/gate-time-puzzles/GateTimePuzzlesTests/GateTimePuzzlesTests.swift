import XCTest
@testable import GateTimePuzzles

final class GateTimePuzzlesTests: XCTestCase {
    func testScreensAreInsideTheApp() throws {
        let dir = try XCTUnwrap(Bundle.main.url(forResource: "gate-time-puzzles", withExtension: nil))
        for f in ["index.html", "style.css", "core.js", "app.js", "icon.svg", "icons/icon-180.png"] {
            XCTAssertTrue(FileManager.default.fileExists(atPath: dir.appendingPathComponent(f).path), f)
        }
    }

    func testFileKinds() {
        XCTAssertEqual(SchemeHandler.mime(for: "js"), "text/javascript")
        XCTAssertEqual(SchemeHandler.mime(for: "HTML"), "text/html")
        XCTAssertEqual(SchemeHandler.mime(for: "svg"), "image/svg+xml")
        XCTAssertEqual(SchemeHandler.mime(for: "png"), "image/png")
    }
}
