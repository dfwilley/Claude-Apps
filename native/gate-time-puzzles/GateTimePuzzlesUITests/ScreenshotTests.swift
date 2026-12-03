import XCTest

/// Opens the app, checks the screens load from inside it, and saves a screenshot of each.
final class ScreenshotTests: XCTestCase {
    func text(_ web: XCUIElement, _ part: String) -> XCUIElement {
        web.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", part)).firstMatch
    }
    func button(_ web: XCUIElement, _ part: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label CONTAINS %@", part)).firstMatch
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
        XCTAssertTrue(text(web, "Got a minute?").waitForExistence(timeout: 20), "screens loaded inside the app")
        sleep(1); snap(app, "1-play")

        button(web, "Mixed puzzles").tap()
        sleep(2); snap(app, "2-puzzle")

        button(web, "Greenie Board").tap()
        XCTAssertTrue(text(web, "Grades").waitForExistence(timeout: 5), "the Greenie Board opens")
        sleep(1); snap(app, "3-board")

        button(web, "Settings").tap()
        XCTAssertTrue(text(web, "Time per puzzle").waitForExistence(timeout: 5), "Settings opens")
        XCTAssertFalse(text(web, "Add to Home Screen").exists, "the Safari tip is left out inside the app")
        sleep(1); snap(app, "4-settings")
    }
}
