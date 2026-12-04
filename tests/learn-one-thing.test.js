// Tests the topics, tonight's pick and the review schedule of Learn One Thing Tonight. Run: node tests/learn-one-thing.test.js
const path = require("path");
const fs = require("fs");
const assert = require("assert");
const DIR = path.join(__dirname, "../learn-one-thing");
const L = require(path.join(DIR, "core.js"));
const { CATS, TOPICS } = require(path.join(DIR, "topics.js"));
let checks = 0;
const ok = (cond, msg) => { assert(cond, msg); checks++; };

// ---------- the topic library ----------
const ids = new Set(), catKeys = new Set(CATS.map((c) => c.k));
ok(TOPICS.length >= 30, "at least a month of evenings");
for (const t of TOPICS) {
  ok(/^[a-z0-9-]+$/.test(t.id) && !ids.has(t.id), `id ${t.id} is unique and simple`); ids.add(t.id);
  ok(catKeys.has(t.cat), `${t.id} has a known interest`);
  for (const k of ["title", "tie", "key", "try"]) ok(typeof t[k] === "string" && t[k].trim().length > 5, `${t.id} has ${k}`);
  ok(Array.isArray(t.body) && t.body.length >= 3, `${t.id} has paragraphs`);
  const words = t.body.join(" ").split(/\s+/).length;
  ok(words >= 200 && words <= 420, `${t.id} is about a two-minute read (${words} words)`);
  ok(t.qs.length >= 2, `${t.id} has a question for tonight and one for the check`);
  for (const q of t.qs) {
    ok(q.q.endsWith("?"), `${t.id}: "${q.q}" is a question`);
    ok(q.a.length === 4 && new Set(q.a).size === 4, `${t.id}: four different answers`);
    ok(Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length, `${t.id}: right answer is one of them`);
    ok(q.why && q.why.length > 10, `${t.id}: explains the answer`);
  }
  ok(t.qs[0].q !== t.qs[1].q, `${t.id}: the check asks something different`);
  ok(!/undefined|NaN/.test(JSON.stringify(t)), `${t.id} has no broken text`);
}
for (const c of CATS) ok(TOPICS.some((t) => t.cat === c.k), `${c.n} has topics`);

// ---------- shuffled answers keep track of the right one ----------
for (const t of TOPICS) for (const q of t.qs) for (let n = 0; n < 400; n++) {
  const sh = L.shuffled(q, t.id + L.addDays("2026-01-01", n) + (n % 2 ? "check" : ""));
  ok(sh.choices.length === 4 && sh.choices[sh.correct] === q.a[q.c], "shuffle keeps the right answer");
  ok([...sh.choices].sort().join("|") === [...q.a].sort().join("|"), `shuffle shows every answer once (${t.id})`);
}
const spots = new Set(TOPICS.map((t) => L.shuffled(t.qs[0], t.id + "2026-12-04").correct));
ok(spots.size >= 3, "the right answer isn't always in the same place");
assert.deepStrictEqual(L.shuffled(TOPICS[0].qs[0], "x"), L.shuffled(TOPICS[0].qs[0], "x"), "same seed, same order");

// ---------- days ----------
ok(L.dayKey(new Date(2026, 11, 4, 20, 0)) === "2026-12-04", "evening is that day");
ok(L.dayKey(new Date(2026, 11, 5, 0, 30)) === "2026-12-04", "half past midnight still counts for the evening before");
ok(L.dayKey(new Date(2026, 11, 5, 4, 1)) === "2026-12-05", "after 4 AM it's the new day");
ok(L.addDays("2026-12-30", 3) === "2027-01-02", "adding days crosses the year");
ok(L.addDays("2027-03-13", 1) === "2027-03-14" && L.addDays("2026-11-01", 1) === "2026-11-02", "clock changes don't skip days");
ok(L.daysBetween("2026-12-04", "2027-02-02") === 60, "days between");
ok(L.longDay("2026-12-04") === "Friday, December 4", "long day name");
ok(L.whenDay("2026-12-05", "2026-12-04") === "tomorrow" && L.whenDay("2026-12-07", "2026-12-04") === "Monday", "when a check comes back");
ok(L.whenDay("2026-12-25", "2026-12-04") === "Friday, December 25", "far-off checks give the date");

