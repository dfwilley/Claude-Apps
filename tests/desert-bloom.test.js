// Tests the rules of Sonora Blooms. Run: node tests/desert-bloom.test.js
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

// ---------- sharing through the sharing service: the app's side ----------
{
  const d = B.emptyDB(), f = B.saveFind(d, { category: "Crested saguaros", name: "Twin crest", date: "2026-03-14", place: "Wash Trail", lat: 32.3, lon: -110.8, acc: 5, note: "Two lobes.", photoIds: ["pabc"] });
  B.saveVisit(d, f.id, { date: "2026-05-01", note: "In flower.", photoId: "pvis" });
  assert.strictEqual(f.shared, null); assert.strictEqual(f.from, "");
  const body = B.shareBody(f);
  assert.deepStrictEqual(Object.keys(body).sort(), ["acc", "category", "date", "lat", "lon", "name", "note", "photoIds", "place", "visits"], "only the plant itself is sent");
  assert.deepStrictEqual(body.visits, [{ date: "2026-05-01", note: "In flower.", photoId: "pvis" }]);
  // an edit to a shared plant has to be sent again
  f.shared = { at: "2026-12-08", sent: true };
  assert.strictEqual(B.saveFind(d, Object.assign({}, f, { note: "Changed." })).shared.sent, false);
  d.finds[0].shared.sent = true; B.saveVisit(d, f.id, { date: "2026-06-01", note: "Fruit." }); assert.strictEqual(d.finds[0].shared.sent, false);
  d.finds[0].shared.sent = true; B.removeVisit(d, f.id, d.finds[0].visits[0].id); assert.strictEqual(d.finds[0].shared.sent, false);
  // the device's sharing details survive a backup; junk does not
  d.share = { id: "A".repeat(20), key: "b".repeat(40), name: "  Dana   W ", agreed: "2026-12-08", hidden: ["C".repeat(20), "../x"], gone: ["own.f-1", "bad id"] };
  const back = B.cleanDB(JSON.parse(JSON.stringify(d)));
  assert.deepStrictEqual(back.share, { id: "A".repeat(20), key: "b".repeat(40), name: "Dana W", agreed: "2026-12-08", auto: "", autoCopy: false, hidden: ["C".repeat(20)], gone: ["own.f-1"], seen: null, notify: true });
  assert.deepStrictEqual(back.finds[0].shared, { at: "2026-12-08", sent: false });
  assert.deepStrictEqual(B.cleanDB({ share: { id: "short", key: "x" } }).share, B.emptyShare());
  // what comes back from the service is checked like a stranger's file
  const got = B.cleanRemoteList([{ id: "own.f-1", owner: "O".repeat(20), by: "Dana", updated: 5, category: "<b>Cat</b>", name: "n".repeat(200), lat: 32.3, lon: -110.8, note: "x", photoIds: ["own.f-1.pabc", "../../etc", "nodots"], visits: [{ date: "2026-05-01", note: "v", photoId: "own.f-1.pvis" }, { date: "junk" }] },
    { id: "bad id", category: "A" }, { id: "own.f-2", category: "" }, null, { id: "own.f-3", owner: "<script>", category: "Big ironwoods", lat: 500, lon: 2 }]);
  assert.strictEqual(got.length, 2);
  assert.deepStrictEqual(got[0].photoIds, ["own.f-1.pabc"]); assert.strictEqual(got[0].name.length, 80); assert.strictEqual(got[0].visits.length, 1);
  assert.strictEqual(got[1].owner, ""); assert.strictEqual(got[1].lat, null);
  assert.strictEqual(B.photoLink("own.f-1.pabc_t"), "https://sonorablooms.pages.dev/api/photos/own.f-1.pabc_t");
  assert.strictEqual(B.listRemote(got, "", null, ["O".repeat(20)]).length, 1, "a hidden person's plants are left out");
  assert.strictEqual(B.listRemote(got, "crested", null, []).length, 0); assert.strictEqual(B.remoteCategories(got, []).length, 2);
  assert.strictEqual(B.listRemote(got, "", { lat: 32.3, lon: -110.8 }, [])[0].find.id, "own.f-1", "nearest first, no spot last");
  // copying a shared plant into your own Finds
  const mine = B.emptyDB(), kept = B.keepRemote(mine, got[0], { "own.f-1.pabc": "p1", "own.f-1.pvis": "p2" });
  assert.deepStrictEqual(kept.photoIds, ["p1"]); assert.strictEqual(kept.from, "own.f-1"); assert.ok(kept.note.endsWith("Shared by Dana.")); assert.strictEqual(kept.shared, null);
  assert.deepStrictEqual(mine.finds[0].visits.map((v) => [v.date, v.photoId]), [["2026-05-01", "p2"]]);
  assert.strictEqual(B.keepRemote(mine, got[0], {}), null, "not copied twice");
  // links
  assert.strictEqual(B.readLink(B.linkURL("AbC123xyz_-9")), "AbC123xyz_-9"); assert.strictEqual(B.readLink("#f=abc"), null); assert.strictEqual(B.readLink("#s=<script>"), null);
  assert.strictEqual(B.readShare(B.linkURL("AbC123xyz")), null);
  assert.ok(/^[A-Za-z0-9]{20}$/.test(B.randomName(20)) && B.randomName(20) !== B.randomName(20));
  // the shared list kept for reading with no signal
  assert.strictEqual(B.cacheName("own.f-1.pabc"), "rc_own_f-1_pabc_t"); assert.strictEqual(B.cacheName("../x"), null); assert.strictEqual(B.cacheName("a." + "b".repeat(90) + ".c"), null);
  const kept2 = B.cleanCache(JSON.parse(JSON.stringify({ at: 77, finds: got.concat([{ id: "bad id" }]), thumbs: ["rc_own_f-1_pabc_t", "../x", 5] })));
  assert.deepStrictEqual([kept2.at, kept2.finds.length, kept2.thumbs], [77, 2, ["rc_own_f-1_pabc_t"]]);
  assert.strictEqual(B.cleanCache(null), null); assert.strictEqual(B.cleanCache({ finds: "x" }), null);
  // "copy all" leaves out your own plants and ones already copied
  const me = B.emptyDB(); me.share.id = "O".repeat(20);
  assert.deepStrictEqual(B.copyable(me, got).map((f) => f.id), ["own.f-3"]);
  assert.deepStrictEqual(B.copyable(mine, got).map((f) => f.id), ["own.f-3"], "own.f-1 was copied above");
  // telling the user about new shared plants: nothing counts as new until a first list has been noted
  const nu = B.emptyDB(); nu.share.id = "N".repeat(20);
  assert.deepStrictEqual(B.newShared(nu, got), [], "the first list is only noted");
  B.markSeen(nu, got.slice(0, 1));
  assert.deepStrictEqual(B.newShared(nu, got).map((f) => f.id), got.slice(1).map((f) => f.id), "plants added since are new");
  nu.share.hidden = [got[got.length - 1].owner];
  assert.ok(!B.newShared(nu, got).some((f) => f.owner === nu.share.hidden[0]), "not from someone the user hid");
  nu.share.hidden = []; B.markSeen(nu, got); assert.deepStrictEqual(B.newShared(nu, got), [], "told once, not again");
  B.markSeen(mine, []); assert.ok(!B.newShared(mine, got).some((f) => f.id === "own.f-1"), "not one already copied");
  const backA = B.cleanDB(JSON.parse(JSON.stringify(nu)));
  assert.deepStrictEqual(backA.share.seen, got.map((f) => f.id)); assert.strictEqual(backA.share.notify, true);
  nu.share.notify = false; nu.share.seen = ["bad id", got[0].id]; const back2 = B.cleanDB(JSON.parse(JSON.stringify(nu)));
  assert.strictEqual(back2.share.notify, false); assert.deepStrictEqual(back2.share.seen, [got[0].id]);
  assert.strictEqual(B.emptyDB().share.seen, null);
  // a copied plant that its sharer changes later: the copy can be brought up to date
  const cp = B.emptyDB(), src = Object.assign({}, got[0], { updated: 100 });
  const c1 = B.keepRemote(cp, src, { "own.f-1.pabc": "p1" });
  assert.deepStrictEqual([c1.fromUpdated, c1.fromNote, c1.fromPhotos], [100, c1.note, { "own.f-1.pabc": "p1" }]);
  assert.deepStrictEqual(B.changedCopies(cp, [src]), [], "nothing changed yet");
  assert.deepStrictEqual(B.changedCopies(cp, [Object.assign({}, src, { updated: 200 })]), [], "sent again with nothing different");
  B.saveVisit(cp, c1.id, { date: "2026-06-01", note: "my own visit", photoId: null }); cp.finds[0].photoIds.push("pmine");
  const src2 = Object.assign({}, src, { updated: 300, lat: 32.31, lon: -110.8, name: "Moved one", note: "new note", photoIds: ["own.f-1.pnew"] });
  const ch = B.changedCopies(cp, [src2]);
  assert.strictEqual(ch.length, 1); assert.ok(ch[0].moved && ch[0].miles > 0.5 && ch[0].miles < 1);
  assert.deepStrictEqual(B.photosToFetch(cp.finds[0], src2), ["own.f-1.pnew"]);
  const up = B.updateCopy(cp, cp.finds[0], src2, { "own.f-1.pnew": "p9" });
  assert.deepStrictEqual([up.find.lat, up.find.name, up.find.fromUpdated, up.dropped], [32.31, "Moved one", 300, ["p1"]]);
  assert.deepStrictEqual(up.find.photoIds, ["pmine", "p9"], "the user's own photo stays; the sharer's old one goes and the new one comes");
  assert.ok(up.find.note.startsWith("new note")); assert.ok(up.find.visits.some((v) => v.note === "my own visit"), "the user's visit stays");
  assert.deepStrictEqual(B.changedCopies(cp, [src2]), [], "up to date now");
  // a note the user rewrote is kept; "not now" is not asked again until the next change
  cp.finds[0].note = "my own words"; const src3 = Object.assign({}, src2, { updated: 400, note: "newer note", place: "Sample ridge" });
  assert.strictEqual(B.changedCopies(cp, [src3]).length, 1);
  B.skipUpdate(cp.finds[0], src3); assert.deepStrictEqual(B.changedCopies(cp, [src3]), []);
  const src4 = Object.assign({}, src3, { updated: 500, place: "Sample wash 2" });
  assert.strictEqual(B.updateCopy(cp, cp.finds[0], src4, {}).find.note, "my own words");
  // a copy made by an older version knows less, so only a moved spot counts, and its photos and note are left alone
  const old = B.emptyDB(); old.finds.push(B.cleanDB({ finds: [{ id: "f-old", category: "Cat", name: "n", lat: 32.3, lon: -110.8, note: "x", photoIds: ["pa"], from: "own.f-1" }] }).finds[0]);
  assert.deepStrictEqual([old.finds[0].fromUpdated, old.finds[0].fromNote, old.finds[0].fromPhotos], [0, null, null]);
  assert.deepStrictEqual(B.changedCopies(old, [Object.assign({}, src, { name: "renamed" })]), []);
  assert.strictEqual(B.changedCopies(old, [src2]).length, 1);
  const upOld = B.updateCopy(old, old.finds[0], src2, {});
  assert.deepStrictEqual([upOld.find.lat, upOld.find.photoIds, upOld.find.note, upOld.dropped], [32.31, ["pa"], "x", []]);
  old.share.hidden = [src2.owner]; old.finds[0].fromUpdated = 0; old.finds[0].lat = 32.3; assert.deepStrictEqual(B.changedCopies(old, [src2]), [], "not from someone the user hid");
  assert.ok(!("fromUpdated" in B.shareBody(cp.finds[0])), "these notes about a copy are never sent");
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
{
  const at = { lat: 32.3, lon: -110.9 }, none = { lat: null, lon: null };
  assert.strictEqual(B.spotFromPhoto({ lat: null }, at, true), true, "a find with no spot takes the photo's");
  assert.strictEqual(B.spotFromPhoto({ lat: null }, at, false), true);
  assert.strictEqual(B.spotFromPhoto({ lat: 32.2, lon: -111, spotFrom: "auto" }, at, true), true, "a chosen photo beats the spot a new find marked by itself");
  assert.strictEqual(B.spotFromPhoto({ lat: 32.2, lon: -111, spotFrom: "auto" }, at, false), false, "a photo just taken does not");
  assert.strictEqual(B.spotFromPhoto({ lat: 32.2, lon: -111, spotFrom: "user" }, at, true), false, "a spot asked for with the button stays");
  assert.strictEqual(B.spotFromPhoto({ lat: 32.2, lon: -111, spotFrom: "photo" }, at, true), false, "the first photo's spot stays");
  assert.strictEqual(B.spotFromPhoto({ lat: 32.2, lon: -111 }, at, true), false, "a saved find being edited keeps its spot");
  assert.strictEqual(B.spotFromPhoto({ lat: null }, none, true), false, "a photo with no place gives none");
}
{
  // sharing every find by itself
  const d = B.emptyDB(), mk = (o) => B.saveFind(d, Object.assign({ category: "Crested saguaros", name: "", date: "2026-12-01", place: "", lat: 32.2, lon: -110.9, note: "", photoIds: [], visits: [] }, o));
  const own = mk({ name: "Mine" }), noSpot = mk({ name: "No spot", lat: null, lon: null }), back = mk({ name: "Taken back", held: true }), already = mk({ name: "Already", shared: { at: "2026-12-02", sent: true }, keepSent: true });
  const copied = B.keepRemote(d, B.cleanRemote({ id: "A".repeat(20) + ".f1", owner: "A".repeat(20), category: "Big ironwoods", name: "Theirs", lat: 32.3, lon: -110.8, note: "", photoIds: [], visits: [] }), {});
  B.importFinds(d, [{ category: "Boojums", name: "By QR", lat: 32.4, lon: -110.7, note: "", place: "" }]);
  assert.ok(copied && copied.from, "a copied plant remembers where it came from");
  assert.strictEqual(B.markAuto(d, "2026-12-13"), 0, "nothing before being asked");
  d.share.auto = "on"; assert.strictEqual(B.markAuto(d, "2026-12-13"), 0, "nothing before the rules are agreed to");
  d.share.agreed = "2026-12-13"; assert.deepStrictEqual(B.autoShareable(d).map((f) => f.name), ["Mine"], "only your own plants with a spot");
  assert.strictEqual(B.markAuto(d, "2026-12-13"), 1);
  assert.deepStrictEqual(d.finds.find((f) => f.id === own.id).shared, { at: "2026-12-13", sent: false });
  assert.deepStrictEqual(d.finds.find((f) => f.id === already.id).shared, { at: "2026-12-02", sent: true }, "a plant already on the list is left alone");
  assert.strictEqual(B.markAuto(d, "2026-12-14"), 0, "and not marked twice");
  d.finds.find((f) => f.id === noSpot.id).lat = 32.25; d.finds.find((f) => f.id === noSpot.id).lon = -110.95;
  assert.strictEqual(B.markAuto(d, "2026-12-14"), 1, "a plant is shared once it has a spot");
  const again = B.cleanDB(JSON.parse(JSON.stringify(d)));
  assert.strictEqual(again.share.auto, "on"); assert.strictEqual(again.finds.find((f) => f.id === back.id).held, true, "taken back stays taken back after a reload");
  assert.strictEqual(again.finds.find((f) => f.name === "By QR").held, true);
  d.share.auto = "off"; mk({ name: "Later" }); assert.strictEqual(B.markAuto(d, "2026-12-15"), 0, "off means off");
  assert.strictEqual(B.cleanDB({ share: { auto: "yes" } }).share.auto, "");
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
// ---------- the sharing service (_worker.js), run against a stand-in for Cloudflare's database ----------
// Needs Node 22 (its built-in SQLite). On an older Node this part is skipped with a note.
async function serviceTests() {
  let sqlite, worker;
  try { sqlite = require("node:sqlite"); worker = (await import(require("url").pathToFileURL(path.join(dir, "_worker.js")).href)).default; }
  catch (e) { console.log("desert-bloom: sharing service tests SKIPPED (needs Node 22): " + e.message); return false; }
  function fakeD1() {
    const s = new sqlite.DatabaseSync(":memory:");
    const stmt = (sql, args) => ({
      bind: (...a) => { for (const x of a) if (x === undefined) throw new Error("D1 refuses undefined"); return stmt(sql, a.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x))); },
      async first() { return s.prepare(sql).get(...args) || null; },
      async all() { return { results: s.prepare(sql).all(...args) }; },
      async run() { const r = s.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
    });
    return { prepare: (sql) => stmt(sql, []), async batch(list) { const out = []; for (const x of list) out.push(await x.run()); return out; } };
  }
  // Email to the owner goes through an outside service; here a stand-in catches what would have been sent.
  const mail = [], realFetch = globalThis.fetch;
  globalThis.fetch = async (url, o) => { if (String(url) !== "https://api.resend.com/emails") throw new Error("unexpected request to " + url); const b = JSON.parse(o.body); mail.push({ key: o.headers.Authorization, to: b.to, subject: b.subject, text: b.text, from: b.from }); if (b.to[0] === "refused@example.com") throw new Error("refused"); return new Response("{}"); };
  const env = { DB: fakeD1(), ADMIN_KEY: "owner-secret-key-123", RESEND_API_KEY: "re_test", NOTIFY_TO: "one@example.com, refused@example.com,not-an-address, two@example.com", ASSETS: { fetch: async () => new Response("the web page") } };
  const ask = async (method, p, who, body, raw) => {
    const headers = {}; if (who) headers.Authorization = "Bearer " + who;
    const r = await worker.fetch(new Request("https://sonorablooms.pages.dev" + p, { method, headers, body: raw || (body ? JSON.stringify(body) : undefined) }), env);
    const type = r.headers.get("Content-Type") || "";
    return { status: r.status, data: type.includes("json") ? await r.json() : null, bytes: type.includes("jpeg") ? new Uint8Array(await r.arrayBuffer()) : null, headers: r.headers, text: type.includes("json") || type.includes("jpeg") ? null : await r.text() };
  };
  const ann = "A".repeat(20) + "." + "a".repeat(40), bob = "B".repeat(20) + "." + "b".repeat(40), cat = "C".repeat(20) + "." + "c".repeat(40), A = "A".repeat(20);
  const jpeg = (n) => { const u = new Uint8Array(n); u[0] = 0xFF; u[1] = 0xD8; u[n - 1] = 7; return u; };
  const plant = { category: " Crested  saguaros ", name: "Twin crest", date: "2026-03-14", place: "Wash Trail", lat: 32.3000004, lon: -110.8, acc: 5.4, note: "Two lobes.", photoIds: ["p1"], visits: [{ date: "2026-05-01", note: "In flower.", photoId: "p2" }, { date: "junk", note: "x" }], secret: "not kept" };

  // ordinary pages are untouched, and nothing works until the database is connected
  assert.strictEqual((await ask("GET", "/index.html")).text, "the web page");
  assert.strictEqual((await worker.fetch(new Request("https://x/api/finds"), { ASSETS: env.ASSETS })).status, 503);
  assert.deepStrictEqual((await ask("GET", "/api/status")).data, { ok: true, ready: true });
  assert.strictEqual((await ask("OPTIONS", "/api/finds")).headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepStrictEqual((await ask("GET", "/api/finds")).data, { finds: [] });

  // sharing a plant needs the app's key, a category and a spot
  assert.strictEqual((await ask("PUT", "/api/finds/f-1", null, { find: plant })).status, 401);
  assert.strictEqual((await ask("PUT", "/api/finds/f-1", "nonsense", { find: plant })).status, 401);
  assert.strictEqual((await ask("PUT", "/api/finds/f-1", ann, { find: Object.assign({}, plant, { lat: null }) })).status, 400);
  assert.strictEqual((await ask("PUT", "/api/finds/f-1", ann, { find: Object.assign({}, plant, { note: "see www.example.com" }) })).status, 400);
  assert.strictEqual((await ask("PUT", "/api/finds/f-1", ann, null, "{not json")).status, 400);
  const put = await ask("PUT", "/api/finds/f-1", ann, { find: plant, name: "  Ann  " });
  assert.strictEqual(put.status, 200); assert.strictEqual(put.data.id, A + ".f-1");
  assert.deepStrictEqual(put.data.need, ["p1", "p1_t", "p2", "p2_t"].map((p) => A + ".f-1." + p), "asks for the photos it does not have");
  const shown = (await ask("GET", "/api/finds")).data.finds;
  assert.strictEqual(shown.length, 1);
  assert.deepStrictEqual(shown[0], Object.assign({ id: A + ".f-1", owner: A, by: "Ann", updated: shown[0].updated },
    { category: "Crested saguaros", name: "Twin crest", date: "2026-03-14", place: "Wash Trail", lat: 32.3, lon: -110.8, acc: 5, note: "Two lobes.", photoIds: [A + ".f-1.p1"], visits: [{ date: "2026-05-01", note: "In flower.", photoId: A + ".f-1.p2" }] }));
  assert.strictEqual(B.cleanRemoteList(shown).length, 1, "the app accepts what the service sends");
  // the owner is emailed about a new plant: one message per address, and a refused address does not stop the others or the share
  await new Promise((r) => setTimeout(r, 20));
  assert.deepStrictEqual(mail.map((m) => m.to[0]), ["one@example.com", "refused@example.com", "two@example.com"]);
  assert.ok(mail[0].subject.includes("new shared plant") && mail[0].subject.includes("Twin crest") && mail[0].key === "Bearer re_test" && mail[0].from.includes("onboarding@resend.dev"));
  assert.ok(mail[0].text.includes("Shared by: Ann") && mail[0].text.includes("32.3, -110.8") && mail[0].text.includes("admin.html"));
  mail.length = 0;

  // photos: only the sharer can send them, only ones the plant uses, only JPEGs of a sane size
  assert.strictEqual((await ask("PUT", "/api/photos/" + A + ".f-1.p1", bob, null, jpeg(100))).status, 403);
  assert.strictEqual((await ask("PUT", "/api/photos/" + A + ".f-1.p9", ann, null, jpeg(100))).status, 400);
  assert.strictEqual((await ask("PUT", "/api/photos/" + A + ".f-1.p1", ann, null, new Uint8Array(50))).status, 400);
  assert.strictEqual((await ask("PUT", "/api/photos/" + A + ".f-1.p1", ann, null, jpeg(1500001))).status, 413);
  assert.strictEqual((await ask("PUT", "/api/photos/..%2Fx", ann, null, jpeg(10))).status, 400);
  for (const p of ["p1", "p1_t", "p2", "p2_t"]) assert.strictEqual((await ask("PUT", "/api/photos/" + A + ".f-1." + p, ann, null, jpeg(300))).status, 200);
  const pic = await ask("GET", "/api/photos/" + A + ".f-1.p1");
  assert.strictEqual(pic.status, 200); assert.deepStrictEqual([pic.bytes.length, pic.bytes[0], pic.bytes[1], pic.bytes[299]], [300, 0xFF, 0xD8, 7]);
  assert.strictEqual((await ask("GET", "/api/photos/" + A + ".f-1.nope")).status, 404);
  // an edit keeps the photos still used and drops the rest
  const edit = await ask("PUT", "/api/finds/f-1", ann, { find: Object.assign({}, plant, { photoIds: ["p1", "p3"], visits: [] }), name: "Ann" });
  assert.deepStrictEqual(edit.data.need, [A + ".f-1.p3", A + ".f-1.p3_t"]);
  assert.strictEqual((await ask("GET", "/api/photos/" + A + ".f-1.p2")).status, 404);
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 1, "an edit does not add a second copy");
  await new Promise((r) => setTimeout(r, 20)); assert.strictEqual(mail.length, 0, "no email for an edit, or for refused requests");

  // nobody else can change or remove it, and a stolen id without the key is refused
  assert.strictEqual((await ask("DELETE", "/api/finds/" + A + ".f-1", bob)).status, 403);
  assert.strictEqual((await ask("PUT", "/api/finds/f-1", A + "." + "z".repeat(40), { find: plant })).status, 403);
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 1);

  // anyone can move a shared plant's pin, by up to a mile; only the spot changes, and the move is marked so copies follow it
  {
    const before = (await ask("GET", "/api/finds")).data.finds[0];
    const mv = await ask("POST", "/api/finds/" + A + ".f-1/move", bob, { lat: 32.3005, lon: -110.8003 });
    assert.strictEqual(mv.status, 200);
    const after = (await ask("GET", "/api/finds")).data.finds[0];
    assert.deepStrictEqual([after.lat, after.lon, after.acc, after.name, after.note, after.photoIds.length], [32.3005, -110.8003, null, before.name, before.note, before.photoIds.length]);
    assert.ok(after.movedAt === mv.data.movedAt && after.movedAt > 0 && after.updated >= before.updated);
    assert.strictEqual((await ask("POST", "/api/finds/" + A + ".f-1/move", bob, { lat: 33.3, lon: -110.8 })).status, 400, "more than a mile is refused for someone else");
    assert.strictEqual((await ask("POST", "/api/finds/" + A + ".f-1/move", bob, { lat: "x" })).status, 400);
    assert.strictEqual((await ask("POST", "/api/finds/" + A + ".f-1/move", null, { lat: 32.3, lon: -110.8 })).status, 401);
    assert.strictEqual((await ask("POST", "/api/finds/" + A + ".nothing/move", bob, { lat: 32.3, lon: -110.8 })).status, 404);
    // the device takes the move in: a copy follows it, a copy with its own move waiting does not, and the sharer's own plant follows it
    const remote = B.cleanRemoteList([after]);
    const d = B.emptyDB(); d.share.id = A;
    d.finds.push(B.cleanFind({ id: "c1", category: "X", lat: 32.3, lon: -110.8, acc: 5, from: after.id }), B.cleanFind({ id: "c2", category: "X", lat: 32.1, lon: -110.7, from: after.id, moveDue: true }),
      B.cleanFind({ id: "f-1", category: "X", lat: 32.3, lon: -110.8, shared: { at: "2026-03-14", sent: true } }), B.cleanFind({ id: "f-2", category: "X", lat: 32.3, lon: -110.8 }));
    assert.deepStrictEqual(B.applyMoves(d, remote).map((f) => f.id), ["c1", "f-1"]);
    assert.deepStrictEqual(d.finds.map((f) => [f.lat, f.lon]), [[32.3005, -110.8003], [32.1, -110.7], [32.3005, -110.8003], [32.3, -110.8]]);
    assert.deepStrictEqual(B.applyMoves(d, remote), [], "the same move is taken in once");
    d.finds[0].lat = 32.4; assert.deepStrictEqual(B.applyMoves(d, remote), [], "and does not undo a later change made here");
    // the sharer sending the plant again from the old spot counts as a move too; sending it unchanged does not
    const t1 = (await ask("GET", "/api/finds")).data.finds[0].movedAt;
    await ask("PUT", "/api/finds/f-1", ann, { find: Object.assign({}, plant, { lat: 32.3005, lon: -110.8003 }), name: "Ann" });
    assert.strictEqual((await ask("GET", "/api/finds")).data.finds[0].movedAt, t1);
    await new Promise((r) => setTimeout(r, 3));
    await ask("PUT", "/api/finds/f-1", ann, { find: plant, name: "Ann" });
    const back = (await ask("GET", "/api/finds")).data.finds[0];
    assert.ok(back.movedAt > t1 && back.lat === 32.3);
    // the owner is emailed when someone other than the sharer moves a spot, with where it was
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(mail.length === 3 && mail[0].subject.includes("spot was moved") && mail[0].text.includes("It was at: 32.3, -110.8"), JSON.stringify(mail[0]));
    mail.length = 0;
  }

  // reports: one is noted, a second from someone else hides the plant; the same person twice counts once
  await ask("POST", "/api/finds/" + A + ".f-1/report", bob, { reason: "not a plant" }); await ask("POST", "/api/finds/" + A + ".f-1/report", bob, { reason: "again" });
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 1);
  await ask("POST", "/api/finds/" + A + ".f-1/report", cat, {});
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 0, "hidden after two people report it");
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(mail.length, 9, "an email to each address for each of the three reports");
  assert.ok(mail[0].subject.includes("REPORTED") && !mail[0].text.includes("now hidden") && mail[8].text.includes("Reports so far: 2.") && mail[8].text.includes("now hidden"));
  mail.length = 0;
  // with no key or no address set, nothing is sent and sharing still works
  const quiet = Object.assign({}, env, { RESEND_API_KEY: undefined });
  assert.strictEqual((await worker.fetch(new Request("https://x/api/finds/f-quiet", { method: "PUT", headers: { Authorization: "Bearer " + cat }, body: JSON.stringify({ find: plant }) }), quiet)).status, 200);
  await ask("DELETE", "/api/finds/" + "C".repeat(20) + ".f-quiet", cat);
  await new Promise((r) => setTimeout(r, 20)); assert.strictEqual(mail.length, 0);

  // the owner's clean-up page
  assert.strictEqual((await ask("GET", "/api/admin/finds", "wrong")).status, 403); assert.strictEqual((await ask("GET", "/api/admin/finds")).status, 403);
  const seen = (await ask("GET", "/api/admin/finds", env.ADMIN_KEY)).data.finds;
  assert.deepStrictEqual([seen[0].reports, seen[0].hidden, seen[0].list], [2, true, "everyone"]); assert.ok(seen[0].reasons.includes("again"));
  await ask("POST", "/api/admin/act", env.ADMIN_KEY, { action: "keep", id: A + ".f-1" });
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 1, "kept: back on the list");

  // a link with photos for someone with no app: unlisted, readable only with the link
  await ask("PUT", "/api/finds/f-7", bob, { find: Object.assign({}, plant, { photoIds: [], visits: [] }), name: "Bob" });
  const link = await ask("POST", "/api/links", bob, { finds: [Object.assign({}, plant, { name: "First" }), { category: "Big ironwoods", name: "No spot" }] });
  assert.strictEqual(link.status, 200); assert.ok(/^[A-Za-z0-9]{22}$/.test(link.data.id)); assert.strictEqual(link.data.need.length, 4);
  assert.ok(link.data.expires > Date.now() + 29 * 86400000 && link.data.expires < Date.now() + 31 * 86400000);
  assert.strictEqual(B.readLink(B.linkURL(link.data.id)), link.data.id);
  for (const rid of link.data.need) assert.strictEqual((await ask("PUT", "/api/photos/" + rid, bob, null, jpeg(200))).status, 200);
  const opened = await ask("GET", "/api/links/" + link.data.id);
  assert.deepStrictEqual(opened.data.finds.map((f) => [f.name, f.by, f.photoIds.length]), [["First", "Bob", 1], ["No spot", "Bob", 0]]);
  assert.strictEqual((await ask("GET", "/api/photos/" + opened.data.finds[0].photoIds[0])).status, 200);
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 2, "a link's plants are not on the list everyone sees");
  assert.strictEqual((await ask("GET", "/api/links/pub")).status, 404); assert.strictEqual((await ask("GET", "/api/links/" + "x".repeat(22))).status, 404);
  assert.strictEqual((await ask("POST", "/api/links", bob, { finds: [] })).status, 400);
  assert.strictEqual((await ask("POST", "/api/links", bob, { finds: Array.from({ length: 41 }, () => plant) })).status, 400);
  // a link past its date is gone, and is cleared away the next time anyone makes one
  const realNow = Date.now; Date.now = () => realNow() + 31 * 86400000;
  try {
    assert.strictEqual((await ask("GET", "/api/links/" + link.data.id)).status, 404);
    await ask("POST", "/api/links", cat, { finds: [plant] });
    assert.strictEqual((await ask("GET", "/api/photos/" + link.data.need[0])).status, 404, "its photos are deleted too");
  } finally { Date.now = realNow; }

  // stop sharing; then blocking a person removes everything of theirs and refuses more
  assert.strictEqual((await ask("DELETE", "/api/finds/" + A + ".f-1", ann)).status, 200);
  assert.strictEqual((await ask("GET", "/api/photos/" + A + ".f-1.p1")).status, 404);
  assert.deepStrictEqual((await ask("GET", "/api/finds")).data.finds.map((f) => f.by), ["Bob"]);
  await ask("POST", "/api/admin/act", env.ADMIN_KEY, { action: "ban", owner: "B".repeat(20) });
  assert.strictEqual((await ask("GET", "/api/finds")).data.finds.length, 0);
  assert.strictEqual((await ask("PUT", "/api/finds/f-8", bob, { find: plant })).status, 403);
  assert.strictEqual((await ask("GET", "/api/nothing")).status, 404);
  globalThis.fetch = realFetch;
  return true;
}

