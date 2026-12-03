// Ablauf eines Trainings: Sätze, Pausen-Uhr, Zeit-Übungen, Vorschläge, Bestwerte
import { D, EX, save, uid, setScore, setVolume, personalBest, kgFor, maxFor } from "./store.js";
import { snd, buzz } from "./sound.js";

const LIVE = "fitnesspro.live";
export const W = { active: false };
let onChange = () => {};
export function onWorkoutChange(fn) { onChange = fn; }

export const cur = () => W.items[W.i];

/* ===== Supersätze =====
   Übungen mit derselben ss-Kennung direkt hintereinander bilden einen Supersatz:
   A1 → B1 → Pause → A2 → B2 → Pause … */
export function groupOf(i, items = W.items) {
  const ss = items[i]?.ss;
  if (!ss) return [i];
  let a = i, b = i;
  while (a > 0 && items[a - 1].ss === ss) a--;
  while (b < items.length - 1 && items[b + 1].ss === ss) b++;
  return Array.from({ length: b - a + 1 }, (_, k) => a + k);
}
// Nächster Schritt nach dem aktuellen Satz: {i, set, rest}; i >= Länge heißt: fertig
export function nextPos(i = W.i, set = W.set) {
  const g = groupOf(i), items = W.items;
  if (g.length > 1) {
    for (const k of g.slice(g.indexOf(i) + 1)) if (items[k].sets >= set) return { i: k, set, rest: false };
    const nxt = g.find(k => items[k].sets >= set + 1);
    if (nxt !== undefined) return { i: nxt, set: set + 1, rest: true };
    return { i: g[g.length - 1] + 1, set: 1, rest: true };
  }
  return set < items[i].sets ? { i, set: set + 1, rest: true } : { i: i + 1, set: 1, rest: true };
}

/* ===== Start und Satzwechsel ===== */
export function startWorkout(prog) {
  if (!prog.items.length) return false;
  Object.assign(W, {
    active: true, progId: prog.id, name: prog.name, items: JSON.parse(JSON.stringify(prog.items)),
    i: 0, set: 1, phase: "work", running: false, left: 0, total: 0, endAt: 0, logs: [], start: Date.now(), vals: {}, result: null
  });
  loadSet(0, 1);
  requestWake();
  persist();
  return true;
}

function loadSet(i, set) {
  W.i = i; W.set = set; W.phase = "work"; W.running = false;
  const x = W.items[i];
  W.total = x.mode === "time" ? x.t : 0; W.left = W.total;
  if (!W.vals[i]) {
    const last = lastSession(x.ex);
    // Gewicht: aus % vom Maximum, sonst wie beim letzten Mal, sonst wie im Programm
    const usePct = x.pct && maxFor(x.ex);
    W.vals[i] = { kg: usePct ? kgFor(x) : (last?.kg || x.kg), reps: x.reps };
    W.sugg = usePct ? null : suggestion(x, last);
  } else W.sugg = null;
  W.kg = W.vals[i].kg; W.reps = W.vals[i].reps;
}

// Letztes Training mit dieser Übung: schwerstes Gewicht, ob alle Ziele erreicht wurden, Gefühl
function lastSession(ex) {
  for (let k = D.history.length - 1; k >= 0; k--) {
    const h = D.history[k], sets = h.sets.filter(s => s.ex === ex);
    if (sets.length) {
      return {
        kg: Math.max(...sets.map(s => s.kg || 0)),
        reps: Math.max(...sets.map(s => s.reps || 0)),
        t: Math.max(...sets.map(s => s.t || 0)),
        allHit: sets.every(s => s.mode === "time" ? s.t >= (s.target || 0) : s.reps >= (s.target || 0)),
        feel: h.feel
      };
    }
  }
  return null;
}
// Steigerung vorschlagen, wenn beim letzten Mal alles geschafft wurde und es nicht zu schwer war
function suggestion(x, last) {
  if (!last || !last.allHit || last.feel === "hard") return null;
  const eq = EX[x.ex].eq[0];
  if (x.w && last.kg > 0) return { kind: "kg", val: +(last.kg + (eq === "db" || eq === "kb" ? 2 : 2.5)).toFixed(1) };
  if (x.mode === "reps") return { kind: "reps", val: Math.max(x.reps, last.reps) + 1 };
  if (x.mode === "time") return { kind: "t", val: Math.max(x.t, last.t) + 5 };
  return null;
}
export function applySuggestion() {
  const s = W.sugg; if (!s) return;
  const x = cur();
  if (s.kind === "kg") W.kg = s.val;
  if (s.kind === "reps") W.reps = s.val;
  if (s.kind === "t") { W.total = W.left = s.val; x.t = s.val; }
  W.vals[W.i] = { kg: W.kg, reps: W.reps };
  W.sugg = null; persist();
}
export function adjust(k, step) {
  W[k] = Math.max(0, +(W[k] + step).toFixed(1));
  W.vals[W.i] = { kg: W.kg, reps: W.reps }; persist();
}

