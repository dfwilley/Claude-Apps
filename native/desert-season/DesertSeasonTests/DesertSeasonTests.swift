import XCTest
@testable import DesertSeason

final class DesertSeasonTests: XCTestCase {
    func testScreensAreInsideTheApp() throws {
        let dir = try XCTUnwrap(Bundle.main.url(forResource: "desert-season", withExtension: nil))
        for f in ["index.html", "style.css", "core.js", "guide.js", "app.js", "vendor/qrcode-generator/qrcode.js", "icon.svg", "icons/icon-180.png"] {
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
