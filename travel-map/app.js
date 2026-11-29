// Travel Map: draws the LED map, the menu and the remote-control keys.
// On the Fire TV the app wrapper provides window.TravelMapTV (phone uploads over home Wi-Fi);
// in an ordinary browser, files are opened from the device instead.
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString("en-US");
  const TV = window.TravelMapTV || null;
  if (TV) document.body.classList.add("tv");

  function toast(msg, ms = 3500) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms);
  }
  function hint(msg, ms = 3500) {
    const h = $("#hint"); h.textContent = msg; h.hidden = false;
    clearTimeout(hint.t); hint.t = setTimeout(() => (h.hidden = true), ms);
  }

  // ---------- saved data ----------
  const DKEY = "tm-data", SKEY = "tm-settings";
  const DEFAULTS = { view: "mine", style: "map", cycle: 40, ticker: true, sampleShown: false, source: "" };
  let data = { layers: [] }, settings = { ...DEFAULTS };
  function load() {
    try { settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SKEY) || "{}") }; } catch { settings = { ...DEFAULTS }; }
    try { data = TM.cleanData(JSON.parse(localStorage.getItem(DKEY) || "{}")); } catch { data = { layers: [] }; }
    if (!data.layers.length && !settings.sampleShown) { data.layers.push(TM.sampleLayer()); settings.sampleShown = true; save(); }
  }
  function save() {
    try { localStorage.setItem(DKEY, JSON.stringify(data)); localStorage.setItem(SKEY, JSON.stringify(settings)); }
    catch { toast("Couldn't save. There may be too many tracks for this device."); }
    publish();
  }
  // Tell the TV wrapper what's on the map, so the phone page can list it.
  function publish() {
    if (!TV || !TV.publish) return;
    const t = TM.totals(data.layers);
    TV.publish(JSON.stringify({ totals: t, layers: data.layers.map((l) => ({ id: l.id, name: l.name, color: l.color, on: l.on, sample: l.sample, places: l.places.length, tracks: l.tracks.length })) }));
  }

  // ---------- drawing ----------
  // An ordinary map (map pictures from CARTO or Esri, which needs the internet), with the tracks drawn on top.
  const STYLES = {
    map:       { label: "Map", url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", sub: "abcd",
                 attrib: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>' },
    satellite: { label: "Satellite", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", sub: "",
                 attrib: "Imagery © Esri, Maxar, Earthstar Geographics" },
    dark:      { label: "Dark", url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", sub: "abcd",
                 attrib: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>' },
  };
  const map = L.map("map", { zoomControl: false, keyboard: false, zoomSnap: 0.1, zoomDelta: 0.5, boxZoom: false, worldCopyJump: false,
    dragging: !TV, touchZoom: !TV, scrollWheelZoom: !TV, doubleClickZoom: !TV, fadeAnimation: true });
  let tiles = null, drawn = null, view = null, anim = 0;

  function setStyle() {
    const st = STYLES[settings.style] || STYLES.map;
    if (tiles) tiles.remove();
    tiles = L.tileLayer(st.url, { maxZoom: 18, subdomains: st.sub || "abc", attribution: st.attrib, detectRetina: false }).addTo(map);
    document.body.dataset.style = settings.style;
  }

  // The views ◀ ▶ step through: the fixed ones, then one for each trip that has a track.
  function viewList() {
    const out = TM.VIEWS.map((v) => ({ id: v.id, label: v.label }));
    for (const L of data.layers) if (L.on !== false && L.tracks.length) out.push({ id: "layer:" + L.id, label: L.name });
    return out;
  }
  function viewFor(id) {
    if (id && id.startsWith("layer:")) {
      const L = data.layers.find((l) => "layer:" + l.id === id && l.on !== false);
      if (L) return { ...TM.fitView([L]), id, label: L.name };
      id = "mine";
    }
    return TM.viewById(id, data.layers);
  }

  function layout() {
    map.invalidateSize();
    view = viewFor(settings.view);
    const H = innerHeight;
    map.fitBounds([[view.south, view.west], [view.north, view.east]], {
      paddingTopLeft: [30, Math.round(H * 0.15)], paddingBottomRight: [30, Math.round(H * (settings.ticker ? 0.1 : 0.05))], animate: false,
    });
    draw();
    $("#viewName").textContent = view.label;
    const t = TM.totals(data.layers);
    $("#stats").innerHTML = `${t.miles ? `<div><b>${fmt(t.miles)}</b> miles travelled</div>` : ""}<div><b>${fmt(data.layers.filter((l) => l.on !== false).length)}</b> trip${data.layers.filter((l) => l.on !== false).length === 1 ? "" : "s"}</div>`;
    ticker();
  }

  // Each track draws itself in over a couple of seconds when a view appears.
  function draw() {
    cancelAnimationFrame(anim);
    if (drawn) drawn.remove();
    drawn = L.layerGroup().addTo(map);
    const lines = [];
    for (const Lr of data.layers) {
      if (Lr.on === false) continue;
      for (const t of Lr.tracks) {
        const path = TM.unwrap(t);
        const casing = L.polyline([], { color: "#FFFFFF", weight: 8, opacity: 0.75, lineCap: "round", lineJoin: "round", interactive: false }).addTo(drawn);
        const line = L.polyline([], { color: Lr.color, weight: 4.5, opacity: 1, lineCap: "round", lineJoin: "round", interactive: false }).addTo(drawn);
        lines.push({ path, casing, line });
      }
      for (const p of TM.drawnPlaces(Lr)) L.circleMarker([p.lat, p.lon], { radius: 7, color: "#FFFFFF", weight: 2.5, fillColor: Lr.color, fillOpacity: 1, interactive: false }).addTo(drawn);
    }
    const t0 = performance.now(), ms = 2500;
    const step = (now) => {
      const f = Math.min(1, (now - t0) / ms);
      for (const x of lines) { const pts = x.path.slice(0, Math.max(2, Math.ceil(f * x.path.length))); x.casing.setLatLngs(pts); x.line.setLatLngs(pts); }
      if (f < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function ticker() {
    const el = $("#tickerText"), box = $("#ticker");
    const names = TM.tickerNames(data.layers);
    box.hidden = !settings.ticker || !names.length;
    if (box.hidden) return;
    const txt = names.join("   •   ");
    if (el.textContent === txt) return;
    el.textContent = txt; el.classList.remove("run");
    requestAnimationFrame(() => { el.style.setProperty("--dur", Math.max(25, (el.scrollWidth + innerWidth) / 90) + "s"); el.classList.add("run"); });
  }

  // ---------- changing views ----------
  function step(dir) {
    const list = viewList(), i = list.findIndex((v) => v.id === settings.view);
    settings.view = list[(i + dir + list.length) % list.length].id;
    save(); layout(); restartCycle();
  }
  let cycleTimer = null;
  function restartCycle() {
    clearInterval(cycleTimer);
    if (settings.cycle > 0) cycleTimer = setInterval(() => { if ($("#menu").hidden) step(1); }, settings.cycle * 1000);
  }

  // ---------- adding places ----------
  function addParsed(parsed, fileName) {
    data.layers = data.layers.filter((l) => !l.sample);
    const L = TM.newLayer(data, parsed);
    data.layers.push(L);
    save(); layout();
    toast(`Added "${L.name}": ${L.places.length} place${L.places.length === 1 ? "" : "s"}${L.tracks.length ? ` and ${L.tracks.length} track${L.tracks.length === 1 ? "" : "s"}` : ""}.`);
    return L;
  }
  function addKMLText(text, fileName) {
    try { return TM.parseKMLTrips(text, fileName).map((t) => addParsed(t, fileName)).pop(); }
    catch (e) { toast(`${fileName ? fileName + ": " : ""}${e.message || "Couldn't read that file."}`, 6000); }
  }

  // A KMZ is a zip with the KML inside. Unzipped here with the browser's own tools.
  async function kmzToText(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("That KMZ file looks damaged.");
    let p = dv.getUint32(eocd + 16, true);
    const n = dv.getUint16(eocd + 10, true), entries = [];
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true),
        xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      entries.push({ name: new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen)), method, csize, off });
      p += 46 + nlen + xlen + clen;
    }
    const e = entries.find((x) => /(^|\/)doc\.kml$/i.test(x.name)) || entries.find((x) => /\.kml$/i.test(x.name));
    if (!e) throw new Error("That KMZ file has no KML inside.");
    const start = e.off + 30 + dv.getUint16(e.off + 26, true) + dv.getUint16(e.off + 28, true);
    const raw = u8.subarray(start, start + e.csize);
    if (e.method === 0) return new TextDecoder().decode(raw);
    if (e.method !== 8 || typeof DecompressionStream === "undefined") throw new Error("This browser can't open KMZ files. Save it as KML in Google Earth instead.");
    const out = new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")));
    return out.text();
  }
  async function openFiles(files) {
    for (const f of files) {
      try {
        const text = /\.kmz$/i.test(f.name) ? await kmzToText(await f.arrayBuffer()) : await f.text();
        addKMLText(text, f.name);
      } catch (e) { toast(`${f.name}: ${e.message || "Couldn't open it."}`, 6000); }
    }
    renderMenu();
  }

  // ---------- trips from a Dropbox link ----------
  // For TVs whose browser can't open files (the Fire TV Stick with Vega OS): the trips live in one KML or KMZ file in
  // Dropbox, shared by link. The page reads it each time it opens, so changing that file in Dropbox changes the map.
  async function loadSource(quiet) {
    const url = TM.dropboxDirect(settings.source);
    if (!url) return;
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) throw new Error(`Dropbox answered ${r.status}. Check the link still works.`);
      const buf = await r.arrayBuffer(), u8 = new Uint8Array(buf);
      const text = u8[0] === 0x50 && u8[1] === 0x4b ? await kmzToText(buf) : new TextDecoder().decode(u8);
      const trips = TM.parseKMLTrips(text, decodeURIComponent(new URL(url).pathname.split("/").pop() || ""));
      const wasOff = new Set(data.layers.filter((l) => l.src && l.on === false).map((l) => l.name));
      data.layers = data.layers.filter((l) => !l.src && !l.sample);
      for (const t of trips) { const L = TM.newLayer(data, { ...t, src: true }); L.on = !wasOff.has(L.name); data.layers.push(L); }
      save(); layout();
      if (!quiet) toast(`Loaded ${trips.length} trip${trips.length === 1 ? "" : "s"} from Dropbox.`);
    } catch (e) {
      toast(`Couldn't load the trips from Dropbox: ${e.message || "no answer"}. Showing what was loaded last time.`, 8000);
    }
  }

  let lastLookup = 0;
  async function lookupPlace(q) {
    const wait = 1100 - (Date.now() - lastLookup);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait)); // OpenStreetMap asks for one lookup a second at most
    lastLookup = Date.now();
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=en&q=" + encodeURIComponent(q));
    if (!r.ok) throw new Error("The place lookup isn't answering. Try again in a minute.");
    const j = await r.json();
    if (!j.length) throw new Error(`Couldn't find "${q}". Try adding the state or country.`);
    return { name: q.replace(/,.*$/, "").replace(/\b\w/g, (c) => c.toUpperCase()), lat: +j[0].lat, lon: +j[0].lon };
  }

  // Messages from the phone page, passed along by the TV wrapper.
  function handleInbox(items) {
    let changed = false;
    for (const m of items) {
      if (m.type === "kml") { addKMLText(m.text, m.name); changed = true; }
      else if (m.type === "place" && Number.isFinite(+m.lat)) {
        data.layers = data.layers.filter((l) => !l.sample);
        TM.addPlace(data, m); changed = true; toast(`Added ${m.name}.`);
      } else if (m.type === "toggle" || m.type === "delete") {
        const L = data.layers.find((l) => l.id === m.id);
        if (!L) continue;
        if (m.type === "toggle") L.on = !L.on; else data.layers = data.layers.filter((l) => l !== L);
        changed = true;
      } else if (m.type === "error") toast(m.text, 6000);
    }
    if (changed) { save(); layout(); if (!$("#menu").hidden) renderMenu(); }
  }
  if (TV) setInterval(() => { try { const s = TV.take(); if (s && s !== "[]") handleInbox(JSON.parse(s)); } catch (e) { /* keep polling */ } }, 1500);

  // ---------- the menu ----------
  function qrImage(text) {
    try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createDataURL(6, 2); } catch { return ""; }
  }
  function renderMenu() {
    const addr = TV && TV.address ? TV.address() : "";
    const views = viewList().map((v) => `<button class="btn" type="button" data-view="${esc(v.id)}">${esc(v.label)}${settings.view === v.id ? "<small>showing</small>" : ""}</button>`).join("");
    const layers = data.layers.map((l) => `
      <button class="btn ${l.on ? "" : "off"}" type="button" data-toggle="${esc(l.id)}"><span class="dot" style="color:${l.color};background:${l.color}"></span>${esc(l.name)}<small>${l.on ? "on" : "off"} · ${l.places.length} place${l.places.length === 1 ? "" : "s"}${l.tracks.length ? `, ${l.tracks.length} tracks` : ""}</small></button>`).join("");
    $("#menuBody").innerHTML = `
      ${TV ? `<h3>Add places from your phone</h3>
        <div class="phonebox">${addr ? `<img alt="" src="${qrImage(addr)}">` : ""}
          <div><p>Scan this with the phone's camera, or type this address into the phone's browser. The phone must be on the same Wi-Fi.</p><b>${esc(addr || "Not on Wi-Fi")}</b></div></div>`
        : `<h3>Add places</h3>
        <label class="btn filebtn" tabindex="0">＋ Open KML or KMZ files (from Google Earth)<input id="files" type="file" accept=".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz" multiple></label>
        <form id="placeForm"><input type="text" id="placeText" placeholder="Or type a place: Juneau, Alaska" autocomplete="off"><button class="btn" type="submit">Add</button></form>
        <h3>Trips from Dropbox</h3>
        <p>Paste or type the Dropbox share link of your KML or KMZ file. Each folder in it becomes its own trip, and the map reloads it every time it opens.</p>
        <form id="srcForm"><input type="text" id="srcText" placeholder="https://www.dropbox.com/scl/fi/…" autocomplete="off" spellcheck="false" value="${esc(settings.source)}"><button class="btn" type="submit">Load</button></form>
        ${settings.source ? `<button class="btn danger" type="button" id="srcOff">Stop using the Dropbox link</button>` : ""}`}
      <h3>Map</h3>${views}
      <h3>What's on the map</h3>${layers || "<p>Nothing yet.</p>"}
      ${data.layers.length ? `<p class="fine">Choose one to switch it off or on. ${TV ? "To delete one, use the phone page." : ""}</p>` : ""}
      ${!TV && data.layers.length ? `<button class="btn danger" type="button" id="delPick">Delete one…</button>` : ""}
      <h3>Settings</h3>
      <button class="btn" type="button" id="cycleBtn">Change map by itself<small>${settings.cycle ? `every ${settings.cycle} seconds` : "off"}</small></button>
      <button class="btn" type="button" id="styleBtn">Kind of map<small>${esc((STYLES[settings.style] || STYLES.map).label)}</small></button>
      <button class="btn" type="button" id="tickerBtn">Place names along the bottom<small>${settings.ticker ? "on" : "off"}</small></button>
      <button class="btn" type="button" id="closeBtn">Close menu</button>
      <p class="fine">Remote: ◀ ▶ change the map · OK opens this menu · Back closes it.<br>The map pictures come from OpenStreetMap, CARTO and Esri over the internet. Place lookup by OpenStreetMap Nominatim. Your trips stay on this ${TV ? "TV" : "device"}.</p>`;
    $$("[data-view]").forEach((b) => (b.onclick = () => { settings.view = b.dataset.view; save(); layout(); restartCycle(); renderMenu(); focusFirst(`[data-view="${b.dataset.view}"]`); }));
    $$("[data-toggle]").forEach((b) => (b.onclick = () => { const L = data.layers.find((l) => l.id === b.dataset.toggle); L.on = !L.on; save(); layout(); renderMenu(); focusFirst(`[data-toggle="${L.id}"]`); }));
    $("#cycleBtn").onclick = () => { const opts = [0, 20, 40, 90]; settings.cycle = opts[(opts.indexOf(settings.cycle) + 1) % opts.length]; save(); restartCycle(); renderMenu(); focusFirst("#cycleBtn"); };
    $("#styleBtn").onclick = () => { const k = Object.keys(STYLES); settings.style = k[(k.indexOf(settings.style) + 1) % k.length]; save(); setStyle(); renderMenu(); focusFirst("#styleBtn"); };
    $("#tickerBtn").onclick = () => { settings.ticker = !settings.ticker; save(); layout(); renderMenu(); focusFirst("#tickerBtn"); };
    $("#closeBtn").onclick = closeMenu;
    if ($("#files")) $("#files").onchange = (e) => openFiles([...e.target.files]);
    if ($("#placeForm")) $("#placeForm").onsubmit = async (e) => {
      e.preventDefault();
      const q = $("#placeText").value.trim(); if (!q) return;
      toast("Looking it up…", 8000);
      try { const p = await lookupPlace(q); data.layers = data.layers.filter((l) => !l.sample); TM.addPlace(data, p); save(); layout(); renderMenu(); toast(`Added ${p.name}.`); $("#placeText").focus(); }
      catch (err) { toast(err.message || "Couldn't look that up."); }
    };
    if ($("#srcForm")) $("#srcForm").onsubmit = async (e) => {
      e.preventDefault();
      const link = $("#srcText").value.trim();
      if (!TM.dropboxDirect(link)) { toast("That isn't a Dropbox file link. In Dropbox, choose Share, then Copy link."); return; }
      settings.source = link; save(); toast("Loading from Dropbox…", 8000);
      await loadSource(false); renderMenu(); focusFirst("#srcText");
    };
    if ($("#srcOff")) $("#srcOff").onclick = () => {
      settings.source = ""; data.layers = data.layers.filter((l) => !l.src); save(); layout(); renderMenu(); toast("The Dropbox trips were taken off the map.");
    };
    if ($("#delPick")) $("#delPick").onclick = () => {
      const names = data.layers.map((l, i) => `${i + 1}. ${l.name}`).join("\n");
      const n = parseInt(prompt(`Which one should be deleted? Type its number.\n\n${names}`) || "", 10);
      const L = data.layers[n - 1];
      if (L && confirm(`Delete "${L.name}" from the map?`)) { data.layers.splice(n - 1, 1); save(); layout(); renderMenu(); }
    };
  }
  function focusFirst(sel) { const el = sel && $(sel) ? $(sel) : $("#menu .btn, #menu input"); if (el) el.focus(); }
  function openMenu() { renderMenu(); $("#menu").hidden = false; focusFirst("#closeBtn"); focusFirst(null); }
  function closeMenu() { $("#menu").hidden = true; }

  // ---------- the remote ----------
  // Fire TV's D-pad sends arrow keys and Enter. The TV wrapper calls TravelMapBack() for the Back button
  // and TravelMapMenu() for the ☰ button.
  window.TravelMapBack = () => { if (!$("#menu").hidden) { closeMenu(); return true; } return false; };
  window.TravelMapStep = (d) => { if ($("#menu").hidden) step(d); };
  window.TravelMapMenu = () => { if ($("#menu").hidden) openMenu(); else closeMenu(); };
  document.addEventListener("keydown", (e) => {
    const menuOpen = !$("#menu").hidden, k = e.key;
    if (!menuOpen) {
      if (k === "ArrowRight") { e.preventDefault(); step(1); hint("◀ ▶ change the map · OK for the menu"); }
      else if (k === "ArrowLeft") { e.preventDefault(); step(-1); hint("◀ ▶ change the map · OK for the menu"); }
      else if (k === "Enter" || e.keyCode === 23 || k === " " || k === "ContextMenu" || k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); openMenu(); }
      return;
    }
    if (k === "Escape" || k === "Backspace" && e.target.tagName !== "INPUT") { e.preventDefault(); closeMenu(); return; }
    if (k === "ArrowDown" || k === "ArrowUp") {
      const items = $$("#menu .btn, #menu input[type=text]").filter((x) => x.offsetParent);
      const i = items.indexOf(document.activeElement);
      const next = items[Math.max(0, Math.min(items.length - 1, i + (k === "ArrowDown" ? 1 : -1)))];
      if (next) { e.preventDefault(); next.focus(); next.scrollIntoView({ block: "nearest" }); }
    } else if (k === "Enter" && document.activeElement && document.activeElement.matches("label.btn")) {
      e.preventDefault(); document.activeElement.querySelector("input").click();
    }
  });
  $("#menuBtn").onclick = openMenu;
  $("#menu").addEventListener("click", (e) => { if (e.target.id === "menu") closeMenu(); });
  // Touch or mouse (or the Fire TV browser's pointer) on the map: left or right third changes the map, the middle opens the menu.
  $("#map").addEventListener("click", (e) => {
    if (TV || !$("#menu").hidden) return;
    const x = e.clientX / innerWidth;
    if (x < 0.33) step(-1); else if (x > 0.67) step(1); else openMenu();
  });

  let resizeT;
  addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 150); });

  load();
  try { const q = new URLSearchParams(location.search).get("src"); if (q && TM.dropboxDirect(q)) { settings.source = q; save(); } } catch (e) { /* no address bar */ }
  setStyle(); layout(); restartCycle(); publish();
  if (settings.source) loadSource(true);
  if (data.layers.some((l) => l.sample)) setTimeout(() => toast("These are made-up sample trips. Press OK on the remote (or ☰) to add your own.", 7000), 1200);
  if (!TV && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
