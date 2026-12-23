// Start der App: Navigation (über #hash), Klicks, Eingaben, Timer-Schleife
import { D, EX, save, uid, forget, PRESETS, itemFromEx, replaceAll, resetAll, canDo, addPlan, planByKey, planFits, estimatedMax } from "./store.js";
import { EXERCISES } from "./data/exercises.js";
import { setLang, t } from "./i18n.js";
import { snd, buzz, unlockAudio } from "./sound.js";
import { connect as driveConnect, resume as driveResume, disconnect as driveOff, onDriveChange, state as DS } from "./drive.js";
import { views, U, libGrid, pickRows, pickList, todaysProgram, runToday, histName, fullName, RING_C, sheet, segFrac } from "./views.js";
import { W, startWorkout, setDone, nextSet, toggleClock, adjustRest, applySuggestion, adjust, finish, discard, tick, setFeel, restoreLive, onWorkoutChange, skipExercise, jumpTo } from "./workout.js";
import { R, GOALS, fmtKm, fmtGoal, cfg, openRun, goRun, pauseRun, resumeRun, cancelRun, finishRun, restoreRun, retryGps, onRun, runs, pathOf, planNow, planNext, planDone } from "./run.js";
import { sessions, brokenBy } from "./runplan.js";
import { stepsLeft } from "./track.js";
import { encodeDuel, decodeDuel, codeIn, takeDuel, myBest, goalFor } from "./duel.js";
import { runViews, liveVals, gpsText, planTitle, sessName, sessPos, recName, duels, duelTxt } from "./runviews.js";
import { RunMap } from "./map.js";
import { dist } from "./track.js";
import { makeCard, toBlob, canShare, shareCard, saveCard } from "./share.js";
import { toast, esc, fmtClock, fmtKg } from "./ui.js";
import { QUESTIONS, newCoach, localPlan, askAI, adoptPlan, hasAI, AI, saveAI, loadModels } from "./coach.js";

Object.assign(views, runViews);
const app = document.getElementById("app");
let lastRoute = "", lastRunKey = "";

/* ===== Navigation ===== */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || (D.profile.onboarded ? "home" : "ob1");
  const [v, ...rest] = h.split("/");
  return { v: views[v] ? v : "home", arg: rest.join("/"), full: h };
}
export function go(r) { if (location.hash.slice(1) === r) render(); else location.hash = r; }

function applyLook() {
  const s = D.settings, root = document.documentElement;
  setLang(s.lang);
  root.lang = s.lang; root.dir = s.lang === "ar" ? "rtl" : "ltr";
  root.dataset.look = s.theme; root.dataset.accent = s.accent;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", s.theme === "light" ? "#f4f4f5" : "#0b0b0c");
  document.title = t("app_name");
  const rot = document.querySelector("#rotate p"); if (rot) rot.textContent = t("rotate");
}

