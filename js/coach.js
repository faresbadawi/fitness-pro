// KI-Coach: Fragen beantworten → Plan. Mit Groq-Schlüssel (groq.com) plant ein offenes Sprachmodell bei Groq, sonst ein eigener Planer nach festen Regeln.
// Der Schlüssel liegt nur auf diesem Gerät (eigener Speicher, nicht in der Sicherung).
import { D, EX, save, uid, itemFromEx, DAY } from "./store.js";
import { EXERCISES } from "./data/exercises.js";
import { PLANS } from "./plans.js";
import { lang } from "./i18n.js";

const AIKEY = "fitnesspro.ai";
export const AI = (() => { try { return JSON.parse(localStorage.getItem(AIKEY)) || {}; } catch (e) { return {}; } })();
export const saveAI = () => { try { localStorage.setItem(AIKEY, JSON.stringify(AI)); } catch (e) { /* voll */ } };
// Früher war hier xAI (Grok) eingebaut: alte Schlüssel und Modelle verwerfen
if (AI.prov !== "groq") { if (/^xai-/.test(AI.key || "")) delete AI.key; delete AI.model; delete AI.models; AI.prov = "groq"; try { localStorage.setItem(AIKEY, JSON.stringify(AI)); } catch (e) { /* voll */ } }
export const hasAI = () => !!AI.key;

/* ===== Fragen ===== */
export const QUESTIONS = [
  { k: "goal", opts: ["muscle", "strength", "lose", "fit", "power"] },
  { k: "days", opts: [2, 3, 4, 5, 6] },
  { k: "min", opts: [20, 30, 45, 60, 75] },
  { k: "eq", multi: true, opts: ["body", "db", "bb", "bench", "band", "bar", "kb", "vest", "cable", "mach"] },
  { k: "lvl", opts: ["beg", "int", "adv"] },
  { k: "focus", multi: true, opts: ["full", "legs", "chest", "back", "shoulders", "arms", "core", "cardio"] },
  { k: "limits", multi: true, opts: ["none", "knee", "lowback", "shoulder", "nojump"] },
  { k: "note", free: true }
];
export function newCoach() {
  const p = D.profile;
  return { step: 0, a: { goal: p.goal || "muscle", days: 3, min: 45, eq: p.eq.filter(q => QUESTIONS[3].opts.includes(q) || q === "body"), lvl: p.lvl || "int", focus: ["full"], limits: ["none"], note: "" },
    plan: null, say: "", ask: null, sel: [], busy: false, err: "", msgs: [], src: "" };
}

/* ===== Übungen einordnen ===== */
const RX = {
  squat: /squat|lunge|leg press|step-up|split|hack/i,
  hinge: /deadlift|good morning|hip thrust|bridge|swing|pull.?through|hyperext|back extension|leg curl/i,
  hpush: /bench press|push-up|push up|chest press|floor press|fly|svend/i,
  vpush: /shoulder press|overhead press|military|arnold|push press|pike|handstand/i,
  hpull: /row/i,
  vpull: /pull-up|pull up|chin-up|pulldown|pullover/i,
  bi: /curl/i,
  tri: /triceps|tricep|kickback|pushdown|skull|extension|french|dip/i,
  side: /lateral raise|rear|face pull|reverse fly|y-raise|upright row|front raise|external rotation/i,
  calf: /calf/i,
  core: /./
};
const LIMIT_RX = {
  knee: /jump|pistol|sissy|hop|skater|burpee|box/i,
  lowback: /deadlift|good morning|jump|bent over|pendlay|clean|snatch|swing/i,
  shoulder: /overhead|military|handstand|dip|upright|snatch|jerk|behind|muscle up/i,
  nojump: /jump|hop|burpee|skater|plyo|clap|scissor|astride|star|sprint|wind/i
};
function slotOf(e) {
  const n = e.name.en;
  if (e.mu === "core") return "core";
  if (RX.calf.test(n)) return "calf";
  if (/leg curl/i.test(n)) return "hinge";
  if (e.mu === "arms") return RX.bi.test(n) ? "bi" : "tri";
  for (const k of ["squat", "hinge", "vpull", "hpull", "vpush", "side", "hpush", "tri", "bi"]) if (RX[k].test(n)) return k;
  return { legs: "squat", chest: "hpush", back: "hpull", shoulders: "side" }[e.mu] || "core";
}
// Beliebtheit: wie oft eine Übung in den Vorlagen vorkommt
const POP = {};
for (const p of PLANS) for (const w of p.workouts) for (const m of w.main) POP[m.id] = (POP[m.id] || 0) + 1;

