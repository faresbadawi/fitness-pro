// Prüft die Lauf-Messung mit simulierten Läufen: node tools/check-run.mjs
import { newTrack, feed, tick, pause, resume, pace, simplify, encode, decode, dist, running } from "../js/track.js";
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
console.log(bad ? bad + " Fehler" : "Lauf-Messung in Ordnung"); process.exit(bad ? 1 : 0);
