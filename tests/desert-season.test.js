// Tests the month cards of Desert Season Cards. Run: node tests/desert-season.test.js
const path = require("path");
const fs = require("fs");
const assert = require("assert");
const D = require(path.join(__dirname, "../desert-season/core.js"));
const dir = path.join(__dirname, "../desert-season");

// Twelve cards, in calendar order, each complete
const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
assert.deepEqual(D.MONTHS.map((m) => m.name), names);
D.MONTHS.forEach((m) => {
  assert(m.title && m.tell && m.safety, m.name + " has a title, a line for visitors and a safety tip");
  assert(m.items.length >= 3 && m.items.length <= 5, m.name + " has 3 to 5 things happening");
  m.items.forEach(([kind, text]) => {
    assert(D.KINDS[kind], m.name + ": " + kind + " is a known kind");
    assert(text.length > 20 && text.length < 220, m.name + ": item is a sensible length");
  });
  assert(m.safety.length < 260, m.name + ": safety tip is short enough to read aloud");
  assert(m.sources.length >= 1, m.name + " lists where it comes from");
  m.sources.forEach((id) => assert(D.SOURCES[id], m.name + ": source " + id + " exists"));
  assert(Number.isInteger(m.hi) && Number.isInteger(m.lo) && m.hi > m.lo, m.name + " has a high above its low");
});

