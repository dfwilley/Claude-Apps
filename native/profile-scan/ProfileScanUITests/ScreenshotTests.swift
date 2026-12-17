import XCTest

/// Opens the app, traces the built-in sample photo, measures it, and saves a screenshot of each screen.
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
        XCTAssertTrue(button(web, "Try a sample").waitForExistence(timeout: 20), "screens loaded inside the app")
        sleep(1); snap(app, "1-start")

        button(web, "Try a sample").tap()
        XCTAssertTrue(button(web, "Trace the part").waitForExistence(timeout: 60), "the sample photo opens with its corners")
        sleep(1); snap(app, "2-corners")

        button(web, "Trace the part").tap()
        XCTAssertTrue(text(web, "Outline 4.000").waitForExistence(timeout: 90), "the sample traces to 4.000 x 2.500 in")
        XCTAssertTrue(text(web, "4 holes").exists, "four holes found")
        sleep(1); snap(app, "3-result")

        let save = button(web, "Save DXF")
        for _ in 0..<10 where !save.isHittable { web.swipeUp() }
        XCTAssertTrue(save.exists, "the DXF can be saved")
        sleep(1); snap(app, "4-save")

        button(web, "About").tap()
        XCTAssertTrue(text(web, "About Profile Scan").waitForExistence(timeout: 5), "the About page opens")
        XCTAssertTrue(text(web, "iPhone app").exists, "the About page knows it is in the iPhone app")
        sleep(1); snap(app, "5-about")
    }
}
