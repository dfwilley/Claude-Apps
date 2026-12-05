import SwiftUI
import PhotosUI
import UniformTypeIdentifiers

// MARK: - Coins

private func coinLabel(_ c: CoinKind) -> String { c.cents >= 100 ? "$1" : "\(c.cents)¢" }

/// One coin seen from above, used as a small icon.
struct CoinFace: View {
    let coin: CoinKind
    var size: CGFloat = 26

    var body: some View {
        ZStack {
            Circle().fill(Color(hex: coin.face))
            Circle().strokeBorder(Color(hex: coin.edge), lineWidth: size * 0.075)
            Circle().strokeBorder(Color(hex: coin.edge).opacity(0.6), lineWidth: 1).padding(size * 0.17)
            Text(coinLabel(coin)).font(.system(size: size * (coinLabel(coin).count > 2 ? 0.27 : 0.32), weight: .black)).foregroundStyle(Color(hex: coin.edge))
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// A stack of n coins seen from the side, 10 to a stack, drawn to scale (a nickel is bigger than a dime).
/// Each coin sits a little to the left or right of the one below it, so a kid can count them.
struct CoinStack: View {
    let coin: CoinKind
    let count: Int
    var scale: CGFloat = 1

    private var rx: CGFloat { CGFloat(coin.d) * 0.82 * scale }
    private var ry: CGFloat { rx * 0.36 }
    private var t: CGFloat { 6.5 * scale }
    private var shift: CGFloat { rx * 0.16 }
    private var gap: CGFloat { 4 * scale + shift * 2 }
    private var cols: Int { max(1, Int((Double(count) / 10).rounded(.up))) }
    private var tallest: Int { min(count, 10) }
    private var size: CGSize {
        CGSize(width: CGFloat(cols) * rx * 2 + CGFloat(cols - 1) * gap + 4 + shift * 2, height: CGFloat(max(tallest, 1) - 1) * t + ry * 2 + t + 4)
    }

    var body: some View {
        Canvas { ctx, sz in
            let face = Color(hex: coin.face), edge = Color(hex: coin.edge)
            for col in 0..<cols {
                let n = min(10, count - col * 10)
                let mid = 2 + shift + rx + CGFloat(col) * (rx * 2 + gap)
                for i in 0..<max(n, 0) {
                    let cy = sz.height - 2 - ry - t - CGFloat(i) * t
                    let cx = mid + (i % 2 == 1 ? shift : -shift)
                    let side = t * 0.72
                    ctx.fill(Path(ellipseIn: CGRect(x: cx - rx, y: cy + side - ry, width: rx * 2, height: ry * 2)), with: .color(edge))
                    ctx.fill(Path(CGRect(x: cx - rx, y: cy, width: rx * 2, height: side)), with: .color(edge))
                    let top = Path(ellipseIn: CGRect(x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2))
                    ctx.fill(top, with: .color(face))
                    ctx.stroke(top, with: .color(edge), lineWidth: 1.2 * scale)
                    if i == n - 1 {
                        ctx.draw(Text(coinLabel(coin)).font(.system(size: ry * 1.1, weight: .black)).foregroundColor(edge), at: CGPoint(x: cx, y: cy))
                    }
                }
            }
        }
        .frame(width: size.width, height: size.height)
        .accessibilityElement()
        .accessibilityLabel("\(count) \(count == 1 ? coin.name : coin.plural)")
    }
}

/// A pile of n paper bills of one kind, 10 to a pile, each a little higher than the one below so they can be counted.
struct BillStack: View {
    let bill: BillKind
    let count: Int
    var scale: CGFloat = 1

    private var w: CGFloat { 46 * scale }
    private var h: CGFloat { 20 * scale }
    private var step: CGFloat { 5 * scale }
    private var gap: CGFloat { 6 * scale }
    private var cols: Int { max(1, Int((Double(count) / 10).rounded(.up))) }
    private var tallest: Int { min(count, 10) }
    private var size: CGSize {
        CGSize(width: CGFloat(cols) * w + CGFloat(cols - 1) * gap + 4, height: CGFloat(max(tallest, 1) - 1) * step + h + 4)
    }

    var body: some View {
        Canvas { ctx, sz in
            let face = Color(hex: bill.face), edge = Color(hex: bill.edge)
            for col in 0..<cols {
                let n = min(10, count - col * 10)
                let x = 2 + CGFloat(col) * (w + gap)
                for i in 0..<max(n, 0) {
                    let y = sz.height - 2 - h - CGFloat(i) * step
                    let r = Path(roundedRect: CGRect(x: x, y: y, width: w, height: h), cornerRadius: 2 * scale)
                    ctx.fill(r, with: .color(face))
                    ctx.stroke(r, with: .color(edge), lineWidth: 1.4 * scale)
                    ctx.stroke(Path(ellipseIn: CGRect(x: x + w / 2 - h * 0.42, y: y + h / 2 - h * 0.34, width: h * 0.84, height: h * 0.68)), with: .color(edge.opacity(0.7)), lineWidth: scale)
                    if i == n - 1 {
                        ctx.draw(Text("$\(bill.cents / 100)").font(.system(size: 8 * scale, weight: .black)).foregroundColor(edge), at: CGPoint(x: x + 4 * scale, y: y + h * 0.3), anchor: .leading)
                    }
                }
            }
        }
        .frame(width: size.width, height: size.height)
        .accessibilityElement()
        .accessibilityLabel("\(count) \(count == 1 ? bill.name : bill.plural)")
    }
}

/// Money counted out as the fewest bills and coins, each kind in its own pile.
struct MoneyStacks: View {
    let cents: Int
    var scale: CGFloat = 1

    var body: some View {
        HStack(alignment: .bottom, spacing: 6) {
            ForEach(countOut(cents), id: \.key) { p in
                if let b = bills.first(where: { $0.key == p.key }) {
                    BillStack(bill: b, count: p.n, scale: scale)
                } else {
                    CoinStack(coin: coinKind(p.key), count: p.n, scale: scale)
                }
            }
        }
    }
}

/// What a chore pays: piles of money with "25¢" under them, or a row of stars.
struct PayView: View {
    let money: Bool
    let n: Int
    var scale: CGFloat = 1

    var body: some View {
        if money {
            VStack(spacing: 2) {
                MoneyStacks(cents: n, scale: scale)
                Text(JobJar.money(n)).font(.system(size: 19 * min(scale, 1.3), weight: .black, design: .rounded))
            }
        } else {
            Text(n <= 5 ? String(repeating: "⭐", count: n) : "⭐ \(n)").font(.title3)
        }
    }
}

/// A kid's jar total: "⭐ 12", a coin and "60¢", or both.
struct BalanceView: View {
    @EnvironmentObject var store: JarStore
    let kid: Kid
    var size: CGFloat = 22
    var stacked = false

    var body: some View {
        let showStars = store.data.usesStars || kid.stars > 0, showMoney = store.data.usesMoney
        let layout = stacked ? AnyLayout(VStackLayout(alignment: .leading, spacing: 2)) : AnyLayout(HStackLayout(spacing: 12))
        layout {
            if showStars { Text("⭐ \(kid.stars)").lineLimit(1) }
            if showMoney {
                HStack(spacing: 5) {
                    CoinFace(coin: coinKind("quarter"), size: size * 1.1)
                    Text(money(kid.cents)).lineLimit(1)
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(balanceText(kid, store.data))
    }
}

/// "3 stars and $1.25", for reading out loud and labels.
func balanceText(_ kid: Kid, _ d: AppData) -> String {
    var parts: [String] = []
    if d.usesStars || kid.stars > 0 { parts.append(starWord(kid.stars)) }
    if d.usesMoney { parts.append(money(kid.cents)) }
    return parts.joined(separator: " and ")
}

/// Stars-or-money switch for an editor.
struct UnitPicker: View {
    @Binding var money: Bool
    var body: some View {
        Picker("Stars or money", selection: $money) {
            Text("⭐ Stars").tag(false)
            Text("💰 Money").tag(true)
        }
        .pickerStyle(.segmented)
        .accessibilityIdentifier("unitPicker")
    }
}

/// Builds a money amount (in cents) by tapping bills and coins.
struct MoneyPicker: View {
    @Binding var cents: Int
    var max: Int = maxCents
    /// 0 reads "No limit" (for a match's limit) instead of "0¢".
    var zeroText: String? = nil
    @State private var taps: [Int] = []
    @State private var tooMuch = false

    var body: some View {
        VStack(spacing: 10) {
            VStack(spacing: 2) {
                Text(cents == 0 ? (zeroText ?? money(0)) : money(cents)).font(.system(size: 34, weight: .black, design: .rounded))
                    .accessibilityIdentifier("moneyAmount")
                if cents > 0 { Text(countWords(cents)).font(.caption.bold()).foregroundStyle(.secondary).multilineTextAlignment(.center) }
            }
            .frame(maxWidth: .infinity)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4), spacing: 8) {
                ForEach(pieces.filter { pieceCents($0) <= max }, id: \.self) { key in
                    let v = pieceCents(key)
                    Button {
                        if cents + v > max { tooMuch = true } else { cents += v; taps.append(v) }
                    } label: {
                        VStack(spacing: 4) {
                            if let b = bills.first(where: { $0.key == key }) { BillStack(bill: b, count: 1, scale: 0.9) } else { CoinFace(coin: coinKind(key), size: 34) }
                            Text(isBill(key) ? "+$\(v / 100)" : "+" + money(v)).font(.caption.bold())
                        }
                        .frame(maxWidth: .infinity, minHeight: 66)
                        .background(Theme.bg, in: RoundedRectangle(cornerRadius: 12))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Add \(pieceName(key, 1))")
                    .accessibilityIdentifier("add-\(key)")
                }
            }
            HStack {
                Button("↩︎ Take the last one off") {
                    let last = taps.popLast() ?? countOut(cents).last.map { pieceCents($0.key) } ?? 0
                    cents = Swift.max(0, cents - last)
                }
                .disabled(cents == 0)
                Spacer()
                Button("Start over") { cents = 0; taps = [] }.disabled(cents == 0)
            }
            .buttonStyle(.bordered)
            if cents > 0 { MoneyStacks(cents: cents, scale: 1.1).padding(.vertical, 4) }
        }
        .alert("That's more than \(money(max)).", isPresented: $tooMuch) { Button("OK", role: .cancel) {} }
    }
}

// MARK: - Kid pictures

private var photoCache: [Int: UIImage] = [:]

func imageFromPhoto(_ p: String) -> UIImage? {
    guard !p.isEmpty, let comma = p.firstIndex(of: ",") else { return nil }
    let key = p.hashValue
    if let hit = photoCache[key] { return hit }
    guard let data = Data(base64Encoded: String(p[p.index(after: comma)...])), let img = UIImage(data: data) else { return nil }
    if photoCache.count > 40 { photoCache.removeAll() }
    photoCache[key] = img
    return img
}

/// Crops a picture to the middle square and shrinks it to 256 pixels so it saves quickly.
func photoString(from data: Data) -> String? {
    guard let img = UIImage(data: data) else { return nil }
    let side = min(img.size.width, img.size.height)
    guard side > 0 else { return nil }
    let out = CGSize(width: 256, height: 256)
    let fmt = UIGraphicsImageRendererFormat(); fmt.scale = 1; fmt.opaque = true
    let small = UIGraphicsImageRenderer(size: out, format: fmt).image { ctx in
        UIColor.white.setFill(); ctx.fill(CGRect(origin: .zero, size: out))
        let k = 256 / side
        let w = img.size.width * k, h = img.size.height * k
        img.draw(in: CGRect(x: (256 - w) / 2, y: (256 - h) / 2, width: w, height: h))
    }
    guard let jpg = small.jpegData(compressionQuality: 0.82) else { return nil }
    let s = "data:image/jpeg;base64," + jpg.base64EncodedString()
    return validPhoto(s) ? s : nil
}

/// The kid's photo in a circle, or their animal.
struct KidAvatar: View {
    let kid: Kid
    var size: CGFloat = 48

    var body: some View {
        Group {
            if let img = imageFromPhoto(kid.photo) {
                Image(uiImage: img).resizable().scaledToFill().frame(width: size, height: size).clipShape(Circle())
                    .overlay(Circle().stroke(Color(hex: kid.color), lineWidth: max(2, size * 0.05)))
            } else {
                Text(kid.avatar).font(.system(size: size * 0.9)).frame(width: size, height: size)
            }
        }
        .accessibilityHidden(true)
    }
}

/// "Use a photo" and "Choose a file" buttons. Calls `picked` with the finished photo text.
struct PhotoImportButtons: View {
    let picked: (String) -> Void
    @State private var item: PhotosPickerItem?
    @State private var showFiles = false
    @State private var failed = false

    var body: some View {
        HStack(spacing: 10) {
            PhotosPicker(selection: $item, matching: .images) {
                Label("Use a photo", systemImage: "photo.on.rectangle").font(.headline).frame(maxWidth: .infinity).padding(.vertical, 12)
                    .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
            }
            .accessibilityIdentifier("usePhoto")
            Button { showFiles = true } label: {
                Label("Choose a file", systemImage: "folder").font(.headline).frame(maxWidth: .infinity).padding(.vertical, 12)
                    .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
            }
        }
        .buttonStyle(.plain)
        .foregroundStyle(Theme.purple)
        .onChange(of: item) { newItem in
            guard let newItem else { return }
            Task {
                let data = try? await newItem.loadTransferable(type: Data.self)
                await MainActor.run {
                    if let data, let s = photoString(from: data) { picked(s) } else { failed = true }
                    item = nil
                }
            }
        }
        .fileImporter(isPresented: $showFiles, allowedContentTypes: [.image]) { result in
            guard case .success(let url) = result else { return }
            let ok = url.startAccessingSecurityScopedResource()
            defer { if ok { url.stopAccessingSecurityScopedResource() } }
            if let data = try? Data(contentsOf: url), let s = photoString(from: data) { picked(s) } else { failed = true }
        }
        .alert("That picture couldn't be opened. Try a photo, or a JPEG or PNG file.", isPresented: $failed) { Button("OK") {} }
    }
}

/// Kids tap their own picture to change it: a photo, a picture file, or an animal.
struct MyPictureSheet: View {
    @EnvironmentObject var store: JarStore
    @EnvironmentObject var sync: SyncHub
    @Environment(\.dismiss) private var dismiss
    let kidId: String

    var body: some View {
        NavigationStack {
            ScrollView {
                if let i = store.data.kids.firstIndex(where: { $0.id == kidId }) {
                    let kid = store.data.kids[i]
                    VStack(alignment: .leading, spacing: 14) {
                        HStack(spacing: 16) {
                            KidAvatar(kid: kid, size: 96)
                            if !kid.photo.isEmpty {
                                Button("Remove photo") { sync.perform(SyncOp("picture", kid: kidId, photo: "")) }.buttonStyle(.bordered)
                            }
                        }
                        PhotoImportButtons { s in
                            sync.perform(SyncOp("picture", kid: kidId, photo: s))
                            store.say("Looking good!")
                            dismiss()
                        }
                        Text("Or pick a picture").font(.headline).foregroundStyle(.secondary)
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 62), spacing: 8)], spacing: 8) {
                            ForEach(avatars, id: \.self) { a in
                                Button {
                                    sync.perform(SyncOp("picture", kid: kidId, avatar: a, photo: ""))
                                    dismiss()
                                } label: {
                                    Text(a).font(.system(size: 40)).frame(maxWidth: .infinity, minHeight: 62)
                                        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
                                        .overlay(RoundedRectangle(cornerRadius: 14).stroke(kid.photo.isEmpty && kid.avatar == a ? Theme.purple : .clear, lineWidth: 3))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                    .padding(20)
                }
            }
            .background(Theme.bg)
            .navigationTitle("Pick your picture")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() }.bold() } }
        }
        .onAppear { store.say("Pick your picture!") }
    }
}

/// Grown-up setting: whether new chores and rewards start as stars or money.
struct MoneySettings: View {
    @EnvironmentObject var store: JarStore

    var body: some View {
        Section {
            Toggle(isOn: $store.data.settings.money) {
                VStack(alignment: .leading) {
                    Text("New chores and rewards start as money")
                    Text("Each chore pays stars or money, and each reward costs stars or money. You pick when you add one").font(.caption).foregroundStyle(.secondary)
                }
            }
            .tint(Theme.green)
            .accessibilityIdentifier("moneyMode")
        } header: {
            Text("Stars and money")
        } footer: {
            Text("Kids keep stars and money side by side in their jar. Money shows as bills and coins they can count.")
        }
    }
}
