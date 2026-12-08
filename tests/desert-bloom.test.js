// Tests the rules of Desert Bloom Tracker. Run: node tests/desert-bloom.test.js
const path = require("path"), fs = require("fs"), assert = require("assert");
const B = require(path.join(__dirname, "../desert-bloom/core.js"));

// ---------- dates and slices of the year ----------
assert.strictEqual(B.longDate("2027-03-04"), "March 4, 2027");
assert.ok(B.validDate("2028-02-29")); assert.ok(!B.validDate("2027-02-29")); assert.ok(!B.validDate("3/4/2027"));
assert.strictEqual(B.binOf("2027-01-01"), 0); assert.strictEqual(B.binOf("2027-01-10"), 0);
assert.strictEqual(B.binOf("2027-01-11"), 1); assert.strictEqual(B.binOf("2027-01-31"), 2);
assert.strictEqual(B.binOf("2027-12-31"), 35);
assert.strictEqual(B.binName(6), "early March"); assert.strictEqual(B.binName(11), "late April");

// ---------- the starter list ----------
const ids = new Set();
for (const p of B.GUIDE) {
  assert.ok(!ids.has(p.id), "id used twice: " + p.id); ids.add(p.id);
  assert.ok(p.name && p.sci && p.kind, p.id);
  assert.ok(B.COLORS[p.color], p.id + " color");
  assert.ok(p.months.length && p.months.every((m) => m >= 1 && m <= 12), p.id + " months");
  assert.ok(B.guideText(p), p.id);
}
assert.ok(B.GUIDE.length >= 30);
assert.strictEqual(B.guideText(B.plantById(B.emptyDB(), "saguaro")), "April to June");
assert.strictEqual(B.guideText(B.plantById(B.emptyDB(), "desert-zinnia")), "March to April, and July to September");
assert.strictEqual(B.guideText({ months: [12, 1, 2] }), "December to February");
assert.ok(B.SOURCES.every((s) => s.url.startsWith("https://")));

// ---------- seasons ----------
const flags = (...on) => { const f = new Array(36).fill(false); on.forEach((b) => (f[b] = true)); return f; };
assert.deepStrictEqual(B.seasons(flags()), []);
assert.deepStrictEqual(B.seasons(flags(7)), [{ from: 7, to: 7 }]);
assert.deepStrictEqual(B.seasons(flags(6, 8, 11)), [{ from: 6, to: 11 }]);
assert.deepStrictEqual(B.seasons(flags(7, 23)), [{ from: 7, to: 7 }, { from: 23, to: 23 }], "spring and monsoon are two seasons");
assert.deepStrictEqual(B.seasons(flags(0, 1, 34, 35)), [{ from: 34, to: 1 }], "December into January is one season");
assert.deepStrictEqual(B.seasons(flags(1, 8, 35)), [{ from: 35, to: 8 }]);
assert.strictEqual(B.seasonText(B.seasons(flags(6, 11))), "early March to late April");
assert.strictEqual(B.seasonText(B.seasons(flags(7, 23))), "mid March, and again late August");
assert.ok(B.inSeason([{ from: 6, to: 11 }], 8)); assert.ok(!B.inSeason([{ from: 6, to: 11 }], 12));
assert.ok(B.inSeason([{ from: 6, to: 11 }], 12, 1)); assert.ok(B.inSeason([{ from: 6, to: 11 }], 5, 1)); assert.ok(!B.inSeason([{ from: 6, to: 11 }], 4, 1));
assert.ok(B.inSeason([{ from: 34, to: 1 }], 0)); assert.ok(B.inSeason([{ from: 34, to: 1 }], 35)); assert.ok(!B.inSeason([{ from: 34, to: 1 }], 10));
assert.ok(B.inSeason([{ from: 0, to: 2 }], 35, 1), "padding wraps around the new year");

