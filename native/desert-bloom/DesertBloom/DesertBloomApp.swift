import SwiftUI

@main
struct DesertBloomApp: App {
    var body: some Scene {
        WindowGroup {
            BloomView()
                .ignoresSafeArea()
        }
    }
}
