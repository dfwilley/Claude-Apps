// Sonora Blooms: the small program that runs on Cloudflare beside the web pages (Cloudflare Pages "advanced mode").
// It keeps the plants people choose to share: one list every app user can see, and unlisted links with photos
// for people who have no app. Everything else it is asked for is handed to the ordinary web pages.
//
// It needs one thing set up in the Cloudflare dashboard: a D1 database bound to this Pages project under the
// name DB. Until that exists the pages work as before and every /api/ request answers "not set up".
// An optional secret named ADMIN_KEY unlocks the owner's clean-up page (admin.html).
// Optional email to the owner when a plant is added to the shared list or reported: a secret named RESEND_API_KEY
// (from resend.com) and a variable named NOTIFY_TO (one or more addresses, separated by commas; they are kept in
// Cloudflare, never in this file). NOTIFY_FROM can name the sender once a domain is verified with Resend.
// The tables are made on first use. The tests (tests/desert-bloom.test.js) run this file against a stand-in database.

const LIMITS = {
  finds: 300,        // plants one person can have on the shared list
  photos: 8,         // photos on one plant
  visits: 30,        // visits on one plant
  photoBytes: 1500000,
  linkFinds: 40,     // plants in one link
  links: 30,         // links one person can have at once
  linkDays: 30,
  list: 1000,        // plants sent in one reading of the shared list
  moveMiles: 1,      // how far someone other than the sharer can move a plant's spot in one go
  reportsToHide: 2,  // this many different people reporting a plant hides it until the owner looks
};
// Shared text is plants and places. Web addresses and these words are turned away; people can also report a plant.
const BLOCKED = ["fuck", "shit", "bitch", "cunt", "nigger", "faggot", "asshole", "porn", "viagra", "casino"];

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400" };
const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, CORS) });
const fail = (status, message) => json({ error: message }, status);
class Refuse extends Error { constructor(status, message) { super(message); this.status = status; } }

const ID = /^[A-Za-z0-9_-]{1,70}$/;
const tidy = (v, max) => String(v == null ? "" : v).trim().replace(/\s+/g, " ").slice(0, max);
const lines = (v, max) => String(v == null ? "" : v).replace(/\r/g, "").trim().slice(0, max);
function validDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
function allowedText(s) {
  const t = String(s).toLowerCase();
  if (/https?:\/\/|www\./.test(t)) return false;
  return !BLOCKED.some((w) => t.includes(w));
}
// Checks a plant sent by a phone the same way the app checks a file: anything odd is dropped or refused.
function cleanFind(f, needSpot) {
  if (!f || typeof f !== "object") throw new Refuse(400, "That is not a plant.");
  const category = tidy(f.category, 60), lat = Number(f.lat), lon = Number(f.lon);
  const hasSpot = f.lat != null && f.lon != null && f.lat !== "" && f.lon !== "" && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  if (!category) throw new Refuse(400, "The plant needs a category.");
  if (needSpot && !hasSpot) throw new Refuse(400, "The plant needs a saved spot before it can be shared.");
  const acc = Number(f.acc), out = {
    category, name: tidy(f.name, 80), date: validDate(f.date) ? f.date : "", place: tidy(f.place, 80),
    lat: hasSpot ? Number(lat.toFixed(6)) : null, lon: hasSpot ? Number(lon.toFixed(6)) : null, acc: hasSpot && f.acc != null && isFinite(acc) && acc > 0 ? Math.round(acc) : null,
    note: lines(f.note, 1500), photoIds: [], visits: [],
  };
  if (Array.isArray(f.photoIds)) for (const p of f.photoIds) if (typeof p === "string" && ID.test(p) && out.photoIds.length < LIMITS.photos && !out.photoIds.includes(p)) out.photoIds.push(p);
  if (Array.isArray(f.visits)) for (const v of f.visits) {
    if (!v || !validDate(v.date) || out.visits.length >= LIMITS.visits) continue;
    const photoId = typeof v.photoId === "string" && ID.test(v.photoId) ? v.photoId : null, note = lines(v.note, 800);
    if (note || photoId) out.visits.push({ date: v.date, note, photoId });
  }
  const text = [out.category, out.name, out.place, out.note].concat(out.visits.map((v) => v.note)).join("\n");
  if (!allowedText(text)) throw new Refuse(400, "Shared plants can't include web links or offensive words. Change the text and try again.");
  return out;
}
// Every photo a plant refers to, each with its small list-size copy (named with _t on the end).
const photoNames = (f) => f.photoIds.concat(f.visits.filter((v) => v.photoId).map((v) => v.photoId)).flatMap((p) => [p, p + "_t"]);