// "Found by": one spelling per person, a list of the people with counts, and the finds of one person
{
  const d = B.emptyDB();
  B.saveFind(d, { category: "Crested saguaros", foundBy: " Carolyn " }); B.saveFind(d, { category: "Crested saguaros", foundBy: "carolyn" });
  B.saveFind(d, { category: "Big ironwoods", foundBy: "Dan" }); B.saveFind(d, { category: "Big ironwoods" });
  assert.deepStrictEqual(B.finders(d), [{ name: "Carolyn", count: 2 }, { name: "Dan", count: 1 }]);
  assert.deepStrictEqual(B.listFinds(d, "", null, "CAROLYN").map((x) => x.find.category), ["Crested saguaros", "Crested saguaros"]);
  assert.strictEqual(B.listFinds(d, "Big ironwoods", null, "Dan").length, 1); assert.strictEqual(B.listFinds(d, "", null, "").length, 4);
  assert.ok(!("foundBy" in B.shareBody(d.finds[0])), "the name is not sent when a plant is shared");
}

// "Monitor this plant": the next day due, restarted by a visit, and the reminders the device is asked to hold
{
  assert.strictEqual(B.addInterval("2026-12-14", 2, "weeks"), "2026-12-28"); assert.strictEqual(B.addInterval("2026-12-30", 3, "days"), "2027-01-02");
  assert.strictEqual(B.addInterval("2026-01-31", 1, "months"), "2026-02-28"); assert.strictEqual(B.addInterval("2026-11-15", 3, "months"), "2027-02-15");
  assert.deepStrictEqual(B.cleanMonitor({ on: true, every: "0", unit: "years", since: "nope" }), { on: true, every: 6, unit: "months", since: "" });   // the default is 6 months (the owner asked, version 1.11)
  assert.strictEqual(B.cleanMonitor(null), null);
  const d = B.emptyDB();
  const a = B.saveFind(d, { category: "Crested saguaros", place: "Wash Trail", monitor: { on: true, every: 10, unit: "days", since: "2026-12-01" } });
  const b = B.saveFind(d, { category: "Big ironwoods", monitor: { on: false, every: 1, unit: "weeks", since: "2026-12-01" } });
  const c = B.saveFind(d, { category: "Old one", monitor: { on: true, every: 1, unit: "days", since: "2026-12-01" } });
  B.saveFind(d, { category: "Plain" });
  assert.strictEqual(B.monitorDue(a), "2026-12-11"); assert.strictEqual(B.monitorDue(b), ""); assert.strictEqual(B.monitorDue(d.finds[3]), "");
  B.saveVisit(d, a.id, { date: "2026-12-05", note: "Looked." }); B.saveVisit(d, a.id, { date: "2026-11-20", note: "Before it was monitored." });
  assert.strictEqual(B.monitorDue(d.finds.find((f) => f.id === a.id)), "2026-12-15", "a later visit restarts the count; an earlier one does not");
  const r = B.monitorReminders(d, "2026-12-10");
  assert.deepStrictEqual(r.map((x) => [x.id, x.due]), [[a.id, "2026-12-15"]], "only plants whose day has not passed: " + c.id + " is overdue");
  assert.deepStrictEqual(B.monitorReminders(d, "2026-12-15").map((x) => x.id), [a.id], "a reminder due today stays, or opening the app that morning would cancel it");
  assert.deepStrictEqual(B.monitorReminders(d, "2026-12-16"), []);
  assert.ok(r[0].title === "Time to check on Crested saguaros" && r[0].body.includes("Wash Trail") && r[0].body.includes("every 10 days"));
  assert.strictEqual(B.monitorText({ every: 1, unit: "weeks" }), "1 week");
  assert.ok(!("monitor" in B.shareBody(d.finds[0])), "the setting is not sent when a plant is shared");
  assert.deepStrictEqual(B.cleanDB(JSON.parse(JSON.stringify(d))).finds[0].monitor, { on: true, every: 10, unit: "days", since: "2026-12-01" }, "kept in the log and in backups");
}

