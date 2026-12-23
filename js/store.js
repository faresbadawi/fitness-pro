// Speicherung im Browser (localStorage). Alles bleibt auf dem Gerät.
import { EXERCISES } from "./data/exercises.js";
import { PLANS } from "./plans.js";

const KEY = "fitnesspro.v1";
export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
export const ALL_EQ = ["body", "db", "bb", "kb", "band", "vest", "bar", "bench", "cable", "mach", "rope", "mb", "ball"];
export const PRESETS = { none: ["body"], home: ["body", "db", "band", "bar", "kb", "rope"], gym: ALL_EQ.slice() };

const fresh = () => ({
  v: 1,
  profile: { name: "", bw: 75, height: 175, goal: "muscle", lvl: "int", eq: PRESETS.home.slice(), preset: "home", onboarded: false },
  settings: { lang: guessLang(), theme: "dark", accent: "red", sound: true, sfx: "sport", voices: true, vib: true, wake: true },
  programs: [],
  history: [],
  bwLog: [],
  maxes: {},
  runDays: {},   // geplante Läufe: Wochentag (0 = Montag) → Ziel in Metern, 0 = frei
  duels: [],     // Herausforderungen mit Freunden (siehe duel.js)
  // runPlan: laufender Laufplan (siehe run.js). Fehlt absichtlich, damit ein neues Gerät beim Abgleich keinen Plan löscht
});

function guessLang() {
  const l = (navigator.language || "de").slice(0, 2);
  return ["de", "en", "ar", "tr"].includes(l) ? l : "de";
}

export const D = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(merge(fresh(), JSON.parse(raw)));
  } catch (e) { /* leer oder gesperrt: frisch starten */ }
  return fresh();
}
function merge(base, data) {
  return { ...base, ...data, profile: { ...base.profile, ...data.profile }, settings: { ...base.settings, ...data.settings }, maxes: { ...(data.maxes || {}) } };
}
// Ältere Programme (Version vom 30.11.) bekommen einen festen Namen
const OLD_NAMES = { full_body: "Ganzkörper ohne Geräte", full_db: "Ganzkörper mit Kurzhanteln", upper_gym: "Oberkörper Fitnessstudio",
  legs: "Beine & Po", core: "Bauch & Rumpf", warm5: "5-Minuten-Aufwärmen", stretch: "Dehnen nach dem Training", kb: "Kettlebell-Zirkel", band: "Training mit Bändern" };
function migrate(d) {
  for (const p of d.programs) if (p.tpl && !p.plan) { p.name = p.renamed ? p.name : (OLD_NAMES[p.tpl] || p.name); p.renamed = true; delete p.tpl; }
  delete d.settings.voice;
  return d;
}
let afterSave = () => {};
export function onSave(fn) { afterSave = fn; }
// quiet: nur speichern, ohne Abgleich anzustoßen (z. B. nach dem Zusammenführen)
export function save(quiet) {
  D.mod = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* Speicher voll oder gesperrt */ }
  if (!quiet) afterSave();
}
// Gelöschte Programme/Trainings merken, damit der Abgleich sie nicht zurückholt
export function forget(id) { (D.gone ||= []).push(id); }
export function fillFrom(data) { fill(migrate(merge(fresh(), data))); save(true); }
// D wird nie neu zugewiesen, sondern nur befüllt: alle Module behalten so denselben Stand
function fill(next) { for (const k of Object.keys(D)) delete D[k]; Object.assign(D, next); }
export function replaceAll(data) {
  if (!data || data.v !== 1 || !Array.isArray(data.programs) || !Array.isArray(data.history)) throw new Error("invalid");
  fill(migrate(merge(fresh(), data))); save();
}
export function resetAll() { const lang = D.settings.lang; fill(fresh()); D.settings.lang = lang; save(); }

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ===== Übungen ===== */
export const canDo = (e, eq = D.profile.eq) => e.eq.every(x => eq.includes(x));
export function itemFromEx(id, b = "main") {
  const d = EX[id].def;
  return { ex: id, b, mode: d.mode, w: d.w, sets: d.sets, reps: d.reps, t: d.t, kg: d.kg, rest: d.rest };
}

/* ===== Pläne ===== */
export const planByKey = k => PLANS.find(p => p.key === k);
export function planEquipment(plan) {
  const s = new Set();
  for (const w of plan.workouts) for (const id of [...w.warm, ...w.main.map(m => m.id), ...w.cool]) EX[id].eq.forEach(q => s.add(q));
  return [...s];
}
export const planFits = (plan, eq = D.profile.eq) => planEquipment(plan).every(q => eq.includes(q));
export function itemFromPlan(m, b) {
  const it = itemFromEx(m.id, b);
  if (typeof m.reps === "string") { it.mode = "time"; it.t = parseInt(m.reps, 10); }
  else { it.mode = "reps"; it.reps = m.reps; }
  it.sets = m.sets;
  if (m.rest != null) it.rest = m.rest;
  if (m.kg != null) { it.kg = m.kg; it.w = true; }
  if (m.pct != null) { it.pct = m.pct; it.w = true; }
  return it;
}
// Legt für jeden Trainingstag eines Plans ein Programm an (mit Wochentagen)
export function addPlan(plan) {
  const inst = uid();
  const created = plan.workouts.map(w => ({
    id: uid() + w.key, plan: inst, planKey: plan.key, wkey: w.key, days: w.days.slice(),
    items: [...w.warm.map(id => itemFromEx(id, "warm")), ...w.main.map(m => itemFromPlan(m, "main")), ...w.cool.map(id => itemFromEx(id, "cool"))]
  }));
  D.programs.push(...created);
  return created;
}

/* ===== Maximum (1RM) ===== */
export const epley = (kg, reps) => reps <= 1 ? kg : kg * (1 + reps / 30);
export const round25 = kg => Math.round(kg / 2.5) * 2.5;
export function estimatedMax(id) {
  let best = 0;
  for (const h of D.history) for (const s of h.sets) if (s.ex === id && s.w && s.mode === "reps" && s.reps > 0 && s.reps <= 12) best = Math.max(best, epley(s.kg, s.reps));
  return best ? round25(best) : 0;
}
export const maxFor = id => D.maxes[id] || estimatedMax(id) || 0;
// Trainingsgewicht eines Programmpunkts: aus % vom Maximum oder fest eingestellt
export function kgFor(item) {
  if (item.pct && maxFor(item.ex)) return round25(maxFor(item.ex) * item.pct / 100);
  return item.kg;
}
export const KEY_LIFTS = ["EIeI8Vf", "iYzB0Cz", "ila4NZS", "Kyd9Rz5", "eZyBC3j", "zG0zs85", "r0z6xzQ"];

/* ===== Auswertung ===== */
export const DAY = 864e5;
export function startOfWeek(ts) { const d = new Date(ts); const wd = (d.getDay() + 6) % 7; d.setHours(0, 0, 0, 0); return d.getTime() - wd * DAY; }

// Bestwert eines Satzes: Gewicht (mit Gewicht), sonst Wiederholungen oder Sekunden
export const setScore = s => s.w ? s.kg : (s.mode === "time" ? s.t : s.reps);
export function setVolume(s) {
  const reps = s.mode === "time" ? 0 : s.reps;
  if (s.w) return s.kg * reps;
  const e = EX[s.ex];
  return e && e.eq[0] === "body" && e.cat !== "warmup" && e.cat !== "stretch" ? Math.round(D.profile.bw * 0.65 * reps) : 0;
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