function milesBetween(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180, a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
function randomId(bytes) {
  const u = crypto.getRandomValues(new Uint8Array(bytes)); let s = "";
  for (const b of u) s += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[b % 62];
  return s;
}
async function sha256(text) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
}
function bytesOf(v) {   // a stored photo comes back from the database in one of three shapes
  if (v instanceof ArrayBuffer) return new Uint8Array(v);
  if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  if (Array.isArray(v)) return Uint8Array.from(v);
  return null;
}

// ---------- the database ----------
const TABLES = [
  "CREATE TABLE IF NOT EXISTS owners (id TEXT PRIMARY KEY, key_hash TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', banned INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS finds (id TEXT PRIMARY KEY, owner TEXT NOT NULL, list TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, expires INTEGER, hidden INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS finds_list ON finds (list, updated)",
  "CREATE INDEX IF NOT EXISTS finds_owner ON finds (owner)",
  "CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, find_id TEXT NOT NULL, body BLOB NOT NULL, bytes INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS photos_find ON photos (find_id)",
  "CREATE TABLE IF NOT EXISTS reports (find_id TEXT NOT NULL, owner TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, PRIMARY KEY (find_id, owner))",
];
const ready = new WeakMap();
function setUp(db) {
  if (!ready.has(db)) ready.set(db, db.batch(TABLES.map((t) => db.prepare(t))).catch((e) => { ready.delete(db); throw e; }));
  return ready.get(db);
}
const q = (db, sql, ...args) => db.prepare(sql).bind(...args);
const all = async (db, sql, ...args) => ((await q(db, sql, ...args).all()).results || []);

// Who is asking. A phone makes up its own id and a secret key the first time it shares; the first request
// registers them, and after that only the same key can change that phone's plants.
async function whoIs(request, db) {
  const m = /^Bearer ([A-Za-z0-9]{16,40})\.([A-Za-z0-9]{20,80})$/.exec(request.headers.get("Authorization") || "");
  if (!m) throw new Refuse(401, "This request needs the app.");
  const id = m[1], hash = await sha256(m[2]);
  await q(db, "INSERT OR IGNORE INTO owners (id, key_hash, created) VALUES (?, ?, ?)", id, hash, Date.now()).run();
  const row = await q(db, "SELECT key_hash, banned FROM owners WHERE id = ?", id).first();
  if (!row || row.key_hash !== hash) throw new Refuse(403, "That key does not match.");
  if (row.banned) throw new Refuse(403, "Sharing has been turned off for this phone.");
  return id;
}
async function body(request, max) {
  const text = await request.text();
  if (text.length > (max || 200000)) throw new Refuse(413, "Too much to send at once.");
  try { return JSON.parse(text); } catch (e) { throw new Refuse(400, "That could not be read."); }
}
// A stored plant as the app sees it: photo names become the full names used to fetch them.
function present(row) {
  const f = JSON.parse(row.data), full = (p) => row.id + "." + p;
  f.photoIds = f.photoIds.map(full); for (const v of f.visits) if (v.photoId) v.photoId = full(v.photoId);
  return Object.assign({ id: row.id, owner: row.owner, by: row.name || "", updated: row.updated }, f);
}
// Removes photos a plant no longer uses, and says which ones the phone still has to send.
async function settlePhotos(db, findId, find) {
  const want = photoNames(find).map((p) => findId + "." + p);
  const have = (await all(db, "SELECT id FROM photos WHERE find_id = ?", findId)).map((r) => r.id);
  const gone = have.filter((id) => !want.includes(id));
  for (const id of gone) await q(db, "DELETE FROM photos WHERE id = ?", id).run();
  return want.filter((id) => !have.includes(id));
}
async function removeFind(db, id) {
  await db.batch([q(db, "DELETE FROM photos WHERE find_id = ?", id), q(db, "DELETE FROM reports WHERE find_id = ?", id), q(db, "DELETE FROM finds WHERE id = ?", id)]);
}
async function sweep(db) {   // links past their date go, with their photos
  const old = await all(db, "SELECT id FROM finds WHERE expires IS NOT NULL AND expires < ? LIMIT 50", Date.now());
  for (const r of old) await removeFind(db, r.id);
}