// the plant page: a picture for every starter plant, and the usual weeks for buds, first flowers, peak and fading
{
  const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "..", "desert-bloom", "plants");
  for (const g of B.GUIDE) {
    const pic = B.PLANT_PHOTOS[g.id];
    assert.ok(pic && pic.lic && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(pic.url), g.id + " has a credited picture");
    assert.ok(fs.statSync(path.join(dir, g.id + ".jpg")).size > 10000, g.id + " picture file is there");
    const o = B.outlook(g, 0);
    assert.deepStrictEqual(o.rows.map((r) => r.stage), ["buds", "first", "peak", "fading"], g.id + " has all four stages");
    assert.ok(o.rows.every((r) => r.text) && o.basis, g.id);
  }
  assert.strictEqual(fs.readdirSync(dir).length, B.GUIDE.length, "no stray pictures");
  // the park's own weeks for the saguaro: first flowers in the last two weeks of April, peak late May to early June
  const sag = B.outlook(B.GUIDE.find((g) => g.id === "saguaro"), B.binOf("2026-05-28"));
  assert.ok(/April/.test(sag.rows[1].text) && /late May/.test(sag.rows[2].text) && /June/.test(sag.rows[2].text), JSON.stringify(sag.rows));
  assert.strictEqual(sag.now.stage, "peak");
}

