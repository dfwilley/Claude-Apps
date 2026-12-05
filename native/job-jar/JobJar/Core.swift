import Foundation

// The Job Jar! data and rules. These match job-jar/core.js in the web app, so a
// backup file from either version can be opened by the other.

let allDays = [0, 1, 2, 3, 4, 5, 6] // Sunday = 0
let dayLetters = ["S", "M", "T", "W", "T", "F", "S"]
let dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

let chorePics: [(String, String)] = [
    ("🛏️", "Make bed"), ("🪥", "Brush teeth"), ("🐶", "Feed the dog"), ("🐱", "Feed the cat"), ("🐟", "Feed the fish"),
    ("🧸", "Pick up toys"), ("🍽️", "Clear your plate"), ("🧺", "Clothes in hamper"), ("👕", "Get dressed"),
    ("👟", "Put shoes away"), ("🪴", "Water plants"), ("📚", "Read a book"), ("🍴", "Set the table"),
    ("🧼", "Wash hands"), ("🛁", "Take a bath"), ("🗑️", "Take out trash"), ("🧹", "Sweep"), ("🧽", "Wipe the table"),
    ("🎒", "Pack backpack"), ("✏️", "Homework"), ("🎹", "Practice music"), ("🧦", "Match socks"),
    ("🥣", "Help with breakfast"), ("🛒", "Help put away groceries"), ("🚗", "Clean up the car"), ("🌙", "Ready for bed"),
    ("🚿", "Take a shower"), ("🦷", "Floss"), ("💇", "Brush hair"), ("💊", "Take vitamins"), ("🧥", "Hang up coat"), ("👚", "Fold laundry"), ("🥗", "Eat your veggies"), ("🥪", "Pack lunch"), ("🍳", "Help cook"), ("🥄", "Unload the dishwasher"), ("🫧", "Wash dishes"), ("🪣", "Mop"), ("🚽", "Clean the bathroom"), ("🪟", "Wash windows"), ("🛋️", "Tidy the living room"), ("📦", "Put things away"), ("🚮", "Pick up trash"), ("♻️", "Recycling"), ("📬", "Get the mail"), ("🐕", "Walk the dog"), ("🐹", "Feed the hamster"), ("🐔", "Feed the chickens"), ("🌱", "Weed the garden"), ("🍂", "Rake leaves"), ("❄️", "Shovel snow"), ("🚲", "Put bike away"), ("💡", "Turn off lights"), ("📵", "Screens off"), ("🏃", "Exercise"), ("⚽", "Practice sports"), ("🙏", "Say prayers"), ("😴", "Quiet time"), ("🤝", "Help someone"), ("💬", "Use kind words"), ("👂", "Listen the first time"),
]
let rewardPics: [(String, String)] = [
    ("📖", "Extra story time"), ("🍦", "Ice cream trip"), ("🎬", "Pick the movie"), ("🛝", "Trip to the park"),
    ("🌙", "Stay up 15 minutes late"), ("🍕", "Pick dinner"), ("🎮", "Extra game time"), ("🧁", "Bake a treat together"),
    ("🎨", "Craft time"), ("🏊", "Swimming"), ("🎁", "Small toy"), ("🍿", "Movie night"), ("🚲", "Bike ride"),
    ("🧩", "Puzzle with a grown-up"), ("⛺", "Living room campout"), ("🦕", "Museum trip"), ("🍩", "Donut breakfast"), ("✈️", "Visit Granddad's airplane"),
]
let avatars = ["🦊", "🐻", "🐼", "🐯", "🦁", "🐸", "🐵", "🐰", "🦄", "🐲", "🐙", "🦖", "🐧", "🦋", "🐝", "🐬", "🦉", "🐢",
    "🐶", "🐱", "🐭", "🐹", "🐨", "🐮", "🐷", "🐔", "🦆", "🦅", "🐺", "🐴", "🦓", "🦒", "🐘", "🦛", "🦘", "🐿️", "🦔", "🦦", "🦥", "🐳", "🦈", "🐊", "🦎", "🐍", "🦜", "🦩", "🐞", "🦀", "🐠", "🦕", "🚀", "🚂", "🚗", "✈️", "⚽", "🏀", "⚾", "🎸", "🎨", "🌈", "⭐", "🌻", "🌙", "🍎", "🍕", "🤖", "👑", "🦸",
    "🐈", "🐩", "🐇", "🦌", "🐗", "🐑", "🐐", "🦙", "🐪", "🦏", "🦍", "🦧", "🐆", "🦇", "🦃", "🐓", "🦢", "🦚", "🦭", "🐋",
    "🐡", "🦑", "🦞", "🦐", "🐌", "🐛", "🐜", "🦗", "🐾", "🐉", "🦤", "🐻‍❄️", "🧚", "🧜", "🧙", "🦹", "🧞", "🥷", "👸", "🤴",
    "🧑‍🚀", "👻", "👽", "👾", "🤠", "😎", "🥳", "🤩", "😺", "🎃", "⛄", "🎅", "🚒", "🚓", "🚑", "🚜", "🏎️", "🚁", "🛸", "🚤",
    "⛵", "🚢", "🛻", "🚌", "🏍️", "🛹", "🚲", "🏈", "🎾", "🏐", "🏒", "🥋", "⛸️", "🏓", "🎳", "🏆", "🥇", "🛼", "🥁", "🎹",
    "🎺", "🎻", "🎤", "🎧", "🎭", "🎪", "🪁", "🌸", "🌺", "🌷", "🌵", "🌴", "🍀", "🍄", "🌊", "🔥", "⚡", "❄️", "☀️", "🌟",
    "💎", "🌋", "🪐", "🌎", "🍓", "🍉", "🍌", "🍒", "🥑", "🍔", "🌮", "🍩", "🍪", "🧁", "🍭", "🍦", "🥕", "🎈", "🎁", "🧸",
    "🪀", "🔮", "🧩", "🎯", "💖", "🏰", "⚓", "🎲"]
