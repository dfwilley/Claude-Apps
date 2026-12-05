import XCTest

/// Walks through the main screens with a made-up family and saves screenshots for review.
final class ScreenshotTests: XCTestCase {
    func snap(_ app: XCUIApplication, _ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name; a.lifetime = .keepAlways; add(a)
    }

    func pin(_ app: XCUIApplication, _ digits: String) {
        for d in digits { app.buttons["pin-\(d)"].tap() }
        sleep(1)
    }

    func testMainScreens() {
        continueAfterFailure = true
        let app = XCUIApplication()
        app.launchArguments = ["-demoData"]
        app.launch()

        let ava = app.buttons["kid-Ava"]
        XCTAssertTrue(ava.waitForExistence(timeout: 10))
        snap(app, "1-home")

        ava.tap(); sleep(1)
        snap(app, "2-ava-today")

        let toys = app.descendants(matching: .any)["chore-Pick up toys"]
        XCTAssertTrue(toys.waitForExistence(timeout: 5))
        toys.tap()
        usleep(400_000)
        snap(app, "3-great-job")
        sleep(2)

        app.buttons["tab-Prizes"].tap(); sleep(1)
        snap(app, "4-prizes")

        let get = app.buttons["get-Extra story time"]
        if get.waitForExistence(timeout: 3) {
            get.tap(); sleep(1)
            snap(app, "5-pin-pad")
            pin(app, "1234")
            usleep(300_000)
            snap(app, "6-reward")
            sleep(3)
        }

        app.buttons["tab-My week"].tap(); sleep(1)
        snap(app, "7-week")

        app.buttons["tab-Today"].tap(); sleep(1)
        app.buttons["home"].tap(); sleep(1)
        app.buttons["grownups"].tap(); sleep(1)
        pin(app, "1234")
        snap(app, "8-grownups-kids")

        // Linked kid devices, and a reward Ben asked for from his own device
        app.buttons["gu-devices"].tap(); sleep(1)
        snap(app, "22-devices")
        app.buttons["linkDevice"].tap(); sleep(1)
        snap(app, "23-whose-device")
        if app.buttons["linkKid-Ava"].waitForExistence(timeout: 3) { app.buttons["linkKid-Ava"].tap(); sleep(1) }
        snap(app, "24-link-code")
        app.buttons["linkDone"].tap(); sleep(1)
        app.buttons["gu-check"].tap(); sleep(1)
        snap(app, "25-reward-asked")
        if app.buttons["yesReward"].firstMatch.waitForExistence(timeout: 3) { app.buttons["yesReward"].firstMatch.tap(); sleep(1) }
        app.buttons["gu-kids"].tap(); sleep(1)

        app.buttons["gu-chores"].tap(); sleep(1)
        snap(app, "9-grownups-chores")
        app.staticTexts["Feed the dog"].firstMatch.tap(); sleep(1)
        snap(app, "10-edit-chore")
        app.buttons["Cancel"].firstMatch.tap(); sleep(1)

        app.buttons["gu-history"].tap(); sleep(1)
        snap(app, "11-history")

        // Special days, special chores and matching
        app.buttons["gu-specials"].tap(); sleep(1)
        snap(app, "22-specials")
        for (button, shot) in [("addSpecial", "23-add-special-day"), ("addSpecialChore", "24-add-special-chore"), ("addMatch", "25-add-match")] {
            let add = app.buttons[button]
            _ = add.waitForExistence(timeout: 3)
            // On an iPhone the lower buttons start off the bottom of the screen
            for _ in 0..<3 where add.exists && !add.isHittable { app.swipeUp(); sleep(1) }
            if add.exists, add.isHittable {
                add.tap(); sleep(1)
                let cancel = app.buttons["Cancel"].firstMatch
                if cancel.waitForExistence(timeout: 3) {
                    if button == "addSpecialChore" { app.swipeUp(); sleep(1) }
                    snap(app, shot)
                    cancel.tap(); sleep(1)
                }
            }
            app.swipeDown(); app.swipeDown(); sleep(1)
        }

        app.buttons["gu-settings"].tap(); sleep(1)
        snap(app, "12-settings")
        let approval = app.switches["needsApproval"]
        if approval.waitForExistence(timeout: 3) { approval.coordinate(withNormalizedOffset: CGVector(dx: 0.93, dy: 0.5)).tap() }
        sleep(1)
        app.buttons["guDone"].tap(); sleep(1)

        app.buttons["kid-Ben"].tap(); sleep(1)
        app.descendants(matching: .any)["chore-Make bed"].tap()
        sleep(2)
        snap(app, "13-ben-waiting")

        app.buttons["home"].tap(); sleep(1)
        app.buttons["grownups"].tap(); sleep(1)
        pin(app, "1234")
        snap(app, "14-check")
        if app.buttons["approve"].firstMatch.waitForExistence(timeout: 3) { app.buttons["approve"].firstMatch.tap(); sleep(1) }
        snap(app, "15-checked")

        // Money: Brush teeth pays a quarter (25¢), next to the star chores
        app.buttons["gu-settings"].tap(); sleep(1)
        // turn checking off again so chores pay right away
        let approvalAgain = app.switches["needsApproval"]
        if !approvalAgain.isHittable { app.swipeUp(); sleep(1) }
        if approvalAgain.waitForExistence(timeout: 3) { approvalAgain.coordinate(withNormalizedOffset: CGVector(dx: 0.93, dy: 0.5)).tap() }
        app.swipeDown(); app.swipeDown(); sleep(1)
        snap(app, "16-money-settings")
        app.buttons["gu-chores"].tap(); sleep(1)
        app.staticTexts["Brush teeth"].firstMatch.tap(); sleep(1)
        // The stars-or-money switch is below the pictures: scroll down to it
        let unit = app.segmentedControls["unitPicker"].firstMatch
        for _ in 0..<5 where !(unit.exists && unit.isHittable) { app.swipeUp(); sleep(1) }
        if unit.exists { unit.buttons.element(boundBy: 1).tap(); sleep(1) }
        let quarter = app.buttons["add-quarter"].firstMatch
        for _ in 0..<3 where !(quarter.exists && quarter.isHittable) { app.swipeUp(); sleep(1) }
        let startOver = app.buttons["Start over"].firstMatch
        if startOver.exists && startOver.isEnabled { startOver.tap(); sleep(1) }
        if quarter.exists { quarter.tap() }
        sleep(1)
        snap(app, "17-chore-pays-money")
        app.buttons["Save"].firstMatch.tap(); sleep(1)
        app.buttons["guDone"].tap(); sleep(1)
        snap(app, "18-home-money")
        app.buttons["kid-Ben"].tap(); sleep(1)
        snap(app, "19-ben-money")
        app.descendants(matching: .any)["chore-Brush teeth"].tap(); usleep(400_000)
        snap(app, "20-earned-25c")
        sleep(3)
        app.buttons["home"].tap(); sleep(1)
        app.buttons["kid-Ava"].tap(); sleep(1)
        app.buttons["myPicture"].tap(); sleep(1)
        snap(app, "21-pick-my-picture")
    }

