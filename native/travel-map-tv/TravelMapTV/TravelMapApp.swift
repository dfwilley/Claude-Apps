import SwiftUI

// Travel Map for the Apple TV: an ordinary map with every trip's track drawn on it.
// The rules (reading Google Earth files, the map views, totals) are the web app's own JavaScript,
// run here by JavaScriptCore, so the TV and the web version agree.
@main
struct TravelMapApp: App {
    @StateObject private var store = Store()

    var body: some Scene {
        WindowGroup {
            MapScreen()
                .environmentObject(store)
                .preferredColorScheme(.dark)
        }
    }
}
