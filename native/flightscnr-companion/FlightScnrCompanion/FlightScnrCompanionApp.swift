import SwiftUI

@main
struct FlightScnrCompanionApp: App {
    var body: some Scene {
        WindowGroup {
            CompanionView()
                .ignoresSafeArea()
        }
    }
}