function render() {
  applyLook();
  let r = route();
  if (!D.profile.onboarded && !r.v.startsWith("ob")) r = { v: "ob1", arg: "", full: "ob1" };
  if (r.v === "run" && !W.active) r = { v: "home", arg: "", full: "home" };
  if (r.v === "laufen" && !R.active) r = { v: "lauf", arg: "", full: "lauf" };
  // Im Training: bei neuem Satz/Pause nach oben scrollen
  const runKey = r.v === "run" ? `${W.i}-${W.phase}` : "";
  const same = r.full === lastRoute && runKey === lastRunKey;
  lastRunKey = runKey;
  const sc = app.querySelector(".page, .run, .ob, .done");
  const keep = same && sc ? sc.scrollTop : 0;
  const focusId = same ? document.activeElement?.id : null;
  const html = views[r.v](r.arg);
  app.innerHTML = html + sheet();
  syncMap();
  if (html.includes('class="burst"')) W.flash = 0;   // Abhak-Animation nur einmal zeigen
  if (!same && r.full !== lastRoute) { app.classList.remove("enter"); void app.offsetWidth; app.classList.add("enter"); countUp(); }
  if (U.sheetNew) { app.querySelector(".sheet, .ask")?.classList.add("in"); app.querySelector(".sheet-back")?.classList.add("in"); U.sheetNew = false; }
  const sc2 = app.querySelector(".page, .run, .ob, .done");
  if (sc2) sc2.scrollTop = keep;
  if (focusId) { const el = document.getElementById(focusId); if (el && el.tagName === "INPUT") { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) { /* type=search */ } } }
  lastRoute = r.full;
}
window.addEventListener("hashchange", () => { U.ask = null; U.sheet = null; U.open = null; if (R.phase === "ready" && route().v !== "laufen") cancelRun(); if (route().v !== "laufinfo") U.freshRun = null; readLink(); render(); });
// Zahlen auf dem Dashboard hochzählen
function countUp() {
  const els = [...app.querySelectorAll("[data-count]")];
  if (!els.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3);
    for (const el of els) { const v = +el.dataset.count * e; el.textContent = +el.dataset.count >= 10000 ? fmtKg(v) : Math.round(v); }
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ===== Herausforderungen: Link lesen und verschicken ===== */
function takeCode(code) {
  const x = decodeDuel(code); if (!x) { toast(t("du_bad")); return false; }
  if (D.gone) D.gone = D.gone.filter(i => i !== x.id);   // gelöscht und nochmal geöffnet: wieder da
  const { d, state } = takeDuel(duels(), x, Date.now());
  if (D.duels.length > 60) D.duels.splice(0, D.duels.length - 60);
  U.duNew = d.id; save(); if (state === "own") toast(t("du_own")); else if (state !== "known") { snd.done(); buzz([60, 40, 60]); }
  return true;
}
// #duell/<Code>: übernehmen und den Code aus der Adresse nehmen, damit er beim Neuladen nicht noch einmal kommt
function readLink() {
  const c = location.hash.startsWith("#duell/") && codeIn(location.hash); if (!c) return;
  history.replaceState(null, "", "#duell"); takeCode(c);
}
// Offenes Fenster „duel|…“ in Text und Link verwandeln
function duelMsg() {
  const p = (U.sheet || "").split("|").slice(1), n = D.profile.name; let x, txt, fresh = null;
  const plain = s => { const e = document.createElement("i"); e.innerHTML = s; return e.textContent; };
  if (p[0] === "a") {
    const d = duels().find(y => y.id === p[1]), b = d && myBest(d, runs()); if (!b) return null;
    x = { type: "a", id: d.id, k: d.k, v: b.v, n, o: d.v }; txt = t("du_msg_a", { s: plain(duelTxt(d.k, b.v)) });
  } else {
    const k = p[1], v = +p[2]; let d = duels().find(y => y.dir === "out" && y.k === k && y.v === v);
    if (!d) { d = { id: uid(), k, v, n: "", at: Date.now(), dir: "out", res: [] }; duels().push(d); fresh = d; }
    x = { type: "c", id: d.id, k, v, n }; txt = t("du_msg_c", { s: plain(duelTxt(k, v)) });
  }
  return { fresh, msg: `${txt}\n${new URL(".", location.href).href.split(/[?#]/)[0]}#duell/${encodeDuel(x)}` };
}
async function copyDuel(msg) { try { await navigator.clipboard.writeText(msg); toast(t("du_copied")); U.sheet = null; render(); } catch (e) { toast(t("du_nocopy")); } }

/* ===== Bild zum Teilen ===== */
function openShare(id) {
  dropShare(); U.share = { id, fmt: "story", route: true, hide: true, map: cfg().map, n: 0 };
  U.sheet = "share"; U.sheetNew = true; drawShare();
}
function dropShare() { if (U.share?.url) URL.revokeObjectURL(U.share.url); U.share = null; }
// Das Bild ist schon fertig, wenn man auf „Teilen“ tippt: Safari erlaubt das Teilen nur direkt beim Tippen
async function drawShare() {
  const s = U.share, k = ++s.n, h = D.history.find(x => x.id === s.id); if (!h) return;
  s.blob = null; // altes Bild sofort sperren, sonst ginge beim schnellen Tippen eines mit Start und Ziel raus
  try {
    const more = h.kind === "run" ? { best: brokenBy(h, runs()).map(x => recName(x.k)) } : { title: histName(h), records: W.result?.id === h.id ? W.result.prs.length : 0 };
    const cv = await makeCard({ ...h, ...more }, { fmt: s.fmt, route: s.route, hide: s.hide, map: s.map }), blob = await toBlob(cv); if (U.share !== s || s.n !== k) return;
    if (s.url) URL.revokeObjectURL(s.url);
    s.noMap = !!cv.noMap; s.blob = blob; s.url = URL.createObjectURL(blob); s.can = canShare(blob, h);
  } catch (e) { if (U.share === s && s.n === k) { U.sheet = null; toast(t("share_err")); } }
  if (U.sheet === "share" || !U.sheet) render();
}

/* ===== Rückfrage-Fenster: ask({ title, text, no, btns: [{ label, cls, icon, fn }] }) ===== */
function ask(a) { U.ask = a; U.sheet = "ask"; U.sheetNew = true; buzz(20); }
const askDelete = (what, text, fn) => ask({ icon: "trash", title: t("ask_del", { x: what }), text, no: t("ask_keep"), btns: [{ label: t("delete"), cls: "danger", icon: "trash", fn }] });

/* ===== Hilfen ===== */
// Karte: Der Bildschirm wird neu aufgebaut, die Karte selbst nur umgehängt
let map = null;
function syncMap() {
  const host = app.querySelector("[data-map]"), key = host?.dataset.map;
  if (map && map.key !== key && !(map.key === "live" && R.active)) { map.destroy(); map = null; }
  if (map && map.key !== key) { map.box.remove(); if (key) { map.destroy(); map = null; } }
  if (!host) return;
  if (map) { map.attach(host); followBtn(); return; }
  const m = map = new RunMap(key, { onFree: followBtn }), live = key === "live", h = live ? null : runs().find(x => x.id === key);
  m.attach(host);
  const segs = live ? R.s?.seg || [] : pathOf(h), first = live && R.pos ? [R.pos.lo, R.pos.la] : segs[0]?.[0] && [segs[0][0][1], segs[0][0][0]];
  if (live && !first) { m.wait = true; }               // erst laden, wenn der Standort bekannt ist
  else startMap(m, first, segs, live);
}
function startMap(m, center, segs, live) {
  m.wait = false;
  m.init({ center, segs, live }).then(() => {
    if (m.dead) return;
    m.box.parentNode?.classList.add("ready");
    if (live) return drawLive();
    const pins = [], first = segs[0][0], last = segs.at(-1).at(-1); let d = 0, k = 1;
    const total = segs.reduce((a, g) => a + g.slice(1).reduce((x, p, i) => x + dist(g[i], p), 0), 0), every = total > 12000 ? 5 : total > 6500 ? 2 : 1;
    for (const g of segs) for (let i = 1; i < g.length; i++) { const s = dist(g[i - 1], g[i]); while (d + s >= k * 1000) { const u = (k * 1000 - d) / s; if (k % every === 0) pins.push({ cls: "km", text: k, p: [g[i - 1][0] + (g[i][0] - g[i - 1][0]) * u, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * u] }); k++; } d += s; }
    m.pins([...pins, { cls: "end", p: last }, { cls: "start", p: first }]);
  }).catch(() => { if (!m.dead) { m.box.parentNode?.classList.add("fail"); toast(t("run_map_err")); } });
}
function followBtn() { document.getElementById("rlFollow")?.classList.toggle("hide", !map || map.follow); }
function drawLive() {
  if (!map || map.key !== "live" || !R.pos) return;
  if (map.wait) return startMap(map, [R.pos.lo, R.pos.la], R.s?.seg || [], true);
  if (R.s) map.setRoute(R.s.seg);
  map.move(R.pos, R.head);
}
onRun(kind => {
  const here = route().v === "laufen";
  if (kind === "ui" && (here || route().v === "home")) render();
  if (kind !== "tick") { const g = document.getElementById("rlGps"); if (g) { g.innerHTML = gpsText(); g.classList.toggle("ok", R.pos?.acc <= 35); g.classList.toggle("hide", R.phase === "live" && R.pos?.acc <= 35); } drawLive(); }
  if (!here || R.phase !== "live") return;
  const v = liveVals(), set = (id, x) => { const e = document.getElementById(id); if (e && e.textContent !== x) e.textContent = x; };
  set("rlKm", v.km); set("rlTime", v.time); set("rlAvg", v.avg); set("rlNow", v.now); set("rlSpeed", v.speed); set("rlIv", v.iv); set("rlLeft", v.left); set("rlDuelT", v.duel); document.getElementById("rlDuel")?.classList.toggle("up", v.ahead);
  set("rdKm", v.km); set("rdTime", v.time); set("rdAvg", v.avg);
  const b = document.getElementById("rlBar"); if (b) b.style.width = v.pct + "%";
});
// Dunkler Bildschirm: erst nach einer Sekunde Halten wieder frei, damit in der Tasche nichts ausgelöst wird
let unlock = 0;
document.addEventListener("pointerdown", e => { if (!e.target.closest("#rlDark")) return; document.getElementById("rlDark").classList.add("hold"); clearTimeout(unlock); unlock = setTimeout(() => { R.dark = false; buzz(40); render(); }, 1000); });
for (const ev of ["pointerup", "pointercancel"]) document.addEventListener(ev, () => { clearTimeout(unlock); document.getElementById("rlDark")?.classList.remove("hold"); });

const curProg = () => { const r = route(); return D.programs.find(p => p.id === (r.v === "edit" ? r.arg : r.arg.split("/")[0])); };
function addItem(p, ex, b) {
  const order = { warm: 0, main: 1, cool: 2 };
  let at = 0;
  for (let k = p.items.length - 1; k >= 0; k--) if (order[p.items[k].b] <= order[b]) { at = k + 1; break; }
  p.items.splice(at, 0, itemFromEx(ex, b));
}
// Supersatz: Übung i mit i+1 verbinden bzw. trennen
function linkSuperset(p, i) {
  const it = p.items, a = it[i], b = it[i + 1];
  if (!a || !b) {}
  else if (a.ss && a.ss === b.ss) {
    const old = a.ss, nid = uid();
    for (let k = i + 1; k < it.length && it[k].ss === old; k++) it[k].ss = nid;
  } else {
    const id = a.ss || uid(); a.ss = id;
    if (b.ss) { const old = b.ss; for (let k = i + 1; k < it.length && it[k].ss === old; k++) it[k].ss = id; } else b.ss = id;
  }
  // Gruppen mit nur einer Übung auflösen
  const cnt = {}; it.forEach(x => { if (x.ss) cnt[x.ss] = (cnt[x.ss] || 0) + 1; });
  it.forEach(x => { if (x.ss && cnt[x.ss] < 2) delete x.ss; });
}
function parseStep(v) {
  const neg = v.startsWith("-"), parts = v.replace(/^-/, "").split("|");
  const step = parseFloat(parts.pop()) * (neg ? -1 : 1);
  return { parts, step };
}
// Erster Plan nach der Einrichtung: passend zu Geräten, Ziel und Erfahrung
function firstPlan() {
  const { goal, lvl } = D.profile;
  const gym = ["bb", "bench", "mach", "cable"].every(q => D.profile.eq.includes(q));
  const wish = gym
    ? (goal === "strength" ? [lvl === "adv" ? "max" : lvl === "int" ? "phul" : "sl5x5"] : goal === "muscle" ? [lvl === "beg" ? "gymbeg" : "ppl"] : ["gymbeg"])
    : (goal === "lose" ? ["hiit"] : []);
  const order = [...wish, "homedb", "kb", "band", "rr", "hiit", "core"];
  return order.map(planByKey).find(p => p && planFits(p)) || planByKey("hiit");
}
function startProg(prog) {
  if (R.phase === "live") { toast(t("run_busy")); go("laufen"); return false; }
  if (W.active) return true;
  return startWorkout({ ...prog, name: fullName(prog) });
}
function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function suggest(p, block, cat, k) {
  const mus = new Set(p.items.filter(x => x.b === "main").map(x => EX[x.ex].mu));
  const have = new Set(p.items.map(x => x.ex));
  const list = EXERCISES.filter(e => e.cat === cat && canDo(e) && !have.has(e.id));
  const score = e => (mus.has(e.mu) ? 3 : 0) + (e.mu === "full" ? 1 : 0) + (/jack|star|climb/i.test(e.name.en) ? 1 : 0);
  list.sort((a, b) => score(b) - score(a)).slice(0, k).forEach(e => addItem(p, e.id, block));
}


/* ===== Eigene Zahlentastatur ===== */
const KP_RANGE = { sets: [1, 20], reps: [0, 200], t: [5, 3600], rest: [0, 600], pct: [30, 100], kg: [0, 500], bw: [20, 300], height: [100, 250], km: [0.5, 100], ivr: [0.5, 60], ivw: [0.5, 30], calcKg: [2.5, 500], calcReps: [1, 12] };
function kpGet(attr, key) {
  if (attr === "cur") return W[key];
  if (attr === "st") { const [i, k] = key.split("|"); return curProg()?.items[+i]?.[k] ?? 0; }
  if (attr === "pf") return D.profile[key];
  if (attr === "bw") return D.profile.bw;
  if (attr === "max") return D.maxes[key] || estimatedMax(key) || 0;
  if (attr === "calc") return U[key];
  if (attr === "lauf") return cfg()[key];
  if (attr === "rday") return (D.runDays[key] || 0) / 1000;
  return 0;
}
function kpSet(attr, key, v) {
  const k = attr === "st" ? key.split("|")[1] : attr === "bw" ? "bw" : attr === "max" ? "kg" : attr === "rday" ? "km" : key;
  const [lo, hi] = KP_RANGE[k] || [0, 1e4];
  v = Math.min(hi, Math.max(lo, Math.round(v * 10) / 10));
  if (attr === "cur") adjust(key, v - W[key]);
  else if (attr === "st") { const [i, kk] = key.split("|"); const x = curProg()?.items[+i]; if (x) x[kk] = v; }
  else if (attr === "pf") D.profile[key] = v;
  else if (attr === "bw") D.profile.bw = v;
  else if (attr === "max") { if (v) D.maxes[key] = v; else delete D.maxes[key]; }
  else if (attr === "calc") U[key] = v;
  else if (attr === "lauf") cfg()[key] = v;
  else if (attr === "rday") D.runDays[key] = Math.round(v * 1000);
}
function kpOpen(spec) {
  const parts = spec.split("|"), attr = parts[0], label = parts.at(-1), key = parts.slice(1, -1).join("|");
  const k = attr === "st" ? key.split("|")[1] : attr === "bw" ? "bw" : attr === "max" ? "kg" : attr === "rday" ? "km" : key;
  const heavy = ["kg", "bw", "calcKg"].includes(k);
  const quick = heavy ? [-5, -2.5, 2.5, 5, 10] : ["t", "rest"].includes(k) ? [-15, 15, 30, 60] : k === "pct" ? [-5, -2.5, 2.5, 5] : k === "height" ? [-5, -1, 1, 5] : [-1, 1, 2, 5];
  const v = kpGet(attr, key);
  U.kp = { from: U.sheet, attr, key, label, unit: "", dec: heavy || ["lauf", "rday"].includes(attr) || k === "pct", quick, val: String(+(+v).toFixed(1)).replace(".", ","), fresh: true };
  U.sheet = "kp"; U.sheetNew = true;
}
function kpKey(c) {
  const k = U.kp; if (!k) return;
  if (c === "del") { k.val = k.fresh ? "" : k.val.slice(0, -1); k.fresh = false; return; }
  if (c === ",") { if (!k.dec) return; if (k.fresh) { k.val = "0"; k.fresh = false; } if (!k.val.includes(",")) k.val = (k.val || "0") + ","; return; }
  if (k.fresh) { k.val = ""; k.fresh = false; }
  if (k.val.includes(",") && k.val.split(",")[1].length >= 2) return;
  if (k.val.replace(",", "").length >= 5) return;
  k.val = (k.val === "0" ? "" : k.val) + c;
}
const kpNum = () => parseFloat((U.kp.val || "0").replace(",", ".")) || 0;
function kpApply() { const k = U.kp; if (!k) return; kpSet(k.attr, k.key, kpNum()); U.kp = null; U.sheet = k.from || null; save(); render(); }

/* Halten auf + / − zählt immer schneller */
let hold = null, swallowClick = false;
document.addEventListener("pointerdown", e => {
  const b = e.target.closest("[data-hold]"); if (!b) return;
  const name = Object.keys(b.dataset).find(k => k !== "hold"), val = b.dataset[name];
  const attr = "data-" + name.replace(/[A-Z]/g, m => "-" + m.toLowerCase());
  let n = 0;
  const fire = () => { const el = document.querySelector(`[${attr}="${CSS.escape(val)}"]`); if (!el) return stopHold(); swallowClick = false; el.click(); swallowClick = true; n++; hold.t = setTimeout(fire, n < 6 ? 140 : n < 20 ? 70 : 35); };
  hold = { t: setTimeout(fire, 380) };
});
function stopHold() { if (hold) { clearTimeout(hold.t); hold = null; } }
document.addEventListener("pointerup", stopHold);
document.addEventListener("pointercancel", stopHold);
document.addEventListener("contextmenu", e => { if (e.target.closest("[data-hold],.kp-val")) e.preventDefault(); });

/* ===== KI-Coach ===== */
const C = () => U.coach || (U.coach = newCoach());
function coachClick(d) {
  const c = C(); c.err = "";
  if (d.cstep !== undefined) { c.step = Math.max(0, Math.min(QUESTIONS.length - 1, +d.cstep)); return; }
  if (d.copt !== undefined) {
    const q = QUESTIONS[c.step], k = q.k, v = ["days", "min"].includes(k) ? +d.copt : d.copt;
    if (!q.multi) { c.a[k] = v; c.step++; return; }
    let arr = c.a[k];
    if (k === "limits") arr = v === "none" ? ["none"] : arr.filter(x => x !== "none");
    c.a[k] = arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
    if (k === "limits" && !c.a[k].length) c.a[k] = ["none"];
    return;
  }
  if (d.cask !== undefined) {
    const i = +d.cask;
    if (c.ask.multi) { c.sel = c.sel.includes(i) ? c.sel.filter(x => x !== i) : [...c.sel, i]; return; }
    c.sel = [i]; coachAnswer();
  }
}
function coachAnswer() { const c = C(); const txt = c.sel.map(i => c.ask.options[i]).join(", "); c.sel = []; coachAsk(txt); }
async function coachAsk(text) {
  const c = C(); c.busy = true; c.err = ""; render();
  try {
    const r = await askAI(c, text);
    c.say = r.say; c.ask = r.plan ? null : r.ask;
    if (r.plan) { c.plan = r.plan; c.src = "ai"; snd.plan(); }
  } catch (e) {
    c.err = t("ai_err_" + (["key", "limit"].includes(e.message) ? e.message : "net"));
    if (!c.plan) { c.plan = localPlan(c.a); c.src = "local"; c.ask = null; }
  }
  c.busy = false; c.draft = ""; render();
}
function coachRun() {
  const c = C(); c.msgs = []; c.say = ""; c.ask = null; c.plan = null;
  D.profile.goal = ["muscle", "strength", "lose", "fit", "power"].includes(c.a.goal) ? c.a.goal : D.profile.goal; D.profile.lvl = c.a.lvl;
  if (hasAI()) return coachAsk(c.a.note);
  c.plan = localPlan(c.a); c.src = "local"; snd.plan(); render();
}

/* ===== Klicks ===== */
const SEL = "[data-ptab],[data-open],[data-ss],[data-clearf],[data-sheet],[data-closesheet],[data-goalf],[data-eqf],[data-addeq],[data-go],[data-back],[data-act],[data-lang],[data-preset],[data-eq],[data-goal],[data-lvl],[data-pf],[data-st],[data-cur],[data-bw],[data-start],[data-plan],[data-day],[data-dayprog],[data-mode],[data-w],[data-pctw],[data-mv],[data-rm],[data-pickadd],[data-pickall],[data-addto],[data-ex],[data-cat],[data-mu],[data-pickcat],[data-range],[data-feel],[data-tog],[data-set],[data-radj],[data-delh],[data-max],[data-calc],[data-jump],[data-kp],[data-kk],[data-kq],[data-kok],[data-copt],[data-cstep],[data-cask],[data-aimodel],[data-lauf],[data-lgoal],[data-lset],[data-liv],[data-ask],[data-rplan],[data-rgoal],[data-rday],[data-rpday],[data-rpjump],[data-share],[data-shfmt],[data-shset]";
document.addEventListener("pointerdown", unlockAudio, { capture: true });
document.addEventListener("toggle", e => { if (e.target.id === "aiBox") U.aiOpen = e.target.open; }, true);
document.addEventListener("click", e => {
  if (swallowClick) { swallowClick = false; return; }
  const el = e.target.closest(SEL);
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.tog !== undefined || d.w !== undefined || d.pctw !== undefined || d.dayprog !== undefined) snd.toggle();
  else if (!["setDone", "skipRest", "finishOnboarding"].includes(d.act) && !(d.set || "").startsWith("sfx")) snd.tap();
  buzz(8);
  const p = curProg();
  let rerender = true;

  if (d.closesheet !== undefined) { U.sheet = U.kp?.from || null; U.kp = null; U.ask = null; render(); return; }
  if (d.ask !== undefined) { const a = U.ask, f = d.ask === "no" ? a?.keepFn : a?.btns[+d.ask]?.fn; U.sheet = null; U.ask = null; f?.(); save(); render(); return; }
  if (d.share) { openShare(d.share); render(); return; }
  if (d.shfmt) { U.share.fmt = d.shfmt; drawShare(); render(); return; }
  if (d.shset) { U.share[d.shset] = !U.share[d.shset]; drawShare(); render(); return; }
  if (d.kp) { kpOpen(d.kp); render(); return; }
  if (d.kk) { kpKey(d.kk); render(); return; }
  if (d.kq) { U.kp.val = String(Math.max(0, +(kpNum() + +d.kq).toFixed(1))).replace(".", ","); U.kp.fresh = true; render(); return; }
  if (d.kok !== undefined) { kpApply(); return; }
  if (d.copt !== undefined || d.cstep !== undefined || d.cask !== undefined) { coachClick(d); render(); return; }
  if (d.aimodel) { AI.model = d.aimodel; saveAI(); render(); return; }
  if (d.go !== undefined) { go(d.go); return; }
  if (d.back !== undefined) { if (d.back === "back") history.length > 1 ? history.back() : go("library"); else go(d.back); return; }

  if (d.sheet) { U.sheet = d.sheet; U.sheetNew = true; }
  else if (d.ptab) U.ptab = d.ptab;
  else if (d.open !== undefined) U.open = U.open === +d.open ? null : +d.open;
  else if (d.ss !== undefined && p) linkSuperset(p, +d.ss);
  else if (d.clearf) {
    const k = d.clearf;
    if (k === "cat" || k === "all") U.cat = "all";
    if (k === "mu" || k === "all") U.mu = "all";
    if (k === "eqf" || k === "all") U.eqF = "all";
    if (k === "eqonly") U.eqOnly = false;
    if (k === "all") U.eqOnly = true;
  }
  else if (d.goalf) U.goalF = d.goalf;
  else if (d.eqf) { U.eqF = d.eqf; if (d.eqf !== "all" && !D.profile.eq.includes(d.eqf)) U.eqOnly = false; }
  else if (d.addeq) { if (!D.profile.eq.includes(d.addeq)) D.profile.eq.push(d.addeq); D.profile.preset = "custom"; toast(t("added")); }
  else if (d.lang) { D.settings.lang = d.lang; }
  else if (d.preset) { D.profile.preset = d.preset; D.profile.eq = PRESETS[d.preset].slice(); }
  else if (d.eq) { const q = D.profile.eq; D.profile.eq = q.includes(d.eq) ? q.filter(x => x !== d.eq) : [...q, d.eq]; D.profile.preset = "custom"; }
  else if (d.goal) D.profile.goal = d.goal;
  else if (d.lvl) D.profile.lvl = d.lvl;
  else if (d.pf) { const { parts, step } = parseStep(d.pf); const k = parts[0]; D.profile[k] = Math.max(k === "bw" ? 20 : 100, Math.min(k === "bw" ? 300 : 250, +(D.profile[k] + step).toFixed(1))); }
  else if (d.bw) { const { step } = parseStep(d.bw); D.profile.bw = Math.max(20, +(D.profile.bw + step).toFixed(1)); }
  else if (d.st && p) { const { parts, step } = parseStep(d.st); const x = p.items[+parts[0]], k = parts[1]; x[k] = Math.max(k === "sets" ? 1 : k === "pct" ? 30 : 0, Math.min(k === "pct" ? 100 : 1e4, +(x[k] + step).toFixed(1))); }
  else if (d.cur) { const { parts, step } = parseStep(d.cur); adjust(parts[0], step); }
  else if (d.max) { const { parts, step } = parseStep(d.max); const id = parts[0]; const v = Math.max(0, +((D.maxes[id] || estimatedMax(id) || 0) + step).toFixed(1)); if (v) D.maxes[id] = v; else delete D.maxes[id]; }
  else if (d.lauf) { const { parts, step } = parseStep(d.lauf); kpSet("lauf", parts[0], cfg()[parts[0]] + step); }
  else if (d.rplan) { if (d.rplan in D.runDays) delete D.runDays[d.rplan]; else D.runDays[d.rplan] = 5000; }
  else if (d.rgoal) { const [i, g] = d.rgoal.split("|"); D.runDays[i] = +g; }
  else if (d.rday) { const { parts, step } = parseStep(d.rday); kpSet("rday", parts[0], D.runDays[parts[0]] / 1000 + step); }
  else if (d.rpday) {
    const [who, i] = d.rpday.split("|"), a = who === "p" ? planNow()?.days : U.rpDays, k = +i; if (!a) return;
    if (!a.includes(k)) a.push(k); else if (a.length > 1) a.splice(a.indexOf(k), 1); else toast(t("rp_min1"));
    a.sort();
  }
  else if (d.rpjump) {
    const p = planNow(), s = p && sessions(p.key)[+d.rpjump]; if (!s) return;
    const here = s.i === p.at;
    ask({ icon: "target", title: `${sessName(s)}`, text: `${sessPos(s)}. ${t(here ? "rp_here" : s.i < p.at ? "rp_back" : "rp_jump")}`, no: t("rp_close"), btns: [here ? { label: t("rp_start"), cls: "go", icon: "play", fn: () => action("rpRun") } : { label: t("rp_from"), icon: "check", fn() { p.at = s.i; toast(t("saved")); } }] });
  }
  else if (d.lgoal) { const c = cfg(); c.custom = d.lgoal === "own"; if (!c.custom) c.goal = +d.lgoal; }
  else if (d.lset) { const c = cfg(); c[d.lset] = !c[d.lset]; }
  else if (d.liv) { const c = cfg(); [c.ivr, c.ivw] = d.liv.split("|").map(Number); }
  else if (d.calc) { const { parts, step } = parseStep(d.calc); const k = parts[0]; U[k] = Math.max(k === "calcReps" ? 1 : 2.5, Math.min(k === "calcReps" ? 12 : 500, +(U[k] + step).toFixed(1))); }
  else if (d.start) {
    const prog = D.programs.find(x => x.id === d.start);
    if (prog && startProg(prog)) { go("run"); return; }
  }
  else if (d.plan) {
    const created = addPlan(planByKey(d.plan)); save(); toast(t("template_added"));
    U.ptab = "mine"; go(created.length === 1 ? "prog/" + created[0].id : "programs"); return;
  }
  else if (d.day && p) { const k = +d.day; p.days = (p.days || []).includes(k) ? p.days.filter(x => x !== k) : [...(p.days || []), k].sort(); }
  else if (d.dayprog) { const [pid, i] = d.dayprog.split("|"); const pp = D.programs.find(x => x.id === pid); const k = +i; if (pp) pp.days = (pp.days || []).includes(k) ? pp.days.filter(x => x !== k) : [...(pp.days || []), k].sort(); }
  else if (d.mode && p) { const [i, m] = d.mode.split("|"); p.items[i].mode = m; }
  else if (d.w !== undefined && p) { const x = p.items[+d.w]; x.w = !x.w; if (x.w && !x.kg) x.kg = 10; if (!x.w) delete x.pct; }
  else if (d.pctw !== undefined && p) { const x = p.items[+d.pctw]; if (x.pct) delete x.pct; else x.pct = 75; }
  else if (d.mv && p) {
    const [i, s] = d.mv.split("|").map(Number); const j = i + s;
    if (j >= 0 && j < p.items.length) {
      // Innerhalb eines Blocks tauschen; an der Blockgrenze wechselt die Übung in den Nachbarblock
      if (p.items[j].b !== p.items[i].b) p.items[i].b = p.items[j].b;
      else [p.items[i], p.items[j]] = [p.items[j], p.items[i]];
    }
  }
  else if (d.rm && p) p.items.splice(+d.rm, 1);
  else if (d.pickadd) { const [pid, b, ex] = d.pickadd.split("|"); const pp = D.programs.find(x => x.id === pid); if (pp) { addItem(pp, ex, b); save(); toast(t("added")); go("edit/" + pid); } return; }
  else if (d.pickall) U.pickAll = d.pickall === "true";
  else if (d.addto) { const [pid, ex] = d.addto.split("|"); const pp = D.programs.find(x => x.id === pid); if (pp) { addItem(pp, ex, EX[ex].cat === "warmup" ? "warm" : EX[ex].cat === "stretch" ? "cool" : "main"); save(); toast(t("added")); go("ex/" + ex); } return; }
  else if (d.ex && !d.act) { go("ex/" + d.ex); return; }
  else if (d.cat) U.cat = d.cat;
  else if (d.mu) U.mu = d.mu;
  else if (d.pickcat) U.pickCat = d.pickcat;
  else if (d.range) U.range = +d.range;
  else if (d.feel) setFeel(d.feel);
  else if (d.tog) { D.settings[d.tog] = !D.settings[d.tog]; if (d.tog === "voices" && D.settings.voices) snd.voicePreview(); }
  else if (d.set) { const [k, v] = d.set.split("|"); D.settings[k] = v; if (k === "sfx") snd.preview(); }
  else if (d.radj) adjustRest(+d.radj);
  else if (d.jump) { jumpTo(+d.jump); U.sheet = null; }
  else if (d.delh) {
    const h = D.history.find(x => x.id === d.delh);
    if (h) askDelete(esc(histName(h)), t("ask_del_h"), () => { D.history = D.history.filter(x => x !== h); forget(h.id); toast(t("deleted")); if (route().v === "laufinfo") go("lauf"); });
  }
  else if (d.act) rerender = action(d.act, el, p) !== false;
  save();
  if (rerender) render();
});

