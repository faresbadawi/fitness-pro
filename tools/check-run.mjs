// Prüft die Lauf-Messung mit simulierten Läufen: node tools/check-run.mjs
import { newTrack, feed, tick, pause, resume, pace, simplify, encode, decode, dist, running, stepsLeft, phaseLeft } from "../js/track.js";
let bad = 0, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
const ok = (name, cond, info) => { console.log((cond ? "ok    " : "FEHLER"), name, info ?? ""); if (!cond) bad++; };
const M = 1 / 111320, LA = 52.5145, LO = 13.35, K = Math.cos(LA * Math.PI / 180);
// GPS-Rauschen ist träge: benachbarte Fehler hängen zusammen
function noise(sd) { let x = 0, y = 0; return () => { x = x * .95 + gauss() * sd * .31; y = y * .95 + gauss() * sd * .31; return [x, y]; }; }
function run(s, { secs, v, sd = 3, t0 = 0, from = 0, nz = noise(sd), acc = 8 }) {
  const evs = []; let x = from;
  for (let i = 1; i <= secs; i++) { x += v; const [a, b] = nz(); evs.push(...feed(s, t0 + i * 1000, LA + b * M, LO + (x + a) * M / K, acc)); }
  return { x, evs, t: t0 + secs * 1000 };
}
let s = newTrack({ goal: 5000 }), r = run(s, { secs: 1800, v: 3 });
ok("5,4 km gerade, Abweichung unter 4 %", Math.abs(s.m - 5400) / 5400 < .04, Math.round(s.m) + " m");
ok("Zeit stimmt", Math.abs(s.ms - 1800e3) < 1500, s.ms);
ok("5 Kilometerzeiten um 5:33", s.splits.length === 5 && s.splits.every(x => Math.abs(x - 333e3) < 20e3), s.splits.map(x => Math.round(x / 1000)).join(" "));
ok("Ziel genau einmal", r.evs.filter(e => e === "goal").length === 1);
ok("Tempo", Math.abs(pace(s.m, s.ms) - 333) < 15, Math.round(pace(s.m, s.ms)) + " s/km");
// Ampel: stehen bleiben, Auto-Pause, weiter
s = newTrack(); const nz = noise(3); r = run(s, { secs: 300, v: 3, nz }); const m1 = s.m;
let q = run(s, { secs: 120, v: 0, t0: r.t, from: r.x, nz });
ok("Auto-Pause beim Stehen", q.evs.includes("idle"), "Strecke dabei +" + Math.round(s.m - m1) + " m, Zeit " + Math.round(s.ms / 1000) + " s");
ok("Stehen zählt kaum", s.ms < 350e3 && s.m - m1 < 40);
q = run(s, { secs: 300, v: 3, t0: q.t, from: q.x, nz });
ok("läuft wieder an", running(s) && Math.abs(s.m - 1800) < 90, Math.round(s.m) + " m");
// Pause von Hand: Weg in der Pause zählt nicht
s = newTrack({ auto: false }); r = run(s, { secs: 200, v: 3 }); pause(s, r.t); q = run(s, { secs: 100, v: 2, t0: r.t, from: r.x }); resume(s, q.t); run(s, { secs: 200, v: 3, t0: q.t, from: q.x });
ok("Pause von Hand", Math.abs(s.m - 1200) < 60 && Math.abs(s.ms - 400e3) < 2500 && s.seg.length === 2, Math.round(s.m) + " m, " + s.ms / 1000 + " s");
// Ausreißer und schlechtes Signal
s = newTrack(); for (let i = 1; i <= 100; i++) { const jump = i === 50 ? 400 : 0; feed(s, i * 1000, LA, LO + (i * 3 + jump) * M / K, i > 70 && i < 80 ? 90 : 6); }
ok("Sprung und schwaches Signal", Math.abs(s.m - 297) < 12, Math.round(s.m) + " m");
// Intervalle 4 min laufen / 1 min gehen
s = newTrack({ iv: { run: 240e3, rest: 60e3 } }); let ph = 0; for (let i = 1; i <= 900; i++) ph += feed(s, i * 1000, LA, LO + i * 2.5 * M / K, 6).filter(e => e === "phase").length;
ok("Intervalle", ph === 6 && s.round === 4 && s.phase === "run", ph + " Wechsel, Runde " + s.round);
s = newTrack({ iv: { run: 60e3, rest: 60e3 } }); for (let i = 1; i <= 110; i++) feed(s, i * 1000, LA, LO + Math.min(i, 60) * 3 * M / K, 5);
ok("In der Gehpause keine Auto-Pause", !s.idle && s.phase === "rest");
// Route speichern
const pts = Array.from({ length: 2000 }, (_, i) => [LA + Math.sin(i / 90) * .004, LO + i * 4e-5]), sm = simplify(pts), en = encode(sm), de = decode(en);
const len = a => a.slice(1).reduce((x, p, i) => x + dist(a[i], p), 0);
ok("Route klein und genau", Math.abs(len(de) - len(pts)) / len(pts) < .01 && en.length < 3000, `${pts.length} → ${sm.length} Punkte, ${en.length} Zeichen`);
ok("Süd-/Westhalbkugel", JSON.stringify(decode(encode([[-33.86, -151.2], [-33.85999, -151.19]]))) === JSON.stringify([[-33.86, -151.2], [-33.85999, -151.19]]));
// Laufpläne
const RP = await import("../js/runplan.js");
for (const p of RP.RUN_PLANS) {
  const all = RP.sessions(p.key), vol = s => s.m || 0, wk = p.weeks.map(w => w.reduce((a, s) => a + vol(s), 0));
  let top = wk[0], jump = 0; if (p.key !== "k5") for (const v of wk.slice(1)) { jump = Math.max(jump, v / top - 1); top = Math.max(top, v); }
  ok("Plan " + p.key, p.weeks.every(w => w.length === 3) && all.every((s, i) => s.i === i) && all.at(-1).goal && all.at(-1).m === p.km * 1000 && jump <= .2, `${all.length} Einheiten, größter Sprung ${Math.round(jump * 100)} %`);
}
s = newTrack({ steps: RP.stepsOf({ iv: [3, 1, 1] }) }); const log = [];
for (let i = 1; i <= 1000; i++) for (const e of feed(s, i * 1000, LA, LO + i * 2.5 * M / K, 6)) if (e !== "km") log.push(i + e + ":" + s.phase);
ok("Einheit mit Gehpausen", log.join(" ") === "300phase:run 360phase:rest 420phase:run 480phase:rest 540phase:run 600goal:cool 600phase:cool 900phase:" && s.round === 3 && s.hit, log.join(" "));
s = newTrack({ steps: RP.stepsOf({ min: 20 }) }); tick(s, 60e3); const sl = stepsLeft(s);
ok("Restzeit der Einheit", sl.all === 25 * 6e4 && sl.left === 24 * 6e4 && phaseLeft(s) === 4 * 6e4);
s = newTrack({ steps: RP.stepsOf({ min: 20 }) }); for (let i = 1; i <= 100; i++) feed(s, i * 1000, LA, LO, 5); ok("Beim Aufwärmen keine Auto-Pause", !s.idle);
const mk = (id, start, splits, m, dur) => ({ id, start, dur: dur || splits.reduce((a, b) => a + b, 0), run: { m: m || splits.length * 1000, splits } });
const r1 = mk("a", 1, [360e3, 350e3, 340e3, 350e3, 360e3]), r2 = mk("b", 2, [355e3, 340e3, 335e3, 345e3, 350e3, 340e3]), r3 = mk("c", 3, [60e3, 60e3]), rec = RP.records([r1, r2, r3]);
ok("Rekorde", rec.k1.v === 335e3 && rec.k5.v === 1710e3 && rec.far.v === 6000 && !rec.k10, JSON.stringify(rec));
ok("Gebrochene Rekorde", RP.brokenBy(r1, [r1, r2]).length === 0 && RP.brokenBy(r2, [r1, r2]).map(x => x.k).join() === "k1,k5,far" && RP.brokenBy(r3, [r1, r2, r3]).length === 0);
const hm = mk("h", 4, Array(21).fill(300e3), 21100, 6330e3); ok("Halbmarathon-Zeit", Math.abs(RP.records([hm]).k21.v - 6329250) < 20, RP.records([hm]).k21.v);
ok("Plantage", RP.daysUntil([1, 3, 6], 1, true) === 0 && RP.daysUntil([1, 3, 6], 1, false) === 2 && RP.daysUntil([2], 2, false) === 7 && RP.daysToEnd([1, 3, 6], 1, true, 24) === 54);
// Herausforderungen
const DU = await import("../js/duel.js"), C1 = { type: "c", id: "abc12345", k: "k5", v: 1638000, n: "Ömer علي 🏃" }, code = DU.encodeDuel(C1);
ok("Link hin und zurück", JSON.stringify(DU.decodeDuel(DU.codeIn("Text https://x.y/#duell/" + code + " ok"))) === JSON.stringify(C1) && code.length < 120, code.length + " Zeichen");
const enc = a => Buffer.from(JSON.stringify(a)).toString("base64url") + "x";
ok("Kaputte und böse Links", [code.slice(0, -4), "x", "", "zzzx", enc([1, "c", "abc12345", "k5", 1000, "A"]), enc([1, "c", "abc12345", "__proto__", 1e6, "A"]), enc([1, "c", "a\"onx", "k5", 1638000, "A"]), enc([1, "c", "abc12345", "k5", "1638000", "A"]), enc([2, "c", "abc12345", "k5", 1638000, "A"]), enc([1, "a", "abc12345", "k5", 1638000, "A"]), enc({})].every(x => DU.decodeDuel(x) === null) && DU.decodeDuel(enc([1, "c", "abc12345", "k5", 1638000, "<img src=x onerror=1>\u202e\n" + "y".repeat(99)])).n === "img src=x onerror=1y");
const la = [], lb = [{ id: "abc12345", k: "k5", v: 1638000, n: "", at: 1, dir: "out", res: [] }];
const st = [DU.takeDuel(la, C1, 100).state, DU.takeDuel(la, C1, 200).state, DU.takeDuel(lb, C1, 5).state], A1 = { type: "a", id: "abc12345", k: "k5", v: 1600000, n: "Ali", o: 1638000 };
DU.takeDuel(lb, A1, 6); DU.takeDuel(lb, A1, 7); const lc = []; DU.takeDuel(lc, A1, 8);
ok("Annehmen und Antwort", st.join() === "new,known,own" && la.length === 1 && la[0].at === 100 && lb[0].res.length === 1 && lc[0].v === 1638000 && lc[0].dir === "out");
const before = mk("p", 50, Array(5).fill(300e3)), after = mk("q", 150, Array(5).fill(320e3)), kurz = mk("s", 160, Array(4).fill(290e3));
ok("Nur Läufe nach dem Empfang", !DU.myBest(la[0], [before, kurz]) && DU.myBest(la[0], [before, after, kurz]).v === 1600e3 && DU.beats("k5", 1600e3, 1638e3) && !DU.beats("far", 5000, 5100));
ok("Vorsprung unterwegs", Math.round(DU.lead(la[0], 2500, 800e3)) === 19000 && DU.lead(la[0], 50, 1e4) === null && DU.goalFor({ k: "far", v: 6600 }) === 6610 && DU.bestKind(kurz).k === "k1");
const mg = DU.mergeDuels([{ id: "a", at: 5, res: [{ n: "A", v: 1 }] }], [{ id: "a", at: 3, res: [{ n: "B", v: 2 }] }, { id: "b", at: 1, res: [] }, { id: "c", at: 2, res: [] }], new Set(["c"]));
ok("Abgleich verliert nichts", mg.map(d => d.id).join() === "b,a" && mg[1].res.length === 2 && mg[1].at === 3);
console.log(bad ? bad + " Fehler" : "Lauf-Messung in Ordnung"); process.exit(bad ? 1 : 0);
