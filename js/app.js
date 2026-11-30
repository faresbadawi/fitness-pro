// Start der App: Navigation (über #hash), Klicks, Eingaben, Timer-Schleife
import { D, EX, save, uid, PRESETS, TEMPLATES, tplFits, programFromTemplate, itemFromEx, replaceAll, resetAll, canDo } from "./store.js";
import { EXERCISES } from "./data/exercises.js";
import { setLang, t, tt } from "./i18n.js";
import { snd, buzz, unlockAudio } from "./sound.js";
import { views, U, libGrid, pickRows, filterEx, todaysProgram, progName, RING_C } from "./views.js";
import { W, startWorkout, setDone, nextSet, toggleClock, adjustRest, applySuggestion, adjust, finish, discard, tick, setFeel, restoreLive, onWorkoutChange } from "./workout.js";
import { toast, fmtClock } from "./ui.js";

const app = document.getElementById("app");
let lastRoute = "";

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
}

function render() {
  applyLook();
  let r = route();
  if (!D.profile.onboarded && !r.v.startsWith("ob")) r = { v: "ob1", arg: "", full: "ob1" };
  if (r.v === "run" && !W.active) r = { v: "home", arg: "", full: "home" };
  const same = r.full === lastRoute;
  const sc = app.querySelector(".scroll, .run, .ob, .done-wrap");
  const keep = same && sc ? sc.scrollTop : 0;
  const focusId = same ? document.activeElement?.id : null;
  app.innerHTML = views[r.v](r.arg);
  const sc2 = app.querySelector(".scroll, .run, .ob, .done-wrap");
  if (sc2) sc2.scrollTop = keep;
  if (focusId) { const el = document.getElementById(focusId); if (el && el.tagName === "INPUT") { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) { /* type=search */ } } }
  if (!same) U.confirm = null;
  lastRoute = r.full;
}
window.addEventListener("hashchange", () => { U.confirm = null; render(); });

