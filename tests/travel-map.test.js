// Tests the land grid, the LED layout and KML reading of Travel Map. Run: node tests/travel-map.test.js
const path = require("path");
const TM = require(path.join(__dirname, "../travel-map/core.js"));
const LAND = require(path.join(__dirname, "../travel-map/land.js"));
const assert = require("assert");

// Land grid: known land and sea spots
const mask = TM.decodeLand(LAND);
assert.equal(mask.W, 1440); assert.equal(mask.H, 720);
for (const [lat, lon, name] of [[32.2, -110.9, "Tucson"], [48.85, 2.35, "Paris"], [-25, 134, "Australia"], [64.8, -147.7, "Fairbanks"], [-33.9, 18.6, "Cape Town"]]) assert(TM.isLand(mask, lat, lon), name + " is land");
for (const [lat, lon, name] of [[30, -40, "Atlantic"], [0, -150, "Pacific"], [-30, 80, "Indian Ocean"], [43, 34, "Black Sea"]]) assert(!TM.isLand(mask, lat, lon), name + " is sea");

// Grid fits the screen and points land in the right cells
for (const v of TM.VIEWS.filter((v) => v.west != null)) {
  const g = TM.makeGrid(v, 1800, 900, 12);
  assert(g.cols * 12 <= 1800 && g.rows * 12 <= 900, v.id + " fits");
  assert(g.cols > 40 && g.rows > 30, v.id + " has enough LEDs " + g.cols + "x" + g.rows);
  const mid = TM.toCell(g, (v.north + v.south) / 2, (v.east + v.west) / 2);
  assert(mid && Math.abs(mid[0] - g.cols / 2) <= 1 && Math.abs(mid[1] - g.rows / 2) <= 1, v.id + " middle in the middle");
  const [la, lo] = TM.cellCenter(g, mid[0], mid[1]);
  assert.deepEqual(TM.toCell(g, la, lo), mid, v.id + " cell center round trip");
}
const us = TM.makeGrid(TM.VIEWS.find((v) => v.id === "us"), 1800, 900, 12);
assert.equal(TM.toCell(us, 51.5, -0.12), null, "London is off the US map");
const tus = TM.toCell(us, 32.2, -110.9), nyc = TM.toCell(us, 40.7, -74);
assert(tus[0] < nyc[0] && tus[1] > nyc[1], "Tucson is left of and below New York");
const land = TM.landCells(us, mask);
assert.equal(land[tus[1] * us.cols + tus[0]], 1, "Tucson LED is land");
const gulf = TM.toCell(us, 26, -90);
assert.equal(land[gulf[1] * us.cols + gulf[0]], 0, "Gulf of Mexico LED is sea");

// Lit cells: a place is a place even where a track passes, tracks light a run of LEDs, switched-off layers stay dark
const layers = [
  { id: "a", on: true, color: "#FFB547", places: [{ name: "Tucson", lat: 32.2, lon: -110.9 }], tracks: [[[32.2, -110.9], [33.4, -112.0], [36.05, -112.14]]] },
  { id: "b", on: false, color: "#4FD8FF", places: [{ name: "Boston", lat: 42.36, lon: -71.06 }], tracks: [] },
];
const lit = TM.litCells(us, layers);
const at = (c) => lit.get(c[1] * us.cols + c[0]);
assert(at(tus).place && at(tus).names[0] === "Tucson");
assert(at(TM.toCell(us, 36.05, -112.14)) && !at(TM.toCell(us, 36.05, -112.14)).place, "Grand Canyon end of track is lit, not a place");
assert(!at(TM.toCell(us, 42.36, -71.06)), "switched-off layer stays dark");
assert(lit.size >= 8, "track lights a run of LEDs: " + lit.size);
// Tracks crossing the date line don't draw across the whole world
const world = TM.makeGrid(TM.VIEWS[0], 1800, 900, 12);
const dl = TM.litCells(world, [{ on: true, color: "#FFB547", places: [], tracks: [[[60, 170], [60, -170]]] }]);
assert(dl.size < 12, "date line track stays short: " + dl.size);

// Fitting a view around the places
const fv = TM.fitView(layers);
assert(fv.west < -110.9 && fv.east > -112 && fv.north > 36 && fv.south < 32.2);
assert.equal(TM.fitView([]).west, -180, "nothing lit: whole world");

// KML: Google Earth places, lines, gx:Track, CDATA names and entities. Made-up data.
const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><name>Made-up trip &amp; more</name>
<Style id="s"><IconStyle><Icon><href>x</href></Icon></IconStyle></Style>
<Folder><name>Day 1</name>
<Placemark><name><![CDATA[Grand Canyon <b>village</b>]]></name><Point><coordinates>-112.14,36.05,0</coordinates></Point></Placemark>
<Placemark><name>Drive</name><LineString><coordinates>-110.9,32.2,0 -111.5,33.0,0
 -112.0,33.4,0</coordinates></LineString></Placemark>