let kidColors = ["#FF8A3D", "#3DA5FF", "#34C47C", "#B36BFF", "#FF5C8A", "#F2B800", "#20B8B0", "#8A6CFF"]

/// Coins, for drawing the money in a jar. d = size in millimeters, to draw coins to scale.
/// (Before version 3, money mode paid every star as one coin of the family's chosen kind.)
struct CoinKind {
    let key: String, cents: Int, name: String, plural: String, d: Double, face: String, edge: String
}
let coins: [CoinKind] = [
    CoinKind(key: "penny", cents: 1, name: "penny", plural: "pennies", d: 19.05, face: "#D9894A", edge: "#9C5A2A"),
    CoinKind(key: "nickel", cents: 5, name: "nickel", plural: "nickels", d: 21.21, face: "#C9CDD3", edge: "#8C9199"),
    CoinKind(key: "dime", cents: 10, name: "dime", plural: "dimes", d: 17.91, face: "#D5D9DE", edge: "#9298A1"),
    CoinKind(key: "quarter", cents: 25, name: "quarter", plural: "quarters", d: 24.26, face: "#CDD1D7", edge: "#8A9099"),
    CoinKind(key: "half", cents: 50, name: "half dollar", plural: "half dollars", d: 30.61, face: "#D2D6DB", edge: "#8E949C"),
    CoinKind(key: "dollar", cents: 100, name: "dollar coin", plural: "dollar coins", d: 26.49, face: "#E7C25A", edge: "#A9832A"),
]
func coinKind(_ key: String) -> CoinKind { coins.first { $0.key == key } ?? coins[1] }

/// Paper bills, for counting out bigger amounts.
struct BillKind {
    let key: String, cents: Int, name: String, plural: String, face: String, edge: String
}
let bills: [BillKind] = [
    BillKind(key: "twenty", cents: 2000, name: "twenty-dollar bill", plural: "twenty-dollar bills", face: "#B9D7A8", edge: "#4E7A3A"),
    BillKind(key: "ten", cents: 1000, name: "ten-dollar bill", plural: "ten-dollar bills", face: "#C6DDB4", edge: "#557F42"),
    BillKind(key: "five", cents: 500, name: "five-dollar bill", plural: "five-dollar bills", face: "#D0E2C0", edge: "#5E8A4B"),
    BillKind(key: "one", cents: 100, name: "dollar bill", plural: "dollar bills", face: "#DAE8CC", edge: "#668F54"),
]
/// What a grown-up taps to build an amount, and how a jar's money is counted out, biggest first.
let pieces = ["twenty", "ten", "five", "one", "quarter", "dime", "nickel", "penny"]
func pieceCents(_ key: String) -> Int { bills.first { $0.key == key }?.cents ?? coinKind(key).cents }
func pieceName(_ key: String, _ n: Int) -> String {
    if let b = bills.first(where: { $0.key == key }) { return n == 1 ? b.name : b.plural }
    let c = coinKind(key)
    return n == 1 ? c.name : c.plural
}
func isBill(_ key: String) -> Bool { bills.contains { $0.key == key } }
/// One kind of bill or coin and how many of it.
struct MoneyPart: Hashable {
    let key: String
    let n: Int
}
/// Money counted out as the fewest bills and coins, biggest first: 135 -> one dollar bill, 1 quarter, 1 dime.
func countOut(_ cents: Int) -> [MoneyPart] {
    var left = max(0, cents)
    var out: [MoneyPart] = []
    for key in pieces {
        let v = pieceCents(key), n = left / v
        if n > 0 { out.append(MoneyPart(key: key, n: n)); left -= n * v }
    }
    return out
}
/// "1 quarter and 1 dime"
func countWords(_ cents: Int) -> String {
    let parts = countOut(cents).map { "\($0.n) " + pieceName($0.key, $0.n) }
    if parts.isEmpty { return "nothing" }
    if parts.count == 1 { return parts[0] }
    return parts.dropLast().joined(separator: ", ") + " and " + parts.last!
}
/// "3 stars" or, for money (in cents), "15¢"
func amountText(_ isMoney: Bool, _ n: Int) -> String { isMoney ? money(n) : starWord(n) }
/// "⭐ 3" or "15¢"
func amountShort(_ isMoney: Bool, _ n: Int) -> String { isMoney ? money(n) : "⭐ \(n)" }
/// For reading out loud
func amountSpeech(_ isMoney: Bool, _ n: Int) -> String { isMoney ? moneyWords(n) : starWord(n) }

let maxPay = 20 // most stars one chore can earn
let maxCents = 2000 // most money one chore can earn ($20)
let maxPriceCents = 100_000 // most a reward can cost ($1,000)
let maxCount = 10 // a grown-up can pay a chore up to this many times over (3 goals = 3 times the pay)
let maxTimes = 3 // a special day can double or triple what chores pay
let matchPercents = [25, 50, 100, 200]

/// "YYYY-MM-DD"
func validDay(_ k: String) -> Bool {
    let p = k.split(separator: "-", omittingEmptySubsequences: false)
    guard k.count == 10, p.count == 3, p[0].count == 4, p[1].count == 2, p[2].count == 2 else { return false }
    return p.allSatisfy { part in part.allSatisfy { $0.isASCII && $0.isNumber } }
}

/// 25 -> "25¢", 135 -> "$1.35"
func money(_ cents: Int) -> String {
    let c = abs(cents)
    let t = c < 100 ? "\(c)¢" : String(format: "$%d.%02d", c / 100, c % 100)
    return (cents < 0 ? "−" : "") + t
}
/// For reading out loud: 135 -> "1 dollar and 35 cents"
func moneyWords(_ cents: Int) -> String {
    let c = abs(cents), dol = c / 100, ct = c % 100
    var parts: [String] = []
    if dol > 0 { parts.append("\(dol) " + (dol == 1 ? "dollar" : "dollars")) }
    if ct > 0 || dol == 0 { parts.append("\(ct) " + (ct == 1 ? "cent" : "cents")) }
    return parts.joined(separator: " and ")
}

