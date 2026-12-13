import UIKit
import MapKit

/// One plant on the map. `photo` is its small picture, drawn as the pin.
final class PlantPin: MKPointAnnotation {
    let id: String
    let photo: UIImage?
    init(id: String, name: String, lat: Double, lon: Double, photo: UIImage?) {
        self.id = id; self.photo = photo
        super.init()
        title = name
        coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lon)
    }
}

/// A pin that can be picked up and dragged (a plain annotation view does not move through the drag states by itself).
final class PhotoPinView: MKAnnotationView {
    override func setDragState(_ newState: MKAnnotationView.DragState, animated: Bool) {
        switch newState {
        case .starting:
            UIView.animate(withDuration: 0.15) { self.transform = CGAffineTransform(scaleX: 1.25, y: 1.25) }
            super.setDragState(.dragging, animated: animated)
        case .ending, .canceling:
            UIView.animate(withDuration: 0.15) { self.transform = .identity }
            super.setDragState(.none, animated: animated)
        default:
            super.setDragState(newState, animated: animated)
        }
    }
}

/// The map inside the app (Apple's map; the map picture needs a signal). Two uses:
/// looking: every find is a pin showing its photo, and a pin's (i) button opens that plant;
/// editing: one pin, which is pressed, held and dragged to the right place, then Done.
/// `finish` is called exactly once: ["open": id], ["lat": .., "lon": ..], or nil when the map is just closed.
final class MapScreen: UIViewController, MKMapViewDelegate {
    private let pins: [PlantPin]
    private let editing: Bool
    private let focus: PlantPin?
    private let start: MKCoordinateRegion?
    private var finish: (([String: Any]?) -> Void)?
    private let map = MKMapView()
    private let coordLabel = UILabel()

    init(pins: [PlantPin], editId: String?, focusId: String?, start: MKCoordinateRegion?, finish: @escaping ([String: Any]?) -> Void) {
        self.pins = pins; self.editing = editId != nil; self.start = start; self.finish = finish
        self.focus = pins.first { $0.id == (editId ?? focusId) }
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { fatalError("not used") }

    /// Draws a photo as a round pin with a white ring and a point at the bottom; the point sits on the plant's spot.
    static func pinImage(_ photo: UIImage?) -> UIImage {
        let d: CGFloat = 52, tail: CGFloat = 10, size = CGSize(width: d, height: d + tail)
        return UIGraphicsImageRenderer(size: size).image { ctx in
            let c = ctx.cgContext
            c.setShadow(offset: CGSize(width: 0, height: 1), blur: 3, color: UIColor.black.withAlphaComponent(0.45).cgColor)
            UIColor.white.setFill()
            let point = UIBezierPath(); point.move(to: CGPoint(x: d / 2 - 9, y: d - 6)); point.addLine(to: CGPoint(x: d / 2, y: d + tail - 1)); point.addLine(to: CGPoint(x: d / 2 + 9, y: d - 6)); point.close(); point.fill()
            UIBezierPath(ovalIn: CGRect(x: 1, y: 1, width: d - 2, height: d - 2)).fill()
            c.setShadow(offset: .zero, blur: 0, color: nil)
            let inner = CGRect(x: 4, y: 4, width: d - 8, height: d - 8)
            UIBezierPath(ovalIn: inner).addClip()
            if let p = photo, p.size.width > 0, p.size.height > 0 {
                let s = max(inner.width / p.size.width, inner.height / p.size.height), w = p.size.width * s, h = p.size.height * s
                p.draw(in: CGRect(x: inner.midX - w / 2, y: inner.midY - h / 2, width: w, height: h))
            } else {
                UIColor(red: 0.29, green: 0.47, blue: 0.29, alpha: 1).setFill(); c.fill(inner)
                let leaf = UIImage(systemName: "leaf.fill")?.withTintColor(.white, renderingMode: .alwaysOriginal)
                leaf?.draw(in: inner.insetBy(dx: 11, dy: 11))
            }
        }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        title = editing ? "Move the pin" : (pins.count == 1 ? (pins[0].title ?? "Map") : "My finds")
        if editing {
            navigationItem.leftBarButtonItem = UIBarButtonItem(barButtonSystemItem: .cancel, target: self, action: #selector(close))
            navigationItem.rightBarButtonItem = UIBarButtonItem(barButtonSystemItem: .done, target: self, action: #selector(done))
        } else {
            navigationItem.leftBarButtonItem = UIBarButtonItem(title: "Close", style: .plain, target: self, action: #selector(close))
        }
        map.frame = view.bounds; map.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        map.delegate = self; map.mapType = .hybrid; map.showsCompass = true; map.showsScale = true
        map.accessibilityIdentifier = "bloomMap"
        // Shows the blue "you are here" dot only if location is already allowed; the map never asks by itself.
        let auth = CLLocationManager().authorizationStatus
        map.showsUserLocation = auth == .authorizedWhenInUse || auth == .authorizedAlways
        view.addSubview(map)

        let style = UISegmentedControl(items: ["Satellite", "Map"])
        style.selectedSegmentIndex = 0; style.addTarget(self, action: #selector(styleChanged(_:)), for: .valueChanged)
        style.backgroundColor = UIColor.systemBackground.withAlphaComponent(0.85)
        style.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(style)
        var rules = [style.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 10), style.centerXAnchor.constraint(equalTo: view.centerXAnchor)]

        if editing {
            let hint = UILabel()
            hint.text = "Press and hold the pin, then drag it to the plant. Zoom in for a closer look."
            hint.numberOfLines = 0; hint.textAlignment = .center; hint.font = .preferredFont(forTextStyle: .subheadline)
            coordLabel.font = .monospacedDigitSystemFont(ofSize: 13, weight: .regular); coordLabel.textColor = .secondaryLabel; coordLabel.textAlignment = .center
            let stack = UIStackView(arrangedSubviews: [hint, coordLabel]); stack.axis = .vertical; stack.spacing = 4
            stack.isLayoutMarginsRelativeArrangement = true; stack.layoutMargins = UIEdgeInsets(top: 10, left: 14, bottom: 10, right: 14)
            let box = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial)); box.layer.cornerRadius = 12; box.clipsToBounds = true
            box.translatesAutoresizingMaskIntoConstraints = false; stack.translatesAutoresizingMaskIntoConstraints = false
            box.contentView.addSubview(stack); view.addSubview(box)
            rules += [stack.topAnchor.constraint(equalTo: box.contentView.topAnchor), stack.bottomAnchor.constraint(equalTo: box.contentView.bottomAnchor),
                      stack.leadingAnchor.constraint(equalTo: box.contentView.leadingAnchor), stack.trailingAnchor.constraint(equalTo: box.contentView.trailingAnchor),
                      box.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12), box.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -12),
                      box.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -12)]
        }
        NSLayoutConstraint.activate(rules)