<Placemark><name>Flight</name><gx:Track><when>2024-01-01T10:00:00Z</when><gx:coord>-110.9 32.1 800</gx:coord><gx:coord>-111.9 33.4 1200</gx:coord></gx:Track></Placemark>
<Placemark><name>Park</name><Polygon><outerBoundaryIs><LinearRing><coordinates>-110,31 -109,31 -109,32 -110,31</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>
</Folder></Document></kml>`;
const k = TM.parseKML(kml, "x.kml");
assert.equal(k.name, "Made-up trip & more");
assert.deepEqual(k.places, [{ name: "Grand Canyon village", lat: 36.05, lon: -112.14 }]);
assert.equal(k.tracks.length, 3);
assert.deepEqual(k.tracks[0][0], [32.2, -110.9]);
assert.deepEqual(k.tracks[1][1], [33.4, -111.9]);
assert.throws(() => TM.parseKML("<html></html>"), /isn't a KML/);
assert.throws(() => TM.parseKML("<kml><Document><name>Empty</name></Document></kml>"), /no places/);
assert.equal(TM.parseKML("<kml><Placemark><Point><coordinates>10,20</coordinates></Point></Placemark></kml>", "Our Trip.kml").name, "Our Trip");

// Tracker files (SPOT and the like): many same-named points become a track plus the stops where it stayed
const crumbs = [];
const stay = (lat, lon, addr, startHour, n) => { for (let i = 0; i < n; i++) crumbs.push([lat + i * 0.001, lon, addr, startHour + i]); };
stay(48.21, 16.37, "Donaukanal, Vienna, Vienna, 1020, Austria", 0, 4);        // 3 hours in Vienna
for (let i = 1; i <= 5; i++) crumbs.push([48.21 + i * 0.03, 16.37 - i * 0.2, "Somewhere, Lower Austria, Austria", 3 + i * 0.2]); // sailing
stay(48.23, 15.33, "Gemeinde Melk, Lower Austria, 3390, Austria", 5, 3);      // 2 hours in Melk
const spot = `<kml><Document><name>River trip</name>${crumbs.map(([la, lo, ad, h]) => `<Placemark><name>Tracker</name><address>${ad}</address>
  <TimeStamp><when>2023-10-0${1 + Math.floor(h / 24)}T${String(Math.floor(h % 24)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}:00Z</when></TimeStamp>
  <Point><coordinates>${lo},${la},0</coordinates></Point></Placemark>`).join("")}</Document></kml>`;
const r = TM.parseKML(spot);
assert.equal(r.tracks.length, 1, "points became a track");
assert.deepEqual(r.places.map((p) => p.name), ["Vienna", "Melk"]);

// Town names from Google Earth addresses
const T = TM.townFromAddress;
assert.equal(T("Regensburger Straße, Thanöd, Bavaria, 94036, Germany"), "Thanöd");
assert.equal(T("14 Port de Grenelle, Paris, Ile-de-France, 75015, France"), "Paris");
assert.equal(T("KG Leopoldstadt, Vienna, 1020, Austria"), "Vienna");
assert.equal(T("DN57, Orșova, Romania"), "Orșova");
assert.equal(T("Стевана Мокрањца, Majdanpek Municipality, Central Serbia, Serbia"), "Majdanpek");
assert.equal(T("De Ruijterkade, Amsterdam, North Holland, 1011AC, Netherlands"), "Amsterdam");
assert.equal(T("11, Bulgaria"), "Bulgaria");
assert.equal(T(""), "");

// Long gaps split a track (tracker off during a flight)
assert.equal(TM.splitTrack([[32, -110], [32.1, -110], [44, 24], [44.1, 24]]).length, 2);

// Saved data: cleaning, typed places, colors, ticker names, totals
const data = TM.cleanData({ layers: [{ id: "x", name: "A", color: "#FFB547", places: [{ name: "Rome", lat: "41.9", lon: 12.5 }, { name: "bad", lat: "x", lon: 1 }], tracks: [[[1, 2]], [[1, 2], [1, 3]]] }, { name: "no id" }] });
assert.equal(data.layers.length, 1); assert.equal(data.layers[0].places.length, 1); assert.equal(data.layers[0].tracks.length, 1);
const L = TM.addPlace(data, { name: "Juneau", lat: 58.3, lon: -134.4 });
assert(L.typed && L.color !== "#FFB547", "typed places get their own color");
TM.addPlace(data, { name: "rome", lat: 41.9, lon: 12.5 });
assert.equal(data.layers.length, 2);
assert.deepEqual(TM.tickerNames(data.layers), ["Rome", "Juneau"]);
const tot = TM.totals(data.layers);
assert.equal(tot.places, 3); assert.equal(tot.named, 2); assert(tot.miles > 60 && tot.miles < 75, "1° of longitude near the equator ≈ 69 mi: " + tot.miles);
assert.equal(TM.cleanData(null).layers.length, 0);

// Sample layer is marked as a sample and is valid
const s = TM.cleanData({ layers: [TM.sampleLayer()] }).layers[0];
assert(s.sample && s.places.length >= 5 && s.tracks.length >= 1);

console.log("travel-map: all tests passed");