/* ===== Hilfen ===== */
const curProg = () => { const r = route(); return D.programs.find(p => p.id === (r.v === "edit" ? r.arg : r.arg.split("/")[0])); };
function addItem(p, ex, b) {
  const order = { warm: 0, main: 1, cool: 2 };
  let at = p.items.length;
  for (let k = p.items.length - 1; k >= 0; k--) { if (order[p.items[k].b] <= order[b]) { at = k + 1; break; } if (k === 0) at = 0; }
  p.items.splice(at, 0, itemFromEx(ex, b));
}
function parseStep(v) {
  const neg = v.startsWith("-"), parts = v.replace(/^-/, "").split("|");
  const step = parseFloat(parts.pop()) * (neg ? -1 : 1);
  return { parts, step };
}
function firstPrograms() {
  const eq = D.profile.eq, list = [];
  const pick = k => TEMPLATES.find(x => x.key === k);
  if (eq.includes("mach") && eq.includes("cable")) list.push(pick("upper_gym"), pick("legs"));
  else if (eq.includes("db")) list.push(pick("full_db"));
  else if (eq.includes("kb")) list.push(pick("kb"));
  else if (eq.includes("band")) list.push(pick("band"));
  else list.push(pick("full_body"));
  list.push(pick("warm5"));
  D.programs = list.filter(Boolean).map(x => programFromTemplate(x, tt("pg", x.key)));
  D.programs[0].days = list.length > 2 ? [0, 3] : [0, 2, 4];
  if (list.length > 2) D.programs[1].days = [1, 4];
}
function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ===== Klicks ===== */
const SEL = "[data-go],[data-back],[data-act],[data-lang],[data-preset],[data-eq],[data-goal],[data-lvl],[data-pf],[data-st],[data-cur],[data-bw],[data-start],[data-tpl],[data-day],[data-mode],[data-w],[data-mv],[data-rm],[data-pickadd],[data-addto],[data-ex],[data-cat],[data-mu],[data-pickcat],[data-range],[data-feel],[data-tog],[data-set],[data-radj]";
document.addEventListener("pointerdown", unlockAudio, { capture: true });
document.addEventListener("click", e => {
  const el = e.target.closest(SEL);
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.tog !== undefined || d.w !== undefined) snd.toggle();
  else if (!["setDone", "skipRest", "finishOnboarding"].includes(d.act)) snd.tap();
  buzz(8);
  const p = curProg();
  let rerender = true;

  if (d.go !== undefined) { go(d.go); return; }
  if (d.back !== undefined) { if (d.back === "back") history.length > 1 ? history.back() : go("library"); else go(d.back); return; }

  if (d.lang) { D.settings.lang = d.lang; }
  else if (d.preset) { D.profile.preset = d.preset; D.profile.eq = PRESETS[d.preset].slice(); }
  else if (d.eq) { const q = D.profile.eq; D.profile.eq = q.includes(d.eq) ? q.filter(x => x !== d.eq) : [...q, d.eq]; D.profile.preset = "custom"; }
  else if (d.goal) D.profile.goal = d.goal;
  else if (d.lvl) D.profile.lvl = d.lvl;
  else if (d.pf) { const { parts, step } = parseStep(d.pf); const k = parts[0]; D.profile[k] = Math.max(k === "bw" ? 20 : 100, Math.min(k === "bw" ? 300 : 250, +(D.profile[k] + step).toFixed(1))); }
  else if (d.bw) { const { step } = parseStep(d.bw); D.profile.bw = Math.max(20, +(D.profile.bw + step).toFixed(1)); }
  else if (d.st && p) { const { parts, step } = parseStep(d.st); const x = p.items[+parts[0]], k = parts[1]; x[k] = Math.max(k === "sets" ? 1 : 0, +(x[k] + step).toFixed(1)); }
  else if (d.cur) { const { parts, step } = parseStep(d.cur); adjust(parts[0], step); }
  else if (d.start) {
    const prog = D.programs.find(x => x.id === d.start);
    if (prog && (W.active || startWorkout(prog))) { go("run"); return; }
  }
  else if (d.tpl) {
    const x = TEMPLATES.find(y => y.key === d.tpl);
    const np = programFromTemplate(x, tt("pg", x.key)); D.programs.push(np); save(); toast(t("template_added")); go("edit/" + np.id); return;
  }
  else if (d.day && p) { const k = +d.day; p.days = (p.days || []).includes(k) ? p.days.filter(x => x !== k) : [...(p.days || []), k].sort(); }
  else if (d.mode && p) { const [i, m] = d.mode.split("|"); p.items[i].mode = m; }
  else if (d.w !== undefined && p) { const x = p.items[+d.w]; x.w = !x.w; if (x.w && !x.kg) x.kg = 10; }
  else if (d.mv && p) { const [i, s] = d.mv.split("|").map(Number); const j = i + s; if (j >= 0 && j < p.items.length) {
      // Innerhalb eines Blocks tauschen; an der Blockgrenze wechselt die Übung in den Nachbarblock
      if (p.items[j].b !== p.items[i].b) p.items[i].b = p.items[j].b;
      else [p.items[i], p.items[j]] = [p.items[j], p.items[i]];
    } }
  else if (d.rm && p) p.items.splice(+d.rm, 1);
  else if (d.pickadd) { const [pid, b, ex] = d.pickadd.split("|"); const pp = D.programs.find(x => x.id === pid); if (pp) { addItem(pp, ex, b); save(); toast(t("added")); go("edit/" + pid); } return; }
  else if (d.addto) { const [pid, ex] = d.addto.split("|"); const pp = D.programs.find(x => x.id === pid); if (pp) { addItem(pp, ex, EX[ex].cat === "warmup" ? "warm" : EX[ex].cat === "stretch" ? "cool" : "main"); save(); toast(t("added")); go("ex/" + ex); } return; }
  else if (d.ex && !d.act) { go("ex/" + d.ex); return; }
  else if (d.cat) U.cat = d.cat;
  else if (d.mu) U.mu = d.mu;
  else if (d.pickcat) U.pickCat = d.pickcat;
  else if (d.range) U.range = +d.range;
  else if (d.feel) setFeel(d.feel);
  else if (d.tog) D.settings[d.tog] = !D.settings[d.tog];
  else if (d.set) { const [k, v] = d.set.split("|"); D.settings[k] = v; }
  else if (d.radj) adjustRest(+d.radj);
  else if (d.act) rerender = action(d.act, el, p) !== false;
  save();
  if (rerender) render();
});

