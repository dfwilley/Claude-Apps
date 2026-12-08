// Tests the steps, fixes and rules of Flight SCNR Companion. Run: node tests/flightscnr-companion.test.js
const path = require("path");
const fs = require("fs");
const assert = require("assert");
const F = require(path.join(__dirname, "../flightscnr-companion/core.js"));
const dir = path.join(__dirname, "../flightscnr-companion");

// Every step, care command, page and fix has its own id and is complete
const steps = F.STAGES.flatMap((s) => s.steps);
const ids = [...F.STAGES, ...steps, ...F.CARE, ...F.PAGES, ...F.FIXES].map((x) => x.id);
assert.equal(new Set(ids).size, ids.length, "no id is used twice");
F.STAGES.forEach((s) => { assert(s.title && s.steps.length, s.id + " has steps"); assert(F.SOURCES[s.src], s.id + " names its wiki page"); });
steps.forEach((x) => { assert(x.title && x.text, x.id + " has a title and text"); if (x.link) assert(F.SOURCES[x.link], x.id + " link exists"); });
F.FIXES.forEach((f) => assert(f.title && f.steps.length, f.id + " says what to try"));
Object.entries(F.SOURCES).forEach(([id, s]) => assert(/^https:\/\//.test(s.url), id + " is https"));

// The commands are the project's own, letter for letter (from its Software Setup, Web Portal and Troubleshooting pages)
const known = [
  "ssh {user}@{host}.local",
  "sudo nano /boot/firmware/config.txt",
  "sudo shutdown -h now",
  "sudo reboot",
  "git clone https://github.com/yashmulgaonkar/FlightScnr_Pi.git ~/FlightScnr_Pi",
  "cd ~/FlightScnr_Pi",
  "sudo bash install-pi.sh",
  "sudo bash ~/FlightScnr_Pi/install-pi.sh",
  "sudo systemctl status flightscnr",
  "sudo systemctl restart flightscnr",
  "sudo journalctl -u flightscnr -f",
  "vcgencmd measure_temp",
  "bash ~/FlightScnr_Pi/install-pi.sh update",
  "sudo rm -f /var/lib/flightscnr/update.lock /var/lib/flightscnr/update-status.json",
  "cd ~/FlightScnr_Pi && bash install-pi.sh update",
  "curl -fsSL https://raw.githubusercontent.com/yashmulgaonkar/FlightScnr_Pi/main/scripts/repair-ota.sh | bash",
  "sudo apt install mpv bluez libspa-0.2-bluetooth pulseaudio-utils",
  "sudo rm -rf /var/lib/apt/lists/*",
  "sudo apt-get clean",
  "sudo apt-get update",
];
const used = [...steps.flatMap((x) => x.cmds || []), ...F.CARE.map((c) => c.cmd), ...F.FIXES.flatMap((f) => f.cmds || [])];
used.forEach((c) => assert(known.includes(c), "unexpected command: " + c));
const install = steps.find((x) => x.id === "install-run").cmds;
assert.deepEqual(install, known.slice(4, 7), "the three install commands, in order");

// The screen lines: one shared line plus the right one for each panel
assert.deepEqual(F.overlayLines("c"), ["dtoverlay=vc4-kms-v3d", "dtoverlay=vc4-kms-dsi-waveshare-panel,4_0_inchC"]);
assert.deepEqual(F.overlayLines("touch"), ["dtoverlay=vc4-kms-v3d", "dtoverlay=vc4-kms-dsi-waveshare-panel-v2,4_0_inch_c"]);
assert.deepEqual(F.overlayLines("nonsense"), F.overlayLines("c"));

// The Pi's name, however it is typed
assert.equal(F.cleanHost(" http://RaspberryPi.local/stats "), "raspberrypi");
assert.equal(F.cleanHost("pi@scnr.local:8080"), "scnr");
assert.equal(F.cleanHost("192.168.1.50"), "192.168.1.50");
assert.equal(F.cleanHost("my radar!"), "myradar");
assert.equal(F.cleanHost(""), "");
assert.equal(F.cleanSettings({ host: "" }).host, "raspberrypi");
assert.equal(F.cleanSettings({ user: "Don W" }).user, "donw");
assert.equal(F.cleanSettings({ port: "99999" }).port, 80);
assert.equal(F.cleanSettings({ display: "x" }).display, "c");
assert.equal(F.cleanSettings({ speaker: false }).speaker, false);
assert.equal(F.cleanSettings({}).speaker, true);

// Addresses of the Pi's pages
assert.equal(F.pageUrl({}, "/"), "http://raspberrypi.local/");
assert.equal(F.pageUrl({ host: "scnr", port: 8080 }, "/stats"), "http://scnr.local:8080/stats");
assert.equal(F.pageUrl({ host: "192.168.1.50" }, "/counter"), "http://192.168.1.50/counter");
assert.equal(F.pageUrl({ host: "8.8.8.8" }, "/"), "", "an address out on the internet is refused");
assert.deepEqual(F.PAGES.map((p) => p.path), ["/", "/stats", "/closest", "/farthest", "/counter"]);
assert.equal(F.PAGES.filter((p) => p.check).length, 1);

// The iPhone app may only check addresses on the home network
["http://raspberrypi.local/counter", "http://scnr.local:8080/counter", "http://192.168.1.50/counter", "http://10.0.0.7/counter", "http://172.20.1.1/x"]
  .forEach((u) => assert(F.isHomeUrl(u), u));
["https://raspberrypi.local/counter", "http://example.com/counter", "http://8.8.8.8/", "http://172.32.0.1/", "http://a.b.local/", "http://evil.com/.local", "file:///etc/passwd", "http://raspberrypi.local@evil.com/"]
  .forEach((u) => assert(!F.isHomeUrl(u), u));
F.PAGES.forEach((p) => assert(F.isHomeUrl(F.pageUrl({}, p.path)), p.id));

// Filling in the name and user
assert.equal(F.fill("ssh {user}@{host}.local", { host: "scnr", user: "don" }), "ssh don@scnr.local");
assert.equal(F.fill("ssh {user}@{host}.local", { host: "192.168.1.50" }), "ssh pi@192.168.1.50");
assert.equal(F.fill("name it {host}", {}), "name it raspberrypi");

// Steps that depend on the build
const idsFor = (s) => F.plan(s).flatMap((st) => st.steps.map((x) => x.id));
assert(idsFor({ speaker: true }).includes("build-speaker") && idsFor({ speaker: true }).includes("parts-speaker"));
assert(!idsFor({ speaker: false }).includes("build-speaker") && !idsFor({ speaker: false }).includes("parts-speaker"));
assert(idsFor({ display: "touch" }).includes("build-touchpower"));
assert(!idsFor({ display: "c" }).includes("build-touchpower"));

// Progress counts only the steps that apply
const all = {}; steps.forEach((x) => { all[x.id] = true; });
[{}, { speaker: false }, { display: "touch" }, { display: "touch", speaker: false }].forEach((s) => {
  const p = F.progress(s, all);
  assert.equal(p.percent, 100); assert.equal(p.nextStage, null); assert.equal(p.total, idsFor(s).length);
});
const none = F.progress({}, {});
assert.equal(none.done, 0); assert.equal(none.percent, 0); assert.equal(none.nextStage, "parts");
const some = {}; F.STAGES[0].steps.forEach((x) => { some[x.id] = true; });
assert.equal(F.progress({}, some).nextStage, "card");
assert.equal(F.progress({ speaker: false }, { "parts-core": true, "parts-case": true }).nextStage, "card", "a hidden step doesn't hold a stage open");

// Reading the flight counter's reply, whatever shape it has
assert.deepEqual(F.summarize('{"total_flights": 1234, "today": 56}'), [{ name: "Total flights", value: "1,234" }, { name: "Today", value: "56" }]);
assert.deepEqual(F.summarize('{"flightCount": 7, "running": true, "seen": [1,2,3]}'),
  [{ name: "Flight count", value: "7" }, { name: "Running", value: "yes" }, { name: "Seen", value: "3 items" }]);
assert.deepEqual(F.summarize('{"today": {"count": 5, "max": 2.345}}'), [{ name: "Today count", value: "5" }, { name: "Today max", value: "2.35" }]);
assert.deepEqual(F.summarize("42"), [{ name: "Value", value: "42" }]);
assert.deepEqual(F.summarize("<html><body>Hello <b>there</b></body></html>"), [{ name: "Reply", value: "Hello there" }]);
assert.deepEqual(F.summarize(""), []);
const big = {}; for (let i = 0; i < 40; i++) big["k" + i] = i;
assert.equal(F.summarize(JSON.stringify(big)).length, 12, "never more than twelve rows");

// The history of live checks
let checks = [];
for (let i = 0; i < 250; i++) checks = F.addCheck(checks, { t: i * 1000, ok: true, ms: 40 });
assert.equal(checks.length, F.KEEP_CHECKS); assert.equal(checks[0].t, 50000);
const hist = [{ t: 1000, ok: true, ms: 30 }, { t: 2000, ok: false, ms: 0 }, { t: 3000, ok: true, ms: 50 }, { t: 4000, ok: true, ms: 70 }];
const sum = F.checkSummary(hist, 0);
assert.equal(sum.count, 4); assert.equal(sum.up, 3); assert.equal(sum.percent, 75);
assert.equal(sum.lastUp, 4000); assert.equal(sum.lastDown, 2000); assert.equal(sum.upSince, 3000); assert.equal(sum.avgMs, 50);
assert.equal(F.checkSummary(hist, 2500).count, 2);
assert.equal(F.checkSummary(hist.slice(0, 2), 0).upSince, null);
assert.equal(F.checkSummary([], 0).percent, null);
assert.equal(F.ago(0, 5000), "just now"); assert.equal(F.ago(0, 30000), "30 seconds ago");
assert.equal(F.ago(0, 60000), "1 minute ago"); assert.equal(F.ago(0, 3 * 3600000), "3 hours ago"); assert.equal(F.ago(0, 5 * 86400000), "5 days ago");

// The files the app needs are all there and all listed for offline use
const sw = fs.readFileSync(path.join(dir, "sw.js"), "utf8");
const shell = JSON.parse(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1]);
shell.filter((f) => f !== "./").forEach((f) => assert(fs.existsSync(path.join(dir, f)), f + " exists"));
["index.html", "style.css", "core.js", "app.js"].forEach((f) => assert(shell.includes(f), f + " is kept for offline use"));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
assert(/connect-src 'self'/.test(html), "the web page talks to nothing but its own site");
assert(!/style="/.test(fs.readFileSync(path.join(dir, "app.js"), "utf8")), "no styles written into the HTML (the page's security rules block them)");

console.log("flightscnr-companion: all tests passed");