/// A kid's own picture, saved as a small "data:image/...;base64," text so backups work in the web app too.
func validPhoto(_ p: String) -> Bool {
    guard p.count < 400_000, let comma = p.firstIndex(of: ",") else { return false }
    let head = p[..<comma]
    guard ["data:image/jpeg;base64", "data:image/png;base64", "data:image/webp;base64", "data:image/gif;base64"].contains(String(head)) else { return false }
    return p[p.index(after: comma)...].allSatisfy { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "+" || $0 == "/" || $0 == "=") }
}

let keepDays = 90
let keepLog = 500

func newId(_ prefix: String) -> String { prefix + UUID().uuidString.replacingOccurrences(of: "-", with: "").prefix(12).lowercased() }

func starWord(_ n: Int) -> String { "\(n) " + (abs(n) == 1 ? "star" : "stars") }
/// The last emoji in what someone typed (nil if there is none), so any emoji on the keyboard can be a picture.
func pickEmoji(_ text: String) -> String? {
    for ch in text.reversed() {
        if ch.unicodeScalars.contains(where: { $0.properties.isEmojiPresentation || ($0.properties.isEmoji && $0.value > 0xFF) }) { return String(ch) }
    }
    return nil
}

func validPin(_ p: String) -> Bool { p.count == 4 && p.allSatisfy { $0.isASCII && $0.isNumber } }

// MARK: - Days

private var cal: Calendar { Calendar.current }

/// Local calendar day as "YYYY-MM-DD".
func dayKey(_ d: Date) -> String {
    let c = cal.dateComponents([.year, .month, .day], from: d)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
}
func parseDay(_ key: String) -> Date {
    let p = key.split(separator: "-").compactMap { Int($0) }
    guard p.count == 3 else { return Date() }
    return cal.date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12)) ?? Date()
}
func addDays(_ d: Date, _ n: Int) -> Date {
    let noon = cal.date(bySettingHour: 12, minute: 0, second: 0, of: d) ?? d
    return cal.date(byAdding: .day, value: n, to: noon) ?? d
}
/// 0 = Sunday ... 6 = Saturday
func weekday(_ d: Date) -> Int { cal.component(.weekday, from: d) - 1 }
func weekStart(_ d: Date) -> Date { addDays(d, -weekday(d)) }

private let isoFormatter: ISO8601DateFormatter = {
    let f = ISO8601DateFormatter()
    f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return f
}()
private let isoPlain = ISO8601DateFormatter()
func isoString(_ d: Date) -> String { isoFormatter.string(from: d) }
func isoDate(_ s: String) -> Date? { isoFormatter.date(from: s) ?? isoPlain.date(from: s) }

// MARK: - Models

struct Kid: Codable, Identifiable, Equatable {
    var id: String
    var name: String
    var avatar: String
    var color: String
    var stars: Int
    /// Money in the jar, in cents.
    var cents: Int = 0
    var photo: String = ""

    init(id: String = newId("k"), name: String, avatar: String, color: String, stars: Int = 0, cents: Int = 0, photo: String = "") {
        self.id = id; self.name = name; self.avatar = avatar; self.color = color; self.stars = stars; self.cents = cents; self.photo = photo
    }
    func balance(_ isMoney: Bool) -> Int { isMoney ? cents : stars }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? newId("k")
        name = (try? c.decode(String.self, forKey: .name)) ?? "Kid"
        avatar = (try? c.decode(String.self, forKey: .avatar)) ?? avatars[0]
        color = (try? c.decode(String.self, forKey: .color)) ?? kidColors[0]
        let s = (try? c.decode(Double.self, forKey: .stars)) ?? 0
        stars = max(0, Int(s.rounded()))
        cents = max(0, Int(((try? c.decode(Double.self, forKey: .cents)) ?? 0).rounded()))
        let ph = (try? c.decode(String.self, forKey: .photo)) ?? ""
        photo = validPhoto(ph) ? ph : ""
    }
}

struct Chore: Codable, Identifiable, Equatable {
    var id: String
    var pic: String
    var name: String
    /// Pays money (`cents`) instead of stars.
    var money: Bool = false
    var stars: Int
    var cents: Int = 25
    var days: [Int]
    var kids: [String]
    /// A special chore only shows between these days ("YYYY-MM-DD", or "" for no limit).
    var from: String = ""
    var until: String = ""
    /// Only needs doing once a day: the first kid to do it gets it, then it leaves the other kids' lists.
    var once: Bool = false

    init(id: String = newId("c"), pic: String, name: String, money: Bool = false, stars: Int = 1, cents: Int = 25, days: [Int] = allDays, kids: [String] = [], from: String = "", until: String = "", once: Bool = false) {
        self.id = id; self.pic = pic; self.name = name; self.money = money; self.stars = stars; self.cents = cents; self.days = days; self.kids = kids; self.from = from; self.until = until; self.once = once
    }
    /// What it pays on an ordinary day, in stars or cents.
    var amount: Int { money ? cents : stars }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? newId("c")
        pic = (try? c.decode(String.self, forKey: .pic)) ?? "⭐"
        name = (try? c.decode(String.self, forKey: .name)) ?? "Chore"
        money = (try? c.decode(Bool.self, forKey: .money)) ?? false
        stars = min(maxPay, max(1, (try? c.decode(Int.self, forKey: .stars)) ?? 1))
        cents = min(maxCents, max(1, Int(((try? c.decode(Double.self, forKey: .cents)) ?? 25).rounded())))
        let d = ((try? c.decode([Int].self, forKey: .days)) ?? []).filter { (0...6).contains($0) }
        days = d.isEmpty ? allDays : d
        kids = (try? c.decode([String].self, forKey: .kids)) ?? []
        let f = (try? c.decode(String.self, forKey: .from)) ?? "", u = (try? c.decode(String.self, forKey: .until)) ?? ""
        from = validDay(f) ? f : ""
        until = validDay(u) ? u : ""
        once = (try? c.decode(Bool.self, forKey: .once)) ?? false
    }
}

