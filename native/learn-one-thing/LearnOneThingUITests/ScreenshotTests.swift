import XCTest

/// Opens the app, reads tonight's topic, answers its question, and saves a screenshot of each screen.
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
        XCTAssertTrue(button(web, "Read it").waitForExistence(timeout: 20), "screens loaded inside the app")
        sleep(1); snap(app, "1-tonight")

        button(web, "Read it").tap()
        XCTAssertTrue(text(web, "The one thing to remember").waitForExistence(timeout: 5), "the topic opens")
        sleep(1); snap(app, "2-read")

        let answer = button(web, "Answer tonight")
        for _ in 0..<8 where !answer.isHittable { web.swipeUp() }
        answer.tap()
        sleep(1); snap(app, "3-question")
        web.buttons.element(boundBy: 0).tap()
        let done = button(web, "Done for tonight")
        XCTAssertTrue(done.waitForExistence(timeout: 5), "answering shows the result")
        sleep(1); snap(app, "4-answered")

        button(web, "Library").tap()
        XCTAssertTrue(web.textFields.firstMatch.waitForExistence(timeout: 5) || text(web, "Flying").exists, "the Library opens")
        sleep(1); snap(app, "5-library")

        button(web, "Settings").tap()
        XCTAssertTrue(text(web, "Your interests").waitForExistence(timeout: 5), "Settings opens")
        XCTAssertTrue(text(web, "A phone notification each evening").exists, "the app offers a phone reminder")
        XCTAssertFalse(text(web, "Add to Home Screen").exists, "the Safari tip is left out inside the app")
        sleep(1); snap(app, "6-settings")
    }
}
