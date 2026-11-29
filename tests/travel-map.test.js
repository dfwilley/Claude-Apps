// Tests the map views and KML reading of Travel Map. Run: node tests/travel-map.test.js
const path = require("path");
const TM = require(path.join(__dirname, "../travel-map/core.js"));
const assert = require("assert");

const layers = [
  { id: "a", on: true, color: "#FF3B2F", places: [{ name: "Stop", lat: 10, lon: 10 }], tracks: [[[32.2, -110.9], [33.4, -112.0], [36.05, -112.14]]] },
  { id: "b", on: false, color: "#1E7BFF", places: [{ name: "Boston", lat: 42.36, lon: -71.06 }], tracks: [] },
  { id: "c", on: true, color: "#E5197F", places: [{ name: "Juneau", lat: 58.3, lon: -134.4 }], tracks: [] },
];
// Only tracks are drawn for a trip that has them; typed-in places (no track) still show
assert.deepEqual(TM.drawnPlaces(layers[0]), []);
assert.equal(TM.drawnPlaces(layers[2]).length, 1);
// A track over the date line keeps going the short way
assert.deepEqual(TM.unwrap([[60, 170], [60, -170], [61, -160]]), [[60, 170], [60, 190], [61, 200]]);

// Fitting a view around the places
const fv = TM.fitView(layers);
assert(fv.west < -134.4 && fv.east > -110.9 && fv.north > 58.3 && fv.south < 32.2, "fits the track and Juneau");
assert(fv.south > 10, "a trip's stop points don't stretch the view: " + fv.south);
assert(TM.fitView([layers[1]]).west === -180, "switched-off layers are left out");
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
assert.equal(TM.splitTrack([[32, -110], [32.1, -110], [32.2, -110], [44, 24], [44.1, 24], [44.2, 24]]).length, 2);
assert.deepEqual(TM.splitTrack([[32, -110], [32.1, -110], [44, 24], [44.1, 24], [44.2, 24]]), [[[44, 24], [44.1, 24], [44.2, 24]]], "two-reading scrap left out");
assert.equal(TM.splitTrack([[32, -110], [32.1, -110]]).length, 1, "a short track on its own is kept");

// Saved data: cleaning, typed places, colors, ticker names, totals
const data = TM.cleanData({ layers: [{ id: "x", name: "A", color: "#FF3B2F", places: [{ name: "Rome", lat: "41.9", lon: 12.5 }, { name: "bad", lat: "x", lon: 1 }], tracks: [[[1, 2]], [[1, 2], [1, 3]]] }, { name: "no id" }] });
assert.equal(data.layers.length, 1); assert.equal(data.layers[0].places.length, 1); assert.equal(data.layers[0].tracks.length, 1);
const L = TM.addPlace(data, { name: "Juneau", lat: 58.3, lon: -134.4 });
assert(L.typed && L.color !== "#FF3B2F", "typed places get their own color");
TM.addPlace(data, { name: "rome", lat: 41.9, lon: 12.5 });
assert.equal(data.layers.length, 2);
assert.deepEqual(TM.tickerNames(data.layers), ["Rome", "Juneau"]);
const tot = TM.totals(data.layers);
assert.equal(tot.places, 3); assert.equal(tot.named, 2); assert(tot.miles > 60 && tot.miles < 75, "1° of longitude near the equator ≈ 69 mi: " + tot.miles);
assert.equal(TM.cleanData(null).layers.length, 0);

// Sample layer is marked as a sample and is valid
const s = TM.cleanData({ layers: [TM.sampleLayer()] }).layers[0];
assert(s.sample && s.places.length >= 5 && s.tracks.length >= 1);