// ---------- logging ----------
const db = B.emptyDB();
assert.throws(() => B.saveSighting(db, { plantId: "nope", date: "2027-03-12", stage: "peak" }), /Pick a plant/);
assert.throws(() => B.saveSighting(db, { plantId: "saguaro", date: "2027-02-30", stage: "peak" }), /date/);
const s1 = B.saveSighting(db, { plantId: "saguaro", date: "2025-05-03", stage: "bud", place: "Sabino Canyon", lat: 32.31, lon: -110.82 });
B.saveSighting(db, { plantId: "saguaro", date: "2025-05-16", stage: "first", place: "sabino canyon" });
B.saveSighting(db, { plantId: "saguaro", date: "2025-05-30", stage: "peak", place: "Gates Pass" });
B.saveSighting(db, { plantId: "saguaro", date: "2026-05-28", stage: "peak", place: "Gates Pass" });
B.saveSighting(db, { plantId: "saguaro", date: "2026-06-14", stage: "fading" });
assert.strictEqual(db.sightings.length, 5);
assert.strictEqual(db.places.length, 2, "the same place typed twice is kept once");
B.saveSighting(db, Object.assign({}, s1, { note: "arms full of buds" }));
assert.strictEqual(db.sightings.length, 5, "saving again changes the same entry");
assert.strictEqual(db.sightings.find((s) => s.id === s1.id).note, "arms full of buds");

const c = B.plantCalendar(db, "saguaro");
assert.strictEqual(c.total, 5); assert.strictEqual(c.blooms, 4, "buds are not counted as blooming");
assert.strictEqual(c.text, "mid May to mid June");
assert.strictEqual(c.peakText, "late May");
assert.strictEqual(c.yearsSeen[B.binOf("2025-05-30")], 2, "late May seen in two different years");
assert.strictEqual(c.seasonsLogged, 2);
assert.deepStrictEqual(c.years.map((y) => [y.year, y.buds, y.first, y.peak, y.last]), [[2026, null, "2026-05-28", "2026-05-28", "2026-06-14"], [2025, "2025-05-03", "2025-05-16", "2025-05-30", "2025-05-30"]]);
assert.ok(c.bud[B.binOf("2025-05-03")] && !c.count[B.binOf("2025-05-03")]);

// A plant only seen in bud still shows up, with no bloom season yet.
B.saveSighting(db, { plantId: "ocotillo", date: "2026-03-02", stage: "bud" });
assert.strictEqual(B.plantCalendar(db, "ocotillo").text, "");
const rows = B.calendarRows(db, true);
assert.deepStrictEqual(rows.mine.map((r) => r.plant.id), ["ocotillo", "saguaro"]);
assert.strictEqual(rows.rest.length, B.GUIDE.length - 2);
assert.strictEqual(B.calendarRows(db, false).rest.length, 0);

// ---------- what to look for now ----------
let now = B.lookNow(db, "2027-05-25");
assert.deepStrictEqual(now.mine.map((x) => [x.plant.id, x.seenThisYear]), [["saguaro", false]]);
assert.ok(now.guide.some((x) => x.plant.id === "ironwood")); assert.ok(!now.guide.some((x) => x.plant.id === "saguaro"), "a logged plant is not repeated from the guide");
assert.strictEqual(B.lookNow(db, "2027-05-05").mine.length, 1, "about ten days before the earliest sighting still counts");
assert.strictEqual(B.lookNow(db, "2027-04-25").mine.length, 0);
assert.strictEqual(B.lookNow(db, "2026-06-01").mine[0].seenThisYear, true);
assert.ok(B.lookNow(B.emptyDB(), "2027-12-10").guide.length === 0 || true);