/// A day when chores pay double or triple: a birthday, a holiday, a snow day.
struct SpecialDay: Codable, Identifiable, Equatable {
    var id: String
    var pic: String
    var name: String
    var date: String   // "YYYY-MM-DD"
    var yearly: Bool
    var times: Int     // 2 or 3
    var kids: [String] // empty = everyone

    init(id: String = newId("s"), pic: String = "🎂", name: String, date: String, yearly: Bool = true, times: Int = 2, kids: [String] = []) {
        self.id = id; self.pic = pic; self.name = name; self.date = date; self.yearly = yearly; self.times = times; self.kids = kids
    }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? newId("s")
        pic = (try? c.decode(String.self, forKey: .pic)) ?? "🎉"
        name = (try? c.decode(String.self, forKey: .name)) ?? "Special day"
        date = (try? c.decode(String.self, forKey: .date)) ?? ""
        yearly = (try? c.decode(Bool.self, forKey: .yearly)) ?? false
        let n = (try? c.decode(Double.self, forKey: .times)) ?? 2
        times = min(maxTimes, max(2, Int(n.rounded())))
        kids = (try? c.decode([String].self, forKey: .kids)) ?? []
    }
}

/// Someone (Grandma, Granddad...) adding a share of what a kid earns from chores.
struct MatchOffer: Codable, Identifiable, Equatable {
    var id: String
    var pic: String
    var who: String
    var percent: Int      // 50 = adds half of what the kid earns
    var kids: [String]    // empty = everyone
    var until: String     // last day that counts, or "" for no end
    var cap: Int          // the most stars it adds for each kid, 0 = no limit
    var capCents = 0      // the most money it adds for each kid, 0 = no limit
    var earned: [String: Int] = [:]  // per kid: stars earned from chores while the match was on
    var given: [String: Int] = [:]   // per kid: stars added by the match so far
    var earnedCents: [String: Int] = [:]  // the same for money, in cents
    var givenCents: [String: Int] = [:]

    init(id: String = newId("m"), pic: String = "👵", who: String, percent: Int = 100, kids: [String] = [], until: String = "", cap: Int = 0, capCents: Int = 0) {
        self.id = id; self.pic = pic; self.who = who; self.percent = percent; self.kids = kids; self.until = until; self.cap = cap; self.capCents = capCents
    }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? newId("m")
        pic = (try? c.decode(String.self, forKey: .pic)) ?? "💝"
        who = (try? c.decode(String.self, forKey: .who)) ?? "Grandma"
        let pc = (try? c.decode(Double.self, forKey: .percent)) ?? 100
        percent = min(500, max(1, Int(pc.rounded())))
        kids = (try? c.decode([String].self, forKey: .kids)) ?? []
        let u = (try? c.decode(String.self, forKey: .until)) ?? ""
        until = validDay(u) ? u : ""
        cap = max(0, Int(((try? c.decode(Double.self, forKey: .cap)) ?? 0).rounded()))
        earned = MatchOffer.counts((try? c.decode([String: Double].self, forKey: .earned)) ?? [:])
        given = MatchOffer.counts((try? c.decode([String: Double].self, forKey: .given)) ?? [:])
        capCents = max(0, Int(((try? c.decode(Double.self, forKey: .capCents)) ?? 0).rounded()))
        earnedCents = MatchOffer.counts((try? c.decode([String: Double].self, forKey: .earnedCents)) ?? [:])
        givenCents = MatchOffer.counts((try? c.decode([String: Double].self, forKey: .givenCents)) ?? [:])
    }
    static func counts(_ raw: [String: Double]) -> [String: Int] {
        var out: [String: Int] = [:]
        for (k, v) in raw where Int(v.rounded()) > 0 { out[k] = Int(v.rounded()) }
        return out
    }
    func active(_ kidId: String, _ day: String) -> Bool {
        (kids.isEmpty || kids.contains(kidId)) && (until.isEmpty || day <= until)
    }
    var totalGiven: Int { given.values.reduce(0, +) }
    var totalGivenCents: Int { givenCents.values.reduce(0, +) }
}

struct Reward: Codable, Identifiable, Equatable {
    var id: String
    var pic: String
    var name: String
    /// Costs money (`cents`) instead of stars.
    var money: Bool = false
    var cost: Int
    var cents: Int = 500

    init(id: String = newId("r"), pic: String, name: String, money: Bool = false, cost: Int, cents: Int = 500) {
        self.id = id; self.pic = pic; self.name = name; self.money = money; self.cost = cost; self.cents = cents
    }
    /// The price in its own kind: stars, or cents.
    var price: Int { money ? cents : cost }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? newId("r")
        pic = (try? c.decode(String.self, forKey: .pic)) ?? "🎁"
        name = (try? c.decode(String.self, forKey: .name)) ?? "Reward"
        money = (try? c.decode(Bool.self, forKey: .money)) ?? false
        cost = max(1, (try? c.decode(Int.self, forKey: .cost)) ?? 1)
        cents = min(maxPriceCents, max(1, Int(((try? c.decode(Double.self, forKey: .cents)) ?? 500).rounded())))
    }
}

struct LogEntry: Codable, Identifiable, Equatable {
    var id: String
    var t: String
    var kid: String
    var kind: String // chore, undo, match, reward, bonus, minus
    var text: String
    var pic: String
    var delta: Int     // stars, or cents when `money`
    var day: String?
    var money = false

    init(t: Date, kid: String, kind: String, text: String, pic: String, delta: Int, day: String? = nil, money: Bool = false) {
        id = newId("l"); self.t = isoString(t); self.kid = kid; self.kind = kind; self.text = text; self.pic = pic; self.delta = delta; self.day = day; self.money = money
    }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(String.self, forKey: .id)) ?? newId("l")
        t = (try? c.decode(String.self, forKey: .t)) ?? isoString(Date())
        kid = (try? c.decode(String.self, forKey: .kid)) ?? ""
        kind = (try? c.decode(String.self, forKey: .kind)) ?? "chore"
        text = (try? c.decode(String.self, forKey: .text)) ?? ""
        pic = (try? c.decode(String.self, forKey: .pic)) ?? "⭐"
        delta = (try? c.decode(Int.self, forKey: .delta)) ?? 0
        day = try? c.decode(String.self, forKey: .day)
        money = (try? c.decode(Bool.self, forKey: .money)) ?? false
    }
}