function pool(a) {
  const eq = new Set([...a.eq, "body"]);
  const lim = a.limits.filter(l => l !== "none");
  return EXERCISES.filter(e => e.eq.every(q => eq.has(q)) && !lim.some(l => LIMIT_RX[l].test(e.name.en)));
}

/* ===== Eigener Planer ===== */
const SPLITS = {
  2: [["full", "A"], ["full", "B"]],
  3: [["full", "A"], ["full", "B"], ["full", "C"]],
  4: [["upper", "A"], ["lower", "A"], ["upper", "B"], ["lower", "B"]],
  5: [["push", "A"], ["pull", "A"], ["legs", "A"], ["upper", "B"], ["lower", "B"]],
  6: [["push", "A"], ["pull", "A"], ["legs", "A"], ["push", "B"], ["pull", "B"], ["legs", "B"]]
};
const DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const SLOTS = {
  full: ["squat", "hpush", "hpull", "hinge", "vpush", "vpull", "core", "side", "bi", "tri"],
  upper: ["hpush", "hpull", "vpush", "vpull", "side", "bi", "tri", "core"],
  lower: ["squat", "hinge", "squat", "calf", "core", "hinge", "core"],
  push: ["hpush", "vpush", "hpush", "side", "tri", "tri", "core"],
  pull: ["vpull", "hpull", "hpull", "side", "bi", "bi", "core"],
  legs: ["squat", "hinge", "squat", "calf", "hinge", "core", "core"]
};
const FOCUS_SLOT = { legs: "squat", chest: "hpush", back: "hpull", shoulders: "side", arms: "bi", core: "core" };
export const NAMES = {
  full: { de: "Ganzkörper", en: "Full body", ar: "الجسم كامل", tr: "Tüm vücut" },
  upper: { de: "Oberkörper", en: "Upper body", ar: "الجزء العلوي", tr: "Üst vücut" },
  lower: { de: "Beine & Po", en: "Legs & glutes", ar: "الساقان والمؤخرة", tr: "Bacak ve kalça" },
  push: { de: "Drücken", en: "Push", ar: "دفع", tr: "İtme" },
  pull: { de: "Ziehen", en: "Pull", ar: "سحب", tr: "Çekme" },
  legs: { de: "Beine", en: "Legs", ar: "الساقان", tr: "Bacaklar" }
};
const DOSE = { strength: [4, 5, 0, 150], muscle: [3, 10, 0, 75], lose: [3, 12, 0, 45], fit: [3, 12, 0, 60], power: [4, 5, 0, 120] };

export function localPlan(a) {
  const P = pool(a), L = lang();
  const strength = P.filter(e => e.cat === "strength" || (e.cat === "power" && a.goal === "power"));
  const bySlot = {};
  for (const e of strength) (bySlot[slotOf(e)] = bySlot[slotOf(e)] || []).push(e);
  const score = e => (POP[e.id] || 0) * 3 + (e.def.w ? 1 : 0) + (a.lvl === "beg" && /single|one arm|one leg|archer|pistol|handstand|muscle/i.test(e.name.en) ? -6 : 0)
    + (a.goal === "power" && e.cat === "power" ? 4 : 0);
  for (const k in bySlot) bySlot[k].sort((x, y) => score(y) - score(x));
  const n = { 20: 3, 30: 4, 45: 6, 60: 7, 75: 8 }[a.min] || 6;
  const [sets, reps, , rest] = DOSE[a.goal] || DOSE.muscle;
  const split = SPLITS[a.days] || SPLITS[3];
  const used = new Set(), workouts = [];
  const warm = P.filter(e => e.cat === "warmup" && !(a.limits.includes("nojump") && LIMIT_RX.nojump.test(e.name.en)));
  const cool = P.filter(e => e.cat === "stretch");
  split.forEach(([type, v], wi) => {
    let slots = SLOTS[type].slice();
    for (const f of a.focus) if (FOCUS_SLOT[f] && slots.includes(FOCUS_SLOT[f])) slots.splice(1, 0, FOCUS_SLOT[f]);
    const main = [], here = new Set();
    for (const s of slots) {
      if (main.length >= n) break;
      const list = bySlot[s] || [];
      const pick = list.find(e => !here.has(e.id) && !used.has(e.id)) || list.find(e => !here.has(e.id));
      if (!pick) continue;
      here.add(pick.id); used.add(pick.id);
      main.push({ ex: pick.id, sets: Math.max(2, sets - (a.lvl === "beg" ? 1 : 0)), reps: pick.def.mode === "time" ? 0 : reps, sec: pick.def.mode === "time" ? pick.def.t : 0, rest });
    }
    if (a.focus.includes("cardio") || a.goal === "lose") {
      const c = P.find(e => e.mu === "full" && e.cat !== "stretch" && e.cat !== "warmup" && !here.has(e.id) && /bike|treadmill|rope|burpee|mountain|bear|climber|run/i.test(e.name.en));
      if (c) main.push({ ex: c.id, sets: 3, reps: 0, sec: 45, rest: 30 });
    }
    const rot = (arr, k) => arr.length ? [0, 1].map(j => arr[(wi * 2 + j + k) % arr.length].id) : [];
    workouts.push({ name: `${NAMES[type][L] || NAMES[type].en} ${v}`, day: (DAYS[a.days] || DAYS[3])[wi], warm: rot(warm, 0), main, cool: rot(cool, 3) });
  });
  const goalName = { de: "Mein Coach-Plan", en: "My coach plan", ar: "خطة المدرب", tr: "Koç planım" };
  return { name: goalName[L] || goalName.en, workouts };
}

