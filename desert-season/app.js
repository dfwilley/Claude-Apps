// Desert Season Cards: the screen. The month cards themselves are in core.js.
(function () {
  "use strict";
  const D = window.DSC;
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
  let open = {};   // which lines of the shown card have their extra reading open
  let view = "card";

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
    const b = e.target.closest("[data-more]"); if (!b) return;
    const n = b.dataset.more, panel = $("more" + n);
    open[n] = !open[n];
    b.setAttribute("aria-expanded", open[n] ? "true" : "false");
    b.querySelector(".hint").firstChild.textContent = open[n] ? "Less " : "More ";
    panel.hidden = !open[n];
  });

  // ---------- about ----------
  function drawAbout() {
    const srcs = Object.values(D.SOURCES).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("");
    $("app").innerHTML = `
      <article class="card about">
        <h2>About</h2>
        <p>One card for each month showing what is going on in the Sonoran Desert around Tucson: what is blooming, which birds and animals are about, what the weather is doing, and a safety tip. It opens on this month, so you can answer "What can we see right now?" in a few seconds.</p>
        <p>Swipe left or right, tap a month at the top, or use the arrows. The <b>A A</b> button makes the text bigger for reading with visitors, and <b>Share this card</b> shows a QR code: a visitor points their phone camera at it and the same card opens on their phone. It can also send the month as a text message or email.</p>
        <p>Lines marked <b>More</b> open extra detail when tapped, with a link to the page it came from.</p>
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
  function qrSVG(text) {
    const q = window.qrcode(0, "M"); q.addData(text, "Byte"); q.make();
    const n = q.getModuleCount(), pad = 4; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + pad} ${r + pad}h1v1h-1z`;
    return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + pad * 2} ${n + pad * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code for the ${esc(D.MONTHS[shown].name)} card"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  // "Share this card" opens a sheet with a QR code that leads to this month's card on the web.
  let lastFocus = null;
  function showShare() {
    const m = D.MONTHS[shown];
    lastFocus = document.activeElement;
    $("sheet").innerHTML = `
      <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
        <h2 id="sheetTitle">Share the ${esc(m.name)} card</h2>
        ${qrSVG(D.shareLink(shown))}
        <p>Ask your visitor to point their phone camera at this code and tap the link that appears. The ${esc(m.name)} card opens on their phone.</p>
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
    const text = D.shareText(shown);
    // Inside the iPhone app, the phone's own Share sheet does the work.
    const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.share;
    if (native) { native.postMessage(text); return; }
    if (navigator.share) {
      try { await navigator.share({ title: "The desert in " + D.MONTHS[shown].name, text }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into a message."); }
    catch (e) { window.prompt("Copy this text:", text); }
  }

  // ---------- moving around ----------
  function show(i) { shown = i; view = "card"; open = {}; hideShare(); render(); window.scrollTo(0, 0); }
  window.addEventListener("hashchange", () => { const i = D.monthFromHash(location.hash); if (i >= 0) show(i); });
  function render() {
    applySize();
    drawStrip();
    if (view === "about") drawAbout(); else drawCard();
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