struct Settings: Codable, Equatable {
    var pin = ""
    var needsApproval = true
    var sound = true
    var speak = true
    /// New chores and rewards start as money. (Before version 3: the whole family used money, one coin per star.)
    var money = false
    var coin = "nickel"

    init() {}
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        pin = (try? c.decode(String.self, forKey: .pin)) ?? ""
        needsApproval = (try? c.decode(Bool.self, forKey: .needsApproval)) ?? true
        sound = (try? c.decode(Bool.self, forKey: .sound)) ?? true
        speak = (try? c.decode(Bool.self, forKey: .speak)) ?? true
        money = (try? c.decode(Bool.self, forKey: .money)) ?? false
        let k = (try? c.decode(String.self, forKey: .coin)) ?? "nickel"
        coin = coins.contains { $0.key == k } ? k : "nickel"
    }

    var coinKind: CoinKind { JobJar.coinKind(coin) }
}

enum ChoreStatus: String { case todo = "", waiting, done }
enum WeekCell: Equatable { case todo, waiting, done, off, future }

struct ChoreItem: Identifiable {
    var chore: Chore
    var status: ChoreStatus
    var id: String { chore.id }
}

struct WeekRow: Identifiable {
    var chore: Chore
    var cells: [WeekCell]
    var id: String { chore.id }
}

struct WeekChart {
    var days: [String]
    var rows: [WeekRow]
    var earned: [Int]
    var total: Int
    var earnedCents: [Int]
    var totalCents: Int
}

/// A chore a kid has finished and been paid for today.
struct PaidItem: Identifiable {
    var kidId: String
    var chore: Chore
    var count: Int
    var id: String { kidId + "|" + chore.id }
}

struct WaitingItem: Identifiable {
    var day: String
    var kidId: String
    var chore: Chore
    var id: String { day + "|" + kidId + "|" + chore.id }
}

/// Everything the app saves. `done` is { "YYYY-MM-DD": { kidId: { choreId: "done" | "waiting" } } }.
struct AppData: Codable, Equatable {
    var version = 3   // 2 = "grown-up checks chores first" starts switched on; 3 = stars and money side by side
    var kids: [Kid] = []
    var chores: [Chore] = []
    var rewards: [Reward] = []
    var specials: [SpecialDay] = []
    var matches: [MatchOffer] = []
    var done: [String: [String: [String: String]]] = [:]
    /// Chores a grown-up paid more than once: { "YYYY-MM-DD": { kidId: { choreId: 3 } } }
    var counts: [String: [String: [String: Int]]] = [:]
    var log: [LogEntry] = []
    var settings = Settings()
    var setupDone = false
    /// Rewards a kid asked for from their own device, waiting for a grown-up's yes or no.
    var requests: [RewardRequest] = []
    /// Only on a kid's own device: once-a-day chores a kid who isn't on this device already did, by day.
    var taken: [String: [String]] = [:]

    init() {}

    static func starter() -> AppData {
        var d = AppData()
        d.chores = [
            Chore(pic: "🛏️", name: "Make bed"), Chore(pic: "🪥", name: "Brush teeth"), Chore(pic: "🧸", name: "Pick up toys"),
            Chore(pic: "🍽️", name: "Clear your plate"), Chore(pic: "🧺", name: "Clothes in hamper"), Chore(pic: "🐶", name: "Feed the dog"),
        ]
        d.rewards = [
            Reward(pic: "📖", name: "Extra story time", cost: 5), Reward(pic: "🌙", name: "Stay up 15 minutes late", cost: 8),
            Reward(pic: "🎬", name: "Pick the movie", cost: 10), Reward(pic: "🍦", name: "Ice cream trip", cost: 15),
        ]
        return d
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        let start = AppData.starter()
        version = (try? c.decode(Int.self, forKey: .version)) ?? 1
        kids = (try? c.decode([Kid].self, forKey: .kids)) ?? []
        chores = (try? c.decode([Chore].self, forKey: .chores)) ?? start.chores
        rewards = (try? c.decode([Reward].self, forKey: .rewards)) ?? start.rewards
        specials = ((try? c.decode([SpecialDay].self, forKey: .specials)) ?? []).filter { validDay($0.date) }
        matches = (try? c.decode([MatchOffer].self, forKey: .matches)) ?? []
        done = (try? c.decode([String: [String: [String: String]]].self, forKey: .done)) ?? [:]
        let rawCounts = (try? c.decode([String: [String: [String: Double]]].self, forKey: .counts)) ?? [:]
        var tidy: [String: [String: [String: Int]]] = [:]
        for (day, byKid) in rawCounts where validDay(day) {
            for (kid, byChore) in byKid {
                for (chore, n) in byChore where Int(n.rounded()) > 1 {
                    tidy[day, default: [:]][kid, default: [:]][chore] = min(maxCount, Int(n.rounded()))
                }
            }
        }
        counts = tidy
        log = (try? c.decode([LogEntry].self, forKey: .log)) ?? []
        settings = (try? c.decode(Settings.self, forKey: .settings)) ?? Settings()
        setupDone = (try? c.decode(Bool.self, forKey: .setupDone)) ?? false
        requests = (try? c.decode([RewardRequest].self, forKey: .requests)) ?? []
        taken = (try? c.decode([String: [String]].self, forKey: .taken)) ?? [:]
        // Saves from before version 2 had the grown-up check off unless someone turned it on.
        // Switch it on once; a grown-up can still turn it off in Settings.
        if version < 2 { settings.needsApproval = true; version = 2 }
        if version < 3 {
            if settings.money { convertMoneyMode() }
            version = 3
        }
    }