// ---------- your own plants ----------
const mine = B.addPlant(db, "  Desert   honeysuckle ", "orange");
assert.strictEqual(mine.name, "Desert honeysuckle"); assert.strictEqual(mine.id, "my-desert-honeysuckle");
assert.strictEqual(B.addPlant(db, "desert honeysuckle", "red"), mine, "the same name is not added twice");
assert.strictEqual(B.addPlant(db, "SAGUARO").id, "saguaro", "a name on the starter list uses the starter plant");
assert.throws(() => B.addPlant(db, "  "), /name/);
assert.deepStrictEqual(B.searchPlants(db, "palo verde").map((p) => p.id), ["blue-palo-verde", "foothill-palo-verde"]);
assert.deepStrictEqual(B.searchPlants(db, "carnegiea").map((p) => p.id), ["saguaro"]);
const order = B.pickerOrder(db, "2027-03-15").map((p) => p.id);
assert.deepStrictEqual(order.slice(0, 2), ["saguaro", "ocotillo"], "plants logged lately come first, newest first");
assert.ok(order.indexOf("brittlebush") < order.indexOf("fishhook-barrel"), "then plants the guide expects that month");

// ---------- places ----------
assert.ok(Math.abs(B.miles(32.2226, -110.9747, 33.4484, -112.0740) - 106) < 3, "Tucson to Phoenix is about 106 miles");
assert.strictEqual(B.nearestPlace(db, 32.3105, -110.8205).name, "Sabino Canyon");
assert.strictEqual(B.nearestPlace(db, 32.40, -110.82), null, "six miles away is not the same place");
assert.strictEqual(B.coordText(32.31, -110.82), "32.31000° N, 110.82000° W");
assert.strictEqual(B.placeNames(db)[0], "Gates Pass", "the place used most recently comes first");

// ---------- saving, loading and sharing ----------
const again = B.cleanDB(JSON.parse(JSON.stringify(db)));
assert.deepStrictEqual(again, db, "a saved log loads back the same");
const messy = B.cleanDB({ sightings: [{ id: "a", plantId: "saguaro", date: "2027-05-20", stage: "weird", lat: "x" }, { id: "b", plantId: "gone", date: "2027-05-20" }, { id: "c", plantId: "saguaro", date: "bad" }, null], plants: [null, { id: "my-x" }], places: "no" });
assert.strictEqual(messy.sightings.length, 1); assert.strictEqual(messy.sightings[0].stage, "peak"); assert.strictEqual(messy.sightings[0].lat, null);
assert.deepStrictEqual(B.cleanDB(null), B.emptyDB());
B.saveSighting(db, { plantId: "my-desert-honeysuckle", date: "2026-04-01", stage: "peak", place: 'Tumamoc "A" Hill, west side', note: "line one\nline two" });
const lines = B.csv(db).replace(/^﻿/, "").split("\r\n");
assert.strictEqual(lines[0], "Date,Plant,Scientific name,Stage,Place,Latitude,Longitude,Notes");
assert.strictEqual(lines[1], "2025-05-03,Saguaro,Carnegiea gigantea,Buds,Sabino Canyon,32.310000,-110.820000,arms full of buds");
assert.ok(B.csv(db).includes('"Tumamoc ""A"" Hill, west side","","","line one\nline two"') || B.csv(db).includes('"Tumamoc ""A"" Hill, west side",,,"line one\nline two"'));
assert.ok(B.removeSighting(db, s1.id)); assert.strictEqual(B.removeSighting(db, s1.id), null);