/* ===== Plan prüfen und übernehmen ===== */
export function cleanPlan(p) {
  if (!p || !Array.isArray(p.workouts)) return null;
  const ok = id => !!EX[id];
  const workouts = p.workouts.slice(0, 7).map((w, i) => ({
    name: String(w.name || `Training ${i + 1}`).slice(0, 40),
    day: Number.isInteger(w.day) && w.day >= 0 && w.day <= 6 ? w.day : null,
    warm: (w.warm || []).filter(ok).slice(0, 4),
    cool: (w.cool || []).filter(ok).slice(0, 4),
    main: (w.main || []).filter(m => m && ok(m.ex)).slice(0, 12).map(m => ({
      ex: m.ex, sets: clamp(m.sets, 1, 10, 3), reps: clamp(m.reps, 0, 100, 10), sec: clamp(m.sec, 0, 600, 0), rest: clamp(m.rest, 0, 300, 60)
    }))
  })).filter(w => w.main.length);
  return workouts.length ? { name: String(p.name || "Plan").slice(0, 40), workouts } : null;
}
const clamp = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };

export function adoptPlan(plan) {
  const inst = uid();
  const created = plan.workouts.map(w => {
    const items = [...w.warm.map(id => itemFromEx(id, "warm")), ...w.main.map(m => {
      const it = itemFromEx(m.ex, "main");
      it.sets = m.sets; it.rest = m.rest;
      if (m.sec) { it.mode = "time"; it.t = m.sec; } else if (m.reps) { it.mode = "reps"; it.reps = m.reps; }
      return it;
    }), ...w.cool.map(id => itemFromEx(id, "cool"))];
    return { id: uid(), plan: inst, groupName: plan.name, name: w.name, renamed: true, days: w.day === null ? [] : [w.day], items };
  });
  D.programs.push(...created); save();
  return created;
}

/* ===== Trainingsverlauf kurz zusammengefasst (für Analyse) ===== */
export function historySummary() {
  const since = Date.now() - 28 * DAY, hs = D.history.filter(h => h.end >= since);
  const mu = {}, ex = {};
  for (const h of hs) for (const s of h.sets) { const e = EX[s.ex]; if (!e) continue; mu[e.mu] = (mu[e.mu] || 0) + 1; ex[s.ex] = Math.max(ex[s.ex] || 0, s.w ? s.kg : s.reps); }
  return {
    last28days: { workouts: hs.length, minutes: Math.round(hs.reduce((a, h) => a + h.dur, 0) / 6e4), setsPerMuscle: mu },
    best: Object.entries(ex).slice(0, 15).map(([id, v]) => `${EX[id].name.en}: ${v}`),
    runs: hs.filter(h => h.kind === "run").map(h => ({ km: +(h.run.m / 1000).toFixed(1), min: Math.round(h.dur / 6e4) })), totalWorkouts: D.history.length, bodyweightKg: D.profile.bw, heightCm: D.profile.height
  };
}

