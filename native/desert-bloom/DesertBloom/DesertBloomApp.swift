import SwiftUI

@main
struct DesertBloomApp: App {
    init() { Reminders.shared.start() }
    var body: some Scene {
        WindowGroup {
            BloomView()
                .ignoresSafeArea()
        }
    }
}
