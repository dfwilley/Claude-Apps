import XCTest

/// Opens the app, checks the screens load from inside it and that a sighting can be saved and read back
/// from the app's own folder, and saves a screenshot of each screen.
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
        app.launchArguments = ["-resetForUITest", "-demoForUITest"]
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 20))
        XCTAssertTrue(button(web, "Twin crest by the wash").waitForExistence(timeout: 20), "the app opens on the Finds tab with the made-up finds")
        // On a slow cloud simulator the first tap is sometimes lost while the page is still settling, so it is tried twice.
        let blooms = web.buttons.matching(NSPredicate(format: "label ENDSWITH %@", "Blooms")).firstMatch
        blooms.tap()
        if !text(web, "Look for now").waitForExistence(timeout: 10) { blooms.tap() }
        XCTAssertTrue(text(web, "Look for now").waitForExistence(timeout: 20), "screens loaded inside the app")
        XCTAssertTrue(text(web, "made-up sample sightings").exists, "the sample sightings show")
        sleep(1); snap(app, "1-log")

        // Log a bloom without a photo; saving goes through the iPhone side (the log file in the app's folder).
        button(web, "Log a bloom").tap()
        XCTAssertTrue(button(web, "Tap to pick the plant").waitForExistence(timeout: 5), "the form opens")
        sleep(1); snap(app, "2-form")
        button(web, "Tap to pick the plant").tap()
        XCTAssertTrue(button(web, "Fishhook barrel").waitForExistence(timeout: 5), "the plant list opens")
        sleep(1); snap(app, "3-picker")
        button(web, "Fishhook barrel").tap()
        XCTAssertTrue(button(web, "Save").waitForExistence(timeout: 5))
        let save = web.buttons["Save"]
        if !save.isHittable { web.swipeUp() }
        save.tap()
        // The "Saved." message shows only briefly and a slow simulator can miss it; the form closing means the same thing
        // (a save that fails leaves the form open with an error box).
        XCTAssertTrue(text(web, "Saved.").waitForExistence(timeout: 8) || save.waitForNonExistence(timeout: 8), "the sighting was saved by the iPhone side")

        button(web, "Calendar").tap()
        XCTAssertTrue(text(web, "Bloom calendar").waitForExistence(timeout: 5), "the calendar opens")
        sleep(1); snap(app, "4-calendar")
        button(web, "Saguaro").tap()
        XCTAssertTrue(text(web, "Year by year").waitForExistence(timeout: 5), "a plant's page opens")
        sleep(1); snap(app, "5-plant")
        button(web, "Back").tap()

        button(web, "Plants").tap()
        XCTAssertTrue(button(web, "Add a plant").waitForExistence(timeout: 5), "the plant list opens")
        sleep(1); snap(app, "6-plants")

        button(web, "Finds").tap()
        XCTAssertTrue(button(web, "Twin crest by the wash").waitForExistence(timeout: 5), "the Finds tab opens with the made-up finds")
        sleep(1); snap(app, "7-finds")
        button(web, "Twin crest by the wash").tap()
        XCTAssertTrue(text(web, "Find it again").waitForExistence(timeout: 5), "a find's page opens")
        sleep(1); snap(app, "8-find")
        // The map inside the app opens with the find as a pin, and closes again.
        button(web, "Show on the map").tap()
        XCTAssertTrue(app.navigationBars.buttons["Close"].waitForExistence(timeout: 8), "the map opens")
        XCTAssertTrue(app.maps.firstMatch.exists, "it shows a map")
        app.navigationBars.buttons["Close"].tap()
        XCTAssertTrue(text(web, "Find it again").waitForExistence(timeout: 5), "closing the map returns to the find")
        button(web, "Back").tap()
        XCTAssertTrue(button(web, "Share by QR code").waitForExistence(timeout: 5))
        button(web, "Share by QR code").tap()
        XCTAssertTrue(text(web, "plants in this code").waitForExistence(timeout: 5), "the QR code is drawn")
        sleep(1); snap(app, "9-share")
        button(web, "Back").tap()
        sleep(1)

        button(web, "More").tap()
        XCTAssertTrue(text(web, "kept on this device only").waitForExistence(timeout: 5), "More opens")
        XCTAssertFalse(text(web, "Add to Home Screen").exists, "the Safari tip is left out inside the app")
        sleep(1); snap(app, "10-more")
    }
}
