// Pico Analemma Planner: everything is saved on the device so the page opens with no signal.
// Serves the saved copy right away (except the Pico script, which is fetched fresh when online) and quietly fetches updates for next time.
const CACHE = "apl-v10";
const SHELL = ["./", "index.html", "style.css", "core.js", "app.js", "manifest.webmanifest", "icon.svg",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "pico/main.py"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    if (u.pathname.endsWith("/pico/main.py")) {  // the Pico script: always the newest copy when online
      const r = await fetch(e.request, { cache: "no-cache" }).catch(() => null);
      if (r && r.ok) { c.put(e.request, r.clone()); return r; }
      return (await c.match(e.request, { ignoreSearch: true })) || Response.error();
    }
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (await c.match("index.html")) || Response.error();
  }));
});