function action(a, el, p) {
  switch (a) {
    case "finishOnboarding":
      D.profile.onboarded = true; firstPrograms(); D.bwLog.push({ d: Date.now(), kg: D.profile.bw }); save(); snd.done(); go("obdone"); return false;
    case "quickstart": {
      if (W.active) { go("run"); return false; }
      const tp = todaysProgram();
      if (tp && startWorkout(tp)) go("run"); else go("programs");
      return false;
    }
    case "newProgram": case "newProgramWith": {
      const np = { id: uid(), name: tt("pg", "mine") + " " + (D.programs.length + 1), renamed: true, days: [], items: [] };
      if (el.dataset.ex) addItem(np, el.dataset.ex, "main");
      D.programs.push(np); save(); go("edit/" + np.id); return false;
    }
    case "suggestWarm": {
      if (!p) return;
      const mus = new Set(p.items.filter(x => x.b === "main").map(x => EX[x.ex].mu));
      const have = new Set(p.items.map(x => x.ex));
      const warm = EXERCISES.filter(e => e.cat === "warmup" && canDo(e) && !have.has(e.id));
      const score = e => (mus.has("legs") && /squat|knee|lunge|skater/i.test(e.name.en) ? 2 : 0) + (["chest", "shoulders", "arms", "back"].some(m => mus.has(m)) && /chest|inch|climb|jack|star/i.test(e.name.en) ? 2 : 0) + (/jack|star|climb/i.test(e.name.en) ? 1 : 0);
      warm.sort((a, b) => score(b) - score(a)).slice(0, 3).forEach(e => addItem(p, e.id, "warm"));
      toast(t("added")); return;
    }
    case "deleteProgram":
      if (U.confirm !== "del") { U.confirm = "del"; return; }
      D.programs = D.programs.filter(x => x !== p); U.confirm = null; save(); toast(t("deleted")); go("programs"); return false;
    case "saveProgram": save(); toast(t("saved")); go("programs"); return false;
    case "eqOnly": U.eqOnly = !U.eqOnly; return;
    case "setDone": setDone(); return;
    case "clock": toggleClock(); return;
    case "skipRest": nextSet(); return;
    case "applySugg": applySuggestion(); return;
    case "endWorkout":
      if (U.confirm !== "end") { U.confirm = "end"; return; }
      U.confirm = null; finish(); if (!W.result || !W.result.sets) { go("home"); return false; } return false;
    case "addBw": D.bwLog.push({ d: Date.now(), kg: D.profile.bw }); toast(t("saved")); return;
    case "export": download(`fitness-pro-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(D, null, 1)); return false;
    case "reset":
      if (U.confirm !== "reset") { U.confirm = "reset"; return; }
      resetAll(); discard(); U.confirm = null; go("ob1"); return false;
  }
}

/* ===== Eingaben ===== */
document.addEventListener("input", e => {
  const el = e.target, k = el.dataset?.input; if (!k) return;
  if (k === "name") { D.profile.name = el.value.slice(0, 30); save(); }
  else if (k === "pgname") { const p = curProg(); if (p) { p.name = el.value.slice(0, 40); p.renamed = true; save(); } }
  else if (k === "libq") { U.q = el.value; const box = document.getElementById("libList"); if (box) box.innerHTML = libGrid(); }
  else if (k === "pickq") { U.pickQ = el.value; const [pid, b] = route().arg.split("/"); const box = document.getElementById("pickList"); if (box) box.innerHTML = pickRows(filterEx({ cat: U.pickCat, q: U.pickQ, eqOnly: true, mu: "all" }), pid, b); }
});
document.addEventListener("change", e => {
  if (e.target.id !== "importFile") return;
  const f = e.target.files?.[0]; if (!f) return;
  f.text().then(txt => { replaceAll(JSON.parse(txt)); toast(t("imported")); render(); })
    .catch(() => toast(t("import_error")));
  e.target.value = "";
});

/* ===== Timer-Schleife ===== */
onWorkoutChange(kind => { if (kind === "finish") go("finish"); else render(); });
setInterval(() => {
  if (!W.active) return;
  if (tick()) { if (W.active) render(); return; }
  const clk = document.getElementById("clk"), arc = document.getElementById("ringArc"), el = document.getElementById("elapsed");
  if (clk && W.running) clk.textContent = fmtClock(W.left);
  if (arc && W.running) arc.setAttribute("stroke-dashoffset", RING_C * (1 - W.left / W.total));
  if (el) el.textContent = fmtClock((Date.now() - W.start) / 1000);
}, 100);

/* ===== Start ===== */
restoreLive();
render();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
