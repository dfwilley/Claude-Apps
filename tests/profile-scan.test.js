// Tests Profile Scan's photo-to-DXF rules on made-up photos of a part whose true sizes are known.
// Run: node tests/profile-scan.test.js
const path = require("path");
const assert = require("assert");
const PS = require(path.join(__dirname, "../profile-scan/core.js"));
let checks = 0;
const ok = (cond, msg) => { assert(cond, msg); checks++; };
const near = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol, `${msg}: got ${a.toFixed(4)}, expected ${b.toFixed(4)} ±${tol}`);

// ---------- drill sizes ----------
const num = PS.DRILLS.filter((d) => d.kind === "number"), let_ = PS.DRILLS.filter((d) => d.kind === "letter");
ok(num.length === 60 && let_.length === 26, "number drills #1-#60 and letters A-Z");
for (let i = 1; i < num.length; i++) ok(num[i].d < num[i - 1].d, `#${i + 1} is smaller than #${i}`);
for (let i = 1; i < let_.length; i++) ok(let_[i].d > let_[i - 1].d, `letter ${let_[i].name} is bigger than ${let_[i - 1].name}`);
ok(num[29].name === "#30" && num[29].d === 0.1285, "#30 is 0.1285");
ok(num[39].name === "#40" && num[39].d === 0.098, "#40 is 0.0980");
ok(PS.snapDrill(0.1281, "all").name === "#30", "0.1281 snaps to #30");
ok(PS.snapDrill(0.1281, "frac").name === '1/8"', "fractions only: 0.1281 snaps to 1/8");
ok(PS.snapDrill(0.2502, "all").name === '1/4"', "0.250 prefers 1/4 over letter E (same size)");
ok(PS.snapDrill(0.5, "off") === null, "snapping off");
ok(PS.snapDrill(0.320, "frac", 0.005) === null, "too far from any fraction: not snapped");
ok(PS.snapDrill(1.3, "all") === null, "bigger than 1 inch: not snapped");

// ---------- homography ----------
{
  const src = [{ x: 10, y: 20 }, { x: 300, y: 35 }, { x: 320, y: 400 }, { x: 0, y: 380 }];
  const dst = [{ x: 0, y: 0 }, { x: 8.5, y: 0 }, { x: 8.5, y: 11 }, { x: 0, y: 11 }];
  const H = PS.homography(src, dst);
  src.forEach((p, i) => { const q = PS.applyH(H, p); ok(PS.dist(q, dst[i]) < 1e-9, "homography maps each corner"); });
}

// ---------- whole scans of made-up photos ----------
const P = PS.SAMPLE_PART;
function scan(name, opts, expectSize, traceOpt) {
  const img = PS.makeSample(opts);
  const found = PS.findPaper(img);
  ok(found, `${name}: sheet found`);
  // corners: the made-up sheet's corners, in the order top-left, top-right, bottom-right, bottom-left as seen
  const want = PS.orderCorners(img.corners);
  found.corners.forEach((c, i) => ok(PS.dist(c, want[i]) < 1.0, `${name}: corner ${i} within a pixel (off ${PS.dist(c, want[i]).toFixed(2)} px)`));
  const size = PS.paperSize(found.corners);
  ok(size.w === expectSize.w && size.h === expectSize.h, `${name}: sheet read as ${expectSize.w} x ${expectSize.h}`);
  const flat = PS.flatten(img, found.corners, size);
  const tr = PS.trace(flat, traceOpt || {});
  ok(!tr.lowContrast, `${name}: enough contrast`);
  const shapes = PS.buildShapes(tr, { snap: "all", tol: 0.004 });
  return { img, found, size, flat, tr, shapes };
}
// The sheet as seen is turned to landscape, so the part's coordinates are turned too: map the true part to them.
function checkPart(name, r, toSheet) {
  const outlines = r.shapes.filter((s) => !s.hole), holes = r.shapes.filter((s) => s.hole);
  ok(outlines.length === 1, `${name}: one outline (got ${outlines.length})`);
  ok(holes.length === 4, `${name}: four holes (got ${holes.length})`);
  const o = outlines[0];
  const lines = o.parts.filter((g) => g.type === "line"), arcs = o.parts.filter((g) => g.type === "arc");
  ok(lines.length === 4 && arcs.length === 4, `${name}: outline is 4 lines and 4 arcs (got ${o.parts.map((g) => g.type).join(",")})`);
  for (const a of arcs) near(a.r, P.r, 0.006, `${name}: corner radius`);
  const b = PS.bounds([o]);
  const c0 = toSheet({ x: P.x0, y: P.y0 }), c1 = toSheet({ x: P.x0 + P.w, y: P.y0 + P.h });
  near(b.w, Math.abs(c1.x - c0.x), 0.006, `${name}: outline width`);
  near(b.h, Math.abs(c1.y - c0.y), 0.006, `${name}: outline height`);
  near(b.x0, Math.min(c0.x, c1.x), 0.006, `${name}: outline left edge`);
  near(b.y0, Math.min(c0.y, c1.y), 0.006, `${name}: outline top edge`);
  // corners of the straight edges meet the arcs (closed chain)
  for (let k = 0; k < o.parts.length; k++) ok(PS.dist(o.parts[k].b, o.parts[(k + 1) % o.parts.length].a) < 1e-9, `${name}: outline is closed`);
  for (const h of P.holes) {
    const t = toSheet(h);
    const got = holes.find((s) => s.parts[0].type === "circle" && PS.dist(s.parts[0].c, t) < 0.03);
    ok(got, `${name}: hole at ${h.x},${h.y} found as a circle`);
    near(got.dia, h.d, 0.004, `${name}: hole ${h.d} diameter`);
    near(PS.dist(got.parts[0].c, t), 0, 0.006, `${name}: hole ${h.d} position`);
    const want = h.d === 0.1285 ? "#30" : h.d === 0.5 ? '1/2"' : '1/4"';
    ok(got.snap && got.snap.name === want, `${name}: hole snaps to ${want}`);
  }
}
const same = (q) => q;

