import XCTest
import UserNotifications
@testable import LearnOneThing

final class LearnOneThingTests: XCTestCase {
    func testScreensAreInsideTheApp() throws {
        let dir = try XCTUnwrap(Bundle.main.url(forResource: "learn-one-thing", withExtension: nil))
        for f in ["index.html", "style.css", "topics.js", "core.js", "app.js", "icon.svg", "icons/icon-180.png"] {
            XCTAssertTrue(FileManager.default.fileExists(atPath: dir.appendingPathComponent(f).path), f)
        }
    }

    func testFileKinds() {
        XCTAssertEqual(SchemeHandler.mime(for: "js"), "text/javascript")
        XCTAssertEqual(SchemeHandler.mime(for: "HTML"), "text/html")
        XCTAssertEqual(SchemeHandler.mime(for: "svg"), "image/svg+xml")
        XCTAssertEqual(SchemeHandler.mime(for: "png"), "image/png")
    }

    func testEveningReminderRepeatsDaily() throws {
        let r = Reminder.request(hour: 19, minute: 30)
        let trig = try XCTUnwrap(r.trigger as? UNCalendarNotificationTrigger)
        XCTAssertTrue(trig.repeats)
        XCTAssertEqual(trig.dateComponents.hour, 19)
        XCTAssertEqual(trig.dateComponents.minute, 30)
        XCTAssertEqual(Reminder.request(hour: 40, minute: -5).trigger.flatMap { ($0 as? UNCalendarNotificationTrigger)?.dateComponents.hour }, 23)
    }
}
