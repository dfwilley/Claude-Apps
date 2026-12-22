import Foundation
import UserNotifications

/// Reminders for plants marked "Monitor this plant". They are local notifications: made and kept on this device,
/// with nothing sent anywhere. Each carries the id of its plant, so tapping one opens the app at that plant.
final class Reminders: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Reminders()
    private static let prefix = "monitor-"
    /// The plant a tapped reminder asked for, until the screens collect it.
    private(set) var pendingFind: String?
    /// Set by the screens' controller while the app is running, so a tap opens the plant at once.
    var open: ((String) -> Void)?

    /// Must be called before the app finishes starting, or a tap that launches the app is missed.
    func start() { UNUserNotificationCenter.current().delegate = self }

    func takePending() -> String? { let id = pendingFind; pendingFind = nil; return id }

    /// The time a reminder for that day goes off: 9 in the morning, local time.
    static func fireDate(_ day: String) -> DateComponents? {
        let p = day.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3, (2000...2200).contains(p[0]), (1...12).contains(p[1]), (1...31).contains(p[2]) else { return nil }
        var c = DateComponents(); c.year = p[0]; c.month = p[1]; c.day = p[2]; c.hour = 9; c.minute = 0
        return c
    }

    /// Replaces every waiting reminder with this set. Asks for permission only when there is something to remind about.
    /// `done(true)` means notifications are allowed (or there was nothing to set).
    func replace(with items: [[String: Any]], done: @escaping (Bool) -> Void) {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { old in
            center.removePendingNotificationRequests(withIdentifiers: old.map { $0.identifier }.filter { $0.hasPrefix(Reminders.prefix) })
            guard !items.isEmpty else { return done(true) }
            center.requestAuthorization(options: [.alert, .sound]) { ok, _ in
                guard ok else { return done(false) }
                for item in items.prefix(60) {
                    guard let id = item["id"] as? String, Library.isSafeId(id), let day = item["due"] as? String, let when = Reminders.fireDate(day) else { continue }
                    let c = UNMutableNotificationContent()
                    c.title = String(((item["title"] as? String) ?? "Time to check on a plant").prefix(120))
                    c.body = String(((item["body"] as? String) ?? "").prefix(240))
                    c.sound = .default
                    c.userInfo = ["find": id]
                    center.add(UNNotificationRequest(identifier: Reminders.prefix + id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
                }
                done(true)
            }
        }
    }

    /// One reminder a minute from now, so the user can see that notifications reach them and open the plant.
    func test(_ item: [String: Any], done: @escaping (Bool) -> Void) {
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound]) { ok, _ in
            guard ok, let id = item["id"] as? String, Library.isSafeId(id) else { return done(false) }
            let c = UNMutableNotificationContent()
            c.title = String(((item["title"] as? String) ?? "Time to check on a plant").prefix(120))
            c.body = String(((item["body"] as? String) ?? "").prefix(240))
            c.sound = .default
            c.userInfo = ["find": id]
            center.add(UNNotificationRequest(identifier: "test-reminder", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)))
            done(true)
        }
    }

    // A reminder that comes due while the app is open still shows.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }
    // Tapped: open that plant now if the screens are up, or keep it for when they are.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        if let id = response.notification.request.content.userInfo["find"] as? String, Library.isSafeId(id) {
            DispatchQueue.main.async { if let open = self.open { open(id) } else { self.pendingFind = id } }
        }
        completionHandler()
    }
}
