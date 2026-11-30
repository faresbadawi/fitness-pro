// Speicherung im Browser (localStorage). Alles bleibt auf dem Gerät.
import { EXERCISES } from "./data/exercises.js";

const KEY = "fitnesspro.v1";
export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
export const ALL_EQ = ["body", "db", "bb", "kb", "band", "bar", "bench", "cable", "mach"];
export const PRESETS = { none: ["body"], home: ["body", "db", "band", "bar", "kb"], gym: ALL_EQ.slice() };

const fresh = () => ({
  v: 1,
  profile: { name: "", bw: 75, height: 175, goal: "muscle", lvl: "int", eq: PRESETS.home.slice(), preset: "home", onboarded: false },
  settings: { lang: guessLang(), theme: "dark", accent: "red", sound: true, vib: true, voice: true, wake: true },
  programs: [],
  history: [],
  bwLog: []
});

function guessLang() {
  const l = (navigator.language || "de").slice(0, 2);
  return ["de", "en", "ar"].includes(l) ? l : "de";
}

export const D = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(fresh(), JSON.parse(raw));
  } catch (e) { /* leer oder gesperrt: frisch starten */ }
  return fresh();
}
function merge(base, data) {
  return { ...base, ...data, profile: { ...base.profile, ...data.profile }, settings: { ...base.settings, ...data.settings } };
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* Speicher voll oder gesperrt */ }
}
// D wird nie neu zugewiesen, sondern nur befüllt: alle Module behalten so denselben Stand
function fill(next) { for (const k of Object.keys(D)) delete D[k]; Object.assign(D, next); }
export function replaceAll(data) {
  if (!data || data.v !== 1 || !Array.isArray(data.programs) || !Array.isArray(data.history)) throw new Error("invalid");
  fill(merge(fresh(), data)); save();
}
export function resetAll() { const lang = D.settings.lang; fill(fresh()); D.settings.lang = lang; save(); }

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ===== Übungen ===== */
export const canDo = (e, eq = D.profile.eq) => e.eq.every(x => eq.includes(x));
export function itemFromEx(id, b = "main") {
  const d = EX[id].def;
  return { ex: id, b, mode: d.mode, w: d.w, sets: d.sets, reps: d.reps, t: d.t, kg: d.kg, rest: d.rest };
}

/* ===== Vorlagen ===== */
// Jede Vorlage: Name-Schlüssel, nötige Geräte, Übungen je Block
const T = (key, eq, warm, main, cool) => ({ key, eq, warm, main, cool });
export const TEMPLATES = [
  T("warm5", ["body"], ["1g5bPpA", "RJgzwny", "TV87DNB", "QChZi3x", "DFGXwZr"], [], []),
  T("full_body", ["body"], ["1g5bPpA", "QChZi3x"], ["6YUfHPL", "I4hDWkc", "iqH55N8", "X6C6i5Y", "u0cNiij", "iny3m5y", "RKjH6Lt"], ["99rWm7w", "xifhB5W"]),
  T("full_db", ["body", "db"], ["1g5bPpA", "DFGXwZr"], ["yn8yg1r", "SpYC0Kp", "BJ0Hz5L", "eOrFCnx", "RRWFUcw", "NbVPDMW", "W6PxUkg"], ["0mB6wHO", "GSDioYu"]),
  T("upper_gym", ["body", "cable", "mach", "db"], ["3uj0Ozg", "2zNKRUB"], ["DOoWcnA", "7F1DVzn", "7I6LNUG", "67n3r98", "DsgkuIt", "G08RZcQ", "3ZflifB"], ["xifhB5W", "uOV3Itw"]),
  T("legs", ["body"], ["ealLwvX", "QChZi3x"], ["6YUfHPL", "IZVHb27", "LIlE5Tn", "u0cNiij", "bJYHBIN"], ["99rWm7w", "DeDThfG", "m0tCHqc"]),
  T("core", ["body"], ["RJgzwny"], ["Bn6TXyO", "1ZFqTDN", "nCU1Ekp", "XVDdcoj", "iny3m5y", "RKjH6Lt"], ["1jXLYEw"]),
  T("kb", ["body", "kb"], ["1g5bPpA", "DFGXwZr"], ["UHJlbu3", "ZA8b5hc", "g9AsZ8P", "blBXysN", "9Tkqa9O", "WKMQzCD"], ["0mB6wHO"]),
  T("band", ["body", "band"], ["1g5bPpA", "3uj0Ozg"], ["TUZLh71", "khlHMqs", "Nu7jqFE", "peAeMR3", "3omWx6P", "9pa4H5m"], ["GSDioYu"]),
  T("stretch", ["body"], [], [], ["99rWm7w", "0mB6wHO", "DeDThfG", "xifhB5W", "uOV3Itw", "GSDioYu", "1jXLYEw", "m0tCHqc"])
];
export function programFromTemplate(tpl, name) {
  const items = [];
  for (const b of ["warm", "main", "cool"]) for (const id of tpl[b]) items.push(itemFromEx(id, b));
  return { id: uid(), name, tpl: tpl.key, days: [], items };
}
export const tplFits = (tpl, eq = D.profile.eq) => tpl.eq.every(x => eq.includes(x));

/* ===== Auswertung ===== */
export const DAY = 864e5;
export function startOfWeek(ts) { const d = new Date(ts); const wd = (d.getDay() + 6) % 7; d.setHours(0, 0, 0, 0); return d.getTime() - wd * DAY; }

// Bestwert eines Satzes: Gewicht (mit Gewicht), sonst Wiederholungen oder Sekunden
export const setScore = s => s.w ? s.kg : (s.mode === "time" ? s.t : s.reps);
export function setVolume(s) {
  const reps = s.mode === "time" ? 0 : s.reps;
  if (s.w) return s.kg * reps;
  return EX[s.ex]?.eq[0] === "body" && EX[s.ex]?.cat !== "warmup" && EX[s.ex]?.cat !== "stretch" ? Math.round(D.profile.bw * 0.65 * reps) : 0;
}
export function exerciseSessions(id) {
  const out = [];
  for (const h of D.history) {
    const sets = h.sets.filter(s => s.ex === id);
    if (sets.length) out.push({ date: h.end, sets, best: Math.max(...sets.map(setScore)) });
  }
  return out.sort((a, b) => a.date - b.date);
}
export function personalBest(id, before = Infinity) {
  let best = null;
  for (const h of D.history) if (h.end < before) for (const s of h.sets) if (s.ex === id) {
    const sc = setScore(s);
    if (!best || sc > best.score || (sc === best.score && s.reps > best.set.reps)) best = { score: sc, set: s };
  }
  return best;
}
