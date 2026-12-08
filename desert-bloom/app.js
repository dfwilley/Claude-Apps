// Desert Bloom Tracker: the screens. The rules are in core.js; where things are kept is in store.js.
(function () {
  "use strict";
  const B = window.Bloom, Store = window.BloomStore;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const app = $("#app"), sheetEl = $("#sheet"), toastEl = $("#toast");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => B.ymd(new Date());

  let db = B.emptyDB(), tab = "log", sheets = [], draft = null, showAll = false, plantQuery = "";
  // Finds: the category being shown, where you were standing when you last asked, and the forms being filled in.
  let findCat = "", here = null, fdraft = null, vdraft = null;

  // ---------- small helpers ----------
  let toastTimer = null;
  function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (toastEl.hidden = true), 3200); }
  async function save() { try { await Store.saveDB(db); } catch (e) { alert("Could not save: " + e.message); } }
  const dot = (p) => `<span class="dot" style="background:${B.COLORS[p.color]}"></span>`;
  const stageTag = (s) => `<span class="tag ${s.stage === "peak" ? "peak" : ""}">${esc(B.STAGE_NAME[s.stage])}</span>` + (s.sample ? ' <span class="tag sample">sample</span>' : "");
  const hasSamples = () => db.sightings.some((s) => s.sample);
  const realCount = () => db.sightings.filter((s) => !s.sample).length;

  // Pictures are filled in after a screen is drawn, because reading them from storage takes a moment.
  function fillPhotos(rootEl) {
    for (const img of rootEl.querySelectorAll("img[data-photo]")) {
      const id = img.dataset.photo; img.removeAttribute("data-photo");
      Store.photoURL(id).then((u) => { if (u) img.src = u; }).catch(() => {});
    }
  }
  function thumb(s, p) {
    return s.photoId ? `<img class="thumb" alt="" data-photo="${esc(s.photoId)}_t">` : `<span class="thumb sw" style="background:${B.COLORS[p.color]}55">🌸</span>`;
  }
  function sightingItem(s, withPlant) {
    const p = B.plantById(db, s.plantId);
    return `<li><button class="item" data-open-sighting="${esc(s.id)}" type="button">${thumb(s, p)}<span class="body">
      <span class="name">${withPlant ? esc(p.name) : esc(B.longDate(s.date))} ${stageTag(s)}</span>
      <span class="sub">${withPlant ? esc(B.longDate(s.date)) : ""}${withPlant && s.place ? " · " : ""}${esc(s.place)}</span></span></button></li>`;
  }
  function strip(c, nowBin) {
    let h = '<div class="strip" aria-hidden="true">';
    for (let b = 0; b < B.BINS; b++) {
      const y = c.yearsSeen[b], cls = [];
      if (y) cls.push("s" + Math.min(3, y)); else if (c.bud[b]) cls.push("b");
      if (c.peak[b]) cls.push("pk");
      if (c.guide[b]) cls.push("g");
      if (b === nowBin) cls.push("now");
      h += `<i class="${cls.join(" ")}"></i>`;
    }
    return h + "</div>";
  }
  const calHead = () => '<div class="cal-head" aria-hidden="true">' + B.MON.map((m) => `<span>${m[0]}</span>`).join("") + "</div>";
  const calKey = () => `<div class="key"><span><i class="k1"></i>seen one year</span><span><i class="k3"></i>seen three or more years</span><span><i class="kp"></i>peak</span><span><i class="kb"></i>buds only</span><span><i class="kg"></i>usual season (guide)</span><span><i class="kn"></i>today</span></div>`;
  function calSummary(c) {
    if (c.blooms) return "Seen in bloom " + c.text;
    if (c.total) return "Buds seen; no flowers logged yet";
    return c.guideText ? "Guide: " + c.guideText : "";
  }

  // ---------- the four tabs ----------
  function render() {
    for (const b of document.querySelectorAll(".tabs button")) b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
    app.innerHTML = { log: viewLog, calendar: viewCalendar, plants: viewPlants, finds: viewFinds, more: viewMore }[tab]();
    fillPhotos(app);
    renderSheet();
  }

  function viewLog() {
    const t = today(), now = B.lookNow(db, t), list = B.sorted(db.sightings), shown = showAll ? list : list.slice(0, 20);
    let h = `<button class="big primary" data-act="new" type="button">＋ Log a bloom</button>`;
    if (hasSamples()) h += `<div class="card"><p><b>These are made-up sample sightings</b>, so you can see how the calendar fills in. They are not in your log.</p><button class="btn" data-act="samples-off" type="button">Remove the samples</button></div>`;
    h += `<div class="card"><h2>Look for now</h2><p class="soft small">${esc(B.longDate(t))}</p>`;
    if (now.mine.length) {
      h += '<h3>From your log</h3><ul class="list">' + now.mine.map((x) => `<li><button class="item" data-open-plant="${esc(x.plant.id)}" type="button">${dot(x.plant)}<span class="body"><span class="name">${esc(x.plant.name)}</span><span class="sub">You've seen it in bloom ${esc(x.text)}${x.seenThisYear ? " · logged this year ✓" : " · not logged yet this year"}</span></span></button></li>`).join("") + "</ul>";
    }
    if (now.guide.length) h += `<h3>${now.mine.length ? "Others the guide expects this month" : "The guide expects these this month"}</h3><div class="chips">` + now.guide.map((x) => `<button class="chip" data-open-plant="${esc(x.plant.id)}" type="button">${dot(x.plant)} ${esc(x.plant.name)}</button>`).join("") + "</div>";
    if (!now.mine.length && !now.guide.length) h += `<p>Nothing on the list for this time of year. The desert still surprises: log anything you find in flower.</p>`;
    h += "</div>";
    if (!list.length) {
      h += `<div class="card"><h2>Start your log</h2><p>When you find a desert plant in flower, tap <b>Log a bloom</b>: take a photo, pick the plant, and say where you are. Each season you log makes the calendar more yours.</p>
        <button class="btn" data-act="samples-on" type="button">See it with sample sightings first</button></div>`;
    } else {
      h += `<div class="card"><h2>Sightings <span class="soft small">(${list.length})</span></h2><ul class="list">${shown.map((s) => sightingItem(s, true)).join("")}</ul>` +
        (list.length > shown.length ? `<button class="btn" data-act="show-all" type="button">Show all ${list.length}</button>` : "") + "</div>";
    }
    return h;
  }

  function viewCalendar() {
    const rows = B.calendarRows(db, db.settings.showGuide), nowBin = B.binOf(today());
    const row = (c) => `<button class="calrow" data-open-plant="${esc(c.plant.id)}" type="button" aria-label="${esc(c.plant.name + ". " + calSummary(c))}"><span class="cap">${dot(c.plant)}<b>${esc(c.plant.name)}</b><span class="when">${esc(c.blooms ? c.text : c.total ? "buds only" : "")}</span></span>${strip(c, nowBin)}</button>`;
    let h = `<div class="card"><h2>Bloom calendar</h2>`;
    if (rows.mine.length) h += `<p class="soft small">When you have seen each plant in flower, January to December. Darker means seen in more years.</p>${calHead()}${rows.mine.map(row).join("")}`;
    else h += `<p>Nothing logged yet. As you log blooms, each plant gets a bar here showing when you have seen it in flower.</p>`;
    h += calKey() + "</div>";
    h += `<div class="card"><label class="row"><input type="checkbox" data-act="toggle-guide" ${db.settings.showGuide ? "checked" : ""} style="width:22px;height:22px"> <span>Show the guide for plants I haven't logged</span></label>`;
    if (rows.rest.length) h += `<p class="soft small">The usual season around Tucson, from the Desert Museum and Saguaro National Park. A general guide only: rain and temperature shift it every year.</p>${calHead()}${rows.rest.map(row).join("")}`;
    return h + "</div>";
  }

  function plantListHTML() {
    const counts = {}; for (const s of db.sightings) counts[s.plantId] = (counts[s.plantId] || 0) + 1;
    const list = B.searchPlants(db, plantQuery).slice().sort((a, b) => a.name.localeCompare(b.name));
    if (!list.length) return `<p class="soft">No plant matches. Add it with the button below.</p>`;
    return '<ul class="list">' + list.map((p) => `<li><button class="item" data-open-plant="${esc(p.id)}" type="button">${dot(p)}<span class="body"><span class="name">${esc(p.name)}${counts[p.id] ? ` <span class="tag">${counts[p.id]} logged</span>` : ""}</span><span class="sub">${p.sci ? `<span class="sci">${esc(p.sci)}</span> · ` : ""}${esc(p.kind)}${p.months.length ? " · " + esc(B.guideText(p)) : ""}</span></span></button></li>`).join("") + "</ul>";
  }
  function viewPlants() {
    return `<div class="card"><h2>Plants</h2><input type="search" id="plantSearch" placeholder="Search by name" value="${esc(plantQuery)}" aria-label="Search plants" autocomplete="off">
      <div id="plantList">${plantListHTML()}</div><button class="btn" data-act="add-plant" type="button" style="margin-top:10px">＋ Add a plant that isn't listed</button></div>`;
  }

  // ---------- finds: plants worth going back to ----------
  const sameCat = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  function findItem(x) {
    const f = x.find, ph = f.photoIds[0];
    const sub = [x.miles != null ? B.awayText(here.lat, here.lon, f.lat, f.lon) : "", f.name ? f.category : "", f.place, f.lat == null ? "no spot saved" : ""].filter(Boolean).join(" · ");
    return `<li><button class="item" data-open-find="${esc(f.id)}" type="button">${ph ? `<img class="thumb" alt="" data-photo="${esc(ph)}_t">` : '<span class="thumb sw">🌵</span>'}<span class="body">
      <span class="name">${esc(B.findTitle(f))}${f.visits.length ? ` <span class="tag">${f.visits.length} visit${f.visits.length === 1 ? "" : "s"}</span>` : ""}</span><span class="sub">${esc(sub)}</span></span></button></li>`;
  }
  function viewFinds() {
    const cats = B.categories(db);
    if (findCat && !cats.some((c) => sameCat(c.name, findCat))) findCat = "";
    let h = `<button class="big primary" data-act="new-find" type="button">＋ Save a plant to find again</button>`;
    if (!db.finds.length) {
      return h + `<div class="card"><h2>Plants worth going back to</h2><p>Some plants are worth a second visit: a crested saguaro, a giant ironwood, the one cereus you know about. Save the spot here and the app will lead you back.</p>
        <p>Stand at the plant and tap the button above. The ${Store.kind === "native" ? "iPhone" : "phone"} marks where you are; you choose a category of your own (such as <b>Crested saguaros</b>), give the plant a name, and add photos and notes. Each time you go back you can add a visit with a new photo.</p></div>`;
    }
    const list = B.listFinds(db, findCat, here);
    h += `<div class="card"><h2>Finds <span class="soft small">(${db.finds.length})</span></h2>
      <div class="chips"><button class="chip" data-filter-cat="" aria-pressed="${!findCat}" type="button">All</button>${cats.map((c) => `<button class="chip" data-filter-cat="${esc(c.name)}" aria-pressed="${sameCat(c.name, findCat)}" type="button">${esc(c.name)} (${c.count})</button>`).join("")}</div>
      <div class="row"><button class="btn" data-act="near" type="button">📍 ${here ? "Update where I am" : "Nearest to me first"}</button>${here ? '<button class="btn" data-act="near-off" type="button">Sort by category</button>' : ""}<button class="btn" data-act="share-open" type="button">▦ Share by QR code</button></div>
      ${here ? '<p class="soft small">Nearest first, with the distance and direction from where you were standing when you tapped the button.</p>' : ""}`;
    if (here || findCat) h += `<ul class="list">${list.map(findItem).join("")}</ul>`;
    else for (const c of cats) h += `<h3>${esc(c.name)}</h3><ul class="list">${list.filter((x) => sameCat(x.find.category, c.name)).map(findItem).join("")}</ul>`;
    return h + "</div>";
  }

  function viewMore() {
    const n = realCount(), plants = new Set(db.sightings.filter((s) => !s.sample).map((s) => s.plantId)).size, photos = db.sightings.filter((s) => s.photoId).length;
    const nf = db.finds.length, nc = B.categories(db).length;
    return `<div class="card"><h2>Your log</h2><p>${n} sighting${n === 1 ? "" : "s"} of ${plants} plant${plants === 1 ? "" : "s"}, ${photos} with a photo.</p>
        <p>${nf} plant${nf === 1 ? "" : "s"} saved to find again${nf ? `, in ${nc} categor${nc === 1 ? "y" : "ies"}` : ""}.</p>
        <p class="soft small">Everything is kept on this ${Store.kind === "native" ? "iPhone" : "device"} only. Nothing is sent anywhere.</p></div>
      <div class="card"><h2>Backup</h2><p class="soft small">A backup is one file with every sighting, every saved plant and all the photos. Save one now and then, to Files, iCloud Drive or Dropbox, in case the phone is lost or replaced.</p>
        <div class="row"><button class="btn" data-act="backup" type="button">Save a backup file</button><button class="btn" data-act="restore" type="button">Restore from a backup</button></div>
        <h3>Spreadsheet</h3><p class="soft small">The log as a CSV file (a plain table that opens in Excel): date, plant, stage, place, coordinates and notes.</p>
        <div class="row"><button class="btn" data-act="csv" type="button">Save the log for Excel</button><button class="btn" data-act="finds-csv" type="button">Save the finds for Excel</button></div></div>
      <div class="card"><h2>Sample sightings</h2><p class="soft small">Made-up sightings over three years, to show what the calendar looks like once it fills in. They are marked "sample" and are never put in a backup or the spreadsheet.</p>
        <button class="btn" data-act="${hasSamples() ? "samples-off" : "samples-on"}" type="button">${hasSamples() ? "Remove the samples" : "Show sample sightings"}</button></div>
      <div class="card web-only"><h2>Put it on your Home Screen</h2><p class="soft small">In Safari, tap Share, then Add to Home Screen. It then opens like an app and works with no signal.</p></div>
      <div class="card"><h2>About</h2><p>Desert Bloom Tracker ${esc(B.VERSION)} · <a href="privacy.html">Privacy policy</a></p>
        <p class="soft small">The starter list of ${B.GUIDE.length} plants and their usual seasons is a general guide for the Tucson area, drawn from:</p>
        <ul class="small">${B.SOURCES.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("")}</ul>
        <p class="soft small">The QR codes are drawn with QR Code Generator by Kazuhiko Arase (MIT license). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.</p>
        <p class="soft small">Bloom times shift with rain and temperature, which is the reason to keep your own log. Please leave plants and flowers where they are; some, like the night-blooming cereus, are protected.</p></div>`;
  }

  // ---------- sheets (full-screen pages that slide over the tabs) ----------
  function openSheet(s) { sheets.push(s); renderSheet(); sheetEl.scrollTop = 0; }
  function closeSheet() { sheets.pop(); render(); }
  function renderSheet() {
    const s = sheets[sheets.length - 1];
    sheetEl.hidden = !s; document.body.style.overflow = s ? "hidden" : "";
    if (!s) { sheetEl.innerHTML = ""; return; }
    sheetEl.innerHTML = '<div class="in">' + { form: sheetForm, picker: sheetPicker, plant: sheetPlant, sighting: sheetSighting, newplant: sheetNewPlant, share: sheetShare, shareone: sheetShareOne, incoming: sheetIncoming, find: sheetFind, findform: sheetFindForm, visitform: sheetVisitForm, photo: sheetPhoto }[s.type](s) + "</div>";
    fillPhotos(sheetEl);
    if (s.type === "form" && draft.previewURL) $("#preview").src = draft.previewURL;
    if (s.type === "visitform" && vdraft.previewURL) $("#preview").src = vdraft.previewURL;
    if (s.type === "findform") for (const img of sheetEl.querySelectorAll("img[data-new]")) img.src = fdraft.photos[+img.dataset.new].url;
  }
  const bar = (title, right) => `<div class="bar"><button class="btn" data-act="back" type="button">‹ Back</button><h2>${esc(title)}</h2>${right || ""}</div>`;

  function startDraft(s, plantId) {
    draft = s ? Object.assign({}, s, { isEdit: true }) : { id: null, plantId: plantId || null, date: today(), stage: "peak", place: "", lat: null, lon: null, note: "", photoId: null };
    draft.newPhoto = null; draft.previewURL = null; draft.removePhoto = false; draft.touchedDate = !!s; draft.locating = false;
    openSheet({ type: "form" });
  }
  function sheetForm() {
    const p = draft.plantId ? B.plantById(db, draft.plantId) : null, places = B.placeNames(db).slice(0, 8);
    const hasPhoto = draft.newPhoto || (draft.photoId && !draft.removePhoto);
    return bar(draft.isEdit ? "Edit sighting" : "Log a bloom") + `
      <label class="f">Photo</label>
      <div class="photo-box">${draft.newPhoto ? '<img id="preview" alt="The photo for this sighting">' : hasPhoto ? `<img alt="The photo for this sighting" data-photo="${esc(draft.photoId)}">` : '<span class="soft">No photo yet</span>'}</div>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="camera" type="button">📷 Take a photo</button><button class="btn" data-act="library" type="button">🖼️ Choose a photo</button>${hasPhoto ? '<button class="btn" data-act="no-photo" type="button">Remove</button>' : ""}</div>
      <label class="f">Plant</label>
      <button class="pick" data-act="pick-plant" type="button">${p ? dot(p) + `<span><b>${esc(p.name)}</b>${p.sci ? `<br><span class="soft small sci">${esc(p.sci)}</span>` : ""}</span>` : '<span class="soft">Tap to pick the plant</span>'}</button>
      <label class="f" for="fDate">Date</label><input type="date" id="fDate" value="${esc(draft.date)}" max="${today()}">
      <label class="f">How far along?</label>
      <div class="chips">${B.STAGES.map((s) => `<button class="chip" data-stage="${s.id}" aria-pressed="${draft.stage === s.id}" type="button">${esc(s.name)}</button>`).join("")}</div>
      <p class="soft small">${esc(B.STAGES.find((s) => s.id === draft.stage).hint)}</p>
      <label class="f" for="fPlace">Place</label><input type="text" id="fPlace" value="${esc(draft.place)}" placeholder="Trail, park, road or neighborhood" autocomplete="off">
      ${places.length ? `<div class="chips">${places.map((n) => `<button class="chip" data-place="${esc(n)}" type="button">${esc(n)}</button>`).join("")}</div>` : ""}
      <div class="row" style="margin-top:8px"><button class="btn" data-act="locate" type="button" ${draft.locating ? "disabled" : ""}>📍 ${draft.locating ? "Finding you…" : draft.lat != null ? "Update my location" : "Use my location"}</button>
        ${draft.lat != null ? `<span class="small soft">${esc(B.coordText(draft.lat, draft.lon))}</span><button class="btn" data-act="no-loc" type="button">Clear</button>` : ""}</div>
      <label class="f" for="fNote">Notes</label><textarea id="fNote" placeholder="Bees, how many plants, weather, anything worth remembering">${esc(draft.note)}</textarea>
      <button class="big primary" data-act="save" type="button">Save</button>`;
  }
  function pickerListHTML(q) {
    const order = B.pickerOrder(db, draft.date), hits = new Set(B.searchPlants(db, q).map((p) => p.id)), list = order.filter((p) => hits.has(p.id));
    const exact = B.allPlants(db).some((p) => p.name.toLowerCase() === q.trim().toLowerCase());
    return (list.length ? '<ul class="list">' + list.map((p) => `<li><button class="item" data-choose="${esc(p.id)}" type="button">${dot(p)}<span class="body"><span class="name">${esc(p.name)}</span><span class="sub">${p.sci ? `<span class="sci">${esc(p.sci)}</span>` : esc(p.kind)}${p.months.length ? " · " + esc(B.guideText(p)) : ""}</span></span></button></li>`).join("") + "</ul>" : '<p class="soft">Not on the list.</p>') +
      (q.trim() && !exact ? `<button class="btn" data-act="add-typed" type="button" style="margin-top:10px">＋ Add “${esc(q.trim())}” as a new plant</button>` : "");
  }
  function sheetPicker() {
    return bar("Pick the plant") + `<input type="search" id="pickSearch" placeholder="Search, or type a new name" aria-label="Search plants" autocomplete="off" style="margin-top:12px"><p class="soft small">Plants you logged lately come first, then ones the guide expects around this date.</p><div id="pickList">${pickerListHTML("")}</div>`;
  }
  function sheetNewPlant(s) {
    return bar("Add a plant") + `<label class="f" for="npName">Name</label><input type="text" id="npName" value="${esc(s.name || "")}" autocomplete="off">
      <label class="f">Flower color</label><div class="chips">${Object.keys(B.COLORS).map((c) => `<button class="chip" data-color="${c}" aria-pressed="${(s.color || "yellow") === c}" type="button"><span class="dot" style="background:${B.COLORS[c]}"></span> ${c}</button>`).join("")}</div>
      <button class="big primary" data-act="save-plant" type="button">Add this plant</button>`;
  }
  function sheetPlant(s) {
    const c = B.plantCalendar(db, s.id), p = c.plant, list = B.sorted(db.sightings.filter((x) => x.plantId === p.id)), withPhoto = list.filter((x) => x.photoId);
    let h = bar(p.name) + `<div class="card"><p>${dot(p)} <b>${esc(p.name)}</b>${p.sci ? ` · <span class="sci">${esc(p.sci)}</span>` : ""}<br><span class="soft small">${esc(p.kind)}</span></p>
      ${calHead()}${strip(c, B.binOf(today()))}${calKey()}</div><div class="card"><h2>When it flowers</h2>`;
    if (c.blooms) h += `<p><b>You've seen it in bloom ${esc(c.text)}</b>${c.peakText ? `, at its peak ${esc(c.peakText)}` : ""}.</p><p class="soft small">From ${c.blooms} sighting${c.blooms === 1 ? "" : "s"} over ${c.seasonsLogged} year${c.seasonsLogged === 1 ? "" : "s"}. It sharpens as you log more seasons.</p>`;
    else h += `<p>${c.total ? "You've logged buds but no open flowers yet." : "You haven't logged this one yet."}</p>`;
    if (c.guideText) h += `<p><b>Guide:</b> ${esc(c.guideText)}. ${esc(p.note)}</p>`;
    h += `<button class="big primary" data-act="log-plant" data-id="${esc(p.id)}" type="button">＋ Log this plant</button></div>`;
    if (c.years.length) {
      h += `<div class="card"><h2>Year by year</h2><table class="years"><tr><th>Year</th><th>Buds</th><th>First flowers</th><th>Peak</th><th>Last seen</th></tr>` +
        c.years.map((y) => `<tr><td>${y.year}</td><td>${esc(B.shortDate(y.buds)) || "–"}</td><td>${esc(B.shortDate(y.first)) || "–"}</td><td>${esc(B.shortDate(y.peak)) || "–"}</td><td>${esc(B.shortDate(y.last)) || "–"}</td></tr>`).join("") + "</table></div>";
    }
    if (withPhoto.length) h += `<div class="card"><h2>Photos</h2><div class="photos">${withPhoto.map((x) => `<button data-open-sighting="${esc(x.id)}" type="button" aria-label="Photo from ${esc(B.longDate(x.date))}"><img alt="" data-photo="${esc(x.photoId)}_t"></button>`).join("")}</div></div>`;
    if (list.length) h += `<div class="card"><h2>Sightings</h2><ul class="list">${list.map((x) => sightingItem(x, false)).join("")}</ul></div>`;
    if (p.custom && !list.length) h += `<button class="btn danger" data-act="remove-plant" data-id="${esc(p.id)}" type="button">Remove this plant from the list</button>`;
    return h;
  }
  function sheetSighting(s) {
    const x = db.sightings.find((y) => y.id === s.id); if (!x) return bar("Sighting");
    const p = B.plantById(db, x.plantId);
    return bar(p.name) + (x.photoId ? `<img class="full-photo" alt="Photo of ${esc(p.name)}" data-photo="${esc(x.photoId)}">` : "") + `
      <div class="card"><p>${dot(p)} <b>${esc(p.name)}</b> ${stageTag(x)}</p><p>${esc(B.longDate(x.date))}</p>
      ${x.place ? `<p>📍 ${esc(x.place)}</p>` : ""}${x.lat != null ? `<p class="small soft">${esc(B.coordText(x.lat, x.lon))} · <a href="https://maps.apple.com/?ll=${x.lat.toFixed(5)},${x.lon.toFixed(5)}&q=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Open in Maps</a></p>` : ""}
      ${x.note ? `<p style="white-space:pre-wrap">${esc(x.note)}</p>` : ""}</div>
      <div class="row"><button class="btn" data-open-plant="${esc(p.id)}" type="button">See this plant's calendar</button>${x.sample ? "" : `<button class="btn" data-act="edit" data-id="${esc(x.id)}" type="button">Edit</button><button class="btn danger" data-act="delete" data-id="${esc(x.id)}" type="button">Delete</button>`}</div>`;
  }

  // ---------- finds: the pages ----------
  function mapLinks(lat, lon, title) {
    const ll = lat.toFixed(6) + "," + lon.toFixed(6);
    return `<div class="row"><a class="btn" href="${esc(B.mapsLink(lat, lon, title))}" target="_blank" rel="noopener">Show in Maps</a><a class="btn" href="https://maps.apple.com/?daddr=${ll}" target="_blank" rel="noopener">Directions</a></div>`;
  }
  function sheetFind(s) {
    const f = db.finds.find((y) => y.id === s.id); if (!f) return bar("Find");
    const title = B.findTitle(f), visits = B.sortedVisits(f);
    let h = bar(title) + (f.photoIds[0] ? `<img class="full-photo" alt="Photo of ${esc(title)}" data-photo="${esc(f.photoIds[0])}">` : "");
    if (f.photoIds.length > 1) h += `<div class="photos" style="margin-top:8px">${f.photoIds.map((id, i) => `<button data-open-photo="${esc(id)}" type="button" aria-label="Photo ${i + 1} of ${f.photoIds.length}"><img alt="" data-photo="${esc(id)}_t"></button>`).join("")}</div>`;
    h += `<div class="card"><p><span class="tag">${esc(f.category)}</span></p>${f.name ? `<p><b>${esc(f.name)}</b></p>` : ""}${f.date ? `<p>Found ${esc(B.longDate(f.date))}</p>` : ""}${f.place ? `<p>📍 ${esc(f.place)}</p>` : ""}
      ${f.note ? `<p style="white-space:pre-wrap">${esc(f.note)}</p>` : ""}</div><div class="card"><h2>Find it again</h2>`;
    if (f.lat == null) h += `<p>No spot is saved for this plant. Tap Edit while you are standing at it to save one.</p>`;
    else {
      h += s.locating ? "<p>Finding you…</p>" : here ? `<p class="away">${esc(B.awayText(here.lat, here.lon, f.lat, f.lon))}</p><p class="soft small">From where you were standing when you last tapped the button. Tap it again as you get closer.</p>` : "";
      h += `<button class="big primary" data-act="away" type="button" ${s.locating ? "disabled" : ""}>📍 ${here ? "Check again from here" : "How far from here?"}</button>
        <p class="small soft">${esc(B.coordText(f.lat, f.lon))}${f.acc ? " · saved good to about " + Math.round(f.acc * 3.281) + " feet" : ""}</p>${mapLinks(f.lat, f.lon, title)}
        <button class="btn" data-act="share-one" type="button" style="margin-top:8px">▦ Share this spot by QR code</button>`;
    }
    h += `</div><div class="card"><h2>Visits</h2>`;
    h += visits.length ? `<ul class="list">${visits.map((v) => `<li class="visit">${v.photoId ? `<button class="vphoto" data-open-photo="${esc(v.photoId)}" type="button" aria-label="Photo from ${esc(B.longDate(v.date))}"><img class="thumb" alt="" data-photo="${esc(v.photoId)}_t"></button>` : ""}<div class="body"><b>${esc(B.longDate(v.date))}</b>${v.note ? `<p style="white-space:pre-wrap">${esc(v.note)}</p>` : ""}
        <div class="row"><button class="btn small" data-act="edit-visit" data-id="${esc(v.id)}" type="button">Edit</button><button class="btn small danger" data-act="delete-visit" data-id="${esc(v.id)}" type="button">Delete</button></div></div></li>`).join("")}</ul>` : `<p class="soft small">When you come back, add a visit: a dated note and a new photo, to see how the plant changes over the years.</p>`;
    h += `<button class="btn" data-act="new-visit" type="button" style="margin-top:8px">＋ Add a visit</button></div>
      <div class="row"><button class="btn" data-act="edit-find" type="button">Edit</button><button class="btn danger" data-act="delete-find" type="button">Delete</button></div>`;
    return h;
  }
  // ---------- sharing finds by QR code ----------
  // The square code, always black on white so a camera can read it in dark mode too.
  function qrSVG(text) {
    const q = window.qrcode(0, "L"); q.addData(text, "Byte"); q.make();
    const n = q.getModuleCount(), pad = 4; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + pad} ${r + pad}h1v1h-1z`;
    return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + pad * 2} ${n + pad * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  function sheetShare(s) {
    const all = B.listFinds(db, "", null).map((x) => x.find), picked = all.filter((f) => s.ids.includes(f.id)), link = B.shareLink(picked);
    let h = bar("Share by QR code") + `<p class="soft small">Tick the plants to share. The other person points their phone camera at the code and taps the link: a page opens listing these plants with a Maps button for each. They need no app, only a signal to open the page. Photos and visits are not included.</p>`;
    if (!picked.length) h += `<div class="card"><p>Tick at least one plant below.</p></div>`;
    else if (!link.url) h += `<div class="card"><p><b>Too many plants for one code.</b> Untick some, then share the rest with a second code.</p></div>`;
    else h += `<div class="card qr-card">${qrSVG(link.url)}<p><b>${link.count} plant${link.count === 1 ? "" : "s"} in this code</b></p>
      <p class="soft small">${link.notes === "short" ? "Your notes were shortened to fit. Untick some plants to send them whole." : link.notes === "none" ? "Your notes were left out to fit. Untick some plants to include them." : "With your notes."} Turn the screen brightness up if the camera has trouble.</p></div>`;
    h += `<div class="row"><button class="btn" data-act="share-all" type="button">Tick all</button><button class="btn" data-act="share-none" type="button">Untick all</button></div><ul class="list">` +
      all.map((f) => `<li><label class="item check"><input type="checkbox" data-share-id="${esc(f.id)}" ${s.ids.includes(f.id) ? "checked" : ""} ${f.lat == null ? "disabled" : ""}><span class="body"><span class="name">${esc(B.findTitle(f))}</span><span class="sub">${esc([f.name ? f.category : "", f.place, f.lat == null ? "no spot saved, can't be shared" : ""].filter(Boolean).join(" · "))}</span></span></label></li>`).join("") + "</ul>";
    return h;
  }
  function sheetShareOne(s) {
    const f = db.finds.find((y) => y.id === s.id); if (!f || f.lat == null) return bar("Share this spot");
    return bar("Share this spot") + `<div class="card qr-card">${qrSVG(B.mapsLink(f.lat, f.lon, B.findTitle(f)))}<p><b>${esc(B.findTitle(f))}</b></p>
      <p class="soft small">The other person points their phone camera at this code and taps the link. It opens their Maps app with a pin at this plant. It carries the spot and the name only, and works without opening a web page.</p></div>
      <button class="btn" data-act="share-one-notes" type="button">Share it with your notes instead</button>`;
  }
  // What someone sees after scanning a code: the plants in it, each with Maps buttons, and a way to keep them.
  function sheetIncoming(s) {
    const n = s.list.length;
    return bar("Plants shared with you") + `<p>${n === 1 ? "This plant location was" : "These " + n + " plant locations were"} shared with you by QR code. ${n === 1 ? "It is" : "They are"} on this phone only; nothing was sent anywhere.</p>
      <button class="big primary" data-act="incoming-save" type="button">Save ${n === 1 ? "it" : "them"} on this phone</button>
      <p class="soft small">Saving puts ${n === 1 ? "it" : "them"} under Finds on this page, where you can see how far away each plant is and in which direction.</p>` +
      s.list.map((x) => `<div class="card"><p><span class="tag">${esc(x.category)}</span></p>${x.name ? `<p><b>${esc(x.name)}</b></p>` : ""}${x.place ? `<p>📍 ${esc(x.place)}</p>` : ""}${x.note ? `<p>${esc(x.note)}</p>` : ""}
        <p class="small soft">${esc(B.coordText(x.lat, x.lon))}</p>${mapLinks(x.lat, x.lon, x.name || x.category)}</div>`).join("");
  }
  function checkIncoming() {
    const list = B.readShare(location.hash); if (!list) return;
    sheets = sheets.filter((s) => s.type !== "incoming"); openSheet({ type: "incoming", list });
  }
  function clearHash() { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* fine */ } }

  function sheetPhoto(s) { return bar("Photo") + `<img class="full-photo" alt="Photo" data-photo="${esc(s.id)}">`; }

  function startFindDraft(f) {
    fdraft = f ? Object.assign({}, f, { isEdit: true }) : { id: null, category: findCat || "", name: "", date: today(), place: "", lat: null, lon: null, acc: null, note: "", photoIds: [], visits: [] };
    fdraft.photos = fdraft.photoIds.map((id) => ({ id })); fdraft.oldPhotoIds = fdraft.photoIds.slice(); fdraft.touchedDate = !!f; fdraft.locating = false;
    openSheet({ type: "findform" });
    if (!f) locateFind();   // a new find starts by marking where you are standing
  }
  function sheetFindForm() {
    const cats = B.categories(db), places = B.placeNames(db).slice(0, 8);
    return bar(fdraft.isEdit ? "Edit find" : "Save a plant to find again") + `
      <label class="f" for="gCat">Category</label><input type="text" id="gCat" value="${esc(fdraft.category)}" placeholder="Such as Crested saguaros" autocomplete="off">
      ${cats.length ? `<div class="chips">${cats.map((c) => `<button class="chip" data-cat="${esc(c.name)}" aria-pressed="${sameCat(c.name, fdraft.category)}" type="button">${esc(c.name)}</button>`).join("")}</div>` : '<p class="soft small">Your own word for this kind of plant. Next time it will be here to tap.</p>'}
      <label class="f" for="gName">Name for this plant <span class="soft small">(optional)</span></label><input type="text" id="gName" value="${esc(fdraft.name)}" placeholder="Such as Twin crest by the wash" autocomplete="off">
      <label class="f">Where it is</label>
      <div class="row"><button class="btn" data-act="f-locate" type="button" ${fdraft.locating ? "disabled" : ""}>📍 ${fdraft.locating ? "Finding you…" : fdraft.lat != null ? "Update to where I am now" : "Use my location"}</button>
        ${fdraft.lat != null ? '<button class="btn" data-act="f-no-loc" type="button">Clear</button>' : ""}</div>
      <p class="small soft">${fdraft.lat != null ? esc(B.coordText(fdraft.lat, fdraft.lon)) + (fdraft.acc ? " · good to about " + Math.round(fdraft.acc * 3.281) + " feet" : "") : fdraft.locating ? "" : "No spot saved yet. Stand at the plant and tap the button."}</p>
      <label class="f" for="gPlace">Place <span class="soft small">(optional)</span></label><input type="text" id="gPlace" value="${esc(fdraft.place)}" placeholder="Trail, park, road or neighborhood" autocomplete="off">
      ${places.length ? `<div class="chips">${places.map((n) => `<button class="chip" data-fplace="${esc(n)}" type="button">${esc(n)}</button>`).join("")}</div>` : ""}
      <label class="f">Photos</label>
      ${fdraft.photos.length ? `<div class="pgrid">${fdraft.photos.map((ph, i) => `<div class="cell">${ph.id ? `<img alt="Photo ${i + 1}" data-photo="${esc(ph.id)}_t">` : `<img alt="Photo ${i + 1}" data-new="${i}">`}<button class="x" data-drop-photo="${i}" type="button" aria-label="Remove photo ${i + 1}">✕</button></div>`).join("")}</div>` : '<p class="soft small">No photos yet. The whole plant, a close-up, and the view walking up to it all help you find it again.</p>'}
      <div class="row" style="margin-top:8px"><button class="btn" data-act="f-camera" type="button">📷 Take a photo</button><button class="btn" data-act="f-library" type="button">🖼️ Choose a photo</button></div>
      <label class="f" for="gDate">Date found</label><input type="date" id="gDate" value="${esc(fdraft.date)}" max="${today()}">
      <label class="f" for="gNote">Notes</label><textarea id="gNote" placeholder="What makes it interesting, how to spot it, where to park, anything worth remembering">${esc(fdraft.note)}</textarea>
      <button class="big primary" data-act="save-find" type="button">Save</button>`;
  }
  async function locateFind() {
    const d = fdraft; d.locating = true; renderSheet();
    try {
      const pos = await Store.locate();
      if (fdraft === d) { d.lat = pos.lat; d.lon = pos.lon; d.acc = pos.acc || null; if (!d.place) { const near = B.nearestPlace(db, pos.lat, pos.lon); if (near) d.place = near.name; } toast(pos.acc ? "Spot saved, good to about " + Math.round(pos.acc * 3.281) + " feet." : "Spot saved."); }
    } catch (e) { toast(e.message); }
    if (fdraft === d) { d.locating = false; if (sheets.length && sheets[sheets.length - 1].type === "findform") renderSheet(); }
  }
  async function addFindPhoto(capture) {
    const d = fdraft;
    try {
      const ph = await readPhoto(capture); if (!ph || fdraft !== d) return;
      d.photos.push({ id: null, blobs: ph, url: URL.createObjectURL(ph.thumb) });
      const used = [];
      if (!capture && ph.exif.date && ph.exif.date <= today() && !d.touchedDate && !d.isEdit && ph.exif.date !== d.date) { d.date = ph.exif.date; used.push("date"); }
      if (ph.exif.lat != null && d.lat == null && !d.locating) { d.lat = ph.exif.lat; d.lon = ph.exif.lon; d.acc = null; used.push("spot"); }
      if (used.length) toast("Took the " + used.join(" and ") + " from the photo.");
    } catch (e) { alert(e.message); }
    renderSheet();
  }
  function dropFindDraft() { if (fdraft) for (const ph of fdraft.photos) if (ph.url) URL.revokeObjectURL(ph.url); fdraft = null; }
  async function saveFindDraft() {
    const err = B.checkFind(fdraft); if (err) return toast(err);
    if (fdraft.date > today()) return toast("That date is in the future.");
    try {
      const ids = [];
      for (const ph of fdraft.photos) { if (!ph.id) ph.id = await storePhoto(ph.blobs); ids.push(ph.id); }
      const rec = B.saveFind(db, Object.assign({}, fdraft, { photoIds: ids }));
      await Store.saveDB(db);
      for (const old of fdraft.oldPhotoIds) if (!ids.includes(old)) await dropPhoto(old);
      const isNew = !fdraft.isEdit; dropFindDraft();
      sheets = sheets.filter((s) => s.type !== "findform"); if (isNew) sheets.push({ type: "find", id: rec.id });
      toast("Saved."); render();
    } catch (e) { alert("Could not save: " + e.message); }
  }

  function startVisitDraft(findId, v) {
    vdraft = v ? Object.assign({}, v, { isEdit: true }) : { id: null, date: today(), note: "", photoId: null };
    vdraft.findId = findId; vdraft.newPhoto = null; vdraft.previewURL = null; vdraft.removePhoto = false;
    openSheet({ type: "visitform" });
  }
  function sheetVisitForm() {
    const hasPhoto = vdraft.newPhoto || (vdraft.photoId && !vdraft.removePhoto);
    return bar(vdraft.isEdit ? "Edit visit" : "Add a visit") + `
      <label class="f" for="vDate">Date</label><input type="date" id="vDate" value="${esc(vdraft.date)}" max="${today()}">
      <label class="f">Photo</label>
      <div class="photo-box">${vdraft.newPhoto ? '<img id="preview" alt="The photo for this visit">' : hasPhoto ? `<img alt="The photo for this visit" data-photo="${esc(vdraft.photoId)}">` : '<span class="soft">No photo yet</span>'}</div>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="v-camera" type="button">📷 Take a photo</button><button class="btn" data-act="v-library" type="button">🖼️ Choose a photo</button>${hasPhoto ? '<button class="btn" data-act="v-no-photo" type="button">Remove</button>' : ""}</div>
      <label class="f" for="vNote">Notes</label><textarea id="vNote" placeholder="How it looks now: new growth, flowers, damage, anything that changed">${esc(vdraft.note)}</textarea>
      <button class="big primary" data-act="save-visit" type="button">Save</button>`;
  }
  async function addVisitPhoto(capture) {
    const d = vdraft;
    try {
      const ph = await readPhoto(capture); if (!ph || vdraft !== d) return;
      if (d.previewURL) URL.revokeObjectURL(d.previewURL);
      d.newPhoto = ph; d.previewURL = URL.createObjectURL(ph.full); d.removePhoto = false;
    } catch (e) { alert(e.message); }
    renderSheet();
  }
  function dropVisitDraft() { if (vdraft && vdraft.previewURL) URL.revokeObjectURL(vdraft.previewURL); vdraft = null; }
  async function saveVisitDraft() {
    if (!B.validDate(vdraft.date)) return toast("Pick the date of the visit.");
    if (vdraft.date > today()) return toast("That date is in the future.");
    const keeps = vdraft.photoId && !vdraft.removePhoto && !vdraft.newPhoto;
    if (!vdraft.note.trim() && !vdraft.newPhoto && !keeps) return toast("Add a note or a photo for this visit.");
    try {
      const old = vdraft.photoId;
      if (vdraft.newPhoto) vdraft.photoId = await storePhoto(vdraft.newPhoto); else if (vdraft.removePhoto) vdraft.photoId = null;
      B.saveVisit(db, vdraft.findId, vdraft);
      await Store.saveDB(db);
      if (old && old !== vdraft.photoId) await dropPhoto(old);
      dropVisitDraft(); sheets = sheets.filter((s) => s.type !== "visitform");
      toast("Visit saved."); render();
    } catch (e) { alert("Could not save: " + e.message); }
  }

  // ---------- photos ----------
  function pickFile(accept, capture) {
    return new Promise((resolve) => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = accept; if (capture) inp.setAttribute("capture", "environment");
      inp.style.cssText = "position:fixed;left:-999px;opacity:0"; document.body.appendChild(inp);
      inp.addEventListener("change", () => { resolve(inp.files && inp.files[0] ? inp.files[0] : null); inp.remove(); });
      inp.addEventListener("cancel", () => { resolve(null); inp.remove(); });
      inp.click();
    });
  }
  function loadImage(file) {
    return new Promise((resolve, reject) => { const url = URL.createObjectURL(file), img = new Image(); img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); }; img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file isn't a photo this app can open.")); }; img.src = url; });
  }
  function shrink(img, maxSide, quality) {
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not save the photo."))), "image/jpeg", quality));
  }
  // Lets you take or choose a photo and shrinks it: 1600 pixels to keep, 320 for lists. Nothing if you cancel.
  async function readPhoto(capture) {
    const file = await pickFile("image/*", capture); if (!file) return null;
    const exif = B.parseExif(await file.slice(0, 262144).arrayBuffer()), img = await loadImage(file);
    return { full: await shrink(img, 1600, 0.82), thumb: await shrink(img, 320, 0.75), exif };
  }
  async function storePhoto(ph) {
    const id = B.newId("p").replace(/[^A-Za-z0-9_-]/g, "");
    await Store.putPhoto(id, ph.full); await Store.putPhoto(id + "_t", ph.thumb);
    return id;
  }
  async function dropPhoto(id) { await Store.deletePhoto(id).catch(() => {}); await Store.deletePhoto(id + "_t").catch(() => {}); }
  async function takePhoto(capture) {
    try {
      const ph = await readPhoto(capture); if (!ph) return;
      const exif = ph.exif;
      draft.newPhoto = { full: ph.full, thumb: ph.thumb };
      if (draft.previewURL) URL.revokeObjectURL(draft.previewURL);
      draft.previewURL = URL.createObjectURL(draft.newPhoto.full); draft.removePhoto = false;
      const used = [];
      if (exif.date && exif.date <= today() && !draft.touchedDate && exif.date !== draft.date) { draft.date = exif.date; used.push("date"); }
      if (exif.lat != null && draft.lat == null) { setPosition(exif.lat, exif.lon); used.push("place"); }
      if (used.length) toast("Took the " + used.join(" and ") + " from the photo.");
    } catch (e) { alert(e.message); }
    renderSheet();
  }
  function setPosition(lat, lon) {
    draft.lat = lat; draft.lon = lon;
    if (!draft.place) { const near = B.nearestPlace(db, lat, lon); if (near) draft.place = near.name; }
  }

  // ---------- backup ----------
  const toB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = () => rej(new Error("Could not read a photo")); r.readAsDataURL(blob); });
  function fromB64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: "image/jpeg" }); }
  const photoIds = (d) => d.sightings.filter((s) => s.photoId).map((s) => s.photoId).concat(d.finds.flatMap(B.findPhotoIds)).flatMap((id) => [id, id + "_t"]);
  async function backup() {
    const out = B.cleanDB(db); out.sightings = out.sightings.filter((s) => !s.sample);
    if (!out.sightings.length && !out.finds.length) return toast("Nothing to back up yet.");
    toast("Making the backup…");
    const photos = {};
    for (const id of photoIds(out)) { const b = await Store.photoBlob(id); if (b) photos[id] = await toB64(b); }
    const file = new Blob([JSON.stringify({ app: "desert-bloom", version: 1, exported: today(), db: out, photos })], { type: "application/json" });
    await Store.share("Desert Bloom backup " + today() + ".json", file);
  }
  async function restore() {
    const file = await pickFile(".json,application/json"); if (!file) return;
    let data; try { data = JSON.parse(await file.text()); } catch (e) { return alert("That file isn't a Desert Bloom backup."); }
    if (!data || data.app !== "desert-bloom" || !data.db) return alert("That file isn't a Desert Bloom backup.");
    const next = B.cleanDB(data.db), n = next.sightings.length, nf = next.finds.length;
    if (!confirm(`Replace everything in this app with the backup from ${B.longDate(data.exported) || "that file"} (${n} sighting${n === 1 ? "" : "s"}, ${nf} saved plant${nf === 1 ? "" : "s"})? What is in the app now will be removed.`)) return;
    try {
      for (const id of photoIds(db)) await Store.deletePhoto(id).catch(() => {});
      for (const id of photoIds(next)) if (data.photos && data.photos[id]) await Store.putPhoto(id, fromB64(data.photos[id]));
      db = next; here = null; findCat = ""; await Store.saveDB(db); toast("Backup restored."); render();
    } catch (e) { alert("The restore stopped: " + e.message); }
  }

  // ---------- actions ----------
  async function saveDraft() {
    const err = B.checkSighting(db, draft); if (err) return toast(err);
    if (draft.date > today()) return toast("That date is in the future.");
    try {
      const old = draft.photoId;
      if (draft.newPhoto) {
        const id = B.newId("p").replace(/[^A-Za-z0-9_-]/g, "");
        await Store.putPhoto(id, draft.newPhoto.full); await Store.putPhoto(id + "_t", draft.newPhoto.thumb);
        draft.photoId = id;
      } else if (draft.removePhoto) draft.photoId = null;
      if (old && old !== draft.photoId) { await Store.deletePhoto(old).catch(() => {}); await Store.deletePhoto(old + "_t").catch(() => {}); }
      const rec = B.saveSighting(db, draft);
      await Store.saveDB(db);
      if (draft.previewURL) URL.revokeObjectURL(draft.previewURL);
      const c = B.plantCalendar(db, rec.plantId), firstThisYear = c.years.find((y) => y.year === B.parts(rec.date).y).count === 1;
      draft = null; sheets = sheets.filter((s) => s.type !== "form" && s.type !== "picker");
      toast(firstThisYear && rec.stage !== "bud" ? "Saved. First " + c.plant.name.toLowerCase() + " of " + B.parts(rec.date).y + "." : "Saved.");
      render();
    } catch (e) { alert("Could not save: " + e.message); }
  }
  async function act(name, el) {
    const top = sheets[sheets.length - 1];
    switch (name) {
      case "new": return startDraft(null);
      case "log-plant": return startDraft(null, el.dataset.id);
      case "edit": return startDraft(db.sightings.find((s) => s.id === el.dataset.id));
      case "back":
        if (top && top.type === "incoming") clearHash();
        if (top && top.type === "form") { if (draft && draft.previewURL) URL.revokeObjectURL(draft.previewURL); draft = null; }
        if (top && top.type === "findform") dropFindDraft();
        if (top && top.type === "visitform") dropVisitDraft();
        return closeSheet();
      case "new-find": return startFindDraft(null);
      case "edit-find": return startFindDraft(db.finds.find((f) => f.id === top.id));
      case "f-locate": return locateFind();
      case "f-no-loc": fdraft.lat = fdraft.lon = fdraft.acc = null; return renderSheet();
      case "f-camera": return addFindPhoto(true);
      case "f-library": return addFindPhoto(false);
      case "save-find": return saveFindDraft();
      case "delete-find": {
        const f = db.finds.find((x) => x.id === top.id); if (!f) return;
        const n = B.findPhotoIds(f).length;
        if (!confirm(`Delete ${B.findTitle(f)}${n ? ` and its ${n} photo${n === 1 ? "" : "s"}` : ""}${f.visits.length ? ", with its visits" : ""}? This can't be undone.`)) return;
        B.removeFind(db, f.id);
        for (const id of B.findPhotoIds(f)) await dropPhoto(id);
        await save(); toast("Deleted."); return closeSheet();
      }
      case "near": case "away": {
        if (top) { top.locating = true; renderSheet(); }
        try { here = await Store.locate(); } catch (e) { toast(e.message); }
        if (top) top.locating = false;
        return render();
      }
      case "near-off": here = null; return render();
      case "share-open": return openSheet({ type: "share", ids: B.listFinds(db, findCat, null).map((x) => x.find).filter((f) => f.lat != null).map((f) => f.id) });
      case "share-all": top.ids = db.finds.filter((f) => f.lat != null).map((f) => f.id); return renderSheet();
      case "share-none": top.ids = []; return renderSheet();
      case "share-one": return openSheet({ type: "shareone", id: top.id });
      case "share-one-notes": sheets.pop(); return openSheet({ type: "share", ids: [top.id] });
      case "incoming-save": {
        const r = B.importFinds(db, top.list); await save(); clearHash();
        sheets = []; tab = "finds"; findCat = "";
        toast(r.added ? `Saved ${r.added} plant${r.added === 1 ? "" : "s"}${r.skipped ? "; " + r.skipped + " you already had" : ""}.` : "You already had these.");
        return render();
      }
      case "new-visit": return startVisitDraft(top.id, null);
      case "edit-visit": return startVisitDraft(top.id, db.finds.find((f) => f.id === top.id).visits.find((v) => v.id === el.dataset.id));
      case "delete-visit": {
        const f = db.finds.find((x) => x.id === top.id), v = f && f.visits.find((x) => x.id === el.dataset.id); if (!v) return;
        if (!confirm(`Delete the visit from ${B.longDate(v.date)}${v.photoId ? " and its photo" : ""}? This can't be undone.`)) return;
        B.removeVisit(db, f.id, v.id);
        if (v.photoId) await dropPhoto(v.photoId);
        await save(); toast("Deleted."); return render();
      }
      case "v-camera": return addVisitPhoto(true);
      case "v-library": return addVisitPhoto(false);
      case "v-no-photo": vdraft.newPhoto = null; vdraft.removePhoto = true; return renderSheet();
      case "save-visit": return saveVisitDraft();
      case "finds-csv": if (!db.finds.length) return toast("No finds saved yet."); return Store.share("Desert Bloom finds " + today() + ".csv", new Blob([B.findsCsv(db)], { type: "text/csv" })).catch((e) => alert(e.message));
      case "camera": return takePhoto(true);
      case "library": return takePhoto(false);
      case "no-photo": draft.newPhoto = null; draft.removePhoto = true; return renderSheet();
      case "pick-plant": openSheet({ type: "picker" }); return;
      case "add-typed": return openSheet({ type: "newplant", name: $("#pickSearch").value.trim(), forDraft: true });
      case "add-plant": return openSheet({ type: "newplant", name: plantQuery.trim() });
      case "save-plant": {
        try { const p = B.addPlant(db, $("#npName").value, top.color || "yellow"); await save(); sheets.pop(); if (top.forDraft) { draft.plantId = p.id; sheets = sheets.filter((s) => s.type !== "picker"); } else sheets.push({ type: "plant", id: p.id }); render(); }
        catch (e) { toast(e.message); }
        return;
      }
      case "remove-plant": db.plants = db.plants.filter((p) => p.id !== el.dataset.id); await save(); return closeSheet();
      case "locate": {
        draft.locating = true; renderSheet();
        try { const pos = await Store.locate(); if (draft) { draft.lat = null; setPosition(pos.lat, pos.lon); toast(pos.acc ? "Location saved, good to about " + Math.round(pos.acc * 3.281) + " feet." : "Location saved."); } }
        catch (e) { toast(e.message); }
        if (draft) { draft.locating = false; if (sheets.length && sheets[sheets.length - 1].type === "form") renderSheet(); }
        return;
      }
      case "no-loc": draft.lat = draft.lon = null; return renderSheet();
      case "save": return saveDraft();
      case "delete": {
        const s = db.sightings.find((x) => x.id === el.dataset.id); if (!s) return;
        if (!confirm(`Delete this sighting of ${B.plantById(db, s.plantId).name} from ${B.longDate(s.date)}${s.photoId ? " and its photo" : ""}? This can't be undone.`)) return;
        B.removeSighting(db, s.id);
        if (s.photoId) { await Store.deletePhoto(s.photoId).catch(() => {}); await Store.deletePhoto(s.photoId + "_t").catch(() => {}); }
        await save(); toast("Deleted."); return closeSheet();
      }
      case "show-all": showAll = true; return render();
      case "samples-on": db.sightings = db.sightings.filter((s) => !s.sample).concat(B.sampleSightings(today())); await save(); toast("Sample sightings added. Look at the Calendar tab."); return render();
      case "samples-off": db.sightings = db.sightings.filter((s) => !s.sample); await save(); sheets = []; toast("Samples removed."); return render();
      case "backup": try { await backup(); } catch (e) { alert("The backup stopped: " + e.message); } return;
      case "restore": return restore();
      case "csv": if (!realCount()) return toast("Nothing in the log yet."); return Store.share("Desert Bloom log " + today() + ".csv", new Blob([B.csv(db)], { type: "text/csv" })).catch((e) => alert(e.message));
    }
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("button, a"); if (!el || el.tagName === "A") return;
    if (el.dataset.tab) { tab = el.dataset.tab; sheets = []; draft = null; dropFindDraft(); dropVisitDraft(); window.scrollTo(0, 0); return render(); }
    if (el.dataset.openFind) return openSheet({ type: "find", id: el.dataset.openFind });
    if (el.dataset.openPhoto) return openSheet({ type: "photo", id: el.dataset.openPhoto });
    if (el.dataset.filterCat != null) { findCat = el.dataset.filterCat; return render(); }
    if (el.dataset.cat) { fdraft.category = el.dataset.cat; return renderSheet(); }
    if (el.dataset.fplace) { fdraft.place = el.dataset.fplace; return renderSheet(); }
    if (el.dataset.dropPhoto) { const gone = fdraft.photos.splice(+el.dataset.dropPhoto, 1)[0]; if (gone && gone.url) URL.revokeObjectURL(gone.url); return renderSheet(); }
    if (el.dataset.act) return void act(el.dataset.act, el);
    if (el.dataset.openPlant) return openSheet({ type: "plant", id: el.dataset.openPlant });
    if (el.dataset.openSighting) return openSheet({ type: "sighting", id: el.dataset.openSighting });
    if (el.dataset.stage) { draft.stage = el.dataset.stage; return renderSheet(); }
    if (el.dataset.place) { draft.place = el.dataset.place; return renderSheet(); }
    if (el.dataset.color) { sheets[sheets.length - 1].color = el.dataset.color; sheets[sheets.length - 1].name = $("#npName").value; return renderSheet(); }
    if (el.dataset.choose) { draft.plantId = el.dataset.choose; sheets.pop(); return renderSheet(); }
  });
  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (t.id === "fDate") { draft.date = t.value; draft.touchedDate = true; }
    else if (t.id === "fPlace") draft.place = t.value;
    else if (t.id === "fNote") draft.note = t.value;
    else if (t.id === "gCat") fdraft.category = t.value;
    else if (t.id === "gName") fdraft.name = t.value;
    else if (t.id === "gDate") { fdraft.date = t.value; fdraft.touchedDate = true; }
    else if (t.id === "gPlace") fdraft.place = t.value;
    else if (t.id === "gNote") fdraft.note = t.value;
    else if (t.id === "vDate") vdraft.date = t.value;
    else if (t.id === "vNote") vdraft.note = t.value;
    else if (t.id === "pickSearch") $("#pickList").innerHTML = pickerListHTML(t.value);
    else if (t.id === "plantSearch") { plantQuery = t.value; $("#plantList").innerHTML = plantListHTML(); }
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.dataset && ev.target.dataset.shareId) {
      const s = sheets[sheets.length - 1], id = ev.target.dataset.shareId;
      s.ids = ev.target.checked ? s.ids.concat(id) : s.ids.filter((x) => x !== id);
      return renderSheet();
    }
    if (ev.target.dataset && ev.target.dataset.act === "toggle-guide") { db.settings.showGuide = ev.target.checked; save(); render(); }
  });

  // ---------- start ----------
  (async function start() {
    try { db = B.cleanDB(await Store.loadDB()); } catch (e) { alert("Could not open your log: " + e.message); }
    if (window.__bloomDemo && !db.sightings.length) db.sightings = B.sampleSightings(today());
    if (window.__bloomDemo && !db.finds.length) { db.finds = B.sampleFinds(today()); here = B.SAMPLE_HERE; }   // screenshot test only
    if (Store.persist) Store.persist();
    render();
    checkIncoming(); window.addEventListener("hashchange", checkIncoming);
    if (Store.kind === "web" && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  })();
})();