let r = scan("straight-ish", {}, { w: 8.5, h: 11 });
checkPart("straight-ish", r, same);

// phone tipped well back: the far edge of the sheet looks much narrower than the near edge
r = scan("steep angle", { corners: [{ x: 430, y: 380 }, { x: 1080, y: 360 }, { x: 1420, y: 1880 }, { x: 90, y: 1900 }] }, { w: 8.5, h: 11 });
checkPart("steep angle", r, same);

// sheet turned a quarter turn and skewed: it is seen as landscape (11 wide). Sheet point (x, y) is then seen at
// (y, 8.5 - x) in the flattened picture, because the sheet's top-left corner is now its bottom-left.
r = scan("landscape", { w: 2000, h: 1500, corners: [{ x: 260, y: 1340 }, { x: 180, y: 250 }, { x: 1750, y: 170 }, { x: 1820, y: 1300 }] }, { w: 11, h: 8.5 });
checkPart("landscape", r, (q) => ({ x: q.y, y: 8.5 - q.x }));

// a bright part (lighter than the paper)
r = scan("light part", { light: true }, { w: 8.5, h: 11 }, { light: true });
checkPart("light part", r, same);

// a handle dropped near (not exactly on) a corner settles onto it onto the sheet's corner
{
  const img = PS.makeSample({});
  const want = PS.orderCorners(img.corners);
  for (const off of [40, 90, -90]) {
    const q = want.map((p) => ({ ...p })); q[2] = { x: q[2].x + off, y: q[2].y - off * 0.7 };
    const got = PS.refineQuad(img, PS.orderCorners(q), { reach: 0.06, passes: 5 });
    got.forEach((c, i) => ok(PS.dist(c, want[i]) < 0.5, `corner dragged ${off} px off settles back (corner ${i} off ${PS.dist(c, want[i]).toFixed(2)} px)`));
  }
}

