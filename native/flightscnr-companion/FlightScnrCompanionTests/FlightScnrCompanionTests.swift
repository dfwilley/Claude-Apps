import XCTest
@testable import FlightScnrCompanion

final class FlightScnrCompanionTests: XCTestCase {
    func testScreensAreInsideTheApp() throws {
        let dir = try XCTUnwrap(Bundle.main.url(forResource: "flightscnr-companion", withExtension: nil))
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

    /// The same addresses as tests/flightscnr-companion.test.js, so the phone and the screens agree.
    func testOnlyHomeNetworkAddressesAreChecked() {
        for u in ["http://raspberrypi.local/counter", "http://scnr.local:8080/counter", "http://192.168.1.50/counter", "http://10.0.0.7/counter", "http://172.20.1.1/x"] {
            XCTAssertTrue(HomeNetwork.isHomeURL(u), u)
        }
        for u in ["https://raspberrypi.local/counter", "http://example.com/counter", "http://8.8.8.8/", "http://172.32.0.1/", "http://a.b.local/", "http://evil.com/.local", "file:///etc/passwd", "http://raspberrypi.local@evil.com/"] {
            XCTAssertFalse(HomeNetwork.isHomeURL(u), u)
        }
    }

    func testAnAddressOutsideTheHomeIsNeverAsked() {
        let done = expectation(description: "answered")
        Probe.run("http://example.com/counter") { r in
            XCTAssertFalse(r.ok); XCTAssertEqual(r.status, 0); done.fulfill()
        }
        wait(for: [done], timeout: 2)
    }

    func testReplyIsValidJSON() throws {
        var r = ProbeResult(); r.ok = true; r.status = 200; r.ms = 42; r.body = "{\"a\":\"it's </script>\"}\n"
        let back = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(r.json.utf8)) as? [String: Any])
        XCTAssertEqual(back["status"] as? Int, 200)
        XCTAssertEqual(back["body"] as? String, r.body)
    }
}
