// Travel Map on the Apple TV: the app's rules, run inside the Swift app by JavaScriptCore after core.js.
// Swift calls these functions with JSON strings and draws what snapshot() returns. Tested with Node in tests/travel-map.test.js.
(function (root) {
  "use strict";
  const TM = root.TM || (typeof require === "function" ? require("../../../travel-map/core.js") : null);
  const DEFAULTS = { view: "mine", style: "map", cycle: 40, ticker: true, sampleShown: false };
  const STYLES = [["map", "Map"], ["satellite", "Satellite"], ["dark", "Dark"]];
  const CYCLES = [0, 20, 40, 90];
  let data = { layers: [] }, settings = { ...DEFAULTS };
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  function load(dataJSON, settingsJSON) {
    try { settings = { ...DEFAULTS, ...JSON.parse(settingsJSON || "{}") }; } catch (e) { settings = { ...DEFAULTS }; }
    try { data = TM.cleanData(JSON.parse(dataJSON || "{}")); } catch (e) { data = { layers: [] }; }
    if (!data.layers.length && !settings.sampleShown) { data.layers.push(TM.sampleLayer()); settings.sampleShown = true; }
    if (!viewList().some((v) => v.id === settings.view)) settings.view = "mine";
    return snapshot();
  }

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
    const v = TM.viewById(id, data.layers);
    return { ...v, id: v.id, label: v.label };
  }

  // MapKit wants longitudes from -180 to 180, so a track over the date line is cut in two there.
  function mapLines(track) {
    const out = [];
    let cur = [];
    for (const [lat, lon0] of track) {
      const lon = ((((lon0 + 180) % 360) + 360) % 360) - 180;
      if (cur.length && Math.abs(lon - cur[cur.length - 1][1]) > 180) { if (cur.length > 1) out.push(cur); cur = []; }
      cur.push([lat, lon]);
    }
    if (cur.length > 1) out.push(cur);
    return out;
  }

  function snapshot() {
    const on = data.layers.filter((l) => l.on !== false);
    const t = TM.totals(data.layers);
    const lines = [], dots = [];
    for (const L of on) {
      for (const tr of L.tracks) for (const seg of mapLines(tr)) lines.push({ color: L.color, coords: seg });
      for (const p of TM.drawnPlaces(L)) dots.push({ color: L.color, lat: p.lat, lon: p.lon, name: p.name });
    }
    const layers = data.layers.map((l) => ({ id: l.id, name: l.name, color: l.color, on: l.on !== false, sample: !!l.sample,
      places: l.places.length, tracks: l.tracks.length,
      detail: `${plural(l.places.length, "place")}${l.tracks.length ? `, ${plural(l.tracks.length, "track")}` : ""}` }));
    const v = viewFor(settings.view);
    return {
      data, settings,
      view: { id: settings.view, label: v.label, west: v.west, east: v.east, south: v.south, north: v.north },
      views: viewList(), lines, dots, layers,
      miles: t.miles, trips: on.length,
      ticker: TM.tickerNames(data.layers).join("   •   "),
      styleLabel: (STYLES.find((s) => s[0] === settings.style) || STYLES[0])[1],
      cycleLabel: settings.cycle ? `every ${settings.cycle} seconds` : "off",
      hasSample: data.layers.some((l) => l.sample),
      phone: { totals: t, layers: layers.map(({ detail, ...rest }) => rest) },
    };
  }

  function step(dir) {
    const list = viewList(), i = list.findIndex((v) => v.id === settings.view);
    settings.view = list[(i + dir + list.length) % list.length].id;
    return snapshot();
  }
  function setView(id) { if (viewList().some((v) => v.id === id)) settings.view = id; return snapshot(); }
  function nextStyle() { const k = STYLES.map((s) => s[0]); settings.style = k[(k.indexOf(settings.style) + 1) % k.length]; return snapshot(); }
  function nextCycle() { settings.cycle = CYCLES[(CYCLES.indexOf(settings.cycle) + 1) % CYCLES.length]; return snapshot(); }
  function toggleTicker() { settings.ticker = !settings.ticker; return snapshot(); }
  function toggle(id) { const L = data.layers.find((l) => l.id === id); if (L) L.on = !L.on; return snapshot(); }

  // Messages from the phone page. Returns the snapshot plus a line to show on the TV.
  function handle(msgJSON) {
    let m, note = "";
    try { m = JSON.parse(msgJSON); } catch (e) { return { ...snapshot(), note: "" }; }
    if (m.type === "kml") {
      try {
        // A file with one folder per trip becomes one trip per folder.
        const trips = TM.parseKMLTrips(String(m.text || ""), m.name || "");
        data.layers = data.layers.filter((l) => !l.sample);
        const added = trips.map((t) => { const L = TM.newLayer(data, t); data.layers.push(L); return L; });
        const L = added[added.length - 1];
        settings.view = added.length === 1 && L.tracks.length ? "layer:" + L.id : "mine";
        note = added.length > 1 ? `Added ${added.length} trips from ${m.name || "the file"}.`
          : `Added "${L.name}": ${plural(L.places.length, "place")}${L.tracks.length ? ` and ${plural(L.tracks.length, "track")}` : ""}.`;
      } catch (e) { note = `${m.name ? m.name + ": " : ""}${e.message || "Couldn't read that file."}`; }
    } else if (m.type === "place" && Number.isFinite(+m.lat) && Number.isFinite(+m.lon)) {
      data.layers = data.layers.filter((l) => !l.sample);
      TM.addPlace(data, m); note = `Added ${String(m.name || "a place").slice(0, 80)}.`;
    } else if (m.type === "toggle") toggle(m.id);
    else if (m.type === "delete") {
      const L = data.layers.find((l) => l.id === m.id);
      if (L) { data.layers = data.layers.filter((l) => l !== L); note = `Deleted "${L.name}".`; }
      if (!viewList().some((v) => v.id === settings.view)) settings.view = "mine";
    }
    if (!viewList().some((v) => v.id === settings.view)) settings.view = "mine";
    return { ...snapshot(), note };
  }

  const api = { load, snapshot, step, setView, nextStyle, nextCycle, toggleTicker, toggle, handle, mapLines };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TVB = api;
})(typeof self !== "undefined" ? self : this);
