import XCTest
@testable import ProfileScan

final class ProfileScanTests: XCTestCase {
    func testScreensAreInsideTheApp() throws {
        let dir = try XCTUnwrap(Bundle.main.url(forResource: "profile-scan", withExtension: nil))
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

    func testVersionAndBuildForAboutPage() {
        XCTAssertFalse(ScanController.appVersion.isEmpty)
        XCTAssertFalse(ScanController.buildNumber.isEmpty)
    }

    func testSavedFileNames() {
        XCTAssertEqual(ScanController.safeName("Gusset 3"), "Gusset 3.dxf")
        XCTAssertEqual(ScanController.safeName("Gusset 3.DXF"), "Gusset 3.dxf")
        XCTAssertEqual(ScanController.safeName("../../etc/x"), "Profile Scan.dxf")
        XCTAssertEqual(ScanController.safeName(""), "Profile Scan.dxf")
        XCTAssertEqual(ScanController.safeName("a/b:c"), "abc.dxf")
    }
}