        map.addAnnotations(pins)
        if let s = start {
            map.setRegion(s, animated: false)
        } else if let f = focus {
            map.setRegion(MKCoordinateRegion(center: f.coordinate, latitudinalMeters: editing ? 160 : 500, longitudinalMeters: editing ? 160 : 500), animated: false)
        } else {
            map.showAnnotations(pins, animated: false)
        }
        showCoordinate()
    }

    private func showCoordinate() {
        guard editing, let p = focus else { return }
        coordLabel.text = String(format: "%.5f, %.5f", p.coordinate.latitude, p.coordinate.longitude)
    }

    @objc private func styleChanged(_ s: UISegmentedControl) { map.mapType = s.selectedSegmentIndex == 0 ? .hybrid : .standard }
    @objc private func close() { end(nil) }
    @objc private func done() {
        guard let p = focus else { return end(nil) }
        end(["lat": p.coordinate.latitude, "lon": p.coordinate.longitude])
    }
    private func end(_ value: [String: Any]?) {
        let f = finish; finish = nil
        dismiss(animated: true) { f?(value) }
    }

    // MARK: the pins
    func mapView(_ mapView: MKMapView, viewFor annotation: MKAnnotation) -> MKAnnotationView? {
        guard let pin = annotation as? PlantPin else { return nil }
        let v = (mapView.dequeueReusableAnnotationView(withIdentifier: "plant") as? PhotoPinView) ?? PhotoPinView(annotation: pin, reuseIdentifier: "plant")
        v.annotation = pin
        let img = MapScreen.pinImage(pin.photo)
        v.image = img
        v.centerOffset = CGPoint(x: 0, y: -img.size.height / 2)   // the point of the pin, not its middle, marks the spot
        v.isDraggable = editing
        v.canShowCallout = !editing
        v.accessibilityLabel = pin.title
        if !editing { v.rightCalloutAccessoryView = UIButton(type: .detailDisclosure) }
        return v
    }
    func mapView(_ mapView: MKMapView, annotationView view: MKAnnotationView, calloutAccessoryControlTapped control: UIControl) {
        if let pin = view.annotation as? PlantPin { end(["open": pin.id]) }
    }
    func mapView(_ mapView: MKMapView, annotationView view: MKAnnotationView, didChange newState: MKAnnotationView.DragState, fromOldState oldState: MKAnnotationView.DragState) {
        if newState == .none || newState == .ending { showCoordinate() }
    }
}