    /// Before version 3 a family used stars or money, never both, and in money mode every "star" was one coin.
    /// Turns such a save into real amounts: balances, chores, rewards, matches and history become cents.
    private mutating func convertMoneyMode() {
        let coin = settings.coinKind.cents
        for i in kids.indices { kids[i].cents = kids[i].stars * coin; kids[i].stars = 0 }
        for i in chores.indices { chores[i].money = true; chores[i].cents = min(maxCents, max(1, chores[i].stars * coin)) }
        for i in rewards.indices { rewards[i].money = true; rewards[i].cents = min(maxPriceCents, max(1, rewards[i].cost * coin)) }
        for i in matches.indices {
            matches[i].capCents = matches[i].cap * coin; matches[i].cap = 0
            matches[i].earnedCents = matches[i].earned.mapValues { $0 * coin }; matches[i].earned = [:]
            matches[i].givenCents = matches[i].given.mapValues { $0 * coin }; matches[i].given = [:]
        }
        for i in log.indices { log[i].money = true; log[i].delta *= coin }
    }

    /// Does the family use money anywhere (a money chore or reward, or money in a jar)? Then kids see their money too.
    var usesMoney: Bool { chores.contains { $0.money } || rewards.contains { $0.money } || kids.contains { $0.cents > 0 } }
    /// Does the family use stars anywhere?
    var usesStars: Bool { chores.contains { !$0.money } || rewards.contains { !$0.money } || kids.contains { $0.stars > 0 } || (chores.isEmpty && rewards.isEmpty) }

    // MARK: lookups
    func kid(_ id: String?) -> Kid? { kids.first { $0.id == id } }
    func chore(_ id: String) -> Chore? { chores.first { $0.id == id } }
    func reward(_ id: String) -> Reward? { rewards.first { $0.id == id } }
    private func kidIndex(_ id: String) -> Int? { kids.firstIndex { $0.id == id } }

    // MARK: rules
    static func isDue(_ chore: Chore, _ date: Date, _ kidId: String) -> Bool {
        if !chore.kids.isEmpty && !chore.kids.contains(kidId) { return false }
        let k = dayKey(date)
        if (!chore.from.isEmpty && k < chore.from) || (!chore.until.isEmpty && k > chore.until) { return false } // a special chore outside its days
        return chore.days.contains(weekday(date))
    }

    /// The special day (birthday, holiday...) that counts for this kid on this date. The biggest one wins.
    func special(_ kidId: String, _ date: Date) -> SpecialDay? {
        let k = dayKey(date)
        var best: SpecialDay?
        for x in specials {
            if !x.kids.isEmpty && !x.kids.contains(kidId) { continue }
            let hit = x.yearly ? (x.date.suffix(5) == k.suffix(5) && k >= x.date) : x.date == k
            if hit && x.times > (best?.times ?? 0) { best = x }
        }
        return best
    }
    /// 1 on an ordinary day, 2 or 3 on a special day.
    func times(_ kidId: String, _ date: Date) -> Int { special(kidId, date)?.times ?? 1 }
    /// What a chore pays this kid on this date, in stars or cents (doubled or tripled on a special day).
    func pay(_ kidId: String, _ chore: Chore, _ date: Date) -> Int { chore.amount * times(kidId, date) }
    private mutating func addTo(_ ki: Int, _ isMoney: Bool, _ n: Int) { if isMoney { kids[ki].cents += n } else { kids[ki].stars += n } }

    func matchesFor(_ kidId: String, _ date: Date) -> [MatchOffer] {
        let k = dayKey(date)
        return matches.filter { $0.active(kidId, k) }
    }

    /// After a kid's chore earnings change by `delta` on `day`, brings every match up to date:
    /// a 50% match has given half of what the kid earned so far (rounded down), up to its limit.
    /// Returns the total added by matches (negative if some was taken back).
    @discardableResult
    mutating func settleMatches(_ kidId: String, _ day: String, _ delta: Int, money isMoney: Bool = false, now: Date = Date()) -> Int {
        guard let ki = kidIndex(kidId), delta != 0 else { return 0 }
        var total = 0
        for i in matches.indices where matches[i].active(kidId, day) {
            var m = matches[i]
            let earned = max(0, ((isMoney ? m.earnedCents : m.earned)[kidId] ?? 0) + delta)
            if isMoney { m.earnedCents[kidId] = earned > 0 ? earned : nil } else { m.earned[kidId] = earned > 0 ? earned : nil }
            var target = earned * m.percent / 100
            let cap = isMoney ? m.capCents : m.cap
            if cap > 0 { target = min(target, cap) }
            let given = (isMoney ? m.givenCents : m.given)[kidId] ?? 0
            var diff = target - given
            if diff < 0 { diff = -min(kids[ki].balance(isMoney), -diff) }
            if diff != 0 {
                addTo(ki, isMoney, diff)
                let now2 = given + diff > 0 ? given + diff : nil
                if isMoney { m.givenCents[kidId] = now2 } else { m.given[kidId] = now2 }
                total += diff
            }
            matches[i] = m
            if diff != 0 {
                addLog(LogEntry(t: now, kid: kidId, kind: "match", text: m.who + (diff > 0 ? "'s match" : "'s match (taken back)"), pic: m.pic, delta: diff, day: day, money: isMoney))
            }
        }
        return total
    }

    /// How many times over a grown-up paid this chore that day (1 unless they chose more).
    func count(_ kidId: String, _ choreId: String, _ date: Date) -> Int {
        counts[dayKey(date)]?[kidId]?[choreId] ?? 1
    }
    private mutating func setCount(_ kidId: String, _ choreId: String, _ date: Date, _ n: Int) {
        let k = dayKey(date)
        if n > 1 { counts[k, default: [:]][kidId, default: [:]][choreId] = n } else { counts[k]?[kidId]?[choreId] = nil }
    }