// One trip per Google Earth folder (inside a wrapping "My Trips" folder too); files without folders stay one trip
const fold = (n, c) => `<Folder><name>${n}</name><Placemark><name>l</name><LineString><coordinates>${c}</coordinates></LineString></Placemark></Folder>`;
const multi = `<kml><Document><name>All</name><Folder><name>My Trips</name>${fold("Made-up Alaska", "-150,61 -149,62")}${fold("Made-up Italy", "12,42 13,43")}<Folder><name>Empty</name></Folder></Folder></Document></kml>`;
assert.deepEqual(TM.parseKMLTrips(multi, "a.kml").map((t) => t.name), ["Made-up Alaska", "Made-up Italy"]);
assert.deepEqual(TM.parseKMLTrips(`<kml><Document><name>One</name>${fold("Only", "1,1 2,2")}</Document></kml>`).map((t) => t.name), ["One"]);
assert.equal(TM.parseKMLTrips(`<kml><Document>${fold("A", "1,1 2,2")}${fold("B", "3,3 4,4")}<Placemark><name>Loose</name><Point><coordinates>5,5</coordinates></Point></Placemark></Document></kml>`, "f.kml").length, 3, "places outside the folders make one more trip");
assert.throws(() => TM.parseKMLTrips("hello"), /isn't a KML/);
// Dropbox share links become links the page can read
assert.equal(TM.dropboxDirect("https://www.dropbox.com/scl/fi/abc123/Trips.kmz?rlkey=xyz&st=q1&dl=0"), "https://dl.dropboxusercontent.com/scl/fi/abc123/Trips.kmz?rlkey=xyz");
assert.equal(TM.dropboxDirect("https://www.dropbox.com/s/abc/Trips.kmz?dl=0"), "https://dl.dropboxusercontent.com/s/abc/Trips.kmz");
assert.equal(TM.dropboxDirect("https://example.com/s/abc/Trips.kmz"), "");
assert.equal(TM.dropboxDirect("not a link"), "");
assert(TM.cleanData({ layers: [{ id: "d", src: true, tracks: [] }] }).layers[0].src, "Dropbox trips stay marked");

// ---------- the Apple TV app's rules (native/travel-map-tv/TravelMapTV/bridge.js) ----------
const TVB = require(path.join(__dirname, "../native/travel-map-tv/TravelMapTV/bridge.js"));
const fresh = TVB.load("{}", "{}");
assert(fresh.hasSample && fresh.lines.length >= 2 && fresh.view.id === "mine", "starts with the sample trips, fitted");
assert.equal(TVB.load("not json", "nor this").layers.length, 1, "bad saved data starts over with the sample");
const two = TVB.handle(JSON.stringify({ type: "kml", name: "all.kml", text: multi }));
assert.equal(two.layers.length, 2); assert(/Added 2 trips/.test(two.note));
TVB.load("{}", "{}");
const tvKml = `<kml><Document><name>Made-up Road Trip</name><Placemark><name>Drive</name><LineString><coordinates>-110.9,32.2 -112.0,33.4 -112.14,36.05</coordinates></LineString></Placemark></Document></kml>`;
let snap = TVB.handle(JSON.stringify({ type: "kml", name: "trip.kml", text: tvKml }));
assert(!snap.hasSample && snap.layers.length === 1, "a real trip replaces the sample");
assert.equal(snap.view.label, "Made-up Road Trip", "the map jumps to the new trip");
assert(/Added "Made-up Road Trip": 0 places and 1 track/.test(snap.note), snap.note);
assert(snap.miles > 200 && snap.trips === 1);
const tid = snap.layers[0].id;
assert(snap.views.some((v) => v.id === "layer:" + tid));
assert(/isn't a KML/.test(TVB.handle(JSON.stringify({ type: "kml", name: "x.kml", text: "hello" })).note));
snap = TVB.handle(JSON.stringify({ type: "place", name: "Juneau", lat: 58.3, lon: -134.4 }));
assert.equal(snap.dots.length, 1, "typed places show as dots");
assert.equal(snap.ticker, "Juneau");
// Stepping goes round the list of views
const nv = snap.views.length;
for (let i = 0; i < nv; i++) snap = TVB.step(1);
assert.equal(snap.view.id, "layer:" + tid);
// Hiding a trip takes its view away; deleting it too
snap = TVB.handle(JSON.stringify({ type: "toggle", id: tid }));
assert(!snap.views.some((v) => v.id === "layer:" + tid) && snap.view.id === "mine");
snap = TVB.toggle(tid);
snap = TVB.handle(JSON.stringify({ type: "delete", id: tid }));
assert.equal(snap.layers.length, 1); assert(/Deleted/.test(snap.note));
// Settings cycle round
assert.equal(TVB.nextStyle().settings.style, "satellite");
assert.equal(TVB.nextStyle().styleLabel, "Dark");
assert.equal(TVB.nextCycle().settings.cycle, 90);
assert.equal(TVB.nextCycle().cycleLabel, "off");
// Saved data reloads the same
const again = TVB.load(JSON.stringify(snap.data), JSON.stringify(TVB.snapshot().settings));
assert.equal(again.layers.length, 1); assert(!again.hasSample);
// Tracks over the date line are cut into pieces MapKit can draw
assert.deepEqual(TVB.mapLines([[60, 170], [60, 190], [61, 200]]), [[[60, 170]], [[60, -170], [61, -160]]].filter((x) => x.length > 1));
assert.deepEqual(TVB.mapLines([[30, -100], [31, -101]]), [[[30, -100], [31, -101]]]);
// The phone page's list leaves out the menu's wording
assert(snap.phone.layers[0].name && snap.phone.layers[0].detail === undefined);

console.log("travel-map: all tests passed");