// ---------- email to the owner ----------
// One message to each address, so an address the email service turns away does not stop the others.
// A failure here is never allowed to stop a plant being shared or reported.
async function notify(env, subject, lines) {
  try {
    const to = String(env.NOTIFY_TO || "").split(",").map((s) => s.trim()).filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)).slice(0, 5);
    if (!env.RESEND_API_KEY || !to.length) return;
    const from = String(env.NOTIFY_FROM || "Sonora Blooms <onboarding@resend.dev>"), text = lines.filter((l) => l != null).join("\n");
    await Promise.all(to.map((one) => fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [one], subject, text }) }).catch(() => null)));
  } catch (e) { /* no email this time */ }
}
function describe(find, by, id) {
  return ["Category: " + find.category, find.name ? "Name: " + find.name : null, "Shared by: " + (by || "(no name given)"), find.place ? "Place: " + find.place : null,
    find.lat != null ? "Spot: " + find.lat + ", " + find.lon + "  https://maps.apple.com/?ll=" + find.lat + "," + find.lon : null, find.date ? "Found: " + find.date : null,
    find.note ? "Notes: " + find.note : null, "Photos: " + find.photoIds.length, "", "To look at it, remove it or block the person: https://sonorablooms.pages.dev/admin.html", "(" + id + ")"];
}

