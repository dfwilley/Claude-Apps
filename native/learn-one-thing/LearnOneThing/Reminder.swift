import Foundation
import UserNotifications

/// The evening reminder: one notification that repeats every day at the time picked in Settings.
enum Reminder {
    static let id = "evening"

    static func set(on: Bool, hour: Int, minute: Int, done: @escaping (Bool) -> Void) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [id])
        guard on else { return DispatchQueue.main.async { done(true) } }
        // Permission is asked only when the reminder is first switched on.
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            guard granted else { return DispatchQueue.main.async { done(false) } }
            center.add(request(hour: hour, minute: minute)) { err in DispatchQueue.main.async { done(err == nil) } }
        }
    }

    static func request(hour: Int, minute: Int) -> UNNotificationRequest {
        let content = UNMutableNotificationContent()
        content.title = "Learn One Thing Tonight"
        content.body = "Tonight's two-minute topic is ready."
        content.sound = .default
        var when = DateComponents(); when.hour = max(0, min(23, hour)); when.minute = max(0, min(59, minute))
        return UNNotificationRequest(identifier: id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: true))
    }
}
