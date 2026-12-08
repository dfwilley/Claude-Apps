// Flight SCNR Companion: the setup steps, the fixes and the rules. No screen code in here.
// The facts come from the FlightScnr_Pi project's own wiki (see SOURCES); the wording is ours.
// Works in the browser (window.FSC) and in Node for the tests (module.exports).
(function (root) {
  "use strict";

  const VERSION = "1.0";
  const WIKI = "https://github.com/yashmulgaonkar/FlightScnr_Pi/wiki";

  const SOURCES = {
    repo: { name: "FlightScnr_Pi project on GitHub", url: "https://github.com/yashmulgaonkar/FlightScnr_Pi" },
    hardware: { name: "Wiki: Hardware (parts list)", url: WIKI + "/Hardware" },
    assembly: { name: "Wiki: Hardware Assembly", url: WIKI + "/Hardware-Assembly" },
    software: { name: "Wiki: Software Setup", url: WIKI + "/Software-Setup" },
    portal: { name: "Wiki: Web Portal", url: WIKI + "/Web-Portal" },
    data: { name: "Wiki: Data Sources", url: WIKI + "/Data-Sources" },
    trouble: { name: "Wiki: Troubleshooting", url: WIKI + "/Troubleshooting" },
    updates: { name: "Wiki: Updates", url: WIKI + "/Updates" },
    video: { name: "Assembly video", url: "https://youtu.be/EPVG67AKtqQ" },
    imager: { name: "Raspberry Pi Imager download", url: "https://www.raspberrypi.com/software/" },
    enclosure: { name: "Enclosure on MakerWorld", url: "https://makerworld.com/en/models/3024952-flightscnrpi-large-ads-b-traffic-sweeping-radar" },
  };

  // The two round 4 inch screens the case fits, and the line each one needs in the Pi's start-up settings file.
  const DISPLAYS = {
    c: { name: "4inch DSI LCD (C)", note: "the original panel", overlay: "dtoverlay=vc4-kms-dsi-waveshare-panel,4_0_inchC" },
    touch: { name: "4-DSI-TOUCH-C", note: "the newer panel, with its own power cable", overlay: "dtoverlay=vc4-kms-dsi-waveshare-panel-v2,4_0_inch_c" },
  };
  const KMS_LINE = "dtoverlay=vc4-kms-v3d";
  const CONFIG_FILE = "/boot/firmware/config.txt";

  const DEFAULTS = { display: "c", speaker: true, host: "raspberrypi", user: "pi", port: 80 };

  // ---------- the setup steps ----------
  // {host} and {user} are filled in from Settings. "only" hides a step that doesn't apply to this build.
  // "cmds" are typed on the Pi (or in PowerShell on the PC); "lines" are lines to add to a file.
  const STAGES = [
    { id: "parts", title: "Gather the parts", src: "hardware", steps: [
      { id: "parts-core", title: "The main parts are on the bench",
        text: "Raspberry Pi 4 Model B, the Waveshare 4 inch round screen (720 x 720, the DSI kind), a microSD card of 32 GB or more, a 5 volt 3 amp USB-C power supply, the 90 degree USB-C adapter and a USB cable to reach the supply." },
      { id: "parts-case", title: "Case, screws and cooling",
        text: "The printed case, four M4 x 8 mm screws for the screen, two M2.5 x 10 mm screws for the heatsink, and the heatsink with fan (optional, but worth it for a unit that runs all day)." },
      { id: "parts-speaker", only: { speaker: true }, title: "Speaker parts",
        text: "The USB mini speaker and the 180 degree USB-A adapter that lets its plug fit inside the case. Print the case profile that has the speaker bay." },
    ] },
    { id: "card", title: "Prepare the memory card (on the PC)", src: "software", steps: [
      { id: "card-imager", title: "Install Raspberry Pi Imager on the Windows PC",
        text: "Imager is the free program that writes the Pi's operating system onto the microSD card.", link: "imager" },
      { id: "card-os", title: "Choose Raspberry Pi OS (64-bit) with desktop",
        text: "Pick Raspberry Pi 4 as the device and the microSD card as the storage. The project needs the 64-bit version that includes the desktop, not the Lite one." },
      { id: "card-custom", title: "Fill in the settings before writing",
        text: "When Imager offers to customise the settings, say yes. Set the name of the Pi (its hostname) to {host}, the user name to {user} with a password you will remember, your Wi-Fi name and password, and your time zone. Turn on SSH (the way to type commands on the Pi from the PC). Then write the card." },
      { id: "card-first", title: "Start the bare Pi and check you can reach it",
        text: "Put the card in the Pi and power it up on its own, before the screen goes on. Give it a few minutes, then open PowerShell on the PC and type the line below. Answer yes to the question about the fingerprint and type the password. If you get a prompt ending in $, the Pi is on your network.",
        cmds: ["ssh {user}@{host}.local"] },
    ] },
    { id: "screen", title: "Tell the Pi which screen it has", src: "software", steps: [
      { id: "screen-open", title: "Open the Pi's start-up settings file",
        text: "Still connected from the PC, open the file in the Pi's simple text editor (called nano).",
        cmds: ["sudo nano " + CONFIG_FILE] },
      { id: "screen-lines", title: "Add the lines for your screen",
        text: "Move to the end of the file with the arrow keys and make sure these two lines are there. The first is often there already; it should appear only once. Save with Ctrl+O then Enter, and leave with Ctrl+X.",
        lines: "overlay",
        warn: "The second line must match the screen you bought. The wrong one gives a blank screen. Change the screen in Settings on the Monitor tab if this is not yours." },
      { id: "screen-off", title: "Shut the Pi down and unplug it",
        text: "Wait for the green light to stop blinking before pulling the power.",
        cmds: ["sudo shutdown -h now"] },
    ] },
    { id: "build", title: "Put it together", src: "assembly", steps: [
      { id: "build-fan", title: "Fit the heatsink and fan",
        text: "Open up the two screw holes in the heatsink with a 3 mm drill bit so the M2.5 x 10 screws pass through, screw it to the Pi and plug in the fan lead as the assembly page shows. Skip this step if you are not fitting one.", link: "video" },
      { id: "build-display", title: "Mount the screen on the Pi",
        text: "With the power unplugged, fix the screen to the Pi with the standoffs from the screen's box. Plug the flat ribbon cable into the Pi's DSI socket (on a Pi 4 it is the one above the microSD slot). Leave the small I2C switch on the screen board where the factory set it.",
        warn: "Always unplug the power completely before plugging or unplugging the ribbon cable." },
      { id: "build-touchpower", only: { display: "touch" }, title: "Connect the screen's own power cable",
        text: "The 4-DSI-TOUCH-C will not light up from the ribbon cable alone. Its separate power cable must be connected." },
      { id: "build-speaker", only: { speaker: true }, title: "Plug in the speaker before closing the case",
        text: "Put the 180 degree USB-A adapter into one of the Pi's USB-A sockets and plug the speaker into it. Seat the speaker in its bay and keep its cable away from the ribbon cable.",
        warn: "Fit the speaker before you apply power. The 180 degree adapter is for the speaker only." },
      { id: "build-case", title: "Seat everything in the case",
        text: "Lower the Pi and screen into the printed case, lead the power cable out the back and fasten the screen with the four M4 x 8 screws.",
        warn: "Don't pinch the ribbon cable or the fan wires." },
      { id: "build-power", title: "Power goes in through the screen",
        text: "Fit the 90 degree USB-C adapter to the USB-C socket on the back of the screen board and run the cable to the 5 volt 3 amp supply. That one socket powers the screen, the Pi and the speaker. Plug it in and let the Pi start." },
    ] },
    { id: "install", title: "Install the FlightScnr software", src: "software", steps: [
      { id: "install-run", title: "Run the three install commands",
        text: "Connect from the PC again (ssh {user}@{host}.local) and type these one at a time. The last one takes a while: it downloads the program and sets it to start by itself whenever the Pi is switched on.",
        cmds: ["git clone https://github.com/yashmulgaonkar/FlightScnr_Pi.git ~/FlightScnr_Pi", "cd ~/FlightScnr_Pi", "sudo bash install-pi.sh"] },
      { id: "install-reboot", title: "Restart the Pi",
        text: "The installer may restart the Pi by itself. If it finishes and leaves you at the prompt, restart it yourself.",
        cmds: ["sudo reboot"] },
      { id: "install-first", title: "The radar appears on the round screen",
        text: "On the first start the screen shows a notice to accept. Tick \"Don't show again\" on the screen before you tap Accept, or it will wait for a tap after every restart." },
      { id: "install-wifi", title: "If the screen shows a QR code instead",
        text: "That means the Pi has no network. Scan the code with the phone to join the Pi's own temporary Wi-Fi (named FlightScnr-Setup- and four characters), then choose your home Wi-Fi on the page that opens. If the page doesn't open by itself, use the address below while joined to that Wi-Fi. Tick this step off if you never see the code.",
        addr: "http://10.42.0.1/wifi" },
    ] },
    { id: "tune", title: "Set it up from the phone", src: "portal", steps: [
      { id: "tune-open", title: "Open the control page",
        text: "With the phone on the same Wi-Fi as the Pi, go to the Monitor tab here and tap Open the control page. It is a web page the Pi itself serves, at http://{host}.local." },
      { id: "tune-radar", title: "Centre the radar on your house",
        text: "In the Radar section set the centre (latitude and longitude), the range, the units and the lowest and highest altitudes to show. Favorite Locations holds up to ten other places." },
      { id: "tune-data", title: "Decide on the optional paid extras",
        text: "Aircraft positions come free from adsb.fi with no sign-up. Weather works without a key too. The API Keys section is only for extras: a Flightradar24 subscription key adds routes and airline details, and a Tomorrow.io key adds its weather. After entering a key, tap Save & restart.", link: "data" },
      { id: "tune-display", title: "Brightness, sounds and quiet hours",
        text: "The Display section sets brightness, rotation, the chime and other sounds, and the volume. Off-Hours dims the screen or turns it off overnight." },
      { id: "tune-updates", title: "Check for updates",
        text: "In the Updates section tap Check Updates. You can let it install updates by itself during the off-hours." },
      { id: "tune-backup", title: "Save a copy of your settings",
        text: "In the System section, Download settings saves everything you just set as a file, in case the card ever has to be rewritten." },
    ] },
  ];

  // ---------- commands for looking after it (typed over SSH from the PC) ----------
  const CARE = [
    { id: "ssh", label: "Connect to the Pi from PowerShell", cmd: "ssh {user}@{host}.local" },
    { id: "status", label: "Is the program running?", cmd: "sudo systemctl status flightscnr", note: "Look for \"active (running)\". Press q to leave." },
    { id: "log", label: "Watch what it is doing, live", cmd: "sudo journalctl -u flightscnr -f", note: "Press Ctrl+C to stop watching." },
    { id: "restart", label: "Restart just the program", cmd: "sudo systemctl restart flightscnr" },
    { id: "temp", label: "How hot is the Pi?", cmd: "vcgencmd measure_temp", note: "A standard Raspberry Pi command. The installer sets the fan to come on at 60 °C." },
    { id: "update", label: "Update the software", cmd: "bash ~/FlightScnr_Pi/install-pi.sh update", note: "The same as Update Now on the control page." },
    { id: "reboot", label: "Restart the whole Pi", cmd: "sudo reboot" },
    { id: "off", label: "Shut the Pi down safely", cmd: "sudo shutdown -h now" },
  ];

  // Pages the Pi's own control page offers. "check" marks the one the iPhone app reads for the live check.
  const PAGES = [
    { id: "home", path: "/", label: "Open the control page", note: "All the settings: radar, display, sounds, updates, restart." },
    { id: "stats", path: "/stats", label: "Statistics", note: "What it has seen, day by day." },
    { id: "closest", path: "/closest", label: "Closest aircraft", note: "The nearest passes it has recorded." },
    { id: "farthest", path: "/farthest", label: "Farthest aircraft", note: "The most distant ones it has picked up." },
    { id: "counter", path: "/counter", label: "Flight counter", note: "The raw count of flights, as data.", check: true },
  ];

  // ---------- fixes (symptom, then what to try, in order) ----------
  const FIXES = [
    { id: "blank", title: "The round screen stays blank", steps: [
      "Check that the screen line in the start-up settings file matches the screen you have (Setup, \"Tell the Pi which screen it has\").",
      "The 4-DSI-TOUCH-C needs its separate power cable connected as well as the ribbon.",
      "Unplug the power completely, then reseat the ribbon cable at both ends.",
      "If the picture is there but has black bars, run the installer again." ],
      cmds: ["sudo nano " + CONFIG_FILE, "sudo bash ~/FlightScnr_Pi/install-pi.sh"] },
    { id: "portal", title: "The control page won't open on the phone", steps: [
      "The phone must be on the same home Wi-Fi as the Pi, not on cellular data and not on a guest network.",
      "Check the name: the address is http:// then the Pi's name then .local. Set the name in Settings on the Monitor tab.",
      "From the PC, check that the program is running.",
      "If the Pi keeps dropping off Wi-Fi, a network cable to the router is the sure cure." ],
      cmds: ["sudo systemctl status flightscnr"] },
    { id: "qr", title: "The screen shows a QR code and a Wi-Fi name", steps: [
      "The Pi can't reach your Wi-Fi. Scan the code with the phone to join the Pi's temporary Wi-Fi (FlightScnr-Setup- and four characters).",
      "Choose your home Wi-Fi on the page that opens. If none opens, go to the address below while joined to it." ],
      addr: "http://10.42.0.1/wifi" },
    { id: "taps", title: "Tapping the screen does nothing", steps: [
      "Run the installer again; it switches the Pi's desktop to the mode the touch screen needs (called X11).",
      "If taps still do nothing, the Troubleshooting page has a setting to change (TOUCH_USE_FINGER_EVENTS=False in /etc/flightscnr.env), then restart the program." ],
      cmds: ["sudo bash ~/FlightScnr_Pi/install-pi.sh", "sudo systemctl restart flightscnr"] },
    { id: "pinch", title: "Pinching to zoom does nothing", steps: [
      "Pinch needs the same X11 mode. Tap Update Now on the control page, or run the installer again.",
      "Meanwhile, change the range in the screen's Settings menu, or press and hold then drag." ],
      cmds: ["sudo bash ~/FlightScnr_Pi/install-pi.sh"] },
    { id: "stuck", title: "The control page says \"Update in progress\" forever", steps: [
      "Try Repair & Update in the Updates section first.",
      "If that doesn't clear it, remove the two leftover marker files and run the update by hand." ],
      cmds: ["sudo rm -f /var/lib/flightscnr/update.lock /var/lib/flightscnr/update-status.json", "cd ~/FlightScnr_Pi && bash install-pi.sh update"] },
    { id: "updatefail", title: "An update fails", steps: [
      "Tap Update Now a second time; that is often enough.",
      "If it still fails, run the project's repair script." ],
      cmds: ["curl -fsSL https://raw.githubusercontent.com/yashmulgaonkar/FlightScnr_Pi/main/scripts/repair-ota.sh | bash"] },
    { id: "silent", title: "No chime and no tower radio", steps: [
      "Unplug the USB speaker and plug it back in, or tap Relaunch in the System section of the control page.",
      "Check the volume and the sound switches in the Display section.",
      "Make sure the sound programs are installed.",
      "A Bluetooth speaker can be paired instead, in the Bluetooth Speaker section." ],
      cmds: ["sudo apt install mpv bluez libspa-0.2-bluetooth pulseaudio-utils"] },
    { id: "notice", title: "It waits at the notice after every restart", steps: [
      "Tick \"Don't show again\" on the round screen before tapping Accept." ] },
    { id: "ships", title: "No ships on the map", steps: [
      "The free ship-position service (aisstream.io) is often down; it usually comes back by itself.",
      "If you entered a key for it, check the key in the API Keys section." ] },
    { id: "apt", title: "The installer stops with a \"MergeList\" error", steps: [
      "The Pi's list of downloadable programs is damaged. Clear it and run the installer again, one line at a time." ],
      cmds: ["sudo rm -rf /var/lib/apt/lists/*", "sudo apt-get clean", "sudo apt-get update", "sudo bash ~/FlightScnr_Pi/install-pi.sh"] },
  ];

  // ---------- rules ----------

  // Tidy what was typed as the Pi's name: "http://RaspberryPi.local/" -> "raspberrypi". An IP address is kept as it is.
  function cleanHost(input) {
    let h = String(input == null ? "" : input).trim().toLowerCase();
    h = h.replace(/^[a-z]+:\/\//, "").replace(/[/?#].*$/, "").replace(/:\d+$/, "").replace(/^.*@/, "");
    if (isIp(h)) return h;
    h = h.replace(/\.local\.?$/, "").replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "");
    return h.slice(0, 63);
  }
  function isIp(h) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(h));
    return !!m && m.slice(1).every((n) => Number(n) <= 255);
  }
  // Only addresses on the home network: 10.x, 172.16-31.x, 192.168.x, and the 169.254.x self-assigned range.
  function isPrivateIp(h) {
    if (!isIp(h)) return false;
    const p = h.split(".").map(Number);
    return p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 169 && p[1] === 254);
  }
  function cleanPort(input) {
    const n = Math.floor(Number(input));
    return n >= 1 && n <= 65535 ? n : DEFAULTS.port;
  }
  function cleanUser(input) {
    const u = String(input == null ? "" : input).trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32);
    return u || DEFAULTS.user;
  }
  function cleanSettings(s) {
    s = s || {};
    return {
      display: DISPLAYS[s.display] ? s.display : DEFAULTS.display,
      speaker: s.speaker === undefined ? DEFAULTS.speaker : !!s.speaker,
      host: cleanHost(s.host) || DEFAULTS.host,
      user: cleanUser(s.user),
      port: cleanPort(s.port),
    };
  }
  // The name as the network knows it: "raspberrypi" -> "raspberrypi.local"; an IP address stays as typed.
  function netName(host) { const h = cleanHost(host) || DEFAULTS.host; return isIp(h) ? h : h + ".local"; }
  // The address of one of the Pi's pages. Empty if the name is an address outside the home network.
  function pageUrl(settings, path) {
    const s = cleanSettings(settings);
    if (isIp(s.host) && !isPrivateIp(s.host)) return "";
    return "http://" + netName(s.host) + (s.port === 80 ? "" : ":" + s.port) + (path || "/");
  }
  // May the iPhone app check this address? Only plain http to a .local name or a home-network number.
  function isHomeUrl(url) {
    const m = /^http:\/\/([a-z0-9.-]+)(?::\d{1,5})?(\/[^\s]*)?$/.exec(String(url));
    if (!m) return false;
    return isIp(m[1]) ? isPrivateIp(m[1]) : /^[a-z0-9-]+\.local$/.test(m[1]);
  }

  function fill(text, settings) {
    const s = cleanSettings(settings);
    return String(text).replace(/\{host\}\.local/g, netName(s.host)).replace(/\{host\}/g, s.host).replace(/\{user\}/g, s.user);
  }
  function overlayLines(display) { return [KMS_LINE, (DISPLAYS[display] || DISPLAYS[DEFAULTS.display]).overlay]; }

  function applies(step, settings) {
    if (!step.only) return true;
    const s = cleanSettings(settings);
    return Object.keys(step.only).every((k) => s[k] === step.only[k]);
  }
  // The stages with only the steps that apply to this build.
  function plan(settings) {
    return STAGES.map((st) => Object.assign({}, st, { steps: st.steps.filter((x) => applies(x, settings)) }));
  }
  // How far along: counts only steps that apply, so changing the screen or speaker choice never leaves it stuck short of 100%.
  function progress(settings, done) {
    done = done || {};
    const stages = plan(settings).map((st) => {
      const n = st.steps.filter((x) => done[x.id]).length;
      return { id: st.id, done: n, total: st.steps.length, complete: n === st.steps.length };
    });
    const total = stages.reduce((a, s) => a + s.total, 0), n = stages.reduce((a, s) => a + s.done, 0);
    const next = stages.find((s) => !s.complete);
    return { stages, done: n, total, percent: total ? Math.round((n / total) * 100) : 0, nextStage: next ? next.id : null };
  }

  // Turn whatever the flight counter page sends back into a short list of name / value rows.
  // Its exact layout isn't documented, so this copes with any JSON and shows plain text as it comes.
  function summarize(body) {
    const text = String(body == null ? "" : body).trim();
    if (!text) return [];
    let data;
    try { data = JSON.parse(text); } catch (e) { return [{ name: "Reply", value: clip(text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(), 160) }]; }
    const rows = [];
    const add = (name, v) => { if (rows.length < 12) rows.push({ name: label(name), value: show(v) }); };
    if (data === null || typeof data !== "object") add("Value", data);
    else if (Array.isArray(data)) add("Items", data.length);
    else Object.keys(data).forEach((k) => {
      const v = data[k];
      if (v !== null && typeof v === "object" && !Array.isArray(v)) {
        Object.keys(v).slice(0, 4).forEach((k2) => { if (v[k2] === null || typeof v[k2] !== "object") add(k + " " + k2, v[k2]); });
      } else add(k, v);
    });
    return rows;
  }
  function label(k) {
    const s = String(k).replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim().toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function show(v) {
    if (Array.isArray(v)) return v.length + (v.length === 1 ? " item" : " items");
    if (typeof v === "number") return Number.isInteger(v) ? v.toLocaleString("en-US") : String(Math.round(v * 100) / 100);
    if (typeof v === "boolean") return v ? "yes" : "no";
    return clip(String(v), 80);
  }
  function clip(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  // The history of live checks: each is { t: time in ms, ok: true/false, ms: how long the reply took }.
  const KEEP_CHECKS = 200;
  function addCheck(checks, c) {
    const list = (Array.isArray(checks) ? checks : []).concat([{ t: Number(c.t), ok: !!c.ok, ms: Math.max(0, Math.round(Number(c.ms) || 0)) }]);
    return list.slice(-KEEP_CHECKS);
  }
  // Plain summary of the checks since "since" (ms): how many answered, and when it was last up and last down.
  function checkSummary(checks, since) {
    const list = (Array.isArray(checks) ? checks : []).filter((c) => c && c.t >= (since || 0));
    const up = list.filter((c) => c.ok);
    const last = list[list.length - 1] || null;
    const lastUp = up[up.length - 1] || null;
    const downs = list.filter((c) => !c.ok);
    // How long it has been answering without a miss: back from the newest check to the one after the last miss.
    let streakFrom = null;
    for (let i = list.length - 1; i >= 0 && list[i].ok; i--) streakFrom = list[i].t;
    return {
      count: list.length, up: up.length, percent: list.length ? Math.round((up.length / list.length) * 100) : null,
      last, lastUp: lastUp ? lastUp.t : null, lastDown: downs.length ? downs[downs.length - 1].t : null,
      upSince: last && last.ok ? streakFrom : null,
      avgMs: up.length ? Math.round(up.reduce((a, c) => a + c.ms, 0) / up.length) : null,
    };
  }
  // "5 minutes ago" wording for a time in the past.
  function ago(t, now) {
    const s = Math.max(0, Math.round((now - t) / 1000));
    if (s < 10) return "just now";
    if (s < 60) return s + " seconds ago";
    const m = Math.round(s / 60);
    if (m < 60) return m + (m === 1 ? " minute ago" : " minutes ago");
    const h = Math.round(m / 60);
    if (h < 48) return h + (h === 1 ? " hour ago" : " hours ago");
    const d = Math.round(h / 24);
    return d + " days ago";
  }

  const api = {
    VERSION, SOURCES, DISPLAYS, KMS_LINE, CONFIG_FILE, DEFAULTS, STAGES, CARE, PAGES, FIXES, KEEP_CHECKS,
    cleanHost, cleanPort, cleanUser, cleanSettings, isIp, isPrivateIp, netName, pageUrl, isHomeUrl, fill, overlayLines,
    applies, plan, progress, summarize, addCheck, checkSummary, ago,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FSC = api;
})(typeof window !== "undefined" ? window : globalThis);