    /// Puts a finished chore's pay in the jar, then any matching. `count` pays it that many
    /// times over (3 goals scored = 3 times the pay). Returns what the chore paid.
    private mutating func payChore(_ ki: Int, _ c: Chore, _ date: Date, now: Date, count: Int = 1) -> Int {
        let n = min(maxCount, max(1, count))
        let kidId = kids[ki].id, x = special(kidId, date), amount = pay(kidId, c, date) * n, day = dayKey(date)
        addTo(ki, c.money, amount)
        setCount(kidId, c.id, date, n)
        addLog(LogEntry(t: now, kid: kidId, kind: "chore", text: c.name + (n > 1 ? " ×\(n)" : "") + (x.map { " (×\($0.times) \($0.name))" } ?? ""), pic: c.pic, delta: amount, day: day, money: c.money))
        settleMatches(kidId, day, amount, money: c.money, now: now)
        return amount
    }

    /// Grown-up pays a chore that is already done `more` more times (another goal, or extra credit).
    /// Returns what was added (0 if the chore isn't done or the limit is reached).
    @discardableResult
    mutating func addMore(_ kidId: String, _ choreId: String, _ day: String, _ more: Int = 1, now: Date = Date()) -> Int {
        let date = parseDay(day)
        guard let ki = kidIndex(kidId), let c = chore(choreId), status(kidId, choreId, date) == .done else { return 0 }
        let had = count(kidId, choreId, date)
        let n = min(maxCount, max(1, had + more)), added = n - had
        guard added > 0 else { return 0 }
        let amount = pay(kidId, c, date) * added
        addTo(ki, c.money, amount)
        setCount(kidId, choreId, date, n)
        addLog(LogEntry(t: now, kid: kidId, kind: "chore", text: c.name + " (\(added) more)", pic: c.pic, delta: amount, day: day, money: c.money))
        settleMatches(kidId, day, amount, money: c.money, now: now)
        return amount
    }

    /// Chores kids have finished and been paid for on this day.
    func doneList(_ date: Date) -> [PaidItem] {
        guard let day = done[dayKey(date)] else { return [] }
        var out: [PaidItem] = []
        for k in kids {
            for c in chores where day[k.id]?[c.id] == "done" {
                out.append(PaidItem(kidId: k.id, chore: c, count: count(k.id, c.id, date)))
            }
        }
        return out
    }

    func status(_ kidId: String, _ choreId: String, _ date: Date) -> ChoreStatus {
        ChoreStatus(rawValue: done[dayKey(date)]?[kidId]?[choreId] ?? "") ?? .todo
    }

    /// For a once-a-day chore: the kid who has done it (or is waiting for a grown-up's OK) that day.
    func takenBy(_ chore: Chore, _ date: Date) -> String? {
        guard chore.once, let day = done[dayKey(date)] else { return nil }
        return kids.first { day[$0.id]?[chore.id] != nil }?.id
    }
    func takenByOther(_ chore: Chore, _ date: Date, _ kidId: String) -> Bool {
        guard chore.once else { return false }
        if taken[dayKey(date)]?.contains(chore.id) == true { return true }
        if let t = takenBy(chore, date) { return t != kidId }
        return false
    }

    func choresFor(_ kidId: String, _ date: Date) -> [ChoreItem] {
        chores.filter { AppData.isDue($0, date, kidId) && !takenByOther($0, date, kidId) }.map { ChoreItem(chore: $0, status: status(kidId, $0.id, date)) }
    }

    func progress(_ kidId: String, _ date: Date) -> (finished: Int, total: Int, allDone: Bool) {
        let list = choresFor(kidId, date)
        let f = list.filter { $0.status != .todo }.count
        return (f, list.count, !list.isEmpty && f == list.count)
    }

    private mutating func setStatus(_ kidId: String, _ choreId: String, _ date: Date, _ st: ChoreStatus) {
        let k = dayKey(date)
        var day = done[k] ?? [:]
        var forKid = day[kidId] ?? [:]
        if st == .todo { forKid[choreId] = nil } else { forKid[choreId] = st.rawValue }
        day[kidId] = forKid
        done[k] = day
    }

    private mutating func addLog(_ e: LogEntry) {
        log.insert(e, at: 0)
        if log.count > keepLog { log.removeLast(log.count - keepLog) }
    }

    /// Kid taps "I did it!". Returns the stars given (0 if waiting for a grown-up or already done).
    @discardableResult
    mutating func markDone(_ kidId: String, _ choreId: String, _ date: Date, now: Date = Date()) -> Int {
        guard let ki = kidIndex(kidId), let c = chore(choreId), status(kidId, choreId, date) == .todo else { return 0 }
        if takenByOther(c, date, kidId) { return 0 } // a once-a-day chore another kid already did
        if settings.needsApproval { setStatus(kidId, choreId, date, .waiting); return 0 }
        setStatus(kidId, choreId, date, .done)
        return payChore(ki, c, date, now: now)
    }

    /// "Not done yet": takes the check off and the stars back (never below zero).
    @discardableResult
    mutating func undo(_ kidId: String, _ choreId: String, _ date: Date, now: Date = Date()) -> Int {
        let st = status(kidId, choreId, date)
        guard let ki = kidIndex(kidId), st != .todo else { return 0 }
        setStatus(kidId, choreId, date, .todo)
        guard st == .done, let c = chore(choreId) else { return 0 }
        let back = min(kids[ki].balance(c.money), pay(kidId, c, date) * count(kidId, choreId, date))
        setCount(kidId, choreId, date, 1)
        addTo(ki, c.money, -back)
        addLog(LogEntry(t: now, kid: kidId, kind: "undo", text: c.name + " (taken off)", pic: c.pic, delta: -back, day: dayKey(date), money: c.money))
        settleMatches(kidId, dayKey(date), -back, money: c.money, now: now)
        return back
    }

    func waitingList() -> [WaitingItem] {
        var out: [WaitingItem] = []
        for day in done.keys.sorted(by: >) {
            for (kidId, map) in (done[day] ?? [:]).sorted(by: { $0.key < $1.key }) {
                for (choreId, st) in map.sorted(by: { $0.key < $1.key }) where st == "waiting" {
                    if let c = chore(choreId), kid(kidId) != nil { out.append(WaitingItem(day: day, kidId: kidId, chore: c)) }
                }
            }
        }
        return out
    }

