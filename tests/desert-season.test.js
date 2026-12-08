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
  assert(D.MONTHS.some((m) => m.sources.includes(id)), id + " is used on a card");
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

// Offline list: every file the page needs is kept, and every kept file exists
const sw = fs.readFileSync(path.join(dir, "sw.js"), "utf8");
const shell = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\])/)[1].replace(/\s+/g, " "));
shell.filter((f) => f !== "./").forEach((f) => assert(fs.existsSync(path.join(dir, f)), f + " exists"));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
[...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]).forEach((f) => assert(shell.includes(f), f + " is kept for offline use"));

// No personal data or outside addresses in the page itself
assert(!/https?:\/\//.test(html.replace(/<meta[^>]*>/g, "")), "the page loads nothing from the internet");

console.log("desert-season: all tests passed");
