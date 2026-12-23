// Lauf-Steuerung: GPS, Bildschirm wach halten, Ansagen, Sicherung bei Absturz, Speichern im Verlauf.
// Die Rechnung selbst (Strecke, Zeiten, Pausen) steht in track.js.
import { D, save, uid } from "./store.js";
import { lang, t } from "./i18n.js";
import { snd, buzz } from "./sound.js";
import { stepsOf, runPlan, sessions } from "./runplan.js";
import { newTrack, phaseLeft, tick, feed, pause, resume, running, simplify, encode, decode } from "./track.js";

export const GOALS = [0, 2500, 5000, 7500, 10000, 15000, 20000];
export const IVS = [[1, 1], [2, 1], [4, 1], [8, 2]];
const LIVE = "fitnesspro.lauf";
const DEF = { goal: 5000, custom: false, km: 12, iv: false, ivr: 4, ivw: 1, auto: true, voice: true, map: true };
export const cfg = () => (D.settings.run = { ...DEF, ...D.settings.run });
export const goalOf = c => c.custom ? Math.round(c.km * 1000) : c.goal;

// phase: ready (GPS suchen) → live
export const R = { active: false, phase: "", s: null, pos: null, err: "", dark: false, head: 0, sess: null };
let cb = () => {}, watch = null, lock = null, saved = 0, ticked = 0;
export const onRun = f => { cb = f; };