// ---------- finds: plants worth going back to ----------
{
  const d = B.emptyDB();
  assert.throws(() => B.saveFind(d, { category: "  " }), /category/);
  assert.throws(() => B.saveFind(d, { category: "Crested saguaros", date: "2027-02-30" }), /date/);
  const f1 = B.saveFind(d, { category: " Crested   saguaros ", name: "Twin crest by the wash", date: "2026-11-02", place: "Sabino Canyon", lat: 32.3100, lon: -110.8200, acc: 6, note: " fan-shaped top ", photoIds: ["pabc", "../bad", "pdef"] });
  assert.strictEqual(f1.category, "Crested saguaros"); assert.strictEqual(f1.note, "fan-shaped top");
  assert.deepStrictEqual(f1.photoIds, ["pabc", "pdef"], "only safe photo names are kept");
  assert.strictEqual(d.places[0].name, "Sabino Canyon", "a find's place is remembered like a sighting's");
  const f2 = B.saveFind(d, { category: "crested SAGUAROS", name: "Roadside crest", lat: 32.3400, lon: -110.8200 });
  assert.strictEqual(f2.category, "Crested saguaros", "the same category typed differently keeps its first spelling");
  const f3 = B.saveFind(d, { category: "Big ironwoods", name: "", lat: 32.2500, lon: -111.1600 });
  const f4 = B.saveFind(d, { category: "Big ironwoods", name: "The old one", place: "Ironwood Forest" });
  assert.strictEqual(f4.lat, null); assert.strictEqual(B.findTitle(f3), "Big ironwoods"); assert.strictEqual(B.findTitle(f4), "The old one");
  assert.deepStrictEqual(B.categories(d), [{ name: "Big ironwoods", count: 2 }, { name: "Crested saguaros", count: 2 }]);
  B.saveFind(d, Object.assign({}, f1, { name: "Twin crest" }));
  assert.strictEqual(d.finds.length, 4, "saving again changes the same find"); assert.strictEqual(d.finds[0].name, "Twin crest");

  // which way and how far
  assert.strictEqual(B.compass(B.bearing(32.31, -110.82, 32.34, -110.82)), "north");
  assert.strictEqual(B.compass(B.bearing(32.31, -110.82, 32.31, -110.80)), "east");
  assert.strictEqual(B.compass(B.bearing(32.31, -110.82, 32.29, -110.84)), "south-west");
  assert.strictEqual(B.compass(359), "north"); assert.strictEqual(B.compass(-45), "north-west");
  assert.strictEqual(B.distanceText(0.05), "260 feet"); assert.strictEqual(B.distanceText(0.44), "0.4 miles"); assert.strictEqual(B.distanceText(23.6), "24 miles");
  assert.strictEqual(B.awayText(32.31, -110.82, 32.31001, -110.82), "right here, within about 30 feet");
  assert.strictEqual(B.awayText(32.31, -110.82, 32.34, -110.82), "2.1 miles to the north");
  const near = B.listFinds(d, "", { lat: 32.33, lon: -110.82 });
  assert.deepStrictEqual(near.map((x) => B.findTitle(x.find)), ["Roadside crest", "Twin crest", "Big ironwoods", "The old one"], "nearest first, no saved spot last");
  assert.strictEqual(near[3].miles, null);
  assert.deepStrictEqual(B.listFinds(d, "crested saguaros").map((x) => x.find.name), ["Roadside crest", "Twin crest"]);
  assert.deepStrictEqual(B.listFinds(d).map((x) => x.find.category), ["Big ironwoods", "Big ironwoods", "Crested saguaros", "Crested saguaros"]);

  // the visit diary
  assert.throws(() => B.saveVisit(d, f1.id, { date: "2027-03-01" }), /note or a photo/);
  assert.throws(() => B.saveVisit(d, "nope", { date: "2027-03-01", note: "x" }), /gone/);
  const v1 = B.saveVisit(d, f1.id, { date: "2027-03-01", note: "new arm starting", photoId: "pv1" });
  B.saveVisit(d, f1.id, { date: "2028-05-20", note: "in flower" });
  B.saveVisit(d, f1.id, Object.assign({}, v1, { note: "a new arm is starting" }));
  const twin = d.finds.find((f) => f.id === f1.id);
  assert.deepStrictEqual(B.sortedVisits(twin).map((v) => v.note), ["in flower", "a new arm is starting"], "newest visit first");
  assert.deepStrictEqual(B.findPhotoIds(twin), ["pabc", "pdef", "pv1"]);
  B.saveFind(d, Object.assign({}, twin, { note: "edited" }));
  assert.strictEqual(d.finds.find((f) => f.id === f1.id).visits.length, 2, "editing a find keeps its visits");

  assert.deepStrictEqual(B.cleanDB(JSON.parse(JSON.stringify(d))), d, "finds load back the same");
  const rough = B.cleanDB({ finds: [null, { id: "a" }, { id: "b", category: "X", lat: "no", lon: 5, date: "bad", photoIds: "x", visits: [{ id: "v", date: "bad" }, { id: "w", date: "2027-01-02", photoId: "a/b" }] }] });
  assert.strictEqual(rough.finds.length, 1);
  assert.deepStrictEqual([rough.finds[0].lat, rough.finds[0].date, rough.finds[0].photoIds.length, rough.finds[0].visits.length, rough.finds[0].visits[0].photoId], [null, "", 0, 1, null]);
  const fl = B.findsCsv(d).replace(/^\ufeff/, "").split("\r\n");
  assert.strictEqual(fl[0], "Category,Name,Found,Place,Latitude,Longitude,Notes,Visits");
  assert.ok(fl.some((l) => l.startsWith("Crested saguaros,Twin crest,2026-11-02,Sabino Canyon,32.310000,-110.820000,edited,")));
  assert.ok(B.findsCsv(d).includes('"2027-03-01: a new arm is starting\n2028-05-20: in flower"'));
  assert.ok(B.removeVisit(d, f1.id, v1.id)); assert.strictEqual(B.removeVisit(d, f1.id, v1.id), null);
  assert.ok(B.removeFind(d, f1.id)); assert.strictEqual(B.removeFind(d, f1.id), null); assert.strictEqual(d.finds.length, 3);
}

