# Makes land.js: a land/water grid of the whole world, 4 cells per degree, from Natural Earth's
# 1:50m land shapes (public domain, https://www.naturalearthdata.com/). Run once; the app never needs it.
#   python3 make-land.py ne_50m_land.geojson > ../land.js
import json, sys
from PIL import Image, ImageDraw
K = 4; W, H = 360 * K, 180 * K
img = Image.new("1", (W, H), 0); d = ImageDraw.Draw(img)
xy = lambda ring: [((lon + 180) * K, (90 - lat) * K) for lon, lat in ring]
for f in json.load(open(sys.argv[1]))["features"]:
    g = f["geometry"]; polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    for p in polys:
        d.polygon(xy(p[0]), fill=1)
        for hole in p[1:]: d.polygon(xy(hole), fill=0)
px = img.load(); rows = []
for y in range(H):
    runs, cur, n = [], 0, 0
    for x in range(W):
        v = px[x, y]
        if v == cur: n += 1
        else: runs.append(n); cur = v; n = 1
    runs.append(n)
    rows.append(",".join(format(r, "x") for r in runs))
print("// World land grid made by tools/make-land.py from Natural Earth 1:50m land (public domain).")
print("// One row per quarter degree of latitude from 90N; each row is run lengths in hex, water first.")
print('(function (root) { const LAND = { K: %d, rows: "%s" };' % (K, ";".join(rows)))
print('if (typeof module !== "undefined" && module.exports) module.exports = LAND; else root.LAND = LAND; })(typeof self !== "undefined" ? self : this);')
