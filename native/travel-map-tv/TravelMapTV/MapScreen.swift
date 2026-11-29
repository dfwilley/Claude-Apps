import MapKit
import SwiftUI

extension Color {
    init(hex: String) {
        let v = UInt32(hex.dropFirst(), radix: 16) ?? 0xFFFFFF
        self.init(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
    }
    static let warm = Color(hex: "#FFE1A8")
    static let soft = Color(hex: "#C9DCE1")
    static let tickerGold = Color(hex: "#FFD58A")
}

// A button that looks like nothing: the whole screen is one, so the remote's click opens the menu
// and its left and right move between maps.
struct BareButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View { configuration.label }
}

struct MapScreen: View {
    @EnvironmentObject var store: Store
    @State private var camera: MapCameraPosition = .automatic
    @State private var menuOpen = false
    @State private var hint = false

    var body: some View {
        ZStack {
            map
            shades
            if let s = store.snap { overlays(s) }
            if menuOpen {
                MenuView(close: closeMenu)
                    .transition(.move(edge: .trailing))
            }
        }
        .ignoresSafeArea()
        .onAppear { moveCamera(animated: false) }
        .onChange(of: store.viewTick) { _, _ in moveCamera(animated: true) }
        .animation(.easeInOut(duration: 0.25), value: menuOpen)
    }

    // ---------- the map ----------
    private var map: some View {
        Button(action: openMenu) {
            Map(position: $camera, interactionModes: []) {
                if let s = store.snap {
                    ForEach(Array(s.lines.enumerated()), id: \.offset) { _, line in
                        let pts = line.coords.map { CLLocationCoordinate2D(latitude: $0[0], longitude: $0[1]) }
                        MapPolyline(coordinates: pts)
                            .stroke(.white.opacity(0.8), style: StrokeStyle(lineWidth: 10, lineCap: .round, lineJoin: .round))
                        MapPolyline(coordinates: pts)
                            .stroke(Color(hex: line.color), style: StrokeStyle(lineWidth: 5.5, lineCap: .round, lineJoin: .round))
                    }
                    ForEach(Array(s.dots.enumerated()), id: \.offset) { _, d in
                        Annotation("", coordinate: CLLocationCoordinate2D(latitude: d.lat, longitude: d.lon), anchor: .center) {
                            Circle().fill(Color(hex: d.color)).frame(width: 18, height: 18)
                                .overlay(Circle().stroke(.white, lineWidth: 3))
                        }
                    }
                }
            }
            .mapStyle(mapStyle)
            .mapControlVisibility(.hidden)
            .environment(\.colorScheme, store.snap?.settings.style == "dark" ? .dark : .light)
        }
        .buttonStyle(BareButton())
        .disabled(menuOpen)
        .onMoveCommand { dir in
            guard !menuOpen else { return }
            switch dir {
            case .left: store.step(-1); flashHint()
            case .right: store.step(1); flashHint()
            default: break
            }
        }
        .onPlayPauseCommand { if !menuOpen { openMenu() } }
    }

    private var mapStyle: MapStyle {
        switch store.snap?.settings.style {
        case "satellite": return .hybrid(elevation: .flat, pointsOfInterest: .excludingAll)
        default: return .standard(elevation: .flat, pointsOfInterest: .excludingAll)
        }
    }

    /// Fits the map to the view's box, leaving room for the title at the top and the place names at the bottom.
    private func moveCamera(animated: Bool) {
        guard let v = store.snap?.view else { return }
        let h = max(v.north - v.south, 1)
        let north = min(85, v.north + h * 0.2), south = max(-85, v.south - h * 0.1)
        let nw = MKMapPoint(CLLocationCoordinate2D(latitude: north, longitude: v.west))
        let se = MKMapPoint(CLLocationCoordinate2D(latitude: south, longitude: v.east))
        let rect = MKMapRect(x: min(nw.x, se.x), y: min(nw.y, se.y), width: abs(se.x - nw.x), height: abs(se.y - nw.y))
        if animated { withAnimation(.easeInOut(duration: 1.6)) { camera = .rect(rect) } } else { camera = .rect(rect) }
    }

    // ---------- words on top of the map ----------
    private var shades: some View {
        VStack(spacing: 0) {
            LinearGradient(colors: [.black.opacity(0.8), .black.opacity(0.55), .clear], startPoint: .top, endPoint: .bottom).frame(height: 260)
            Spacer()
            LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .top, endPoint: .bottom).frame(height: 140)
        }
        .allowsHitTesting(false)
        .colorScheme(.dark)
    }

    @ViewBuilder
    private func overlays(_ s: Snapshot) -> some View {
        VStack(spacing: 0) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("Where We've Been").font(.system(size: 64, weight: .semibold)).foregroundStyle(Color.warm)
                        .shadow(color: Color(hex: "#FFB547").opacity(0.6), radius: 14)
                    Text(s.view.label.uppercased()).font(.system(size: 30, weight: .medium)).tracking(3).foregroundStyle(Color.soft)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 6) {
                    if s.miles > 0 { stat(s.miles.formatted(), "miles travelled") }
                    stat(s.trips.formatted(), s.trips == 1 ? "trip" : "trips")
                }
            }
            .padding(.top, 50).padding(.horizontal, 80)
            Spacer()
            if !store.toast.isEmpty {
                Text(store.toast).font(.system(size: 30)).padding(.horizontal, 30).padding(.vertical, 16)
                    .background(Color(hex: "#10232C").opacity(0.95), in: RoundedRectangle(cornerRadius: 18))
                    .padding(.bottom, 24)
            } else if hint {
                Text("Swipe left or right to change the map · Click for the menu").font(.system(size: 26))
                    .padding(.horizontal, 26).padding(.vertical, 12).background(.black.opacity(0.7), in: Capsule()).padding(.bottom, 24)
            }
            if s.settings.ticker && !s.ticker.isEmpty { Ticker(text: s.ticker).frame(height: 56).padding(.bottom, 36) }
        }
        .allowsHitTesting(false)
        .animation(.easeInOut, value: store.toast)
    }

    private func stat(_ n: String, _ label: String) -> some View {
        (Text(n).font(.system(size: 44, weight: .semibold)).foregroundColor(.white) + Text("  " + label).font(.system(size: 28)).foregroundColor(Color.soft))
            .shadow(color: .black, radius: 8)
    }

    private func openMenu() { store.refreshAddress(); menuOpen = true; store.menuOpen = true }
    private func closeMenu() { menuOpen = false; store.menuOpen = false }
    private func flashHint() {
        hint = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { hint = false }
    }
}

// Place names drifting along the bottom of the screen.
struct Ticker: View {
    let text: String
    @State private var width: CGFloat = 0
    private let speed: Double = 90  // points a second

    var body: some View {
        GeometryReader { geo in
            TimelineView(.animation) { tl in
                let total = Double(width + geo.size.width)
                let t = tl.date.timeIntervalSinceReferenceDate
                let x = geo.size.width - CGFloat(total > 0 ? (t * speed).truncatingRemainder(dividingBy: total) : 0)
                Text(text)
                    .font(.system(size: 38))
                    .foregroundStyle(Color.tickerGold)
                    .shadow(color: Color(hex: "#FFB547").opacity(0.6), radius: 10)
                    .fixedSize()
                    .background(GeometryReader { g in Color.clear.onAppear { width = g.size.width }.onChange(of: text) { _, _ in width = g.size.width } })
                    .offset(x: x)
            }
        }
        .clipped()
    }
}
