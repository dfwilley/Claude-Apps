"""Draws the Apple TV icon and Top Shelf pictures for Travel Map (run once; the PNGs are checked in).
Usage, from native/travel-map-tv: python3 tools/make-icons.py
The icon is three layers (sea and land, the track, the end points) so tvOS can tilt them when it is highlighted."""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = "TravelMapTV/Assets.xcassets"
INFO = {"author": "xcode", "version": 1}
SEA_TOP, SEA_BOTTOM = (18, 92, 140), (8, 40, 66)
LAND = (218, 205, 168)
RED, WHITE, GOLD = (255, 59, 47), (255, 255, 255), (255, 213, 138)


def write_json(path, obj):
    os.makedirs(path, exist_ok=True)
    with open(os.path.join(path, "Contents.json"), "w") as f:
        json.dump(obj, f, indent=2)


def back(w, h):
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(SEA_TOP, SEA_BOTTOM)))
    # Faint latitude and longitude lines.
    for i in range(1, 5):
        y = h * i / 5
        d.line([(0, y), (w, y)], fill=(40, 110, 155), width=max(1, w // 400))
    for i in range(1, 8):
        x = w * i / 8
        d.line([(x, 0), (x, h)], fill=(40, 110, 155), width=max(1, w // 400))
    # Two simple land shapes, like the edge of two continents across a sea.
    s = w / 400
    left = [(0, 40), (70, 30), (120, 60), (135, 110), (110, 160), (80, 200), (60, 240), (0, 240)]
    right = [(400, 20), (300, 15), (255, 50), (265, 95), (240, 130), (270, 175), (330, 200), (360, 240), (400, 240)]
    for poly in (left, right):
        d.polygon([(x * s, y * h / 240) for x, y in poly], fill=LAND)
    return im.filter(ImageFilter.GaussianBlur(w / 800))


def curve(w, h):
    pts = []
    for i in range(61):
        t = i / 60
        x = w * (0.16 + 0.68 * t)
        y = h * (0.66 - 0.36 * math.sin(math.pi * t) + 0.06 * math.sin(3 * math.pi * t))
        pts.append((x, y))
    return pts


def middle(w, h):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts, lw = curve(w, h), max(2, round(h * 0.045))
    d.line(pts, fill=WHITE + (235,), width=round(lw * 1.9), joint="curve")
    d.line(pts, fill=RED + (255,), width=lw, joint="curve")
    return im


def front(w, h):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts, r = curve(w, h), h * 0.055
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5], fill=GOLD + (90,))
        d.ellipse([x - r, y - r, x + r, y + r], fill=WHITE + (255,))
        d.ellipse([x - r * 0.55, y - r * 0.55, x + r * 0.55, y + r * 0.55], fill=RED + (255,))
    return im


def stack(name, sizes):
    """sizes: list of (scale, w, h)."""
    base = os.path.join(OUT, "App Icon & Top Shelf Image.brandassets", name + ".imagestack")
    write_json(base, {"info": INFO, "layers": [{"filename": f"{n}.imagestacklayer"} for n in ("Front", "Middle", "Back")]})
    for layer, fn in (("Front", front), ("Middle", middle), ("Back", back)):
        lp = os.path.join(base, layer + ".imagestacklayer")
        write_json(lp, {"info": INFO})
        cp = os.path.join(lp, "Content.imageset")
        images = []
        for scale, w, h in sizes:
            fname = f"{layer.lower()}-{w}x{h}.png"
            os.makedirs(cp, exist_ok=True)
            fn(w, h).save(os.path.join(cp, fname))
            images.append({"idiom": "tv", "scale": scale, "filename": fname})
        write_json(cp, {"images": images, "info": INFO})


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def shelf(name, w1, h1):
    path = os.path.join(OUT, "App Icon & Top Shelf Image.brandassets", name + ".imageset")
    images = []
    for scale, k in (("1x", 1), ("2x", 2)):
        w, h = w1 * k, h1 * k
        im = back(w, h).convert("RGBA")
        im.alpha_composite(middle(w, h))
        im.alpha_composite(front(w, h))
        d = ImageDraw.Draw(im)
        d.text((w * 0.05, h * 0.08), "Where We've Been", font=font(round(h * 0.11)), fill=(255, 225, 168))
        fname = f"{name.lower().replace(' ', '-')}-{w}x{h}.png"
        os.makedirs(path, exist_ok=True)
        im.convert("RGB").save(os.path.join(path, fname))
        images.append({"idiom": "tv", "scale": scale, "filename": fname})
    write_json(path, {"images": images, "info": INFO})


write_json(OUT, {"info": INFO})
write_json(os.path.join(OUT, "App Icon & Top Shelf Image.brandassets"), {"assets": [
    {"filename": "App Icon - App Store.imagestack", "idiom": "tv", "role": "primary-app-icon", "size": "1280x768"},
    {"filename": "App Icon.imagestack", "idiom": "tv", "role": "primary-app-icon", "size": "400x240"},
    {"filename": "Top Shelf Image Wide.imageset", "idiom": "tv", "role": "top-shelf-image-wide", "size": "2320x720"},
    {"filename": "Top Shelf Image.imageset", "idiom": "tv", "role": "top-shelf-image", "size": "1920x720"},
], "info": INFO})
stack("App Icon", [("1x", 400, 240), ("2x", 800, 480)])
stack("App Icon - App Store", [("1x", 1280, 768)])
shelf("Top Shelf Image", 1920, 720)
shelf("Top Shelf Image Wide", 2320, 720)
print("done")