// ---------- DXF ----------
{
  const r0 = scan("dxf", {}, { w: 8.5, h: 11 });
  const { text, count, size } = PS.toDXF(r0.shapes);
  ok(/\$INSUNITS\r\n70\r\n1\r\n/.test(text), "DXF says inches");
  ok(text.endsWith("0\r\nEOF\r\n"), "DXF ends properly");
  const lines = text.split("\r\n");
  const ents = [];
  for (let i = lines.indexOf("ENTITIES") + 1; i < lines.length - 1; i += 2) {
    if (lines[i] === "0" && /^(LINE|ARC|CIRCLE)$/.test(lines[i + 1])) ents.push({ type: lines[i + 1], g: {} });
    else if (ents.length && lines[i] !== "0") ents[ents.length - 1].g[lines[i]] = lines[i + 1];
    if (lines[i] !== "0" && lines[i + 1] === undefined) break;
  }
  ok(ents.length === count && count === 12, `12 entities: 4 lines, 4 arcs, 4 circles (got ${ents.length})`);
  const ends = [];
  for (const e of ents) {
    const g = (k) => parseFloat(e.g[k]);
    if (e.type === "LINE") ends.push({ x: g("10"), y: g("20") }, { x: g("11"), y: g("21") });
    if (e.type === "ARC") {
      const c = { x: g("10"), y: g("20") }, R = g("40"), s = g("50") / 180 * Math.PI, f = g("51") / 180 * Math.PI;
      ends.push({ x: c.x + R * Math.cos(s), y: c.y + R * Math.sin(s) }, { x: c.x + R * Math.cos(f), y: c.y + R * Math.sin(f) });
      let sweep = g("51") - g("50"); if (sweep < 0) sweep += 360;
      near(sweep, 90, 3, "each corner arc turns about 90 degrees counterclockwise");
    }
    if (e.type === "CIRCLE") ok(["0.064250", "0.250000", "0.125000"].includes(e.g["40"]), `snapped hole radius written (${e.g["40"]})`);
  }
  for (const p of ends) ok(ends.filter((q) => PS.dist(p, q) < 2e-5).length === 2, "every line and arc end meets exactly one other end");
  const xs = ends.map((p) => p.x), ys = ends.map((p) => p.y);
  near(Math.min(...xs), 0, 0.002, "drawing starts at x = 0");
  near(Math.min(...ys), 0, 0.002, "drawing starts at y = 0");
  near(size.w, 4.0, 0.006, "DXF width"); near(size.h, 2.5, 0.006, "DXF height");
  // the 1/2 hole is 0.75 above the bottom edge of the plate in the photo, which in the drawing (y up) is 1.75 up
  const half = ents.find((e) => e.type === "CIRCLE" && e.g["40"] === "0.250000");
  near(parseFloat(half.g["10"]), 2.0, 0.006, "1/2 hole x in the drawing");
  near(parseFloat(half.g["20"]), 1.25, 0.006, "1/2 hole y in the drawing (y runs up)");
}

// ---------- measuring and the scale check ----------
{
  near(PS.rescale(1, 3.98, 4.0), 4.0 / 3.98, 1e-12, "scale check sets the new scale");
  ok(PS.rescale(1.01, 0, 4) === 1.01, "a zero measurement leaves the scale alone");
  const m = PS.measure({ x: 1, y: 1 }, { x: 4, y: 5 });
  ok(m.d === 5 && m.dx === 3 && m.dy === 4, "distance, across and up");
  const r1 = scan("scaled", {}, { w: 8.5, h: 11 });
  const big = PS.buildShapes(r1.tr, { snap: "all", scale: 1.01 });
  const b = PS.bounds(big.filter((s) => !s.hole));
  near(b.w, 4.04, 0.007, "a 1% scale correction makes the part 1% bigger");
  const sp = PS.snapPoints(big);
  ok(sp.filter((s) => s.what === "center").length === 4 && sp.filter((s) => s.what === "corner").length === 8, "tap-snap points: 4 hole centers, 8 joints");
}

// ---------- warnings ----------
{
  // a part that runs off the edge of the sheet
  const part = { x0: -1, y0: 3, w: 4, h: 2, r: 0.25, holes: [] };
  const img = PS.makeSample({ part });
  const f = PS.findPaper(img);
  ok(f, "sheet still found with a part over its edge");
  const tr = PS.trace(PS.flatten(img, f.corners, PS.paperSize(f.corners)), {});
  ok(tr.loops.some((L) => L.edgeHit), "a part over the edge of the sheet is flagged");
  // no sheet at all
  const dark = { w: 400, h: 300, d: new Uint8Array(400 * 300).fill(40) };
  ok(PS.findPaper(dark) === null, "no sheet in a dark photo");
}

// ---------- version numbers kept in step ----------
{
  const fs = require("fs");
  const yml = fs.readFileSync(path.join(__dirname, "../native/profile-scan/project.yml"), "utf8");
  const sw = fs.readFileSync(path.join(__dirname, "../profile-scan/sw.js"), "utf8");
  ok(yml.includes(`MARKETING_VERSION: "${PS.VERSION}"`), `iPhone app version matches ${PS.VERSION}`);
  ok(sw.includes(`"profilescan-v${PS.VERSION}"`), `offline cache name matches ${PS.VERSION}`);
  const html = fs.readFileSync(path.join(__dirname, "../profile-scan/index.html"), "utf8");
  for (const id of ["s-about", "ab-version", "ab-build", "btn-about"]) ok(html.includes(`id="${id}"`), `About page has ${id}`);
}

console.log(`Profile Scan: all ${checks} checks passed.`);
