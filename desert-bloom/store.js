// Sonora Blooms: where the log lives. On this device only.
// Web page: the browser's own storage (IndexedDB). iPhone app: files in the app's Documents folder.
(function (root) {
  "use strict";
  const handler = root.webkit && root.webkit.messageHandlers && root.webkit.messageHandlers.desertbloom;
  const pending = {}; let seq = 0;
  root.__bloomReply = (id, ok, value) => { const p = pending[id]; if (!p) return; delete pending[id]; ok ? p.resolve(value) : p.reject(new Error(value || "iPhone app error")); };
  function native(cmd, args) { return new Promise((resolve, reject) => { const id = ++seq; pending[id] = { resolve, reject }; handler.postMessage(Object.assign({ id, cmd }, args || {})); }); }
  function toBase64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = () => rej(new Error("Could not read the file")); r.readAsDataURL(blob); }); }

  const ver = {};
  const NativeStore = {
    kind: "native",
    async loadDB() { const s = await native("readDB"); return s ? JSON.parse(s) : null; },
    async saveDB(db) { await native("writeDB", { json: JSON.stringify(db) }); },
    async putPhoto(id, blob) { await native("putPhoto", { photoId: id, base64: await toBase64(blob) }); ver[id] = (ver[id] || 0) + 1; },
    async photoURL(id) { return "_files/photos/" + encodeURIComponent(id) + ".jpg" + (ver[id] ? "?v=" + ver[id] : ""); },
    async photoBlob(id) { const r = await fetch(await this.photoURL(id)); return r.ok ? r.blob() : null; },
    async deletePhoto(id) { await native("deletePhoto", { photoId: id }); },
    async share(name, blob) { await native("share", { name, base64: await toBase64(blob) }); },
    // The list of plants shared by everyone, as last fetched, kept so it can be read with no signal.
    async loadCache() { const s = await native("readCache"); return s ? JSON.parse(s) : null; },
    async saveCache(c) { await native("writeCache", { json: JSON.stringify(c) }); },
    locate() { return native("location"); },
    // Reminders for monitored plants (iPhone and iPad only): replaces the whole set. items: [{ id, due: "YYYY-MM-DD", title, body }].
    // Answers { allowed: false } if notifications are turned off for the app.
    notify(items) { return native("notify", { items }); },
    // One reminder a minute from now, to see that notifications work. item: { id, title, body }.
    notifyTest(item) { return native("notifyTest", { item }); },
    // The find a tapped reminder asked to open, once, or null.
    pendingOpen() { return native("pendingOpen"); },
    // The map inside the app (iPhone and iPad only). pins: [{ id, name, lat, lon, photoId, blob }]; a pin with a blob (a photo not saved yet) is sent as data.
    // Answers { open: id } when a pin's plant is opened, { lat, lon } when a pin was moved and Done tapped, or null.
    async map(args) {
      const pins = [];
      for (const p of args.pins) pins.push({ id: p.id, name: p.name, lat: p.lat, lon: p.lon, photoId: p.photoId || undefined, photoData: p.blob ? await toBase64(p.blob) : undefined });
      return native("map", Object.assign({}, args, { pins }));
    },
  };

  let dbp = null;
  function idb() {
    if (!dbp) dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open("desert-bloom", 1);
      req.onupgradeneeded = () => { req.result.createObjectStore("kv"); req.result.createObjectStore("photos"); };
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error || new Error("This browser would not open its storage"));
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await idb();
    return new Promise((resolve, reject) => { const t = d.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => resolve(r && r.result); t.onerror = t.onabort = () => reject(t.error || new Error("Could not save")); });
  }
  const urls = {};
  const WebStore = {
    kind: "web",
    async loadDB() { return (await tx("kv", "readonly", (s) => s.get("db"))) || null; },
    async saveDB(db) { await tx("kv", "readwrite", (s) => s.put(JSON.parse(JSON.stringify(db)), "db")); },
    async putPhoto(id, blob) { await tx("photos", "readwrite", (s) => s.put(blob, id)); if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } },
    async photoBlob(id) { return (await tx("photos", "readonly", (s) => s.get(id))) || null; },
    async loadCache() { return (await tx("kv", "readonly", (s) => s.get("shared"))) || null; },
    async saveCache(c) { await tx("kv", "readwrite", (s) => s.put(JSON.parse(JSON.stringify(c)), "shared")); },
    async photoURL(id) { if (!urls[id]) { const b = await this.photoBlob(id); if (!b) return ""; urls[id] = URL.createObjectURL(b); } return urls[id]; },
    async deletePhoto(id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } await tx("photos", "readwrite", (s) => s.delete(id)); },
    async share(name, blob) {
      const file = new File([blob], name, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === "AbortError") return; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    },
    locate() {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error("This browser can't give a location."));
        navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }),
          (e) => reject(new Error(e.code === 1 ? "Location is turned off for this page. You can still type the place." : "Couldn't get a location fix. You can still type the place.")),
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      });
    },
    persist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* fine */ } },
  };
  root.BloomStore = handler ? NativeStore : WebStore;
})(typeof self !== "undefined" ? self : this);
