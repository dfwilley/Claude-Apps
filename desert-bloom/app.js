// Sonora Blooms: the screens. The rules are in core.js; where things are kept is in store.js.
(function () {
  "use strict";
  const B = window.Bloom, Store = window.BloomStore;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const app = $("#app"), sheetEl = $("#sheet"), toastEl = $("#toast");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => B.ymd(new Date());

  let db = B.emptyDB(), tab = "finds", sheets = [], draft = null, showAll = false, plantQuery = "";
  // Finds: the category being shown, where you were standing when you last asked, and the forms being filled in.
  let findCat = "", findBy = "", here = null, fdraft = null, vdraft = null;
  // Sharing: which list the Finds tab shows ("mine" or "all"), and the shared list as last fetched.
  let findView = "mine", remote = null, remoteBusy = false, remoteErr = "", syncing = false;
  // When the shared list was fetched, the small pictures kept for reading it with no signal, and a note while copying many.
  let remoteAt = 0, thumbs = new Set(), caching = false, copyNote = "";
  let fresh = [], freshIds = new Set(), lastCheck = 0, changed = [];   // new shared plants not yet offered, the ones to mark "new" this session, and when the list was last checked
  const refused = {};   // find id -> why the sharing service would not take it (until the next try)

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
  // A photo of a plant: one of yours (kept on this device) or one on the sharing service (a name with dots in it).
  const isRemote = (id) => String(id).includes(".");
  // A shared photo comes over the internet; if that fails and its small copy was kept, the small copy is shown.
  const photoAttr = (id, small) => (isRemote(id) ? `src="${esc(B.photoLink(id + (small ? "_t" : "")))}" loading="lazy"${thumbs.has(B.cacheName(id)) ? ` data-fallback="${esc(B.cacheName(id))}"` : ""}` : `data-photo="${esc(id + (small ? "_t" : ""))}"`);
  document.addEventListener("error", (ev) => {
    const img = ev.target; if (!img || img.tagName !== "IMG" || !img.dataset.fallback) return;
    const name = img.dataset.fallback; img.removeAttribute("data-fallback");
    Store.photoURL(name).then((u) => { if (u) img.src = u; }).catch(() => {});
  }, true);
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
  function render() { redraw(); }
  function redraw() {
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
      <span class="name">${esc(B.findTitle(f))}${f.visits.length ? ` <span class="tag">${f.visits.length} visit${f.visits.length === 1 ? "" : "s"}</span>` : ""}${f.shared ? ' <span class="tag">shared</span>' : ""}${dueNow(f) ? ' <span class="tag">⏰ due for a look</span>' : ""}</span><span class="sub">${esc(sub)}</span></span></button></li>`;
  }
  // The two views kept on the device say so, and the shared list says it is on the internet.
  const viewSwitch = () => `<div class="chips switch"><button class="chip" data-find-view="mine" aria-pressed="${findView === "mine"}" type="button"><span>My finds<small>📱 This device</small></span></button>${db.finds.some((f) => !B.isMine(db, f)) ? `<button class="chip" data-find-view="copied" aria-pressed="${findView === "copied"}" type="button"><span>Other people's<small>📱 This device</small></span></button>` : ""}<button class="chip" data-find-view="all" aria-pressed="${findView === "all"}" type="button"><span>Shared by everyone<small>☁️ Internet</small></span></button></div>`;
  // My finds holds the plants found by the person named under More, whichever device they were entered on; the rest
  // of the plants kept here have their own view.
  const findsShown = () => { const others = findView === "copied"; return Object.assign({}, db, { finds: db.finds.filter((f) => !B.isMine(db, f) === others) }); };
  function remoteItem(x) {
    const f = x.find, ph = f.photoIds[0], mine = f.owner && f.owner === db.share.id;
    const sub = [x.miles != null ? B.awayText(here.lat, here.lon, f.lat, f.lon) : "", f.name ? f.category : "", f.place, mine ? "" : f.by ? "from " + f.by : ""].filter(Boolean).join(" · ");
    return `<li><button class="item" data-open-remote="${esc(f.id)}" type="button">${ph ? `<img class="thumb" alt="" ${photoAttr(ph, true)}>` : '<span class="thumb sw">🌵</span>'}<span class="body">
      <span class="name">${esc(B.findTitle(f))}${mine ? ' <span class="tag">yours</span>' : ""}${freshIds.has(f.id) ? ' <span class="tag peak">new</span>' : ""}</span><span class="sub">${esc(sub)}</span></span></button></li>`;
  }
  // The notice on the Finds tab when plants have been shared since the user was last told.
  // The notice when the person who shared a plant has changed it since the user copied it.
  function changedCard() {
    const list = remote ? B.changedCopies(db, remote) : []; if (!changed.length || !list.length) return "";
    const n = list.length;
    return `<div class="card"><h2>🔄 ${n === 1 ? "A plant you copied has" : n + " plants you copied have"} been changed</h2>
      <ul class="small">${list.slice(0, 4).map((c) => `<li>${esc(B.findTitle(c.copy))} <span class="soft">${c.moved ? (c.miles != null ? "the spot moved " + esc(B.distanceText(c.miles)) : "it now has a spot") : "details changed"}${c.remote.by ? ", by " + esc(c.remote.by) : ""}</span></li>`).join("")}${n > 4 ? `<li>and ${n - 4} more</li>` : ""}</ul>
      <p>Bring your ${n === 1 ? "copy" : "copies"} up to date?</p>
      <div class="row"><button class="btn primary" data-act="copies-update" type="button">⬇ Update ${n === 1 ? "my copy" : "all " + n}</button><button class="btn" data-act="copies-skip" type="button">Not now</button></div>
      <p class="soft small">This brings in the new spot, name, place and photos. Visits, photos and notes you added yourself are kept.</p></div>`;
  }
  function freshCard() {
    if (copyNote) return `<div class="card"><p><b>${esc(copyNote)}</b></p></div>`;
    return changedCard() + newCard();
  }
  function newCard() {
    const list = B.newShared(db, fresh); if (!list.length) return "";
    const n = list.length, names = list.slice(0, 4).map((f) => esc(B.findTitle(f)) + (f.by ? " <span class=\"soft\">from " + esc(f.by) + "</span>" : ""));
    return `<div class="card"><h2>🌱 ${n} new plant${n === 1 ? " has" : "s have"} been shared</h2>
      <ul class="small">${names.map((t) => `<li>${t}</li>`).join("")}${n > 4 ? `<li>and ${n - 4} more</li>` : ""}</ul>
      <p>Copy ${n === 1 ? "it" : "them"} into your Finds?</p>
      <div class="row"><button class="btn primary" data-act="fresh-keep" type="button">⬇ Copy ${n === 1 ? "it" : "all " + n}</button><button class="btn" data-act="fresh-look" type="button">Look first</button><button class="btn" data-act="fresh-skip" type="button">Not now</button></div>
      <p class="soft small">Copying fetches the photos, so it uses your data connection. Plants you leave stay under Shared by everyone.</p></div>`;
  }
  // The list every app user can see. It is fetched when you open it, when you tap Refresh, and (once you have
  // agreed to the sharing rules) quietly when the app opens, to look for new plants; it needs a signal.
  function viewShared() {
    let h = viewSwitch();
    if (!db.share.agreed) return h + `<div class="card"><h2>Plants shared by everyone</h2><p>People who use Sonora Blooms can share plants worth seeing: the spot, photos and notes. You can look through them, see how far away each one is, and copy any of them into your own Finds.</p>
      <p class="soft small">Looking at the list sends nothing about you. It needs a signal. After this, the app also looks for newly shared plants each time it opens and tells you; you can switch that off under More.</p><button class="big primary" data-act="rules-browse" type="button">See the shared plants</button></div>`;
    if (!remote) return h + `<div class="card"><h2>Plants shared by everyone</h2><p>${remoteBusy ? "Fetching the list…" : esc(remoteErr || "Not fetched yet.")}</p>${remoteBusy ? "" : '<button class="btn" data-act="remote-load" type="button">Try again</button>'}</div>`;
    const cats = B.remoteCategories(remote, db.share.hidden);
    if (findCat && !cats.some((c) => sameCat(c.name, findCat))) findCat = "";
    const list = B.listRemote(remote, findCat, here, db.share.hidden);
    h += `<div class="card"><h2>Shared by everyone <span class="soft small">(${B.listRemote(remote, "", null, db.share.hidden).length})</span></h2>
      <p class="soft small">☁️ This list is on the internet and needs a signal to bring up to date. A plant you already have opens your own copy on this device.</p>
      <div class="chips"><button class="chip" data-filter-cat="" aria-pressed="${!findCat}" type="button">All</button>${cats.map((c) => `<button class="chip" data-filter-cat="${esc(c.name)}" aria-pressed="${sameCat(c.name, findCat)}" type="button">${esc(c.name)} (${c.count})</button>`).join("")}</div>
      <div class="row"><button class="btn" data-act="near" type="button">📍 ${here ? "Update where I am" : "Nearest to me first"}</button>${here ? '<button class="btn" data-act="near-off" type="button">Sort by category</button>' : ""}<button class="btn" data-act="remote-load" type="button" ${remoteBusy ? "disabled" : ""}>${remoteBusy ? "Fetching…" : "↻ Refresh"}</button></div>
      ${remoteErr ? `<p class="soft small">${esc(remoteErr)} Showing the list saved on this device${remoteAt ? " on " + esc(B.longDate(B.ymd(new Date(remoteAt)))) : ""}.</p>` : ""}`;
    const can = B.copyable(db, list.map((x) => x.find));
    if (copyNote) h += `<p><b>${esc(copyNote)}</b></p>`;
    else if (can.length > 1) h += `<div class="row"><button class="btn" data-act="remote-keep-all" type="button">⬇ Copy ${can.length === list.length ? "all " + can.length : "the " + can.length + " I don't have"} into my Finds</button></div>`;
    if (!list.length) h += `<p>${remote.length ? "Nothing to show here." : "Nobody has shared a plant yet."}</p>`;
    else if (here || findCat) h += `<ul class="list">${list.map(remoteItem).join("")}</ul>`;
    else for (const c of cats) h += `<h3>${esc(c.name)}</h3><ul class="list">${list.filter((x) => sameCat(x.find.category, c.name)).map(remoteItem).join("")}</ul>`;
    return h + `<p class="soft small">This list is fetched each time the app opens and kept on the device, so you can read it with no signal. With no signal only the small picture beside each plant shows; copy a plant into your Finds to keep all its photos.</p>
      <p class="soft small">${db.share.auto === "on" ? "Every plant you save under My finds is shared here by itself. You can switch that off under More." : "To share one of yours, open it under My finds and tap Share with everyone."}</p></div>`;
  }
  function viewFinds() {
    if (findView === "all") return viewShared();
    if (findView === "copied" && !db.finds.some((f) => !B.isMine(db, f))) findView = "mine";
    const shown = findsShown(), cats = B.categories(shown);
    if (findCat && !cats.some((c) => sameCat(c.name, findCat))) findCat = "";
    let h = freshCard() + `<button class="big primary" data-act="new-find" type="button">＋ Log a plant</button>` + viewSwitch();
    if (!db.share.name && db.finds.some((f) => f.from || f.foundBy)) h += `<p class="soft small">My finds goes by your name. Enter it under More (Name shown with your shared plants) and the plants found by you show here on every device you use.</p>`;
    if (Store.map && db.finds.some((f) => f.lat != null)) h += `<button class="btn" data-act="finds-map" type="button" style="margin-bottom:10px">🗺️ Map of my finds</button>`;
    if (!shown.finds.length) {
      return h + `<div class="card"><h2>Plants worth going back to</h2><p>Some plants are worth a second visit: a crested saguaro, a giant ironwood, the one cereus you know about. Save the spot here and the app will lead you back.</p>
        <p>Stand at the plant and tap the button above. The device marks where you are; you choose a category of your own (such as <b>Crested saguaros</b>) and add photos and notes. Each time you go back you can add a visit with a new photo.</p></div>`;
    }
    const who = B.finders(shown);
    if (findBy && !who.some((c) => sameCat(c.name, findBy))) findBy = "";
    const list = B.listFinds(shown, findCat, here, findBy);
    h += `<div class="card"><h2>${findView === "copied" ? "Other people's finds" : "My finds"} <span class="soft small">(${shown.finds.length})</span></h2>
      <p class="soft small">📱 ${findView === "copied" ? "Plants found by other people that are stored on this device. They" : "Stored on this device. These"} work with no signal, and you can add visits and reminders.</p>
      <div class="chips"><button class="chip" data-filter-cat="" aria-pressed="${!findCat}" type="button">All</button>${cats.map((c) => `<button class="chip" data-filter-cat="${esc(c.name)}" aria-pressed="${sameCat(c.name, findCat)}" type="button">${esc(c.name)} (${c.count})</button>`).join("")}</div>
      ${who.length ? `<div class="chips"><span class="soft small" style="align-self:center">Found by</span><button class="chip" data-filter-by="" aria-pressed="${!findBy}" type="button">Anyone</button>${who.map((c) => `<button class="chip" data-filter-by="${esc(c.name)}" aria-pressed="${sameCat(c.name, findBy)}" type="button">${esc(c.name)} (${c.count})</button>`).join("")}</div>` : ""}
      <div class="row"><button class="btn" data-act="near" type="button">📍 ${here ? "Update where I am" : "Nearest to me first"}</button>${here ? '<button class="btn" data-act="near-off" type="button">Sort by category</button>' : ""}<button class="btn" data-act="share-open" type="button">▦ Share by QR code or link</button></div>
      ${here ? '<p class="soft small">Nearest first, with the distance and direction from where you were standing when you tapped the button.</p>' : ""}`;
    if (!list.length) h += `<p class="soft">No plants${findBy ? " found by " + esc(findBy) : ""}${findCat ? " in " + esc(findCat) : ""}.</p>`;
    else if (here || findCat) h += `<ul class="list">${list.map(findItem).join("")}</ul>`;
    else for (const c of cats) { const part = list.filter((x) => sameCat(x.find.category, c.name)); if (part.length) h += `<h3>${esc(c.name)}</h3><ul class="list">${part.map(findItem).join("")}</ul>`; }
    return h + "</div>";
  }

  function viewMore() {
    const n = realCount(), plants = new Set(db.sightings.filter((s) => !s.sample).map((s) => s.plantId)).size, photos = db.sightings.filter((s) => s.photoId).length;
    const nf = db.finds.length, nc = B.categories(db).length;
    return `<div class="card"><h2>Your log</h2><p>${n} sighting${n === 1 ? "" : "s"} of ${plants} plant${plants === 1 ? "" : "s"}, ${photos} with a photo.</p>
        <p>${nf} plant${nf === 1 ? "" : "s"} saved to find again${nf ? `, in ${nc} categor${nc === 1 ? "y" : "ies"}` : ""}.</p>
        <p class="soft small">Everything is kept on this device only, except the plants you choose to share.</p></div>
      <div class="card"><h2>Sharing</h2>${sharingSummary()}</div>
      <div class="card"><h2>Backup</h2><p class="soft small">A backup is one file with every sighting, every saved plant and all the photos. Save one now and then, to Files, iCloud Drive or Dropbox, in case the phone is lost or replaced.</p>
        <div class="row"><button class="btn" data-act="backup" type="button">Save a backup file</button><button class="btn" data-act="restore" type="button">Restore from a backup</button></div>
        <h3>Spreadsheet</h3><p class="soft small">The log as a CSV file (a plain table that opens in Excel): date, plant, stage, place, coordinates and notes.</p>
        <div class="row"><button class="btn" data-act="csv" type="button">Save the log for Excel</button><button class="btn" data-act="finds-csv" type="button">Save the finds for Excel</button></div></div>
      <div class="card"><h2>Sample sightings</h2><p class="soft small">Made-up sightings over three years, to show what the calendar looks like once it fills in. They are marked "sample" and are never put in a backup or the spreadsheet.</p>
        <button class="btn" data-act="${hasSamples() ? "samples-off" : "samples-on"}" type="button">${hasSamples() ? "Remove the samples" : "Show sample sightings"}</button></div>
      <div class="card web-only"><h2>Put it on your Home Screen</h2><p class="soft small">In Safari, tap Share, then Add to Home Screen. It then opens like an app and works with no signal.</p></div>
      <div class="card"><h2>About</h2><p>Sonora Blooms ${esc(B.VERSION)}${window.__bloomBuild ? " (build " + esc(String(window.__bloomBuild)) + ")" : ""} · <a href="privacy.html">Privacy policy</a></p>
        <p><b>New in version ${esc(B.VERSION)}</b></p><ul class="small">${B.WHATS_NEW.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <p class="soft small">The starter list of ${B.GUIDE.length} plants and their usual seasons is a general guide for the Tucson area, drawn from:</p>
        <ul class="small">${B.SOURCES.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("")}</ul>
        <p class="small">The starter plants' pictures come from Wikimedia Commons. Each one's photographer and licence are shown under the picture on that plant's page.</p>
        <p class="soft small">The QR codes are drawn with QR Code Generator by Kazuhiko Arase (MIT license). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.</p>
        <p class="soft small">Bloom times shift with rain and temperature, which is the reason to keep your own log. Please leave plants and flowers where they are; some, like the night-blooming cereus, are protected.</p></div>`;
  }

  function sharingSummary() {
    const n = db.finds.filter((f) => f.shared).length, waiting = db.finds.filter((f) => f.shared && !f.shared.sent).length + db.share.gone.length, hid = db.share.hidden.length;
    if (!db.share.agreed) return `<p class="soft small">Nothing is shared. A plant under Finds can be shared with everyone who uses the app, or sent to one person by QR code or link; it leaves this device only if you share it.</p>
      <button class="btn" data-act="share-setup" type="button">Set up sharing</button>`;
    return `<p>${n} of your plants ${n === 1 ? "is" : "are"} on the list everyone can see${waiting ? `; ${waiting} change${waiting === 1 ? " is" : "s are"} waiting for a signal` : ""}.</p>
      <label class="f" for="shName2">Name shown with your shared plants <span class="soft small">(optional; My finds lists the plants found by this name)</span></label><input type="text" id="shName2" maxlength="30" value="${esc(db.share.name)}" placeholder="Such as a first name or trail name" autocomplete="off">
      <label class="row" style="margin-top:8px"><input type="checkbox" data-act="toggle-auto" ${db.share.auto === "on" ? "checked" : ""} style="width:22px;height:22px"> <span>Share every find automatically</span></label>
      <p class="soft small">${db.share.auto === "on" ? "Each plant you save under Finds that has a spot goes on the shared list by itself. Plants you copied from other people, and ones you took back with Stop sharing, do not." : "Off: a plant is shared only when you tap Share with everyone on it."}</p>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="name-save" type="button">Save the name</button>${waiting ? '<button class="btn" data-act="sync-now" type="button">Send the waiting changes</button>' : ""}${hid ? `<button class="btn" data-act="unhide" type="button">Show the ${hid} ${hid === 1 ? "person" : "people"} I hid again</button>` : ""}</div>
      <label class="row" style="margin-top:10px"><input type="checkbox" data-act="toggle-notify" ${db.share.notify ? "checked" : ""} style="width:22px;height:22px"> <span>Tell me when new plants have been shared</span></label>
      <p class="soft small">When this is on, the app fetches the shared list each time it opens, and also tells you when a plant you copied has been changed. That sends nothing about you.</p>
      <label class="row" style="margin-top:10px"><input type="checkbox" data-act="toggle-autocopy" ${db.share.autoCopy ? "checked" : ""} style="width:22px;height:22px"> <span>Copy new shared plants into my Finds automatically</span></label>
      <p class="soft small">${db.share.autoCopy ? "Each time the app opens with a signal, plants other people have newly shared are copied into your Finds with their photos, without asking." : "Off: the app asks before copying new shared plants."} Copying uses your data connection.</p>
      <p class="soft small">To take a plant off the shared list, open it under Finds and tap Stop sharing. <a href="privacy.html">What sharing sends, and how to have it removed</a>.</p>`;
  }

  // ---------- sheets (full-screen pages that slide over the tabs) ----------
  function openSheet(s) { sheets.push(s); renderSheet(); sheetEl.scrollTop = 0; }
  function closeSheet() { sheets.pop(); render(); }
  function renderSheet() {
    const s = sheets[sheets.length - 1];
    sheetEl.hidden = !s; document.body.style.overflow = s ? "hidden" : "";
    if (!s) { sheetEl.innerHTML = ""; return; }
    sheetEl.innerHTML = '<div class="in">' + { form: sheetForm, picker: sheetPicker, plant: sheetPlant, sighting: sheetSighting, newplant: sheetNewPlant, share: sheetShare, shareone: sheetShareOne, incoming: sheetIncoming, rules: sheetRules, remote: sheetRemote, find: sheetFind, findform: sheetFindForm, visitform: sheetVisitForm, photo: sheetPhoto }[s.type](s) + "</div>";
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
    const p = draft.plantId ? B.plantById(db, draft.plantId) : null;   // earlier place names are not offered (the owner asked, December 13, 2026)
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
    const pic = B.PLANT_PHOTOS[p.id], o = B.outlook(p, B.binOf(today()));
    let h = bar(p.name);
    // A picture of the plant in flower: the starter plants each have one; for a plant you added, your newest photo.
    if (pic) h += `<img class="full-photo" alt="${esc(p.name)} in flower" src="plants/${esc(p.id)}.jpg"><p class="soft small credit">Photo: ${pic.by ? esc(pic.by) + ", " : ""}${esc(pic.lic)}, <a href="${esc(pic.url)}" target="_blank" rel="noopener">Wikimedia Commons</a></p>`;
    else if (withPhoto.length) h += `<img class="full-photo" alt="Your photo of ${esc(p.name)}" data-photo="${esc(withPhoto[0].photoId)}">`;
    if (o) {
      h += `<div class="card"><h2>What to expect</h2>${o.now ? `<p><b>${esc(B.longDate(today()).replace(/, \d{4}$/, ""))}:</b> ${esc(o.now.text)}</p>` : ""}
        <table class="years expect"><tr><th>In a typical year</th><th>Usually</th></tr>${o.rows.map((r) => `<tr${o.now && o.now.stage === r.stage ? ' class="now"' : ""}><td>${esc(r.label)}</td><td>${esc(r.text.charAt(0).toUpperCase() + r.text.slice(1))}</td></tr>`).join("")}</table>
        ${o.again.length ? `<p class="small">Often flowers again in ${esc(o.again.join(", and "))}.</p>` : ""}
        <p class="soft small">${esc(o.basis)}</p></div>`;
    }
    h += `<div class="card"><p>${dot(p)} <b>${esc(p.name)}</b>${p.sci ? ` · <span class="sci">${esc(p.sci)}</span>` : ""}<br><span class="soft small">${esc(p.kind)}</span></p>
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
    h += `<div class="card"><p><span class="tag">${esc(f.category)}</span></p>${f.name ? `<p><b>${esc(f.name)}</b></p>` : ""}${f.date || f.foundBy ? `<p>Found${f.date ? " " + esc(B.longDate(f.date)) : ""}${f.foundBy ? " by " + esc(f.foundBy) : ""}</p>` : ""}${f.place ? `<p>📍 ${esc(f.place)}</p>` : ""}
      ${f.note ? `<p style="white-space:pre-wrap">${esc(f.note)}</p>` : ""}</div><div class="card"><h2>Find it again</h2>`;
    if (f.lat == null) h += `<p>No spot is saved for this plant. Tap Edit while you are standing at it to save one.</p>`;
    else {
      h += s.locating ? "<p>Finding you…</p>" : here ? `<p class="away">${esc(B.awayText(here.lat, here.lon, f.lat, f.lon))}</p><p class="soft small">From where you were standing when you last tapped the button. Tap it again as you get closer.</p>` : "";
      h += `<button class="big primary" data-act="away" type="button" ${s.locating ? "disabled" : ""}>📍 ${here ? "Check again from here" : "How far from here?"}</button>
        <p class="small soft">${esc(B.coordText(f.lat, f.lon))}${f.acc ? " · saved good to about " + Math.round(f.acc * 3.281) + " feet" : ""}</p>${Store.map ? `<div class="row"><button class="btn" data-act="find-map" type="button">🗺️ Show on the map</button><button class="btn" data-act="move-pin" type="button">Move the pin</button></div>` : ""}${mapLinks(f.lat, f.lon, title)}
        <button class="btn" data-act="share-one" type="button" style="margin-top:8px">▦ Share this spot by QR code</button>`;
    }
    if (f.from && (remote || []).some((y) => y.id === f.from)) h += `<button class="btn" data-act="see-shared" type="button" style="margin-top:8px">☁️ See it on the shared list</button>`;
    const mon = f.monitor || { on: false, every: B.MONITOR_DEFAULT.every, unit: B.MONITOR_DEFAULT.unit, since: "" }, due = B.monitorDue(f);
    h += `</div><div class="card"><h2>Monitor</h2>
      <label class="row"><input type="checkbox" data-act="mon-on" ${mon.on ? "checked" : ""} style="width:22px;height:22px"> <span><b>Monitor this plant</b></span></label>`;
    if (mon.on) h += `<div class="row" style="align-items:center;margin-top:8px"><label for="monEvery">Remind me every</label>
        <input type="number" id="monEvery" data-act="mon-every" inputmode="numeric" min="1" max="999" value="${mon.every}" style="width:5em">
        <select id="monUnit" data-act="mon-unit" aria-label="Days, weeks or months">${B.MONITOR_UNITS.map((u) => `<option value="${u}" ${u === mon.unit ? "selected" : ""}>${u}</option>`).join("")}</select></div>
      <p>${due > today() ? "Next look: <b>" + esc(B.longDate(due)) + "</b>." : "<b>Due for a look" + (due < today() ? " since " + esc(B.longDate(due)) : " today") + ".</b>"}</p>
      <div class="row"><button class="btn" data-act="mon-checked" type="button">✓ I checked it today</button><button class="btn" data-act="new-visit" type="button">＋ Add a visit</button>${Store.notifyTest ? '<button class="btn" data-act="mon-test" type="button">🔔 Send a test reminder</button>' : ""}</div>
      <p class="soft small">${Store.notify ? (monitorOff ? "Notifications are turned off for Sonora Blooms, so no reminder can be sent. Turn them on in Settings, Notifications." : "A notification arrives at 9 in the morning on that day; tap it to open this plant.") : "Reminders are sent by the iPhone and iPad app. Here the plant is marked as due on the Finds list."} Logging a visit or tapping the button starts the count again.</p>`;
    else h += `<p class="soft small">Get a reminder to come back and look at this plant every so often.</p>`;
    h += `</div><div class="card"><h2>Share with everyone</h2>`;
    const auto = db.share.auto === "on" && db.share.agreed;
    if (f.shared && refused[f.id]) h += `<p><b>The sharing service would not take this plant.</b> ${esc(refused[f.id])}</p>
      <div class="row"><button class="btn" data-act="pub-send" type="button" ${s.busy ? "disabled" : ""}>${s.busy ? "Sending…" : "Try again"}</button><button class="btn danger" data-act="pub-stop" type="button" ${s.busy ? "disabled" : ""}>Don't share this one</button></div>`;
    else if (f.shared) h += `<p><b>On the shared list since ${esc(B.longDate(f.shared.at))}.</b> Everyone who uses Sonora Blooms can see this plant: its spot, photos, notes and visits.${f.shared.sent ? "" : " Your latest changes have not been sent yet."}</p>
      <div class="row">${f.shared.sent ? "" : `<button class="btn" data-act="pub-send" type="button" ${s.busy ? "disabled" : ""}>${s.busy ? "Sending…" : "Send the changes now"}</button>`}<button class="btn danger" data-act="pub-stop" type="button" ${s.busy ? "disabled" : ""}>Stop sharing</button></div>`;
    else if (f.lat == null) h += `<p class="soft small">A plant needs a saved spot before it can be shared.${auto && !f.held && !f.from ? " Once it has one it is shared by itself." : ""}</p>`;
    else h += `${auto ? `<p><b>Not shared.</b> ${f.from ? "You copied this plant from someone else, so it is not shared by itself." : f.held ? "It was taken off the shared list, or came from a QR code, so it is not shared by itself." : "It is waiting to be sent."}</p>` : ""}<p class="soft small">Puts this plant on a list that everyone who uses Sonora Blooms can see: its exact spot, photos, notes and visits. Please don't share plants on private land, or ones that could be dug up or damaged if many people knew where they are.</p>
      <button class="btn" data-act="pub-share" type="button" ${s.busy ? "disabled" : ""}>${s.busy ? "Sending…" : "🌐 Share with everyone"}</button>`;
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
    if (picked.length) h += s.link ? `<div class="card qr-card"><h2>Link with photos</h2>${qrSVG(s.link.url)}<p><b>${s.link.count} plant${s.link.count === 1 ? "" : "s"}, with photos, notes and visits</b></p>
        <input type="text" readonly value="${esc(s.link.url)}" aria-label="The link"><div class="row" style="margin-top:8px;justify-content:center"><button class="btn" data-act="link-copy" type="button">Copy the link</button></div>
        <p class="soft small">Scan the code or send the link by text or email. It opens a page with these plants and their photos; the person needs no app and cannot change anything. It works until ${esc(B.longDate(s.link.until))}, then the copy is deleted. Anyone who has the link can open it.</p></div>`
      : `<div class="card"><h2>Or a link with photos</h2><p class="soft small">For someone with no app who should see the photos too. A copy of the ticked plants, with photos, notes and visits, is kept on the Sonora Blooms web page for 30 days, on no list; only someone with the link can open it.</p>
        <button class="btn" data-act="link-make" type="button" ${s.busy ? "disabled" : ""}>${s.busy ? esc(s.busy) : "Make a link with photos"}</button></div>`;
    h += `<div class="row"><button class="btn" data-act="share-all" type="button">Tick all</button><button class="btn" data-act="share-none" type="button">Untick all</button></div><ul class="list">` +
      all.map((f) => `<li><label class="item check"><input type="checkbox" data-share-id="${esc(f.id)}" ${s.ids.includes(f.id) ? "checked" : ""} ${f.lat == null || s.busy ? "disabled" : ""}><span class="body"><span class="name">${esc(B.findTitle(f))}</span><span class="sub">${esc([f.name ? f.category : "", f.place, f.lat == null ? "no spot saved, can't be shared" : ""].filter(Boolean).join(" · "))}</span></span></label></li>`).join("") + "</ul>";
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
    return bar("Plants shared with you") + `<p>${n === 1 ? "This plant location was" : "These " + n + " plant locations were"} shared with you by ${s.remote ? "a link" : "QR code"}. ${s.remote ? "Opening the link sent nothing about you." : (n === 1 ? "It is" : "They are") + " on this phone only; nothing was sent anywhere."}</p>
      <button class="big primary" data-act="incoming-save" type="button">Save ${n === 1 ? "it" : "them"} on this phone</button>
      <p class="soft small">Saving puts ${n === 1 ? "it" : "them"} under Finds on this page, where you can see how far away each plant is and in which direction.</p>` +
      s.list.map((x) => `<div class="card">${remoteBody(x)}${x.lat != null ? `<p class="small soft">${esc(B.coordText(x.lat, x.lon))}</p>${mapLinks(x.lat, x.lon, x.name || x.category)}` : ""}</div>`).join("");
  }
  // The photos and words of a plant someone else shared (from the list, a link or a QR code).
  function remoteBody(x) {
    const photos = x.photoIds || [], visits = x.visits || [];
    return (photos[0] ? `<img class="full-photo" alt="Photo of ${esc(x.name || x.category)}" ${photoAttr(photos[0], false)}>` : "") +
      (photos.length > 1 ? `<div class="photos" style="margin:8px 0">${photos.map((id, i) => `<button data-open-photo="${esc(id)}" type="button" aria-label="Photo ${i + 1} of ${photos.length}"><img alt="" ${photoAttr(id, true)}></button>`).join("")}</div>` : "") +
      `<p><span class="tag">${esc(x.category)}</span></p>${x.name ? `<p><b>${esc(x.name)}</b></p>` : ""}${x.date ? `<p>Found ${esc(B.longDate(x.date))}</p>` : ""}${x.place ? `<p>📍 ${esc(x.place)}</p>` : ""}${x.note ? `<p style="white-space:pre-wrap">${esc(x.note)}</p>` : ""}${x.by ? `<p class="soft small">Shared by ${esc(x.by)}</p>` : ""}` +
      (visits.length ? `<h3>Visits</h3><ul class="list">${visits.slice().reverse().map((v) => `<li class="visit">${v.photoId ? `<button class="vphoto" data-open-photo="${esc(v.photoId)}" type="button" aria-label="Photo from ${esc(B.longDate(v.date))}"><img class="thumb" alt="" ${photoAttr(v.photoId, true)}></button>` : ""}<div class="body"><b>${esc(B.longDate(v.date))}</b>${v.note ? `<p style="white-space:pre-wrap">${esc(v.note)}</p>` : ""}</div></li>`).join("")}</ul>` : "");
  }
  // One plant from the list everyone shares.
  function sheetRemote(s) {
    const x = (remote || []).find((y) => y.id === s.id); if (!x) return bar("Shared plant") + "<p>This plant is no longer on the shared list.</p>";
    const mine = x.owner && x.owner === db.share.id, have = db.finds.some((f) => f.from === x.id);
    let h = bar(B.findTitle(x)) + `<div class="card">${remoteBody(x)}</div><div class="card"><h2>Find it</h2>`;
    if (x.lat != null) h += (s.locating ? "<p>Finding you…</p>" : here ? `<p class="away">${esc(B.awayText(here.lat, here.lon, x.lat, x.lon))}</p>` : "") +
      `<button class="big primary" data-act="away" type="button" ${s.locating ? "disabled" : ""}>📍 ${here ? "Check again from here" : "How far from here?"}</button><p class="small soft">${esc(B.coordText(x.lat, x.lon))}</p>${mapLinks(x.lat, x.lon, B.findTitle(x))}`;
    h += "</div>";
    if (mine) return h + `<p class="soft small">This is one of yours. To change it or stop sharing it, open it under My finds.</p>`;
    return h + `<button class="big primary" data-act="remote-keep" type="button" ${have || s.busy ? "disabled" : ""}>${have ? "Already in your Finds" : s.busy ? "Copying…" : "Copy it into my Finds"}</button>
      <p class="soft small">Copying saves the plant and its photos on this device, so it is there with no signal.</p>
      <div class="card"><h2>Something wrong with it?</h2><p class="soft small">Report a plant that is offensive, not a plant, or that should not be public. Two reports hide it from everyone until it has been looked at.</p>
      <div class="row"><button class="btn danger" data-act="remote-report" type="button">Report this plant</button>${x.owner ? `<button class="btn" data-act="remote-hide" type="button">Hide everything from ${esc(x.by || "this person")}</button>` : ""}</div></div>`;
  }
  // Shown once, before the first time you share or open the shared list.
  function sheetRules(s) {
    const dev = "device", mine = db.finds.filter((f) => !f.shared && !f.held && !f.from && f.lat != null).length, choose = db.share.auto === "";
    let h = bar(db.share.agreed ? "Share every find?" : "Before you share");
    if (choose) h += `<div class="card"><h2>${db.share.agreed ? "New: share every find automatically" : "Share the plants you find?"}</h2>
      <p>Sonora Blooms can put every plant you save under Finds on the list that everyone who uses the app can see, without you tapping Share on each one.</p>
      <p class="soft small">With that on, each plant of yours that has a saved spot is sent by itself: its exact spot, photos, notes and visits${mine ? `, starting with the ${mine} you have now` : ""}. Plants you copied from other people are not sent again. You can still take any plant back with Stop sharing, and switch this off under More. Your bloom log is never shared.</p></div>`;
    if (!db.share.agreed) h += `<div class="card"><h2>The sharing rules</h2>
      <ul><li>Share only plants: where they are, what they look like, how to find them.</li><li>Nothing offensive, no advertising, no web links, and nothing about other people.</li>
      <li>Don't share plants on private land, or ones that could be dug up or damaged if many people knew where they are.</li>
      <li>A shared plant is public. Its exact spot, photos, notes and visits can be seen by everyone who uses the app.</li>
      <li>Anyone who uses the app can move a shared plant's pin to a better spot, and the new spot goes to everyone who has that plant.</li></ul>
      <p class="soft small">Anyone can report a shared plant. Reported plants are looked at, usually within a day; ones that break these rules are removed, and people who keep breaking them lose the ability to share. You can hide a person's plants on your own ${dev} at any time.</p>
      ${choose ? "" : `<p class="soft small">${db.share.auto === "on" ? "Every plant you save under Finds is shared by itself; you can switch that off under More." : "Nothing is shared just by agreeing. A plant is shared only when you tap a share button on it, and you can take it back with Stop sharing."}</p>`}</div>`;
    h += `<label class="f" for="shName">Name shown with your shared plants <span class="soft small">(optional)</span></label><input type="text" id="shName" maxlength="30" value="${esc(db.share.name)}" placeholder="Such as a first name or trail name" autocomplete="off">`;
    const agree = db.share.agreed ? "" : "I agree to the rules. ";
    if (!choose) return h + `<button class="big primary" data-act="rules-agree" type="button">I agree to these rules</button>`;
    return h + `<button class="big primary" data-act="rules-agree" data-auto="on" type="button">${agree}Share every plant I save</button>
      <button class="big" data-act="rules-agree" data-auto="off" type="button">${agree}I'll choose which plants to share</button>
      ${s.ask && !db.share.agreed ? '<button class="big" data-act="rules-no" type="button">Don\'t share my plants</button>' : ""}`;
  }

  // ---------- talking to the sharing service ----------
  function identity() {
    if (!db.share.id) { db.share.id = B.randomName(20); db.share.key = B.randomName(40); }
    return db.share.id + "." + db.share.key;
  }
  async function call(method, path, opts) {
    opts = opts || {};
    const headers = {}; let body;
    if (opts.auth) { const first = !db.share.id; headers.Authorization = "Bearer " + identity(); if (first) await Store.saveDB(db); }
    if (opts.json) { headers["Content-Type"] = "application/json"; body = JSON.stringify(opts.json); } else if (opts.blob) { headers["Content-Type"] = "image/jpeg"; body = opts.blob; }
    let r; try { r = await fetch(B.API + path, { method, headers, body, cache: "no-store" }); } catch (e) { throw new Error("No connection. Sharing needs a signal."); }
    let data = null; try { data = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) { const err = new Error((data && data.error) || "The sharing service did not answer (" + r.status + ")."); err.status = r.status; throw err; }
    return data || {};
  }
  // Runs "then" now if the rules were agreed to, or after they are.
  function withRules(then) { if (db.share.agreed) return then(); openSheet({ type: "rules", then }); }
  async function sendPhotos(need) {
    for (const rid of need) { const blob = await Store.photoBlob(rid.split(".")[2]); if (blob) await call("PUT", "/photos/" + rid, { auth: true, blob }); }
  }
  async function sendFind(f) {
    const r = await call("PUT", "/finds/" + encodeURIComponent(f.id), { auth: true, json: { find: B.shareBody(f), name: db.share.name } });
    await sendPhotos(r.need || []);
    f.shared = { at: f.shared ? f.shared.at : today(), sent: true }; await Store.saveDB(db);
  }
  // Sends whatever is waiting: plants taken off the list while there was no signal, and edits to shared plants.
  async function sync(quiet) {
    if (syncing || !hasWaiting()) return; syncing = true;
    let refusedNow = 0;
    try {
      for (const id of db.share.gone.slice()) { await call("DELETE", "/finds/" + id, { auth: true }); db.share.gone = db.share.gone.filter((x) => x !== id); await Store.saveDB(db); }
      for (const f of db.finds.slice()) if (f.shared && !f.shared.sent) {
        // a plant the service will not take (a web link in the notes, say) must not hold up the others
        try { await sendFind(f); delete refused[f.id]; } catch (e) { if (e.status !== 400) throw e; refused[f.id] = e.message; refusedNow++; }
      }
      if (!quiet) toast(refusedNow ? refusedNow + " could not be shared. Open " + (refusedNow === 1 ? "it" : "them") + " under Finds to see why." : "Sent.");
    } catch (e) { if (!quiet) toast(e.message); }
    syncing = false;
    if (!quiet || tab === "more" || (tab === "finds" && !sheets.length)) render(); else if (sheets.length && sheets[sheets.length - 1].type === "find") renderSheet();
  }
  // Sends the new spot of every copy whose pin was moved here, so it reaches everyone who has that plant. A move made
  // with no signal waits and is sent the next time the shared list is fetched.
  async function sendMoves() {
    if (!db.share.agreed || window.__bloomDemo) return;
    for (const f of db.finds.filter((x) => x.moveDue && x.from && x.lat != null)) {
      try {
        const r = await call("POST", "/finds/" + f.from + "/move", { auth: true, json: { lat: f.lat, lon: f.lon } });
        f.moveDue = false; f.movedSeen = Number(r.movedAt) || f.movedSeen; await Store.saveDB(db);
      } catch (e) {
        if (!e.status) return;   // no signal: try again later
        f.moveDue = false; await Store.saveDB(db);   // the plant is no longer shared, or the service would not take the move: it stays moved on this device only
        if (e.status === 400) toast(e.message + " The new spot is kept on this device only.");
      }
    }
  }
  // With "share every find" on, puts every plant of yours that is not on the shared list yet in line to be sent.
  async function autoShare() {
    const n = B.markAuto(db, today()); if (n) await Store.saveDB(db);
    if (hasWaiting()) sync(true);
    return n;
  }
  // Asks, once, whether every find should be shared. Shown to people who shared before this existed and after a first find.
  function askAuto() { if (db.share.auto === "" && !window.__bloomDemo && !sheets.some((s) => s.type === "rules")) openSheet({ type: "rules", ask: true }); }
  const hasWaiting = () => db.share.gone.length > 0 || db.finds.some((f) => f.shared && !f.shared.sent);
  async function unshare(f) {
    const id = db.share.id + "." + f.id;
    try { await call("DELETE", "/finds/" + id, { auth: true }); } catch (e) { if (!db.share.gone.includes(id)) db.share.gone.push(id); }
  }
  async function loadSaved() {
    if (!remote) try { const c = B.cleanCache(await Store.loadCache()); if (c) { remote = c.finds; remoteAt = c.at; thumbs = new Set(c.thumbs); } } catch (e) { /* no saved list */ }
  }
  async function loadRemote() {
    if (remoteBusy) return; remoteBusy = true; remoteErr = "";
    await loadSaved();
    render();
    let got = false;
    await sendMoves();
    try { remote = B.cleanRemoteList((await call("GET", "/finds")).finds); remoteAt = Date.now(); got = true; } catch (e) { remoteErr = e.message; }
    remoteBusy = false;
    if (got) { lastCheck = Date.now(); await noteNew(); }
    render();
    if (got) { keepForOffline(remote, remoteAt); autoCopyNew(); }
  }
  // Works out which plants on the list just fetched are new since the user was last told. The first list ever
  // fetched is only noted, so nobody is told that every plant already there is new.
  async function noteNew() {
    if (!Array.isArray(db.share.seen)) { B.markSeen(db, remote); await save(); }
    fresh = db.share.notify || db.share.autoCopy ? B.newShared(db, remote) : [];
    for (const f of fresh) freshIds.add(f.id);
    if (B.nameCopies(db, remote)) await save();
    const moved = B.applyMoves(db, remote);   // pins other people moved follow the plant here without asking
    if (moved.length) { await save(); toast(moved.length === 1 ? "The spot of " + B.findTitle(moved[0]) + " was moved by someone who has it." : moved.length + " plants' spots were moved by people who have them."); }
    changed = B.changedCopies(db, remote);
  }
  // Brings every changed copy up to date, fetching any photos the sharer added.
  async function updateCopies() {
    const list = B.changedCopies(db, remote || []); let done = 0;
    for (let i = 0; i < list.length; i++) {
      copyNote = `Updating ${i + 1} of ${list.length}…`; if (tab === "finds" && !sheets.length) render();
      try {
        const want = B.photosToFetch(list[i].copy, list[i].remote);
        const map = want.length ? await fetchPhotos({ photoIds: want, visits: [] }) : {};
        const r = B.updateCopy(db, list[i].copy, list[i].remote, map);
        await Store.saveDB(db);
        for (const id of r.dropped) await dropPhoto(id);
        done++;
      } catch (e) { copyNote = ""; changed = B.changedCopies(db, remote || []); alert("The updating stopped: " + e.message); return render(); }
    }
    copyNote = ""; changed = B.changedCopies(db, remote || []);
    toast(`Updated ${done} ${done === 1 ? "copy" : "copies"}.`); render();
  }
  // Looks for new shared plants without being asked: when the app opens or comes back to the front, at most
  // every half hour, and only once the user has agreed to the sharing rules and left the notice switched on.
  // It redraws only the Finds tab with no page open over it, so nothing being typed is disturbed.
  async function checkNew(now) {
    if (!db.share.agreed || !(db.share.notify || db.share.autoCopy) || remoteBusy || window.__bloomDemo) return;
    if (!now && Date.now() - lastCheck < 30 * 60000) return;
    lastCheck = Date.now(); remoteBusy = true;
    await loadSaved();
    let list = null;
    await sendMoves();
    try { list = B.cleanRemoteList((await call("GET", "/finds")).finds); } catch (e) { /* no signal: try next time */ }
    remoteBusy = false;
    if (!list) return;
    remote = list; remoteAt = Date.now(); remoteErr = "";
    await noteNew();
    if (tab === "finds" && !sheets.length) render();
    keepForOffline(remote, remoteAt);
    autoCopyNew();
  }
  // With "copy new shared plants automatically" on: copies the new ones into Finds without asking. Quiet, like
  // checkNew: no alerts, and it redraws only the Finds tab. Whatever a lost signal leaves is tried the next time.
  async function autoCopyNew() {
    if (!db.share.autoCopy || copyNote || !remote) return;
    const list = B.newShared(db, fresh); if (!list.length) return;
    const show = () => { if (tab === "finds" && !sheets.length) render(); };
    let added = 0;
    try {
      for (let i = 0; i < list.length; i++) { copyNote = `Copying ${i + 1} of ${list.length} new shared plants…`; show(); added += (await keepShared([list[i]])).added; }
      await toldAll();
    } catch (e) { /* no signal: the rest are copied next time */ }
    copyNote = ""; if (added) toast(`Copied ${added} new shared plant${added === 1 ? "" : "s"} into your Finds.`); show();
  }
  // Marks everything on the list as told about, which takes the notice away.
  async function toldAll() { if (remote) B.markSeen(db, remote); fresh = []; await save(); }
  async function copyMany(list) {
    let added = 0;
    for (let i = 0; i < list.length; i++) {
      copyNote = `Copying ${i + 1} of ${list.length}…`; if (tab === "finds" && !sheets.length) render();
      try { added += (await keepShared([list[i]])).added; } catch (e) { copyNote = ""; alert("The copying stopped: " + e.message); return render(); }
    }
    copyNote = ""; toast(`Copied ${added} plant${added === 1 ? "" : "s"} into your Finds.`); return render();
  }
  // Saves the list just fetched on this device, with the small picture of each plant, for reading with no signal.
  async function keepForOffline(list, at) {
    if (caching) return; caching = true;
    const write = () => Store.saveCache({ at, finds: list, thumbs: [...thumbs] });
    try {
      const want = new Set(list.map((f) => f.photoIds[0] && B.cacheName(f.photoIds[0])).filter(Boolean));
      for (const old of [...thumbs]) if (!want.has(old)) { await Store.deletePhoto(old).catch(() => {}); thumbs.delete(old); }
      await write();
      let n = 0;
      for (const f of list) {
        const id = f.photoIds[0], name = id && B.cacheName(id); if (!name || thumbs.has(name)) continue;
        const r = await fetch(B.photoLink(id + "_t")); if (!r.ok) continue;
        await Store.putPhoto(name, await r.blob()); thumbs.add(name);
        if (++n % 20 === 0) await write();
      }
      if (n) await write();
    } catch (e) { /* the signal went; the rest are fetched next time */ try { await write(); } catch (e2) { /* fine */ } }
    caching = false;
  }
  // Saves a shared plant's photos on this device and gives back the name each was saved under.
  async function fetchPhotos(x) {
    const map = {}, ids = x.photoIds.concat(x.visits.filter((v) => v.photoId).map((v) => v.photoId));
    for (const rid of ids) {
      try {
        const full = await fetch(B.photoLink(rid)), small = await fetch(B.photoLink(rid + "_t")); if (!full.ok) continue;
        const id = B.newId("p").replace(/[^A-Za-z0-9_-]/g, ""), fb = await full.blob();
        await Store.putPhoto(id, fb); await Store.putPhoto(id + "_t", small.ok ? await small.blob() : fb); map[rid] = id;
      } catch (e) { /* a photo that will not come is left out */ }
    }
    return map;
  }
  async function keepShared(list) {
    let added = 0, skipped = 0;
    for (const x of list) {
      if (db.finds.some((f) => f.from === x.id)) { skipped++; continue; }
      const map = await fetchPhotos(x), rec = B.keepRemote(db, x, map);
      if (rec) added++; else { skipped++; for (const id of Object.values(map)) await dropPhoto(id); }
    }
    await Store.saveDB(db);
    return { added, skipped };
  }
  function checkIncoming() {
    const link = B.readLink(location.hash);
    if (link) {
      call("GET", "/links/" + link).then((r) => { const list = B.cleanRemoteList(r.finds); if (!list.length) throw new Error("This link has expired or was removed."); sheets = sheets.filter((s) => s.type !== "incoming"); openSheet({ type: "incoming", list, remote: true }); })
        .catch((e) => { clearHash(); alert(e.message); });
      return;
    }
    const list = B.readShare(location.hash); if (!list) return;
    sheets = sheets.filter((s) => s.type !== "incoming"); openSheet({ type: "incoming", list });
  }
  function clearHash() { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* fine */ } }

  function sheetPhoto(s) { return bar("Photo") + `<img class="full-photo" alt="Photo" ${photoAttr(s.id, false)}>`; }

  // ---------- the map inside the app (iPhone and iPad; the web page keeps its Apple Maps links) ----------
  function pinOf(f) { return { id: f.id, name: B.findTitle(f), lat: f.lat, lon: f.lon, photoId: f.photoIds[0] ? f.photoIds[0] + "_t" : "" }; }
  async function showFindsMap(focusId) {
    try {
      const r = await Store.map({ pins: db.finds.filter((f) => f.lat != null).map(pinOf), focus: focusId || undefined });
      if (r && r.open && db.finds.some((f) => f.id === r.open) && !(sheets.length && sheets[sheets.length - 1].id === r.open)) openSheet({ type: "find", id: r.open });
    } catch (e) { toast(e.message); }
  }
  // Drag a saved find's pin to a better spot; saved as soon as Done is tapped.
  async function moveFindPin(id) {
    const f = db.finds.find((x) => x.id === id); if (!f || f.lat == null) return;
    try {
      const r = await Store.map({ pins: [pinOf(f)], edit: f.id });
      if (!r || typeof r.lat !== "number" || (r.lat === f.lat && r.lon === f.lon)) return;
      const rec = B.saveFind(db, Object.assign({}, f, { lat: r.lat, lon: r.lon, acc: null, moveDue: !!f.from }));
      await Store.saveDB(db); toast(rec.from || rec.shared ? "Spot moved. It is sent to everyone who has this plant." : "Spot moved."); render();
      if (rec.shared) sync(true);
      if (rec.moveDue) sendMoves();
    } catch (e) { toast(e.message); }
  }
  // The same from the form: the pin starts at the spot so far, or where you are, or (failing both) the middle of Tucson.
  async function mapFindDraft() {
    const d = fdraft; let lat = d.lat, lon = d.lon, span;
    if (lat == null) {
      d.locating = true; renderSheet();
      try { const pos = await Store.locate(); lat = pos.lat; lon = pos.lon; } catch (e) { lat = 32.2226; lon = -110.9747; span = 30000; }
      d.locating = false; if (fdraft !== d) return; renderSheet();
    }
    const first = d.photos[0];
    try {
      const r = await Store.map({ pins: [{ id: "draft", name: d.name || d.category || "New plant", lat, lon, photoId: first && first.id ? first.id + "_t" : "", blob: first && !first.id ? first.blobs.thumb : null }], edit: "draft", span });
      if (fdraft !== d || !r || typeof r.lat !== "number") return;
      d.lat = r.lat; d.lon = r.lon; d.acc = null; d.spotFrom = "user"; toast("Spot set from the map.");
      if (sheets.length && sheets[sheets.length - 1].type === "findform") renderSheet();
    } catch (e) { toast(e.message); }
  }
  function startFindDraft(f) {
    fdraft = f ? Object.assign({}, f, { isEdit: true }) : { id: null, category: findCat || "", name: "", date: today(), foundBy: db.share.name || "", place: "", lat: null, lon: null, acc: null, note: "", photoIds: [], visits: [] };
    fdraft.photos = fdraft.photoIds.map((id) => ({ id })); fdraft.oldPhotoIds = fdraft.photoIds.slice(); fdraft.touchedDate = !!f; fdraft.locating = false;
    openSheet({ type: "findform" });
    if (!f) locateFind(true);   // a new find starts by marking where you are standing; a chosen photo that knows its place replaces that
  }
  function sheetFindForm() {
    const cats = B.categories(db);   // earlier place names are not offered here (the owner asked, December 13, 2026)
    // There is no box for a name either (the owner asked, December 13, 2026); finds named before then keep their names.
    return bar(fdraft.isEdit ? "Edit find" : "Log a plant") + `
      <label class="f" for="gCat">Category</label><input type="text" id="gCat" value="${esc(fdraft.category)}" placeholder="Such as Crested saguaros" autocomplete="off">
      ${cats.length ? `<div class="chips">${cats.map((c) => `<button class="chip" data-cat="${esc(c.name)}" aria-pressed="${sameCat(c.name, fdraft.category)}" type="button">${esc(c.name)}</button>`).join("")}</div>` : '<p class="soft small">Your own word for this kind of plant. Next time it will be here to tap.</p>'}
      <label class="f">Photos</label>
      ${fdraft.photos.length ? `<div class="pgrid">${fdraft.photos.map((ph, i) => `<div class="cell">${ph.id ? `<img alt="Photo ${i + 1}" data-photo="${esc(ph.id)}_t">` : `<img alt="Photo ${i + 1}" data-new="${i}">`}<button class="x" data-drop-photo="${i}" type="button" aria-label="Remove photo ${i + 1}">✕</button></div>`).join("")}</div>` : '<p class="soft small">No photos yet. The whole plant, a close-up, and the view walking up to it all help you find it again.</p>'}
      <div class="row" style="margin-top:8px"><button class="btn" data-act="f-camera" type="button" ${fdraft.reading ? "disabled" : ""}>📷 Take a photo</button><button class="btn" data-act="f-library" type="button" ${fdraft.reading ? "disabled" : ""}>🖼️ ${fdraft.reading ? "Adding " + fdraft.reading + " photos…" : "Choose photos"}</button></div>
      <p class="soft small">Choose photos lets you pick several at once.${fdraft.photos.length > 8 ? " If this plant is shared, the first 8 photos go on the shared list; all of them stay on this device." : ""}</p>
      ${nearCard()}
      <label class="f">Where it is</label>
      <div class="row"><button class="btn" data-act="f-locate" type="button" ${fdraft.locating ? "disabled" : ""}>📍 ${fdraft.locating ? "Finding you…" : fdraft.lat != null ? "Update to where I am now" : "Use my location"}</button>
        ${Store.map ? `<button class="btn" data-act="f-map" type="button" ${fdraft.locating ? "disabled" : ""}>🗺️ ${fdraft.lat != null ? "Move the pin on the map" : "Set it on the map"}</button>` : ""}
        ${fdraft.lat != null ? '<button class="btn" data-act="f-no-loc" type="button">Clear</button>' : ""}</div>
      <p class="small soft">${fdraft.lat != null ? esc(B.coordText(fdraft.lat, fdraft.lon)) + (fdraft.acc ? " · good to about " + Math.round(fdraft.acc * 3.281) + " feet" : "") : fdraft.locating ? "" : "No spot saved yet. Stand at the plant and tap the button."}</p>
      <label class="f" for="gPlace">Place <span class="soft small">(optional)</span></label><input type="text" id="gPlace" value="${esc(fdraft.place)}" placeholder="Trail, park, road or neighborhood" autocomplete="off">
      <label class="f" for="gDate">Date found</label><input type="date" id="gDate" value="${esc(fdraft.date)}" max="${today()}">
      <label class="f" for="gBy">Found by <span class="soft small">(optional)</span></label><input type="text" id="gBy" maxlength="40" value="${esc(fdraft.foundBy || "")}" placeholder="Who found it" autocomplete="off">
      ${B.finders(db).length ? `<div class="chips">${B.finders(db).map((c) => `<button class="chip" data-by="${esc(c.name)}" aria-pressed="${sameCat(c.name, fdraft.foundBy || "")}" type="button">${esc(c.name)}</button>`).join("")}</div>` : '<p class="soft small">Next time the name will be here to tap. It stays on this device and is not shared.</p>'}
      <label class="f" for="gNote">Notes</label><textarea id="gNote" placeholder="What makes it interesting, how to spot it, where to park, anything worth remembering">${esc(fdraft.note)}</textarea>
      <button class="big primary" data-act="save-find" type="button">Save</button>`;
  }
  // Shown on the Log a plant form while the photo's spot is very close to a plant already kept on the device.
  function nearPlant() {
    // Whenever a new plant has a photo and its spot (from the photo or from the device) is that close; worked out afresh
    // each time, so moving the spot away or clearing it takes the question away.
    const d = fdraft; if (!d || d.isEdit || d.locating || !d.photos.some((ph) => !ph.id)) return null;
    const near = B.nearFind(db, d.lat, d.lon, d.notSame);
    return near ? { find: near.find, feet: Math.round(near.feet) } : null;
  }
  function nearCard() {
    const n = nearPlant(); if (!n) return "";
    const f = n.find, sub = [f.name ? f.category : "", f.place, f.date ? "found " + B.longDate(f.date) : ""].filter(Boolean).join(" · ");
    return `<div class="card" style="border:2px solid var(--accent, #2f6b4a);margin-top:10px"><h2>Is this the same plant?</h2>
      <p>${fdraft.spotFrom === "photo" ? "This photo was taken" : "This spot is"} ${n.feet < 5 ? "only a few" : "about " + n.feet} feet from a plant you already have:</p>
      <div class="row" style="align-items:center;flex-wrap:nowrap">${f.photoIds[0] ? `<img alt="" data-photo="${esc(f.photoIds[0])}_t" style="width:64px;height:64px;object-fit:cover;border-radius:10px">` : ""}<div><b>${esc(B.findTitle(f))}</b>${sub ? `<br><span class="soft small">${esc(sub)}</span>` : ""}</div></div>
      <div class="row" style="margin-top:10px"><button class="btn primary" data-act="f-same" type="button">Same plant: add the photo to it</button><button class="btn" data-act="f-new" type="button">No, a new plant</button></div>
      <p class="soft small">Same plant adds the photo to that plant as a visit and saves no new plant.</p></div>`;
  }
  // The user said it is the plant already kept here: each new photo becomes a visit to it, dated from the photo.
  async function addDraftToNear() {
    const n = nearPlant(), d = fdraft; if (!n) return;
    try {
      let added = 0;
      for (const ph of d.photos) {
        if (ph.id) continue;
        const date = ph.blobs.exif && B.validDate(ph.blobs.exif.date) && ph.blobs.exif.date <= today() ? ph.blobs.exif.date : today();
        B.saveVisit(db, n.find.id, { id: null, date, note: "", photoId: await storePhoto(ph.blobs) }); added++;
      }
      await Store.saveDB(db);
      dropFindDraft(); sheets = sheets.filter((s) => s.type !== "findform" && !(s.type === "find" && s.id === n.find.id)); sheets.push({ type: "find", id: n.find.id });
      toast((added === 1 ? "Photo" : added + " photos") + " added to " + B.findTitle(n.find) + "."); render();
      if (hasWaiting()) sync(true);
    } catch (e) { alert("Could not save: " + e.message); }
  }
  async function locateFind(auto) {
    const d = fdraft; d.locating = true; renderSheet();
    try {
      const pos = await Store.locate();
      if (fdraft === d && auto === true && d.spotFrom === "photo") { /* a photo gave the spot while the phone was still finding you; keep the photo's */ }
      else if (fdraft === d) { d.spotFrom = auto === true ? "auto" : "user"; d.lat = pos.lat; d.lon = pos.lon; d.acc = pos.acc || null; toast(pos.acc ? "Spot saved, good to about " + Math.round(pos.acc * 3.281) + " feet." : "Spot saved."); }
    } catch (e) { toast(e.message); }
    if (fdraft === d) { d.locating = false; if (sheets.length && sheets[sheets.length - 1].type === "findform") renderSheet(); }
  }
  async function addFindPhoto(capture) {
    const d = fdraft;
    try {
      // From the library several photos can be chosen at once. The date and the spot come from the first photo that has them.
      const files = await pickFiles("image/*", capture, true); if (!files.length || fdraft !== d) return;
      const used = [], moved = d.lat != null; let bad = 0;
      if (files.length > 1) { d.reading = files.length; renderSheet(); }
      for (const file of files) {
        let ph; try { ph = await readPhotoFile(file); } catch (e) { bad++; continue; }
        if (fdraft !== d) return;
        d.photos.push({ id: null, blobs: ph, url: URL.createObjectURL(ph.thumb) });
        if (!capture && ph.exif.date && ph.exif.date <= today() && !d.touchedDate && !d.isEdit && !used.includes("date") && ph.exif.date !== d.date) { d.date = ph.exif.date; used.push("date"); }
        if (B.spotFromPhoto(d, ph.exif, !capture)) {
          d.lat = ph.exif.lat; d.lon = ph.exif.lon; d.acc = null; d.spotFrom = "photo"; used.push("spot");
        }
      }
      d.reading = 0;
      if (bad) alert(bad === files.length && bad === 1 ? "That file isn't a photo this app can open." : bad + " of the " + files.length + " files could not be opened as photos.");
      if (used.length) toast("Took the " + used.join(" and ") + " from the photo" + (moved && used.includes("spot") ? ", in place of where you are now." : "."));
    } catch (e) { alert(e.message); }
    d.reading = 0;
    renderSheet();
  }
  function dropFindDraft() { if (fdraft) for (const ph of fdraft.photos) if (ph.url) URL.revokeObjectURL(ph.url); fdraft = null; }
  async function saveFindDraft() {
    if (fdraft.reading) return toast("Still adding the photos.");
    if (nearPlant()) return toast("First say whether this is the same plant as the one already here.");
    const err = B.checkFind(fdraft); if (err) return toast(err);
    if (fdraft.date > today()) return toast("That date is in the future.");
    try {
      const ids = [];
      for (const ph of fdraft.photos) { if (!ph.id) ph.id = await storePhoto(ph.blobs); ids.push(ph.id); }
      const was = fdraft.isEdit ? db.finds.find((f) => f.id === fdraft.id) : null;
      const moved = !!(was && was.from && fdraft.lat != null && (was.lat !== fdraft.lat || was.lon !== fdraft.lon));   // a copy's new spot goes to everyone who has the plant
      const rec = B.saveFind(db, Object.assign({}, fdraft, { photoIds: ids, moveDue: moved || !!(was && was.moveDue) }));
      await Store.saveDB(db);
      for (const old of fdraft.oldPhotoIds) if (!ids.includes(old)) await dropPhoto(old);
      const isNew = !fdraft.isEdit; dropFindDraft();
      sheets = sheets.filter((s) => s.type !== "findform"); if (isNew) sheets.push({ type: "find", id: rec.id });
      toast("Saved."); render();
      if (db.share.auto === "on") await autoShare(); else if (rec.shared) sync(true);
      if (rec.moveDue) sendMoves();
      if (isNew && rec.lat != null) askAuto();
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
      if (hasWaiting()) sync(true);
    } catch (e) { alert("Could not save: " + e.message); }
  }

  // ---------- photos ----------
  // Asks for files: the camera, or the photo library. With many, the library lets several be ticked at once. Always a list.
  function pickFiles(accept, capture, many) {
    return new Promise((resolve) => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = accept; if (capture) inp.setAttribute("capture", "environment"); else if (many) inp.multiple = true;
      inp.style.cssText = "position:fixed;left:-999px;opacity:0"; document.body.appendChild(inp);
      inp.addEventListener("change", () => { resolve(Array.from(inp.files || [])); inp.remove(); });
      inp.addEventListener("cancel", () => { resolve([]); inp.remove(); });
      inp.click();
    });
  }
  const pickFile = async (accept, capture) => (await pickFiles(accept, capture, false))[0] || null;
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
  async function readPhotoFile(file) {
    const exif = B.parseExif(await file.slice(0, 262144).arrayBuffer()), img = await loadImage(file);
    return { full: await shrink(img, 1600, 0.82), thumb: await shrink(img, 320, 0.75), exif };
  }
  async function readPhoto(capture) { const file = await pickFile("image/*", capture); return file ? readPhotoFile(file) : null; }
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
    await Store.share("Sonora Blooms backup " + today() + ".json", file);
  }
  async function restore() {
    const file = await pickFile(".json,application/json"); if (!file) return;
    let data; try { data = JSON.parse(await file.text()); } catch (e) { return alert("That file isn't a Sonora Blooms backup."); }
    if (!data || data.app !== "desert-bloom" || !data.db) return alert("That file isn't a Sonora Blooms backup.");
    const next = B.cleanDB(data.db), n = next.sightings.length, nf = next.finds.length;
    if (!confirm(`Replace everything in this app with the backup from ${B.longDate(data.exported) || "that file"} (${n} sighting${n === 1 ? "" : "s"}, ${nf} saved plant${nf === 1 ? "" : "s"})? What is in the app now will be removed.`)) return;
    try {
      for (const id of photoIds(db)) await Store.deletePhoto(id).catch(() => {});
      for (const id of photoIds(next)) if (data.photos && data.photos[id]) await Store.putPhoto(id, fromB64(data.photos[id]));
      db = next; here = null; findCat = ""; findBy = ""; await Store.saveDB(db); toast("Backup restored."); render();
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
      case "see-shared": { const f = db.finds.find((x) => x.id === top.id); return f && f.from ? openSheet({ type: "remote", id: f.from }) : null; }
      case "mon-test": {
        const f = db.finds.find((x) => x.id === top.id); if (!f) return;
        try {
          const r = await Store.notifyTest({ id: f.id, title: "Time to check on " + B.findTitle(f), body: "This is a test reminder from Sonora Blooms." });
          monitorOff = !!(r && r.allowed === false); renderSheet();
          return toast(monitorOff ? "Notifications are turned off for Sonora Blooms in Settings." : "A test reminder arrives in one minute. Lock the screen or leave the app to see it.");
        } catch (e) { return toast(e.message); }
      }
      case "mon-checked": await setMonitor(top.id, { since: today() }); return toast("Checked. The count starts again from today.");
      case "f-map": return mapFindDraft();
      case "finds-map": return showFindsMap();
      case "find-map": return showFindsMap(top.id);
      case "move-pin": return moveFindPin(top.id);
      case "f-no-loc": fdraft.lat = fdraft.lon = fdraft.acc = null; fdraft.spotFrom = "user"; return renderSheet();
      case "f-same": return addDraftToNear();
      case "f-new": { const n = nearPlant(); if (n) fdraft.notSame = (fdraft.notSame || []).concat(n.find.id); return renderSheet(); }
      case "f-camera": return addFindPhoto(true);
      case "f-library": return addFindPhoto(false);
      case "save-find": return saveFindDraft();
      case "delete-find": {
        const f = db.finds.find((x) => x.id === top.id); if (!f) return;
        const n = B.findPhotoIds(f).length;
        if (!confirm(`Delete ${B.findTitle(f)}${n ? ` and its ${n} photo${n === 1 ? "" : "s"}` : ""}${f.visits.length ? ", with its visits" : ""}?${f.shared ? " It will also come off the list everyone can see." : ""} This can't be undone.`)) return;
        B.removeFind(db, f.id);
        if (f.shared) await unshare(f);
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
      case "share-open": return openSheet({ type: "share", ids: B.listFinds(findsShown(), findCat, null).map((x) => x.find).filter((f) => f.lat != null).map((f) => f.id) });
      case "share-all": top.ids = db.finds.filter((f) => f.lat != null).map((f) => f.id); top.link = null; return renderSheet();
      case "share-none": top.ids = []; top.link = null; return renderSheet();
      case "share-one": return openSheet({ type: "shareone", id: top.id });
      case "share-one-notes": sheets.pop(); return openSheet({ type: "share", ids: [top.id] });
      case "incoming-save": {
        if (top.remote) toast("Copying the plants and photos…");
        const r = top.remote ? await keepShared(top.list) : B.importFinds(db, top.list); await save(); clearHash();
        sheets = []; tab = "finds"; findCat = "";
        toast(r.added ? `Saved ${r.added} plant${r.added === 1 ? "" : "s"}${r.skipped ? "; " + r.skipped + " you already had" : ""}.` : "You already had these.");
        return render();
      }
      case "rules-browse": return withRules(() => { findView = "all"; loadRemote(); });
      case "rules-agree": {
        db.share.name = $("#shName").value.trim().replace(/\s+/g, " ").slice(0, 30); if (!db.share.agreed) db.share.agreed = today();
        if (el.dataset.auto) db.share.auto = el.dataset.auto;
        await save();
        const then = top.then; sheets.pop(); render();
        if (db.share.auto === "on") { const n = await autoShare(); if (n) toast(`Sharing ${n} plant${n === 1 ? "" : "s"} with everyone.`); render(); }
        checkNew(true);
        return then && then();
      }
      case "rules-no": db.share.auto = "off"; await save(); sheets.pop(); toast("Nothing is shared. You can change this under More."); return render();
      case "remote-load": return loadRemote();
      case "share-setup": if (db.share.auto !== "") { db.share.auto = ""; } return openSheet({ type: "rules", ask: true });
      case "name-save": db.share.name = $("#shName2").value.trim().replace(/\s+/g, " ").slice(0, 30); for (const f of db.finds) if (f.shared) f.shared.sent = false; await save(); toast("Saved."); return sync(true);
      case "sync-now": return sync(false);
      case "unhide": db.share.hidden = []; await save(); return render();
      case "pub-share": case "pub-send": {
        const f = db.finds.find((x) => x.id === top.id); if (!f) return;
        return withRules(async () => {
          const page = sheets.find((s) => s.type === "find" && s.id === f.id) || {};
          if (f.held) { f.held = false; await save(); }
          page.busy = true; renderSheet();
          try { await sendFind(f); delete refused[f.id]; toast(name === "pub-share" ? "Shared. Everyone with the app can now see it." : "Sent."); } catch (e) { alert(e.message); }
          page.busy = false; render();
        });
      }
      case "pub-stop": {
        const f = db.finds.find((x) => x.id === top.id); if (!f || !f.shared) return;
        if (!confirm(`Take ${B.findTitle(f)} off the list everyone can see? It stays in your own Finds. Copies other people already saved stay with them.`)) return;
        top.busy = true; renderSheet();
        await unshare(f); f.shared = null; f.held = true; delete refused[f.id]; await save(); top.busy = false;
        if (remote) remote = remote.filter((x) => x.id !== db.share.id + "." + f.id);
        toast(db.share.gone.length ? "It will come off the list when there is a signal." : "No longer shared."); return render();
      }
      case "remote-keep": {
        const x = (remote || []).find((y) => y.id === top.id); if (!x) return;
        top.busy = true; renderSheet();
        try { const r = await keepShared([x]); toast(r.added ? "Copied into your Finds." : "You already have this one."); } catch (e) { alert("Could not copy it: " + e.message); }
        top.busy = false; return render();
      }
      case "remote-keep-all": {
        if (copyNote) return;
        const list = B.copyable(db, B.listRemote(remote || [], findCat, null, db.share.hidden).map((x) => x.find)); if (!list.length) return;
        if (!confirm(`Copy ${list.length} shared plants and their photos into your own Finds? This can take a few minutes and uses your data connection.`)) return;
        return copyMany(list);
      }
      case "copies-update": if (copyNote) return; return updateCopies();
      case "copies-skip": for (const c of B.changedCopies(db, remote || [])) B.skipUpdate(c.copy, c.remote); changed = []; await save(); return render();
      case "fresh-keep": { if (copyNote) return; const list = B.newShared(db, fresh); await toldAll(); if (!list.length) return render(); return copyMany(list); }
      case "fresh-look": await toldAll(); findView = "all"; findCat = ""; window.scrollTo(0, 0); return render();
      case "fresh-skip": await toldAll(); freshIds = new Set(); return render();
      case "remote-report": {
        if (!confirm("Report this plant as offensive, not a plant, or something that should not be public?")) return;
        try { await call("POST", "/finds/" + top.id + "/report", { auth: true, json: { reason: "" } }); toast("Reported. Thank you."); } catch (e) { alert(e.message); }
        return;
      }
      case "remote-hide": {
        const x = (remote || []).find((y) => y.id === top.id); if (!x || !x.owner) return;
        if (!confirm(`Hide every plant shared by ${x.by || "this person"} on this device? You can undo this under More.`)) return;
        db.share.hidden.push(x.owner); await save(); toast("Hidden."); return closeSheet();
      }
      case "link-make": {
        const picked = db.finds.filter((f) => top.ids.includes(f.id)); if (!picked.length) return;
        return withRules(async () => {
          const page = sheets.find((s) => s.type === "share") || {};
          page.busy = "Sending the plants…"; renderSheet();
          try {
            const r = await call("POST", "/links", { auth: true, json: { finds: picked.map(B.shareBody) } }), need = r.need || [];
            for (let i = 0; i < need.length; i++) { page.busy = `Sending photo ${Math.floor(i / 2) + 1} of ${Math.ceil(need.length / 2)}…`; renderSheet(); await sendPhotos([need[i]]); }
            page.link = { url: B.linkURL(r.id), count: picked.length, until: B.ymd(new Date(r.expires)) };
          } catch (e) { alert(e.message); }
          page.busy = ""; renderSheet();
        });
      }
      case "link-copy": {
        try { await navigator.clipboard.writeText(top.link.url); toast("Link copied."); } catch (e) { toast("Press and hold the link above to copy it."); }
        return;
      }
      case "new-visit": return startVisitDraft(top.id, null);
      case "edit-visit": return startVisitDraft(top.id, db.finds.find((f) => f.id === top.id).visits.find((v) => v.id === el.dataset.id));
      case "delete-visit": {
        const f = db.finds.find((x) => x.id === top.id), v = f && f.visits.find((x) => x.id === el.dataset.id); if (!v) return;
        if (!confirm(`Delete the visit from ${B.longDate(v.date)}${v.photoId ? " and its photo" : ""}? This can't be undone.`)) return;
        B.removeVisit(db, f.id, v.id);
        if (v.photoId) await dropPhoto(v.photoId);
        await save(); toast("Deleted."); render();
        if (hasWaiting()) sync(true);
        return;
      }
      case "v-camera": return addVisitPhoto(true);
      case "v-library": return addVisitPhoto(false);
      case "v-no-photo": vdraft.newPhoto = null; vdraft.removePhoto = true; return renderSheet();
      case "save-visit": return saveVisitDraft();
      case "finds-csv": if (!db.finds.length) return toast("No finds saved yet."); return Store.share("Sonora Blooms finds " + today() + ".csv", new Blob([B.findsCsv(db)], { type: "text/csv" })).catch((e) => alert(e.message));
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
      case "csv": if (!realCount()) return toast("Nothing in the log yet."); return Store.share("Sonora Blooms log " + today() + ".csv", new Blob([B.csv(db)], { type: "text/csv" })).catch((e) => alert(e.message));
    }
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("button, a"); if (!el || el.tagName === "A") return;
    if (el.dataset.tab) { tab = el.dataset.tab; sheets = []; draft = null; dropFindDraft(); dropVisitDraft(); window.scrollTo(0, 0); return render(); }
    if (el.dataset.openFind) return openSheet({ type: "find", id: el.dataset.openFind });
    if (el.dataset.openRemote) {   // a shared plant already kept here opens the device's own copy, with its visits and reminders
      const x = (remote || []).find((y) => y.id === el.dataset.openRemote), own = x ? B.localOf(db, x) : null;
      return openSheet(own ? { type: "find", id: own.id } : { type: "remote", id: el.dataset.openRemote });
    }
    if (el.dataset.findView) { findView = el.dataset.findView; findCat = ""; findBy = ""; if (findView === "all" && db.share.agreed && !remote) loadRemote(); return render(); }
    if (el.dataset.openPhoto) return openSheet({ type: "photo", id: el.dataset.openPhoto });
    if (el.dataset.filterCat != null) { findCat = el.dataset.filterCat; return render(); }
    if (el.dataset.cat) { fdraft.category = el.dataset.cat; return renderSheet(); }
    if (el.dataset.by) { fdraft.foundBy = sameCat(el.dataset.by, fdraft.foundBy || "") ? "" : el.dataset.by; return renderSheet(); }
    if (el.dataset.filterBy != null) { findBy = el.dataset.filterBy; return render(); }
    if (el.dataset.dropPhoto) { const gone = fdraft.photos.splice(+el.dataset.dropPhoto, 1)[0]; if (gone && gone.url) URL.revokeObjectURL(gone.url); return renderSheet(); }
    if (el.dataset.act) return void act(el.dataset.act, el);
    if (el.dataset.openPlant) return openSheet({ type: "plant", id: el.dataset.openPlant });
    if (el.dataset.openSighting) return openSheet({ type: "sighting", id: el.dataset.openSighting });
    if (el.dataset.stage) { draft.stage = el.dataset.stage; return renderSheet(); }
    if (el.dataset.color) { sheets[sheets.length - 1].color = el.dataset.color; sheets[sheets.length - 1].name = $("#npName").value; return renderSheet(); }
    if (el.dataset.choose) { draft.plantId = el.dataset.choose; sheets.pop(); return renderSheet(); }
  });
  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (t.id === "fDate") { draft.date = t.value; draft.touchedDate = true; }
    else if (t.id === "fPlace") draft.place = t.value;
    else if (t.id === "fNote") draft.note = t.value;
    else if (t.id === "gCat") fdraft.category = t.value;
    else if (t.id === "gBy") fdraft.foundBy = t.value;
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
      s.ids = ev.target.checked ? s.ids.concat(id) : s.ids.filter((x) => x !== id); s.link = null;
      return renderSheet();
    }
    if (ev.target.dataset && ev.target.dataset.act === "toggle-notify") { db.share.notify = ev.target.checked; if (!db.share.notify) { fresh = []; freshIds = new Set(); } save(); if (db.share.notify) checkNew(true); }
    if (ev.target.dataset && ev.target.dataset.act === "toggle-guide") { db.settings.showGuide = ev.target.checked; save(); render(); }
    if (ev.target.dataset && ev.target.dataset.act === "toggle-autocopy") {
      const on = ev.target.checked, have = remote ? B.copyable(db, remote).filter((f) => !db.share.hidden.includes(f.owner)) : [];
      const all = on && have.length > 0 && confirm(`Also copy the ${have.length} shared plant${have.length === 1 ? "" : "s"} you don't have yet into your Finds now? This fetches their photos and can take a few minutes.`);
      db.share.autoCopy = on; save().then(async () => { render(); if (all) { await toldAll(); copyMany(have); } else if (on) checkNew(true); });
    }
    const act = ev.target.dataset && ev.target.dataset.act, top = sheets[sheets.length - 1];
    if (act === "mon-on" && top) return setMonitor(top.id, { on: ev.target.checked, since: today() });
    if (act === "mon-every" && top) { const n = Math.round(Number(ev.target.value)); return setMonitor(top.id, { every: n >= 1 && n <= 999 ? n : 1 }); }
    if (act === "mon-unit" && top) return setMonitor(top.id, { unit: ev.target.value });
    if (ev.target.dataset && ev.target.dataset.act === "toggle-auto") {
      const n = db.finds.filter((f) => !f.shared && !f.held && !f.from && f.lat != null).length;
      if (ev.target.checked && n && !confirm(`Share your ${n} plant${n === 1 ? "" : "s"} that ${n === 1 ? "is" : "are"} not on the list yet, and every plant you save from now on, with everyone who uses the app?`)) { ev.target.checked = false; return; }
      db.share.auto = ev.target.checked ? "on" : "off"; save().then(async () => { if (db.share.auto === "on") await autoShare(); render(); });
    }
  });

  // ---------- monitored plants: reminders ----------
  const dueNow = (f) => { const d = B.monitorDue(f); return !!d && d <= today(); };
  let monitorSent = null, monitorOff = false;
  // Hands the device the current set of reminders whenever it has changed. Asking for permission happens on the
  // iPhone side, and only when there is a first reminder to set.
  async function monitorSync() {
    if (!Store.notify || window.__bloomDemo) return;
    const items = B.monitorReminders(db, today()), key = JSON.stringify(items);
    if (key === monitorSent || (monitorSent === null && !items.length && !db.finds.some((f) => f.monitor))) { monitorSent = key; return; }
    monitorSent = key;
    try { const r = await Store.notify(items); const off = !!(r && r.allowed === false); if (off !== monitorOff) { monitorOff = off; if (sheets.length && sheets[sheets.length - 1].type === "find") renderSheet(); } } catch (e) { /* no reminders this time */ }
  }
  async function setMonitor(id, patch) {
    const f = db.finds.find((x) => x.id === id); if (!f) return;
    f.monitor = B.cleanMonitor(Object.assign({ on: false, every: B.MONITOR_DEFAULT.every, unit: B.MONITOR_DEFAULT.unit, since: "" }, f.monitor, patch));
    await Store.saveDB(db); renderSheet();
  }
  // A tapped reminder opens its plant.
  window.__bloomOpenFind = (id) => { if (!db || !db.finds.some((f) => f.id === id)) return; tab = "finds"; findView = db.finds.some((f) => f.id === id && !B.isMine(db, f)) ? "copied" : "mine"; sheets = [{ type: "find", id }]; render(); window.scrollTo(0, 0); };
  if (Store.notify) { const rawSave = Store.saveDB.bind(Store); Store.saveDB = async (d) => { await rawSave(d); monitorSync(); }; }

  // ---------- start ----------
  (async function start() {
    try { db = B.cleanDB(await Store.loadDB()); } catch (e) { alert("Could not open your log: " + e.message); }
    if (window.__bloomDemo && !db.sightings.length) db.sightings = B.sampleSightings(today());
    if (window.__bloomDemo && !db.finds.length) { db.finds = B.sampleFinds(today()); here = B.SAMPLE_HERE; }   // screenshot test only
    if (Store.persist) Store.persist();
    render();
    if (Store.pendingOpen && !window.__bloomDemo) { monitorSync(); Store.pendingOpen().then((id) => { if (id) window.__bloomOpenFind(id); }).catch(() => {}); }
    checkIncoming(); window.addEventListener("hashchange", checkIncoming);
    if (!window.__bloomDemo) {
      // what the app does by itself each time it opens or comes back to the front: send what is waiting, and look for new shared plants
      const open = async () => { if (db.share.auto === "on") await autoShare(); else if (hasWaiting()) sync(true); checkNew(); };
      open();
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") open(); });
      if (db.share.agreed && !sheets.length) askAuto();
    }
    if (Store.kind === "web" && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  })();
})();