// ---------- the requests ----------
async function api(request, env, path, later) {
  const db = env.DB, method = request.method;
  if (path === "status") return json({ ok: true, ready: !!db });
  if (!db) return fail(503, "Sharing is not set up yet.");
  await setUp(db);
  const parts = path.split("/"), now = Date.now();

  // The list every app user sees.
  if (path === "finds" && method === "GET") {
    const rows = await all(db, "SELECT f.id, f.owner, f.data, f.updated, o.name FROM finds f JOIN owners o ON o.id = f.owner WHERE f.list = 'pub' AND f.hidden = 0 AND o.banned = 0 ORDER BY f.updated DESC LIMIT ?", LIMITS.list);
    return json({ finds: rows.map(present) });
  }
  // Share one plant with everyone, or send its changes.
  if (parts[0] === "finds" && parts.length === 2 && method === "PUT") {
    const owner = await whoIs(request, db), local = parts[1];
    if (!ID.test(local)) throw new Refuse(400, "Bad name.");
    const b = await body(request), find = cleanFind(b.find, true), name = tidy(b.name, 30), id = owner + "." + local;
    if (!allowedText(name)) throw new Refuse(400, "Pick a different name to show with your plants.");
    const old = await q(db, "SELECT id, data FROM finds WHERE id = ?", id).first();
    if (old) {   // movedAt marks when the spot last changed, so every copy of the plant can follow it
      let was = {}; try { was = JSON.parse(old.data); } catch (e) { /* treat as new */ }
      find.movedAt = was.lat !== find.lat || was.lon !== find.lon ? now : Number(was.movedAt) || 0;
    }
    if (!old) {
      const n = await q(db, "SELECT COUNT(*) AS n FROM finds WHERE owner = ? AND list = 'pub'", owner).first();
      if (n && n.n >= LIMITS.finds) throw new Refuse(400, "You have reached the most plants one person can share (" + LIMITS.finds + ").");
    }
    await db.batch([
      q(db, "UPDATE owners SET name = ? WHERE id = ?", name, owner),
      q(db, "INSERT INTO finds (id, owner, list, data, created, updated) VALUES (?, ?, 'pub', ?, ?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data, updated = excluded.updated", id, owner, JSON.stringify(find), now, now),
    ]);
    if (!old) later(notify(env, "Sonora Blooms: new shared plant, " + (find.name || find.category), describe(find, name, id)));
    return json({ id, need: await settlePhotos(db, id, find) });
  }
  // Move a shared plant's spot. Anyone using the app may (the owner asked for this, December 13, 2026): a spot read from
  // a photo is often off, and whoever is standing at the plant can fix it for everyone. Only the spot changes.
  if (parts[0] === "finds" && parts.length === 3 && parts[2] === "move" && method === "POST") {
    const who = await whoIs(request, db), b = await body(request), id = parts[1], lat = Number(b.lat), lon = Number(b.lon);
    if (b.lat == null || b.lon == null || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Refuse(400, "That is not a spot.");
    const row = await q(db, "SELECT f.owner, f.data, o.name FROM finds f JOIN owners o ON o.id = f.owner WHERE f.id = ? AND f.list = 'pub'", id).first();
    if (!row) return fail(404, "That plant is no longer shared.");
    const find = JSON.parse(row.data), from = find.lat != null ? { lat: find.lat, lon: find.lon } : null;
    if (from && row.owner !== who && milesBetween(from.lat, from.lon, lat, lon) > LIMITS.moveMiles) throw new Refuse(400, "A shared plant's spot can be moved at most " + LIMITS.moveMiles + " mile at a time.");
    find.lat = Number(lat.toFixed(6)); find.lon = Number(lon.toFixed(6)); find.acc = null; find.movedAt = now; find.movedBy = who; find.movedFrom = from;
    await q(db, "UPDATE finds SET data = ?, updated = ? WHERE id = ?", JSON.stringify(find), now, id).run();
    if (row.owner !== who) later(notify(env, "Sonora Blooms: a shared plant's spot was moved, " + (find.name || find.category),
      ["Someone other than the sharer moved this plant's spot.", from ? "It was at: " + from.lat + ", " + from.lon + "  https://maps.apple.com/?ll=" + from.lat + "," + from.lon : null, "Moved by: " + who, ""].concat(describe(find, row.name, id))));
    return json({ ok: true, updated: now, movedAt: now });
  }
  // Stop sharing a plant.
  if (parts[0] === "finds" && parts.length === 2 && method === "DELETE") {
    const owner = await whoIs(request, db), row = await q(db, "SELECT owner FROM finds WHERE id = ?", parts[1]).first();
    if (row && row.owner !== owner) throw new Refuse(403, "That plant was shared from another phone.");
    if (row) await removeFind(db, parts[1]);
    return json({ ok: true });
  }
  // Report a plant on the shared list.
  if (parts[0] === "finds" && parts.length === 3 && parts[2] === "report" && method === "POST") {
    const owner = await whoIs(request, db), b = await body(request), id = parts[1];
    const row = await q(db, "SELECT f.id, f.data, o.name FROM finds f JOIN owners o ON o.id = f.owner WHERE f.id = ? AND f.list = 'pub'", id).first(); if (!row) return json({ ok: true });
    await q(db, "INSERT OR REPLACE INTO reports (find_id, owner, reason, at) VALUES (?, ?, ?, ?)", id, owner, tidy(b.reason, 300), now).run();
    const n = await q(db, "SELECT COUNT(*) AS n FROM reports WHERE find_id = ?", id).first();
    const hide = n && n.n >= LIMITS.reportsToHide;
    if (hide) await q(db, "UPDATE finds SET hidden = 1 WHERE id = ?", id).run();
    const found = JSON.parse(row.data);
    later(notify(env, "Sonora Blooms: a shared plant was REPORTED, " + (found.name || found.category),
      ["Someone reported this plant. Reports so far: " + (n ? n.n : 1) + "." + (hide ? " It is now hidden from everyone until you clear or remove it." : ""), "Apple expects reports to be dealt with within 24 hours.", ""].concat(describe(found, row.name, id))));
    return json({ ok: true });
  }
  // A photo: sent by the phone that shared the plant, fetched by anyone who can see the plant.
  if (parts[0] === "photos" && parts.length === 2) {
    const id = parts[1], seg = id.split(".");
    if (seg.length !== 3 || !seg.every((s) => ID.test(s))) throw new Refuse(400, "Bad name.");
    if (method === "GET") {
      const row = await q(db, "SELECT body FROM photos WHERE id = ?", id).first(), bytes = row && bytesOf(row.body);
      if (!bytes) return fail(404, "No such photo.");
      return new Response(bytes, { headers: Object.assign({ "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" }, CORS) });
    }
    if (method === "PUT") {
      const owner = await whoIs(request, db), findId = seg[0] + "." + seg[1];
      const row = await q(db, "SELECT owner, data FROM finds WHERE id = ?", findId).first();
      if (!row || row.owner !== owner) throw new Refuse(403, "That photo does not belong to one of your shared plants.");
      if (!photoNames(JSON.parse(row.data)).includes(seg[2])) throw new Refuse(400, "That plant does not use this photo.");
      const buf = await request.arrayBuffer(), u = new Uint8Array(buf);
      if (u.length > LIMITS.photoBytes) throw new Refuse(413, "That photo is too big to share.");
      if (u.length < 4 || u[0] !== 0xFF || u[1] !== 0xD8) throw new Refuse(400, "That is not a photo.");
      await q(db, "INSERT OR REPLACE INTO photos (id, find_id, body, bytes) VALUES (?, ?, ?, ?)", id, findId, buf, u.length).run();
      return json({ ok: true });
    }
  }
  // A link with photos for people who have no app: a copy of the ticked plants, kept for 30 days, on no list.
  if (path === "links" && method === "POST") {
    const owner = await whoIs(request, db), b = await body(request, 400000);
    if (!Array.isArray(b.finds) || !b.finds.length) throw new Refuse(400, "Tick at least one plant.");
    if (b.finds.length > LIMITS.linkFinds) throw new Refuse(400, "A link holds up to " + LIMITS.linkFinds + " plants.");
    await sweep(db);
    const n = await q(db, "SELECT COUNT(DISTINCT list) AS n FROM finds WHERE owner = ? AND list != 'pub'", owner).first();
    if (n && n.n >= LIMITS.links) throw new Refuse(400, "You have " + LIMITS.links + " links in use. They clear themselves after " + LIMITS.linkDays + " days.");
    const link = randomId(22), expires = now + LIMITS.linkDays * 86400000, made = [], need = [];
    b.finds.forEach((f, i) => { const find = cleanFind(f, false), id = owner + "." + link + "-" + i; made.push({ id, find }); for (const p of photoNames(find)) need.push(id + "." + p); });
    await db.batch(made.map((m, i) => q(db, "INSERT INTO finds (id, owner, list, data, created, updated, expires) VALUES (?, ?, ?, ?, ?, ?, ?)", m.id, owner, link, JSON.stringify(m.find), now, now + i, expires)));
    return json({ id: link, expires, need });
  }
  if (parts[0] === "links" && parts.length === 2 && method === "GET") {
    if (!ID.test(parts[1]) || parts[1] === "pub") return fail(404, "No such link.");
    const rows = await all(db, "SELECT f.id, f.owner, f.data, f.updated, f.expires, o.name FROM finds f JOIN owners o ON o.id = f.owner WHERE f.list = ? AND f.expires > ? AND o.banned = 0 ORDER BY f.updated", parts[1], now);
    if (!rows.length) return fail(404, "This link has expired or was removed.");
    return json({ finds: rows.map(present), expires: rows[0].expires });
  }
  // The owner's clean-up page.
  if (parts[0] === "admin") {
    const key = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
    if (!env.ADMIN_KEY || String(env.ADMIN_KEY).length < 12 || (await sha256(key)) !== (await sha256(String(env.ADMIN_KEY)))) throw new Refuse(403, "Wrong key.");
    if (path === "admin/finds" && method === "GET") {
      const rows = await all(db, "SELECT f.id, f.owner, f.list, f.data, f.updated, f.hidden, f.expires, o.name, o.banned, (SELECT COUNT(*) FROM reports r WHERE r.find_id = f.id) AS reports, (SELECT group_concat(r.reason, ' | ') FROM reports r WHERE r.find_id = f.id) AS reasons FROM finds f JOIN owners o ON o.id = f.owner ORDER BY reports DESC, f.updated DESC LIMIT 2000");
      return json({ finds: rows.map((r) => Object.assign(present(r), { list: r.list === "pub" ? "everyone" : "link", hidden: !!r.hidden, banned: !!r.banned, reports: r.reports, reasons: r.reasons || "", expires: r.expires })) });
    }
    if (path === "admin/act" && method === "POST") {
      const b = await body(request);
      if (b.action === "remove" && typeof b.id === "string") await removeFind(db, b.id);
      else if (b.action === "keep" && typeof b.id === "string") await db.batch([q(db, "DELETE FROM reports WHERE find_id = ?", b.id), q(db, "UPDATE finds SET hidden = 0 WHERE id = ?", b.id)]);
      else if ((b.action === "ban" || b.action === "unban") && typeof b.owner === "string") {
        await q(db, "UPDATE owners SET banned = ? WHERE id = ?", b.action === "ban" ? 1 : 0, b.owner).run();
        if (b.action === "ban") for (const r of await all(db, "SELECT id FROM finds WHERE owner = ?", b.owner)) await removeFind(db, r.id);
      } else throw new Refuse(400, "Unknown action.");
      return json({ ok: true });
    }
  }
  return fail(404, "No such request.");
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    // Email is sent after the answer has gone back, so sharing is never slowed by it.
    const later = (p) => { if (ctx && ctx.waitUntil) ctx.waitUntil(p); else p.catch(() => {}); };
    try { return await api(request, env, url.pathname.slice(5).replace(/\/+$/, ""), later); }
    catch (e) { return e instanceof Refuse ? fail(e.status, e.message) : fail(500, "The sharing service had a problem. Try again in a minute."); }
  },
};