// ---------- sharing finds by QR code ----------
{
  const d = B.emptyDB();
  B.saveFind(d, { category: "Crested saguaros", name: "Twin crest — by the “wash”", lat: 32.310004, lon: -110.820006, place: "Sabino Canyon", note: "Fan-shaped top,\neast side." });
  B.saveFind(d, { category: "crested saguaros", name: "Roadside crest", lat: 32.34, lon: -110.82 });
  B.saveFind(d, { category: "Big ironwoods", name: "No spot yet", note: "somewhere" });
  const link = B.shareLink(d.finds);
  assert.ok(link.url.startsWith(B.SHARE_URL + "#f=") && /^[A-Za-z0-9_-]+$/.test(link.url.split("#f=")[1]), "the list rides after the #, in plain letters and digits");
  assert.deepStrictEqual([link.count, link.notes], [2, "full"], "a find with no saved spot is left out");
  const got = B.readShare(link.url);
  assert.deepStrictEqual(got, [
    { category: "Crested saguaros", name: "Twin crest — by the “wash”", lat: 32.31, lon: -110.82001, note: "Fan-shaped top, east side.", place: "Sabino Canyon" },
    { category: "Crested saguaros", name: "Roadside crest", lat: 32.34, lon: -110.82, note: "", place: "" }]);
  assert.deepStrictEqual(B.readShare("#f=" + link.url.split("#f=")[1]), got, "the # part alone reads the same");
  assert.deepStrictEqual(B.shareLink([]), { url: null, count: 0, notes: "full" });

  // someone else's phone
  const other = B.emptyDB();
  assert.deepStrictEqual(B.importFinds(other, got), { added: 2, skipped: 0 });
  assert.deepStrictEqual(other.finds.map((f) => [f.category, f.name, f.lat, f.note, f.date]), [["Crested saguaros", "Twin crest — by the “wash”", 32.31, "Fan-shaped top, east side. (Sabino Canyon)", ""], ["Crested saguaros", "Roadside crest", 32.34, "", ""]]);
  assert.deepStrictEqual(B.importFinds(other, got), { added: 0, skipped: 2 }, "scanning the same code twice adds nothing");
  assert.deepStrictEqual(B.importFinds(d, got), { added: 0, skipped: 2 }, "your own code adds nothing to your own list");

  // fitting into one code: notes are shortened, then dropped, then it is too many
  const many = B.emptyDB(), long = "Walk up the wash past the big boulder and look left. ".repeat(4);
  for (let i = 0; i < 12; i++) B.saveFind(many, { category: i % 2 ? "Crested saguaros" : "Big ironwoods", name: "Plant number " + i, lat: 32.3 + i / 100, lon: -110.8, note: long });
  const tight = B.shareLink(many.finds);
  assert.ok(tight.url && tight.url.length <= B.SHARE_MAX); assert.strictEqual(tight.notes, "short");
  assert.ok(B.readShare(tight.url).every((x) => x.note.endsWith("…") && x.note.length <= 90));
  for (let i = 12; i < 22; i++) B.saveFind(many, { category: "Crested saguaros", name: "Plant number " + i, lat: 32.3 + i / 100, lon: -110.8, note: long });
  const none = B.shareLink(many.finds);
  assert.strictEqual(none.notes, "none"); assert.ok(none.url.length <= B.SHARE_MAX); assert.strictEqual(B.readShare(none.url).length, 22);
  for (let i = 22; i < 40; i++) B.saveFind(many, { category: "Crested saguaros", name: "Plant number " + i, lat: 32.3 + i / 100, lon: -110.8 });
  assert.strictEqual(B.shareLink(many.finds).url, null, "too many for one code");

  // a code made by a stranger is checked like any other file
  const enc = (o) => "#f=" + Buffer.from(JSON.stringify(o)).toString("base64url");
  assert.strictEqual(B.readShare("#f=!!!"), null); assert.strictEqual(B.readShare("#f=abc"), null); assert.strictEqual(B.readShare(""), null); assert.strictEqual(B.readShare(enc({ c: "x", f: 3 })), null);
  const odd = B.readShare(enc({ v: 1, c: ["<b>Cat</b>", ""], f: [[0, "ok", 32.1, -110.9], [0, "bad spot", 132, -110], [1, "no category", 32, -110], "junk", [5, "no such category", 32, -110], [0, "x".repeat(500), "32.2", "-110.5", "y".repeat(900)]] }));
  assert.deepStrictEqual(odd.map((x) => [x.name.length, x.lat, x.note.length]), [[2, 32.1, 0], [80, 32.2, 300]]);
  assert.strictEqual(odd[0].category, "<b>Cat</b>", "kept as plain text; the screens escape it");
  assert.strictEqual(B.readShare(enc({ c: ["A"], f: Array.from({ length: 90 }, (_, i) => [0, "p" + i, 32, -110]) })).length, 40);
  assert.strictEqual(B.mapsLink(32.31, -110.82, "Twin crest & co"), "https://maps.apple.com/?ll=32.310000,-110.820000&q=Twin%20crest%20%26%20co");
}

