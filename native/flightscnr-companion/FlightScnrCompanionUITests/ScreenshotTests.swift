import XCTest

/// Opens the app, checks the screens load from inside it, and saves a screenshot of each tab.
/// Text is matched ignoring case because some headings are shown in capitals.
final class ScreenshotTests: XCTestCase {
    func text(_ web: XCUIElement, _ part: String) -> XCUIElement {
        web.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", part)).firstMatch
    }
    func button(_ web: XCUIElement, _ part: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", part)).firstMatch
    }
    func snap(_ app: XCUIApplication, _ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
    }

    func testScreens() {
        let app = XCUIApplication()
        app.launchArguments = ["-resetForUITest"]
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 20))
        XCTAssertTrue(text(web, "FlightScnr Pi build").waitForExistence(timeout: 20), "the checklist loaded inside the app")
        sleep(1); snap(app, "1-setup")

        button(web, "Monitor").tap()
        XCTAssertTrue(text(web, "Is it awake").waitForExistence(timeout: 5), "Monitor opens")
        XCTAssertTrue(button(web, "Check").waitForExistence(timeout: 5), "the live check is offered inside the app")
        sleep(1); snap(app, "2-monitor")

        button(web, "Fix it").tap()
        XCTAssertTrue(text(web, "What is it doing").waitForExistence(timeout: 5), "Fix it opens")
        sleep(1); snap(app, "3-fix")

        button(web, "About").tap()
        XCTAssertTrue(text(web, "Whose project this is").waitForExistence(timeout: 5), "About opens")
        sleep(1); snap(app, "4-about")
    }
}