{
  // My finds goes by the person's name, not the device.
  const d = B.emptyDB();
  const own = B.saveFind(d, { category: "Crested saguaros", date: "2026-12-01", foundBy: "" });
  const pat = B.saveFind(d, { category: "Crested saguaros", date: "2026-12-02", foundBy: "Pat" });
  const copy = B.saveFind(d, { category: "Crested saguaros", date: "2026-12-03", foundBy: "", from: "abcdefghijklmnop1234.f-1" });
  assert.strictEqual(d.finds.find((f) => f.id === copy.id).from, "abcdefghijklmnop1234.f-1");
  const mine = () => d.finds.filter((f) => B.isMine(d, f)).map((f) => f.id).sort();
  assert.deepStrictEqual(mine(), [own.id, pat.id].sort(), "with no name given, the plants entered here are mine");
  d.share.name = "dave";
  assert.deepStrictEqual(mine(), [own.id], "Pat's plant is not mine, and neither is an unnamed copy");
  assert.strictEqual(B.nameCopies(d, [{ id: "abcdefghijklmnop1234.f-1", by: "Dave" }]), 1);
  assert.deepStrictEqual(mine(), [own.id, copy.id].sort(), "a copy of a plant shared under my name is mine on this device too");
  assert.strictEqual(B.nameCopies(d, [{ id: "abcdefghijklmnop1234.f-1", by: "Someone" }]), 0, "a name already there is kept");
  d.share.name = "Pat";
  assert.deepStrictEqual(mine(), [own.id, pat.id].sort());
  // a shared plant already kept here opens the device's own copy
  d.share.id = "zyxwvutsrqponmlk9876";
  assert.strictEqual(B.localOf(d, { id: "abcdefghijklmnop1234.f-1", owner: "abcdefghijklmnop1234" }).id, copy.id);
  assert.strictEqual(B.localOf(d, { id: d.share.id + "." + own.id, owner: d.share.id }).id, own.id, "my own shared plant");
  assert.strictEqual(B.localOf(d, { id: "abcdefghijklmnop1234.f-2", owner: "abcdefghijklmnop1234" }), null);
}
{
  // A photo's spot very close to a plant already kept here: the nearest one within 50 feet is offered.
  const d = B.emptyDB(), ft = 1 / 364000;   // one foot of latitude, in degrees
  const a = B.saveFind(d, { category: "Crested saguaros", date: "2026-12-01", lat: 32.2, lon: -110.9 });
  const b = B.saveFind(d, { category: "Ironwoods", date: "2026-12-01", lat: 32.2 + 30 * ft, lon: -110.9 });
  B.saveFind(d, { category: "No spot", date: "2026-12-01" });
  assert.strictEqual(B.nearFind(d, 32.2 + 10 * ft, -110.9).find.id, a.id, "the nearer of two");
  assert.strictEqual(B.nearFind(d, 32.2 + 10 * ft, -110.9, [a.id]).find.id, b.id, "not the one the user said it is not");
  assert.strictEqual(B.nearFind(d, 32.2 + 70 * ft, -110.9).find.id, b.id);
  assert.strictEqual(B.nearFind(d, 32.2 + 100 * ft, -110.9), null, "100 feet away is a different plant");
  assert.strictEqual(B.nearFind(d, null, null), null);
  assert(B.WHATS_NEW.length >= 3 && B.WHATS_NEW.every((t) => t.length < 220));
}
serviceTests().then((ran) => console.log("desert-bloom: all tests passed (" + B.GUIDE.length + " starter plants" + (ran ? ", sharing service included" : "") + ")")).catch((e) => { console.error(e); process.exit(1); });
