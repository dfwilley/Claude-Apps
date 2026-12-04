// Learn One Thing Tonight: picking tonight's topic, the review schedule, streaks and backups.
// No screen code here, so it can be tested with Node. Days are "YYYY-MM-DD" strings in the phone's own time,
// and a day runs from 4 AM to 4 AM, so a topic read at half past midnight still counts for the evening before.
(function (root) {
  "use strict";

  const ROLLOVER_HOUR = 4;
  // After the first read, a topic comes back after 3 days; each right answer pushes the next check further out.
  // A wrong answer brings it back in 2 days and starts the ladder again. Past the last step it has "stuck".
  const INTERVALS = [3, 7, 21, 60];
  const RETRY_DAYS = 2;
  const MAX_REVIEWS_A_NIGHT = 3;

  // ---------- days ----------
  const pad = (n) => String(n).padStart(2, "0");
  function dayKey(date = new Date()) {
    const d = new Date(date.getTime() - ROLLOVER_HOUR * 3600 * 1000);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function parseDay(key) { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12); }
  function addDays(key, n) {
    const d = parseDay(key); d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function daysBetween(a, b) { return Math.round((parseDay(b) - parseDay(a)) / 86400000); }
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function longDay(key) { const d = parseDay(key); return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`; }
  function shortDay(key) { const d = parseDay(key); return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; }
  // "tomorrow", "Monday", "Monday, December 14": how a coming day reads in a sentence.
  function whenDay(key, today) {
    const n = daysBetween(today, key);
    if (n <= 0) return "tonight";
    if (n === 1) return "tomorrow";
    if (n < 7) return DAYS[parseDay(key).getDay()];
    return longDay(key);
  }

  // ---------- small helpers ----------
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  // The answers in the library list the right one first; this mixes them the same way every time for one sitting.
  function shuffled(q, seed) {
    const order = q.a.map((_, i) => i);
    let s = hash(seed) || 1;
    for (let i = order.length - 1; i > 0; i--) {
      s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; s = (s ^ (s >>> 13)) >>> 0;
      const j = s % (i + 1); [order[i], order[j]] = [order[j], order[i]];
    }
    return { choices: order.map((i) => q.a[i]), correct: order.indexOf(q.c) };
  }

  // ---------- saved state ----------
  function newState(cats) {
    const on = {}; (cats || []).forEach((c) => { on[c.k] = true; });
    return {
      v: 1,
      topics: {},          // id -> { learned, step, due, stuck, reviews, right, wrong, last }
      log: [],             // { day, id, kind: "learn" | "review", right }
      tonight: null,       // { day, id, swapped: [], done, extra }
      settings: { cats: on, remind: false, remindTime: "19:30" },
    };
  }
  // Fills in anything an older save is missing, so the app never trips over it.
  function tidy(s, cats) {
    const base = newState(cats);
    if (!s || typeof s !== "object") return base;
    const out = Object.assign(base, s);
    out.topics = s.topics && typeof s.topics === "object" ? s.topics : {};
    out.log = Array.isArray(s.log) ? s.log : [];
    out.settings = Object.assign(base.settings, s.settings || {});
    out.settings.cats = Object.assign({}, base.settings.cats, (s.settings && s.settings.cats) || {});
    return out;
  }

  const byId = (topics) => { const m = {}; topics.forEach((t) => { m[t.id] = t; }); return m; };
  function enabledCats(state, cats) {
    const on = cats.filter((c) => state.settings.cats[c.k] !== false).map((c) => c.k);
    return on.length ? on : cats.map((c) => c.k);
  }

  // ---------- tonight's topic ----------
  // A topic not read yet, from an interest that's switched on. The interest least recently learned goes first,
  // so the evenings move around; the date breaks ties so the pick holds steady all evening.
  function pickNew(state, today, topics, cats, exclude = []) {
    const skip = new Set(exclude);
    const on = enabledCats(state, cats);
    const unread = topics.filter((t) => !state.topics[t.id] && !skip.has(t.id));
    let pool = unread.filter((t) => on.includes(t.cat));
    if (!pool.length) pool = unread; // every switched-on interest is used up: borrow from the others
    if (!pool.length) return null;
    const lastLearned = {};
    state.log.forEach((e) => { if (e.kind === "learn") { const t = topics.find((x) => x.id === e.id); if (t) lastLearned[t.cat] = e.day; } });
    const catsInPool = [...new Set(pool.map((t) => t.cat))];
    catsInPool.sort((a, b) => {
      const la = lastLearned[a] || "", lb = lastLearned[b] || "";
      if (la !== lb) return la < lb ? -1 : 1;
      return hash(today + a) - hash(today + b);
    });
    const inCat = pool.filter((t) => t.cat === catsInPool[0]);
    return inCat[hash(today + "|" + state.log.length) % inCat.length].id;
  }

  // Makes sure there is a topic for tonight and returns it (or null when every topic has been read).
  function tonight(state, today, topics, cats) {
    const t = state.tonight;
    if (t && t.day === today && (t.done || !state.topics[t.id])) return t;
    const id = pickNew(state, today, topics, cats, t && t.day === today ? t.swapped || [] : []);
    state.tonight = id ? { day: today, id, swapped: t && t.day === today ? t.swapped || [] : [], done: false } : null;
    return state.tonight;
  }

  // "Something else": puts tonight's pick aside (it stays in the library for another night) and picks again.
  function swap(state, today, topics, cats) {
    const t = tonight(state, today, topics, cats);
    if (!t || t.done) return t;
    const swapped = [...(t.swapped || []), t.id];
    let id = pickNew(state, today, topics, cats, swapped);
    if (!id) { id = pickNew(state, today, topics, cats, []); swapped.length = 0; } // gone round them all: start over
    state.tonight = { day: today, id: id || t.id, swapped, done: false };
    return state.tonight;
  }

  // "One more": after tonight's is done, offers a bonus topic.
  function another(state, today, topics, cats) {
    const id = pickNew(state, today, topics, cats, []);
    if (!id) return null;
    state.tonight = { day: today, id, swapped: [], done: false, extra: true };
    return state.tonight;
  }

  // ---------- learning and reviews ----------
  function learn(state, id, right, today) {
    if (state.topics[id]) return state.topics[id];
    const rec = { learned: today, step: 0, due: addDays(today, right ? INTERVALS[0] : RETRY_DAYS), stuck: false, reviews: 0, right: right ? 1 : 0, wrong: right ? 0 : 1, last: today };
    state.topics[id] = rec;
    state.log.push({ day: today, id, kind: "learn", right: !!right });
    if (state.tonight && state.tonight.day === today) state.tonight = Object.assign({}, state.tonight, { id, done: true });
    else state.tonight = { day: today, id, swapped: [], done: true };
    return rec;
  }

  function review(state, id, right, today) {
    const rec = state.topics[id];
    if (!rec) return null;
    rec.reviews++; rec.last = today;
    if (right) {
      rec.right++;
      rec.step++;
      if (rec.step >= INTERVALS.length) { rec.stuck = true; rec.due = null; }
      else rec.due = addDays(today, INTERVALS[rec.step]);
    } else {
      rec.wrong++;
      rec.step = 0; rec.stuck = false;
      rec.due = addDays(today, RETRY_DAYS);
    }
    state.log.push({ day: today, id, kind: "review", right: !!right });
    return rec;
  }

  // Topics due for a check tonight, the longest-waiting first, a few at a time so it stays one small thing.
  function dueReviews(state, today, topics) {
    const known = byId(topics);
    return Object.keys(state.topics)
      .filter((id) => known[id] && state.topics[id].due && state.topics[id].due <= today && state.topics[id].last !== today)
      .sort((a, b) => (state.topics[a].due < state.topics[b].due ? -1 : state.topics[a].due > state.topics[b].due ? 1 : (a < b ? -1 : 1)))
      .slice(0, MAX_REVIEWS_A_NIGHT);
  }

  // The first question is asked when a topic is read; after that the questions take turns, starting with the second.
  function questionFor(topic, rec, kind) {
    if (kind === "learn" || !rec || topic.qs.length < 2) return topic.qs[0];
    return topic.qs[(rec.reviews + 1) % topic.qs.length];
  }

  function status(rec, today) {
    if (!rec) return "new";
    if (rec.stuck) return "stuck";
    if (rec.due && rec.due <= today) return "due";
    return "learning";
  }

  // ---------- progress ----------
  // Evenings in a row with something learned or checked, counting back from tonight (or last night, if tonight isn't done yet).
  function streak(state, today) {
    const days = new Set(state.log.map((e) => e.day));
    let d = days.has(today) ? today : addDays(today, -1), n = 0;
    while (days.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function stats(state, today, topics) {
    const known = byId(topics);
    const ids = Object.keys(state.topics).filter((id) => known[id]);
    const reviews = state.log.filter((e) => e.kind === "review");
    return {
      learned: ids.length,
      stuck: ids.filter((id) => state.topics[id].stuck).length,
      due: ids.filter((id) => status(state.topics[id], today) === "due").length,
      left: topics.length - ids.length,
      total: topics.length,
      reviews: reviews.length,
      rememberedPct: reviews.length ? Math.round(100 * reviews.filter((e) => e.right).length / reviews.length) : null,
      evenings: new Set(state.log.map((e) => e.day)).size,
      streak: streak(state, today),
    };
  }
  function nextDue(state, topics) {
    const known = byId(topics);
    const dues = Object.keys(state.topics).filter((id) => known[id] && state.topics[id].due).map((id) => state.topics[id].due).sort();
    return dues[0] || null;
  }

  // ---------- backups ----------
  function backup(state, now = new Date()) {
    return JSON.stringify({ app: "learn-one-thing", saved: now.toISOString(), state }, null, 1);
  }
  // Returns the saved state, or throws an error with a plain message.
  function readBackup(text, cats) {
    let o;
    try { o = JSON.parse(text); } catch { throw new Error("That file isn't a Learn One Thing Tonight backup."); }
    if (!o || o.app !== "learn-one-thing" || !o.state || typeof o.state.topics !== "object") throw new Error("That file isn't a Learn One Thing Tonight backup.");
    return tidy(o.state, cats);
  }

  // ---------- reminders ----------
  // Calendar reminders come as ready-made files, one per half hour: "19:40" uses the 19:30 file.
  function reminderSlot(hhmm) {
    const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || "");
    let h = m ? Math.min(23, Number(m[1])) : 19, mm = m ? Number(m[2]) : 30;
    mm = mm < 30 ? 0 : 30;
    return pad(h) + pad(mm);
  }
  function clock(hhmm) {
    const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || "19:30"); const h = Number(m[1]);
    return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
  }

  const api = {
    ROLLOVER_HOUR, INTERVALS, RETRY_DAYS, MAX_REVIEWS_A_NIGHT,
    dayKey, parseDay, addDays, daysBetween, longDay, shortDay, whenDay, hash, shuffled,
    newState, tidy, enabledCats, pickNew, tonight, swap, another, learn, review, dueReviews, questionFor, status,
    streak, stats, nextDue, backup, readBackup, reminderSlot, clock,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LOT = api;
})(this);
