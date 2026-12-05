// The Job Jar! web app. All data stays in this browser (localStorage).
(function () {
  "use strict";
  const J = window.JJ;
  const KEY = "jobjar.v1";
  const $app = document.getElementById("app");
  const $modal = document.getElementById("modal");
  const $party = document.getElementById("party");

  let S = load();
  let view = { screen: S.setupDone ? "home" : "welcome", kidId: null, kidTab: "today", guTab: "kids", histKid: "" };
  let today = new Date();
  let drawSheet = null; // redraws the open editor sheet
  let draft = null;

  // ---------- storage ----------
  function load() {
    try { return J.normalize(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) { return J.defaultState(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked: keep going in memory */ }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ---------- helpers ----------
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kid = () => J.kidById(S, view.kidId);
  const stars = (n) => "⭐".repeat(Math.max(0, n));
  // Each chore and reward pays or costs stars or money (cents). `m` below is true for money.
  const amt = (m, n) => J.amountText(m, n); // "3 stars" or "15¢"
  const amtShort = (m, n) => J.amountShort(m, n); // "⭐ 3" or "15¢"
  const amtSay = (m, n) => J.amountSpeech(m, n); // for reading out loud
  const choreAmt = (c) => (c.money ? c.cents : c.stars);

  // ---------- coins ----------
  // One coin seen from above (used as a small icon).
  function coinFace(key, px) {
    const c = J.COINS[key] || J.COINS.quarter;
    const label = c.cents >= 100 ? "$1" : c.cents + "¢";
    return `<svg class="coin" width="${px}" height="${px}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${c.face}" stroke="${c.edge}" stroke-width="3"/><circle cx="20" cy="20" r="13" fill="none" stroke="${c.edge}" stroke-width="1" opacity=".6"/><text x="20" y="24.5" text-anchor="middle" font-size="${label.length > 2 ? 11 : 13}" font-weight="900" font-family="system-ui,sans-serif" fill="${c.edge}">${label}</text></svg>`;
  }
  // A stack of n coins, 10 to a stack, drawn to scale (a nickel is bigger than a dime).
  function coinStack(n, key, scale) {
    const c = J.COINS[key] || J.COINS.quarter;
    const k = scale || 1;
    // Each coin sits a little to the left or right of the one below it, with a dark gap between, so a kid can count them.
    const rx = c.d * 0.82 * k, ry = rx * 0.36, t = 6.5 * k, per = 10, shift = rx * 0.16, gap = 4 * k + shift * 2;
    const cols = Math.max(1, Math.ceil(n / per)), tallest = Math.min(n, per);
    const W = cols * (rx * 2) + (cols - 1) * gap + 4 + shift * 2, H = (tallest - 1) * t + ry * 2 + t + 4;
    const label = c.cents >= 100 ? "$1" : c.cents + "¢";
    let out = "";
    for (let col = 0; col < cols; col++) {
      const count = Math.min(per, n - col * per), mid = 2 + shift + rx + col * (rx * 2 + gap);
      for (let i = 0; i < count; i++) {
        const cy = H - 2 - ry - t - i * t, cx = mid + (i % 2 ? shift : -shift), side = t * 0.72;
        out += `<ellipse cx="${cx}" cy="${cy + side}" rx="${rx}" ry="${ry}" fill="${c.edge}"/><rect x="${cx - rx}" y="${cy}" width="${rx * 2}" height="${side}" fill="${c.edge}"/>` +
          `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c.face}" stroke="${c.edge}" stroke-width="${1.2 * k}"/>`;
        if (i === count - 1) out += `<text x="${cx}" y="${cy + ry * 0.45}" text-anchor="middle" font-size="${Math.round(ry * 1.15)}" font-weight="900" font-family="system-ui,sans-serif" fill="${c.edge}">${label}</text>`;
      }
    }
    return `<svg class="stack" width="${W.toFixed(0)}" height="${H.toFixed(0)}" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" role="img" aria-label="${n} ${esc(n === 1 ? c.name : c.plural)}">${out}</svg>`;
  }
  // A pile of n paper bills of one kind, 10 to a pile, each a little higher than the one below so they can be counted.
  function billStack(n, key, scale) {
    const b = J.BILLS[key], k = scale || 1, per = 10;
    const w = 46 * k, h = 20 * k, step = 5 * k, gap = 6 * k;
    const cols = Math.max(1, Math.ceil(n / per)), tallest = Math.min(n, per);
    const W = cols * w + (cols - 1) * gap + 4, H = (tallest - 1) * step + h + 4;
    const label = "$" + b.cents / 100;
    let out = "";
    for (let col = 0; col < cols; col++) {
      const count = Math.min(per, n - col * per), x = 2 + col * (w + gap);
      for (let i = 0; i < count; i++) {
        const y = H - 2 - h - i * step;
        out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${2 * k}" fill="${b.face}" stroke="${b.edge}" stroke-width="${1.4 * k}"/>` +
          `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${h * 0.42}" ry="${h * 0.34}" fill="none" stroke="${b.edge}" stroke-width="${k}" opacity=".7"/>`;
        if (i === count - 1) out += `<text x="${x + 5 * k}" y="${y + h * 0.42}" font-size="${Math.round(8 * k)}" font-weight="900" font-family="system-ui,sans-serif" fill="${b.edge}">${label}</text>`;
      }
    }
    return `<svg class="stack" width="${W.toFixed(0)}" height="${H.toFixed(0)}" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" role="img" aria-label="${n} ${esc(n === 1 ? b.name : b.plural)}">${out}</svg>`;
  }
  /** Money counted out as the fewest bills and coins, each kind in its own pile. */
  function moneyStacks(cents, scale) {
    const parts = J.countOut(cents);
    if (!parts.length) return "";
    return `<span class="stacks">${parts.map((p) => (J.BILLS[p.key] ? billStack(p.n, p.key, scale) : coinStack(p.n, p.key, scale))).join("")}</span>`;
  }
  /** What a chore pays: piles of money plus "25¢", or a row of stars. */
  function payHTML(money, n, scale) {
    return money ? `<span class="pay">${moneyStacks(n, scale)}<b>${J.money(n)}</b></span>` : stars(n);
  }
  /** A kid's jar total for headers and tiles: stars, money, or both. */
  function balanceHTML(k) {
    const parts = [];
    if (J.usesStars(S) || k.stars) parts.push(`<span class="bal">⭐ ${k.stars}</span>`);
    if (J.usesMoney(S)) parts.push(`<span class="bal">${coinFace("quarter", 26)} ${J.money(k.cents || 0)}</span>`);
    return parts.join(`<span class="and"> </span>`);
  }
  /** "3 stars and $1.25" for reading out loud and labels. */
  function balanceText(k) {
    const parts = [];
    if (J.usesStars(S) || k.stars) parts.push(J.starWord(k.stars));
    if (J.usesMoney(S)) parts.push(J.money(k.cents || 0));
    return parts.join(" and ");
  }
  /** Stars-or-money switch for an editor. */
  const unitSeg = (money, act) => `<div class="seg"><button class="${!money ? "on" : ""}" data-act="${act}" data-m="0">⭐ Stars</button><button class="${money ? "on" : ""}" data-act="${act}" data-m="1">💰 Money</button></div>`;
  /** Builds a money amount by tapping bills and coins. `field` is the draft field (in cents); `max` the most it can be. */
  function moneyPicker(field, max, allowZero) {
    const v = draft[field] || 0;
    return `<div class="money-amt"><output>${v ? J.money(v) : allowZero ? "No limit" : J.money(0)}</output>${v ? `<small>${esc(J.countWords(v))}</small>` : ""}</div>
      <div class="money-pick">${J.PIECES.filter((key) => J.pieceOf(key).cents <= max).map((key) => {
        const p = J.pieceOf(key), face = J.BILLS[key] ? billStack(1, key, 0.9) : coinFace(key, 34);
        return `<button data-act="d-money" data-f="${field}" data-n="${p.cents}" data-max="${max}" aria-label="Add ${esc(p.name)}">${face}<small>+${J.BILLS[key] ? "$" + p.cents / 100 : J.money(p.cents)}</small></button>`;
      }).join("")}</div>
      <div class="actions" style="margin-top:6px"><button class="btn grow" data-act="d-money-back" data-f="${field}"${v ? "" : " disabled"}>↩︎ Take the last one off</button><button class="btn grow" data-act="d-money-clear" data-f="${field}"${v ? "" : " disabled"}>Start over</button></div>
      ${v ? `<div class="pay-preview">${moneyStacks(v, 1.1)}</div>` : ""}`;
  }

  // ---------- kid pictures ----------
  function avatarHTML(k, px) {
    return k.photo ? `<img class="ava" src="${k.photo}" alt="" style="width:${px}px;height:${px}px">` : `<span class="emo" style="font-size:${Math.round(px * 0.9)}px">${k.avatar}</span>`;
  }
  /** Shrinks a chosen picture to a 256-pixel square (cropped to the middle) so it saves quickly. */
  function readPhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || "image/")) return reject(new Error("not a picture"));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const size = 256, side = Math.min(img.naturalWidth, img.naturalHeight);
        const cv = document.createElement("canvas"); cv.width = cv.height = size;
        const ctx = cv.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        const data = cv.toDataURL("image/jpeg", 0.82);
        J.validPhoto(data) ? resolve(data) : reject(new Error("bad picture"));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("can't open")); };
      img.src = url;
    });
  }
  const emojiBox = (field) => `<input class="text emoji-in" data-emoji="${field}" autocomplete="off" autocapitalize="off" placeholder="Tap here for more pictures" aria-label="More pictures: pick any emoji">
    <p class="note emoji-help">Want a different picture? Tap the box above, then tap 🙂 on the keyboard and pick any emoji. On a Windows computer, click the box and press the Windows key and the period key together.</p>`;
  const photoButton = (target) => `<label class="btn photo-btn">📷 Use a photo or picture file<input type="file" accept="image/*" data-photo="${target}" hidden></label>`;
  function fmtWhen(iso) {
    const d = new Date(iso);
    const k = J.dayKey(d), tk = J.dayKey(today), yk = J.dayKey(J.addDays(today, -1));
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    if (k === tk) return "Today " + time;
    if (k === yk) return "Yesterday " + time;
    return d.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric" });
  }
  const shortDay = (key) => J.parseDay(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const timesWord = (n) => (n === 2 ? "Double" : n === 3 ? "Triple" : n + "×");
  /** "Grandma adds half of what each kid earns (stars and money)" */
  function matchText(m) {
    const how = { 25: "a quarter of", 50: "half of", 100: "the same as", 200: "double" }[m.percent] || m.percent + "% of";
    return `${m.who} adds ${how} what each kid earns, stars and money`;
  }
  const sumOf = (o) => Object.keys(o || {}).reduce((a, id) => a + o[id], 0);
  /** "⭐ 4 and $1.20" (what a match added), leaving out a kind that is 0 */
  function bothShort(starsN, cents) {
    const parts = [];
    if (starsN || !cents) parts.push("⭐ " + starsN);
    if (cents) parts.push(J.money(cents));
    return parts.join(" and ");
  }
  function kidStyle(k) { return k ? ` style="--kid:${esc(k.color)}"` : ""; }

  // ---------- sound & voice ----------
  let audio = null;
  function tone(freqs, len) {
    if (!S.settings.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        const t = audio.currentTime + i * len;
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.8);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + len * 2);
      });
    } catch (e) { /* no sound available */ }
  }
  const ding = () => tone([784, 1175], 0.11);
  const fanfare = () => tone([523, 659, 784, 1047, 784, 1047], 0.12);
  function say(text) {
    if (!S.settings.speak || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9; u.pitch = 1.15; u.lang = "en-US";
      speechSynthesis.speak(u);
    } catch (e) { /* no voice available */ }
  }

  // ---------- celebration ----------
  let partyTimer = null;
  function celebrate(pic, title, sub, big) {
    const flyers = [];
    const n = big ? 22 : 10;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, dist = 160 + Math.random() * (big ? 260 : 140);
      flyers.push(`<span class="fly" style="--x:${Math.round(Math.cos(a) * dist)}px;--y:${Math.round(Math.sin(a) * dist)}px;--r:${Math.round(Math.random() * 360)}deg">${i % 5 === 0 && big ? "🎉" : "⭐"}</span>`);
    }
    $party.innerHTML = flyers.join("") + `<div class="card"><div class="pic">${pic}</div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ""}</div>`;
    $party.hidden = false;
    clearTimeout(partyTimer);
    partyTimer = setTimeout(() => { $party.hidden = true; }, big ? 2600 : 1500);
  }
  $party.addEventListener("click", () => { $party.hidden = true; });

  // ---------- sheets ----------
  function openSheet(html) { $modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; $modal.hidden = false; }
  function closeSheet() { $modal.hidden = true; $modal.innerHTML = ""; drawSheet = null; draft = null; }
  $modal.addEventListener("click", (e) => { if (e.target === $modal) closeSheet(); });

  // PIN pad. mode "check": calls ok() on the right PIN. mode "set": asks twice, then calls ok(pin).
  function pinPad(title, mode, ok, cancel) {
    let entry = "", first = "", msg = "";
    const draw = () => {
      const heading = mode === "set" ? (first ? "Type the same 4 numbers again" : title) : title;
      openSheet(`<div class="pin">
        <div class="sheet-head"><span></span><h2></h2><button class="btn" data-act="pin-cancel">Cancel</button></div>
        <div style="font-size:54px">🔒</div><h2>${esc(heading)}</h2>
        <div class="dots" id="dots">${[0, 1, 2, 3].map((i) => `<i class="${i < entry.length ? "on" : ""}"></i>`).join("")}</div>
        <div class="msg">${esc(msg)}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-act="pin-key" data-k="${d}">${d}</button>`).join("")}
          <button class="blank" tabindex="-1"></button><button data-act="pin-key" data-k="0">0</button><button data-act="pin-key" data-k="back" aria-label="Delete">⌫</button></div>
        ${mode === "check" ? `<button class="link" data-act="pin-forgot">Forgot the PIN?</button>` : ""}
      </div>`);
    };
    pinHandler = (k) => {
      if (k === "cancel") { closeSheet(); pinHandler = null; if (cancel) cancel(); return; }
      if (k === "forgot") { pinHandler = null; forgotPin(ok); return; }
      if (k === "back") { entry = entry.slice(0, -1); draw(); return; }
      if (entry.length >= 4) return;
      entry += k; msg = "";
      draw();
      if (entry.length < 4) return;
      setTimeout(() => {
        if (mode === "check") {
          if (entry === S.settings.pin) { pinHandler = null; closeSheet(); ok(); }
          else { entry = ""; msg = "That's not it. Try again."; draw(); const d = document.getElementById("dots"); if (d) d.classList.add("shake"); }
        } else if (!first) { first = entry; entry = ""; draw(); }
        else if (entry === first) { pinHandler = null; closeSheet(); ok(entry); }
        else { first = ""; entry = ""; msg = "Those didn't match. Start again."; draw(); }
      }, 150);
    };
    draw();
  }
  let pinHandler = null;

  function forgotPin(after) {
    const a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4);
    openSheet(`<div class="sheet-head"><h2>Reset the grown-up PIN</h2><button class="btn" data-act="close">Cancel</button></div>
      <p class="note">To make sure you're a grown-up: what is ${a} × ${b}?</p>
      <input class="text" id="forgot" inputmode="numeric" autocomplete="off">
      <div class="actions"><button class="btn primary grow" data-act="forgot-ok" data-ans="${a * b}">Next</button></div>`);
    forgotAfter = after;
    setTimeout(() => { const f = document.getElementById("forgot"); if (f) f.focus(); }, 50);
  }
  let forgotAfter = null;

  /** Runs fn() after a grown-up enters the PIN (or right away if no PIN is set). */
  function grownUp(title, fn) {
    if (J.validPin(S.settings.pin)) pinPad(title, "check", fn);
    else {
      openSheet(`<div class="sheet-head"><h2>${esc(title)}</h2><button class="btn" data-act="close">Cancel</button></div>
        <p class="note">No grown-up PIN is set, so anyone can do this. You can add a PIN in Grown-ups › Settings.</p>
        <div class="actions"><button class="btn primary grow" data-act="nopin-ok">OK, go ahead</button></div>`);
      nopinFn = fn;
    }
  }
  let nopinFn = null;

  // ---------- screens ----------
  function render() {
    today = new Date();
    if (view.screen === "welcome") return renderWelcome();
    if (view.screen === "kid" && kid()) return renderKid();
    if (view.screen === "grownup") return renderGrownup();
    view.screen = "home";
    renderHome();
  }

  function renderWelcome() {
    $app.innerHTML = `<div class="wrap"><div class="welcome">
      <img src="icon.svg" alt="">
      <h1>The Job Jar!</h1>
      <p>A picture chore chart for little helpers. Kids tap a picture when a chore is done and earn a star. Stars fill their jar, and a full jar buys a reward your family picks.</p>
      <p>First, a grown-up picks a 4-number PIN. It keeps kids out of the settings and lets you OK rewards.</p>
      <button class="add" data-act="start">Let's start</button>
      <button class="link" data-act="start-nopin">Skip the PIN for now</button>
    </div></div>`;
  }

  function renderHome() {
    const tiles = S.kids.map((k) => {
      const p = J.progress(S, k.id, today);
      const pct = p.total ? Math.round((p.finished / p.total) * 100) : 0;
      return `<button class="kid-tile" data-act="pick-kid" data-id="${k.id}"${kidStyle(k)} aria-label="${esc(k.name)}, ${esc(balanceText(k))}">
        <div class="face">${avatarHTML(k, 96)}</div><div class="name">${esc(k.name)}</div>
        <div class="stars">${balanceHTML(k)}</div>
        <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      </button>`;
    }).join("");
    $app.innerHTML = `<header class="top"><h1><img src="icon.svg" alt="">The Job Jar!</h1>
        <button class="grownup-btn" data-act="grownups">🔒 Grown-ups</button></header>
      <div class="wrap">
        ${S.kids.length ? `<p class="ask">Who's helping today?</p><div class="kids">${tiles}</div>`
          : `<div class="empty"><span class="big">👋</span>No kids yet. A grown-up can add them in <b>Grown-ups</b>.</div>`}
      </div>`;
  }

  function renderKid() {
    const k = kid();
    let body = "";
    if (view.kidTab === "today") {
      const list = J.choresFor(S, k.id, today);
      const p = J.progress(S, k.id, today);
      const sp = J.specialFor(S, k.id, today), mt = J.matchesFor(S, k.id, today);
      body = (p.allDone ? `<div class="alldone">🎉 All done today! 🎉</div>` : "") +
        (sp ? `<div class="banner special">${sp.pic} ${esc(sp.name)}! ${timesWord(sp.times)} pay today!</div>` : "") +
        mt.map((m) => `<div class="banner match">${m.pic} ${esc(m.who)} is adding to your jar!</div>`).join("") + (list.length ? `<div class="chores">${list.map(({ chore, status }) => `
        <div class="chore ${status}" role="button" tabindex="0" data-act="chore" data-id="${chore.id}" aria-label="${esc(chore.name)}${status === "done" ? ", done" : status === "waiting" ? ", waiting for a grown-up" : ""}">
          <button class="say" data-act="say" data-text="${esc(chore.name)}" aria-label="Say it">🔊</button>
          <div class="pic">${chore.pic}</div><div class="label">${esc(chore.name)}</div><div class="pips">${payHTML(chore.money, J.payFor(S, k.id, chore, today))}</div>
          ${chore.until ? `<div class="ribbon">🌟 Special${chore.until === J.dayKey(today) ? " · last day" : ""}</div>` : chore.once && S.kids.length > 1 && !status ? `<div class="ribbon first">🏁 First one gets it</div>` : ""}
          ${status ? `<div class="mark" aria-hidden="true">${status === "done" ? "✓" : "⏳"}</div>` : ""}
        </div>`).join("")}</div>` : `<div class="empty"><span class="big">🌈</span>No chores today. Enjoy!</div>`);
    } else if (view.kidTab === "prizes") {
      body = `<div class="jar-strip"><img src="icon.svg" alt=""><div><div class="n">${balanceHTML(k)}</div><div class="t">in ${esc(k.name)}'s jar</div></div></div>` +
        (J.usesMoney(S) && k.cents > 0 ? `<div class="jar-money">${moneyStacks(k.cents, 1)}<small>${esc(J.countWords(k.cents))}</small></div>` : "") +
        (S.rewards.length ? `<div class="prizes">${S.rewards.map((r) => {
          const ready = J.canAfford(S, k.id, r.id), have = J.balance(k, r.money), price = J.priceOf(r);
          const showDots = !r.money && price <= 20;
          return `<div class="prize ${ready ? "ready" : ""}">
            <div class="pic">${r.pic}</div><div class="label">${esc(r.name)}</div>
            ${showDots ? `<div class="need" aria-hidden="true">${Array.from({ length: price }, (_, i) => `<span class="${i < have ? "" : "off"}">⭐</span>`).join("")}</div>`
              : `<div class="meter" aria-hidden="true"><i style="width:${Math.min(100, Math.round((have / price) * 100))}%"></i></div>`}
            <div class="cost">${r.money ? "Costs " + J.money(price) : ""}</div>
            <div class="count">${ready ? "You have enough!" : r.money ? `${J.money(Math.min(have, price))} of ${J.money(price)}` : `${Math.min(have, price)} of ${price} ⭐`}</div>
            ${ready ? `<button class="get" data-act="get" data-id="${r.id}">Get it!</button>` : `<button class="say" style="position:static;margin-top:8px" data-act="say" data-text="${esc(r.name)}. ${esc(amtSay(r.money, price - have))} to go." aria-label="Say it">🔊</button>`}
          </div>`;
        }).join("")}</div>` : `<div class="empty"><span class="big">🎁</span>No rewards yet. Ask a grown-up to add some!</div>`);
    } else {
      const wk = J.weekChart(S, k.id, today);
      const tk = J.dayKey(today);
      const icon = (c, chore) => (c === "done" ? (chore.money ? coinFace("quarter", 28) : "⭐") : { waiting: "⏳", "": "○", off: "", future: "" }[c]);
      const showStars = J.usesStars(S), showMoney = J.usesMoney(S);
      body = wk.rows.length ? `<div class="week"><table>
        <thead><tr><th></th>${wk.days.map((d, i) => `<th class="${d === tk ? "today" : ""}" title="${J.DAY_NAMES[i]}">${J.DAY_LETTERS[i]}</th>`).join("")}</tr></thead>
        <tbody>${wk.rows.map((r) => `<tr><td class="pic" title="${esc(r.chore.name)}">${r.chore.pic}<small>${esc(r.chore.name)}</small></td>${r.cells.map((c, i) => `<td class="${c === "off" ? "off" : ""} ${c === "" ? "miss" : ""} ${wk.days[i] === tk ? "today" : ""}">${icon(c, r.chore)}</td>`).join("")}</tr>`).join("")}</tbody>
        <tfoot>${showStars ? `<tr><td class="pic" title="Stars">⭐<small>Stars</small></td>${wk.earned.map((n) => `<td>${n || ""}</td>`).join("")}</tr>` : ""}
          ${showMoney ? `<tr><td class="pic" title="Money">💰<small>Money</small></td>${wk.earnedCents.map((n) => `<td>${n ? J.money(n) : ""}</td>`).join("")}</tr>` : ""}</tfoot>
      </table></div><div class="week-total">This week: ${[showStars ? "⭐ " + wk.total : "", showMoney ? J.money(wk.totalCents) : ""].filter(Boolean).join(" and ")}</div>` : `<div class="empty"><span class="big">📅</span>No chores yet.</div>`;
    }
    $app.innerHTML = `<div${kidStyle(k)}>
      <header class="top kid-head"><button class="round" data-act="home" aria-label="Home">🏠</button>
        <button class="face" data-act="my-pic" aria-label="Change my picture">${avatarHTML(k, 56)}</button><span class="name">${esc(k.name)}</span>
        <span class="pill" aria-label="${esc(balanceText(k))}">${balanceHTML(k)}</span></header>
      <div class="wrap">${body}</div>
      <nav class="tabs">
        <button class="tab ${view.kidTab === "today" ? "on" : ""}" data-act="kid-tab" data-tab="today"><b>✅</b>Today</button>
        <button class="tab ${view.kidTab === "prizes" ? "on" : ""}" data-act="kid-tab" data-tab="prizes"><b>🎁</b>Prizes</button>
        <button class="tab ${view.kidTab === "week" ? "on" : ""}" data-act="kid-tab" data-tab="week"><b>📅</b>My week</button>
      </nav></div>`;
  }

  function renderGrownup() {
    const waiting = J.waitingList(S), paid = J.doneList(S, today);
    const tabs = [["kids", "👧 Kids"], ["chores", "🧹 Chores"], ["rewards", "🎁 Rewards"], ["specials", "🎉 Specials"], ["history", "📜 History"], ["settings", "⚙️ Settings"]];
    if (S.settings.needsApproval || waiting.length || paid.length) tabs.unshift(["check", "✅ Check" + (waiting.length ? ` <span class="badge">${waiting.length}</span>` : "")]);
    if (!tabs.some((t) => t[0] === view.guTab)) view.guTab = "kids";
    let body = "";
    const t = view.guTab;
    if (t === "check") {
      const mult = view.mult || (view.mult = {});
      body = waiting.length ? `<div class="list">${waiting.map((w) => {
        const k = J.kidById(S, w.kidId), key = w.day + "|" + w.kidId + "|" + w.chore.id, n = mult[key] || 1;
        const pay = J.payFor(S, w.kidId, w.chore, J.parseDay(w.day)) * n;
        return `<div class="row check-row"><span class="pic">${w.chore.pic}</span><div class="main"><b>${esc(w.chore.name)}</b><small>${avatarHTML(k, 20)} ${esc(k.name)} · ${w.day === J.dayKey(today) ? "today" : esc(J.parseDay(w.day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }))}</small></div>
          <div class="check-btns"><button class="btn" data-act="reject" data-kid="${w.kidId}" data-chore="${w.chore.id}" data-day="${w.day}" aria-label="Not done">✗</button>
          <span class="times" role="group" aria-label="How many times to pay it"><button data-act="mult" data-key="${key}" data-n="-1" aria-label="One fewer"${n <= 1 ? " disabled" : ""}>−</button><output>×${n}</output><button data-act="mult" data-key="${key}" data-n="1" aria-label="One more"${n >= J.MAX_COUNT ? " disabled" : ""}>+</button></span>
          <button class="btn good" data-act="approve" data-kid="${w.kidId}" data-chore="${w.chore.id}" data-day="${w.day}">✓ ${w.chore.money || pay > 5 ? esc(amtShort(w.chore.money, pay)) : stars(pay)}</button></div></div>`;
      }).join("")}</div>${waiting.length > 1 ? `<button class="add" data-act="approve-all">✓ OK all of them</button>` : ""}` : `<div class="empty"><span class="big">👍</span>Nothing waiting to be checked.</div>`;
      body += `<p class="note">“Grown-up checks chores first” is ${S.settings.needsApproval ? "on" : "off"} (Settings). When it's on, a chore turns yellow ⏳ until you OK it here, then the stars or money go in the jar. Use − and + to pay a chore more than once: ×3 for three goals scored, or ×2 for a job done extra well.</p>`;
      if (paid.length) body += `<div class="section">Paid today</div><div class="list">${paid.map((d) => {
        const k = J.kidById(S, d.kidId), one = J.payFor(S, d.kidId, d.chore, today);
        return `<div class="row"><span class="pic">${d.chore.pic}</span><div class="main"><b>${esc(d.chore.name)}${d.count > 1 ? " ×" + d.count : ""}</b><small>${avatarHTML(k, 20)} ${esc(k.name)} · ${esc(amt(d.chore.money, one * d.count))}</small></div>
          ${d.count < J.MAX_COUNT ? `<button class="btn" data-act="more" data-kid="${d.kidId}" data-chore="${d.chore.id}">+ ${esc(amtShort(d.chore.money, one))} more</button>` : ""}</div>`;
      }).join("")}</div><p class="note">Did it again, or did it extra well? Tap “more” to pay the chore one more time.</p>`;
    } else if (t === "kids") {
      body = (S.kids.length ? `<div class="list">${S.kids.map((k) => `<button class="row" data-act="edit-kid" data-id="${k.id}"><span class="pic">${avatarHTML(k, 40)}</span>
          <div class="main"><b style="color:${esc(k.color)}">${esc(k.name)}</b><small>${J.choresFor(S, k.id, today).length} chores today</small></div><span class="end">${balanceHTML(k).replace(/<svg[\s\S]*?<\/svg>/g, "")} ›</span></button>`).join("")}</div>`
        : `<p class="note">Add each child who will use The Job Jar! on this device. Each gets their own picture, chores and jar for stars and money.</p>`) +
        `<button class="add" data-act="edit-kid">+ Add a kid</button>`;
    } else if (t === "chores") {
      body = `<div class="list">${S.chores.map((c) => `<button class="row" data-act="edit-chore" data-id="${c.id}"><span class="pic">${c.pic}</span>
          <div class="main"><b>${esc(c.name)}</b><small>${daysText(c.days)} · ${whoText(c.kids)}${c.once ? " · once a day" : ""}${rangeText(c) ? " · " + esc(rangeText(c)) : ""}</small></div><span class="end">${c.money ? esc(J.money(c.cents)) : stars(c.stars)} ›</span></button>`).join("")}</div>
        <button class="add" data-act="edit-chore">+ Add a chore</button>
        <p class="note">Pick a picture for each chore so kids who can't read yet know what it is. They can also tap 🔊 to hear it.</p>`;
    } else if (t === "rewards") {
      body = `<div class="list">${S.rewards.map((r) => `<button class="row" data-act="edit-reward" data-id="${r.id}"><span class="pic">${r.pic}</span>
          <div class="main"><b>${esc(r.name)}</b></div><span class="end">${esc(amtShort(r.money, J.priceOf(r)))} ›</span></button>`).join("")}</div>
        <button class="add" data-act="edit-reward">+ Add a reward</button>
        <p class="note">Each reward costs stars or money. When a kid has enough, a “Get it!” button appears. A grown-up enters the PIN to OK it, and the price comes out of the jar.</p>`;
    } else if (t === "specials") {
      const tk = J.dayKey(today);
      const limited = S.chores.filter((c) => c.from || c.until);
      body = `<div class="section">Special days</div>
        ${S.specials.length ? `<div class="list">${S.specials.map((x) => `<button class="row" data-act="edit-special" data-id="${x.id}"><span class="pic">${x.pic}</span>
          <div class="main"><b>${esc(x.name)}</b><small>${esc(shortDay(x.date))}${x.yearly ? ", every year" : ", " + x.date.slice(0, 4)} · ${whoText(x.kids)}</small></div><span class="end">${timesWord(x.times)} ›</span></button>`).join("")}</div>` : ""}
        <button class="add" data-act="edit-special">+ Add a special day</button>
        <p class="note">On a special day, like a birthday, every chore pays double or triple.</p>
        <div class="section">Special chores for a short time</div>
        ${limited.length ? `<div class="list">${limited.map((c) => `<button class="row" data-act="edit-chore" data-id="${c.id}"><span class="pic">${c.pic}</span>
          <div class="main"><b>${esc(c.name)}</b><small>${esc(rangeText(c))}${c.until && c.until < tk ? " · ended" : ""} · ${whoText(c.kids)}</small></div><span class="end">${esc(amtShort(c.money, choreAmt(c)))} ›</span></button>`).join("")}</div>` : ""}
        <button class="add" data-act="edit-chore" data-special="1">+ Add a special chore</button>
        <p class="note">A special chore shows on the kids' charts only between the days you pick, for example “Rake leaves” this weekend.</p>
        <div class="section">Matching from Grandma, Granddad or anyone</div>
        ${S.matches.length ? `<div class="list">${S.matches.map((m) => `<button class="row" data-act="edit-match" data-id="${m.id}"><span class="pic">${m.pic}</span>
          <div class="main"><b>${esc(m.who)}</b><small>${esc(matchText(m))} · ${whoText(m.kids)}${m.until ? (m.until < tk ? " · ended " : " · until ") + esc(shortDay(m.until)) : ""}</small></div><span class="end">${esc(bothShort(sumOf(m.given), sumOf(m.givenCents)))} so far ›</span></button>`).join("")}</div>` : ""}
        <button class="add" data-act="edit-match">+ Add a match</button>
        <p class="note">When someone offers to match what a kid earns, enter it here. The app adds their share each time a chore ${S.settings.needsApproval ? "is OK'd" : "is done"}, and keeps count of how much they have added.</p>`;
    } else if (t === "history") {
      const list = S.log.filter((e) => !view.histKid || e.kid === view.histKid).slice(0, 150);
      body = `<div class="seg" style="margin-bottom:12px"><button class="${!view.histKid ? "on" : ""}" data-act="hist-kid" data-id="">Everyone</button>${S.kids.map((k) => `<button class="${view.histKid === k.id ? "on" : ""}" data-act="hist-kid" data-id="${k.id}">${avatarHTML(k, 22)} ${esc(k.name)}</button>`).join("")}</div>` +
        (list.length ? `<div class="list">${list.map((e) => { const k = J.kidById(S, e.kid); return `<div class="row"><span class="pic">${e.pic || "⭐"}</span>
          <div class="main"><b>${esc(e.text)}</b><small>${k ? avatarHTML(k, 18) + " " + esc(k.name) + " · " : ""}${esc(fmtWhen(e.t))}</small></div>
          <span class="end ${e.delta > 0 ? "plus" : e.delta < 0 ? "minus" : ""}">${e.money ? (e.delta > 0 ? "+" : "") + esc(J.money(e.delta)) : (e.delta > 0 ? "+" : "") + e.delta + " ⭐"}</span></div>`; }).join("")}</div>` : `<div class="empty">Nothing yet.</div>`);
    } else {
      body = `<div class="section">Grown-up PIN</div><div class="list">
          <button class="row" data-act="change-pin"><span class="pic">🔒</span><div class="main"><b>${J.validPin(S.settings.pin) ? "Change the PIN" : "Set a PIN"}</b><small>${J.validPin(S.settings.pin) ? "Needed to open Grown-ups and to OK rewards" : "No PIN: anyone can open Grown-ups"}</small></div><span class="end">›</span></button>
          ${J.validPin(S.settings.pin) ? `<button class="row" data-act="remove-pin"><span class="pic">🔓</span><div class="main"><b>Remove the PIN</b></div></button>` : ""}
        </div>
        <div class="section">Stars and money</div><div class="list">
          ${toggle("money", "New chores and rewards start as money", "Each chore pays stars or money, and each reward costs stars or money. You pick when you add one")}
        </div>
        <p class="note">Kids keep stars and money side by side in their jar. Money shows as bills and coins they can count.</p>
        <div class="section">How it works</div><div class="list">
          ${toggle("needsApproval", "Grown-up checks chores first", "Kids get their stars or money only after you OK each chore")}
          ${toggle("sound", "Sounds", "A happy chime when a chore is done")}
          ${toggle("speak", "Read chores out loud", "Says the chore name when a kid taps 🔊 or finishes a chore")}
        </div>
        <div class="section">Backup</div><div class="list">
          <button class="row" data-act="backup"><span class="pic">💾</span><div class="main"><b>Save a backup file</b><small>Kids, chores, rewards, stars and money</small></div></button>
          <label class="row" style="cursor:pointer"><span class="pic">📂</span><div class="main"><b>Restore from a backup file</b><small>Replaces what's on this device</small></div><input type="file" accept=".json,application/json" id="restore" hidden></label>
        </div>
        <div class="section">Start over</div><div class="list">
          <button class="row" data-act="erase"><span class="pic">🗑️</span><div class="main"><b style="color:var(--red)">Erase everything</b><small>Removes all kids, chores, rewards, stars and money on this device</small></div></button>
        </div>
        <p class="note">Everything stays on this device. Nothing is sent anywhere. Version 1.2.</p>`;
    }
    $app.innerHTML = `<header class="top"><h1>Grown-ups</h1><button class="btn primary" data-act="home">Done</button></header>
      <div class="wrap gu"><div class="gu-tabs">${tabs.map(([id, label]) => `<button class="${view.guTab === id ? "on" : ""}" data-act="gu-tab" data-tab="${id}">${label}</button>`).join("")}</div>${body}</div>`;
    const r = document.getElementById("restore");
    if (r) r.addEventListener("change", restore);
  }

  function toggle(key, title, sub) {
    return `<label class="toggle-row"><span>${esc(title)}<small>${esc(sub)}</small></span><input type="checkbox" class="switch" data-set="${key}" ${S.settings[key] ? "checked" : ""}></label>`;
  }
  function daysText(days) {
    if (!days || days.length === 7) return "Every day";
    const s = days.slice().sort().join("");
    if (s === "12345") return "School days";
    if (s === "06") return "Weekends";
    return days.slice().sort().map((d) => J.DAY_NAMES[d].slice(0, 3)).join(", ");
  }
  /** "Nov 5 – Nov 7" for a chore that only shows for a while. */
  function rangeText(c) {
    if (c.from && c.until) return c.from === c.until ? "only " + shortDay(c.from) : shortDay(c.from) + " – " + shortDay(c.until);
    if (c.until) return "until " + shortDay(c.until);
    if (c.from) return "from " + shortDay(c.from);
    return "";
  }
  function whoText(ids) {
    if (!ids || !ids.length) return "Everyone";
    return ids.map((id) => { const k = J.kidById(S, id); return k ? k.name : ""; }).filter(Boolean).join(", ") || "Everyone";
  }

  // ---------- editors ----------
  function picGrid(list, current, act) {
    // A picture typed from the emoji keyboard isn't in the list: show it first so it can be seen as chosen.
    if (current && !list.some((p) => (Array.isArray(p) ? p[0] : p) === current)) list = [[current, ""]].concat(list);
    return `<div class="picks">${list.map((p) => { const pic = Array.isArray(p) ? p[0] : p, name = Array.isArray(p) ? p[1] : ""; return `<button class="${pic === current ? "on" : ""}" data-act="${act}" data-pic="${pic}" data-name="${esc(name)}" title="${esc(name)}" aria-label="${esc(name || pic)}">${pic}</button>`; }).join("")}</div>`;
  }

  function editKid(id) {
    const k = id ? J.kidById(S, id) : null;
    const used = S.kids.map((x) => x.avatar);
    draft = k ? Object.assign({}, k) : { id: null, name: "", avatar: J.AVATARS.find((a) => !used.includes(a)) || J.AVATARS[0], color: J.COLORS[S.kids.length % J.COLORS.length], give: 1 };
    draft.give = 1; draft.giveCents = 0; draft.giveMoney = J.usesMoney(S) && !J.usesStars(S);
    draft.photo = draft.photo || "";
    drawSheet = () => {
      openSheet(`<div class="sheet-head"><h2>${k ? "Edit " + esc(k.name) : "Add a kid"}</h2><button class="btn" data-act="close">Cancel</button></div>
        <label class="field" for="nm">Name</label><input class="text" id="nm" value="${esc(draft.name)}" maxlength="20" autocomplete="off" placeholder="First name">
        <span class="field">Picture (so they can find their own chart)</span>
        ${draft.photo ? `<div class="photo-row"><img class="ava" src="${draft.photo}" alt="" style="width:72px;height:72px"><button class="btn" data-act="d-nophoto">Remove photo</button></div>` : ""}
        ${photoButton("draft")}
        ${picGrid(J.AVATARS, draft.photo ? "" : draft.avatar, "d-avatar")}
        ${emojiBox("avatar")}
        <span class="field">Color</span><div class="colors">${J.COLORS.map((c) => `<button class="${c === draft.color ? "on" : ""}" style="background:${c}" data-act="d-color" data-c="${c}" aria-label="Color ${c}"></button>`).join("")}</div>
        ${k ? `<span class="field">In the jar: ⭐ ${k.stars} stars and ${J.money(k.cents || 0)}${k.cents ? " (" + esc(J.countWords(k.cents)) + ")" : ""}</span>
          <span class="field">Give or take away</span>${unitSeg(draft.giveMoney, "d-give-unit")}
          ${draft.giveMoney ? moneyPicker("giveCents", 2000) : `<div class="stepper" style="margin-top:10px"><button data-act="d-give" data-n="-1" aria-label="Less">−</button><output>${draft.give}</output><button data-act="d-give" data-n="1" aria-label="More">+</button></div>`}
          <input class="text" id="why" placeholder="Why? (optional, e.g. Helped Grandma)" maxlength="40" style="margin-top:10px">
          ${(() => { const n = draft.giveMoney ? draft.giveCents : draft.give, off = draft.giveMoney && !n ? " disabled" : ""; return `<div class="actions"><button class="btn good grow" data-act="give" data-sign="1"${off}>Give ${esc(amt(draft.giveMoney, n))}</button><button class="btn grow" data-act="give" data-sign="-1"${off}>Take away ${esc(amt(draft.giveMoney, n))}</button></div>`; })()}
          ${k.cents > 0 ? `<div class="actions"><button class="btn grow" data-act="payout">💵 I paid ${esc(k.name)} ${J.money(k.cents)} (empty the money; stars stay)</button></div>` : ""}` : ""}
        <div class="actions">${k ? `<button class="btn danger" data-act="del-kid">Remove</button>` : ""}<button class="btn primary grow" data-act="save-kid">Save</button></div>`);
    };
    drawSheet();
  }

  function editChore(id, special) {
    const c = id ? J.choreById(S, id) : null;
    draft = c ? JSON.parse(JSON.stringify(c)) : { id: null, pic: "🛏️", name: "", money: !!S.settings.money, stars: 1, cents: 25, days: J.ALL_DAYS.slice(), kids: [], from: "", until: "", once: false };
    if (!c && special) { draft.pic = "🧹"; draft.from = J.dayKey(today); draft.until = J.dayKey(J.addDays(today, 6)); }
    draft.limited = !!(draft.from || draft.until);
    drawSheet = () => {
      openSheet(`<div class="sheet-head"><h2>${c ? "Edit chore" : "Add a chore"}</h2><button class="btn" data-act="close">Cancel</button></div>
        <span class="field">Picture</span>${picGrid(J.CHORE_PICS, draft.pic, "d-pic")}
        ${emojiBox("pic")}
        <label class="field" for="nm">Name (read out loud when a kid taps 🔊)</label><input class="text" id="nm" value="${esc(draft.name)}" maxlength="30" autocomplete="off" placeholder="Make bed">
        <span class="field">It pays</span>${unitSeg(draft.money, "d-unit")}
        ${draft.money ? `<span class="field">How much (tap bills and coins to add them up)</span>${moneyPicker("cents", J.MAX_CENTS)}`
        : `<span class="field">Stars it earns</span><div class="seg">${[1, 2, 3, 4, 5].concat(draft.stars > 5 ? [draft.stars] : []).map((n) => `<button class="${draft.stars === n ? "on" : ""}" data-act="d-stars" data-n="${n}">${n > 5 ? "⭐ " + n : stars(n)}</button>`).join("")}</div>`}
        <span class="field">Which days</span><div class="seg">${J.ALL_DAYS.map((d) => `<button class="${draft.days.includes(d) ? "on" : ""}" data-act="d-day" data-d="${d}" aria-label="${J.DAY_NAMES[d]}">${J.DAY_NAMES[d].slice(0, 3)}</button>`).join("")}
          <button data-act="d-everyday">Every day</button></div>
        <span class="field">Who does it</span><div class="seg"><button class="${!draft.kids.length ? "on" : ""}" data-act="d-kid" data-id="">Everyone</button>${S.kids.map((k) => `<button class="${draft.kids.includes(k.id) ? "on" : ""}" data-act="d-kid" data-id="${k.id}">${avatarHTML(k, 22)} ${esc(k.name)}</button>`).join("")}</div>
        <label class="toggle-row" style="margin-top:14px"><span>Only needs doing once a day<small>The first kid to do it gets it. Then it leaves the other kids' lists until tomorrow</small></span><input type="checkbox" class="switch" data-draft="once" ${draft.once ? "checked" : ""}></label>
        <label class="toggle-row"><span>Special chore for a short time<small>Shows on the charts only between two days</small></span><input type="checkbox" class="switch" data-draft="limited" ${draft.limited ? "checked" : ""}></label>
        ${draft.limited ? `<div class="dates"><label>First day<input class="text" type="date" data-draft="from" value="${esc(draft.from || "")}"></label><label>Last day<input class="text" type="date" data-draft="until" value="${esc(draft.until || "")}"></label></div>` : ""}
        <div class="actions">${c ? `<button class="btn danger" data-act="del-chore">Delete</button>` : ""}<button class="btn primary grow" data-act="save-chore">Save</button></div>`);
    };
    drawSheet();
  }

  function editReward(id) {
    const r = id ? J.rewardById(S, id) : null;
    draft = r ? Object.assign({}, r) : { id: null, pic: "🍦", name: "", money: !!S.settings.money, cost: 10, cents: 500 };
    drawSheet = () => {
      openSheet(`<div class="sheet-head"><h2>${r ? "Edit reward" : "Add a reward"}</h2><button class="btn" data-act="close">Cancel</button></div>
        <span class="field">Picture</span>${picGrid(J.REWARD_PICS, draft.pic, "d-pic")}
        <label class="field" for="nm">Name</label><input class="text" id="nm" value="${esc(draft.name)}" maxlength="30" autocomplete="off" placeholder="Ice cream trip">
        <span class="field">It costs</span>${unitSeg(draft.money, "d-unit")}
        ${draft.money ? `<span class="field">How much (tap bills and coins to add them up)</span>${moneyPicker("cents", J.MAX_PRICE_CENTS)}`
        : `<span class="field">Stars it costs</span>
        <div class="stepper"><button data-act="d-cost" data-n="-5" aria-label="5 less">−5</button><button data-act="d-cost" data-n="-1" aria-label="Less">−</button><output>${esc(amtShort(false, draft.cost))}</output><button data-act="d-cost" data-n="1" aria-label="More">+</button><button data-act="d-cost" data-n="5" aria-label="5 more">+5</button></div>`}
        <p class="note">Tip: a small treat that takes a few days to earn keeps young kids excited; save bigger trips for a week or two of chores.</p>
        <div class="actions">${r ? `<button class="btn danger" data-act="del-reward">Delete</button>` : ""}<button class="btn primary grow" data-act="save-reward">Save</button></div>`);
    };
    drawSheet();
  }

  const SPECIAL_PICS = [["🎂", "Birthday"], ["🎉", "Special day"], ["🎄", "Christmas"], ["🎃", "Halloween"], ["🦃", "Thanksgiving"], ["🐣", "Easter"], ["🎆", "Fourth of July"], ["❄️", "Snow day"], ["🏖️", "Vacation day"], ["🏫", "Last day of school"], ["👵", "Grandparents' visit"], ["⭐", "Bonus day"]];
  const MATCH_PICS = [["👵", "Grandma"], ["👴", "Granddad"], ["🧓", "Nana"], ["👩", "Aunt"], ["👨", "Uncle"], ["💝", "A helper"]];
  const kidSeg = () => `<div class="seg"><button class="${!draft.kids.length ? "on" : ""}" data-act="d-kid" data-id="">Everyone</button>${S.kids.map((k) => `<button class="${draft.kids.includes(k.id) ? "on" : ""}" data-act="d-kid" data-id="${k.id}">${avatarHTML(k, 22)} ${esc(k.name)}</button>`).join("")}</div>`;

  function editSpecial(id) {
    const x = id ? S.specials.find((s) => s.id === id) : null;
    draft = x ? JSON.parse(JSON.stringify(x)) : { id: null, pic: "🎂", name: "", date: J.dayKey(today), yearly: true, times: 2, kids: [] };
    drawSheet = () => {
      openSheet(`<div class="sheet-head"><h2>${x ? "Edit special day" : "Add a special day"}</h2><button class="btn" data-act="close">Cancel</button></div>
        <span class="field">Picture</span>${picGrid(SPECIAL_PICS, draft.pic, "d-pic2")}
        <label class="field" for="nm">Name (kids see this on the day)</label><input class="text" id="nm" value="${esc(draft.name)}" maxlength="30" autocomplete="off" placeholder="Ava's birthday">
        <div class="dates"><label>Which day<input class="text" type="date" data-draft="date" value="${esc(draft.date)}"></label></div>
        <div class="seg" style="margin-top:10px"><button class="${draft.yearly ? "on" : ""}" data-act="d-yearly" data-y="1">Every year</button><button class="${!draft.yearly ? "on" : ""}" data-act="d-yearly" data-y="0">Just this once</button></div>
        <span class="field">What chores pay that day</span><div class="seg">${[2, 3].map((n) => `<button class="${draft.times === n ? "on" : ""}" data-act="d-times" data-n="${n}">${timesWord(n)}</button>`).join("")}</div>
        <span class="field">Who it's for</span>${kidSeg()}
        <div class="actions">${x ? `<button class="btn danger" data-act="del-special">Delete</button>` : ""}<button class="btn primary grow" data-act="save-special">Save</button></div>`);
    };
    drawSheet();
  }

  function editMatch(id) {
    const m = id ? S.matches.find((x) => x.id === id) : null;
    draft = m ? { id: m.id, pic: m.pic, name: m.who, percent: m.percent, kids: m.kids.slice(), until: m.until, cap: m.cap, capCents: m.capCents || 0 } : { id: null, pic: "👵", name: "Grandma", percent: 100, kids: [], until: "", cap: 0, capCents: 0 };
    draft.limited = !!draft.until;
    drawSheet = () => {
      const preview = { who: draft.name.trim() || "they", percent: draft.percent };
      openSheet(`<div class="sheet-head"><h2>${m ? "Edit match" : "Add a match"}</h2><button class="btn" data-act="close">Cancel</button></div>
        <span class="field">Who is matching</span>${picGrid(MATCH_PICS, draft.pic, "d-pic2")}
        <input class="text" id="nm" value="${esc(draft.name)}" maxlength="20" autocomplete="off" placeholder="Grandma">
        <span class="field">How much they add</span><div class="seg">${J.MATCH_PERCENTS.map((n) => `<button class="${draft.percent === n ? "on" : ""}" data-act="d-percent" data-n="${n}">${{ 25: "A quarter", 50: "Half", 100: "The same", 200: "Double" }[n]}</button>`).join("")}</div>
        <p class="note">${esc(matchText(preview))}.</p>
        <span class="field">Whose earnings they match</span>${kidSeg()}
        <span class="field">The most stars they will add for each kid</span>
        <div class="stepper"><button data-act="d-cap" data-n="-5" aria-label="5 less">−5</button><button data-act="d-cap" data-n="-1" aria-label="Less">−</button><output>${draft.cap ? esc(amtShort(false, draft.cap)) : "No limit"}</output><button data-act="d-cap" data-n="1" aria-label="More">+</button><button data-act="d-cap" data-n="5" aria-label="5 more">+5</button></div>
        <span class="field">The most money they will add for each kid</span>${moneyPicker("capCents", 10000, true)}
        <label class="toggle-row" style="margin-top:14px"><span>The match has a last day<small>Chores done after that day aren't matched</small></span><input type="checkbox" class="switch" data-draft="limited" ${draft.limited ? "checked" : ""}></label>
        ${draft.limited ? `<div class="dates"><label>Last day<input class="text" type="date" data-draft="until" value="${esc(draft.until || J.dayKey(J.addDays(today, 30)))}"></label></div>` : ""}
        ${m ? `<p class="note">${esc(m.who)} has added ${esc(bothShort(sumOf(m.given), sumOf(m.givenCents)))} so far${S.kids.some((k) => m.given[k.id] || (m.givenCents || {})[k.id]) ? ": " + S.kids.filter((k) => m.given[k.id] || (m.givenCents || {})[k.id]).map((k) => esc(k.name) + " " + esc(bothShort(m.given[k.id] || 0, (m.givenCents || {})[k.id] || 0))).join(", ") : ""}.${sumOf(m.givenCents) ? " The money is what they owe the jar." : ""}</p>` : `<p class="note">Matching starts with chores finished from now on.</p>`}
        <div class="actions">${m ? `<button class="btn danger" data-act="del-match">Stop</button>` : ""}<button class="btn primary grow" data-act="save-match">Save</button></div>`);
    };
    drawSheet();
  }

  function keepName() { const n = document.getElementById("nm"); if (n && draft) draft.name = n.value; }

  // ---------- backup ----------
  function backup() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "The Job Jar backup " + J.dayKey(new Date()) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function restore(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    f.text().then((t) => {
      const data = JSON.parse(t);
      if (!data || !Array.isArray(data.kids) || !Array.isArray(data.chores)) throw new Error("not a Job Jar backup");
      if (!confirm("Replace everything on this device with the backup from that file?")) return;
      S = J.normalize(data); S.setupDone = true; save(); render();
      alert("Backup restored.");
    }).catch(() => alert("That file isn't a Job Jar backup."));
  }

  // ---------- actions ----------
  const act = {
    start() { pinPad("Pick a 4-number grown-up PIN", "set", (pin) => { S.settings.pin = pin; finishSetup(); }); },
    "start-nopin"() { finishSetup(); },
    home() { view.screen = "home"; render(); },
    grownups() { grownUp("Grown-ups only", () => { view.screen = "grownup"; view.mult = {}; if (J.waitingList(S).length) view.guTab = "check"; render(); }); },
    "pick-kid"(d) { view.screen = "kid"; view.kidId = d.id; view.kidTab = "today"; render(); const k = kid(); if (k) say("Hi " + k.name + "!"); },
    "kid-tab"(d) { view.kidTab = d.tab; render(); window.scrollTo(0, 0); },
    say(d) { say(d.text); },
    chore(d) {
      const k = kid(), c = J.choreById(S, d.id);
      if (!k || !c) return;
      const st = J.statusOf(S, k.id, c.id, today);
      if (st) {
        openSheet(`<div style="text-align:center"><div style="font-size:80px">${c.pic}</div><h2 style="font-size:26px;margin:6px 0 18px">${esc(c.name)}</h2>
          <div class="actions"><button class="btn grow" style="font-size:22px;padding:18px" data-act="undo" data-id="${c.id}">↩️ Not done yet</button>
          <button class="btn good grow" style="font-size:22px;padding:18px" data-act="close">${st === "done" ? "✓ It's done!" : "⏳ Keep waiting"}</button></div></div>`);
        say(st === "done" ? c.name + ". Done!" : c.name + ". Waiting for a grown-up.");
        return;
      }
      const had = J.balance(k, c.money);
      const got = J.markDone(S, k.id, c.id, today);
      const extra = J.balance(k, c.money) - had - got; // added by someone's match
      const amt = (n) => J.amountText(c.money, n), amtSay = (n) => J.amountSpeech(c.money, n);
      const plus = got ? "+" + amt(got) + (extra > 0 ? " and +" + amt(extra) + " match" : "") : "";
      save(); render(); ding();
      const p = J.progress(S, k.id, today);
      if (p.allDone) {
        setTimeout(fanfare, 250);
        celebrate("🏆", "All done today!", plus, true);
        say("Great job " + k.name + "! All your chores are done!");
      } else if (got) {
        celebrate(c.pic, "Great job!", plus);
        say(c.name + ". Great job! " + amtSay(got) + "!" + (extra > 0 ? " And " + amtSay(extra) + " more from a match!" : ""));
      } else {
        celebrate("⏳", "Nice work!", "A grown-up will check it");
        say("Nice work! A grown-up will check it.");
      }
    },
    undo(d) { const k = kid(); J.undo(S, k.id, d.id, today); save(); closeSheet(); render(); },
    get(d) {
      const k = kid(), r = J.rewardById(S, d.id);
      if (!k || !r) return;
      say("Ask a grown-up for " + r.name + "!");
      grownUp("Grown-up: OK " + r.name + " for " + k.name + "?", () => {
        if (J.redeem(S, k.id, r.id)) {
          save(); render(); fanfare();
          celebrate(r.pic, r.name + "!", "−" + amt(r.money, J.priceOf(r)), true);
          say("Hooray! " + r.name + "!");
        }
      });
    },
    "gu-tab"(d) { view.guTab = d.tab; render(); },
    "hist-kid"(d) { view.histKid = d.id; render(); },
    mult(d) { const m = view.mult || (view.mult = {}); m[d.key] = Math.max(1, Math.min(J.MAX_COUNT, (m[d.key] || 1) + Number(d.n))); render(); },
    approve(d) { const key = d.day + "|" + d.kid + "|" + d.chore; J.approve(S, d.kid, d.chore, d.day, null, (view.mult || {})[key] || 1); if (view.mult) delete view.mult[key]; save(); render(); ding(); },
    more(d) { if (J.addMore(S, d.kid, d.chore, J.dayKey(today), 1)) { save(); render(); ding(); } },
    reject(d) { J.reject(S, d.kid, d.chore, d.day); save(); render(); },
    "approve-all"() { const m = view.mult || {}; J.waitingList(S).forEach((w) => J.approve(S, w.kidId, w.chore.id, w.day, null, m[w.day + "|" + w.kidId + "|" + w.chore.id] || 1)); view.mult = {}; save(); render(); fanfare(); },
    "edit-kid"(d) { editKid(d.id); },
    "edit-chore"(d) { editChore(d.id, d.special); },
    "edit-special"(d) { editSpecial(d.id); },
    "edit-match"(d) { editMatch(d.id); },
    "d-times"(d) { keepName(); draft.times = Number(d.n); drawSheet(); },
    "d-yearly"(d) { keepName(); draft.yearly = d.y === "1"; drawSheet(); },
    "d-percent"(d) { keepName(); draft.percent = Number(d.n); drawSheet(); },
    "d-cap"(d) { keepName(); draft.cap = Math.max(0, Math.min(1000, draft.cap + Number(d.n))); drawSheet(); },
    "d-pic2"(d) { keepName(); draft.pic = d.pic; if (d.name && (!draft.name.trim() || SPECIAL_PICS.concat(MATCH_PICS).some((p) => p[1] === draft.name))) draft.name = d.name; drawSheet(); },
    "save-special"() {
      keepName();
      const name = draft.name.trim();
      if (!name) { const n = document.getElementById("nm"); n.focus(); n.placeholder = "Type a name first"; return; }
      if (!J.validDay(draft.date)) { alert("Pick the day."); return; }
      const x = { pic: draft.pic, name, date: draft.date, yearly: !!draft.yearly, times: draft.times, kids: draft.kids.slice() };
      const old = draft.id && S.specials.find((s) => s.id === draft.id);
      if (old) Object.assign(old, x); else S.specials.push(Object.assign({ id: J.newId("s") }, x));
      save(); closeSheet(); render();
    },
    "del-special"() { if (!confirm("Delete this special day?")) return; S.specials = S.specials.filter((x) => x.id !== draft.id); save(); closeSheet(); render(); },
    "save-match"() {
      keepName();
      const who = draft.name.trim();
      if (!who) { const n = document.getElementById("nm"); n.focus(); n.placeholder = "Who is matching?"; return; }
      const until = draft.limited && J.validDay(draft.until) ? draft.until : "";
      const m = { pic: draft.pic, who, percent: draft.percent, kids: draft.kids.slice(), until, cap: draft.cap, capCents: draft.capCents || 0 };
      const old = draft.id && S.matches.find((x) => x.id === draft.id);
      if (old) Object.assign(old, m); else S.matches.push(Object.assign({ id: J.newId("m"), earned: {}, given: {}, earnedCents: {}, givenCents: {} }, m));
      save(); closeSheet(); render();
    },
    "del-match"() {
      if (!confirm("Stop this match? What it already added stays in the jars.")) return;
      S.matches = S.matches.filter((x) => x.id !== draft.id); save(); closeSheet(); render();
    },
    "edit-reward"(d) { editReward(d.id); },
    "d-avatar"(d) { keepName(); draft.avatar = d.pic; draft.photo = ""; drawSheet(); },
    "d-nophoto"() { keepName(); draft.photo = ""; drawSheet(); },
    // Money amounts: tapping a bill or coin adds it; "take the last one off" undoes the last tap.
    "d-money"(d) {
      keepName();
      const f = d.f, n = Number(d.n), max = Number(d.max) || J.MAX_CENTS;
      if ((draft[f] || 0) + n > max) { alert("That's more than " + J.money(max) + "."); return; }
      draft[f] = (draft[f] || 0) + n;
      (draft.taps = draft.taps || {})[f] = (draft.taps[f] || []).concat(n);
      drawSheet();
    },
    "d-money-back"(d) {
      keepName();
      const taps = (draft.taps || {})[d.f] || [];
      const last = taps.pop() || J.countOut(draft[d.f]).map((p) => J.pieceOf(p.key).cents).pop() || 0;
      draft[d.f] = Math.max(0, (draft[d.f] || 0) - last);
      drawSheet();
    },
    "d-money-clear"(d) { keepName(); draft[d.f] = 0; if (draft.taps) draft.taps[d.f] = []; drawSheet(); },
    "d-unit"(d) { keepName(); draft.money = d.m === "1"; drawSheet(); },
    "d-give-unit"(d) { keepName(); draft.giveMoney = d.m === "1"; drawSheet(); },
    payout() {
      const k = J.kidById(S, draft.id);
      if (!k || !confirm("Mark " + J.money(k.cents) + " as paid to " + k.name + "? This empties the money in the jar. Stars stay.")) return;
      J.adjust(S, k.id, -k.cents, "Paid out", null, true); save(); render(); editKid(k.id);
    },
    "my-pic"() {
      const k = kid();
      if (!k) return;
      openSheet(`<div class="sheet-head"><h2>Pick your picture</h2><button class="btn" data-act="close">Done</button></div>
        <div class="photo-row">${avatarHTML(k, 88)}${k.photo ? `<button class="btn" data-act="my-nophoto">Remove photo</button>` : ""}</div>
        ${photoButton("self")}
        <span class="field">Or pick a picture</span>${picGrid(J.AVATARS, k.photo ? "" : k.avatar, "my-avatar")}`);
      say("Pick your picture!");
    },
    "my-avatar"(d) { const k = kid(); k.avatar = d.pic; k.photo = ""; save(); closeSheet(); render(); },
    "my-nophoto"() { const k = kid(); k.photo = ""; save(); closeSheet(); render(); },
    "d-color"(d) { keepName(); draft.color = d.c; drawSheet(); },
    "d-give"(d) { keepName(); draft.give = Math.max(1, Math.min(50, draft.give + Number(d.n))); drawSheet(); },
    give(d) {
      keepName();
      const why = (document.getElementById("why") || {}).value || "";
      const n = draft.giveMoney ? draft.giveCents : draft.give;
      if (!n) return;
      J.adjust(S, draft.id, Number(d.sign) * n, why.trim(), null, draft.giveMoney);
      save(); render(); const id = draft.id, name = draft.name, gm = draft.giveMoney; editKid(id); draft.name = name; draft.giveMoney = gm; drawSheet();
      if (Number(d.sign) > 0) ding();
    },
    "save-kid"() {
      keepName();
      const name = draft.name.trim();
      if (!name) { const n = document.getElementById("nm"); n.focus(); n.placeholder = "Type a name first"; return; }
      if (draft.id) Object.assign(J.kidById(S, draft.id), { name, avatar: draft.avatar, color: draft.color, photo: draft.photo || "" });
      else S.kids.push({ id: J.newId("k"), name, avatar: draft.avatar, color: draft.color, stars: 0, cents: 0, photo: draft.photo || "" });
      save(); closeSheet(); render();
    },
    "del-kid"() {
      const k = J.kidById(S, draft.id);
      if (!confirm("Remove " + k.name + " and their stars, money and history? This can't be undone.")) return;
      J.removeKid(S, k.id); save(); closeSheet(); render();
    },
    "d-pic"(d) {
      keepName();
      const oldDefault = (draft.cost ? J.REWARD_PICS : J.CHORE_PICS).some((p) => p[1] === draft.name);
      draft.pic = d.pic;
      if (d.name && (!draft.name.trim() || oldDefault)) draft.name = d.name;
      drawSheet();
    },
    "d-stars"(d) { keepName(); draft.stars = Number(d.n); drawSheet(); },
    "d-day"(d) {
      keepName();
      const n = Number(d.d);
      draft.days = draft.days.includes(n) ? draft.days.filter((x) => x !== n) : draft.days.concat(n).sort();
      drawSheet();
    },
    "d-everyday"() { keepName(); draft.days = J.ALL_DAYS.slice(); drawSheet(); },
    "d-kid"(d) {
      keepName();
      if (!d.id) draft.kids = [];
      else draft.kids = draft.kids.includes(d.id) ? draft.kids.filter((x) => x !== d.id) : draft.kids.concat(d.id);
      if (draft.kids.length === S.kids.length) draft.kids = [];
      drawSheet();
    },
    "save-chore"() {
      keepName();
      const name = draft.name.trim();
      if (!name) { const n = document.getElementById("nm"); n.focus(); n.placeholder = "Type a name first"; return; }
      if (!draft.days.length) { alert("Pick at least one day."); return; }
      const from = draft.limited && J.validDay(draft.from) ? draft.from : "", until = draft.limited && J.validDay(draft.until) ? draft.until : "";
      if (draft.limited && !from && !until) { alert("Pick the first and last day for this special chore, or turn that switch off."); return; }
      if (from && until && until < from) { alert("The last day is before the first day."); return; }
      if (draft.money && !draft.cents) { alert("Tap the bills and coins to set how much it pays."); return; }
      const c = { pic: draft.pic, name, money: !!draft.money, stars: draft.stars, cents: draft.cents || 25, days: draft.days.slice().sort(), kids: draft.kids.slice(), from, until, once: !!draft.once };
      if (draft.id) Object.assign(J.choreById(S, draft.id), c); else S.chores.push(Object.assign({ id: J.newId("c") }, c));
      save(); closeSheet(); render();
    },
    "del-chore"() { if (!confirm("Delete this chore?")) return; S.chores = S.chores.filter((c) => c.id !== draft.id); save(); closeSheet(); render(); },
    "d-cost"(d) { keepName(); draft.cost = Math.max(1, Math.min(500, draft.cost + Number(d.n))); drawSheet(); },
    "save-reward"() {
      keepName();
      const name = draft.name.trim();
      if (!name) { const n = document.getElementById("nm"); n.focus(); n.placeholder = "Type a name first"; return; }
      if (draft.money && !draft.cents) { alert("Tap the bills and coins to set the price."); return; }
      const r = { pic: draft.pic, name, money: !!draft.money, cost: draft.cost, cents: draft.cents || 500 };
      if (draft.id) Object.assign(J.rewardById(S, draft.id), r); else S.rewards.push(Object.assign({ id: J.newId("r") }, r));
      save(); closeSheet(); render();
    },
    "del-reward"() { if (!confirm("Delete this reward?")) return; S.rewards = S.rewards.filter((r) => r.id !== draft.id); save(); closeSheet(); render(); },
    "change-pin"() { pinPad("Pick a new 4-number PIN", "set", (pin) => { S.settings.pin = pin; save(); render(); }); },
    "remove-pin"() { if (confirm("Remove the PIN? Anyone could then open Grown-ups and OK rewards.")) { S.settings.pin = ""; save(); render(); } },
    backup() { backup(); },
    erase() {
      if (!confirm("Erase all kids, chores, rewards, stars and money on this device?")) return;
      if (!confirm("Are you sure? This can't be undone. (Save a backup first if you might want it.)")) return;
      S = J.defaultState(); save(); view = { screen: "welcome", kidTab: "today", guTab: "kids", histKid: "" }; render();
    },
    close() { closeSheet(); },
    "pin-key"(d) { if (pinHandler) pinHandler(d.k); },
    "pin-cancel"() { if (pinHandler) pinHandler("cancel"); else closeSheet(); },
    "pin-forgot"() { if (pinHandler) pinHandler("forgot"); },
    "forgot-ok"(d) {
      const v = (document.getElementById("forgot") || {}).value;
      if (String(v).trim() !== d.ans) { alert("That's not right."); return; }
      const after = forgotAfter;
      pinPad("Pick a new 4-number PIN", "set", (pin) => { S.settings.pin = pin; save(); if (after) after(); });
    },
    "nopin-ok"() { const fn = nopinFn; nopinFn = null; closeSheet(); if (fn) fn(); },
  };

  function finishSetup() {
    S.setupDone = true; save();
    view.screen = "grownup"; view.guTab = "kids"; render();
    editKid(null);
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || !act[el.dataset.act]) return;
    e.preventDefault();
    act[el.dataset.act](el.dataset, el);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
    if (e.key === "Escape" && !$modal.hidden) { if (pinHandler) pinHandler("cancel"); else closeSheet(); }
    if (pinHandler && /^[0-9]$/.test(e.key)) pinHandler(e.key);
    if (pinHandler && e.key === "Backspace") pinHandler("back");
  });
  // Typing any emoji into a picture box picks it
  document.addEventListener("input", (e) => {
    const field = e.target.dataset && e.target.dataset.emoji;
    if (!field || !draft) return;
    const em = J.pickEmoji(e.target.value);
    if (!em) return;
    keepName();
    draft[field] = em;
    if (field === "avatar") draft.photo = "";
    drawSheet();
  });
  document.addEventListener("change", (e) => {
    const target = e.target.dataset && e.target.dataset.photo;
    if (target) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      readPhoto(file).then((data) => {
        if (target === "self") { const k = kid(); if (k) { k.photo = data; save(); closeSheet(); render(); say("Looking good!"); } }
        else if (draft) { keepName(); draft.photo = data; drawSheet(); }
      }).catch(() => alert("That picture couldn't be opened. Try a photo, or a JPEG or PNG file."));
      return;
    }
    const dk = e.target.dataset && e.target.dataset.draft;
    if (dk && draft) {
      keepName();
      if (e.target.type === "checkbox") {
        draft[dk] = e.target.checked;
        if (dk === "limited" && draft.limited && "from" in draft && !draft.from && !draft.until) { draft.from = J.dayKey(today); draft.until = J.dayKey(J.addDays(today, 6)); }
        if (dk === "limited" && draft.limited && !("from" in draft) && !draft.until) draft.until = J.dayKey(J.addDays(today, 30));
        drawSheet();
      } else draft[dk] = e.target.value;
      return;
    }
    const k = e.target.dataset && e.target.dataset.set;
    if (!k) return;
    S.settings[k] = e.target.checked; save();
    if (k === "needsApproval" || k === "money") render();
  });

  // A new day starts a fresh chart, even if the app was left open overnight.
  let shownDay = J.dayKey(new Date());
  function checkDay() {
    const k = J.dayKey(new Date());
    if (k !== shownDay) { shownDay = k; J.prune(S, new Date()); save(); if ($modal.hidden) render(); }
  }
  setInterval(checkDay, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkDay(); });

  J.prune(S, new Date()); save();
  render();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

  // For tests
  window.__jj = { get state() { return S; }, get view() { return view; }, render };
})();