/* ===== Groq (groq.com, OpenAI-kompatibel, auch direkt aus dem Browser erreichbar) ===== */
const API = "https://api.groq.com/openai/v1";
// Bevorzugte Modelle: gut in Deutsch/Arabisch/Türkisch und zuverlässig mit JSON
const PREF = ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "moonshotai/kimi-k2", "meta-llama/llama-4-maverick", "qwen/qwen3-32b", "openai/gpt-oss-20b", "meta-llama/llama-4-scout", "llama-3.1-8b-instant"];
export async function loadModels() {
  const r = await fetch(API + "/models", { headers: { Authorization: "Bearer " + AI.key } });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "key" : "net");
  const ids = (await r.json()).data.filter(m => m.active !== false).map(m => m.id)
    .filter(id => !/whisper|tts|guard|playai|orpheus|compound|embed|vision|safeguard/i.test(id));
  const rank = id => { const k = PREF.findIndex(p => id.startsWith(p)); return k < 0 ? 99 : k; };
  ids.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  AI.models = ids; if (!AI.model || !ids.includes(AI.model)) AI.model = ids[0];
  saveAI(); return ids;
}
const LANGNAME = { de: "Deutsch", en: "English", ar: "العربية", tr: "Türkçe" };
// Höchstens ~240 Übungen schicken: alle Aufwärm-/Dehnübungen gekürzt, Kraft gleichmäßig über Muskelgruppen
function catalog(a) {
  const P = pool(a); if (P.length <= 240) return P;
  const out = [], per = {};
  const cap = e => e.cat === "warmup" || e.cat === "stretch" ? 14 : 34;
  for (const e of P) { const k = e.cat === "warmup" || e.cat === "stretch" ? e.cat : e.mu; per[k] = (per[k] || 0) + 1; if (per[k] <= cap(e)) out.push(e); }
  return out;
}
function systemPrompt(a) {
  const L = lang();
  const cat = catalog(a).map(e => `${e.id}|${e.name.en}|${e.cat[0]}|${e.mu}|${e.eq.join("+")}`).join("\n");
  return `You are the personal training coach inside the app "Fitness Pro". Always answer in ${LANGNAME[L]}.
Reply with ONE JSON object only, no markdown:
{"say": "short friendly text for the user (max 3 sentences)",
 "ask": null or {"q": "one question", "options": ["2-6 short answers"], "multi": false},
 "plan": null or {"name": "...", "workouts": [{"name": "...", "day": 0-6 (0=Monday), "warm": ["id",...], "main": [{"ex": "id", "sets": 3, "reps": 10, "sec": 0, "rest": 60}], "cool": ["id",...]}]}}
Rules: use ONLY exercise ids from the catalog below. For timed exercises set reps 0 and sec > 0. Fit each workout into the user's minutes.
Respect injuries/limits. Ask at most 2 follow-up questions in total, only if really needed; otherwise return the plan right away.
When the user asks for analysis, put it in "say" and give a concrete suggestion.
Exercise names in the catalog are English; write the plan and workout names in ${LANGNAME[L]}.
Catalog (id|name|category w=warm-up s=stretch t=strength p=power|muscle group|equipment):
${cat}`;
}
export async function askAI(c, userText) {
  if (!AI.model) await loadModels();
  const ctx = { answers: c.a, profile: { bodyweightKg: D.profile.bw, heightCm: D.profile.height, level: D.profile.lvl }, history: historySummary(), currentPlan: c.plan };
  if (!c.msgs.length) c.msgs.push({ role: "user", content: `My answers and data: ${JSON.stringify(ctx)}\n${userText || "Create my plan."}` });
  else c.msgs.push({ role: "user", content: (c.plan ? `Current plan: ${JSON.stringify(c.plan)}\n` : "") + userText });
  const body = { model: AI.model, temperature: 0.4, messages: [{ role: "system", content: systemPrompt(c.a) }, ...c.msgs.slice(-12)], response_format: { type: "json_object" } };
  let r = await fetch(API + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + AI.key }, body: JSON.stringify(body) });
  if (r.status === 400) { delete body.response_format; r = await fetch(API + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + AI.key }, body: JSON.stringify(body) }); }
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "key" : r.status === 429 || r.status === 413 ? "limit" : "net");
  const txt = (await r.json()).choices?.[0]?.message?.content || "";
  c.msgs.push({ role: "assistant", content: txt });
  let j; try { j = JSON.parse(txt); } catch (e) { const m = txt.match(/\{[\s\S]*\}/); j = m ? JSON.parse(m[0]) : { say: txt }; }
  return { say: String(j.say || ""), ask: j.ask && j.ask.q && Array.isArray(j.ask.options) ? { q: String(j.ask.q), options: j.ask.options.slice(0, 6).map(String), multi: !!j.ask.multi } : null, plan: cleanPlan(j.plan) };
}