/* ===== Satz erledigt → Pause → nächster Satz ===== */
export function setDone() {
  const x = cur();
  const held = x.mode === "time" ? Math.round(W.total - (W.running ? Math.max(0, (W.endAt - performance.now()) / 1000) : W.left)) : 0;
  W.logs.push({
    ex: x.ex, i: W.i, set: W.set, mode: x.mode, w: x.w,
    reps: x.mode === "reps" ? W.reps : 0, t: x.mode === "time" ? Math.max(0, held) : 0,
    kg: x.w ? W.kg : 0, target: x.mode === "time" ? x.t : x.reps
  });
  W.running = false; W.flash = Date.now();
  const np = nextPos();
  if (np.i >= W.items.length) { finish(); return; }
  W.next = np;
  buzz(60);
  if (np.rest && x.rest > 0) {
    W.phase = "rest"; W.total = x.rest; startClock(x.rest); W.saidReady = false;
    snd.restStart();
  } else nextSet();
  persist();
}
export function nextSet() {
  const np = W.next || nextPos();
  W.next = null;
  if (np.i >= W.items.length) { finish(); return; }
  loadSet(np.i, np.set);
  snd.go(); buzz(200);
  persist();
}
export function skipExercise() {
  W.running = false; W.next = null;
  if (W.i >= W.items.length - 1) { finish(); return; }
  loadSet(W.i + 1, 1); persist();
}
// Zu einer bestimmten Übung springen (aus der Ablauf-Liste)
export function jumpTo(i) {
  if (i < 0 || i >= W.items.length) return;
  W.running = false; W.next = null; loadSet(i, 1); persist();
}
// Sätze einer Übung, die in diesem Training schon erledigt sind
export const doneSets = i => W.logs.filter(l => l.i === i).length;

/* ===== Uhr ===== */
function startClock(sec) { W.left = sec; W.endAt = performance.now() + sec * 1000; W.running = true; W.lastBeep = Math.ceil(sec); }
export function toggleClock() {
  if (W.running) { W.left = Math.max(0, (W.endAt - performance.now()) / 1000); W.running = false; }
  else {
    if (W.phase === "work" && W.left <= 0) W.left = W.total;
    startClock(W.left);
    if (W.phase === "work") { snd.go(); }
  }
  persist();
}
export function adjustRest(sec) {
  W.total = Math.max(5, W.total + sec);
  if (W.running) W.endAt += sec * 1000;
  W.left = Math.max(1, W.running ? (W.endAt - performance.now()) / 1000 : W.left + sec);
  persist();
}
// Wird 10× pro Sekunde aufgerufen. Gibt true zurück, wenn neu gezeichnet werden muss.
export function tick() {
  if (!W.active || !W.running) return false;
  W.left = Math.max(0, (W.endAt - performance.now()) / 1000);
  const c = Math.ceil(W.left);
  if (c < W.lastBeep) {
    W.lastBeep = c;
    if (c > 0 && c <= 3) { snd.tick(); buzz(30); }
  }
  // „Bereit machen“ etwa 6 s vor Ende der Pause (nur bei Pausen ab 12 s, damit es nicht hetzt)
  if (W.phase === "rest" && !W.saidReady && W.total >= 12 && W.left <= 6.2) { W.saidReady = true; snd.getReady(); }
  if (W.left <= 0) {
    W.running = false;
    if (W.phase === "rest") nextSet(); else setDone();
    return true;
  }
  return false;
}

/* ===== Ende ===== */
export function finish() {
  W.running = false;
  if (!W.logs.length) { discard(); return; }
  const end = Date.now();
  const prs = [];
  const seen = new Set();
  for (const s of W.logs) {
    if (seen.has(s.ex)) continue;
    const mine = W.logs.filter(l => l.ex === s.ex);
    const best = mine.reduce((a, b) => (setScore(b) > setScore(a) ? b : a));
    const before = personalBest(s.ex);
    // Ein Bestwert zählt erst, wenn es schon einen früheren Wert gab
    if (before && setScore(best) > before.score) prs.push({ ex: s.ex, set: best });
    seen.add(s.ex);
  }
  const rec = {
    id: uid(), prog: W.progId, name: W.name, start: W.start, end, dur: end - W.start,
    sets: W.logs, vol: W.logs.reduce((a, s) => a + setVolume(s), 0), feel: "ok"
  };
  D.history.push(rec); save();
  W.result = { ...rec, prs: prs.slice(0, 4) };
  W.active = false;
  releaseWake(); if (rec.sets) { snd.finish(); buzz([60, 40, 60]); }
  try { localStorage.removeItem(LIVE); } catch (e) { /* egal */ }
  onChange("finish");
}
export function setFeel(f) {
  const h = D.history.find(x => x.id === W.result?.id);
  if (h) { h.feel = f; W.result.feel = f; save(); }
}
export function discard() {
  W.active = false; W.running = false; releaseWake();
  try { localStorage.removeItem(LIVE); } catch (e) { /* egal */ }
  onChange("discard");
}

/* ===== Laufendes Training sichern (Neuladen der Seite) ===== */
function persist() {
  if (!W.active) return;
  try {
    const left = W.running ? Math.max(0, (W.endAt - performance.now()) / 1000) : W.left;
    localStorage.setItem(LIVE, JSON.stringify({ ...W, running: false, left, saved: Date.now() }));
  } catch (e) { /* egal */ }
}
export function restoreLive() {
  try {
    const s = JSON.parse(localStorage.getItem(LIVE) || "null");
    if (s && s.active && Date.now() - s.saved < 6 * 3600e3 && s.items?.length) { Object.assign(W, s, { running: false }); return true; }
  } catch (e) { /* egal */ }
  return false;
}

/* ===== Bildschirm anlassen ===== */
let lock = null;
async function requestWake() {
  if (!D.settings.wake || !("wakeLock" in navigator)) return;
  try { lock = await navigator.wakeLock.request("screen"); } catch (e) { lock = null; }
}
function releaseWake() { try { lock?.release(); } catch (e) { /* egal */ } lock = null; }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && W.active) requestWake(); });
