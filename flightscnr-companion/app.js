// Flight SCNR Companion: the screens. The steps, fixes and rules are in core.js.
(function () {
  "use strict";
  const F = window.FSC;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- what is saved on the phone ----------
  // Settings, the ticked steps and the history of live checks. Nothing here leaves the phone.
  const KEY = "fsc-v1";
  let state = { settings: F.cleanSettings(null), done: {}, checks: [], tab: "setup", open: null };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      state.settings = F.cleanSettings(saved.settings);
      if (saved.done && typeof saved.done === "object") state.done = saved.done;
      if (Array.isArray(saved.checks)) state.checks = saved.checks.filter((c) => c && typeof c.t === "number").slice(-F.KEEP_CHECKS);
      if (["setup", "monitor", "fix", "about"].includes(saved.tab)) state.tab = saved.tab;
    }
  } catch (e) { /* start fresh */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* not kept */ } }

  // Inside the iPhone app, the app itself can ask the Pi whether it is awake. A web page is not allowed to.
  const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.probe;
  const fill = (t) => esc(F.fill(t, state.settings));

  // ---------- small pieces ----------
  function cmdBox(text) {
    const t = F.fill(text, state.settings);
    return `<div class="cmd"><code>${esc(t)}</code><button type="button" data-copy="${esc(t)}" aria-label="Copy: ${esc(t)}">Copy</button></div>`;
  }
  function srcLink(id, text) {
    const s = F.SOURCES[id];
    return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(text || s.name)}</a>`;
  }
  async function copy(text) {
    // Inside the iPhone app, the app puts the text on the clipboard itself.
    const pb = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.copy;
    if (pb) { pb.postMessage(text); toast("Copied"); return; }
    try { await navigator.clipboard.writeText(text); toast("Copied"); }
    catch (e) { window.prompt("Copy this:", text); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (b) copy(b.dataset.copy);
  });

  // ---------- Setup ----------
  function drawSetup() {
    const s = state.settings, p = F.progress(s, state.done), stages = F.plan(s);
    const openId = state.open || p.nextStage;
    const head = p.done === p.total
      ? `<p class="big">All ${p.total} steps done</p><p class="soft">The radar should be sweeping. Use the Monitor tab to look in on it.</p>`
      : `<p class="big">${p.done} of ${p.total} steps</p><p class="soft">Building with the ${esc(F.DISPLAYS[s.display].name)} screen, ${s.speaker ? "with" : "without"} the speaker. Change that in Settings on the Monitor tab.</p>`;
    const list = stages.map((st, i) => {
      const sp = p.stages[i];
      const steps = st.steps.map((x) => {
        const on = !!state.done[x.id];
        const parts = [`<p>${fill(x.text)}</p>`];
        if (x.lines === "overlay") parts.push(F.overlayLines(s.display).map(cmdBox).join(""));
        (x.cmds || []).forEach((c) => parts.push(cmdBox(c)));
        if (x.addr) parts.push(`<a class="btn small" href="${esc(x.addr)}" target="_blank" rel="noopener">${esc(x.addr.replace("http://", ""))}</a>`);
        if (x.warn) parts.push(`<p class="warn">${fill(x.warn)}</p>`);
        if (x.link) parts.push(`<p class="soft">${srcLink(x.link)}</p>`);
        return `<li class="step${on ? " done" : ""}">
          <input type="checkbox" id="s-${x.id}" data-step="${x.id}"${on ? " checked" : ""}>
          <label for="s-${x.id}">${fill(x.title)}</label>
          <div class="body">${parts.join("")}</div></li>`;
      }).join("");
      return `<details class="stage${sp.complete ? " complete" : ""}" data-stage="${st.id}"${st.id === openId ? " open" : ""}>
        <summary><span class="num" aria-hidden="true">${sp.complete ? "✓" : i + 1}</span><span class="t">${esc(st.title)}</span><span class="c">${sp.done} of ${sp.total}</span></summary>
        <ul class="steps">${steps}</ul>
        <span class="src">The project's own page for this part: ${srcLink(st.src)}</span>
      </details>`;
    }).join("");
    $("app").innerHTML = `
      <section class="card" aria-label="Progress">
        <span class="eyebrow">FlightScnr Pi build</span>
        ${head}
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.percent}" aria-label="Setup progress"><i></i></div>
      </section>
      ${list}`;
    // The bar's width is set from script because the page's security rules don't allow styles written into the HTML.
    $("app").querySelector(".bar > i").style.width = p.percent + "%";
  }
  $("app").addEventListener("change", (e) => {
    const box = e.target.closest("[data-step]");
    if (!box) return;
    if (box.checked) state.done[box.dataset.step] = true; else delete state.done[box.dataset.step];
    const stage = box.closest("[data-stage]").dataset.stage;
    const p = F.progress(state.settings, state.done);
    // When a part is finished, move on to the next one; otherwise stay where the owner is working.
    state.open = p.stages.find((x) => x.id === stage).complete ? p.nextStage : stage;
    save(); render();
  });
  $("app").addEventListener("toggle", (e) => {
    const d = e.target;
    if (d.matches && d.matches("details.stage") && d.open) { state.open = d.dataset.stage; }
  }, true);

  // ---------- Monitor ----------
  let checking = false, lastBody = null, timer = null;
  function drawMonitor() {
    const s = state.settings, home = F.pageUrl(s, "/");
    const pages = F.PAGES.slice(1).map((p) =>
      `<a class="page" href="${esc(F.pageUrl(s, p.path))}" target="_blank" rel="noopener"><b>${esc(p.label)}</b><span>${esc(p.note)}</span></a>`).join("");
    const care = F.CARE.map((c) =>
      `<div class="care"><b>${esc(c.label)}</b>${cmdBox(c.cmd)}${c.note ? `<span class="soft">${esc(c.note)}</span>` : ""}</div>`).join("");
    const displays = Object.keys(F.DISPLAYS).map((k) =>
      `<option value="${k}"${s.display === k ? " selected" : ""}>${esc(F.DISPLAYS[k].name)} (${esc(F.DISPLAYS[k].note)})</option>`).join("");
    $("app").innerHTML = `
      <section class="card" aria-label="Live check">
        <span class="eyebrow">Is it awake?</span>
        <div id="live"></div>
      </section>
      <section class="card">
        <h2>The Pi's own pages</h2>
        <p class="soft">These open in the browser, straight from the Pi at <b>${esc(home.replace(/^http:\/\/|\/$/g, ""))}</b>. The phone has to be on the same home Wi-Fi as the Pi.</p>
        <div class="pages">
          <a class="btn main" href="${esc(home)}" target="_blank" rel="noopener">Open the control page</a>
          ${pages}
        </div>
      </section>
      <section class="card">
        <h2>Settings</h2>
        <form class="form" id="settings">
          <label>The Pi's name on the network
            <input type="text" id="setHost" value="${esc(s.host)}" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="url">
            <small>The hostname you gave it in Raspberry Pi Imager (raspberrypi if you didn't change it). A number such as 192.168.1.50 works too.</small></label>
          <label>User name on the Pi
            <input type="text" id="setUser" value="${esc(s.user)}" autocapitalize="none" autocorrect="off" spellcheck="false">
            <small>Used in the commands this app shows you.</small></label>
          <label>Which round screen
            <select id="setDisplay">${displays}</select></label>
          <label class="check"><input type="checkbox" id="setSpeaker"${s.speaker ? " checked" : ""}> Building the version with the speaker</label>
          <label>Control page port
            <input type="number" id="setPort" value="${s.port}" min="1" max="65535" inputmode="numeric">
            <small>Leave at 80 unless you changed WEB_PORT on the Pi.</small></label>
          <button class="btn main" type="submit">Save settings</button>
        </form>
      </section>
      <section class="card">
        <h2>Looking after it from the PC</h2>
        <p class="soft">Type these in PowerShell on the Windows PC. The first one connects you to the Pi; the rest are typed once you are connected.</p>
        ${care}
      </section>`;
    drawLive();
    $("settings").addEventListener("submit", (e) => {
      e.preventDefault();
      const before = F.pageUrl(state.settings, "/");
      state.settings = F.cleanSettings({
        host: $("setHost").value, user: $("setUser").value, display: $("setDisplay").value,
        speaker: $("setSpeaker").checked, port: $("setPort").value,
      });
      // A different Pi (or address) makes the old check history meaningless.
      if (F.pageUrl(state.settings, "/") !== before) { state.checks = []; lastBody = null; }
      save(); render(); toast("Settings saved");
    });
  }
  function drawLive() {
    const el = $("live"); if (!el) return;
    if (!native) {
      el.innerHTML = `
        <div class="status"><span class="dot"></span><div><b>Tap to look in on it</b>
          <span class="soft">Use Open the control page below.</span></div></div>
        <p class="soft">The automatic check (a green light when the Pi answers, and a record of when it didn't) is in the iPhone app. A web page is not allowed to talk to a device on your home network on its own; the iPhone app is.</p>`;
      return;
    }
    const now = Date.now(), sum = F.checkSummary(state.checks, now - 24 * 3600 * 1000), last = sum.last;
    const cls = checking ? "busy" : last ? (last.ok ? "up" : "down") : "";
    const title = checking && !last ? "Checking…" : !last ? "Not checked yet" : last.ok ? "The Pi is answering" : "No answer from the Pi";
    const detail = !last ? "Tap Check now while on your home Wi-Fi."
      : last.ok ? `Checked ${F.ago(last.t, now)}. It replied in ${last.ms} ms.`
      : `Checked ${F.ago(last.t, now)}.` + (sum.lastUp ? ` It last answered ${F.ago(sum.lastUp, now)}.` : "");
    const recent = state.checks.slice(-40);
    const ticks = recent.length > 1
      ? `<div class="ticks" role="img" aria-label="The last ${recent.length} checks: ${recent.filter((c) => c.ok).length} answered">${recent.map((c) => `<i class="${c.ok ? "" : "down"}"></i>`).join("")}</div>
         <p class="soft">The last ${recent.length} checks, oldest on the left. In the past day it answered ${sum.up} of ${sum.count}.</p>` : "";
    const rows = last && last.ok && lastBody ? F.summarize(lastBody) : [];
    const facts = rows.length
      ? `<h3>Flight counter</h3><dl class="facts">${rows.map((r) => `<dt>${esc(r.name)}</dt><dd>${esc(r.value)}</dd>`).join("")}</dl>` : "";
    const help = last && !last.ok
      ? `<p class="warn">Make sure the phone is on the home Wi-Fi and the Pi's name in Settings is right. The first time, the iPhone asks to let this app find devices on your local network; that has to be allowed (iPhone Settings, Privacy &amp; Security, Local Network). More in the Fix it tab.</p>` : "";
    el.innerHTML = `
      <div class="status"><span class="dot ${cls}"></span><div><b>${esc(title)}</b><span class="soft">${esc(detail)}</span></div></div>
      ${help}
      <button class="btn" type="button" id="checkBtn"${checking ? " disabled" : ""}>${checking ? "Checking…" : "Check now"}</button>
      ${ticks}${facts}
      <p class="soft">While this tab is open the app checks once a minute. It asks only the Pi, over your home Wi-Fi.</p>`;
    $("checkBtn").addEventListener("click", check);
  }

  // The live check: ask the iPhone side to fetch the Pi's flight counter page and time the reply.
  let seq = 0; const waiting = {};
  window.FSCNative = { done(id, result) { const f = waiting[id]; if (f) { delete waiting[id]; f(result || {}); } } };
  function check() {
    if (!native || checking) return;
    const url = F.pageUrl(state.settings, F.PAGES.find((p) => p.check).path);
    if (!F.isHomeUrl(url)) { toast("That address is not on a home network."); return; }
    checking = true; drawLive();
    const id = "c" + (++seq), started = Date.now();
    const finish = (r) => {
      if (!checking) return;
      checking = false;
      const ok = !!r.ok && r.status >= 200 && r.status < 400;
      lastBody = ok ? String(r.body || "") : null;
      state.checks = F.addCheck(state.checks, { t: Date.now(), ok, ms: r.ms || Date.now() - started });
      save(); drawLive();
    };
    waiting[id] = finish;
    setTimeout(() => { if (waiting[id]) { delete waiting[id]; finish({ ok: false }); } }, 12000);
    native.postMessage({ id, url });
  }
  function schedule() {
    clearInterval(timer); timer = null;
    if (!native || state.tab !== "monitor") return;
    timer = setInterval(() => { if (!document.hidden) check(); }, 60000);
    const last = state.checks[state.checks.length - 1];
    if (!last || Date.now() - last.t > 30000) check();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.tab === "monitor") schedule(); });

  // ---------- Fix it ----------
  let query = "";
  function fixList() {
    const q = query.trim().toLowerCase();
    const hits = F.FIXES.filter((f) => !q || (f.title + " " + f.steps.join(" ")).toLowerCase().includes(q));
    if (!hits.length) return `<p class="soft">Nothing matches "${esc(query)}". The project's Troubleshooting page has the full list.</p>`;
    return hits.map((f) => `<details class="fix"><summary>${esc(f.title)}</summary>
      <ol>${f.steps.map((t) => `<li>${fill(t)}</li>`).join("")}</ol>
      ${(f.cmds || []).map(cmdBox).join("")}
      ${f.addr ? `<a class="btn small" href="${esc(f.addr)}" target="_blank" rel="noopener">${esc(f.addr.replace("http://", ""))}</a>` : ""}
    </details>`).join("");
  }
  function drawFix() {
    $("app").innerHTML = `
      <section class="card">
        <h2>What is it doing?</h2>
        <input class="search" id="fixSearch" type="search" placeholder="Search, for example: blank, update, sound" aria-label="Search the fixes" value="${esc(query)}">
        <div id="fixes">${fixList()}</div>
      </section>
      <section class="card">
        <h2>Still stuck?</h2>
        <p>The commands are typed on the Pi from PowerShell on the PC, after connecting with:</p>
        ${cmdBox("ssh {user}@{host}.local")}
        <p class="soft">The project's ${srcLink("trouble", "Troubleshooting page")} is kept up to date by its author and covers more cases. The control page's System section can also download a diagnostics file to send with a question.</p>
      </section>`;
    $("fixSearch").addEventListener("input", (e) => { query = e.target.value; $("fixes").innerHTML = fixList(); });
  }

  // ---------- About ----------
  function drawAbout() {
    const srcs = Object.keys(F.SOURCES).map((k) => `<li>${srcLink(k)}</li>`).join("");
    $("app").innerHTML = `
      <section class="card">
        <h2>About</h2>
        <p>A pocket guide for building and looking after a <b>FlightScnr Pi</b>: the round desk display that draws a sweeping radar of the aircraft overhead, run by a Raspberry Pi.</p>
        <p><b>Setup</b> walks through the build in order, with each command ready to copy and a tick box for each step. <b>Monitor</b> opens the Pi's own control page and its statistics${native ? ", and shows whether the Pi is answering" : ""}. <b>Fix it</b> lists the usual problems and what to try.</p>
        <h3>Whose project this is</h3>
        <p>FlightScnr Pi is the work of Yash Mulgaonkar, shared for personal, non-commercial use. This companion is separate and unofficial: it does not contain his software, and it changes nothing on the Pi. The steps here were written from his project's wiki as it stood in early December 2026; when the two disagree, the wiki is right.</p>
        <h3>The project's pages</h3>
        <ul class="list">${srcs}</ul>
        <h3>Privacy</h3>
        <p>Your settings, ticked steps and check history are kept on this phone only. ${native ? "The live check talks only to the Pi on your home Wi-Fi." : "This page talks to nothing but the site it came from."}</p>
        <p class="soft">Version ${esc(F.VERSION)}. The steps work with no signal once the app has been opened once.</p>
        <button class="btn small" type="button" id="resetBtn">Untick every setup step</button>
      </section>`;
    $("resetBtn").addEventListener("click", () => {
      if (!window.confirm("Untick every setup step and start the checklist again?")) return;
      state.done = {}; state.open = null; save(); toast("Checklist cleared");
    });
  }

  // ---------- moving around ----------
  function render() {
    document.querySelectorAll(".tabs button").forEach((b) => {
      if (b.dataset.tab === state.tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    ({ setup: drawSetup, monitor: drawMonitor, fix: drawFix, about: drawAbout })[state.tab]();
    schedule();
  }
  document.querySelector(".tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    state.tab = b.dataset.tab; save(); render(); window.scrollTo(0, 0);
  });

  let tt;
  function toast(msg) {
    const el = $("toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, 2000);
  }

  render();

  // Keep a copy for use with no signal (web version only; the iPhone app carries its own files).
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