    func testWelcome() {
        let app = XCUIApplication()
        app.launchArguments = ["-freshStart"]
        app.launch()
        XCTAssertTrue(app.buttons["start"].waitForExistence(timeout: 10))
        snap(app, "0-welcome")
        app.buttons["start"].tap(); sleep(1)
        pin(app, "2468"); pin(app, "2468")
        sleep(1)
        let name = app.textFields["kidName"]
        if name.waitForExistence(timeout: 5) {
            name.tap(); name.typeText("Mia")
            snap(app, "0-add-kid")
            app.buttons["saveKid"].tap(); sleep(1)
        }
        app.buttons["guDone"].tap(); sleep(1)
        XCTAssertTrue(app.buttons["kid-Mia"].waitForExistence(timeout: 5))
        snap(app, "0-first-home")
    }

    /// A kid's own device: only that kid's chart, no grown-up settings.
    func testKidDevice() {
        continueAfterFailure = true
        let app = XCUIApplication()
        app.launchArguments = ["-demoKid"]
        app.launch()
        XCTAssertTrue(app.buttons["tab-Prizes"].waitForExistence(timeout: 10))
        XCTAssertFalse(app.buttons["grownups"].exists)
        XCTAssertFalse(app.buttons["kid-Ava"].exists)
        snap(app, "30-kid-device-today")
        app.descendants(matching: .any)["chore-Pick up toys"].tap(); sleep(3)
        app.buttons["tab-Prizes"].tap(); sleep(1)
        snap(app, "31-kid-device-prizes")
        let get = app.buttons["get-Extra story time"]
        if get.waitForExistence(timeout: 3) { get.tap(); sleep(3) }
        snap(app, "32-kid-device-asked")
        app.buttons["kidDeviceMenu"].tap(); sleep(1)
        snap(app, "33-kid-device-menu")
    }

    func testKidLinkScreen() {
        let app = XCUIApplication()
        app.launchArguments = ["-freshStart"]
        app.launch()
        XCTAssertTrue(app.buttons["kidDevice"].waitForExistence(timeout: 10))
        app.swipeUp()
        app.buttons["kidDevice"].tap(); sleep(1)
        XCTAssertTrue(app.textFields["linkCode"].waitForExistence(timeout: 5))
        snap(app, "34-kid-link-screen")
        app.buttons["Back"].tap(); sleep(1)
        XCTAssertTrue(app.buttons["start"].waitForExistence(timeout: 5))
    }
}
