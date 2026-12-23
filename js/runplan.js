// Laufpläne und Lauf-Rekorde. Reine Rechnung ohne Bildschirm und ohne Speicher (prüfbar mit node tools/check-run.mjs).
// Einheit: { iv: [Anzahl, Minuten laufen, Minuten gehen] } oder { min: Minuten am Stück } oder { m: Meter, long, goal }
const iv = (k, run, walk) => ({ iv: [k, run, walk] }), min = x => ({ min: x }), km = (x, f) => ({ m: Math.round(x * 1000), ...(f ? { [f]: true } : {}) });
const dist = weeks => weeks.map(([a, b, c], i) => [km(a), km(b), km(c, i === weeks.length - 1 ? "goal" : "long")]);
export const RUN_PLANS = [
  { key: "k5", km: 5, lvl: "beg", weeks: [
    [iv(6, 1, 1.5), iv(7, 1, 1.5), iv(8, 1, 1.5)],
    [iv(5, 2, 2), iv(6, 2, 2), iv(6, 2, 1.5)],
    [iv(5, 3, 2), iv(5, 3, 2), iv(6, 3, 2)],
    [iv(4, 5, 2.5), iv(4, 5, 2), iv(5, 5, 2)],
    [iv(3, 8, 3), iv(3, 8, 2), iv(3, 9, 2)],
    [iv(2, 12, 3), iv(2, 14, 2), min(20)],
    [min(22), min(25), min(28)],
    [min(30), min(20), km(5, "goal")]] },
  { key: "k10", km: 10, lvl: "int", weeks: dist([[4, 4, 5.5], [4, 5, 6], [5, 5, 7], [4, 4, 6], [5, 6, 8], [5, 6, 8.5], [6, 6, 9], [4, 3, 10]]) },
  { key: "k21", km: 21.1, lvl: "adv", weeks: dist([[5, 6, 10], [5, 7, 11], [6, 7, 12], [5, 6, 10], [6, 8, 13], [6, 8, 14], [7, 8, 15], [6, 6, 12], [7, 8, 16], [7, 8, 18], [6, 7, 13], [5, 3, 21.1]]) }
];
export const WARM = 5, COOL = 5;   // Minuten Gehen vorher und nachher
export const runPlan = key => RUN_PLANS.find(p => p.key === key);
export const sessions = key => runPlan(key).weeks.flatMap((w, i) => w.map((s, j) => ({ ...s, w: i, j, i: i * 3 + j })));
// Schritte für die Uhr: [Art, Millisekunden]. Nach dem letzten Laufstück folgt gleich das Ausgehen.
export function stepsOf(s) {
  if (s.m) return null;
  const out = [["warm", WARM * 6e4]], [k, run, walk] = s.iv || [1, s.min, 0];
  for (let i = 0; i < k; i++) { out.push(["run", run * 6e4]); if (i < k - 1) out.push(["rest", walk * 6e4]); }
  return [...out, ["cool", COOL * 6e4]];
}
// Nächster Lauftag ab jetzt (0 = heute). free: heute noch nicht gelaufen
export function daysUntil(days, today, free) {
  for (let k = free ? 0 : 1; k <= 7; k++) if (days.includes((today + k) % 7)) return k;
  return 0;
}
// Tage bis zur letzten Einheit
export function daysToEnd(days, today, free, left) {
  let d = daysUntil(days, today, free);
  for (let i = 1; i < left; i++) d += daysUntil(days, (today + d) % 7, false);
  return d;
}

/* ===== Rekorde ===== */
const MIN_KM = 130e3, HALF = 21097.5;   // schneller als 2:10 pro km ist ein Messfehler oder ein Fahrrad
// Beste Zeit über k volle Kilometer am Stück
function bestOf(sp, k) {
  let best = 0;
  for (let i = 0; i + k <= sp.length; i++) { const x = sp.slice(i, i + k); if (x.some(v => v < MIN_KM)) continue; const s = x.reduce((a, b) => a + b, 0); if (!best || s < best) best = s; }
  return best;
}
function half(h) {
  const { m, splits } = h.run; if (m < HALF || splits.length < 21 || splits.some(v => v < MIN_KM)) return 0;
  const t21 = splits.slice(0, 21).reduce((a, b) => a + b, 0);
  return Math.round(t21 + (splits[21] ? splits[21] / 1000 : (h.dur - t21) / (m - 21000)) * 97.5);
}
export const RECORDS = [["k1", h => bestOf(h.run.splits, 1)], ["k5", h => bestOf(h.run.splits, 5)], ["k10", h => bestOf(h.run.splits, 10)], ["k21", half], ["far", h => h.run.m]];
const better = (k, a, b) => k === "far" ? a > b : a < b;
export function records(runs) {
  const out = {};
  for (const h of runs) for (const [k, f] of RECORDS) { const v = f(h); if (v && (!out[k] || better(k, v, out[k].v))) out[k] = { v, id: h.id, date: h.start }; }
  return out;
}
// Welche Rekorde hat dieser Lauf gebrochen? Beim allerersten Wert gibt es noch keinen Rekord zu brechen.
export function brokenBy(h, runs) {
  const old = records(runs.filter(x => x.id !== h.id && x.start < h.start)), out = [];
  for (const [k, f] of RECORDS) { const v = f(h); if (v && old[k] && better(k, v, old[k].v)) out.push({ k, v, diff: Math.abs(v - old[k].v) }); }
  return out;
}
