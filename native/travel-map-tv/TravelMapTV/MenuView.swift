import CoreImage.CIFilterBuiltins
import SwiftUI

// The menu that slides in from the right when the remote is clicked.
struct MenuView: View {
    @EnvironmentObject var store: Store
    let close: () -> Void
    @FocusState private var focus: String?

    var body: some View {
        HStack(spacing: 0) {
            Color.black.opacity(0.45).ignoresSafeArea()
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text("Travel Map").font(.system(size: 52, weight: .semibold)).foregroundStyle(Color.warm)
                    phoneBox
                    if let s = store.snap {
                        heading("Map")
                        ForEach(s.views) { v in
                            row(v.label, v.id == s.view.id ? "showing" : "", id: "view:" + v.id) { store.setView(v.id) }
                        }
                        heading("What's on the map")
                        if s.layers.isEmpty { Text("Nothing yet.").foregroundStyle(.secondary) }
                        ForEach(s.layers) { l in
                            row(l.name, "\(l.on ? "on" : "off") · \(l.detail)", id: "layer:" + l.id, color: Color(hex: l.color), dim: !l.on) { store.toggle(l.id) }
                        }
                        if !s.layers.isEmpty {
                            Text("Choose one to switch it off or on. To delete one, use the phone page.").font(.system(size: 24)).foregroundStyle(.secondary)
                        }
                        heading("Settings")
                        row("Change map by itself", s.cycleLabel, id: "cycle") { store.nextCycle() }
                        row("Kind of map", s.styleLabel, id: "style") { store.nextStyle() }
                        row("Place names along the bottom", s.settings.ticker ? "on" : "off", id: "ticker") { store.toggleTicker() }
                    }
                    row("Close menu", "", id: "close", action: close)
                    Text("Remote: swipe or press left and right to change the map, click for this menu, Back (or Menu) to close it. Maps from Apple Maps. Your trips stay on this Apple TV.")
                        .font(.system(size: 22)).foregroundStyle(.secondary).padding(.top, 10)
                }
                .padding(.horizontal, 50).padding(.vertical, 50)
            }
            .frame(width: 900)
            .background(Color(hex: "#081218").opacity(0.97))
        }
        .ignoresSafeArea()
        .onExitCommand(perform: close)
        .onAppear { focus = "view:" + (store.snap?.view.id ?? "mine") }
    }

    private var phoneBox: some View {
        VStack(alignment: .leading, spacing: 10) {
            heading("Add trips from your phone")
            HStack(alignment: .center, spacing: 28) {
                if let img = qr(store.address) {
                    Image(uiImage: img).interpolation(.none).resizable().frame(width: 220, height: 220)
                        .padding(10).background(.white, in: RoundedRectangle(cornerRadius: 12))
                }
                VStack(alignment: .leading, spacing: 8) {
                    Text("Scan this with the iPhone's camera, or type the address into its browser. The phone must be on the same Wi-Fi.")
                        .font(.system(size: 24)).foregroundStyle(.secondary)
                    Text(store.address.isEmpty ? "Not on Wi-Fi yet" : store.address).font(.system(size: 28, weight: .semibold))
                }
            }
            .padding(20).background(Color(hex: "#0E1D25"), in: RoundedRectangle(cornerRadius: 18))
        }
    }

    private func heading(_ t: String) -> some View {
        Text(t.uppercased()).font(.system(size: 22, weight: .semibold)).tracking(2).foregroundStyle(Color(hex: "#8FA6AD")).padding(.top, 14)
    }

    private func row(_ title: String, _ detail: String, id: String, color: Color? = nil, dim: Bool = false, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 16) {
                if let color { Circle().fill(color).frame(width: 22, height: 22).opacity(dim ? 0.3 : 1) }
                Text(title).lineLimit(1).opacity(dim ? 0.6 : 1)
                Spacer()
                if !detail.isEmpty { Text(detail).font(.system(size: 24)).foregroundStyle(.secondary).lineLimit(1) }
            }
            .font(.system(size: 30))
            .padding(.vertical, 6)
            .frame(maxWidth: .infinity)
        }
        .focused($focus, equals: id)
    }

    private func qr(_ text: String) -> UIImage? {
        guard !text.isEmpty else { return nil }
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(text.utf8)
        f.correctionLevel = "M"
        guard let out = f.outputImage, let cg = CIContext().createCGImage(out, from: out.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}