    @discardableResult
    mutating func approve(_ kidId: String, _ choreId: String, _ day: String, now: Date = Date(), count: Int = 1) -> Int {
        let date = parseDay(day)
        guard let ki = kidIndex(kidId), let c = chore(choreId), status(kidId, choreId, date) == .waiting else { return 0 }
        setStatus(kidId, choreId, date, .done)
        return payChore(ki, c, date, now: now, count: count) // a special day counts by the day the chore was done, not the day it was OK'd
    }

    mutating func reject(_ kidId: String, _ choreId: String, _ day: String) {
        let date = parseDay(day)
        if status(kidId, choreId, date) == .waiting { setStatus(kidId, choreId, date, .todo) }
    }

    func canAfford(_ kidId: String, _ rewardId: String) -> Bool {
        guard let k = kid(kidId), let r = reward(rewardId) else { return false }
        return k.balance(r.money) >= r.price
    }
    /// How many more stars (or cents, for a money reward) a kid needs.
    func needed(_ kidId: String, _ rewardId: String) -> Int {
        guard let k = kid(kidId), let r = reward(rewardId) else { return 0 }
        return max(0, r.price - k.balance(r.money))
    }

    @discardableResult
    mutating func redeem(_ kidId: String, _ rewardId: String, now: Date = Date()) -> Bool {
        guard canAfford(kidId, rewardId), let ki = kidIndex(kidId), let r = reward(rewardId) else { return false }
        addTo(ki, r.money, -r.price)
        addLog(LogEntry(t: now, kid: kidId, kind: "reward", text: r.name, pic: r.pic, delta: -r.price, money: r.money))
        return true
    }

    /// Grown-up gives bonus stars or money (positive) or takes some away (negative). Money is in cents. Returns the actual change.
    @discardableResult
    mutating func adjust(_ kidId: String, _ delta: Int, reason: String = "", money isMoney: Bool = false, now: Date = Date()) -> Int {
        guard let ki = kidIndex(kidId), delta != 0 else { return 0 }
        let change = delta < 0 ? -min(kids[ki].balance(isMoney), -delta) : delta
        guard change != 0 else { return 0 }
        addTo(ki, isMoney, change)
        let what = isMoney ? "money" : "stars"
        let text = reason.isEmpty ? (change > 0 ? "Bonus \(what)" : (isMoney ? "Money" : "Stars") + " taken away") : reason
        addLog(LogEntry(t: now, kid: kidId, kind: change > 0 ? "bonus" : "minus", text: text, pic: change > 0 ? (isMoney ? "💰" : "🌟") : "➖", delta: change, money: isMoney))
        return change
    }

    func weekChart(_ kidId: String, _ today: Date) -> WeekChart {
        let start = weekStart(today)
        let dates = allDays.map { addDays(start, $0) }
        let keys = dates.map(dayKey)
        let todayKey = dayKey(today)
        let rows: [WeekRow] = chores.filter { $0.kids.isEmpty || $0.kids.contains(kidId) }.map { c in
            WeekRow(chore: c, cells: dates.enumerated().map { i, d -> WeekCell in
                if !AppData.isDue(c, d, kidId) || takenByOther(c, d, kidId) { return .off }
                switch status(kidId, c.id, d) {
                case .done: return .done
                case .waiting: return .waiting
                case .todo: return keys[i] > todayKey ? .future : .todo
                }
            })
        }
        func sum(_ isMoney: Bool) -> [Int] {
            keys.map { k in
                log.filter { $0.kid == kidId && $0.money == isMoney && ($0.kind == "chore" || $0.kind == "undo" || $0.kind == "match") && $0.day == k }.reduce(0) { $0 + $1.delta }
            }
        }
        let earned = sum(false), earnedCents = sum(true)
        return WeekChart(days: keys, rows: rows, earned: earned, total: earned.reduce(0, +), earnedCents: earnedCents, totalCents: earnedCents.reduce(0, +))
    }

    /// Clears check-offs older than keepDays and data for kids that were removed.
    mutating func prune(_ today: Date) {
        let cutoff = dayKey(addDays(today, -keepDays))
        let ids = Set(kids.map(\.id))
        for k in taken.keys where k < cutoff { taken[k] = nil }
        for k in counts.keys {
            if k < cutoff { counts[k] = nil; continue }
            counts[k] = counts[k]?.filter { ids.contains($0.key) }
        }
        for k in done.keys {
            if k < cutoff { done[k] = nil; continue }
            done[k] = done[k]?.filter { ids.contains($0.key) }
        }
        for i in chores.indices { chores[i].kids = chores[i].kids.filter { ids.contains($0) } }
        // A special day or a match made for kids who were all removed goes away too (empty would mean "everyone").
        specials = specials.compactMap { x -> SpecialDay? in
            var x = x
            let had = !x.kids.isEmpty
            x.kids = x.kids.filter { ids.contains($0) }
            return had && x.kids.isEmpty ? nil : x
        }
        matches = matches.compactMap { m -> MatchOffer? in
            var m = m
            let had = !m.kids.isEmpty
            m.kids = m.kids.filter { ids.contains($0) }
            m.earned = m.earned.filter { ids.contains($0.key) }
            m.given = m.given.filter { ids.contains($0.key) }
            m.earnedCents = m.earnedCents.filter { ids.contains($0.key) }
            m.givenCents = m.givenCents.filter { ids.contains($0.key) }
            return had && m.kids.isEmpty ? nil : m
        }
        let rewardIds = Set(rewards.map(\.id))
        requests.removeAll { !ids.contains($0.kid) || !rewardIds.contains($0.reward) }
    }

    mutating func removeKid(_ kidId: String) {
        kids.removeAll { $0.id == kidId }
        log.removeAll { $0.kid == kidId }
        prune(Date())
    }
}
