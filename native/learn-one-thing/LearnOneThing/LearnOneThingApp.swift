import SwiftUI

@main
struct LearnOneThingApp: App {
    var body: some Scene {
        WindowGroup {
            LessonView()
                .ignoresSafeArea()
        }
    }
}
