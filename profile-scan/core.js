// Profile Scan: the rules, with no screen code, so the same file runs in the browser, in the iPhone app and in the
// Node test (tests/profile-scan.test.js).
//
// A photo of a flat part lying on a sheet of US Letter paper (8.5 x 11 in) becomes a DXF drawing in inches:
//   1. findPaper     finds the sheet: the largest bright patch, its four corners, then each edge refined to a
//                    fraction of a pixel from the photo at full size.
//   2. flatten       undoes the camera angle (a "homography", the math that maps one four-sided shape onto
//                    another) so the sheet becomes a true 8.5 x 11 in rectangle at PPI dots per inch.
//   3. trace         sets the light/dark level halfway between the paper and the part, and follows every
//                    boundary to a fraction of a pixel ("marching squares"). Outer edges and holes come out as
//                    separate closed loops; which way a loop runs tells an outline from a hole.
//   4. fitLoop       turns each loop into a few straight lines and true arcs, or one circle, within a tolerance.
//   5. snapDrill     rounds a round hole to the nearest standard drill size when it is close enough.
//   6. toDXF         writes LINE, ARC and CIRCLE entities (AutoCAD R12 text format, which SolidWorks opens).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VERSION = "2.0";
  const PAPER = { name: "US Letter", w: 8.5, h: 11 };
  const PPI = 200; // dots per inch of the flattened sheet (0.005 in per dot; edges are found to a fraction of that)
  const DEG = 180 / Math.PI;

  // ---------- small helpers ----------
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const len = (a) => Math.hypot(a.x, a.y);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------- gray pictures: { w, h, d } with d a typed array, one value per pixel, 0 = black ----------
  function toGray(rgba, w, h) {
    const d = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < d.length; i++, j += 4) d[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
    return { w, h, d };
  }

  // Average k x k blocks so the paper search runs on a small copy.
  function shrink(img, maxSide) {
    const k = Math.max(1, Math.ceil(Math.max(img.w, img.h) / maxSide));
    const w = Math.floor(img.w / k), h = Math.floor(img.h / k), d = new Float32Array(w * h), n = k * k;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let yy = 0; yy < k; yy++) { const row = (y * k + yy) * img.w + x * k; for (let xx = 0; xx < k; xx++) s += img.d[row + xx]; }
      d[y * w + x] = s / n;
    }
    return { w, h, d, k };
  }

  // 3 x 3 average (edges kept): takes the grain out of the paper without moving any edge.
  function blur(img) {
    const { w, h } = img, s = img.d, d = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = y > 0 ? y - 1 : y, y1 = y < h - 1 ? y + 1 : y;
      for (let x = 0; x < w; x++) {
        const x0 = x > 0 ? x - 1 : x, x1 = x < w - 1 ? x + 1 : x;
        d[y * w + x] = (s[y0 * w + x0] + s[y0 * w + x] + s[y0 * w + x1] + s[y * w + x0] + s[y * w + x] + s[y * w + x1] +
          s[y1 * w + x0] + s[y1 * w + x] + s[y1 * w + x1]) / 9;
      }
    }
    return { w, h, d };
  }

  // Value at a point between pixels. Pixel (i, j) covers [i, i+1) x [j, j+1), so its center is (i+0.5, j+0.5).
  function sample(img, x, y) {
    x -= 0.5; y -= 0.5;
    const w = img.w, h = img.h;
    if (x < 0) x = 0; if (y < 0) y = 0; if (x > w - 1) x = w - 1; if (y > h - 1) y = h - 1;
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1);
    const fx = x - x0, fy = y - y0, d = img.d;
    const a = d[y0 * w + x0], b = d[y0 * w + x1], c = d[y1 * w + x0], e = d[y1 * w + x1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
  }

  // Otsu's method: the level that best splits a histogram into a dark group and a light group.
  // Also returns the average of each group.
  function otsu(hist) {
    let total = 0, sum = 0;
    for (let i = 0; i < 256; i++) { total += hist[i]; sum += i * hist[i]; }
    let wB = 0, sB = 0, best = -1, t = 128;
    for (let i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue;
      const wF = total - wB; if (!wF) break;
      sB += i * hist[i];
      const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; t = i; }
    }
    let n0 = 0, s0 = 0, n1 = 0, s1 = 0;
    for (let i = 0; i < 256; i++) if (i <= t) { n0 += hist[i]; s0 += i * hist[i]; } else { n1 += hist[i]; s1 += i * hist[i]; }
    return { t: t + 0.5, dark: n0 ? s0 / n0 : 0, light: n1 ? s1 / n1 : 255, darkCount: n0, lightCount: n1 };
  }

  // ---------- homography (maps one four-sided shape onto another) ----------
  function solve(A, b) { // Gaussian elimination with partial pivoting
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  // H such that H(src[i]) = dst[i] for four point pairs.
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const { x, y } = src[i], u = dst[i].x, v = dst[i].y;
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solve(A, b);
    return h ? h.concat([1]) : null;
  }
  function applyH(H, p) {
    const z = H[6] * p.x + H[7] * p.y + H[8];
    return { x: (H[0] * p.x + H[1] * p.y + H[2]) / z, y: (H[3] * p.x + H[4] * p.y + H[5]) / z };
  }

  // ---------- finding the sheet ----------
  function convexHull(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    lo.pop(); up.pop();
    return lo.concat(up);
  }
  const polyArea = (q) => { let s = 0; for (let i = 0; i < q.length; i++) s += cross(q[i], q[(i + 1) % q.length]); return s / 2; };

  // The four hull points that enclose the most area: the sheet's corners, even if a corner is clipped.
  function bestQuad(hull) {
    let h = hull;
    while (h.length > 48) h = h.filter((_, i) => i % 2 === 0);
    const n = h.length; let best = -1, q = null;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
      const ar = Math.abs(polyArea([h[a], h[b], h[c], h[d]]));
      if (ar > best) { best = ar; q = [h[a], h[b], h[c], h[d]]; }
    }
    return q;
  }

  // Corners in order top-left, top-right, bottom-right, bottom-left as seen in the photo.
  function orderCorners(q) {
    const c = { x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 };
    const o = q.slice().sort((a, b) => Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x));
    let k = 0; o.forEach((p, i) => { if (p.x + p.y < o[k].x + o[k].y) k = i; });
    return o.slice(k).concat(o.slice(0, k));
  }

  // Fit a straight line through points (total least squares): returns a point on it and its direction.
  function fitLine(pts) {
    const n = pts.length; let mx = 0, my = 0;
    for (const p of pts) { mx += p.x; my += p.y; }
    mx /= n; my /= n;
    let sxx = 0, sxy = 0, syy = 0;
    for (const p of pts) { const dx = p.x - mx, dy = p.y - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    return { p: { x: mx, y: my }, d: { x: Math.cos(th), y: Math.sin(th) } };
  }
  const lineDist = (L, q) => Math.abs(cross(L.d, sub(q, L.p)));
  function meet(L1, L2) {
    const den = cross(L1.d, L2.d);
    if (Math.abs(den) < 1e-9) return null;
    const t = cross(sub(L2.p, L1.p), L2.d) / den;
    return add(L1.p, mul(L1.d, t));
  }

  // Each edge of the sheet found to a fraction of a pixel on the full-size photo: many short cuts across the edge,
  // each finding where the brightness passes halfway from paper to background, then a straight line through them.
  // opt.reach: how far either side of the guessed edge to look, as a share of the edge's length.
  // opt.passes: repeat, starting each time from the last answer (a corner dragged by hand may start far off).
  function refineQuad(img, q, opt) {
    opt = opt || {};
    const passes = opt.passes || 2;
    for (let k = 0; k < passes; k++) {
      const r = refineOnce(img, q, opt.reach || 0.02);
      const moved = Math.max(...r.map((p, i) => dist(p, q[i])));
      q = r;
      if (moved < 0.02) break;
    }
    // after a wide search, one close look to finish
    if ((opt.reach || 0.02) > 0.02) q = refineOnce(img, q, 0.02);
    return q;
  }
  function refineOnce(img, q, reach) {
    const c = { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
    const lines = [];
    for (let s = 0; s < 4; s++) {
      const a = q[s], b = q[(s + 1) % 4], L = dist(a, b), t = mul(sub(b, a), 1 / L);
      let n = { x: t.y, y: -t.x };
      if (dot(n, sub(mul(add(a, b), 0.5), c)) < 0) n = mul(n, -1); // point outward
      const R = Math.max(6, reach * L), step = reach > 0.03 ? 1 : 0.5, found = [];
      for (let k = 0; k <= 48; k++) {
        const base = add(a, mul(t, L * (0.1 + 0.8 * k / 48)));
        const prof = [];
        for (let o = -R; o <= R + 1e-9; o += step) prof.push(sample(img, base.x + n.x * o, base.y + n.y * o));
        const m = prof.length, qn = Math.floor(m / 4);
        let inside = 0, outside = 0;
        for (let i = 0; i < qn; i++) { inside += prof[i]; outside += prof[m - 1 - i]; }
        inside /= qn; outside /= qn;
        if (inside - outside < 15) continue; // no clear edge here (the part, a shadow or a finger is in the way)
        const lev = (inside + outside) / 2;
        let bestO = null;
        for (let i = 0; i < m - 1; i++) {
          if (prof[i] >= lev && prof[i + 1] < lev) {
            const o = -R + step * (i + (prof[i] - lev) / (prof[i] - prof[i + 1]));
            if (bestO === null || Math.abs(o) < Math.abs(bestO)) bestO = o;
          }
        }
        if (bestO !== null) found.push(add(base, mul(n, bestO)));
      }
      let line = null;
      if (found.length >= 8) {
        line = fitLine(found);
        const keep = found.filter((p) => lineDist(line, p) < 1.5);
        if (keep.length >= 8) line = fitLine(keep);
      }
      lines.push(line || { p: a, d: t });
    }
    const out = [];
    for (let s = 0; s < 4; s++) {
      const p = meet(lines[(s + 3) % 4], lines[s]);
      out.push(p && dist(p, q[s]) < 2.5 * reach * dist(q[s], q[(s + 1) % 4]) ? p : q[s]);
    }
    return out;
  }

  // Finds the sheet in a gray photo. Returns { corners } (photo pixels, TL, TR, BR, BL) or null.
  function findPaper(img) {
    const s = blur(shrink(img, 700)), k = shrink(img, 700).k, { w, h } = s;
    const hist = new Uint32Array(256);
    for (let i = 0; i < s.d.length; i++) hist[Math.max(0, Math.min(255, Math.round(s.d[i])))]++;
    const { t } = otsu(hist);
    // largest connected patch of bright pixels
    const lab = new Int32Array(w * h), stack = new Int32Array(w * h);
    let bestId = 0, bestN = 0, id = 0;
    for (let i = 0; i < w * h; i++) {
      if (lab[i] || s.d[i] < t) continue;
      id++; let sp = 0, n = 0; stack[sp++] = i; lab[i] = id;
      while (sp) {
        const p = stack[--sp]; n++;
        const x = p % w, y = (p - x) / w;
        if (x > 0 && !lab[p - 1] && s.d[p - 1] >= t) { lab[p - 1] = id; stack[sp++] = p - 1; }
        if (x < w - 1 && !lab[p + 1] && s.d[p + 1] >= t) { lab[p + 1] = id; stack[sp++] = p + 1; }
        if (y > 0 && !lab[p - w] && s.d[p - w] >= t) { lab[p - w] = id; stack[sp++] = p - w; }
        if (y < h - 1 && !lab[p + w] && s.d[p + w] >= t) { lab[p + w] = id; stack[sp++] = p + w; }
      }
      if (n > bestN) { bestN = n; bestId = id; }
    }
    if (bestN < 0.08 * w * h) return null;
    const edge = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x; if (lab[p] !== bestId) continue;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || lab[p - 1] !== bestId || lab[p + 1] !== bestId || lab[p - w] !== bestId || lab[p + w] !== bestId)
        edge.push({ x: (x + 0.5) * k, y: (y + 0.5) * k });
    }
    const quad = bestQuad(convexHull(edge));
    if (!quad || Math.abs(polyArea(quad)) < 0.06 * img.w * img.h) return null;
    const coarse = orderCorners(quad);
    return { corners: refineQuad(img, coarse), coarse };
  }

  // Which way round the sheet is: the longer pair of sides is the 11 in pair. swap flips the guess.
  function paperSize(corners, swap) {
    const top = dist(corners[0], corners[1]) + dist(corners[3], corners[2]);
    const side = dist(corners[1], corners[2]) + dist(corners[0], corners[3]);
    let portrait = side >= top; if (swap) portrait = !portrait;
    return portrait ? { w: PAPER.w, h: PAPER.h } : { w: PAPER.h, h: PAPER.w };
  }

  // The sheet as seen straight down: a true W x H in picture at ppi dots per inch.
  function flatten(img, corners, size, ppi) {
    ppi = ppi || PPI;
    const W = Math.round(size.w * ppi), Hh = Math.round(size.h * ppi);
    const H = homography([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: Hh }, { x: 0, y: Hh }], corners);
    const d = new Float32Array(W * Hh);
    for (let v = 0; v < Hh; v++) for (let u = 0; u < W; u++) {
      const X = u + 0.5, Y = v + 0.5, z = H[6] * X + H[7] * Y + H[8];
      d[v * W + u] = sample(img, (H[0] * X + H[1] * Y + H[2]) / z, (H[3] * X + H[4] * Y + H[5]) / z);
    }
    return { w: W, h: Hh, d, ppi, size };
  }

  // ---------- tracing the part ----------
  // Marching squares on the grid of pixel centers. Each boundary is a closed loop of points, ordered so the part
  // is always on the same side: outlines then run one way round and holes the other.
  function trace(flat, opt) {
    opt = opt || {};
    const ppi = flat.ppi, W = flat.w, H = flat.h;
    const m = Math.round((opt.margin == null ? 0.15 : opt.margin) * ppi);
    const f = blur(flat);
    const dark = opt.light ? false : true;
    const histOf = () => {
      const hist = new Uint32Array(256);
      for (let y = m; y < H - m; y++) for (let x = m; x < W - m; x++) hist[Math.max(0, Math.min(255, Math.round(f.d[y * W + x])))]++;
      return hist;
    };
    let o = otsu(histOf());
    if (opt.evenLight !== false) { evenOut(f, m, o.t, dark); o = otsu(histOf()); }
    const paperLevel = dark ? o.light : o.dark, partLevel = dark ? o.dark : o.light;
    const level = (o.dark + o.light) / 2 + (opt.offset || 0);
    const contrast = Math.abs(o.light - o.dark);
    // value > 0 inside the part
    const V = new Float32Array(W * H).fill(-1);
    for (let y = m; y < H - m; y++) for (let x = m; x < W - m; x++) { const v = f.d[y * W + x]; V[y * W + x] = dark ? level - v : v - level; }
    const P = (i, j) => ({ x: i + 0.5, y: j + 0.5 });
    // crossing point on an edge; edge key: 2*(j*W+i) horizontal (i,j)-(i+1,j), +1 vertical (i,j)-(i,j+1)
    const cut = (key) => {
      const g = key >> 1, i = g % W, j = (g - i) / W;
      const i2 = key & 1 ? i : i + 1, j2 = key & 1 ? j + 1 : j;
      const va = V[j * W + i], vb = V[j2 * W + i2], tt = va / (va - vb);
      const a = P(i, j), b = P(i2, j2);
      return { x: a.x + (b.x - a.x) * tt, y: a.y + (b.y - a.y) * tt };
    };
    const next = new Map();
    const loc = { T: [0.5, 0], R: [1, 0.5], B: [0.5, 1], L: [0, 0.5] };
    const cornerPos = { a: [0, 0], b: [1, 0], c: [1, 1], d: [0, 1] };
    for (let j = Math.max(0, m - 2); j < Math.min(H - 1, H - m + 1); j++) for (let i = Math.max(0, m - 2); i < Math.min(W - 1, W - m + 1); i++) {
      const va = V[j * W + i], vb = V[j * W + i + 1], vc = V[(j + 1) * W + i + 1], vd = V[(j + 1) * W + i];
      const idx = (va > 0 ? 8 : 0) | (vb > 0 ? 4 : 0) | (vc > 0 ? 2 : 0) | (vd > 0 ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const key = { T: 2 * (j * W + i), B: 2 * ((j + 1) * W + i), L: 2 * (j * W + i) + 1, R: 2 * (j * W + i + 1) + 1 };
      const inside = { a: va > 0, b: vb > 0, c: vc > 0, d: vd > 0 };
      const centerIn = (va + vb + vc + vd) / 4 > 0;
      let segs;
      switch (idx) {
        case 1: case 14: segs = [["B", "L", "d"]]; break;
        case 2: case 13: segs = [["R", "B", "c"]]; break;
        case 3: case 12: segs = [["L", "R", "a"]]; break;
        case 4: case 11: segs = [["T", "R", "b"]]; break;
        case 6: case 9: segs = [["T", "B", "a"]]; break;
        case 7: case 8: segs = [["T", "L", "a"]]; break;
        case 5: segs = centerIn ? [["T", "L", "a"], ["R", "B", "c"]] : [["T", "R", "b"], ["B", "L", "d"]]; break;
        case 10: segs = centerIn ? [["T", "R", "b"], ["B", "L", "d"]] : [["T", "L", "a"], ["R", "B", "c"]]; break;
      }
      for (const [e1, e2, cn] of segs) {
        const p1 = loc[e1], p2 = loc[e2], q = cornerPos[cn];
        const s = (p2[0] - p1[0]) * (q[1] - p1[1]) - (p2[1] - p1[1]) * (q[0] - p1[0]);
        // part on the positive side of travel
        if ((s > 0) === inside[cn]) next.set(key[e1], key[e2]); else next.set(key[e2], key[e1]);
      }
    }
    const loops = [], used = new Set();
    const lo = m - 0.5, hiX = W - m - 0.5, hiY = H - m - 0.5;
    for (const start of next.keys()) {
      if (used.has(start)) continue;
      const pts = []; let k = start, guard = 0, edgeHit = false;
      while (!used.has(k) && guard++ < 4e6) {
        used.add(k);
        const p = cut(k);
        if (p.x <= lo + 1 || p.y <= lo + 1 || p.x >= hiX - 1 || p.y >= hiY - 1) edgeHit = true;
        pts.push({ x: p.x / ppi, y: p.y / ppi });
        const nk = next.get(k); if (nk === undefined) break; k = nk;
      }
      if (k !== start || pts.length < 8) continue;
      const area = polyArea(pts);
      loops.push({ pts, area, edgeHit });
    }
    // the part side was set positive; an outline's area has one sign, a hole's the other. Find which from the
    // biggest loop, which is always an outline.
    let big = null; for (const L of loops) if (!big || Math.abs(L.area) > Math.abs(big.area)) big = L;
    const outSign = big ? Math.sign(big.area) : 1;
    const minArea = opt.minArea == null ? 0.002 : opt.minArea;
    const kept = loops.filter((L) => Math.abs(L.area) >= minArea).map((L) => ({ pts: L.pts, area: Math.abs(L.area), hole: Math.sign(L.area) !== outSign, edgeHit: L.edgeHit }));
    const dropped = loops.length - kept.length;
    kept.sort((a, b) => (a.hole - b.hole) || (b.area - a.area));
    return { loops: kept, dropped, level, contrast, paperLevel, partLevel, lowContrast: contrast < 25 };
  }

  // Even lighting: a sheet is seldom lit the same all over, and a brighter or darker patch would move the edge.
  // The paper's brightness is measured in half-inch blocks (blocks covered by the part borrow from their
  // neighbors), then every pixel is scaled so the paper reads the same everywhere.
  function evenOut(f, m, t, dark) {
    const { w, h, d } = f, B = 100, nx = Math.ceil(w / B), ny = Math.ceil(h / B);
    const lev = new Float64Array(nx * ny), have = new Uint8Array(nx * ny);
    for (let by = 0; by < ny; by++) for (let bx = 0; bx < nx; bx++) {
      let s = 0, n = 0, tot = 0;
      for (let y = Math.max(m, by * B); y < Math.min(h - m, (by + 1) * B); y++) for (let x = Math.max(m, bx * B); x < Math.min(w - m, (bx + 1) * B); x++) {
        tot++; const v = d[y * w + x];
        if (dark ? v > t : v < t) { s += v; n++; }
      }
      if (n > 0.25 * tot && n > 50) { lev[by * nx + bx] = s / n; have[by * nx + bx] = 1; }
    }
    let known = 0, sum = 0;
    for (let i = 0; i < lev.length; i++) if (have[i]) { known++; sum += lev[i]; }
    if (known < 4) return;
    const mean = sum / known;
    for (let pass = 0; pass < nx + ny; pass++) {
      let left = 0;
      for (let i = 0; i < lev.length; i++) {
        if (have[i]) continue;
        const bx = i % nx, by = (i - bx) / nx; let s = 0, n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = bx + dx, yy = by + dy;
          if (xx >= 0 && yy >= 0 && xx < nx && yy < ny && have[yy * nx + xx] === 1) { s += lev[yy * nx + xx]; n++; }
        }
        if (n) { lev[i] = s / n; have[i] = 2; } else left++;
      }
      for (let i = 0; i < have.length; i++) if (have[i] === 2) have[i] = 1;
      if (!left) break;
    }
    for (let i = 0; i < lev.length; i++) if (!have[i]) lev[i] = mean;
    for (let y = 0; y < h; y++) {
      const gy = Math.max(0, Math.min(ny - 1, (y + 0.5) / B - 0.5)), y0 = Math.floor(gy), y1 = Math.min(ny - 1, y0 + 1), fy = gy - y0;
      for (let x = 0; x < w; x++) {
        const gx = Math.max(0, Math.min(nx - 1, (x + 0.5) / B - 0.5)), x0 = Math.floor(gx), x1 = Math.min(nx - 1, x0 + 1), fx = gx - x0;
        const L = (lev[y0 * nx + x0] * (1 - fx) + lev[y0 * nx + x1] * fx) * (1 - fy) + (lev[y1 * nx + x0] * (1 - fx) + lev[y1 * nx + x1] * fx) * fy;
        d[y * w + x] = Math.min(255, d[y * w + x] * mean / L);
      }
    }
  }

  // ---------- fitting lines, arcs and circles ----------
  // Best-fit circle (algebraic start, then a few geometric steps so it is the true least-squares circle).
  function fitCircle(pts) {
    const n = pts.length; let mx = 0, my = 0;
    for (const p of pts) { mx += p.x; my += p.y; }
    mx /= n; my /= n;
    let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
    for (const p of pts) {
      const u = p.x - mx, v = p.y - my;
      suu += u * u; svv += v * v; suv += u * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u;
    }
    const det = suu * svv - suv * suv;
    if (Math.abs(det) < 1e-18) return null;
    const bu = 0.5 * (suuu + suvv), bv = 0.5 * (svvv + svuu);
    let cx = (bu * svv - bv * suv) / det + mx, cy = (bv * suu - bu * suv) / det + my;
    let r = 0;
    for (let it = 0; it < 8; it++) {
      let R = 0; const ds = [];
      for (const p of pts) { const d = Math.hypot(p.x - cx, p.y - cy) || 1e-12; ds.push(d); R += d; }
      R /= n;
      let gx = 0, gy = 0;
      for (let i = 0; i < n; i++) { gx += (pts[i].x - cx) / ds[i]; gy += (pts[i].y - cy) / ds[i]; }
      const ncx = mx - R * gx / n, ncy = my - R * gy / n;
      const moved = Math.hypot(ncx - cx, ncy - cy);
      cx = ncx; cy = ncy; r = R;
      if (moved < 1e-9) break;
    }
    let mx2 = 0, rms = 0;
    for (const p of pts) { const e = Math.abs(Math.hypot(p.x - cx, p.y - cy) - r); rms += e * e; if (e > mx2) mx2 = e; }
    return { c: { x: cx, y: cy }, r, max: mx2, rms: Math.sqrt(rms / n) };
  }
  function circle3(a, b, c) {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(d) < 1e-12) return null;
    const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y;
    const C = { x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d, y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d };
    return { c: C, r: dist(C, a) };
  }

  function smoothLoop(p) {
    const n = p.length, o = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
      o[i] = { x: (a.x + 2 * b.x + c.x) / 4, y: (a.y + 2 * b.y + c.y) / 4 };
    }
    return o;
  }

  // Turns one traced loop into a circle, or a closed chain of lines and arcs, each within tol inches of the trace.
  function fitLoop(loopPts, tol) {
    tol = tol || 0.004;
    // round holes are judged on the trace itself; splitting into lines and arcs uses a smoothed copy, so a
    // speck of grain along a straight edge isn't taken for a tiny arc
    const whole = fitCircle(loopPts);
    let p = smoothLoop(smoothLoop(loopPts));
    if (whole && whole.max <= 1.5 * tol && whole.rms <= 0.6 * tol) return [{ type: "circle", c: whole.c, r: whole.r }];
    const n = p.length;
    // start at the sharpest corner, so no line or arc is split by the place the loop happens to start
    const w = Math.max(2, Math.min(6, Math.round(0.02 / Math.max(1e-6, dist(p[0], p[1])))));
    let bestK = 0, bestTurn = -1;
    for (let k = 0; k < n; k++) {
      const a = sub(p[k], p[(k - w + n) % n]), b = sub(p[(k + w) % n], p[k]);
      const turn = Math.abs(Math.atan2(cross(a, b), dot(a, b)));
      if (turn > bestTurn) { bestTurn = turn; bestK = k; }
    }
    p = p.slice(bestK).concat(p.slice(0, bestK));
    p.push(p[0]);
    const end = p.length - 1;

    const lineFits = (q) => {
      const a = q[0], b = q[q.length - 1], L = dist(a, b); if (L < 1e-9) return false;
      const d = mul(sub(b, a), 1 / L);
      for (let k = 1; k < q.length - 1; k++) {
        const r = sub(q[k], a), along = dot(r, d);
        if (along < -tol || along > L + tol || Math.abs(cross(d, r)) > tol) return false;
      }
      return true;
    };
    const arcFits = (q) => {
      if (q.length < 5) return false;
      const C = circle3(q[0], q[(q.length - 1) >> 1], q[q.length - 1]);
      if (!C || C.r > 100 || C.r < 0.01) return false;
      let sweep = 0, prev = Math.atan2(q[0].y - C.c.y, q[0].x - C.c.x), sgn = 0;
      for (let k = 1; k < q.length; k++) {
        if (Math.abs(dist(q[k], C.c) - C.r) > tol) return false;
        const an = Math.atan2(q[k].y - C.c.y, q[k].x - C.c.x);
        let da = an - prev; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        if (Math.abs(da) > 1e-9) { if (!sgn) sgn = Math.sign(da); else if (Math.sign(da) !== sgn && Math.abs(da) > 0.05) return false; }
        sweep += da; prev = an;
      }
      return Math.abs(sweep) < 5.9;
    };
    const lineOK = (i, j) => lineFits(p.slice(i, j + 1));
    const arcOK = (i, j) => arcFits(p.slice(i, j + 1));
    const reach = (i, ok, first) => {
      let lo = Math.min(end, i + first);
      if (!ok(i, lo)) return i + 1;
      let step = 4;
      while (lo + step <= end && ok(i, lo + step)) { lo += step; step *= 2; }
      let hi = Math.min(end, lo + step);
      if (hi === end && ok(i, end)) return end;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ok(i, mid)) lo = mid; else hi = mid; }
      return lo;
    };
    const segment = () => {
      const segs = [];
      let i = 0;
      while (i < end) {
        const jL = reach(i, lineOK, 1);
        const jA = end - i >= 4 ? reach(i, arcOK, 4) : i;
        if (jA > jL + Math.max(3, 0.25 * (jL - i))) { segs.push({ type: "arc", i, j: jA }); i = jA; }
        else { segs.push({ type: "line", i, j: Math.max(jL, i + 1) }); i = Math.max(jL, i + 1); }
      }
      // merge neighbors that are really one line or one arc
      for (let k = 0; k < segs.length - 1;) {
        const a = segs[k], b = segs[k + 1];
        if (a.type === b.type && (a.type === "line" ? lineOK(a.i, b.j) : arcOK(a.i, b.j))) { a.j = b.j; segs.splice(k + 1, 1); }
        else k++;
      }
      return segs;
    };
    let segs = segment();
    // A rounded shape has no sharp corner to start from, so the first try may begin in the middle of an arc.
    // The end of the first piece is a true change from one piece to the next: start again from there.
    if (segs.length >= 2) {
      const k0 = segs[0].j;
      p.pop(); p = p.slice(k0).concat(p.slice(0, k0)); p.push(p[0]);
      segs = segment();
    }
    // the last piece and the first may still be one line or one arc running through the start: join them
    while (segs.length >= 2) {
      const f0 = segs[0], l0 = segs[segs.length - 1];
      if (f0.type !== l0.type) break;
      const joined = p.slice(l0.i, end + 1).concat(p.slice(1, f0.j + 1));
      if (!(f0.type === "line" ? lineFits(joined) : arcFits(joined))) break;
      const shift = end - l0.i;
      p.pop(); p = p.slice(l0.i).concat(p.slice(0, l0.i)); p.push(p[0]);
      segs.pop();
      for (const sg of segs) { sg.i += shift; sg.j += shift; }
      segs[0].i = 0;
    }
    // Last tidy-up, all the way round including across the start: neighbors of one kind that fit one best-fit line
    // or circle become one piece, and a scrap of a few points joins its neighbor.
    const ptsOf = (sg) => (sg.i <= sg.j ? p.slice(sg.i, sg.j + 1) : p.slice(sg.i, end + 1).concat(p.slice(1, sg.j + 1)));
    const looseFits = (type, q) => {
      if (type === "line") { const L = fitLine(q); return q.every((x) => lineDist(L, x) <= 2 * tol); }
      const C = fitCircle(q); return !!C && C.max <= 2 * tol && C.r < 100;
    };
    // an "arc" that hardly bows away from its chord is a straight edge with some grain on it
    for (const sg of segs) if (sg.type === "arc") {
      const q = ptsOf(sg), a = q[0], b = q[q.length - 1], L = dist(a, b);
      if (L > 1e-9) {
        const d = mul(sub(b, a), 1 / L); let bow = 0;
        for (const x of q) bow = Math.max(bow, Math.abs(cross(d, sub(x, a))));
        if (bow < 1.5 * tol) sg.type = "line";
      }
    }
    for (let changed = true; changed && segs.length > 2;) {
      changed = false;
      for (let k = 0; k < segs.length && segs.length > 2; k++) {
        const kb = (k + 1) % segs.length, a = segs[k], b = segs[kb];
        const na = ptsOf(a).length, nb = ptsOf(b).length;
        let keep = null;
        if (a.type === b.type && looseFits(a.type, ptsOf({ i: a.i, j: b.j }))) keep = a;
        else if (nb < 6 && nb <= na) keep = a;
        else if (na < 6) keep = b;
        if (!keep) continue;
        if (keep === a) { a.j = b.j; segs.splice(kb, 1); } else { b.i = a.i; segs.splice(k, 1); }
        changed = true;
      }
    }
    // shapes from the points they cover
    const fitted = segs.map((s) => {
      const pts = ptsOf(s);
      if (s.type === "line") return { type: "line", L: pts.length >= 3 ? fitLine(pts) : { p: pts[0], d: mul(sub(pts[pts.length - 1], pts[0]), 1 / Math.max(1e-9, dist(pts[0], pts[pts.length - 1]))) }, s };
      return { type: "arc", C: fitCircle(pts) || circle3(pts[0], pts[pts.length >> 1], pts[pts.length - 1]), s };
    });
    // The joints. Two straight edges: their true sharp corner. A straight edge running into an arc it is tangent
    // to (a fillet or a rounded end): the tangent point. Otherwise where the two cross, near the traced point.
    const m = fitted.length, joint = new Array(m);
    for (let k = 0; k < m; k++) {
      const prev = fitted[(k - 1 + m) % m], cur = fitted[k], tp = p[cur.s.i];
      let q = tp;
      if (m > 1) {
        if (prev.type === "line" && cur.type === "line") {
          const ang = Math.abs(Math.asin(Math.max(-1, Math.min(1, cross(prev.L.d, cur.L.d)))));
          const x = ang > 0.1 ? meet(prev.L, cur.L) : null;
          if (x && dist(x, tp) < 3 * tol + 0.03) q = x;
        } else if (prev.type !== cur.type) {
          const L = prev.type === "line" ? prev.L : cur.L, C = prev.type === "arc" ? prev.C : cur.C;
          if (C) {
            const foot = projLine(L, C.c), off = dist(foot, C.c);
            if (Math.abs(off - C.r) < 0.25 * C.r + tol) q = foot;
            else { const x = lineCircle(L, C, tp); q = x && dist(x, tp) < 3 * tol + 0.03 ? x : projLine(L, tp); }
          } else q = projLine(L, tp);
        } else if (prev.C && cur.C) {
          const x = circleCircle(prev.C, cur.C, tp);
          if (x && dist(x, tp) < 3 * tol + 0.03) q = x;
        }
      }
      joint[k] = q;
    }
    return fitted.map((f, k) => {
      const a = joint[k], b = joint[(k + 1) % m];
      if (f.type === "line") return { type: "line", a, b };
      const sp = ptsOf(f.s), mid = sp[sp.length >> 1], C = f.C;
      const M = C ? add(C.c, mul(sub(mid, C.c), C.r / Math.max(1e-9, dist(mid, C.c)))) : mid;
      const c3 = circle3(a, M, b);
      if (!c3) return { type: "line", a, b };
      return { type: "arc", a, m: M, b, c: c3.c, r: c3.r };
    });
  }
  const projLine = (L, q) => add(L.p, mul(L.d, dot(sub(q, L.p), L.d)));
  // where a line crosses a circle, the crossing nearest q
  function lineCircle(L, C, q) {
    const f = projLine(L, C.c), h2 = C.r * C.r - dist(f, C.c) ** 2;
    if (h2 < 0) return null;
    const h = Math.sqrt(h2), a = add(f, mul(L.d, h)), b = add(f, mul(L.d, -h));
    return dist(a, q) < dist(b, q) ? a : b;
  }
  function circleCircle(A, B, q) {
    const d = dist(A.c, B.c);
    if (d < 1e-9 || d > A.r + B.r || d < Math.abs(A.r - B.r)) return null;
    const a = (A.r * A.r - B.r * B.r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A.r * A.r - a * a));
    const u = mul(sub(B.c, A.c), 1 / d), mid = add(A.c, mul(u, a)), n = { x: -u.y, y: u.x };
    const p1 = add(mid, mul(n, h)), p2 = add(mid, mul(n, -h));
    return dist(p1, q) < dist(p2, q) ? p1 : p2;
  }

  // ---------- drill sizes ----------
  // Decimal equivalents from the Starrett decimal-equivalent and tap drill chart (number drills #1-#60,
  // letter drills A-Z), plus fractions in 64ths up to 1 inch.
  const NUMBER = [.2280, .2210, .2130, .2090, .2055, .2040, .2010, .1990, .1960, .1935, .1910, .1890, .1850, .1820, .1800, .1770, .1730,
    .1695, .1660, .1610, .1590, .1570, .1540, .1520, .1495, .1470, .1440, .1405, .1360, .1285, .1200, .1160, .1130, .1110, .1100, .1065,
    .1040, .1015, .0995, .0980, .0960, .0935, .0890, .0860, .0820, .0810, .0785, .0760, .0730, .0700, .0670, .0635, .0595, .0550, .0520,
    .0465, .0430, .0420, .0410, .0400];
  const LETTER = [.234, .238, .242, .246, .250, .257, .261, .266, .272, .277, .281, .290, .295, .302, .316, .323, .332, .339, .348, .358,
    .368, .377, .386, .397, .404, .413];
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  const DRILLS = (() => {
    const out = [];
    for (let k = 1; k <= 64; k++) { const g = gcd(k, 64); out.push({ name: k === 64 ? '1"' : `${k / g}/${64 / g}"`, d: k / 64, kind: "frac" }); }
    NUMBER.forEach((d, i) => out.push({ name: `#${i + 1}`, d, kind: "number" }));
    LETTER.forEach((d, i) => out.push({ name: String.fromCharCode(65 + i), d, kind: "letter" }));
    return out;
  })();
  // mode: "off", "frac" (fractions only) or "all" (fractions, number and letter drills). Nearest within tol.
  function snapDrill(dia, mode, tol) {
    if (!mode || mode === "off") return null;
    tol = tol == null ? 0.005 : tol;
    let best = null;
    for (const s of DRILLS) {
      if (mode === "frac" && s.kind !== "frac") continue;
      const e = Math.abs(s.d - dia);
      if (e <= tol && (!best || e < best.e - 1e-9 || (Math.abs(e - best.e) < 1e-9 && s.kind === "frac"))) best = { ...s, e };
    }
    return best ? { name: best.name, d: best.d, off: dia - best.d } : null;
  }

  // ---------- the whole job after the corners are known ----------
  // opt: { light, offset, tol, snap, snapTol, scale, minArea }
  function buildShapes(traced, opt) {
    opt = opt || {};
    const sc = opt.scale || 1;
    const shapes = traced.loops.map((L, n) => {
      const pts = sc === 1 ? L.pts : L.pts.map((q) => ({ x: q.x * sc, y: q.y * sc }));
      const parts = fitLoop(pts, opt.tol || 0.004);
      const sh = { n, hole: L.hole, edgeHit: L.edgeHit, area: L.area * sc * sc, parts };
      if (parts.length === 1 && parts[0].type === "circle") {
        sh.dia = 2 * parts[0].r;
        sh.snap = L.hole ? snapDrill(sh.dia, opt.snap, opt.snapTol) : null;
      }
      return sh;
    });
    return shapes;
  }

  function bounds(shapes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const take = (q) => { if (q.x < x0) x0 = q.x; if (q.y < y0) y0 = q.y; if (q.x > x1) x1 = q.x; if (q.y > y1) y1 = q.y; };
    for (const s of shapes) for (const g of s.parts) {
      if (g.type === "circle") { take({ x: g.c.x - g.r, y: g.c.y - g.r }); take({ x: g.c.x + g.r, y: g.c.y + g.r }); continue; }
      take(g.a); take(g.b);
      if (g.type === "arc") for (const q of arcPoints(g, 24)) take(q);
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  }

  // points along an arc from a through m to b
  function arcPoints(g, n) {
    const A = Math.atan2(g.a.y - g.c.y, g.a.x - g.c.x), M = Math.atan2(g.m.y - g.c.y, g.m.x - g.c.x), B = Math.atan2(g.b.y - g.c.y, g.b.x - g.c.x);
    const norm = (t) => { while (t < 0) t += 2 * Math.PI; while (t >= 2 * Math.PI) t -= 2 * Math.PI; return t; };
    let sweep = norm(B - A); const toM = norm(M - A);
    if (toM > sweep) sweep = sweep - 2 * Math.PI; // goes the other way round
    const out = [];
    for (let k = 0; k <= n; k++) { const t = A + sweep * k / n; out.push({ x: g.c.x + g.r * Math.cos(t), y: g.c.y + g.r * Math.sin(t) }); }
    return out;
  }

  // DXF (AutoCAD R12 text, inches). The photo's y runs down the page; the drawing's y runs up. The origin is
  // the lower-left corner of everything traced. Snapped holes are written at their snapped size.
  function toDXF(shapes, opt) {
    opt = opt || {};
    const b = bounds(shapes);
    const X = (q) => q.x - b.x0, Y = (q) => b.y1 - q.y;
    const f = (v) => (Math.round(v * 1e6) / 1e6).toFixed(6);
    const out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "1", "9", "$MEASUREMENT", "70", "0",
      "9", "$EXTMIN", "10", f(0), "20", f(0), "30", f(0), "9", "$EXTMAX", "10", f(b.w), "20", f(b.h), "30", f(0), "0", "ENDSEC",
      "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "2",
      "0", "LAYER", "2", "OUTLINE", "70", "0", "62", "7", "6", "CONTINUOUS",
      "0", "LAYER", "2", "HOLES", "70", "0", "62", "1", "6", "CONTINUOUS", "0", "ENDTAB", "0", "ENDSEC",
      "0", "SECTION", "2", "ENTITIES"];
    let count = 0;
    for (const s of shapes) {
      const layer = s.hole ? "HOLES" : "OUTLINE";
      for (const g of s.parts) {
        count++;
        if (g.type === "circle") {
          const r = s.snap ? s.snap.d / 2 : g.r;
          out.push("0", "CIRCLE", "8", layer, "10", f(X(g.c)), "20", f(Y(g.c)), "30", f(0), "40", f(r));
        } else if (g.type === "line") {
          out.push("0", "LINE", "8", layer, "10", f(X(g.a)), "20", f(Y(g.a)), "30", f(0), "11", f(X(g.b)), "21", f(Y(g.b)), "31", f(0));
        } else {
          // In the drawing (y up) the arc runs a -> m -> b; DXF arcs always run counterclockwise from start to end.
          const A = { x: X(g.a), y: Y(g.a) }, M = { x: X(g.m), y: Y(g.m) }, B = { x: X(g.b), y: Y(g.b) };
          const ccw = cross(sub(M, A), sub(B, M)) > 0;
          const C = { x: X(g.c), y: Y(g.c) };
          const a1 = Math.atan2(A.y - C.y, A.x - C.x) * DEG, a2 = Math.atan2(B.y - C.y, B.x - C.x) * DEG;
          const n360 = (a) => (a < 0 ? a + 360 : a);
          out.push("0", "ARC", "8", layer, "10", f(C.x), "20", f(C.y), "30", f(0), "40", f(g.r),
            "50", f(n360(ccw ? a1 : a2)), "51", f(n360(ccw ? a2 : a1)));
        }
      }
    }
    out.push("0", "ENDSEC", "0", "EOF");
    return { text: out.join("\r\n") + "\r\n", count, size: b };
  }

  // ---------- measuring ----------
  // Points a tap can snap to: ends of lines and arcs, middles of arcs, centers of circles and arcs.
  function snapPoints(shapes) {
    const out = [];
    for (const s of shapes) for (const g of s.parts) {
      if (g.type === "circle") { out.push({ p: g.c, what: "center" }); continue; }
      out.push({ p: g.a, what: "corner" });
      if (g.type === "arc") { out.push({ p: g.m, what: "arc middle" }); out.push({ p: g.c, what: "arc center" }); }
    }
    return out;
  }
  function measure(a, b) { return { d: dist(a, b), dx: Math.abs(b.x - a.x), dy: Math.abs(b.y - a.y) }; }
  // New scale after a known length was measured as `measured` with the current scale.
  function rescale(current, measured, actual) {
    if (!(measured > 0) || !(actual > 0)) return current;
    return current * actual / measured;
  }

  // ---------- a made-up photo for trying the app and for the tests ----------
  // A 4.000 x 2.500 in plate with 0.375 in corner radii, two #30 holes, a 1/2 in hole and a 1/4 in hole, on a
  // sheet seen at an angle on a dark table.
  const SAMPLE_PART = {
    x0: 2.25, y0: 3.0, w: 4.0, h: 2.5, r: 0.375,
    holes: [{ x: 2.75, y: 3.5, d: 0.1285 }, { x: 5.75, y: 3.5, d: 0.1285 }, { x: 4.25, y: 4.25, d: 0.5 }, { x: 5.25, y: 5.0, d: 0.25 }],
  };
  function insideSample(x, y, part) {
    const P = part || SAMPLE_PART;
    if (x < P.x0 || y < P.y0 || x > P.x0 + P.w || y > P.y0 + P.h) return false;
    const cx = Math.min(Math.max(x, P.x0 + P.r), P.x0 + P.w - P.r), cy = Math.min(Math.max(y, P.y0 + P.r), P.y0 + P.h - P.r);
    if ((x - cx) ** 2 + (y - cy) ** 2 > P.r * P.r) return false;
    for (const h of P.holes) if ((x - h.x) ** 2 + (y - h.y) ** 2 < (h.d / 2) ** 2) return false;
    return true;
  }
  function makeSample(o) {
    o = o || {};
    const W = o.w || 1500, H = o.h || 2000;
    const corners = o.corners || [{ x: 230, y: 190 }, { x: 1270, y: 260 }, { x: 1330, y: 1800 }, { x: 150, y: 1850 }];
    const Hm = homography(corners, [{ x: 0, y: 0 }, { x: 8.5, y: 0 }, { x: 8.5, y: 11 }, { x: 0, y: 11 }]);
    const d = new Uint8Array(W * H);
    let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const S = [0.25, 0.75];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = 0;
      for (const sy of S) for (const sx of S) {
        const q = applyH(Hm, { x: x + sx, y: y + sy });
        if (q.x < 0 || q.y < 0 || q.x > 8.5 || q.y > 11) v += 55 + 15 * (y / H);
        else if (insideSample(q.x, q.y, o.part)) v += o.light ? 248 : 85;
        else v += 222 - 10 * Math.hypot(q.x - 4.25, q.y - 5.5) / 7;
      }
      d[y * W + x] = Math.max(0, Math.min(255, Math.round(v / 4 + (rnd() - 0.5) * (o.noise == null ? 6 : o.noise))));
    }
    return { w: W, h: H, d, corners, part: o.part || SAMPLE_PART };
  }

  return {
    VERSION, PAPER, PPI, DRILLS, SAMPLE_PART,
    toGray, shrink, blur, sample, otsu, homography, applyH, convexHull, bestQuad, orderCorners, refineQuad, findPaper,
    paperSize, flatten, trace, fitCircle, circle3, fitLoop, snapDrill, buildShapes, bounds, arcPoints, toDXF,
    snapPoints, measure, rescale, makeSample, insideSample, dist,
  };
});
