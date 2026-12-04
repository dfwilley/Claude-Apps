// Learn One Thing Tonight: the screens. The rules (tonight's pick, the review schedule) live in core.js,
// the topics in topics.js. Everything is saved on the device in browser storage.
(function () {
  "use strict";
  const { CATS, TOPICS } = window.LOT_TOPICS;
  const L = window.LOT;
  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $("#app");
  const TOPIC = {}; TOPICS.forEach((t) => { TOPIC[t.id] = t; });
  const CAT = {}; CATS.forEach((c) => { CAT[c.k] = c; });
  const KEY = "lot.state";

  // Inside the iPhone app the screens can ask the phone for a nightly reminder and the Share sheet.
  const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.lot;
  const IN_APP = !!bridge || document.documentElement.classList.contains("in-app");
  let callId = 0; const waiting = {};
  window.__lotReply = (id, value) => { const f = waiting[id]; delete waiting[id]; if (f) f(value); };
  function native(msg) {
    return new Promise((resolve) => {
      if (!bridge) return resolve(false);
      const id = ++callId; waiting[id] = resolve;
      try { bridge.postMessage(Object.assign({ id }, msg)); } catch { delete waiting[id]; resolve(false); }
    });
  }

  // ---------- saving ----------
  function load() { try { return L.tidy(JSON.parse(localStorage.getItem(KEY) || "null"), CATS); } catch { return L.newState(CATS); } }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("This device's storage is full, so tonight couldn't be saved."); } }
  async function persist() { try { await navigator.storage?.persist?.(); } catch { /* not offered */ } }

  // ---------- little helpers ----------
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch]));
  const today = () => L.dayKey(new Date());
  let toastTimer = null;
  function toast(msg, ms = 2800) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }
  const catLabel = (t) => `<span class="cat-tag">${CAT[t.cat].icon} ${esc(CAT[t.cat].n)}</span>`;
  function statusBadge(rec, day) {
    const st = L.status(rec, day);
    if (st === "new") return `<span class="badge new">New</span>`;
    if (st === "stuck") return `<span class="badge stuck">Stuck ✓</span>`;
    if (st === "due") return `<span class="badge due">Check due</span>`;
    return `<span class="badge learning">Check ${esc(L.shortDay(rec.due))}</span>`;
  }

  // ---------- where we are ----------
  // tab: which bottom tab; view: a topic being read, a question, or tonight's checks, shown over the tab.
  let tab = "tonight", view = null, libFilter = "all", libSearch = "";

  function go(newTab) { tab = newTab; view = null; render(); window.scrollTo(0, 0); }
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));

  function render() {
    document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === tab ? "page" : "false"));
    const day = today();
    const n = L.streak(S, day);
    const pill = $("#streakPill");
    pill.hidden = n < 2; pill.textContent = `🌙 ${n} nights`;
    pill.title = `${n} evenings in a row`;
    if (view) {
      if (view.type === "read") renderRead(day);
      else if (view.type === "quiz") renderQuiz(day);
      else if (view.type === "review") renderReview(day);
    } else if (tab === "tonight") renderTonight(day);
    else if (tab === "library") renderLibrary(day);
    else if (tab === "progress") renderProgress(day);
    else renderSettings(day);
  }

  // ---------- Tonight ----------
  function renderTonight(day) {
    const t = L.tonight(S, day, TOPICS, CATS); save();
    const due = L.dueReviews(S, day, TOPICS);
    let h = `<p class="dateline">${esc(L.longDay(day))}</p>`;

    if (due.length) {
      h += `<section class="card check">
        <h2>Back for a check</h2>
        <p class="soft">${due.length === 1 ? "One topic from" : `${due.length} topics from`} the last few days. One question each, no reading. Let's see what stuck.</p>
        <ul class="plain">${due.map((id) => `<li>${CAT[TOPIC[id].cat].icon} ${esc(TOPIC[id].title)} <span class="soft small">· read ${esc(L.shortDay(S.topics[id].learned))}</span></li>`).join("")}</ul>
        <button class="big primary" type="button" data-act="checks">Check what stuck</button>
      </section>`;
    }

    if (!t) {
      const st = L.stats(S, day, TOPICS);
      h += `<section class="card hero">
        <h2>You've read every topic</h2>
        <p>All ${st.total} topics in the library are read. The checks keep coming back on their days, and new topics arrive with app updates. Any topic can be read again from the Library.</p>
      </section>`;
    } else if (!t.done) {
      const topic = TOPIC[t.id];
      h += `<section class="card hero tonight">
        <p class="eyebrow">${t.extra ? "One more tonight" : "Tonight's one thing"}</p>
        ${catLabel(topic)}
        <h2 class="topic-title">${esc(topic.title)}</h2>
        <p class="tie">Ties to: ${esc(topic.tie)}</p>
        <p class="soft small">About a two-minute read, then one question.</p>
        <button class="big primary" type="button" data-act="read" data-id="${esc(topic.id)}">Read it</button>
        <button class="link-btn" type="button" data-act="swap">Something else tonight</button>
      </section>`;
    } else {
      const topic = TOPIC[t.id], rec = S.topics[t.id];
      const learnedRight = S.log.slice().reverse().find((e) => e.id === t.id && e.kind === "learn");
      h += `<section class="card hero done">
        <p class="eyebrow">Done for tonight ✓</p>
        <h2 class="topic-title">${esc(topic.title)}</h2>
        <p>${learnedRight && learnedRight.right ? "You got tonight's question." : "Tonight's question was a tricky one."} ${rec && rec.due ? `It comes back <b>${esc(L.whenDay(rec.due, day))}</b> to see what stuck.` : ""}</p>
        <div class="key small"><b>The one thing:</b> ${esc(topic.key)}</div>
        <div class="row-btns">
          <button class="chip-btn" type="button" data-act="read" data-id="${esc(topic.id)}">Read it again</button>
          ${L.pickNew(S, day, TOPICS, CATS) ? `<button class="chip-btn" type="button" data-act="another">One more tonight</button>` : ""}
        </div>
      </section>`;
    }

    const st = L.stats(S, day, TOPICS);
    if (st.learned === 0 && !S.log.length) {
      h += `<section class="card soft small">
        <p><b>How it works.</b> Each evening there's one small topic tied to something you do. Read it (about two minutes), answer one question, and it comes back a few days later to see what stuck. Get it right and it waits longer each time; after four right answers in a row it has stuck for good.</p>
        <p>Pick your interests in Settings. Everything stays on this device.</p>
      </section>`;
    } else {
      h += `<p class="soft small center">${st.learned} of ${st.total} topics read · ${st.stuck} stuck for good${st.rememberedPct == null ? "" : ` · ${st.rememberedPct}% remembered at checks`}</p>`;
    }
    if (!IN_APP && !window.matchMedia("(display-mode: standalone)").matches && !navigator.standalone) {
      h += `<p class="soft small center tip">On iPhone: tap Share, then Add to Home Screen, to keep it as an app.</p>`;
    }
    app.innerHTML = h;
  }

  // ---------- reading a topic ----------
  function renderRead(day) {
    const topic = TOPIC[view.id], rec = S.topics[topic.id];
    const tn = S.tonight;
    const canLearn = !rec;
    app.innerHTML = `<button class="back" type="button" data-act="back">‹ ${view.from === "library" ? "Library" : "Tonight"}</button>
      <article class="card reading">
        ${catLabel(topic)}
        <h2 class="topic-title">${esc(topic.title)}</h2>
        <p class="tie">Ties to: ${esc(topic.tie)}</p>
        ${topic.body.map((p) => `<p>${esc(p)}</p>`).join("")}
        <div class="key"><b>The one thing to remember:</b> ${esc(topic.key)}</div>
        <div class="try"><b>Try this:</b> ${esc(topic.try)}</div>
      </article>
      ${canLearn
        ? `<button class="big primary" type="button" data-act="quiz" data-id="${esc(topic.id)}">${tn && tn.day === day && tn.id === topic.id ? "Answer tonight's question" : "Answer its question"}</button>
           ${tn && tn.day === day && !tn.done && tn.id !== topic.id ? `<p class="soft small center">Answering makes this tonight's topic instead of “${esc(TOPIC[tn.id].title)}”, which stays in the library.</p>` : ""}`
        : `<p class="soft small center">${rec.stuck ? "This one has stuck for good." : rec.due ? `Its next check is ${esc(L.whenDay(rec.due, day))}.` : ""}</p>`}`;
    window.scrollTo(0, 0);
  }

  // ---------- tonight's question ----------
  function questionHtml(topic, q, sh, answered, pickedIdx) {
    return `<p class="q">${esc(q.q)}</p>
      <div class="choices">${sh.choices.map((c, i) => {
        let cls = "choice";
        if (answered) cls += i === sh.correct ? " right" : i === pickedIdx ? " wrong" : " dim";
        return `<button class="${cls}" type="button" data-act="answer" data-i="${i}" ${answered ? "disabled" : ""}>${esc(c)}</button>`;
      }).join("")}</div>`;
  }

  function renderQuiz(day) {
    const topic = TOPIC[view.id];
    const q = L.questionFor(topic, null, "learn");
    const sh = L.shuffled(q, topic.id + day);
    let h = `<div class="card quiz">${catLabel(topic)}<h2 class="topic-title">${esc(topic.title)}</h2>${questionHtml(topic, q, sh, view.picked != null, view.picked)}`;
    if (view.picked != null) {
      const right = view.picked === sh.correct, rec = S.topics[topic.id];
      h += `<div class="verdict ${right ? "ok" : "no"}"><b>${right ? "Right." : "Not quite."}</b> ${esc(q.why)}</div>
        <p>${right ? "Nicely done." : "No harm done: that's what the check is for."} It comes back <b>${esc(L.whenDay(rec.due, day))}</b>${rec.due && L.daysBetween(day, rec.due) >= 2 ? ` (${esc(L.shortDay(rec.due))})` : ""} with a different question, to see what stuck.</p>
        <button class="big primary" type="button" data-act="finish">Done for tonight</button>`;
    }
    app.innerHTML = h + `</div>`;
  }

  // ---------- checks: one question each for the topics that are due ----------
  function startChecks(day) {
    const ids = L.dueReviews(S, day, TOPICS);
    if (!ids.length) return;
    view = { type: "review", ids, i: 0, picked: null, results: [] };
    render(); window.scrollTo(0, 0);
  }
  function renderReview(day) {
    if (view.i >= view.ids.length) {
      const right = view.results.filter(Boolean).length;
      app.innerHTML = `<div class="card hero">
        <p class="eyebrow">Checks done</p>
        <h2>${right} of ${view.results.length} stuck</h2>
        <ul class="plain">${view.ids.map((id, i) => {
          const rec = S.topics[id];
          return `<li>${view.results[i] ? "✅" : "🔁"} ${esc(TOPIC[id].title)} <span class="soft small">· ${rec.stuck ? "stuck for good" : `back ${esc(L.whenDay(rec.due, day))}`}</span></li>`;
        }).join("")}</ul>
        <button class="big primary" type="button" data-act="back">${S.tonight && S.tonight.day === day && !S.tonight.done ? "On to tonight's topic" : "Back to Tonight"}</button>
      </div>`;
      return;
    }
    const id = view.ids[view.i], topic = TOPIC[id], rec = S.topics[id];
    const q = view.q || (view.q = L.questionFor(topic, rec, "review"));
    const sh = L.shuffled(q, id + day + "check");
    let h = `<p class="soft small">Check ${view.i + 1} of ${view.ids.length}</p>
      <div class="card quiz">${catLabel(topic)}
      <p class="soft small">From ${esc(L.longDay(rec.learned))}</p>
      <h2 class="topic-title">${esc(topic.title)}</h2>
      ${questionHtml(topic, q, sh, view.picked != null, view.picked)}`;
    if (view.picked != null) {
      const right = view.picked === sh.correct;
      h += `<div class="verdict ${right ? "ok" : "no"}"><b>${right ? "It stuck." : "Not this time."}</b> ${esc(q.why)}</div>`;
      if (!right) h += `<div class="key small"><b>The one thing:</b> ${esc(topic.key)}</div>`;
      h += `<p class="small">${rec.stuck ? "That's four right in a row: this one has stuck for good." : `Next check ${esc(L.whenDay(rec.due, day))}.`}</p>
        <div class="row-btns">${!right ? `<button class="chip-btn" type="button" data-act="read" data-id="${esc(id)}">Read it again</button>` : ""}</div>
        <button class="big primary" type="button" data-act="next-check">${view.i + 1 < view.ids.length ? "Next check" : "Finish"}</button>`;
    }
    app.innerHTML = h + `</div>`;
  }

  // ---------- Library ----------
  function renderLibrary(day) {
    const words = libSearch.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = TOPICS.filter((t) => {
      if (libFilter === "new" && S.topics[t.id]) return false;
      if (libFilter === "read" && !S.topics[t.id]) return false;
      if (CAT[libFilter] && t.cat !== libFilter) return false;
      const hay = (t.title + " " + t.tie + " " + t.body.join(" ")).toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    let h = `<div class="card">
      <input id="libSearch" class="search" type="search" placeholder="Search the topics" value="${esc(libSearch)}" aria-label="Search the topics">
      <div class="chips scroll">${[["all", "All"], ["new", "Not read yet"], ["read", "Read"]].concat(CATS.map((c) => [c.k, `${c.icon} ${c.n}`]))
        .map(([k, n]) => `<button class="chip-btn" type="button" data-act="filter" data-k="${esc(k)}" aria-pressed="${libFilter === k}">${esc(n)}</button>`).join("")}</div>
    </div>`;
    if (!shown.length) h += `<p class="soft center">No topics match.</p>`;
    CATS.forEach((c) => {
      const list = shown.filter((t) => t.cat === c.k);
      if (!list.length) return;
      h += `<h2 class="section">${c.icon} ${esc(c.n)}</h2><div class="card list">${list.map((t) =>
        `<button class="row" type="button" data-act="read" data-id="${esc(t.id)}" data-from="library"><span class="row-title">${esc(t.title)}</span>${statusBadge(S.topics[t.id], day)}</button>`).join("")}</div>`;
    });
    app.innerHTML = h;
    const box = $("#libSearch");
    box.addEventListener("input", () => {
      libSearch = box.value; const pos = box.selectionStart;
      renderLibrary(day); const nb = $("#libSearch"); nb.focus(); try { nb.setSelectionRange(pos, pos); } catch { /* fine */ }
    });
  }

  // ---------- What stuck ----------
  function renderProgress(day) {
    const st = L.stats(S, day, TOPICS);
    const nd = L.nextDue(S, TOPICS);
    const tile = (n, label) => `<div class="tile"><b>${esc(n)}</b><span>${esc(label)}</span></div>`;
    let h = `<div class="tiles">
      ${tile(st.streak, st.streak === 1 ? "evening in a row" : "evenings in a row")}
      ${tile(st.learned, `of ${st.total} topics read`)}
      ${tile(st.stuck, "stuck for good")}
      ${tile(st.rememberedPct == null ? "–" : st.rememberedPct + "%", "remembered at checks")}
    </div>`;
    h += `<div class="card small"><p>${st.evenings} ${st.evenings === 1 ? "evening" : "evenings"} with something learned or checked. ${nd ? `Next check: <b>${esc(L.whenDay(nd, day))}</b>.` : ""}</p>
      <p class="soft">A topic comes back 3 days after you read it, then 7, 21 and 60 days after each right answer. A miss brings it back in 2 days and starts the climb again. Four right in a row and it has stuck for good.</p></div>`;
    const recent = S.log.slice(-30).reverse();
    h += `<h2 class="section">Recent evenings</h2>`;
    if (!recent.length) h += `<p class="soft center">Nothing yet. Tonight's topic is waiting on the Tonight tab.</p>`;
    else {
      let lastDay = "";
      h += `<div class="card list">`;
      recent.forEach((e) => {
        const t = TOPIC[e.id]; if (!t) return;
        if (e.day !== lastDay) { h += `<p class="log-day">${esc(L.longDay(e.day))}</p>`; lastDay = e.day; }
        h += `<button class="row" type="button" data-act="read" data-id="${esc(e.id)}" data-from="library"><span class="row-title">${e.kind === "learn" ? "Read" : "Checked"}: ${esc(t.title)}</span><span class="badge ${e.right ? "stuck" : "due"}">${e.right ? "right" : "missed"}</span></button>`;
      });
      h += `</div>`;
    }
    app.innerHTML = h;
  }

  // ---------- Settings ----------
  function renderSettings() {
    const counts = {}; TOPICS.forEach((t) => { counts[t.cat] = (counts[t.cat] || 0) + 1; });
    let h = `<div class="card">
      <h2>Your interests</h2>
      <p class="soft small">Tonight's topic comes from the ones switched on. Every topic stays in the Library either way.</p>
      ${CATS.map((c) => `<label class="check-row"><input type="checkbox" data-cat="${esc(c.k)}" ${S.settings.cats[c.k] !== false ? "checked" : ""}> <span>${c.icon} ${esc(c.n)} <span class="soft small">(${counts[c.k] || 0})</span></span></label>`).join("")}
    </div>
    <div class="card">
      <h2>Evening reminder</h2>
      <label class="time-row">Remind me at <input type="time" id="remindTime" value="${esc(S.settings.remindTime)}"></label>
      ${IN_APP
        ? `<label class="check-row"><input type="checkbox" id="remindOn" ${S.settings.remind ? "checked" : ""}> <span>A phone notification each evening</span></label>
           <p class="soft small">The iPhone will ask once whether the app may send notifications.</p>`
        : `<button class="big" type="button" data-act="calendar">Add a daily reminder to my calendar</button>
           <p class="soft small">Opens a repeating evening event for your calendar app, in half-hour steps.</p>`}
    </div>
    <div class="card">
      <h2>Reading</h2>
      <label class="check-row"><input type="checkbox" id="bigText" ${S.settings.bigText ? "checked" : ""}> <span>Bigger text</span></label>
    </div>
    <div class="card">
      <h2>Backups</h2>
      <p class="soft small">Your progress is kept on this device only. A backup file can bring it back on a new phone.</p>
      <div class="row-btns">
        <button class="chip-btn" type="button" data-act="backup">Save a backup</button>
        <button class="chip-btn" type="button" data-act="restore">Restore a backup</button>
      </div>
      <button class="link-btn danger" type="button" data-act="reset">Start over (clears all progress)</button>
    </div>
    <p class="soft small center">${TOPICS.length} topics. Nothing is sent anywhere; it works with no signal.</p>`;
    app.innerHTML = h;
    app.querySelectorAll("input[data-cat]").forEach((box) => box.addEventListener("change", () => {
      S.settings.cats[box.dataset.cat] = box.checked;
      if (!L.enabledCats(S, CATS).length || CATS.every((c) => S.settings.cats[c.k] === false)) toast("With none switched on, topics come from all of them.");
      // Tonight's pick follows the new interests unless it's already been read.
      if (S.tonight && S.tonight.day === today() && !S.tonight.done) S.tonight = null;
      save();
    }));
    $("#remindTime").addEventListener("change", (e) => { S.settings.remindTime = e.target.value || "19:30"; save(); if (IN_APP && S.settings.remind) scheduleReminder(); });
    const on = $("#remindOn");
    if (on) on.addEventListener("change", () => { S.settings.remind = on.checked; save(); scheduleReminder(); });
    $("#bigText").addEventListener("change", (e) => { S.settings.bigText = e.target.checked; save(); applyText(); });
  }

  async function scheduleReminder() {
    const [h, m] = (S.settings.remindTime || "19:30").split(":").map(Number);
    const ok = await native({ cmd: "remind", on: !!S.settings.remind, hour: h, minute: m });
    if (S.settings.remind && !ok) {
      S.settings.remind = false; save();
      toast("Notifications are off for this app. Turn them on in the iPhone's Settings, then try again.", 4500);
      if (tab === "settings" && !view) render();
    } else if (S.settings.remind) toast(`Reminder set for ${L.clock(S.settings.remindTime)} each evening.`);
  }
  function applyText() { document.documentElement.classList.toggle("big-text", !!S.settings.bigText); }

  // ---------- backups ----------
  async function saveBackup() {
    const text = L.backup(S);
    const name = `learn-one-thing-backup-${today()}.json`;
    if (bridge) { if (await native({ cmd: "share", name, text })) return; }
    const file = new File([text], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  $("#restoreFile").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      const next = L.readBackup(await f.text(), CATS);
      if (!confirm(`Replace the progress on this device with the backup (${Object.keys(next.topics).length} topics read)?`)) return;
      S = next; save(); applyText(); toast("Backup restored."); go("tonight");
    } catch (err) { toast(err.message, 4000); }
  });

  // ---------- taps ----------
  app.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, day = today();
    if (act === "read") { view = { type: "read", id: b.dataset.id, from: b.dataset.from || (view && view.type === "review" ? "tonight" : tab === "library" ? "library" : "tonight"), back: view && view.type === "review" ? view : null }; render(); }
    else if (act === "back") { view = view && view.back ? view.back : null; render(); window.scrollTo(0, 0); }
    else if (act === "swap") { L.swap(S, day, TOPICS, CATS); save(); render(); }
    else if (act === "another") { L.another(S, day, TOPICS, CATS); save(); render(); }
    else if (act === "quiz") { view = { type: "quiz", id: b.dataset.id, picked: null }; render(); window.scrollTo(0, 0); }
    else if (act === "answer" && view && view.type === "quiz" && view.picked == null) {
      const topic = TOPIC[view.id], q = L.questionFor(topic, null, "learn"), sh = L.shuffled(q, topic.id + day);
      view.picked = Number(b.dataset.i);
      L.learn(S, topic.id, view.picked === sh.correct, day); save(); persist(); render();
    }
    else if (act === "answer" && view && view.type === "review" && view.picked == null) {
      const id = view.ids[view.i], sh = L.shuffled(view.q, id + day + "check");
      view.picked = Number(b.dataset.i);
      const right = view.picked === sh.correct;
      view.results.push(right);
      L.review(S, id, right, day); save(); render();
    }
    else if (act === "next-check") { view.i++; view.picked = null; view.q = null; render(); window.scrollTo(0, 0); }
    else if (act === "finish") { tab = "tonight"; view = null; render(); window.scrollTo(0, 0); }
    else if (act === "checks") startChecks(day);
    else if (act === "filter") { libFilter = b.dataset.k; render(); }
    else if (act === "calendar") {
      const slot = L.reminderSlot(S.settings.remindTime);
      if (slot !== S.settings.remindTime.replace(":", "")) toast(`Reminders come in half-hour steps: using ${L.clock(slot.slice(0, 2) + ":" + slot.slice(2))}.`);
      window.location.href = `reminders/${slot}.ics`;
    }
    else if (act === "backup") saveBackup();
    else if (act === "restore") $("#restoreFile").click();
    else if (act === "reset") {
      if (confirm("Clear every topic read, every check and your settings on this device? This can't be undone.")) {
        S = L.newState(CATS); save(); applyText(); if (IN_APP) native({ cmd: "remind", on: false, hour: 19, minute: 30 }); toast("Starting fresh."); go("tonight");
      }
    }
  });

  // A new evening while the app sat open: start the new day's screen.
  let shownDay = today();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && today() !== shownDay) { shownDay = today(); view = null; tab = "tonight"; render(); }
  });

  applyText();
  go("tonight");
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
