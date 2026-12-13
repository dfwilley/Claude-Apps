import XCTest

/// Headings are shown in capitals, so text is matched ignoring case.
/// Opens the app, checks the cards load from inside it, and saves a screenshot of a few screens.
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
        XCTAssertTrue(text(web, "Tell visitors").waitForExistence(timeout: 20), "the cards loaded inside the app")
        sleep(1); snap(app, "1-this-month")

        // A line marked More opens its extra reading (a store screenshot; not every simulator shows the label the same way)
        let more = button(web, "More")
        if more.waitForExistence(timeout: 5) {
            more.tap()
            XCTAssertTrue(text(web, "Read more").waitForExistence(timeout: 5), "the extra reading opens")
            sleep(1); snap(app, "2-more")
        }

        button(web, "Next month").tap()
        XCTAssertTrue(text(web, "Tell visitors").waitForExistence(timeout: 5), "the next card opens")
        sleep(1); snap(app, "3-next-month")

        button(web, "This month").tap()
        XCTAssertTrue(text(web, "Safety tip").waitForExistence(timeout: 5), "back to this month")

        button(web, "Share this card").tap()
        XCTAssertTrue(button(web, "Done").waitForExistence(timeout: 5), "the QR code sheet opens")
        sleep(1); snap(app, "4-share-qr-code")
        button(web, "Done").tap()

        // The park guide: the list of topics, then one topic with its answers open
        button(web, "Park guide").tap()
        XCTAssertTrue(button(web, "Saguaro questions").waitForExistence(timeout: 5), "the park guide opens")
        sleep(1); snap(app, "6-guide")
        button(web, "Saguaro questions").tap()
        XCTAssertTrue(button(web, "Open every answer").waitForExistence(timeout: 5), "a topic opens")
        button(web, "Open every answer").tap()
        XCTAssertTrue(text(web, "Read more").waitForExistence(timeout: 5), "the answers open")
        sleep(1); snap(app, "7-saguaro")

        button(web, "About").tap()
        XCTAssertTrue(text(web, "A general guide").waitForExistence(timeout: 5), "About opens")
        sleep(1); snap(app, "5-about")
    }
}