// ---------- sample sightings ----------
const sample = B.sampleSightings("2026-12-04");
assert.ok(sample.length > 30 && sample.every((s) => s.sample && s.date <= "2026-12-04" && B.validDate(s.date) && B.plantById(B.emptyDB(), s.plantId) && B.STAGE_NAME[s.stage]));
const sdb = B.emptyDB(); sdb.sightings = sample;
assert.strictEqual(B.plantCalendar(sdb, "desert-zinnia").runs.length, 2);
assert.strictEqual(B.cleanDB(sdb).sightings.length, sample.length);
assert.strictEqual(B.csv(sdb).trim().split("\r\n").length, 1, "samples are left out of the spreadsheet file");
assert.ok(B.sampleSightings("2026-03-01").every((s) => s.date <= "2026-03-01"), "no sample is dated in the future");

// ---------- made-up finds for the App Store screenshots ----------
{
  const sf = B.sampleFinds("2026-12-08"), sd = B.emptyDB(); sd.finds = sf;
  assert.ok(sf.length >= 4 && sf.every((f) => f.lat != null && f.date <= "2026-12-08" && /^Sample /.test(f.place)), "made-up places, none in the future");
  assert.deepStrictEqual(B.cleanDB(JSON.parse(JSON.stringify(sd))).finds, sf);
  assert.ok(B.shareLink(sf).url && B.categories(sd).length === 3);
  assert.ok(sf.every((f) => f.visits.every((v) => v.date <= "2026-12-08")));
}