function action(a, el, p) {
  switch (a) {
    case "finishOnboarding":
      D.profile.onboarded = true; if (!D.programs.length) addPlan(firstPlan()); D.bwLog.push({ d: Date.now(), kg: D.profile.bw }); save(); snd.done(); go("obdone"); return false;
    case "runOpen":
      if (W.active) { toast(t("run_busy_w")); go("run"); return false; }
      openRun(); go("laufen"); return false;
    case "shareGo": case "shareSave": {
      const s = U.share, h = s && D.history.find(x => x.id === s.id); if (!h || !s.blob) return false;
      if (a === "shareSave") { saveCard(s.blob, h); toast(t("share_saved")); }
      else shareCard(s.blob, h).catch(() => { saveCard(s.blob, h); toast(t("share_saved")); });
      return false;
    }
    case "runPlanned": {
      const r = runToday(), g = r?.m, c = cfg();
      if (r?.sess) return action("rpRun", el, p);
      if (r) { c.custom = !GOALS.includes(g); if (c.custom) c.km = g / 1000; else c.goal = g; }
      return action("runOpen", el, p);
    }
    case "duSend": case "duCopy": {
      const m = duelMsg(); if (!m) return; const { msg, fresh } = m; save();
      if (a === "duCopy" || !navigator.share) copyDuel(msg);
      else navigator.share({ text: msg }).then(() => { U.sheet = null; render(); }).catch(e => { if (e.name !== "AbortError") return copyDuel(msg); if (fresh) { D.duels = D.duels.filter(x => x !== fresh); save(); } });
      return false;
    }
    case "duTake": { const c = codeIn(U.duDraft || "") || (U.duDraft || "").trim(); if (c && takeCode(c)) U.duDraft = ""; return; }
    case "duRun": {
      if (W.active) { toast(t("run_busy_w")); go("run"); return false; }
      const d = duels().find(x => x.id === el.dataset.id); if (!d) return;
      openRun({ m: goalFor(d), duel: { id: d.id, k: d.k, v: d.v, n: d.n } }); go("laufen"); return false;
    }
    case "duBack": {
      const d = duels().find(x => x.id === el.dataset.id), r = d?.res[+el.dataset.r]; if (!r) return;
      const old = duels().find(x => x.dir === "in" && x.from === d.id && x.v === r.v && !myBest(x, runs()));
      const x = old || { id: uid(), k: d.k, v: r.v, n: r.n, at: Date.now(), dir: "in", from: d.id, res: [] }; if (!old) duels().push(x);
      U.duNew = x.id; const sc = document.querySelector(".page"); if (sc) sc.scrollTop = 0; return;
    }
    case "duDel": {
      const d = duels().find(x => x.id === el.dataset.id); if (!d) return;
      ask({ icon: "trash", title: t("du_del"), text: t("du_del_s"), no: t("ask_keep"), btns: [{ label: t("delete"), cls: "danger", icon: "trash", fn() { D.duels = D.duels.filter(x => x !== d); forget(d.id); toast(t("deleted")); } }] }); return;
    }
    case "rpRun": {
      if (R.phase === "live") { go("laufen"); return false; }
      if (W.active) { toast(t("run_busy_w")); go("run"); return false; }
      const s = planNext(); if (!s) { go("laufplan"); return false; }
      openRun(s); go("laufen"); return false;
    }
    case "rpStart": {
      const key = el.dataset.k, begin = () => { D.runPlan = { id: uid(), key, days: U.rpDays.slice(), at: 0 }; snd.plan(); toast(t("rp_started")); go("laufplan"); };
      if (!planNext()) { begin(); save(); return false; }
      ask({ icon: "target", title: t("rp_swap"), text: t("rp_swap_s", { a: planTitle(planNow().key) }), no: t("ask_keep"), btns: [{ label: t("rp_begin"), icon: "check", fn: begin }] }); return;
    }
    case "rpEnd": ask({ icon: "target", title: t("rp_stop_q"), text: t("rp_stop_s"), no: t("ask_keep"), btns: [{ label: t("rp_stop"), cls: "danger", icon: "x", fn() { D.runPlan = null; go("lauf"); } }] }); return;
    case "rpNew": D.runPlan = null; save(); go("laufplan"); return;
    case "rpCount": { const h = runs().find(x => x.id === el.dataset.h); if (h?.run.plan) { planDone(h.run.plan); h.run.plan.ok = true; snd.done(); } return; }
    case "runBack": go("laufen"); return false;
    case "runGo": goRun(); drawLive(); return;
    case "runPause": pauseRun(); return;
    case "runResume": resumeRun(); return;
    case "runRetry": retryGps(); return;
    case "runDark": R.dark = true; return;
    case "runCancel": cancelRun(); go("lauf"); return false;
    case "run3d": map?.toggle3d(); followBtn(); return false;
    case "runCenter": map?.recenter(); followBtn(); return false;
    case "runEnd": {
      const s = R.s, st = s.steps && stepsLeft(s), open = (s.goal || st) && !s.hit, left = fmtKm(Math.max(0, s.goal - Math.floor(s.m / 10) * 10)), num = x => `<b class="num">${x} ${t("km")}</b>`;
      ask({ icon: "run", title: t("ask_run"), no: t("ask_run_go"), keep: "go", keepFn: resumeRun, pct: open && st ? (100 - st.left / st.all * 100).toFixed(1) : open ? Math.min(100, s.m / s.goal * 100).toFixed(1) : null,
        text: open && st ? t("rp_ask", { a: `<b class="num">${fmtClock(Math.ceil(st.left / 1000))}</b>` }) : open ? t("ask_run_left", { a: num(left), b: num(fmtGoal(s.goal)) }) : s.hit ? t("ask_run_hit", { a: num(fmtKm(s.m)) }) : t("ask_run_free", { a: num(fmtKm(s.m)) }),
        btns: [{ label: t("ask_save"), icon: "check", fn() { const h = finishRun(); if (h) { go("laufinfo/" + h.id); U.freshRun = h.id; } else { toast(t("run_short")); go("lauf"); } } },
          { label: t("ask_drop"), cls: "ghost danger", icon: "trash", fn() { cancelRun(); toast(t("ask_dropped")); go("lauf"); } }] });
      return;
    }
    case "quickstart": {
      if (R.phase === "live") { go("laufen"); return false; }
      if (W.active) { go("run"); return false; }
      const tp = todaysProgram();
      // Heute nur ein Lauf geplant: „Starten“ öffnet den Lauf
      if (runToday() && !(tp?.days || []).includes((new Date().getDay() + 6) % 7)) return action("runPlanned", el, p);
      if (tp && startProg(tp)) go("run"); else go("programs");
      return false;
    }
    case "newProgram": case "newProgramWith": {
      const np = { id: uid(), name: t("mine") + " " + (D.programs.filter(x => !x.plan).length + 1), renamed: true, days: [], items: [] };
      if (el.dataset.ex) addItem(np, el.dataset.ex, "main");
      D.programs.push(np); save(); go("edit/" + np.id); return false;
    }
    case "suggestWarm": if (p) { suggest(p, "warm", "warmup", 3); toast(t("added")); } return;
    case "suggestCool": if (p) { suggest(p, "cool", "stretch", 3); toast(t("added")); } return;
    case "allPlans": U.allPlans = !U.allPlans; return;
    case "deleteProgram":
      askDelete(esc(fullName(p)), t("ask_del_p"), () => { D.programs = D.programs.filter(x => x !== p); forget(p.id); toast(t("deleted")); go("programs"); }); return;
    case "saveProgram": save(); toast(t("saved")); go("programs"); return false;
    case "eqOnly": U.eqOnly = !U.eqOnly; return;
    case "setDone": setDone(); return;
    case "clock": toggleClock(); return;
    case "skipRest": nextSet(); return;
    case "skipEx": skipExercise(); return;
    case "applySugg": applySuggestion(); return;
    case "endWorkout":
      const all = W.items.reduce((a, x) => a + x.sets, 0), done = W.logs.length, left = Math.max(0, all - done), nb = x => `<b class="num">${x}</b>`;
      ask({ icon: "dumbbell", title: t("ask_work"), no: t("ask_work_go"), keep: "go", pct: all ? Math.min(100, done / all * 100).toFixed(1) : null, text: done ? t("ask_work_left", { a: nb(left), b: nb(all) }) : t("ask_work_none"),
        btns: [...(done ? [{ label: t("ask_save"), icon: "check", fn() { finish(); if (!W.result?.sets) go("home"); } }] : []),
          { label: t(done ? "ask_drop" : "ask_leave"), cls: "ghost danger", icon: done ? "trash" : "x", fn() { discard(); if (done) toast(t("ask_dropped")); go("home"); } }] });
      return;
    case "coachRun": coachRun(); return false;
    case "coachAnswer": coachAnswer(); return false;
    case "driveConnect": driveConnect().then(ch => { if (ch) toast(t("drive_synced")); }); return false;
    case "driveSync": driveResume().then(ch => { if (ch) toast(t("drive_synced")); }); return false;
    case "driveRestore": driveConnect().then(() => { if (D.profile.onboarded) { toast(t("drive_synced")); go("home"); } else if (!DS.err) toast(t("drive_empty")); }); return false;
    case "driveOff": ask({ icon: "cloud", title: t("ask_drive"), text: t("ask_drive_s"), no: t("ask_stay"), btns: [{ label: t("drive_off"), cls: "danger", fn: driveOff }] }); return;
    case "aiOpen": U.aiOpen = true; go("settings"); setTimeout(() => document.getElementById("aiBox")?.scrollIntoView({ behavior: "smooth", block: "center" }), 120); return false;
    case "coachSend": { const c = C(), m = (c.draft || "").trim(); if (m) coachAsk(m); return false; }
    case "coachAnalyze": C().msgs = []; coachAsk("Analyze my training of the last 4 weeks and give me concrete suggestions. If useful, propose an improved plan."); return false;
    case "coachReset": U.coach = newCoach(); return;
    case "coachAdopt": {
      const c = C(); if (!c.plan) return;
      const made = adoptPlan(c.plan); U.coach = null; U.ptab = "mine"; snd.plan(); toast(t("plan_added")); go(made.length === 1 ? "prog/" + made[0].id : "programs"); return false;
    }
    case "aiSave": {
      const k = (U.aiDraft || "").trim(); if (!k) return;
      AI.key = k; AI.model = ""; saveAI(); U.aiDraft = ""; U.aiMsg = "…"; render();
      loadModels().then(() => { U.aiMsg = "ok"; render(); }).catch(e => { U.aiMsg = e.message === "key" ? "key" : "net"; if (e.message === "key") { delete AI.key; saveAI(); } render(); });
      return false;
    }
    case "aiRemove": delete AI.key; delete AI.model; delete AI.models; saveAI(); U.aiMsg = ""; return;
    case "addBw": D.bwLog.push({ d: Date.now(), kg: D.profile.bw }); toast(t("saved")); return;
    case "export": download(`fitness-pro-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(D, null, 1)); return false;
    case "reset":
      ask({ icon: "trash", title: t("ask_reset"), text: t("ask_reset_s"), no: t("ask_keep"), btns: [{ label: t("ask_reset_yes"), cls: "danger", icon: "trash", fn() { driveOff(); resetAll(); discard(); cancelRun(); go("ob1"); } }] }); return;
  }
}

/* ===== Drag & Drop im Programm-Editor (Maus und Finger) ===== */
let drag = null;
document.addEventListener("pointerdown", e => {
  const h = e.target.closest("[data-drag]"); if (!h) return;
  const card = h.closest(".ex-card"), sc = card?.closest(".wrap"), scroller = card?.closest(".page"); if (!sc) return;
  e.preventDefault();
  const r = card.getBoundingClientRect();
  const ph = document.createElement("div"); ph.className = "drag-ph"; ph.style.height = r.height + "px";
  card.parentNode.insertBefore(ph, card);
  Object.assign(card.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", zIndex: 50, pointerEvents: "none" });
  card.classList.add("dragging");
  drag = { card, ph, sc, scroller, dy: e.clientY - r.top, y: e.clientY };
  sc.querySelectorAll(".ss-link").forEach(x => x.style.visibility = "hidden");
  drag.timer = setInterval(autoScroll, 16);
  snd.tap(); buzz(15);
});
function placeHolder() {
  const { sc, ph, y } = drag;
  const targets = [...sc.querySelectorAll(".ex-card:not(.dragging), .blk-end")];
  const tgt = targets.find(el => { const r = el.getBoundingClientRect(); return y < r.top + r.height / 2; });
  if (tgt && tgt.previousElementSibling !== ph) tgt.parentNode.insertBefore(ph, tgt);
}
function autoScroll() {
  if (!drag) return;
  const r = drag.scroller.getBoundingClientRect();
  if (drag.y < r.top + 70) drag.scroller.scrollTop -= 9;
  else if (drag.y > r.bottom - 150) drag.scroller.scrollTop += 9;
  placeHolder();
}
document.addEventListener("pointermove", e => {
  if (!drag) return;
  drag.y = e.clientY; drag.card.style.top = (e.clientY - drag.dy) + "px";
  placeHolder();
});
function endDrag() {
  if (!drag) return;
  const { card, ph, sc } = drag; clearInterval(drag.timer); drag = null;
  ph.replaceWith(card); card.removeAttribute("style"); card.classList.remove("dragging");
  const p = curProg(); if (!p) return render();
  // Neue Reihenfolge aus dem DOM lesen; der Block ergibt sich aus der Überschrift darüber
  const items = []; let b = "warm";
  for (const el of sc.children) {
    if (el.classList.contains("blk")) b = el.dataset.b;
    else if (el.classList.contains("ex-card")) items.push({ ...p.items[+el.dataset.idx], b });
  }
  if (items.length === p.items.length) { p.items = items; linkSuperset(p, -1); U.open = null; }
  save(); snd.toggle(); render();
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

/* ===== Zoom sperren, Handy hochkant ===== */
document.addEventListener("gesturestart", e => e.preventDefault());
document.addEventListener("keydown", e => {
  if (U.sheet === "kp" && U.kp) {
    if (/^[0-9]$/.test(e.key)) kpKey(e.key); else if (e.key === "," || e.key === ".") kpKey(",");
    else if (e.key === "Backspace") kpKey("del"); else if (e.key === "Enter") return kpApply(); else if (e.key !== "Escape") return;
    if (e.key !== "Escape") { e.preventDefault(); return render(); }
  }
  if (e.key === "Enter" && e.target.id === "coachMsg") { e.preventDefault(); const m = (C().draft || "").trim(); if (m) coachAsk(m); return; }
  if (e.key === "Escape" && U.sheet) { U.sheet = U.kp?.from || null; U.kp = null; U.ask = null; render(); }
});
if (matchMedia("(pointer: coarse) and (max-width: 600px)").matches) screen.orientation?.lock?.("portrait").catch(() => {});

/* ===== Eingaben ===== */
document.addEventListener("input", e => {
  const el = e.target, k = el.dataset?.input; if (!k) return;
  if (k === "name") { D.profile.name = el.value.slice(0, 30); save(); }
  else if (k === "pgname") { const p = curProg(); if (p) { p.name = el.value.slice(0, 40); p.renamed = true; save(); } }
  else if (k === "coachnote") { C().a.note = el.value.slice(0, 400); }
  else if (k === "coachmsg") { C().draft = el.value.slice(0, 300); }
  else if (k === "dupaste") { U.duDraft = el.value.slice(0, 900); }
  else if (k === "aikey") { U.aiDraft = el.value; }
  else if (k === "libq") { U.q = el.value; const box = document.getElementById("libList"); if (box) box.innerHTML = libGrid(); }
  else if (k === "pickq") { U.pickQ = el.value; const [pid, b] = route().arg.split("/"); const box = document.getElementById("pickList"); if (box) box.innerHTML = pickRows(pickList(pid, b), pid, b); }
});
document.addEventListener("change", e => {
  if (e.target.id !== "importFile") return;
  const f = e.target.files?.[0]; if (!f) return;
  f.text().then(txt => { replaceAll(JSON.parse(txt)); toast(t("imported")); render(); })
    .catch(() => toast(t("import_error")));
  e.target.value = "";
});

/* ===== Timer-Schleife ===== */
onDriveChange(() => { if (!W.active || location.hash !== "#run") render(); });
onWorkoutChange(kind => { if (kind === "finish") go("finish"); else render(); });
setInterval(() => {
  if (!W.active) return;
  if (tick()) { if (W.active) render(); return; }
  const clk = document.getElementById("clk"), arc = document.getElementById("ringArc"), el = document.getElementById("elapsed");
  if (clk && W.running) clk.textContent = fmtClock(W.left);
  if (arc && W.running) arc.setAttribute("stroke-dashoffset", RING_C * (1 - W.left / W.total));
  const tb = document.getElementById("tbar");
  if (tb && W.running && W.total) tb.style.width = (100 * (1 - W.left / W.total)).toFixed(1) + "%";
  if (el) el.textContent = fmtClock((Date.now() - W.start) / 1000);
  const sg = document.getElementById("segCur");
  if (sg && W.running) sg.style.width = (segFrac() * 100).toFixed(1) + "%";
}, 100);

/* ===== Start ===== */
restoreLive(); restoreRun(); setLang(D.settings.lang); readLink();
render();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
