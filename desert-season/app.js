// Desert Season Cards: the screen. The month cards themselves are in core.js.
(function () {
  "use strict";
  const D = window.DSC, G = window.DSG;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const short = (m) => m.name.slice(0, 3);

  // Browser storage can be missing or refuse (private browsing); the app works without it.
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* not kept */ } },
  };

  const today = D.monthIndex(new Date());
  // A scanned QR code opens the page with the month after "#"; otherwise start on this month.
  const asked = D.monthFromHash(location.hash);
  let shown = asked >= 0 ? asked : today;
  // The park guide: null = not in the guide, "" = its list of topics, otherwise a topic id.
  const askedTopic = G.topicFromHash(location.hash);
  let topicId = askedTopic;
  let open = {};   // which lines of the shown card have their extra reading open
  let view = askedTopic === null ? "card" : "guide";

  // ---------- text size ----------
  const SIZES = ["normal", "large", "huge"];
  let size = SIZES.includes(store.get("dsc-size")) ? store.get("dsc-size") : "normal";
  function applySize() { document.documentElement.dataset.size = size; }
  $("sizeBtn").addEventListener("click", () => {
    size = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length];
    store.set("dsc-size", size); applySize();
    toast("Text size: " + size);
  });

  // ---------- month strip ----------
  let firstDraw = true;
  function drawStrip() {
    $("tabs").innerHTML = `<button type="button" data-view="card" class="tab${view !== "guide" ? " on" : ""}"${view !== "guide" ? ' aria-current="true"' : ""}>Month cards</button><button type="button" data-view="guide" class="tab${view === "guide" ? " on" : ""}"${view === "guide" ? ' aria-current="true"' : ""}>Park guide</button>`;
    $("strip").hidden = view === "guide";
    $("strip").innerHTML = D.MONTHS.map((m, i) =>
      `<button type="button" data-m="${i}" class="chip${i === shown && view === "card" ? " on" : ""}${i === today ? " today" : ""}" aria-label="${m.name}${i === today ? " (this month)" : ""}"${i === shown && view === "card" ? ' aria-current="true"' : ""}>${short(m)}</button>`).join("");
    const on = $("strip").querySelector(".on");
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center", behavior: firstDraw ? "auto" : "smooth" });
    firstDraw = false;
  }
  $("strip").addEventListener("click", (e) => {
    const b = e.target.closest("[data-m]"); if (!b) return;
    show(Number(b.dataset.m));
  });

  // ---------- the card ----------
  function drawCard() {
    const m = D.MONTHS[shown];
    const items = m.items.map((item, n) => {
      const [kind, text] = item, k = D.KINDS[kind], more = D.moreFor(item);
      const line = `<span class="kind"><span aria-hidden="true">${k.emoji}</span> ${esc(k.label)}</span><span class="txt">${esc(text)}</span>`;
      if (!more) return `<li>${line}</li>`;
      // A line with more to say is a button; tapping it opens the extra reading underneath.
      return `<li><button type="button" class="line" data-more="${n}" aria-expanded="${open[n] ? "true" : "false"}" aria-controls="more${n}">${line}<span class="hint">${open[n] ? "Less" : "More"} <span class="chev" aria-hidden="true">▾</span></span></button>
        <div class="more" id="more${n}"${open[n] ? "" : " hidden"}><p>${esc(more.text)}</p>${more.source ? `<a href="${esc(more.source.url)}" target="_blank" rel="noopener">Read more: ${esc(more.source.name)}</a>` : ""}</div></li>`;
    }).join("");
    const srcs = m.sources.map((id) => `<a href="${esc(D.SOURCES[id].url)}" target="_blank" rel="noopener">${esc(D.SOURCES[id].name)}</a>`).join("");
    $("app").innerHTML = `
      <article class="card" aria-labelledby="mName">
        <div class="head">
          <div>
            ${shown === today ? '<span class="badge">Right now</span>' : ""}
            <h2 id="mName">${esc(m.name)}</h2>
            <p class="title">${esc(m.title)}</p>
          </div>
          <div class="temps" aria-label="Typical Tucson high ${m.hi} degrees, low ${m.lo} degrees">
            <span class="hi">${m.hi}°</span><span class="lo">${m.lo}°</span><span class="tl">usual high / low</span>
          </div>
        </div>
        <section class="tell">
          <h3>Tell visitors</h3>
          <p>${esc(m.tell)}</p>
        </section>
        <section>
          <h3>What's happening</h3>
          <ul class="items">${items}</ul>
        </section>
        <section class="safety">
          <h3><span aria-hidden="true">⚠️</span> Safety tip</h3>
          <p>${esc(m.safety)}</p>
        </section>
        <div class="actions">
          <button id="shareBtn" type="button" class="share">Share this card</button>
        </div>
        <details class="srcs"><summary>Where this comes from</summary><div>${srcs}</div></details>
      </article>`;
    $("shareBtn").addEventListener("click", showShare);
  }
  $("app").addEventListener("click", (e) => {
    const tb = e.target.closest("[data-topic]"); if (tb) return showGuide(tb.dataset.topic);
    const b = e.target.closest("[data-more]"); if (!b) return;
    const n = b.dataset.more, panel = $("more" + n);
    open[n] = !open[n];
    b.setAttribute("aria-expanded", open[n] ? "true" : "false");
    b.querySelector(".hint").firstChild.textContent = view === "guide" ? (open[n] ? "Close " : "Answer ") : (open[n] ? "Less " : "More ");
    panel.hidden = !open[n];
  });

  // ---------- the park guide ----------
  function drawGuide() {
    if (!topicId) {
      $("app").innerHTML = `
        <article class="card guide">
          <h2>Park guide</h2>
          <p class="title">Saguaro National Park and the desert around it: the questions visitors ask all year.</p>
          <ul class="topics">${G.TOPICS.map((t) => `<li><button type="button" class="topic" data-topic="${esc(t.id)}"><span class="temoji" aria-hidden="true">${t.emoji}</span><span><b>${esc(t.title)}</b><span class="tabout">${esc(t.about)}</span></span><span class="go" aria-hidden="true">›</span></button></li>`).join("")}</ul>
        </article>`;
      return;
    }
    const t = G.topic(topicId);
    const sun = topicId === "sun" ? G.sunToday() : null;
    const entries = t.entries.map((e, n) => {
      const src = G.sourceOf(e);
      return `<li><button type="button" class="line" data-more="${n}" aria-expanded="${open[n] ? "true" : "false"}" aria-controls="more${n}"><span class="txt q">${esc(e[0])}</span><span class="hint"><span>${open[n] ? "Close " : "Answer "}</span><span class="chev" aria-hidden="true">▾</span></span></button>
        <div class="more" id="more${n}"${open[n] ? "" : " hidden"}><p>${esc(e[1])}</p>${src ? `<a href="${esc(src.url)}" target="_blank" rel="noopener">Read more: ${esc(src.name)}</a>` : ""}</div></li>`;
    }).join("");
    $("app").innerHTML = `
      <article class="card guide" aria-labelledby="mName">
        <button id="topicsBtn" type="button" class="backlink"><span aria-hidden="true">‹</span> All topics</button>
        <h2 id="mName" class="th">${esc(t.title)}</h2>
        <p class="title">${esc(t.about)}</p>
        ${sun ? `<section class="tell sun"><h3>Today in Tucson, ${esc(sun.date)}</h3><p><b>Sunrise ${esc(sun.rise)}</b> · <b>Sunset ${esc(sun.set)}</b></p><p class="small">${esc(sun.daylight)} of daylight. Arizona time; the hills can hide the sun a little earlier.</p></section>` : ""}
        <ul class="items qa">${entries}</ul>
        <div class="actions">
          <button id="openAllBtn" type="button" class="share quiet">Open every answer</button>
          <button id="shareBtn" type="button" class="share">Share this page</button>
        </div>
      </article>`;
    $("topicsBtn").addEventListener("click", () => showGuide(""));
    $("shareBtn").addEventListener("click", showShare);
    $("openAllBtn").addEventListener("click", () => { t.entries.forEach((e, n) => { open[n] = true; }); drawGuide(); });
  }
  function showGuide(id) { view = "guide"; topicId = id; open = {}; hideShare(); render(); window.scrollTo(0, 0); }
  $("tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    if (b.dataset.view === "guide") showGuide(""); else show(shown);
  });

  // ---------- about ----------
  function drawAbout() {
    const seen = {};
    const srcs = Object.values(D.SOURCES).concat(Object.values(G.SOURCES)).filter((x) => !seen[x.url] && (seen[x.url] = 1)).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("");
    $("app").innerHTML = `
      <article class="card about">
        <h2>About</h2>
        <p>One card for each month showing what is going on in the Sonoran Desert around Tucson: what is blooming, which birds and animals are about, what the weather is doing, and a safety tip. It opens on this month, so you can answer "What can we see right now?" in a few seconds.</p>
        <p>Swipe left or right, tap a month at the top, or use the arrows. The <b>A A</b> button makes the text bigger for reading with visitors, and <b>Share this card</b> shows a QR code: a visitor points their phone camera at it and the same card opens on their phone. It can also send the month as a text message or email.</p>
        <p>Lines marked <b>More</b> open extra detail when tapped, with a link to the page it came from.</p>
        <p><b>Park guide</b> answers the questions visitors to Saguaro National Park ask all year: the saguaro itself, what to do with an hour or a day, park basics and rules, what that plant or animal is, what to do if something goes wrong, today's sunrise and sunset, nearby places, and the people and history of the park. Hours, fees and closures change, so check the park's own pages or ask at a visitor center.</p>
        <h3>A general guide</h3>
        <p>Nature keeps its own calendar. Wildflowers depend on the winter rain, the monsoon starts early or late, and birds come and go with the weather, so treat each card as "usually" rather than "always". The typical highs and lows are the National Weather Service's 1991-2020 normals for Tucson, rounded. Always check the day's forecast and any heat or flood warnings before heading out.</p>
        <h3>Sources</h3>
        <ul class="srclist">${srcs}</ul>
        <p>The cards are a summary in our own words of what those public pages say. This app is not affiliated with or endorsed by any of them.</p>
        <p><a href="${esc(D.SHARE_URL)}privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>
        <p class="ver">Version ${esc(D.VERSION)}. Works with no signal; nothing you do here leaves the phone. The QR codes are drawn by qrcode-generator by Kazuhiko Arase (MIT license).</p>
        <button id="backBtn" type="button" class="share">Back to ${esc(D.MONTHS[shown].name)}</button>
      </article>`;
    $("backBtn").addEventListener("click", () => show(shown));
  }
  $("aboutBtn").addEventListener("click", () => { view = "about"; render(); window.scrollTo(0, 0); });

  // ---------- sharing ----------
  // The square code, always black on white so a camera can read it in dark mode too.
  function qrSVG(text, label) {
    const q = window.qrcode(0, "M"); q.addData(text, "Byte"); q.make();
    const n = q.getModuleCount(), pad = 4; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + pad} ${r + pad}h1v1h-1z`;
    return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + pad * 2} ${n + pad * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code for the ${esc(label)}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  // "Share this card" opens a sheet with a QR code that leads to this month's card on the web.
  let lastFocus = null;
  function showShare() {
    const inGuide = view === "guide" && topicId;
    const m = inGuide ? { name: "\u201c" + G.topic(topicId).title + "\u201d" } : D.MONTHS[shown];
    const link = inGuide ? G.shareLink(D.SHARE_URL, topicId) : D.shareLink(shown);
    const what = inGuide ? "page" : "card";
    lastFocus = document.activeElement;
    $("sheet").innerHTML = `
      <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
        <h2 id="sheetTitle">Share the ${esc(m.name)} ${what}</h2>
        ${qrSVG(link, m.name + " " + what)}
        <p>Ask your visitor to point their phone camera at this code and tap the link that appears. The ${esc(m.name)} ${what} opens on their phone.</p>
        <p class="small">They need no app, only a signal. Turn the screen brightness up if the camera has trouble.</p>
        <button id="textBtn" type="button" class="share quiet">Send as a text message instead</button>
        <button id="doneBtn" type="button" class="share">Done</button>
      </div>`;
    $("sheet").hidden = false;
    document.body.classList.add("sheet-open");
    $("textBtn").addEventListener("click", share);
    $("doneBtn").addEventListener("click", hideShare);
    $("doneBtn").focus();
  }
  function hideShare() {
    if ($("sheet").hidden) return;
    $("sheet").hidden = true; $("sheet").innerHTML = "";
    document.body.classList.remove("sheet-open");
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }
  $("sheet").addEventListener("click", (e) => { if (e.target === $("sheet")) hideShare(); });

  async function share() {
    const inGuide = view === "guide" && topicId;
    const text = inGuide ? G.shareText(D.SHARE_URL, topicId) : D.shareText(shown);
    const title = inGuide ? "Saguaro National Park: " + G.topic(topicId).title : "The desert in " + D.MONTHS[shown].name;
    // Inside the iPhone app, the phone's own Share sheet does the work.
    const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.share;
    if (native) { native.postMessage(text); return; }
    if (navigator.share) {
      try { await navigator.share({ title, text }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into a message."); }
    catch (e) { window.prompt("Copy this text:", text); }
  }

  // ---------- moving around ----------
  function show(i) { shown = i; view = "card"; open = {}; hideShare(); render(); window.scrollTo(0, 0); }
  window.addEventListener("hashchange", () => {
    const t = G.topicFromHash(location.hash); if (t !== null) return showGuide(t);
    const i = D.monthFromHash(location.hash); if (i >= 0) show(i);
  });
  function render() {
    applySize();
    drawStrip();
    if (view === "about") drawAbout(); else if (view === "guide") drawGuide(); else drawCard();
    document.body.classList.toggle("in-guide", view === "guide");
    $("prevBtn").innerHTML = `<span aria-hidden="true">‹</span> ${short(D.MONTHS[D.step(shown, -1)])}`;
    $("prevBtn").setAttribute("aria-label", "Previous month, " + D.MONTHS[D.step(shown, -1)].name);
    $("nextBtn").innerHTML = `${short(D.MONTHS[D.step(shown, 1)])} <span aria-hidden="true">›</span>`;
    $("nextBtn").setAttribute("aria-label", "Next month, " + D.MONTHS[D.step(shown, 1)].name);
    $("nowBtn").disabled = shown === today && view === "card";
  }
  $("prevBtn").addEventListener("click", () => show(D.step(shown, -1)));
  $("nextBtn").addEventListener("click", () => show(D.step(shown, 1)));
  $("nowBtn").addEventListener("click", () => show(today));
  document.addEventListener("keydown", (e) => {
    if (!$("sheet").hidden) { if (e.key === "Escape") hideShare(); return; }
    if (view !== "card") return;
    if (e.key === "ArrowLeft") show(D.step(shown, -1));
    if (e.key === "ArrowRight") show(D.step(shown, 1));
  });

  // Swipe sideways on the card to change month (a mostly-sideways drag of 60 points or more).
  let sx = null, sy = null;
  $("app").addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  $("app").addEventListener("touchend", (e) => {
    if (sx === null || view !== "card" || !$("sheet").hidden) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(D.step(shown, dx < 0 ? 1 : -1));
  }, { passive: true });

  // ---------- toast ----------
  let tt;
  function toast(msg) {
    const el = $("toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, 2200);
  }

  render();

  // Keep a copy for use with no signal (web version only; the iPhone app carries its own files).
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
