import XCTest

@MainActor
final class ReaderUITests: XCTestCase {
    lazy var safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

    func open(_ url: String) {
        let launcher = XCUIApplication()
        launcher.launchArguments = ["-readerURL", url]
        launcher.launch()
        XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 15))
        sleep(3)
        for name in ["Continue", "Not Now", "Done"] {
            let button = safari.buttons[name].firstMatch
            if button.exists && button.isHittable && !safari.webViews.buttons["Hear word"].firstMatch.exists {
                button.tap()
                sleep(1)
            }
        }
    }

    func element(_ text: String) -> XCUIElement {
        safari.webViews.descendants(matching: .any).matching(NSPredicate(format:"label CONTAINS[c] %@", text)).firstMatch
    }
    @discardableResult
    func tap(_ text: String) -> Bool {
        let e = element(text)
        guard e.waitForExistence(timeout: 3) else {
            print("READER missing \(text)"); return false
        }
        print("READER tap \(text) at \(e.frame)")
        e.tap()
        return true
    }
    @discardableResult
    func drag(_ speed: CGFloat, fraction: CGFloat = 1) -> Bool {
        let slider = element("Slide the sun")
        var rect = CGRect.zero
        if slider.waitForExistence(timeout: 2) {
            rect = slider.frame
        } else if safari.webViews.sliders.firstMatch.exists {
            rect = safari.webViews.sliders.firstMatch.frame
        } else {
            let hint = element("Slide slowly")
            if hint.exists {
                let w = safari.frame.width
                let width = min(690, w * (w > 720 ? 0.74 : 0.87))
                rect = CGRect(x: (w-width)/2, y:hint.frame.midY-108, width:width,height:76)
            }
        }
        print("READER slider \(rect) screen \(safari.frame) speed \(speed)")
        guard rect.width > 110 && rect.midY > 0 && rect.midY < safari.frame.maxY else {
            print(String(safari.debugDescription.prefix(6200)));return false
        }
        let a = safari.coordinate(withNormalizedOffset: CGVector(dx:0,dy:0))
        let pad = min(rect.height*0.4,32)
        let start = a.withOffset(CGVector(dx:rect.minX+pad,dy:rect.midY))
        let end = a.withOffset(CGVector(dx:rect.minX+pad+fraction*(rect.width-2*pad),dy:rect.midY))
        start.press(forDuration:0.085, thenDragTo:end, withVelocity:XCUIGestureVelocity(rawValue: speed), thenHoldForDuration:0.05)
        sleep(2)
        let done = element("Again").exists
        print("READER again visible \(done)")
        return done
    }
    func testReader() {
        continueAfterFailure = true
        XCUIDevice.shared.orientation = .portrait
        defer { XCUIDevice.shared.orientation = .portrait }
        // The local copy has the exact same media and behavior, with output metering.
        safari.activate()
        if !element("Hear word").waitForExistence(timeout:6) {
            open("http://localhost:8072/?simulator")
        }
        guard element("Hear word").waitForExistence(timeout:12) else {
            XCTFail("Reader did not load")
            print(String(safari.debugDescription.prefix(6000)));return
        }
        XCTAssertTrue(drag(125))
        tap("Hear word")
        sleep(2)
        tap("Next word")
        XCTAssertTrue(drag(500))
        tap("Again")
        drag(135, fraction:0.54)
        XCUIDevice.shared.press(.home)
        sleep(2)
        safari.activate()
        sleep(1)
        tap("Go to word 2")
        XCTAssertTrue(drag(140))
        tap("Sounds")
        tap("Sound f as in fish")
        sleep(1)
        tap("Blend")
        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(2)
        XCUIDevice.shared.orientation = .portrait
        sleep(2)
        // Check the unmodified public site directly in the same Mobile Safari.
        open("https://the-projects-i-tried.github.io/online-reader/?v=2")
        XCTAssertTrue(element("Hear word").waitForExistence(timeout:10))
        XCTAssertTrue(drag(140))
        XCTAssertFalse(element("Sound unavailable").exists)
        print("READER public page finished")
    }
}