/* ===== GPS ===== */
function startWatch() {
  if (watch !== null) return;
  if (!navigator.geolocation) { R.err = "none"; return; }
  R.err = "";
  watch = navigator.geolocation.watchPosition(p => {
    const c = p.coords, had = !!R.pos; R.err = "";
    R.pos = { la: c.latitude, lo: c.longitude, acc: c.accuracy || 99, t: Date.now() };
    if (R.phase === "live") {
      events(feed(R.s, Date.now(), c.latitude, c.longitude, R.pos.acc));
      R.head = heading();
      backup();
    }
    cb(had ? "pos" : "ui");
  }, e => {
    // 1 = nicht erlaubt; 2/3 = gerade kein Signal, weiter versuchen
    if (e.code === 1) { R.err = "denied"; stopWatch(); cb("ui"); }
    else if (!R.pos) { R.err = "signal"; cb("ui"); }
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
function stopWatch() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; }
export function retryGps() { stopWatch(); startWatch(); }
// Laufrichtung aus den letzten rund 30 Metern, damit die Karte nicht zittert
function heading() {
  const g = R.s.seg.at(-1); if (!g || g.length < 3) return R.head;
  const b = g.at(-1), k = Math.cos(b[0] * Math.PI / 180);
  for (let i = g.length - 2; i >= 0; i--) {
    const dy = (b[0] - g[i][0]) * 111320, dx = (b[1] - g[i][1]) * 111320 * k;
    if (Math.hypot(dx, dy) > 30) return (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
  }
  return R.head;
}

/* ===== Bildschirm wach halten (GPS läuft in einer Web-App nur mit eingeschaltetem Bildschirm) ===== */
async function wake() { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch (e) { lock = null; } }
function unwake() { try { lock?.release(); } catch (e) { /* egal */ } lock = null; }
document.addEventListener("visibilitychange", () => {
  if (!R.active) return;
  if (document.visibilityState === "visible") { wake(); if (R.phase === "live" && !R.s.paused || R.phase === "ready") retryGps(); } else backup(true);
});
window.addEventListener("pagehide", () => backup(true));

/* ===== Ansagen mit der Stimme des Handys ===== */
const VL = { de: "de-DE", en: "en-GB", ar: "ar-SA", tr: "tr-TR" };
function speak(text) {
  if (!cfg().voice || D.settings.voices === false || !("speechSynthesis" in window)) return;
  try {
    const l = lang(), vs = speechSynthesis.getVoices();
    if (vs.length && !vs.some(v => v.lang.toLowerCase().startsWith(l))) return;   // lieber still als mit falscher Sprache
    const u = new SpeechSynthesisUtterance(text); u.lang = VL[l] || l; u.rate = 1; speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* nicht unterstützt */ }
}
function events(list) {
  const s = R.s; let ui = false;
  for (const e of list) {
    if (e === "km") { snd.set(); buzz([80, 60, 80]); const x = Math.round(s.splits.at(-1) / 1000); speak(t("run_say_km", { k: s.splits.length, a: Math.floor(x / 60), b: x % 60 })); }
    if (e === "goal") { snd.done(); buzz([120, 80, 120, 80, 240]); setTimeout(() => speak(t(s.steps ? "rp_say_done" : "run_say_goal")), 1400); ui = true; }
    if (e === "phase") { ui = true; if (list.includes("goal") || !s.phase) continue; if (s.phase === "run") { snd.go(); buzz(300); } else { snd.rest(); buzz([80, 80, 80]); } setTimeout(() => speak(t(s.phase === "run" ? "run_say_run" : "run_say_walk")), 700); }
    if (e === "idle" || e === "move") { snd.toggle(); buzz(60); speak(t(e === "idle" ? "run_say_pause" : "run_say_on")); ui = true; }
  }
  if (ui) { backup(true); cb("ui"); }
}
setInterval(() => {
  if (R.phase !== "live") return;
  const s = R.s; events(tick(s, Date.now()));
  if (s.phase && running(s)) {
    const left = Math.ceil(phaseLeft(s) / 1000);
    if (left <= 3 && left > 0 && left !== ticked) snd.tick();
    ticked = left;
  }
  cb("tick");
}, 250);

/* ===== Ablauf ===== */
// sess: Einheit aus dem Laufplan { id, key, i, m | iv | min }, Duell { m, duel } oder nichts für die eigene Auswahl
export function openRun(sess = null) {
  if (R.active) return;
  Object.assign(R, { active: true, phase: "ready", s: null, pos: null, err: "", dark: false, head: 0, sess });
  // iPhone: Sprachausgabe muss einmal beim Tippen geweckt werden
  try { if (cfg().voice) speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) { /* egal */ }
  startWatch(); wake();
}
export function goRun() {
  const c = cfg(), now = Date.now(), p = R.sess;
  R.s = p ? newTrack({ goal: p.m || 0, steps: stepsOf(p), auto: c.auto, now }) : newTrack({ goal: goalOf(c), iv: c.iv ? { run: c.ivr * 6e4, rest: c.ivw * 6e4 } : null, auto: c.auto, now });
  if (p?.key) R.s.plan = { id: p.id, key: p.key, i: p.i };
  if (p?.duel) R.s.duel = p.duel;
  R.phase = "live"; ticked = 0; snd.go(); buzz(200);
  if (R.pos && now - R.pos.t < 4000) feed(R.s, now, R.pos.la, R.pos.lo, R.pos.acc);
  backup(true);
}
export function pauseRun() { pause(R.s, Date.now()); snd.toggle(); backup(true); }
export function resumeRun() { resume(R.s, Date.now()); startWatch(); wake(); snd.go(); backup(true); }
export function cancelRun() {
  stopWatch(); unwake(); try { localStorage.removeItem(LIVE); } catch (e) { /* egal */ }
  Object.assign(R, { active: false, phase: "", s: null, pos: null, dark: false, sess: null });
}
// Beenden: gibt den Eintrag zurück oder null, wenn kaum gelaufen wurde
export function finishRun() {
  const s = R.s; tick(s, Date.now());
  const rec = s.m < 50 ? null : {
    id: uid(), kind: "run", start: s.start, end: Date.now(), dur: Math.round(s.ms), sets: [], vol: 0,
    run: { m: Math.round(s.m), splits: s.splits, goal: s.goal, hit: s.hit, iv: s.iv ? [s.iv.run, s.iv.rest] : null, kcal: Math.round(D.profile.bw * s.m / 1000), ...(s.plan ? { plan: { ...s.plan, ok: s.hit } } : {}), ...(s.duel ? { duel: s.duel.id } : {}),
      path: s.seg.filter(g => g.length > 1).map(g => encode(simplify(g))) }
  };
  cancelRun();
  if (rec) { D.history.push(rec); if (rec.run.plan?.ok) planDone(rec.run.plan); save(); snd.finish(); buzz([60, 40, 60]); }
  return rec;
}

/* ===== Laufplan: D.runPlan = { id, key, days, at }; at = nächste Einheit. Verpasste Tage verschieben den Plan nur. ===== */
export const planNow = () => runPlan(D.runPlan?.key) ? D.runPlan : null;
export function planNext() { const p = planNow(), s = p && sessions(p.key)[p.at]; return s ? { ...s, id: p.id, key: p.key } : null; }
export function planDone(x) { const p = planNow(); if (p && p.id === x.id && p.at === x.i) p.at++; }
export const ranToday = () => D.history.some(h => h.kind === "run" && h.end >= new Date().setHours(0, 0, 0, 0));

/* ===== Sicherung, falls die App mitten im Lauf geschlossen wird ===== */
function backup(now) {
  if (R.phase !== "live" || (!now && Date.now() - saved < 8000)) return;
  saved = Date.now();
  const s = R.s, seg = s.seg.map(g => encode(g));
  try { localStorage.setItem(LIVE, JSON.stringify({ at: saved, s: { ...s, seg, win: [], last: null } })); } catch (e) { /* Speicher voll */ }
}
export function restoreRun() {
  try {
    const b = JSON.parse(localStorage.getItem(LIVE) || "null"); if (!b) return;
    if (Date.now() - b.at > 12 * 36e5) { localStorage.removeItem(LIVE); return; }
    const s = b.s; s.seg = s.seg.map(decode); s.paused = true; s.idle = false; s.lastT = Date.now(); s.moveT = Date.now();
    Object.assign(R, { active: true, phase: "live", s, pos: null, err: "", dark: false, head: 0 });
  } catch (e) { try { localStorage.removeItem(LIVE); } catch (x) { /* egal */ } }
}

/* ===== Auswertung ===== */
export const runs = () => D.history.filter(h => h.kind === "run" && h.run);
export const pathOf = h => (h.run.path || []).map(decode);
export const fmtKm = (m, d = 2) => (Math.floor(m / 1000 * 10 ** d + 1e-6) / 10 ** d).toLocaleString(lang() === "ar" ? "en-US" : lang(), { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtGoal = m => (m / 1000).toLocaleString(lang() === "ar" ? "en-US" : lang(), { maximumFractionDigits: 1 });
export function fmtTime(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), p = x => String(x).padStart(2, "0");
  return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`;
}
export const fmtPace = s => s > 0 && s < 1800 ? `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}` : "–";
