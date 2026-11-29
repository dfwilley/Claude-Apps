// Travel Map: map views and KML reading. No screen code here, so it can be tested with Node.
(function (root) {
  "use strict";
  const KM_PER_MI = 1.609344;
  const rad = (d) => (d * Math.PI) / 180;

  // The map views the remote's left and right buttons step through. "mine" is fitted to everything on the map.
  const VIEWS = [
    { id: "world", label: "The World", west: -180, east: 180, south: -57, north: 80 },
    { id: "namerica", label: "North America", west: -168, east: -52, south: 8, north: 72 },
    { id: "us", label: "The United States", west: -125.5, east: -66, south: 23.5, north: 50 },
    { id: "europe", label: "Europe", west: -32, east: 58, south: 33, north: 71.5 },
    { id: "mine", label: "All Our Travels" },
  ];

  // Colors a layer's tracks are drawn in (one per imported file, in turn).
  // Strong enough to stand out on the light map, the dark map and satellite pictures.
  const COLORS = ["#FF3B2F", "#1E7BFF", "#E5197F", "#00A35A", "#FF8A00", "#7A45FF", "#00A9B8", "#C79A00"];

  // Keeps longitudes continuous so a track across the date line (say, Alaska to Asia) doesn't jump the whole way round the map.
  function unwrap(path) {
    const out = [];
    for (let i = 0; i < path.length; i++) {
      let lon = path[i][1];
      if (i) { const prev = out[i - 1][1]; while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; }
      out.push([path[i][0], lon]);
    }
    return out;
  }

  // What is drawn: every track, and places only from layers that have no tracks (typed-in places, say).
  const drawnPlaces = (L) => ((L.tracks || []).length ? [] : L.places || []);

  // A view that fits everything drawn, with a margin, and never smaller than about a state.
  function fitView(layers) {
    const pts = [];
    for (const L of layers) {
      if (L.on === false) continue;
      for (const p of drawnPlaces(L)) pts.push([p.lat, p.lon]);
      for (const t of L.tracks || []) for (const p of t) pts.push(p);
    }
    if (!pts.length) return { ...VIEWS[0], id: "mine", label: VIEWS[4].label };
    let s = 90, n = -90, w = 180, e = -180;
    for (const [la, lo] of pts) { s = Math.min(s, la); n = Math.max(n, la); w = Math.min(w, lo); e = Math.max(e, lo); }
    // If the places straddle the date line (Alaska and Asia, say), show the whole world instead.
    if (e - w > 200) return { ...VIEWS[0], id: "mine", label: VIEWS[4].label };
    const padLat = Math.max(4, (n - s) * 0.12), padLon = Math.max(6, (e - w) * 0.12);
    return { id: "mine", label: VIEWS[4].label, west: Math.max(-180, w - padLon), east: Math.min(180, e + padLon), south: Math.max(-85, s - padLat), north: Math.min(85, n + padLat) };
  }
  const viewById = (id, layers) => (id === "mine" ? fitView(layers) : VIEWS.find((v) => v.id === id) || VIEWS[0]);

  // ---------- distances ----------
  function haversine(a, b) {
    const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function thinPath(path, minKm = 0.5) {
    if (path.length < 3) return path.slice();
    const out = [path[0]];
    for (let i = 1; i < path.length - 1; i++) if (haversine(out[out.length - 1], path[i]) >= minKm) out.push(path[i]);
    out.push(path[path.length - 1]);
    return out;
  }
  function totals(layers) {
    let km = 0, places = 0, tracks = 0;
    const names = new Set();
    for (const L of layers) {
      if (L.on === false) continue;
      for (const t of L.tracks || []) { tracks++; for (let i = 1; i < t.length; i++) km += haversine(t[i - 1], t[i]); }
      for (const p of L.places || []) { places++; if (p.name) names.add(p.name.trim().toLowerCase()); }
    }
    return { places, named: names.size, tracks, miles: Math.round(km / KM_PER_MI) };
  }

  // ---------- reading KML ----------
  // KML is the map file Google Earth, Google My Maps, ForeFlight, MyFlightbook and others save.
  // Reads every Placemark: points become places; lines and GPS tracks become tracks.
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  function text(s) {
    if (s == null) return "";
    s = String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " ");
    return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e] || m)
      .replace(/\s+/g, " ").trim();
  }
  const tag = (name) => new RegExp(`<(?:[\\w-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`, "gi");
  const first = (xml, name) => { const m = tag(name).exec(xml); return m ? m[1] : null; };
  const all = (xml, name) => { const out = [], re = tag(name); let m; while ((m = re.exec(xml))) out.push(m[1]); return out; };
  // "lon,lat[,alt] lon,lat[,alt] ..." → [[lat, lon], ...]
  function coords(s) {
    const out = [];
    for (const tup of text(s).split(/\s+/)) {
      const p = tup.split(",");
      if (p.length < 2) continue;
      const lon = +p[0], lat = +p[1];
      if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) out.push([lat, lon]);
    }
    return out;
  }
  // gx:Track: <gx:coord>lon lat alt</gx:coord>
  function trackCoords(xml) {
    return all(xml, "coord").map((c) => text(c).split(/\s+/).map(Number)).filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[1]) <= 90)
      .map((p) => [p[1], p[0]]);
  }
  const round = (p) => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5];

  // A short town name from a Google Earth address, such as
  // "Regensburger Straße, Thanöd, Bavaria, 94036, Germany" → "Thanöd" or "14 Port de Grenelle, Paris, Ile-de-France, 75015, France" → "Paris".
  const STREETY = /(stra(ß|ss)e|weg|gasse|allee|platz|ufer|lände|kai|kade|straat|laan|rue|quai|chemin|avenue|boulevard|route|road|street|lane|drive|highway|via |calle|ulica|ulice|utca|radweg|rakpart| út$| utca$| tér$|körút|^[A-Z]{1,3} ?\d)/i;
  function townFromAddress(addr) {
    const parts = String(addr || "").split(",").map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return "";
    const country = parts.length > 1 ? parts.pop() : "";
    let R = parts.filter((x) => !/\d/.test(x));
    if (!R.length) return country;
    let t;
    if (R.length >= 3) t = R[R.length - 2];
    else if (R.length === 2) t = STREETY.test(R[0]) || /^(KG|Katastralgemeinde) /.test(R[0]) ? R[1] : R[0];
    else t = R[0];
    t = t.replace(/^(Gemeinde|KG|Katastralgemeinde|Stadt|Markt|District of|Municipality of|Comune di|Commune de|Gmina) /i, "")
      .replace(/ (Urban Municipality|Municipality|Municipal District|District|Township|County)$/i, "").trim();
    return t || country;
  }

  // Groups a time-ordered list of tracker points into stops: places where the points stayed within
  // `radiusKm` for at least `minHours` (a night in port, a day in a town).
  function findStops(points, { radiusKm = 6, minHours = 2 } = {}) {
    const stops = [];
    let i = 0;
    while (i < points.length) {
      let j = i + 1;
      while (j < points.length && haversine([points[i].lat, points[i].lon], [points[j].lat, points[j].lon]) <= radiusKm) j++;
      const run = points.slice(i, j);
      const hours = run.length > 1 && run[0].when && run[run.length - 1].when ? (Date.parse(run[run.length - 1].when) - Date.parse(run[0].when)) / 3600000 : 0;
      if (hours >= minHours || (!run[0].when && run.length >= 3)) {
        const lat = run.reduce((a, p) => a + p.lat, 0) / run.length, lon = run.reduce((a, p) => a + p.lon, 0) / run.length;
        const names = run.map((p) => townFromAddress(p.address)).filter(Boolean);
        const name = names.sort((a, b) => names.filter((x) => x === b).length - names.filter((x) => x === a).length)[0] || "";
        stops.push({ name, lat: round([lat, lon])[0], lon: round([lat, lon])[1] });
      }
      i = j;
    }
    // A stop right next to the one before it with the same name is the same stop.
    return stops.filter((s, k) => !k || !(s.name === stops[k - 1].name && haversine([s.lat, s.lon], [stops[k - 1].lat, stops[k - 1].lon]) < 25));
  }

  // Splits a track wherever two points in a row are more than maxKm apart (a tracker switched off on a flight).
  function splitTrack(t, maxKm = 300) {
    const out = []; let cur = [t[0]];
    for (let i = 1; i < t.length; i++) {
      if (haversine(t[i - 1], t[i]) > maxKm) { if (cur.length > 1) out.push(cur); cur = []; }
      cur.push(t[i]);
    }
    if (cur.length > 1) out.push(cur);
    // When a track was cut up, leave out scraps of one or two readings (a tracker waking up on the way to the airport).
    return out.length > 1 ? out.filter((p) => p.length > 2) : out;
  }

  function parseKML(xml, fileName = "") {
    if (!/<kml[\s>]/i.test(xml) && !/<Placemark[\s>]/i.test(xml)) throw new Error("That file isn't a KML map file.");
    const body = xml.replace(/<Style[\s>][\s\S]*?<\/Style>/gi, "").replace(/<StyleMap[\s\S]*?<\/StyleMap>/gi, "");
    const docName = text(first(body.replace(/<Placemark[\s\S]*?<\/Placemark>/gi, "").replace(/<Folder[\s\S]*?<\/Folder>/gi, ""), "name"));
    const points = [], tracks = [];
    for (const pm of all(body, "Placemark")) {
      const name = text(first(pm, "name")), address = text(first(pm, "address")), when = text(first(pm, "when")) || null;
      for (const pt of all(pm, "Point")) {
        const c = coords(first(pt, "coordinates"))[0];
        if (c) points.push({ name, address, when, lat: round(c)[0], lon: round(c)[1] });
      }
      for (const ls of all(pm, "LineString")) { const c = coords(first(ls, "coordinates")); if (c.length > 1) tracks.push(c); }
      for (const tr of all(pm, "Track")) { const c = trackCoords(tr); if (c.length > 1) tracks.push(c); }
      // Outlines (say, a park drawn as a shape) are lit as a line around their edge.
      for (const ob of all(pm, "outerBoundaryIs")) { const c = coords(first(ob, "coordinates")); if (c.length > 2) tracks.push(c); }
    }
    // Tracker files (SPOT, Garmin inReach and the like) hold hundreds of points with the same name.
    // Those become a track, and only the places where the tracker stayed a while become places.
    const counts = new Map();
    for (const p of points) counts.set(p.name, (counts.get(p.name) || 0) + 1);
    const crumb = (p) => counts.get(p.name) >= 10;
    const crumbs = points.filter(crumb), places = points.filter((p) => !crumb(p)).map(({ name, lat, lon }) => ({ name: name || townFromAddress(""), lat, lon }));
    if (crumbs.length) {
      if (crumbs.every((p) => p.when)) crumbs.sort((a, b) => a.when.localeCompare(b.when));
      if (!tracks.length) tracks.push(crumbs.map((p) => [p.lat, p.lon]));
      places.push(...findStops(crumbs));
    }
    if (!places.length && !tracks.length) throw new Error("That KML file has no places or tracks in it.");
    const name = docName || String(fileName).replace(/\.(kml|kmz|xml)$/i, "") || "Imported places";
    return { name: name.slice(0, 80), places, tracks: tracks.flatMap((t) => splitTrack(t)).map((t) => thinPath(t, 0.5).map(round)) };
  }

  // A Google Earth file can hold several trips, one per folder. Each top-level folder becomes its own trip,
  // so trips can be switched off one at a time. A file without folders is one trip, read by parseKML.
  function topFolders(xml) {
    const re = /<(\/?)Folder(?:\s[^>]*)?>/gi, out = [];
    let depth = 0, start = -1, m;
    while ((m = re.exec(xml))) {
      if (!m[1]) { if (depth === 0) start = m.index; depth++; }
      else if (depth > 0) { depth--; if (depth === 0 && start >= 0) out.push({ start, end: re.lastIndex }); }
    }
    return out;
  }
  function inner(folder) { return folder.replace(/^<Folder[^>]*>/i, "").replace(/<\/Folder>$/i, ""); }
  function parseKMLTrips(xml, fileName = "") {
    const body = String(xml).replace(/<Style[\s>][\s\S]*?<\/Style>/gi, "").replace(/<StyleMap[\s\S]*?<\/StyleMap>/gi, "");
    let scope = body, folders = topFolders(scope);
    // Step inside a single wrapping folder ("My Trips") to reach the trips themselves.
    while (folders.length === 1) {
      const outside = scope.slice(0, folders[0].start) + scope.slice(folders[0].end);
      const inside = inner(scope.slice(folders[0].start, folders[0].end));
      if (/<Placemark[\s>]/i.test(outside) || topFolders(inside).length < 2) break;
      scope = inside; folders = topFolders(scope);
    }
    if (folders.length < 2) return [parseKML(xml, fileName)];
    const trips = [];
    for (const f of folders) {
      try { trips.push(parseKML(`<kml><Document>${inner(scope.slice(f.start, f.end))}</Document></kml>`, "")); } catch (e) { /* an empty folder */ }
    }
    let rest = scope;
    for (const f of folders.slice().reverse()) rest = rest.slice(0, f.start) + rest.slice(f.end);
    if (/<Placemark[\s>]/i.test(rest)) { try { trips.push(parseKML(rest.includes("<kml") ? rest : `<kml>${rest}</kml>`, fileName)); } catch (e) { /* nothing outside the folders */ } }
    if (!trips.length) return [parseKML(xml, fileName)];
    return trips.length === 1 ? trips : trips.map((t, i) => (t.name === "Imported places" ? { ...t, name: `Trip ${i + 1}` } : t));
  }

  // Turns a Dropbox share link into one the page can read directly (Dropbox's own page for the file can't be read by
  // another website, but dl.dropboxusercontent.com can). Returns "" for anything that isn't a Dropbox file link.
  function dropboxDirect(link) {
    let u;
    try { u = new URL(String(link || "").trim()); } catch (e) { return ""; }
    if (!/(^|\.)dropbox(usercontent)?\.com$/i.test(u.hostname) || !/^\/(s|scl\/fi)\//.test(u.pathname)) return "";
    u.protocol = "https:"; u.hostname = "dl.dropboxusercontent.com";
    u.searchParams.delete("dl"); u.searchParams.delete("raw"); u.searchParams.delete("st");
    return u.toString();
  }

  // ---------- saved data ----------
  function newLayer(data, fields) {
    const used = new Set(data.layers.map((l) => l.color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[data.layers.length % COLORS.length];
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), on: true, color, places: [], tracks: [], ...fields };
  }
  // Adds one typed-in place to the "Places we typed in" layer (made if needed).
  function addPlace(data, place) {
    let L = data.layers.find((l) => l.typed);
    if (!L) { L = newLayer(data, { name: "Places we typed in", typed: true }); data.layers.push(L); }
    L.places.push({ name: String(place.name || "").slice(0, 80), lat: +(+place.lat).toFixed(5), lon: +(+place.lon).toFixed(5) });
    return L;
  }
  function cleanData(d) {
    const layers = (d && Array.isArray(d.layers) ? d.layers : []).filter((l) => l && typeof l.id === "string").map((l) => ({
      id: l.id, name: String(l.name || "Places").slice(0, 80), color: COLORS.includes(l.color) ? l.color : COLORS[0], on: l.on !== false,
      typed: !!l.typed, sample: !!l.sample, src: !!l.src,
      places: (l.places || []).filter((p) => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lon)).map((p) => ({ name: String(p.name || "").slice(0, 80), lat: +p.lat, lon: +p.lon })),
      tracks: (l.tracks || []).filter(Array.isArray).map((t) => t.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))).filter((t) => t.length > 1),
    }));
    return { layers };
  }
  // Names for the ticker along the bottom, without repeats or blanks.
  function tickerNames(layers) {
    const seen = new Set(), out = [];
    for (const L of layers) if (L.on !== false) for (const p of L.places || []) {
      const n = (p.name || "").trim(), k = n.toLowerCase();
      if (n && !seen.has(k)) { seen.add(k); out.push(n); }
    }
    return out;
  }

  // Made-up sample places so the map isn't dark before real ones are added.
  function sampleLayer() {
    return { id: "sample", name: "Sample places (made up)", sample: true, on: true, color: COLORS[0], tracks: [
      [[32.1161, -110.941], [33.43, -112.01], [34.65, -112.42], [35.95, -112.15]],
      [[32.1161, -110.941], [35.22, -101.71], [40.85, -96.76], [43.98, -88.56]],
    ], places: [
      { name: "Tucson", lat: 32.2226, lon: -110.9747 }, { name: "Grand Canyon", lat: 36.0544, lon: -112.1401 },
      { name: "San Diego", lat: 32.7157, lon: -117.1611 }, { name: "Oshkosh", lat: 43.9844, lon: -88.557 },
      { name: "New York City", lat: 40.7128, lon: -74.006 }, { name: "Juneau", lat: 58.3019, lon: -134.4197 },
      { name: "Honolulu", lat: 21.3069, lon: -157.8583 }, { name: "London", lat: 51.5072, lon: -0.1276 },
      { name: "Rome", lat: 41.9028, lon: 12.4964 }, { name: "Cozumel", lat: 20.4229, lon: -86.9223 },
    ] };
  }

  const api = {
    KM_PER_MI, VIEWS, COLORS, unwrap, drawnPlaces, fitView, viewById,
    haversine, thinPath, totals, text, coords, townFromAddress, findStops, splitTrack, parseKML, parseKMLTrips, dropboxDirect, newLayer, addPlace, cleanData, tickerNames, sampleLayer,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TM = api;
})(typeof self !== "undefined" ? self : this);