// ---------- tonight's pick ----------
let S = L.newState(CATS);
const D0 = "2026-12-04";
const t1 = L.tonight(S, D0, TOPICS, CATS);
ok(t1 && t1.day === D0 && !t1.done && ids.has(t1.id), "a topic for tonight");
ok(L.tonight(S, D0, TOPICS, CATS).id === t1.id, "the pick holds all evening");
const t2 = L.swap(S, D0, TOPICS, CATS);
ok(t2.id !== t1.id && t2.swapped.includes(t1.id), "Something else picks a different topic");
ok(L.tonight(S, D0, TOPICS, CATS).id === t2.id, "the swap holds");
ok(!S.topics[t1.id], "a swapped topic stays unread for another night");

// only switched-on interests
const S2 = L.newState(CATS);
CATS.forEach((c) => { S2.settings.cats[c.k] = c.k === "sky"; });
for (let i = 0; i < 5; i++) {
  const day = L.addDays(D0, i);
  const t = L.tonight(S2, day, TOPICS, CATS);
  ok(TOPICS.find((x) => x.id === t.id).cat === "sky", "picks from the switched-on interest");
  L.learn(S2, t.id, true, day);
}
const sixth = L.tonight(S2, L.addDays(D0, 5), TOPICS, CATS);
ok(sixth && TOPICS.find((x) => x.id === sixth.id).cat !== "sky", "when an interest runs out it borrows from the others");

// a month of evenings: no repeats, and the interests take turns
let S3 = L.newState(CATS);
const seen = [], cats = [];
for (let i = 0; i < TOPICS.length; i++) {
  const day = L.addDays(D0, i);
  const t = L.tonight(S3, day, TOPICS, CATS);
  ok(t && !seen.includes(t.id), "no topic comes twice");
  seen.push(t.id); cats.push(TOPICS.find((x) => x.id === t.id).cat);
  L.learn(S3, t.id, i % 3 !== 0, day);
}
ok(new Set(cats.slice(0, CATS.length)).size === CATS.length, "the first week covers every interest");
for (let i = 1; i < 10; i++) ok(cats[i] !== cats[i - 1], "the same interest doesn't come two nights running at first");
ok(L.tonight(S3, L.addDays(D0, TOPICS.length), TOPICS, CATS) === null, "nothing left once every topic is read");
ok(L.stats(S3, L.addDays(D0, TOPICS.length), TOPICS).learned === TOPICS.length, "every topic counted");

// ---------- learning and the review schedule ----------
S = L.newState(CATS);
const id = TOPICS[0].id;
L.tonight(S, D0, TOPICS, CATS);
let rec = L.learn(S, id, true, D0);
ok(rec.due === "2026-12-07" && rec.step === 0, "first check 3 days after reading");
ok(S.tonight.done && S.tonight.id === id, "learning a topic finishes tonight with it");
ok(L.learn(S, id, false, D0) === rec && S.log.length === 1, "learning twice changes nothing");
ok(L.dueReviews(S, "2026-12-06", TOPICS).length === 0, "not due early");
ok(L.dueReviews(S, "2026-12-07", TOPICS)[0] === id, "due on its day");
ok(L.dueReviews(S, "2026-12-20", TOPICS)[0] === id, "still due if an evening is missed");
ok(L.questionFor(TOPICS[0], rec, "learn") === TOPICS[0].qs[0], "tonight's question is the first one");
ok(L.questionFor(TOPICS[0], rec, "review") === TOPICS[0].qs[1], "the first check asks the second question");
L.review(S, id, true, "2026-12-07");
ok(rec.due === "2026-12-14" && rec.step === 1, "right: next check a week later");
ok(L.questionFor(TOPICS[0], rec, "review") === TOPICS[0].qs[0], "the questions take turns");
ok(L.dueReviews(S, "2026-12-07", TOPICS).length === 0, "not asked again the same evening");
L.review(S, id, false, "2026-12-14");
ok(rec.due === "2026-12-16" && rec.step === 0 && rec.wrong === 1, "a miss: back in 2 days and the climb starts again");
L.review(S, id, true, "2026-12-16"); ok(rec.due === "2026-12-23", "7 days");
L.review(S, id, true, "2026-12-23"); ok(rec.due === "2027-01-13", "21 days");
L.review(S, id, true, "2027-01-13"); ok(rec.due === "2027-03-14", "60 days");
ok(L.status(rec, "2027-01-14") === "learning" && L.status(rec, "2027-03-14") === "due", "status follows the due date");
L.review(S, id, true, "2027-03-14");
ok(rec.stuck && rec.due === null && L.status(rec, "2027-03-15") === "stuck", "four right in a row: stuck for good");
ok(L.review(S, "no-such-topic", true, D0) === null, "unknown topics are ignored");

