import SwiftUI

@main
struct DesertSeasonApp: App {
    var body: some Scene {
        WindowGroup {
            CardsView()
                .ignoresSafeArea()
        }
    }
}