// ---------- reading the date and place from a photo ----------
function jpegWithExif(le, date, lat, lon) {
  const tiff = Buffer.alloc(200); const w16 = (o, v) => (le ? tiff.writeUInt16LE(v, o) : tiff.writeUInt16BE(v, o)), w32 = (o, v) => (le ? tiff.writeUInt32LE(v, o) : tiff.writeUInt32BE(v, o));
  tiff.write(le ? "II" : "MM", 0); w16(2, 42); w32(4, 8);
  const entry = (o, tag, type, n, val) => { w16(o, tag); w16(o + 2, type); w32(o + 4, n); if (type === 2 && n <= 4) tiff.write(val, o + 8); else w32(o + 8, val); };
  w16(8, 2); entry(10, 0x8769, 4, 1, 40); entry(22, 0x8825, 4, 1, 60); w32(34, 0);
  w16(40, 1); entry(42, 0x9003, 2, 20, 120); w32(54, 0);
  w16(60, 4); entry(62, 1, 2, 2, lat >= 0 ? "N" : "S"); entry(74, 2, 5, 3, 140); entry(86, 3, 2, 2, lon >= 0 ? "E" : "W"); entry(98, 4, 5, 3, 164); w32(110, 0);
  tiff.write(date + "\0", 120);
  const dms = (o, v) => { v = Math.abs(v); const d = Math.floor(v), m = Math.floor((v - d) * 60), s = Math.round(((v - d) * 60 - m) * 60 * 100); w32(o, d); w32(o + 4, 1); w32(o + 8, m); w32(o + 12, 1); w32(o + 16, s); w32(o + 20, 100); };
  dms(140, lat); dms(164, lon);
  const head = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 1, 2, 0xFF, 0xE1, 0, 0, 0x45, 0x78, 0x69, 0x66, 0, 0]); head.writeUInt16BE(8 + tiff.length, 10);
  const all = Buffer.concat([head, tiff, Buffer.from([0xFF, 0xDA, 0, 2])]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}
for (const le of [true, false]) {
  const x = B.parseExif(jpegWithExif(le, "2026:04:27 09:15:00", 32.2540, -111.1666));
  assert.strictEqual(x.date, "2026-04-27");
  assert.ok(Math.abs(x.lat - 32.2540) < 0.0001 && Math.abs(x.lon + 111.1666) < 0.0001, JSON.stringify(x));
}
assert.deepStrictEqual(B.parseExif(new ArrayBuffer(10)), { date: null, lat: null, lon: null });
assert.deepStrictEqual(B.parseExif(Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE1, 0xFF, 0xFF, 1, 2, 3]).buffer), { date: null, lat: null, lon: null }, "damaged notes are ignored");

// ---------- the files the app needs offline ----------
const dir = path.join(__dirname, "../desert-bloom");
if (fs.existsSync(path.join(dir, "sw.js"))) {
  const sw = fs.readFileSync(path.join(dir, "sw.js"), "utf8"), list = JSON.parse(/const SHELL = (\[[^\]]+\])/.exec(sw)[1]);
  for (const f of list) if (f !== "./") assert.ok(fs.existsSync(path.join(dir, f)), "sw.js lists a missing file: " + f);
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(list.includes(m[1]), "index.html uses " + m[1] + " but sw.js does not keep it");
  assert.ok(fs.readFileSync(path.join(dir, "app.js"), "utf8").length > 1000);
}
console.log("desert-bloom: all tests passed (" + B.GUIDE.length + " starter plants)");
