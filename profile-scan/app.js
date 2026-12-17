// Profile Scan screens. The rules are in core.js (window.PS). Inside the iPhone app the same page runs in a web
// view, and saving goes through the app's Share sheet (message handler "profilescan").
(function () {
  "use strict";
  const PS = window.PS;
  const $ = (id) => document.getElementById(id);
  const dpr = () => window.devicePixelRatio || 1;
  const MAX_SIDE = 4096; // photos bigger than this are scaled down first (still far more detail than needed)

  // ---------- the iPhone app's bridge ----------
  const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.profilescan;
  let nextId = 1; const waiting = {};
  window.__psReply = (id, value) => { const f = waiting[id]; delete waiting[id]; if (f) f(value); };
  const ask = (msg) => new Promise((res) => { const id = nextId++; waiting[id] = res; bridge.postMessage(Object.assign({ id }, msg)); });

  // ---------- settings ----------
  const KEY = "profilescan.settings";
  const settings = Object.assign({ tol: "0.004", snap: "all", snapTol: "0.005" }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* private browsing */ } };

  // ---------- state ----------
  const S = {
    gray: null, photo: null, corners: null, swap: false, found: true,
    flat: null, flatCanvas: null, traced: null, shapes: [], scale: 1, edge: 0, light: false,
    view: { s: 1, ox: 0, oy: 0 }, ma: null, mb: null, // measure points, in inches on the sheet before any size correction
  };

  function show(id) {
    for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
    window.scrollTo(0, 0);
  }
  async function work(msg, fn) {
    $("busy-msg").textContent = msg; $("busy").hidden = false;
    await new Promise((r) => setTimeout(r, 40));
    try { return await fn(); }
    catch (e) { alert("Something went wrong: " + (e && e.message ? e.message : e)); }
    finally { $("busy").hidden = true; }
  }
  const in3 = (v) => v.toFixed(3);

  // ---------- 1. getting a photo ----------
  async function loadFile(file) {
    if (!file) return;
    await work("Reading the photo…", async () => {
      let src;
      try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
      catch (e) {
        src = await new Promise((res, rej) => {
          const im = new Image(), u = URL.createObjectURL(file);
          im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => rej(new Error("That file couldn't be read as a picture."));
          im.src = u;
        });
      }
      const w0 = src.width, h0 = src.height, k = Math.min(1, MAX_SIDE / Math.max(w0, h0));
      const c = document.createElement("canvas"); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
      if (src.close) src.close();
      const rgba = g.getImageData(0, 0, c.width, c.height).data;
      startWith(PS.toGray(rgba, c.width, c.height), c);
    });
  }
  function grayCanvas(img) {
    const c = document.createElement("canvas"); c.width = img.w; c.height = img.h;
    const g = c.getContext("2d"), id = g.createImageData(img.w, img.h), o = id.data;
    for (let i = 0, j = 0; i < img.d.length; i++, j += 4) { const v = img.d[i]; o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255; }
    g.putImageData(id, 0, 0); return c;
  }
  function startWith(gray, canvas) {
    S.gray = gray; S.photo = canvas; S.swap = false; S.scale = 1; S.ma = S.mb = null; S.edge = 0; S.light = false;
    $("edge").value = 0; $("edge-val").value = "0"; $("light").checked = false;
    const f = PS.findPaper(gray);
    S.found = !!f;
    if (f) S.corners = f.corners;
    else {
      const w = gray.w, h = gray.h;
      S.corners = [{ x: w * 0.2, y: h * 0.15 }, { x: w * 0.8, y: h * 0.15 }, { x: w * 0.8, y: h * 0.85 }, { x: w * 0.2, y: h * 0.85 }];
    }
    $("corner-msg").textContent = f
      ? "Each round handle should sit exactly on a corner of the paper. Drag any that don't; a magnifier shows while you drag."
      : "The sheet wasn't found on its own (is it on a darker surface, with all four corners in the picture?). Drag each handle onto a corner of the paper.";
    show("s-corners");
    requestAnimationFrame(drawCorners);
  }
  $("pick-camera").addEventListener("change", (e) => { loadFile(e.target.files[0]); e.target.value = ""; });
  $("pick-file").addEventListener("change", (e) => { loadFile(e.target.files[0]); e.target.value = ""; });
  $("btn-sample").addEventListener("click", () => work("Making a sample photo…", () => {
    const img = PS.makeSample({});
    startWith(img, grayCanvas(img));
  }));

  // ---------- 2. corners ----------
  const cc = $("c-corners");
  let cFit = { s: 1, ox: 0, oy: 0 }, dragK = -1;
  function sizeCanvas(c, cssW, cssH) {
    c.style.height = cssH + "px";
    c.width = Math.round(cssW * dpr()); c.height = Math.round(cssH * dpr());
  }
  function drawCorners() {
    if (!S.photo) return;
    const cssW = cc.parentElement.clientWidth, maxH = window.innerHeight * 0.68;
    const s = Math.min(cssW / S.photo.width, maxH / S.photo.height), cssH = Math.round(S.photo.height * s);
    if (cc.width !== Math.round(cssW * dpr()) || cc.style.height !== cssH + "px") sizeCanvas(cc, cssW, cssH);
    cFit = { s, ox: (cssW - S.photo.width * s) / 2, oy: 0 };
    const g = cc.getContext("2d"), r = dpr();
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#20242b"; g.fillRect(0, 0, cc.width, cc.height);
    g.setTransform(r * s, 0, 0, r * s, r * cFit.ox, r * cFit.oy);
    g.imageSmoothingQuality = "high"; g.drawImage(S.photo, 0, 0);
    g.setTransform(r, 0, 0, r, 0, 0);
    const P = S.corners.map((p) => ({ x: p.x * s + cFit.ox, y: p.y * s + cFit.oy }));
    g.lineWidth = 2; g.strokeStyle = "#20c4ff"; g.beginPath();
    P.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke();
    P.forEach((p, i) => {
      g.beginPath(); g.arc(p.x, p.y, 16, 0, 2 * Math.PI); g.fillStyle = i === dragK ? "rgba(240,138,36,.35)" : "rgba(32,196,255,.25)"; g.fill();
      g.lineWidth = 2; g.strokeStyle = i === dragK ? "#f08a24" : "#20c4ff"; g.stroke();
      g.beginPath(); g.moveTo(p.x - 5, p.y); g.lineTo(p.x + 5, p.y); g.moveTo(p.x, p.y - 5); g.lineTo(p.x, p.y + 5); g.stroke();
    });
    if (dragK >= 0) loupe(g, S.corners[dragK], P[dragK], cssW);
    const sz = PS.paperSize(S.corners, S.swap);
    $("btn-swap").textContent = sz.w < sz.h ? "Sheet is tall (8.5 wide): switch" : "Sheet is wide (11 wide): switch";
  }
  // magnified view around the corner being dragged, drawn on the side away from the finger
  function loupe(g, p, sp, cssW) {
    const R = 70, half = Math.max(20, R / (cFit.s * 6)); // shows the photo about six times larger than the view
    const cx = sp.x < cssW / 2 ? cssW - R - 12 : R + 12, cy = R + 12;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 2 * Math.PI); g.clip();
    g.fillStyle = "#000"; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    g.imageSmoothingEnabled = false;
    g.drawImage(S.photo, p.x - half, p.y - half, 2 * half, 2 * half, cx - R, cy - R, 2 * R, 2 * R);
    g.strokeStyle = "#f08a24"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
    g.restore();
    g.beginPath(); g.arc(cx, cy, R, 0, 2 * Math.PI); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke();
  }
  const evPos = (c, e) => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cc.addEventListener("pointerdown", (e) => {
    const q = evPos(cc, e); let best = -1, bd = 40;
    S.corners.forEach((p, i) => { const d = Math.hypot(p.x * cFit.s + cFit.ox - q.x, p.y * cFit.s + cFit.oy - q.y); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    dragK = best; cc.setPointerCapture(e.pointerId); e.preventDefault(); drawCorners();
  });
  cc.addEventListener("pointermove", (e) => {
    if (dragK < 0) return;
    const q = evPos(cc, e);
    S.corners[dragK] = { x: Math.max(0, Math.min(S.photo.width, (q.x - cFit.ox) / cFit.s)), y: Math.max(0, Math.min(S.photo.height, (q.y - cFit.oy) / cFit.s)) };
    drawCorners();
  });
  const endDrag = () => {
    if (dragK < 0) return;
    dragK = -1;
    // let each edge settle onto the paper's real edge near where the handles now are
    const ordered = PS.orderCorners(S.corners);
    S.corners = PS.refineQuad(S.gray, ordered, { reach: 0.06, passes: 5 });
    drawCorners();
  };
  cc.addEventListener("pointerup", endDrag); cc.addEventListener("pointercancel", endDrag);
  $("btn-swap").addEventListener("click", () => { S.swap = !S.swap; drawCorners(); });
  $("btn-back1").addEventListener("click", () => show("s-start"));
  $("btn-trace").addEventListener("click", () => work("Flattening the sheet and tracing the part…", () => {
    S.corners = PS.orderCorners(S.corners);
    const size = PS.paperSize(S.corners, S.swap);
    S.flat = PS.flatten(S.gray, S.corners, size);
    const fc = document.createElement("canvas"); fc.width = S.flat.w; fc.height = S.flat.h;
    const g = fc.getContext("2d"), id = g.createImageData(fc.width, fc.height), o = id.data, d = S.flat.d;
    for (let i = 0, j = 0; i < d.length; i++, j += 4) { const v = d[i]; o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255; }
    g.putImageData(id, 0, 0); S.flatCanvas = fc;
    S.ma = S.mb = null; S.scale = 1;
    retrace();
    show("s-result");
    requestAnimationFrame(() => { fitView(); drawResult(); });
  }));

  // ---------- 3. result ----------
  function retrace() {
    S.traced = PS.trace(S.flat, { offset: S.edge * (S.light ? -1 : 1), light: S.light }); // + grows the part
    refit();
  }
  function refit() {
    S.shapes = PS.buildShapes(S.traced, { tol: +settings.tol, snap: settings.snap, snapTol: +settings.snapTol, scale: S.scale });
    S.snaps = PS.snapPoints(S.shapes);
    report(); readout(); drawResult();
  }
  const rc = $("c-result");
  function fitView() {
    if (!S.flat) return;
    const cssW = rc.parentElement.clientWidth, cssH = Math.round(Math.min(window.innerHeight * 0.62, cssW * S.flat.h / S.flat.w));
    sizeCanvas(rc, cssW, cssH);
    // start zoomed on the part, with some room around it
    const b = S.shapes.length ? PS.bounds(S.shapes) : null;
    const ppi = S.flat.ppi / S.scale;
    let x0 = 0, y0 = 0, x1 = S.flat.w, y1 = S.flat.h;
    if (b && isFinite(b.x0)) { const pad = 0.4 * ppi; x0 = b.x0 * ppi - pad; y0 = b.y0 * ppi - pad; x1 = b.x1 * ppi + pad; y1 = b.y1 * ppi + pad; }
    const s = Math.min(cssW / (x1 - x0), cssH / (y1 - y0));
    S.view = { s, ox: (cssW - (x1 + x0) * s) / 2, oy: (cssH - (y1 + y0) * s) / 2 };
  }
  // inches on the sheet (after the size correction) -> flattened-picture pixels -> screen
  const toScreen = (q) => ({ x: (q.x / S.scale) * S.flat.ppi * S.view.s + S.view.ox, y: (q.y / S.scale) * S.flat.ppi * S.view.s + S.view.oy });
  const fromScreen = (q) => ({ x: (q.x - S.view.ox) / S.view.s / S.flat.ppi, y: (q.y - S.view.oy) / S.view.s / S.flat.ppi }); // inches, uncorrected
  function drawResult() {
    if (!S.flat || $("s-result").hidden) return;
    const g = rc.getContext("2d"), r = dpr(), v = S.view;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#20242b"; g.fillRect(0, 0, rc.width, rc.height);
    g.setTransform(r * v.s, 0, 0, r * v.s, r * v.ox, r * v.oy);
    g.imageSmoothingEnabled = v.s < 2; g.drawImage(S.flatCanvas, 0, 0);
    g.setTransform(r, 0, 0, r, 0, 0);
    for (const sh of S.shapes) {
      g.lineWidth = 2; g.strokeStyle = sh.edgeHit ? "#ff3b30" : sh.hole ? "#f08a24" : "#0a9fd8";
      for (const p of sh.parts) {
        g.beginPath();
        if (p.type === "circle") { const c = toScreen(p.c); g.arc(c.x, c.y, p.r / S.scale * S.flat.ppi * v.s, 0, 2 * Math.PI); }
        else if (p.type === "line") { const a = toScreen(p.a), b = toScreen(p.b); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
        else PS.arcPoints(p, 32).forEach((q, i) => { const s = toScreen(q); i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y); });
        g.stroke();
      }
    }
    // joints
    g.fillStyle = "#0a9fd8";
    for (const sp of S.snaps || []) if (sp.what === "corner") { const s = toScreen(sp.p); g.fillRect(s.x - 2.5, s.y - 2.5, 5, 5); }
    // hole labels
    g.font = "600 13px -apple-system, Segoe UI, sans-serif"; g.textBaseline = "middle";
    S.shapes.filter((s) => s.hole).forEach((sh, i) => {
      const c = sh.parts[0].type === "circle" ? sh.parts[0].c : centerOf(sh);
      const s = toScreen(c), rr = (sh.dia ? sh.dia / 2 / S.scale * S.flat.ppi * v.s : 10) + 6;
      const label = `H${i + 1}${sh.snap ? " " + sh.snap.name : sh.dia ? " Ø" + in3(sh.dia) : ""}`;
      const w = g.measureText(label).width + 8;
      g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(s.x + rr, s.y - 9, w, 18);
      g.fillStyle = "#7a3a00"; g.fillText(label, s.x + rr + 4, s.y);
    });
    // measurement
    const pts = [S.ma, S.mb].filter(Boolean).map((q) => toScreen({ x: q.x * S.scale, y: q.y * S.scale }));
    if (pts.length === 2) { g.strokeStyle = "#e0119d"; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(pts[0].x, pts[0].y); g.lineTo(pts[1].x, pts[1].y); g.stroke(); g.setLineDash([]); }
    pts.forEach((p, i) => {
      g.beginPath(); g.arc(p.x, p.y, 6, 0, 2 * Math.PI); g.fillStyle = "#e0119d"; g.fill();
      g.fillStyle = "#fff"; g.font = "700 11px -apple-system, sans-serif"; g.textAlign = "center"; g.fillText(i ? "B" : "A", p.x, p.y + 0.5); g.textAlign = "start";
    });
  }
  function centerOf(sh) {
    let x = 0, y = 0, n = 0;
    for (const p of sh.parts) if (p.a) { x += p.a.x; y += p.a.y; n++; }
    return { x: x / n, y: y / n };
  }

  // taps, drags and pinches on the result
  const ptrs = new Map(); let gesture = null;
  rc.addEventListener("pointerdown", (e) => {
    rc.setPointerCapture(e.pointerId); e.preventDefault();
    ptrs.set(e.pointerId, evPos(rc, e));
    if (ptrs.size === 1) gesture = { kind: "tap", start: evPos(rc, e), last: evPos(rc, e) };
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      gesture = { kind: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y), s0: S.view.s, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: { ...S.view } };
    }
  });
  rc.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId) || !gesture) return;
    const q = evPos(rc, e); ptrs.set(e.pointerId, q);
    if (gesture.kind === "pinch" && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      zoomAt(gesture.v0, gesture.mid, Math.max(0.02, Math.min(40, gesture.s0 * d / Math.max(1, gesture.d0))), mid);
    } else if (ptrs.size === 1) {
      if (gesture.kind === "tap" && Math.hypot(q.x - gesture.start.x, q.y - gesture.start.y) > 8) gesture.kind = "pan";
      if (gesture.kind === "pan") { S.view.ox += q.x - gesture.last.x; S.view.oy += q.y - gesture.last.y; drawResult(); }
      gesture.last = q;
    }
  });
  const ptrEnd = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (gesture && gesture.kind === "tap" && ptrs.size === 0) tap(gesture.start);
    if (ptrs.size === 0) gesture = null;
    else if (gesture && gesture.kind === "pinch") gesture = { kind: "pan", start: [...ptrs.values()][0], last: [...ptrs.values()][0] };
  };
  rc.addEventListener("pointerup", ptrEnd); rc.addEventListener("pointercancel", ptrEnd);
  rc.addEventListener("wheel", (e) => { e.preventDefault(); const q = evPos(rc, e); zoomAt({ ...S.view }, q, S.view.s * Math.exp(-e.deltaY * 0.0015), q); }, { passive: false });
  // keep the picture point that was under `from` (in view v0) under `to` at the new zoom
  function zoomAt(v0, from, s, to) {
    const fx = (from.x - v0.ox) / v0.s, fy = (from.y - v0.oy) / v0.s;
    S.view = { s, ox: to.x - fx * s, oy: to.y - fy * s }; drawResult();
  }
  const zoomCenter = (k) => { const c = { x: rc.clientWidth / 2, y: rc.clientHeight / 2 }; zoomAt({ ...S.view }, c, S.view.s * k, c); };
  $("z-in").addEventListener("click", () => zoomCenter(1.6));
  $("z-out").addEventListener("click", () => zoomCenter(1 / 1.6));
  $("z-fit").addEventListener("click", () => { fitView(); drawResult(); });

  function tap(q) {
    let p = fromScreen(q), what = null, bd = 18;
    for (const sp of S.snaps || []) {
      const s = toScreen(sp.p), d = Math.hypot(s.x - q.x, s.y - q.y);
      if (d < bd) { bd = d; p = { x: sp.p.x / S.scale, y: sp.p.y / S.scale }; what = sp.what; }
    }
    p.what = what;
    if (!S.ma || S.mb) { S.ma = p; S.mb = null; } else S.mb = p;
    readout(); drawResult();
  }
  function measured() {
    if (!S.ma || !S.mb) return null;
    return PS.measure({ x: S.ma.x * S.scale, y: S.ma.y * S.scale }, { x: S.mb.x * S.scale, y: S.mb.y * S.scale });
  }
  function readout() {
    const m = measured(), el = $("readout");
    if (!S.ma) el.textContent = "Tap a first point.";
    else if (!m) el.textContent = `Point A${S.ma.what ? " (on a " + S.ma.what + ")" : ""}. Tap a second point.`;
    else el.textContent = `A to B: ${in3(m.d)} in   (across ${in3(m.dx)}, up/down ${in3(m.dy)})`;
  }

  function report() {
    const outs = S.shapes.filter((s) => !s.hole), holes = S.shapes.filter((s) => s.hole), warn = [];
    let sum;
    if (!outs.length) sum = "No part found.";
    else {
      const b = PS.bounds(outs), nl = outs.reduce((n, s) => n + s.parts.filter((p) => p.type === "line").length, 0);
      const na = outs.reduce((n, s) => n + s.parts.filter((p) => p.type === "arc").length, 0);
      const nc = outs.reduce((n, s) => n + s.parts.filter((p) => p.type === "circle").length, 0);
      const bits = [nl && `${nl} line${nl > 1 ? "s" : ""}`, na && `${na} arc${na > 1 ? "s" : ""}`, nc && `${nc} circle${nc > 1 ? "s" : ""}`].filter(Boolean).join(", ");
      sum = `${outs.length > 1 ? outs.length + " separate pieces, together " : "Outline "}${in3(b.w)} × ${in3(b.h)} in (${bits}). ${holes.length ? holes.length + " hole" + (holes.length > 1 ? "s" : "") : "No holes"}.`;
    }
    $("summary").textContent = sum;
    if (!outs.length) warn.push("Nothing was traced. Try moving the Edge level, or tick \"The part is lighter than the paper\".");
    if (S.traced.lowContrast) warn.push("The part and the paper are close in brightness, so the edges may be off. Even, shadow-free light helps; so does a darker part.");
    if (S.shapes.some((s) => s.edgeHit)) warn.push("Something touches the edge of the sheet (shown in red). That part of the line follows the paper's edge, not the part. Keep the part ¼ in in from every edge.");
    if (S.traced.dropped) warn.push(`${S.traced.dropped} speck${S.traced.dropped > 1 ? "s" : ""} smaller than 0.002 sq in left out.`);
    if (S.shapes.length > 25) warn.push("A lot of shapes were found: marks, dirt or shadows on the paper may be traced too. Check the picture before using the DXF.");
    if (S.shapes.some((s) => s.parts.length > 60)) warn.push("Some edges are very wavy (many pieces). A sharper photo, or the Loose setting, gives a cleaner sketch.");
    $("warnings").innerHTML = ""; for (const w of warn) { const li = document.createElement("li"); li.textContent = w; $("warnings").appendChild(li); }
    // holes
    const tb = $("holes").querySelector("tbody"); tb.innerHTML = "";
    $("holes").hidden = !holes.length;
    const b = S.shapes.length ? PS.bounds(S.shapes) : null;
    holes.forEach((sh, i) => {
      const tr = document.createElement("tr");
      const c = sh.parts[0].type === "circle" ? sh.parts[0].c : centerOf(sh);
      const cells = ["H" + (i + 1), sh.dia ? "Ø " + in3(sh.dia) : "not round", sh.snap ? `${sh.snap.name} = ${sh.snap.d.toFixed(4)}` : sh.dia ? "as measured" : "lines and arcs",
        b ? `${in3(c.x - b.x0)}, ${in3(b.y1 - c.y)}` : ""];
      for (const t of cells) { const td = document.createElement("td"); td.textContent = t; tr.appendChild(td); }
      tb.appendChild(tr);
    });
    const pct = (S.scale - 1) * 100;
    $("scale-msg").textContent = Math.abs(pct) < 1e-9 ? "No size correction." : `Sizes are corrected by ${pct > 0 ? "+" : ""}${pct.toFixed(2)}%.` +
      (Math.abs(pct) > 3 ? " That's a big correction: check that the right two points were measured and that the corners of the sheet were right." : "");
  }

  $("btn-apply").addEventListener("click", () => {
    const m = measured(), actual = parseFloat(String($("actual").value).replace(/[^0-9.]/g, ""));
    if (!m) return alert("First measure the known length: tap its two ends on the picture.");
    if (!(actual > 0)) return alert("Type the true length in inches, for example 2.500.");
    S.scale = PS.rescale(S.scale, m.d, actual); refit();
  });
  $("btn-reset").addEventListener("click", () => { S.scale = 1; refit(); });
  let edgeTimer = 0;
  $("edge").addEventListener("input", (e) => {
    S.edge = +e.target.value; $("edge-val").value = String(S.edge);
    clearTimeout(edgeTimer); edgeTimer = setTimeout(() => work("Tracing again…", retrace), 250);
  });
  $("light").addEventListener("change", (e) => { S.light = e.target.checked; work("Tracing again…", retrace); });

  // ---------- saving ----------
  const pad = (n) => String(n).padStart(2, "0");
  function defaultName() {
    const d = new Date();
    return `Profile Scan ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}`;
  }
  function fileName() {
    let n = String($("fname").value || "").trim().replace(/\.dxf$/i, "").replace(/[^A-Za-z0-9 ._-]/g, "").trim() || defaultName();
    return n + ".dxf";
  }
  function dxf() {
    if (!S.shapes.length) { alert("There's nothing traced to save."); return null; }
    return PS.toDXF(S.shapes).text;
  }
  $("btn-save").addEventListener("click", async () => {
    const text = dxf(); if (!text) return;
    if (bridge) { const ok = await ask({ cmd: "share", name: fileName(), text }); if (!ok) alert("The file couldn't be made."); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/dxf" })); a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  const canShareFiles = !bridge && navigator.canShare && (() => { try { return navigator.canShare({ files: [new File(["x"], "t.dxf", { type: "application/dxf" })] }); } catch (e) { return false; } })();
  $("btn-share").hidden = !canShareFiles;
  $("btn-share").addEventListener("click", async () => {
    const text = dxf(); if (!text) return;
    try { await navigator.share({ files: [new File([text], fileName(), { type: "application/dxf" })], title: fileName() }); } catch (e) { /* cancelled */ }
  });
  $("btn-again").addEventListener("click", () => show("s-start"));

  // ---------- settings screen ----------
  const bind = (id, key) => {
    $(id).value = settings[key];
    $(id).addEventListener("change", (e) => { settings[key] = e.target.value; saveSettings(); if (S.traced) refit(); });
  };
  bind("set-tol", "tol"); bind("set-snap", "snap"); bind("set-snaptol", "snapTol");
  $("version").textContent = `Profile Scan ${(window.PS_APP && window.PS_APP.version) || PS.VERSION}${window.PS_APP && window.PS_APP.build ? " (build " + window.PS_APP.build + ")" : ""}. Sheet: ${PS.PAPER.name}, ${PS.PAPER.w} × ${PS.PAPER.h} in.`;
  $("fname").value = defaultName();

  // ---------- about ----------
  // Inside the iPhone app, the app tells the page its own version and build number (window.PS_APP).
  const appInfo = window.PS_APP || null;
  $("ab-version").textContent = appInfo && appInfo.version ? appInfo.version : PS.VERSION;
  $("ab-build").textContent = appInfo && appInfo.build ? appInfo.build : "None (web page; only the iPhone app has a build number)";
  $("ab-where").textContent = appInfo ? "iPhone app" : "Web page";
  $("ab-sheet").textContent = `${PS.PAPER.name}, ${PS.PAPER.w} × ${PS.PAPER.h} in`;
  let backTo = "s-start";
  $("btn-about").addEventListener("click", () => {
    const cur = document.querySelector(".screen:not([hidden])");
    if (cur && cur.id !== "s-about") backTo = cur.id;
    show("s-about");
  });
  $("btn-about-back").addEventListener("click", () => {
    show(backTo);
    if (backTo === "s-corners") requestAnimationFrame(drawCorners);
    if (backTo === "s-result") requestAnimationFrame(drawResult);
  });

  window.addEventListener("resize", () => {
    if (!$("s-corners").hidden) drawCorners();
    if (!$("s-result").hidden) { const old = rc.clientWidth; fitView(); if (old) drawResult(); }
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