// a missed first question comes back sooner
S = L.newState(CATS);
ok(L.learn(S, TOPICS[1].id, false, D0).due === "2026-12-06", "missed tonight: back in 2 days");

// no more than a few checks a night, oldest first
S = L.newState(CATS);
TOPICS.slice(0, 6).forEach((t, i) => L.learn(S, t.id, true, L.addDays(D0, i)));
const due = L.dueReviews(S, "2026-12-20", TOPICS);
ok(due.length === L.MAX_REVIEWS_A_NIGHT && due[0] === TOPICS[0].id, "a few checks a night, the longest-waiting first");

// learning from the library replaces an unread pick for tonight
S = L.newState(CATS);
const pick = L.tonight(S, D0, TOPICS, CATS);
const other = TOPICS.find((t) => t.id !== pick.id).id;
L.learn(S, other, true, D0);
ok(S.tonight.id === other && S.tonight.done && !S.topics[pick.id], "the library topic becomes tonight's; the pick stays unread");
const more = L.another(S, D0, TOPICS, CATS);
ok(more && more.extra && !more.done && !S.topics[more.id], "One more offers a new topic");

// ---------- streaks and stats ----------
S = L.newState(CATS);
["2026-12-01", "2026-12-02", "2026-12-03"].forEach((d, i) => L.learn(S, TOPICS[i].id, true, d));
ok(L.streak(S, "2026-12-03") === 3, "three evenings in a row");
ok(L.streak(S, "2026-12-04") === 3, "tonight not done yet keeps last night's streak");
ok(L.streak(S, "2026-12-05") === 0, "a missed evening ends it");
L.review(S, TOPICS[0].id, true, "2026-12-04"); L.review(S, TOPICS[1].id, false, "2026-12-05");
const st = L.stats(S, "2026-12-05", TOPICS);
ok(st.learned === 3 && st.reviews === 2 && st.rememberedPct === 50 && st.evenings === 5 && st.streak === 5, "stats add up");
ok(L.nextDue(S, TOPICS) === "2026-12-06", "next check date");

// ---------- backups ----------
const text = L.backup(S, new Date("2026-12-05T20:00:00Z"));
const back = L.readBackup(text, CATS);
assert.deepStrictEqual(back.topics, S.topics); assert.deepStrictEqual(back.log, S.log); checks++;
assert.throws(() => L.readBackup("not json", CATS), /isn't a Learn One Thing Tonight backup/); checks++;
assert.throws(() => L.readBackup(JSON.stringify({ app: "other", state: {} }), CATS), /backup/); checks++;
const old = L.tidy({ topics: { [TOPICS[0].id]: { learned: D0, step: 0, due: "2026-12-07" } } }, CATS);
ok(Array.isArray(old.log) && old.settings.cats.flying === true && old.settings.remindTime === "19:30", "an older save gets the missing parts");
ok(L.tidy(null, CATS).v === 1 && L.tidy("junk", CATS).topics, "a broken save starts fresh");

// ---------- reminders ----------
ok(L.reminderSlot("19:30") === "1930" && L.reminderSlot("19:44") === "1930" && L.reminderSlot("07:05") === "0700" && L.reminderSlot("") === "1930", "reminder half-hour slots");
ok(L.clock("19:30") === "7:30 PM" && L.clock("00:00") === "12:00 AM", "clock times read naturally");
for (let h = 0; h < 24; h++) for (const m of ["00", "30"]) {
  const f = path.join(DIR, "reminders", `${String(h).padStart(2, "0")}${m}.ics`);
  ok(fs.existsSync(f) && /RRULE:FREQ=DAILY/.test(fs.readFileSync(f, "utf8")), `reminder file ${path.basename(f)}`);
}

// ---------- offline list and page ----------
const sw = fs.readFileSync(path.join(DIR, "sw.js"), "utf8");
const shell = JSON.parse(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1].replace(/"/g, '"'));
for (const f of shell) if (f !== "./") ok(fs.existsSync(path.join(DIR, f)), `offline file ${f} exists`);
const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
for (const src of [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])) {
  ok(shell.includes(src), `${src} is kept for offline use`);
}
for (const f of ["topics.js", "core.js", "app.js"]) {
  const code = fs.readFileSync(path.join(DIR, f), "utf8");
  ok(!/https?:\/\/(?!dfwilley\.github\.io)/.test(code.replace(/\/\/.*$/gm, "")), `${f} reaches out to no other site`);
}

console.log(`Learn One Thing Tonight: all ${checks} checks passed.`);