// Every source is used and is a secure web address
Object.entries(D.SOURCES).forEach(([id, s]) => {
  assert(/^https:\/\//.test(s.url), id + " is https");
  assert(D.MONTHS.some((m) => m.sources.includes(id) || m.items.some((it) => it[2] && it[2].src === id)), id + " is used on a card");
});

// Typical highs and lows match the NWS 1991-2020 Tucson normals, rounded
const nws = [[66.5, 40.8], [69.2, 43.2], [75.8, 48.0], [82.9, 53.3], [91.8, 61.8], [101.2, 71.1],
  [100.2, 76.3], [98.6, 75.2], [95.1, 70.4], [86.3, 59.0], [75.1, 47.9], [65.5, 40.5]];
D.MONTHS.forEach((m, i) => {
  assert(Math.abs(m.hi - nws[i][0]) <= 0.5, m.name + " high");
  assert(Math.abs(m.lo - nws[i][1]) <= 0.5, m.name + " low");
});

// Facts that must stay right on the right cards
assert(/June 15/.test(D.MONTHS[5].items.map((x) => x[1]).join(" ")), "monsoon season starts June 15");
assert(/September 30/.test(D.MONTHS[8].tell), "monsoon season ends September 30");
assert(/saguaro/i.test(D.MONTHS[4].tell), "May is saguaro bloom");
assert(/mid to late March/.test(D.MONTHS[2].tell), "March wildflower peak");
assert(/car/.test(D.MONTHS[5].safety), "June warns about hot cars");
assert(/thunder/i.test(D.MONTHS[6].safety), "July warns about lightning");
assert(/flood/i.test(D.MONTHS[7].safety) && /dust/i.test(D.MONTHS[7].safety), "August warns about floods and dust");

// Opening on today's month, and stepping around the year
assert.equal(D.monthIndex(new Date(2026, 11, 7)), 11);
assert.equal(D.monthIndex(new Date(2027, 0, 1)), 0);
assert.equal(D.step(11, 1), 0);
assert.equal(D.step(0, -1), 11);
assert.equal(D.step(5, 13), 6);

// The text to send a visitor
const t = D.shareText(4);
assert(t.startsWith("What's happening in the Sonoran Desert in May"));
assert(t.includes("high 92°F, low 62°F"));
assert(t.includes("Safety tip: "));
assert.equal(t.split("\n").filter((l) => l.startsWith("• ")).length, D.MONTHS[4].items.length);
// ...carries the extra reading and its links, and ends with the card's own address
D.MONTHS.forEach((m, i) => {
  const txt = D.shareText(i), ls = txt.split("\n");
  const mores = m.items.map(D.moreFor).filter(Boolean);
  assert.equal(ls.filter((l) => l.startsWith("  More: ")).length, mores.length, m.name + ": every extra reading is in the text");
  mores.forEach((x) => { assert(txt.includes("  More: " + x.text)); assert(txt.includes("  Read more: " + x.source.url)); });
  assert.equal(ls[ls.length - 1], "See the card: " + D.shareLink(i));
});

// The extra reading behind a line: a few sentences and a source that exists
let withMore = 0;
D.MONTHS.forEach((m) => {
  assert(m.items.some((it) => D.moreFor(it)), m.name + " has at least one line with more to read");
  m.items.forEach((it) => {
    assert(it.length === 2 || it.length === 3, m.name + ": a line is a kind, a sentence and perhaps more");
    const more = D.moreFor(it);
    if (!it[2]) return assert.equal(more, null);
    withMore++;
    assert(more.text.length > 40 && more.text.length < 420, m.name + ": the extra reading is a few sentences");
    assert(more.source && /^https:\/\//.test(more.source.url), m.name + ": the extra reading names its source");
    assert(!/https?:/.test(more.text), m.name + ": no web address in the text itself");
  });
});
assert(withMore >= 24, "most cards have several lines with more to read");
assert.equal(D.moreFor(["weather", "Plain line"]), null);

// The QR code's address: one neutral web address, the month after "#", and the page reads it back
assert(/^https:\/\/[a-z0-9-]+\.pages\.dev\/$/.test(D.SHARE_URL), "the shared address has no person's name in it");
assert(!/github|dfwilley/i.test(D.SHARE_URL));
assert.equal(D.shareLink(4), D.SHARE_URL + "#may");
D.MONTHS.forEach((m, i) => assert.equal(D.monthFromHash(new URL(D.shareLink(i)).hash), i, m.name + " link opens its card"));
assert.equal(D.monthFromHash("#MAY"), 4);
assert.equal(D.monthFromHash("#12"), 11);
assert.equal(D.monthFromHash("#1"), 0);
["", "#", "#0", "#13", "#smarch", "#<script>", null, undefined].forEach((h) => assert.equal(D.monthFromHash(h), -1));

// ---------- the park guide ----------
const G = require(path.join(__dirname, "../desert-season/guide.js"));
assert.equal(G.TOPICS.length, 9, "nine topics");
const tids = G.TOPICS.map((t) => t.id);
assert.deepEqual(tids, ["saguaro", "time", "basics", "what", "rules", "help", "sun", "nearby", "history"], "topic ids are in shared links, so they must not change");
const usedSrc = new Set();
G.TOPICS.forEach((t) => {
  assert(/^[a-z]+$/.test(t.id) && t.title && t.about && t.emoji, t.id + " is complete");
  assert(t.entries.length >= 3 && t.entries.length <= 14, t.id + " has a sensible number of entries");
  assert.equal(new Set(t.entries.map((e) => e[0])).size, t.entries.length, t.id + ": no question twice");
  t.entries.forEach((e) => {
    assert.equal(e.length, 3, t.id + ": an entry is a question, an answer and a source");
    assert(e[0].length >= 5 && e[0].length <= 60, t.id + ": question length: " + e[0]);
    assert(e[1].length >= 60 && e[1].length <= 520, t.id + ": answer length: " + e[0]);
    assert(!/https?:/.test(e[1]), t.id + ": no web address inside an answer");
    assert(G.sourceOf(e), t.id + ": source exists for " + e[0]);
    usedSrc.add(e[2]);
  });
});
Object.entries(G.SOURCES).forEach(([id, x]) => {
  assert(/^https:\/\/(www\.nps\.gov|desertmuseum\.org|tucsonbirds\.org|www\.weather\.gov)\//.test(x.url), id + " is one of the known sources");
  assert(usedSrc.has(id), id + " is used");
});
// Facts that must stay right
const ans = (tid, part) => G.topic(tid).entries.find((e) => e[0].includes(part))[1];
assert(/911/.test(ans("help", "rattlesnake")) && /still/.test(ans("help", "rattlesnake")));
assert(/Do not grab/.test(ans("help", "cholla")));
assert(/one quart/.test(ans("help", "hot")) && /10 am and 4 pm/.test(ans("help", "hot")));
assert(/30 miles/.test(ans("basics", "two parts")) && /does not take cash/.test(ans("basics", "cost")));
assert(/1933/.test(ans("history", "become a park")) && /1961/.test(ans("history", "become a park")) && /1994/.test(ans("history", "become a park")));
assert(/peccary/.test(ans("what", "Javelina")) && /^No\./.test(ans("rules", "drone")));
assert(/locked at 8 pm/.test(ans("sun", "Gates Pass")));
assert(!/tourniquet|suck|cut the/i.test(JSON.stringify(G.TOPICS)), "no risky first aid");
// Links and text
assert.equal(G.topicFromHash("#guide"), "");
assert.equal(G.topicFromHash("#guide-saguaro"), "saguaro");
assert.equal(G.topicFromHash("#GUIDE-Sun"), "sun");
["", "#may", "#guide-", "#guide-nope", "#guide-saguaro2", null].forEach((h) => assert.equal(G.topicFromHash(h), null));
tids.forEach((id) => {
  assert.equal(G.topicFromHash(new URL(G.shareLink(D.SHARE_URL, id)).hash), id);
  assert.equal(D.monthFromHash("#guide-" + id), -1, "a guide link is never taken for a month");
  const txt = G.shareText(D.SHARE_URL, id, Date.UTC(2026, 11, 21, 19));
  assert(txt.startsWith("Saguaro National Park: " + G.topic(id).title));
  assert.equal(txt.split("\n").filter((l) => l.startsWith("• ")).length, G.topic(id).entries.length);
  assert(txt.endsWith("See it online: " + D.SHARE_URL + "#guide-" + id));
});
// Sunrise and sunset in Tucson, against published times (within 3 minutes), on Arizona's clock all year
const near = (got, h, m) => assert(Math.abs(got - (h * 60 + m)) <= 3, "sun time " + G.clock(got) + " should be about " + h + ":" + m);
near(G.sunTimes(2026, 12, 21).rise, 7, 20); near(G.sunTimes(2026, 12, 21).set, 17, 23);
near(G.sunTimes(2027, 6, 21).rise, 5, 17); near(G.sunTimes(2027, 6, 21).set, 19, 32);
near(G.sunTimes(2027, 3, 20).rise, 6, 28); near(G.sunTimes(2027, 3, 20).set, 18, 35);
assert.equal(G.clock(0), "12:00 am"); assert.equal(G.clock(12 * 60 + 5), "12:05 pm"); assert.equal(G.clock(17 * 60 + 23), "5:23 pm"); assert.equal(G.clock(419.6), "7:00 am");
// "Today" is Tucson's date whatever the phone's clock says: 6:30 am UTC on Dec 22 is still Dec 21 in Tucson
assert.equal(G.sunToday(Date.UTC(2026, 11, 22, 6, 30)).date, "December 21");
assert.equal(G.sunToday(Date.UTC(2026, 11, 22, 7, 30)).date, "December 22");
assert(/^10 hours \d+ minutes$/.test(G.sunToday(Date.UTC(2026, 11, 21, 19)).daylight));
assert(G.shareText(D.SHARE_URL, "sun", Date.UTC(2026, 11, 21, 19)).includes("Today in Tucson (December 21): sunrise 7:"));

// Offline list: every file the page needs is kept, and every kept file exists
const sw = fs.readFileSync(path.join(dir, "sw.js"), "utf8");
const shell = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\])/)[1].replace(/\s+/g, " "));
shell.filter((f) => f !== "./").forEach((f) => assert(fs.existsSync(path.join(dir, f)), f + " exists"));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
[...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]).forEach((f) => assert(shell.includes(f), f + " is kept for offline use"));

// No personal data or outside addresses in the page itself
assert(!/https?:\/\//.test(html.replace(/<meta[^>]*>/g, "")), "the page loads nothing from the internet");

console.log("desert-season: all tests passed");
