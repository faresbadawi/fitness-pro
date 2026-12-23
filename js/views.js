// Alle Bildschirme (Version 2: neues Design). Jede Funktion gibt HTML zurück;
// Klicks laufen über data-Attribute (siehe app.js). Nichts scrollt seitlich: Chips umbrechen, Filter liegen im Pop-up.
import { D, EX, ALL_EQ, canDo, exerciseSessions, personalBest, setScore, startOfWeek, DAY, planByKey, planEquipment, planFits, maxFor, estimatedMax, kgFor, KEY_LIFTS, epley, round25 } from "./store.js";
import { PLANS } from "./plans.js";
import { EXERCISES } from "./data/exercises.js";
import { t, tt, lang, muscle, L, LANG_LIST } from "./i18n.js";
import { W, cur, doneSets, nextPos, groupOf } from "./workout.js";
import { SOUND_PACKS } from "./sound.js";
import { bodyForExercise, bodyForItems } from "./body.js";
import { QUESTIONS, newCoach, hasAI, AI, NAMES } from "./coach.js";
import { R, GOALS, fmtGoal, runs, fmtKm, fmtTime, fmtPace, planNow, planNext, ranToday } from "./run.js";
import { runStats, openDuels, duelRow, duelSheet, who, duelTxt, sessName, sessPos, planTitle } from "./runviews.js";
import { brokenBy } from "./runplan.js";
import { DRIVE, driveReady, driveOn, hasToken, state as DS } from "./drive.js";
import { ic, esc, exName, gif, thumb, fmtClock, fmtNum, fmtKg, fmtDur, fmtDate, lineChart, barChart, confetti } from "./ui.js";

// Zustand der Oberfläche
export const U = { cat: "all", mu: "all", eqOnly: true, eqF: "all", q: "", range: 0, ask: null, pickAll: null, pickQ: "", pickCat: "all",
  calcKg: 60, calcReps: 5, goalF: "all", sheet: null, ptab: "mine", open: null, rpDays: [1, 3, 6] };

/* ===== Namen von Programmen ===== */
const workoutOf = p => planByKey(p.planKey)?.workouts.find(w => w.key === p.wkey);
export const progName = p => (!p.planKey || p.renamed) ? (p.name || t("mine")) : L(workoutOf(p)?.name) || L(planByKey(p.planKey)?.name);
export const planName = p => p.planKey ? L(planByKey(p.planKey)?.name) : (p.groupName || "");
export function fullName(p) {
  if (!p.planKey || p.renamed) return progName(p);
  const pl = planByKey(p.planKey);
  return pl && pl.workouts.length > 1 ? `${L(pl.name)} · ${progName(p)}` : progName(p);
}
const n = v => `<span class="num">${v}</span>`;
const todayIdx = () => (new Date().getDay() + 6) % 7;
const kgStep = id => ["db", "kb"].includes(EX[id].eq[0]) ? 1 : 2.5;

// Muskel-Figur für mehrere Übungen; Aufwärmen und Dehnen zählen nicht mit, außer es gibt nichts anderes
function bodyCard(items) {
  const main = items.filter(x => EX[x.ex] && ["strength", "power"].includes(EX[x.ex].cat));
  const fig = bodyForItems(main.length ? main : items);
  return fig ? `<div class="card bd-card"><small class="eyebrow">${t("bd_title")}</small>${fig}</div>` : "";
}

/* ===== Grundbausteine ===== */
const tabbar = active => `<nav class="tabbar" aria-label="Menü">
  ${[["home", "flame", "nav_home"], ["programs", "list", "nav_programs"], null, ["library", "dumbbell", "nav_library"], ["progress", "chart", "nav_progress"]]
    .map(x => x ? `<button class="tab ${active === x[0] ? "on" : ""}" data-go="${x[0]}" ${active === x[0] ? 'aria-current="page"' : ""}><i class="tab-bar"></i>${ic(x[1])}<span class="tab-l">${t(x[2])}</span></button>`
      : `<button class="tab tab-go" data-act="quickstart" aria-label="${t(W.active || R.phase === "live" ? "resume" : "start")}"><span class="go-dot">${ic("play")}</span><span class="tab-l">${t(W.active || R.phase === "live" ? "resume" : "start")}</span></button>`).join("")}
</nav>`;
export const page = (body, tab, cls = "") => `<div class="page ${cls}"><div class="wrap">${body}</div></div>${tab ? tabbar(tab) : ""}`;
export const head = (title, back, right = "") => `<header class="hdr">${back ? `<button class="ib" data-back="${back}" aria-label="Zurück">${ic("back", "flip")}</button>` : ""}<h1>${title}</h1>${right}</header>`;
export const sec = (title, right = "") => `<div class="sec"><h2>${title}</h2>${right}</div>`;
export const stepper = (attr, val, step, label, cls = "") =>
  `<div class="stp ${cls}">${label ? `<small>${label}</small>` : ""}<div class="stp-in"><button data-${attr}="-${step}" data-hold aria-label="−">${ic("minus")}</button><button class="kp-val num" style="--l:${Math.max(2, fmtNum(val, 1).length)}" data-kp="${attr}|${step.split("|").slice(0, -1).join("|") || attr}|${esc(label)}">${fmtNum(val, 1)}</button><button data-${attr}="${step}" data-hold aria-label="+">${ic("plus")}</button></div></div>`;
const liveBanner = () => R.phase === "live" ? `<button class="live" data-go="laufen"><span class="live-dot"></span><span>${t("run_live")}</span>${ic("chev", "flip")}</button>` : W.active ? `<button class="live" data-go="run"><span class="live-dot"></span><span>${t("live")}</span>${ic("chev", "flip")}</button>` : "";
const media = (id, cls = "") => `<div class="media ${cls}">${gif(id)}</div>`;

/* ======================= Einrichtung ======================= */
const dots = k => `<div class="ob-dots">${[1, 2, 3, 4].map(i => `<i class="${i <= k ? "on" : ""}"></i>`).join("")}</div>`;
const obFoot = next => D.profile.onboarded
  ? `<div class="ob-foot"><button class="btn primary lg" data-back="settings">${t("save")}</button></div>`
  : `<div class="ob-foot"><button class="btn primary lg" data-go="${next}">${t("cont")}</button></div>`;
const coachInput = c => `<div class="coach-in"><input class="inp" id="coachMsg" data-input="coachmsg" placeholder="${t("refine_ph")}" value="${esc(c.draft || "")}" maxlength="300" enterkeyhint="send">
  <button class="btn go" data-act="coachSend" aria-label="${t("send")}">${ic("send")}</button></div>`;
const optBtn = (on, attr, icon, title, sub = "") => `<button class="opt ${on ? "on" : ""}" ${attr}><span class="opt-ic">${ic(icon)}</span><span class="grow">${title}${sub ? `<small>${sub}</small>` : ""}</span>${on ? `<span class="opt-ck">${ic("check")}</span>` : ""}</button>`;

export const views = {

  /* ===== KI-Coach ===== */
  coach() {
    const c = U.coach || (U.coach = newCoach()), a = c.a;
    const top = `<header class="hdr">${c.step > 0 && !c.plan && !c.busy ? `<button class="ib" data-cstep="${c.step - 1}" aria-label="${t("back")}">${ic("back", "flip")}</button>` : `<button class="ib" data-back="home" aria-label="${t("back")}">${ic("back", "flip")}</button>`}
      <h1>${ic("spark")} ${t("coach")}</h1>${c.step > 0 || c.plan ? `<button class="ib" data-act="coachReset" aria-label="${t("again")}">${ic("refresh")}</button>` : ""}</header>`;
    const badge = `<div class="ai-badge ${hasAI() ? "on" : ""}">${ic("spark")} ${hasAI() ? t("with_grok") : t("without_ai")}${hasAI() ? "" : ` · <a data-act="aiOpen">${t("ai_connect")}</a>`}</div>`;
    let body;
    if (c.busy) body = `<div class="coach-busy"><div class="spin"></div><p>${t("thinking")}</p></div>`;
    else if (c.ask && !c.plan) {
      body = `${c.say ? `<div class="bubble">${esc(c.say)}</div>` : ""}<h2 class="disp cq">${esc(c.ask.q)}</h2>
        <div class="opts">${c.ask.options.map((o, i) => `<button class="opt ${c.sel.includes(i) ? "on" : ""}" data-cask="${i}"><span class="grow">${esc(o)}</span>${c.sel.includes(i) ? `<span class="opt-ck">${ic("check")}</span>` : ""}</button>`).join("")}</div>
        ${c.ask.multi ? `<button class="btn go lg" data-act="coachAnswer" ${c.sel.length ? "" : "disabled"}>${t("cont")}</button>` : ""}
        ${coachInput(c)}`;
    } else if (c.plan) {
      const p = c.plan;
      body = `${c.err ? `<div class="note warn">${esc(c.err)}</div>` : ""}${c.say ? `<div class="bubble">${esc(c.say)}</div>` : ""}
        <div class="coach-plan"><small class="eyebrow">${c.src === "ai" ? "Groq" : t("without_ai")}</small><h2 class="disp">${esc(p.name)}</h2>
        ${p.workouts.map(w => `<div class="card cw"><div class="cw-head"><b>${esc(w.name)}</b><span class="chip on sm">${w.day === null ? t("day_free") : t("days_long")[w.day]}</span></div>
          ${w.main.map(m => `<div class="cw-row">${thumb(m.ex)}<span class="grow">${esc(exName(m.ex))}</span><small class="num">${m.sets}×${m.sec ? m.sec + " " + t("sec_short") : m.reps}</small></div>`).join("")}
          <small class="muted">${t("warm_cool_n", { a: w.warm.length, b: w.cool.length })}</small></div>`).join("")}</div>
        <button class="btn go lg" data-act="coachAdopt">${ic("check")} ${t("adopt")}</button>
        ${hasAI() ? coachInput(c) : `<p class="muted small center">${t("ai_hint")}</p>`}`;
    } else {
      const q = QUESTIONS[c.step], k = q.k;
      const label = v => k === "goal" ? t("g_" + v) : k === "days" ? t("per_week", { n: v }) : k === "min" ? `${v} ${t("min")}` : k === "eq" ? tt("eq", v)
        : k === "lvl" ? t("lvl_" + v) : k === "focus" ? (v === "cardio" ? t("cardio") : tt("mu", v)) : t("lim_" + v);
      const on = v => q.multi ? a[k].includes(v) : a[k] === v;
      body = `${c.step === 0 ? `<div class="coach-hero"><p>${t("coach_sub")}</p>${badge}
          ${hasAI() && D.history.length ? `<button class="btn sm" data-act="coachAnalyze">${ic("chart")} ${t("analyze")}</button>` : ""}</div>` : ""}
        <div class="qdots">${QUESTIONS.map((_, i) => `<i class="${i < c.step ? "d" : i === c.step ? "c" : ""}"></i>`).join("")}</div>
        <h2 class="disp cq">${t("cq_" + k)}</h2>${q.multi ? `<p class="muted small">${t("multi_ok")}</p>` : ""}
        ${q.free ? `<textarea class="inp" rows="4" id="coachNote" data-input="coachnote" placeholder="${t("note_ph")}" maxlength="400">${esc(a.note)}</textarea>
            <button class="btn go lg" data-act="coachRun">${ic("spark")} ${t("make_plan")}</button>${hasAI() ? "" : `<p class="muted small center">${t("ai_hint")}</p>`}`
          : `<div class="${k === "days" || k === "min" ? "opt-grid" : "opts"}">${q.opts.map(v => `<button class="opt ${on(v) ? "on" : ""}" data-copt="${v}"><span class="grow">${label(v)}</span>${on(v) ? `<span class="opt-ck">${ic("check")}</span>` : ""}</button>`).join("")}</div>
            ${q.multi ? `<button class="btn go lg" data-cstep="${c.step + 1}" ${a[k].length ? "" : "disabled"}>${t("cont")}</button>` : ""}`}
        ${c.err ? `<div class="note warn">${esc(c.err)}</div>` : ""}${c.step === 0 ? aiGuide() : ""}`;
    }
    return page(`${top}${body}`, null, "coach");
  },
  ob1() {
    return `<div class="ob">${dots(1)}<div class="brand-mark">${ic("dumbbell")}</div>
      <h1 class="display">${t("ob_welcome")}</h1><p class="lead">${t("ob_lang")}</p>
      ${openDuels().slice(-1).map(d => `<div class="note du-ob">${ic("swords")}<span><b>${t("du_calls", { x: who(d.n) })}: ${duelTxt(d.k, d.v)}</b>${t("du_ob")}</span></div>`).join("")}
      <div class="opts">${LANG_LIST.map(([l, nm, s]) => optBtn(D.settings.lang === l, `data-lang="${l}"`, "globe", nm, s)).join("")}</div>
      ${driveReady() ? `<button class="ob-drive" data-act="driveRestore">${ic("cloud")} ${DS.busy ? t("drive_busy") : t("drive_restore")}</button>${DS.err ? `<div class="note warn">${t("drive_err_" + DS.err)}</div>` : ""}` : ""}
      ${obFoot("obp")}</div>`;
  },
  obp() {
    const p = D.profile;
    return `<div class="ob">${p.onboarded ? head(t("profile"), "settings") : dots(2) + `<h1 class="display">${t("ob_profile")}</h1>`}
      <p class="lead">${t("ob_profile_sub")}</p>
      <label class="flabel" for="pfName">${t("name")}</label>
      <input class="inp" id="pfName" data-input="name" placeholder="${t("your_name")}" value="${esc(p.name)}" autocomplete="given-name" maxlength="30">
      <div class="grid-2 gap">${stepper("pf", p.bw, "bw|1", `${t("bodyweight")} (${t("kg")})`, "big")}${stepper("pf", p.height, "height|1", `${t("height")} (${t("cm")})`, "big")}</div>
      ${p.onboarded ? `${sec(t("goal"))}<div class="opts">${goalOpts()}</div>${sec(t("level"))}${lvlSeg()}` : ""}
      ${obFoot("ob2")}</div>`;
  },
  ob2() {
    const p = D.profile;
    return `<div class="ob">${p.onboarded ? head(t("my_equipment"), "settings") : dots(3) + `<h1 class="display">${t("ob_equip")}</h1>`}
      <p class="lead">${t("ob_equip_sub")}</p>
      <div class="opts">${[["none", "body", "p_none"], ["home", "home2", "p_home"], ["gym", "gym", "p_gym"]].map(([k, i, key]) => optBtn(p.preset === k, `data-preset="${k}"`, i, t(key), t(key + "_s"))).join("")}</div>
      ${sec(t("or_pick"))}${eqChips()}
      ${obFoot("ob3")}</div>`;
  },
  ob3() {
    return `<div class="ob">${dots(4)}<h1 class="display">${t("ob_goal")}</h1>
      <div class="opts">${goalOpts()}</div>${sec(t("level"))}${lvlSeg()}
      <div class="ob-foot"><button class="btn primary lg" data-act="finishOnboarding">${t("go")}</button></div></div>`;
  },
  obdone() {
    const p = D.programs[0];
    const who = D.profile.name ? (lang() === "ar" ? " يا " : ", ") + esc(D.profile.name) : "";
    return `<div class="done">${confetti()}<div class="done-ck">${ic("check")}</div>
      <h1 class="display">${t("done_title")}${who}!</h1><p class="lead">${t("done_sub")}</p>
      ${p ? `<div class="card done-plan"><small class="eyebrow">${t("templates")}</small><b>${esc(planName(p) || progName(p))}</b>
        <span class="muted">${D.programs.filter(x => x.plan === p.plan).map(x => esc(progName(x))).join(" · ")}</span></div>` : ""}
      <button class="btn primary lg" data-go="home">${t("open_app")}</button></div>`;
  },

  /* ======================= Start ======================= */
  home() {
    const name = D.profile.name;
    const ti = todayIdx(), wk = startOfWeek(Date.now()), lastWk = wk - 7 * DAY;
    const todays = D.programs.filter(p => (p.days || []).includes(ti));
    const thisW = D.history.filter(h => h.end >= wk), prevW = D.history.filter(h => h.end >= lastWk && h.end < wk);
    const sum = (a, f) => a.reduce((x, h) => x + f(h), 0);
    const planned = new Set([...D.programs.flatMap(p => p.days || []), ...Object.keys(D.runDays).map(Number), ...(planNext() ? planNow().days : [])]).size;
    const run = runToday(), ran = ranToday();
    const goalN = Math.max(planned, thisW.length, 1);
    const next = nextScheduled();
    const prs = recentPRs(3);
    const vol = Math.round(sum(thisW, h => h.vol));
    const prMonth = allPRs().filter(r => Date.now() - r.date < 30 * DAY).length + runs().filter(h => Date.now() - h.end < 30 * DAY).reduce((a, h) => a + brokenBy(h, runs()).length, 0);
    const dateTxt = fmtDate(Date.now(), { weekday: "long", day: "numeric", month: "long" });
    let hero;
    // Heute nur ein Lauf geplant: Er steht groß oben, die Programme bleiben darunter erreichbar
    if (run && !todays.length && !W.active) {
      const p = next?.p || D.programs[0];
      hero = `<section class="hero3"><div class="h3-top"><span class="eyebrow">${t("run_today")}</span>${run.sub ? `<span class="h3-plan">${run.sub}</span>` : ""}</div>
        <h2 class="disp">${t("run_one")} · ${run.name}</h2>
        <button class="btn go" data-act="${R.phase === "live" ? "runBack" : "runPlanned"}">${ic(R.phase === "live" ? "play" : "run")} ${t(R.phase === "live" ? "resume" : "run_start")}</button>
        <div class="h3-links">${run.sess ? `<button data-go="laufplan">${t("rp_view")}</button>` : `<button data-sheet="day|${ti}">${t("run_change")}</button>`}<button data-go="programs">${t("pick_workout")}</button></div></section>
      ${p ? `<button class="card row-card" data-go="prog/${p.id}"><span class="play-sm">${ic("play")}</span><span class="grow"><b>${esc(fullName(p))}</b><small>${next ? t("planned_for", { d: t("days_long")[next.d] }) : t("start_program")}</small></span>${ic("chev", "flip")}</button>` : ""}`;
    }
    else if (!D.programs.length) hero = `<section class="hero3 empty3"><span class="eyebrow">${t("today")}</span><h2 class="disp">${t("no_program")}</h2>
        <button class="btn go" data-go="programs">${t("create_program")}</button></section>`;
    else {
      const p = todays[0] || next?.p || D.programs[0];
      const label = todays.length ? t("today_workout") : ran ? t("start_program") : next ? `${t("today_rest")} · ${t("planned_for", { d: t("days_long")[next.d] })}` : t("start_program");
      const items = p.items, shown = items.filter(x => x.b === "main").slice(0, 4);
      const more = items.length - shown.length;
      hero = `<section class="hero3">
        <div class="h3-top"><span class="eyebrow">${label}</span>${p.planKey && !p.renamed ? `<span class="h3-plan">${esc(planName(p))}</span>` : ""}</div>
        <h2 class="disp">${esc(progName(p))}</h2>
        <div class="h3-meta"><span>${n(estMin(p))} ${t("min")}</span><span>${n(mainCount(p))} ${t("exercises")}</span><span>${n(p.items.reduce((a, x) => a + x.sets, 0))} ${t("sets")}</span></div>
        <div class="h3-thumbs">${shown.map(x => thumb(x.ex)).join("")}${more > 0 ? `<span class="h3-more num">+${more}</span>` : ""}</div>
        ${W.active ? `<button class="btn go" data-go="run">${ic("play")} ${t("resume")}</button>` : `<button class="btn go" data-start="${p.id}">${ic("play")} ${t("start_big")}</button>`}
        <div class="h3-links"><button data-go="prog/${p.id}">${t("view_ex")}</button>${D.programs.length > 1 ? `<button data-go="programs">${t("pick_workout")}</button>` : ""}</div>
      </section>
      ${todays.slice(1).map(q => `<button class="card row-card" data-go="prog/${q.id}"><span class="play-sm">${ic("play")}</span><span class="grow"><b>${esc(fullName(q))}</b><small>${n(mainCount(q))} ${t("exercises")} · ${n(estMin(q))} ${t("min")}</small></span>${ic("chev", "flip")}</button>`).join("")}
      ${run && R.phase !== "live" ? `<button class="card row-card" data-act="runPlanned"><span class="play-sm jog">${ic("run")}</span><span class="grow"><b>${t("run_one")} · ${run.name}</b><small>${run.sub || t("run_today")}</small></span>${ic("chev", "flip")}</button>` : ""}`;
    }
    return page(`
      <header class="hello"><div><small class="eyebrow">${esc(dateTxt)}</small><h1 class="disp">${name ? `${t("hello")}${lang() === "ar" ? " يا " : ", "}${esc(name)}` : t("ready")}</h1></div>
        <div class="top-btns"><button class="ib round tb-run" data-go="lauf" aria-label="${t("run_title")}">${ic("run")}</button><button class="ib round tb-coach" data-go="coach" aria-label="${t("coach")}">${ic("spark")}</button><button class="ib round" data-go="settings" aria-label="${t("settings")}">${ic("gear")}</button></div></header>
      ${liveBanner()}${openDuels().slice(-2).map(duelRow).join("")}${driveOn() && !hasToken() && !DS.synced ? `<button class="sync-bar" data-act="driveSync">${ic("cloud")}<span class="grow">${t("drive_tap")}</span>${DS.busy ? `<span class="spin sm"></span>` : ic("refresh")}</button>` : ""}
      <div class="home-grid"><div class="col">${hero}
        <div class="week-box">${sec(t("this_week_n", { a: n(thisW.length), b: n(goalN) }), `<span class="streak">${ic("flame")} ${n(weekStreak())} ${t("streak_weeks")}</span>`)}${weekBar()}</div>
      </div><div class="col">
        <div class="stat3-row">
          <div class="stat3"><small>${t("streak")}</small><b class="num" data-count="${weekStreak()}">${weekStreak()}</b><span>${t("weeks")}</span></div>
          <div class="stat3"><small>${t("volume")}</small><b class="num" data-count="${vol}">${fmtKg(vol)}</b><span>${t("kg")} ${delta(vol, Math.round(sum(prevW, h => h.vol)), fmtKg)}</span></div>
          <div class="stat3"><small>${t("prs_short")}</small><b class="num" data-count="${prMonth}">${prMonth}</b><span>${t("month")}</span></div>
        </div>
        <div class="card"><small class="eyebrow">${t("activity")}</small>${activityBars()}</div>
        ${prs.length ? `${sec(t("records"))}<div class="card list">${prs.map(r => `<button class="li" data-ex="${r.ex}">${thumb(r.ex)}<span class="grow"><b>${esc(exName(r.ex))}</b><small>${ago(r.date)}</small></span><b class="num pr">${ic("trophy")} ${setLabel(r.set)}</b></button>`).join("")}</div>` : ""}
        ${sec(t("recent"), D.history.length > 3 ? `<a data-go="progress">${t("see_all")}</a>` : "")}
        ${D.history.length ? `<div class="card list">${D.history.slice(-3).reverse().map(historyRow).join("")}</div>` : `<div class="card empty small">${t("empty_home")}</div>`}
      </div></div>`, "home", "home");
  },

  /* ======================= Programme ======================= */
  programs() {
    const tabs = `<div class="seg big">${[["mine", "tab_mine"], ["discover", "tab_discover"]].map(([k, l]) => `<button class="${U.ptab === k ? "on" : ""}" data-ptab="${k}">${t(l)}</button>`).join("")}</div>`;
    let body;
    if (U.ptab === "mine") {
      const groups = programGroups();
      body = (groups.length ? groups.map(g => `<div class="card prog-group">
          ${g.title ? `<div class="pg-head"><div><small class="eyebrow">${g.plan ? t("lvl_" + g.plan.lvl) : ""}</small><b>${esc(g.title)}</b></div>${g.plan ? `<button class="ib" data-go="plan/${g.plan.key}" aria-label="${t("details")}">${ic("info")}</button>` : ""}</div>` : ""}
          ${g.items.map(p => `<div class="pg-row"><button class="play" data-start="${p.id}" aria-label="${t("start")}">${ic("play")}</button>
            <button class="grow plain" data-go="prog/${p.id}"><b>${esc(progName(p))}</b>
              <small>${n(mainCount(p))} ${t("exercises")} · ${n(estMin(p))} ${t("min")}${(p.days || []).length ? ` · ${p.days.map(d => t("days_short")[d]).join(" ")}` : ""}</small></button>
            <button class="ib" data-go="edit/${p.id}" aria-label="${t("edit")}">${ic("edit")}</button></div>`).join("")}</div>`).join("")
        : `<div class="card empty">${ic("list")}<p>${t("no_program")}</p><button class="btn primary" data-ptab="discover">${t("tab_discover")}</button></div>`)
        + `<button class="btn dashed" data-act="newProgram">${ic("plus")} ${t("new_program")}</button>`;
    } else {
      const plans = PLANS.filter(p => U.goalF === "all" || p.goal === U.goalF);
      const rec = U.goalF === "all" ? recommendedPlans() : [];
      body = `<div class="chips">${["all", "strength", "muscle", "power", "fit", "lose"].map(g => `<button class="chip ${U.goalF === g ? "on" : ""}" data-goalf="${g}">${g === "all" ? t("all_goals") : t("g_" + g)}</button>`).join("")}</div>
        ${rec.length ? `${sec(t("for_you"))}<div class="plan-grid">${rec.map(planCard).join("")}</div>${sec(t("templates"))}` : ""}
        <div class="plan-grid">${plans.filter(p => !rec.includes(p)).map(planCard).join("")}</div>`;
    }
    return page(`${head(t("nav_programs"), null, `<button class="ib round" data-act="newProgram" aria-label="${t("new_program")}">${ic("plus")}</button>`)}
      ${`<button class="coach-card" data-go="coach"><span class="cc-ic">${ic("spark")}</span><span class="grow"><b>${t("coach")}</b><small>${t("coach_cta")}</small></span>${ic("chev", "flip")}</button>`}
      ${liveBanner()}${U.ptab === "mine" ? `<div class="week-box">${sec(t("week_plan"))}${weekBar()}<p class="muted small">${t("run_week_hint")}</p></div>` : ""}${tabs}${body}`, "programs");
  },

  plan(key) {
    const p = planByKey(key); if (!p) return views.programs();
    const fits = planFits(p), missing = planEquipment(p).filter(q => !D.profile.eq.includes(q));
    const days = new Set(p.workouts.flatMap(w => w.days)).size;
    const added = D.programs.some(x => x.planKey === p.key);
    return page(`${head(esc(L(p.name)), "programs")}
      <div class="plan-hero">${coverMosaic(p)}</div>
      <div class="tags"><span class="tag accent">${t("lvl_" + p.lvl)}</span><span class="tag">${t("g_" + p.goal)}</span>${days ? `<span class="tag">${t("per_week_short", { n: days })}</span>` : ""}<span class="tag">${t("workouts_n", { n: p.workouts.length })}</span></div>
      <p class="lead">${esc(L(p.desc))}</p>
      ${fits ? `<div class="note ok">${ic("check")} ${t("fits")}</div>` : `<div class="note warn">${ic("dumbbell")} ${t("needs")}: ${missing.map(q => tt("eq", q)).join(", ")}</div>`}
      <div class="plan-days">${p.workouts.map(w => `<div class="card plan-day"><div class="pd-head"><b>${esc(L(w.name))}</b>${w.days.length ? `<small>${w.days.map(d => t("days_short")[d]).join(" ")}</small>` : ""}</div>
        ${w.main.map(m => `<div class="pd-ex">${thumb(m.id)}<span class="grow"><b>${esc(exName(m.id))}</b><small class="num">${m.sets} × ${typeof m.reps === "string" ? parseInt(m.reps, 10) + " " + t("sec") : m.reps}${m.pct ? ` · ${m.pct} %` : ""}</small></span></div>`).join("")}
        ${w.main.length ? `<details class="bd-more"><summary>${t("bd_title")}${ic("chev")}</summary>${bodyForItems(w.main.map(m => ({ ex: m.id, sets: m.sets })))}</details>` : `<small class="muted">${t("cat_stretch")}</small>`}</div>`).join("")}</div>
      <div class="sticky-cta"><button class="btn ${added ? "" : "primary"} lg" data-plan="${p.key}">${ic(added ? "check" : "plus")} ${added ? t("plan_taken") : t("plan_take")}</button></div>`, null);
  },

  // Übersicht eines Trainings vor dem Start: Blöcke mit Übungen, unten ein großer Start-Knopf
  prog(id) {
    const p = D.programs.find(x => x.id === id);
    if (!p) return views.programs();
    const blocks = [["warm", "blk_warm"], ["main", "blk_main"], ["cool", "blk_cool"]];
    const val = x => x.mode === "time" ? `${x.sets > 1 ? x.sets + " × " : ""}${x.t} ${t("sec_short")}` : `${x.sets} × ${x.reps}`;
    const sub = x => x.w ? `${fmtNum(kgFor(x), 1)} ${t("kg")}` : x.mode === "time" ? t("m_time") : tt("eq", EX[x.ex].eq[0]);
    return page(`${head("", "programs", `<button class="ib round" data-go="edit/${p.id}" aria-label="${t("edit")}">${ic("edit")}</button>`)}
      <div class="pv-head">${p.planKey && !p.renamed ? `<small class="eyebrow">${esc(planName(p))}</small>` : ""}<h1 class="disp">${esc(progName(p))}</h1>
        <div class="h3-meta"><span>${n(estMin(p))} ${t("min")}</span><span>${n(mainCount(p))} ${t("exercises")}</span>${(p.days || []).length ? `<span>${p.days.map(d => t("days_short")[d]).join(" · ")}</span>` : ""}</div></div>
      ${bodyCard(p.items.filter(x => x.b === "main"))}
      ${blocks.map(([b, k]) => {
        const list = p.items.map((x, i) => [x, i]).filter(([x]) => x.b === b);
        if (!list.length) return "";
        return `<section class="pv-blk pv-${b}"><div class="pv-bh"><h2 class="disp">${t(k)}</h2><small class="eyebrow">${list.length} ${t("exercises")}</small></div>
          ${list.map(([x, i]) => `<button class="pv-row ${x.ss ? "ss" : ""}" data-ex="${x.ex}">${thumb(x.ex)}<span class="grow"><b>${esc(exName(x.ex))}</b><small>${x.ss ? `${ic("link")} ${t("superset")} · ` : ""}${sub(x)}</small></span><span class="pv-v num">${val(x)}</span></button>`).join("")}</section>`;
      }).join("")}
      ${p.items.length ? "" : `<div class="card empty">${t("empty_block")}<button class="btn" data-go="edit/${p.id}">${t("add_exercise")}</button></div>`}
      <div class="sticky-cta">${W.active ? `<button class="btn go" data-go="run">${ic("play")} ${t("resume")}</button>` : `<button class="btn go" data-start="${p.id}" ${p.items.length ? "" : "disabled"}>${ic("play")} ${t("start_big")}</button>`}</div>`, null);
  },

  edit(id) {
    const p = D.programs.find(x => x.id === id);
    if (!p) return views.programs();
    const blocks = [["warm", "blk_warm"], ["main", "blk_main"], ["cool", "blk_cool"]];
    const card = (x, i) => {
      const open = U.open === i, max = maxFor(x.ex);
      const nextSame = p.items[i + 1] && p.items[i + 1].b === x.b && x.b === "main";
      const linked = x.ss && p.items[i + 1]?.ss === x.ss;
      const inSS = x.ss && (linked || p.items[i - 1]?.ss === x.ss);
      const summary = `${x.sets} × ${x.mode === "time" ? x.t + " " + t("sec") : x.reps}${x.w ? ` · ${x.pct ? x.pct + " %" : fmtNum(x.kg, 1) + " " + t("kg")}` : ""} · ${x.rest}s`;
      return `<div class="ex-card ${open ? "open" : ""} ${inSS ? "ss" : ""}" data-idx="${i}">
        <div class="ec-head"><span class="drag" data-drag="${i}" aria-label="${t("drag_hint")}">${ic("grip")}</span>
          <button class="ec-main plain" data-open="${i}">${thumb(x.ex)}<span class="grow"><b>${esc(exName(x.ex))}</b><small class="num">${summary}</small></span>${ic(open ? "up" : "down")}</button></div>
        ${open ? `<div class="ec-body">
          <div class="seg">${["reps", "time"].map(m => `<button class="${x.mode === m ? "on" : ""}" data-mode="${i}|${m}">${ic(m === "reps" ? "list" : "clock")} ${t("m_" + m)}</button>`).join("")}</div>
          <div class="toggles"><div class="tg"><span>${t("with_weight")}</span><button class="switch ${x.w ? "on" : ""}" data-w="${i}" role="switch" aria-checked="${x.w}" aria-label="${t("with_weight")}"></button></div>
            ${x.w ? `<div class="tg"><span>${t("pct_max")}</span><button class="switch ${x.pct ? "on" : ""}" data-pctw="${i}" role="switch" aria-checked="${!!x.pct}" aria-label="${t("pct_max")}"></button></div>` : ""}</div>
          <div class="grid-2 gap">
            ${stepper("st", x.sets, `${i}|sets|1`, t("sets"))}
            ${x.mode === "reps" ? stepper("st", x.reps, `${i}|reps|1`, t("reps")) : stepper("st", x.t, `${i}|t|5`, t("sec"))}
            ${x.w ? (x.pct ? stepper("st", x.pct, `${i}|pct|2.5`, "% 1RM") : stepper("st", x.kg, `${i}|kg|${kgStep(x.ex)}`, t("kg"))) : ""}
            ${stepper("st", x.rest, `${i}|rest|15`, `${t("rest")} (${t("sec")})`)}
          </div>
          ${x.w && x.pct ? `<div class="note small">${max ? `= <b class="num">${fmtNum(kgFor(x), 1)} ${t("kg")}</b> · ${t("my_max")}: ${fmtNum(max, 1)} ${t("kg")}` : `<a data-go="ex/${x.ex}">${t("max_missing")}</a>`}</div>` : ""}
          <div class="ec-tools"><button class="btn sm" data-go="ex/${x.ex}">${ic("info")} ${t("info")}</button><button class="btn sm danger" data-rm="${i}">${ic("trash")} ${t("remove")}</button></div>
        </div>` : ""}
      </div>
      ${nextSame ? `<button class="ss-link ${linked ? "on" : ""}" data-ss="${i}">${ic("link")} ${linked ? t("unlink_ss") : t("link_ss")}</button>` : ""}`;
    };
    return page(`${head(t("edit_program"), "programs")}
      <label class="flabel" for="pgName">${t("program_name")}</label>
      <input class="inp" id="pgName" data-input="pgname" value="${esc(progName(p))}" maxlength="40">
      ${sec(t("days"))}<div class="daypick">${t("days_short").map((d, i) => `<button class="day-btn ${(p.days || []).includes(i) ? "on" : ""}" data-day="${i}">${d}</button>`).join("")}</div>
      ${blocks.map(([b, k]) => {
        const list = p.items.map((x, i) => [x, i]).filter(([x]) => x.b === b);
        return `<div class="blk blk-${b}" data-b="${b}"><b>${t(k)}</b><small>${t(k + "_hint")}</small></div>
          ${list.length ? list.map(([x, i]) => card(x, i)).join("") : `<div class="blk-empty">${t("empty_block")}</div>`}
          <div class="blk-end grid-2 gap">
            <button class="btn dashed" data-go="pick/${p.id}/${b}">${ic("plus")} ${t("add_exercise")}</button>
            ${b === "warm" ? `<button class="btn dashed" data-act="suggestWarm">${ic("sparkle")} ${t("suggest_warmup")}</button>` : b === "cool" ? `<button class="btn dashed" data-act="suggestCool">${ic("sparkle")} ${t("suggest_cool")}</button>` : ""}
          </div>`;
      }).join("")}
      <button class="btn ghost danger" data-act="deleteProgram">${ic("trash")} ${t("delete_program")}</button>
      <div class="sticky-cta"><div class="sum"><span>${n(mainCount(p))} ${t("exercises")}</span><span>${n(p.items.reduce((a, x) => a + x.sets, 0))} ${t("sets")}</span><span>≈ ${n(estMin(p))} ${t("min")}</span></div>
        <div class="grid-2 gap"><button class="btn" data-act="saveProgram">${t("save")}</button><button class="btn primary" data-start="${p.id}" ${p.items.length ? "" : "disabled"}>${ic("play")} ${t("start")}</button></div></div>`, null, "edit");
  },

  pick(arg) {
    const [pid, b] = arg.split("/");
    const all = U.pickAll ?? (D.profile.lvl === "adv");
    return page(`${head(t("add_exercise"), "edit/" + pid)}
      <p class="muted small">${t(b === "warm" ? "blk_warm" : b === "cool" ? "blk_cool" : "blk_main")}</p>
      <div class="seg">${[[false, "pick_fitting"], [true, "pick_all"]].map(([v, k]) => `<button class="${all === v ? "on" : ""}" data-pickall="${v}">${t(k)}</button>`).join("")}</div>
      <div class="search">${ic("search")}<input id="pickQ" data-input="pickq" type="search" placeholder="${t("search")}" value="${esc(U.pickQ)}" aria-label="${t("search")}"></div>
      ${all ? `<div class="chips">${["all", "warmup", "strength", "power", "stretch"].map(c => `<button class="chip ${U.pickCat === c ? "on" : ""}" data-pickcat="${c}">${t("cat_" + c)}</button>`).join("")}</div>` : ""}
      <div class="card list" id="pickList">${pickRows(pickList(pid, b), pid, b)}</div>`, null);
  },

  /* ======================= Bibliothek ======================= */
  library() {
    const active = [U.cat !== "all" && ["cat", t("cat_" + U.cat)], U.mu !== "all" && ["mu", tt("mu", U.mu)], U.eqF !== "all" && ["eqf", tt("eq", U.eqF)], U.eqOnly && ["eqonly", t("my_eq_only")]].filter(Boolean);
    return page(`${head(t("nav_library"))}
      <div class="search-row"><div class="search">${ic("search")}<input id="libQ" data-input="libq" type="search" placeholder="${t("search")}" value="${esc(U.q)}" aria-label="${t("search")}"></div>
        <button class="btn filter-btn" data-sheet="filter">${ic("filter")} <span class="fb-l">${t("filter")}</span>${active.length ? `<span class="badge">${active.length}</span>` : ""}</button></div>
      ${active.length ? `<div class="chips">${active.map(([k, l]) => `<button class="chip on removable" data-clearf="${k}">${l} ${ic("x")}</button>`).join("")}</div>` : ""}
      <div id="libList">${libGrid()}</div>`, "library");
  },

  ex(id) {
    const e = EX[id]; if (!e) return views.library();
    const ses = exerciseSessions(id);
    const vals = ses.map(s => s.best).slice(-[8, 13, 52][U.range]);
    const labels = ses.slice(-vals.length).map(s => fmtDate(s.date));
    const pb = personalBest(id);
    const unit = e.def.w ? t("kg") : e.def.mode === "time" ? t("sec") : t("reps");
    const weighted = e.def.w || !["body", "band", "ball"].includes(e.eq[0]);
    const est = estimatedMax(id);
    return page(`${head(esc(exName(id)), "back")}
      <div class="ex-top">${media(id, "hero-media")}
      <div class="ex-side">
        <div class="tags"><span class="tag accent">${tt("mu", e.mu)}</span>${e.eq.map(q => `<span class="tag ${D.profile.eq.includes(q) ? "" : "warn"}">${tt("eq", q)}</span>`).join("")}<span class="tag">${t("cat_" + e.cat)}</span></div>
        ${canDo(e) ? "" : `<div class="note warn col">${ic("dumbbell")}<div><b>${t("not_avail_hint")}</b><div class="chips">${e.eq.filter(q => !D.profile.eq.includes(q)).map(q => `<button class="chip on" data-addeq="${q}">${ic("plus")} ${tt("eq", q)}</button>`).join("")}</div></div></div>`}
        <div class="card"><small class="eyebrow">${t("target")}</small><b>${e.tm.map(muscle).join(", ")}</b>${e.sm.length ? `<small class="muted block">${t("secondary")}: ${e.sm.map(muscle).join(", ")}</small>` : ""}${bodyForExercise(id)}</div>
        <button class="btn primary" data-go="addto/${id}">${ic("plus")} ${t("add_to_program")}</button>
      </div></div>
      ${sec(t("instructions"))}<div class="card"><ol class="steps">${(e.steps[lang()] || e.steps.en).map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>
      ${sec(t("my_progress"))}<div class="card">
        <div class="kpi"><div><small class="muted">${pb ? t("best") : ""}</small><b class="num big">${pb ? setLabel(pb.set) : "–"}</b></div>${vals.length > 1 && vals[0] ? `<span class="tag ok num">${pct(vals[0], vals[vals.length - 1])}</span>` : ""}</div>
        ${ses.length ? `<div class="seg sm">${t("range").map((r, i) => `<button class="${U.range === i ? "on" : ""}" data-range="${i}">${r}</button>`).join("")}</div>${lineChart(vals, labels)}<small class="muted center block">${unit}</small>` : `<p class="muted small">${t("no_history")}</p>`}</div>
      ${weighted ? `<div class="card max-row"><div class="grow"><b>${t("my_max")}</b><small class="muted block">${D.maxes[id] ? "" : est ? `${t("est_max")} ${t("from_history")}: ${fmtNum(est, 1)} ${t("kg")}` : t("not_set")}</small></div>${stepper("max", D.maxes[id] || est || 0, `${id}|2.5`, "")}</div>` : ""}
      ${ses.length ? `${sec(t("history"))}<div class="card list">${ses.slice(-6).reverse().map(s => `<div class="hist"><span class="num muted">${fmtDate(s.date)}</span><b class="num">${s.sets.map(setLabel).join(" · ")}</b></div>`).join("")}</div>` : ""}`, "library");
  },

  addto(id) {
    return page(`${head(t("choose_program"), "ex/" + id)}
      <div class="card li-flat">${thumb(id)}<b>${esc(exName(id))}</b></div>
      <div class="card list">${D.programs.map(p => `<button class="li" data-addto="${p.id}|${id}"><span class="play-sm">${ic("plus")}</span><span class="grow"><b>${esc(fullName(p))}</b><small>${n(p.items.length)} ${t("exercises")}</small></span></button>`).join("")}</div>
      <button class="btn dashed" data-act="newProgramWith" data-ex="${id}">${ic("plus")} ${t("new_program")}</button>`, null);
  },

  maxes() {
    const ids = [...new Set([...KEY_LIFTS, ...Object.keys(D.maxes)])].filter(id => EX[id]);
    const est = round25(epley(U.calcKg, U.calcReps));
    return page(`${head(t("maxes"), "settings")}
      <p class="lead">${t("maxes_intro")}</p>
      <div class="card"><b>${t("calc_title")}</b><small class="muted block">${t("calc_hint")}</small>
        <div class="grid-2 gap">${stepper("calc", U.calcKg, "calcKg|2.5", `${t("weight")} (${t("kg")})`)}${stepper("calc", U.calcReps, "calcReps|1", t("reps"))}</div>
        <div class="calc-res"><small>${t("est_max")}</small><b class="num">${fmtNum(est, 1)} ${t("kg")}</b></div></div>
      <div class="card list">${ids.map(id => { const e = estimatedMax(id); return `<div class="max-row">${thumb(id)}<div class="grow"><b>${esc(exName(id))}</b><small class="muted block">${D.maxes[id] ? "" : e ? `${t("from_history")}: ${fmtNum(e, 1)} ${t("kg")}` : t("not_set")}</small></div>${stepper("max", D.maxes[id] || e || 0, `${id}|2.5`, "")}</div>`; }).join("")}</div>`, null);
  },

  /* ======================= Training (Fokus-Modus) ======================= */
  run() {
    if (!W.active) return views.home();
    const x = cur(), total = W.items.length;
    const blk = W.phase === "rest" ? t("rest_now") : t({ warm: "blk_warm", main: "blk_main", cool: "blk_cool" }[x.b] || "blk_main");
    const top = `${segments()}
      <div class="r-top"><button class="ib" data-act="endWorkout" aria-label="${t("end_workout")}">${ic("x")}</button>
        <div class="r-mid"><span class="r-blk b-${W.phase === "rest" ? "rest" : x.b}">${blk}</span><b class="num" id="elapsed">${fmtClock((Date.now() - W.start) / 1000)}</b></div>
        <button class="r-cnt num" data-sheet="list" aria-label="${t("list")}">${W.i + 1}/${total} ${ic("list")}</button></div>`;
    const np = nextInfo();

    if (W.phase === "rest") {
      const burst = W.flash && Date.now() - W.flash < 1400 ? `<div class="burst" aria-hidden="true"><span>${ic("check")}</span></div>` : "";
      return `<div class="run rest">${burst}${top}
        <div class="run-body"><div class="run-l">${ring(W.left, W.total, t("breathe"), "var(--rest)")}
          ${clockCtl(15)}</div>
        <div class="run-r">${np ? `<div class="upcard">${thumb(np.ex)}<div class="grow"><small class="eyebrow">${np.label}</small><b class="disp">${esc(exName(np.ex))}</b><span class="num">${np.txt}</span></div></div>` : ""}
          <div class="r-act one"><button class="btn go xl" data-act="skipRest">${t("go_on")} ${ic("chev", "flip")}</button></div></div></div></div>`;
    }
    const g = groupOf(W.i);
    const ssBadge = g.length > 1 ? `<span class="tag accent">${ic("link")} ${t("superset")} ${g.indexOf(W.i) + 1}/${g.length}</span>` : "";
    const dots = `<span class="sdots">${Array.from({ length: x.sets }, (_, j) => `<i class="${j + 1 < W.set ? "d" : j + 1 === W.set ? "c" : ""}"></i>`).join("")}</span>`;
    const name = `<div class="r-name"><h2 class="disp">${esc(exName(x.ex))}</h2><button class="ib round" data-sheet="info" aria-label="${t("info")}">${ic("info")}</button></div>
      <div class="r-set"><span class="eyebrow">${t("set_of", { a: n(W.set), b: n(x.sets) })}</span>${dots}${ssBadge}</div>`;
    const sugg = W.sugg ? `<button class="sugg" data-act="applySugg">${ic("sparkle")} ${t("suggestion")}: <b class="num">${W.sugg.kind === "kg" ? fmtNum(W.sugg.val, 1) + " " + t("kg") : W.sugg.kind === "reps" ? W.sugg.val + " " + t("reps") : W.sugg.val + " " + t("sec")}</b></button>` : "";
    const hint = repHint(x) ? `<p class="hint">${repHint(x)}</p>` : "";
    const nextLine = np ? `<div class="r-next">${thumb(np.ex)}<div class="grow"><small>${t("next")}</small><b>${np.i === W.i ? t("rest_then", { n: np.set }) : esc(exName(np.ex))}</b></div></div>`
      : `<div class="r-next"><span class="ic-box">${ic("flame")}</span><div class="grow"><small>${t("last_ex")}</small><b>${t("then_done")}</b></div></div>`;
    const skip = `<button class="r-skip" data-act="skipEx">${t("skip")}</button>`;
    let mid, act;
    if (x.mode === "time") {
      const started = W.left < W.total || W.running;
      const frac = W.total ? 1 - W.left / W.total : 0;
      mid = `${x.w ? `<div class="tiles one">${valTile("kg", W.kg, kgStep(x.ex), t("kg"))}</div>` : ""}
        <div class="tcard ${W.running ? "on" : ""}"><small class="eyebrow">${W.running ? t("running_now") : started ? t("paused_tap") : t("ready")}</small>
          <b class="num" id="clk">${fmtClock(W.left)}</b><span class="tbar"><i id="tbar" style="width:${Math.round(frac * 100)}%"></i></span></div>${started ? clockCtl(5) : ""}`;
      act = started
        ? `<button class="btn ok xl" data-act="setDone">${ic("check")} ${t("done_short")}</button>${skip}`
        : `<button class="btn go xl" data-act="clock">${ic("play")} ${t("start_n", { n: x.t })}</button>${skip}`;
    } else {
      mid = `<div class="tiles ${x.w ? "" : "one"}">${x.w ? valTile("kg", W.kg, kgStep(x.ex), t("kg")) : ""}${valTile("reps", W.reps, 1, t("reps"))}</div>${hint}`;
      act = `<button class="btn ok xl" data-act="setDone">${ic("check")} ${t("set_fin")}</button>${skip}`;
    }
    return `<div class="run">${top}
      <div class="run-body"><div class="run-l">${media(x.ex, "run-media")}</div>
      <div class="run-r">${name}${sugg}${mid}${nextLine}<div class="r-act">${act}</div></div></div></div>`;
  },

  finish() {
    const r = W.result;
    if (!r) return views.home();
    return `<div class="done scrolly">${confetti()}
      <span class="badge3">${t("workout_over")}</span>
      <h1 class="disp done-t">${t("finish_title")}</h1><p class="lead">${esc(r.name || "")}</p>
      <div class="stat3-row four">
        <div class="stat3"><small>${t("time")}</small><b class="num">${fmtDur(r.dur)}</b><span>${t("min")}</span></div>
        <div class="stat3"><small>${t("sets")}</small><b class="num">${r.sets.length}</b><span>&nbsp;</span></div>
        <div class="stat3"><small>${t("volume")}</small><b class="num">${fmtKg(r.vol)}</b><span>${t("kg")}</span></div>
        <div class="stat3"><small>${t("exercises")}</small><b class="num">${new Set(r.sets.map(s => s.ex)).size}</b><span>&nbsp;</span></div>
      </div>
      ${r.prs.map(p => `<div class="card li-flat pr-card">${thumb(p.ex)}<span class="grow"><small class="pr">${ic("trophy")} ${t("new_pr")}</small><b>${esc(exName(p.ex))}</b></span><b class="num pr">${setLabel(p.set)}</b></div>`).join("")}
      ${bodyCard(r.sets.map(s => ({ ex: s.ex })))}
      <small class="eyebrow">${t("how_felt")}</small>
      <div class="seg big">${["easy", "ok", "hard"].map(f => `<button class="${r.feel === f ? "on" : ""}" data-feel="${f}">${t("feel_" + f)}</button>`).join("")}</div>
      <button class="btn lg" data-share="${r.id}">${ic("share")} ${t("share_btn")}</button>
      <button class="btn go lg" data-go="home">${t("done_short")}</button></div>`;
  },

  /* ======================= Fortschritt ======================= */
  progress() {
    const R = U.range, now = Date.now();
    let buckets, labels;
    if (R < 2) {
      const weeks = R === 0 ? 4 : 13, w0 = startOfWeek(now);
      buckets = Array.from({ length: weeks }, (_, k) => { const s = w0 - (weeks - 1 - k) * 7 * DAY; return [s, s + 7 * DAY]; });
      labels = buckets.map(b => fmtDate(b[0]));
    } else {
      const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0);
      buckets = Array.from({ length: 12 }, (_, k) => { const a = new Date(d.getFullYear(), d.getMonth() - 11 + k, 1), b = new Date(d.getFullYear(), d.getMonth() - 10 + k, 1); return [a.getTime(), b.getTime()]; });
      labels = buckets.map(b => fmtDate(b[0], { month: "short" }));
    }
    const inR = D.history.filter(h => h.end >= buckets[0][0]);
    const per = f => buckets.map(([a, b]) => D.history.filter(h => h.end >= a && h.end < b).reduce((x, h) => x + f(h), 0));
    const mus = {}; for (const h of inR) for (const s of h.sets) { const m = EX[s.ex]?.mu; if (m) mus[m] = (mus[m] || 0) + 1; }
    const musTot = Object.values(mus).reduce((a, b) => a + b, 0) || 1;
    const prList = allPRs().slice(0, 8);
    const bw = D.bwLog.slice(-20);
    return page(`${head(t("nav_progress"))}
      <div class="seg">${t("range").map((r, i) => `<button class="${R === i ? "on" : ""}" data-range="${i}">${r}</button>`).join("")}</div>
      <div class="kpi-row">
        <div class="card kpi-c"><small>${t("workouts")}</small><b class="num">${inR.length}</b></div>
        <div class="card kpi-c"><small>${t("volume")}</small><b class="num">${fmtKg(inR.reduce((a, h) => a + h.vol, 0))}</b><span>${t("kg")}</span></div>
        <div class="card kpi-c"><small>${t("time")}</small><b class="num">${fmtNum(inR.reduce((a, h) => a + h.dur, 0) / 36e5, 1)}</b><span>${t("h")}</span></div></div>
      <div class="grid-auto">
        <div class="card"><small class="eyebrow">${t("vol_trend")}</small>${barChart(per(h => h.vol), labels)}</div>
        <div class="card"><small class="eyebrow">${t("freq")}</small>${barChart(per(() => 1), labels)}</div>
        ${runStats(buckets, labels)}
        <div class="card"><small class="eyebrow">${t("muscles")}</small>
          ${Object.keys(mus).length ? Object.entries(mus).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<div class="mrow"><div><span>${tt("mu", m)}</span><span class="num muted">${v}</span></div><div class="bar"><i style="width:${Math.round(v / musTot * 100)}%"></i></div></div>`).join("") : `<p class="muted small">${t("no_data")}</p>`}</div>
        <div class="card"><small class="eyebrow">${t("body_weight")}</small>
          ${bw.length > 1 ? lineChart(bw.map(b => b.kg), bw.map(b => fmtDate(b.d))) : bw.length ? `<b class="num big">${fmtNum(bw[0].kg, 1)} ${t("kg")}</b>` : `<p class="muted small">${t("no_data")}</p>`}
          <div class="bw-add">${stepper("bw", D.profile.bw, "0.5", "")}<button class="btn primary" data-act="addBw">${ic("plus")} ${t("add_entry")}</button></div></div>
      </div>
      ${prList.length ? `${sec(t("prs"))}<div class="card list">${prList.map(r => `<button class="li" data-ex="${r.ex}">${thumb(r.ex)}<span class="grow"><b>${esc(exName(r.ex))}</b><small>${fmtDate(r.date)}</small></span><b class="num pr">${setLabel(r.set)}</b></button>`).join("")}</div>` : ""}
      ${D.history.length ? `${sec(t("history_all"))}<div class="card list">${D.history.slice(-30).reverse().map(historyRow).join("")}</div>` : ""}`, "progress");
  },

  /* ======================= Einstellungen ======================= */
  settings() {
    const p = D.profile, s = D.settings;
    const sw = (k, label) => `<div class="set-row"><span>${label}</span><button class="switch ${s[k] ? "on" : ""}" data-tog="${k}" role="switch" aria-checked="${s[k]}" aria-label="${label}"></button></div>`;
    const seg = (k, opts) => `<div class="seg sm">${opts.map(([v, l]) => `<button class="${s[k] === v ? "on" : ""}" data-set="${k}|${v}">${l}</button>`).join("")}</div>`;
    return page(`${head(t("settings"), "home")}
      <div class="card profile"><div class="avatar">${p.name ? esc(p.name.trim()[0].toUpperCase()) : ic("user")}</div>
        <div class="grow"><b>${esc(p.name) || t("your_name")}</b><small class="muted block">${n(fmtNum(p.bw, 1))} ${t("kg")} · ${t("g_" + p.goal)} · ${t("lvl_" + p.lvl)}</small></div>
        <button class="btn sm" data-go="obp">${t("edit")}</button></div>
      <div class="grid-auto">
        <div>${sec(t("week_plan"))}${weekBar()}${sec(t("my_equipment"))}<div class="card">${eqChips()}</div>
          <button class="card li-flat link" data-go="maxes">${ic("target")}<span class="grow"><b>${t("maxes")}</b></span>${ic("chev", "flip")}</button></div>
        <div>${sec(t("appearance"))}<div class="card set-list">
          <div class="set-row"><span>${t("language")}</span>${seg("lang", [["ar", "ع"], ["de", "DE"], ["en", "EN"], ["tr", "TR"]])}</div>
          <div class="set-row"><span>${t("appearance")}</span>${seg("theme", [["dark", t("dark")], ["light", t("light")]])}</div>
          <div class="set-row"><span>${t("accent")}</span>${seg("accent", [["red", t("red")], ["gold", t("gold")]])}</div>
          ${sw("vib", t("vibration"))}${sw("wake", t("keep_awake"))}</div>
        ${sec(t("sounds"))}<div class="card set-list">
          <div class="sfx-grid">${SOUND_PACKS.map(k => `<button class="sfx ${s.sfx === k ? "on" : ""}" data-set="sfx|${k}">${ic(s.sfx === k ? "check" : "play")}<b>${t("sfx_" + k)}</b><small>${t("sfx_" + k + "_d")}</small></button>`).join("")}</div>
          ${sw("voices", t("voices"))}${sw("sound", t("tap_sounds"))}</div>
        ${driveReady() ? `${sec(t("drive_title"))}<div class="card set-list drive-set">${driveCard()}</div>` : ""}
        ${sec(t("backup"))}<div class="card set-list">
          <button class="set-row plain" data-act="export"><span>${t("export")}</span>${ic("download")}</button>
          <label class="set-row plain" for="importFile"><span>${t("import")}</span>${ic("upload")}</label>
          <input type="file" id="importFile" accept="application/json,.json" hidden>
          <button class="set-row plain danger" data-act="reset"><span>${t("reset")}</span>${ic("trash")}</button></div>
        <details class="card adv" id="aiBox" ${AI.key || U.aiOpen || U.aiMsg ? "open" : ""}><summary>${ic("spark")}<span class="grow"><b>${t("ai_title")}</b><small>${AI.key ? t("ai_ok") : t("ai_optional")}</small></span>${ic("chev")}</summary>
          <div class="set-list ai-set">
          ${AI.key ? `<div class="set-row"><span>${ic("spark")} ${t("ai_ok")}</span><button class="btn sm danger" data-act="aiRemove">${t("ai_remove")}</button></div>
            ${(AI.models || []).length ? `<small class="eyebrow">${t("ai_model")}</small><div class="chips">${AI.models.slice(0, 6).map(m => `<button class="chip ${AI.model === m ? "on" : ""}" data-aimodel="${esc(m)}">${esc(m)}</button>`).join("")}</div>` : ""}`
          : `<p class="muted small">${t("ai_what")}</p><ol class="ai-steps">${[1, 2, 3, 4].map(k => `<li>${t("ai_step" + k)}</li>`).join("")}</ol><p class="muted small">${t("ai_info")}</p><div class="coach-in"><input class="inp" id="aiKey" type="password" data-input="aikey" placeholder="gsk_…" autocomplete="off" value="${esc(U.aiDraft || "")}"><button class="btn go" data-act="aiSave">${t("save")}</button></div>`}
          ${U.aiMsg && U.aiMsg !== "ok" ? `<div class="note ${U.aiMsg === "…" ? "" : "warn"}">${U.aiMsg === "…" ? t("thinking") : t("ai_err_" + U.aiMsg)}</div>` : ""}</div></details>
</div>
      </div>
      <div class="sig"><img src="icons/icon-192.png" alt="" width="44" height="44">
        <div><small>${t("designed_by")}</small><b>Fares Badawi</b><span>${t("built_with")}</span></div></div>
      <p class="muted small center">${t("about")} · ${t("voice_credit")} · ${t("version")} 3.6</p>`, null);
  }
};

/* ======================= Hilfsfunktionen ======================= */
function goalOpts() {
  return [["strength", "trophy"], ["muscle", "dumbbell"], ["fit", "flame"], ["lose", "target"]].map(([g, i]) => optBtn(D.profile.goal === g, `data-goal="${g}"`, i, t("g_" + g))).join("");
}
function lvlSeg() {
  return `<div class="seg big">${["beg", "int", "adv"].map(l => `<button class="${D.profile.lvl === l ? "on" : ""}" data-lvl="${l}">${t("lvl_" + l)}</button>`).join("")}</div>`;
}
const eqChips = () => `<div class="chips">${ALL_EQ.map(k => `<button class="chip ${D.profile.eq.includes(k) ? "on" : ""}" data-eq="${k}" ${k === "body" ? "disabled" : ""}>${tt("eq", k)}</button>`).join("")}</div>`;
const mainCount = p => p.items.filter(x => x.b === "main").length || p.items.length;
const delta = (a, b, f = v => v) => { const d = a - b; return d ? `<em class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${f(Math.abs(d))}</em>` : ""; };
const valTile = (k, v, step, unit) => `<div class="tile"><small>${unit}</small><button class="kp-val num" style="--l:${Math.max(2, fmtNum(v, 1).length)}" data-kp="cur|${k}|${esc(unit)}">${fmtNum(v, 1)}</button>
  <div class="tile-btns"><button data-cur="-${k}|${step}" data-hold aria-label="−">${ic("minus")}</button><button data-cur="${k}|${step}" data-hold aria-label="+">${ic("plus")}</button></div></div>`;

export function programGroups() {
  const groups = [], byPlan = {};
  for (const p of D.programs) if (p.plan) {
    if (!byPlan[p.plan]) { byPlan[p.plan] = { title: planName(p), plan: planByKey(p.planKey), items: [] }; groups.push(byPlan[p.plan]); }
    byPlan[p.plan].items.push(p);
  }
  const own = D.programs.filter(p => !p.plan);
  if (own.length) groups.push({ title: t("my_programs"), plan: null, items: own });
  return groups;
}
export function estMin(p) {
  const s = p.items.reduce((a, x) => a + x.sets * ((x.mode === "time" ? x.t : x.reps * 3.5) + x.rest), 0);
  return Math.max(1, Math.round(s / 60));
}
// Tag im Laufplan? Der Plan geht vor, ein von Hand eingetragener Lauf ruht solange.
const planDay = i => !!planNext() && planNow().days.includes(i);
// Geplanter Lauf für heute: { m } (0 = frei) oder { sess } aus dem Laufplan. null, wenn keiner geplant oder heute schon gelaufen
export function runToday() {
  const i = todayIdx(); if (ranToday()) return null;
  if (planDay(i)) { const s = planNext(); return { sess: s, name: sessName(s), sub: sessPos(s) }; }
  return i in D.runDays ? { m: D.runDays[i], name: runGoalName(D.runDays[i]) } : null;
}
export const runGoalName = m => m ? `${n(fmtGoal(m))} ${t("km")}` : t("run_free");
export function todaysProgram() {
  if (!D.programs.length) return null;
  const ti = todayIdx();
  return D.programs.find(x => (x.days || []).includes(ti)) || nextScheduled()?.p || D.programs[0];
}
function nextScheduled() {
  const ti = todayIdx();
  for (let k = 1; k <= 7; k++) { const d = (ti + k) % 7; const p = D.programs.find(x => (x.days || []).includes(d)); if (p) return { p, d }; }
  return null;
}
export function histName(h) {
  if (h.kind === "run") return t("run_one") + " · " + fmtKm(h.run.m) + " " + t("km");
  const p = D.programs.find(x => x.id === h.prog); return p ? fullName(p) : (h.name || ""); }
export function historyRow(h) {
  if (h.kind === "run") return `<div class="li"><button class="li-go" data-go="laufinfo/${h.id}"><span class="ic-box">${ic("run")}</span><span class="grow"><b>${esc(histName(h))}</b>
    <small>${ago(h.end)} · ${n(fmtTime(h.dur))} · ${n(fmtPace(h.dur / h.run.m))} /${t("km")}</small></span></button>
    <button class="ib danger" data-delh="${h.id}" aria-label="${t("delete")}">${ic("trash")}</button></div>`;
  return `<div class="li"><button class="li-go" data-share="${h.id}"><span class="ic-box">${ic("dumbbell")}</span><span class="grow"><b>${esc(histName(h))}</b>
    <small>${ago(h.end)} · ${n(fmtDur(h.dur))} ${t("min")} · ${h.vol ? n(fmtKg(h.vol)) + " " + t("kg") : n(h.sets.length) + " " + t("sets")}</small></span></button>
    <button class="ib danger" data-delh="${h.id}" aria-label="${t("delete")}">${ic("trash")}</button></div>`;
}
function weekStreak() {
  let k = 0, w = startOfWeek(Date.now());
  const has = ws => D.history.some(h => h.end >= ws && h.end < ws + 7 * DAY);
  if (!has(w)) w -= 7 * DAY;
  while (has(w)) { k++; w -= 7 * DAY; }
  return k;
}
function ago(ts) {
  const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / DAY);
  return d <= 0 ? t("today") : d === 1 ? t("yesterday") : t("days_ago", { n: d });
}
export function setLabel(s) {
  if (s.w && s.mode === "time") return `${fmtNum(s.kg, 1)} ${t("kg")} · ${s.t} ${t("sec")}`;
  if (s.w) return `${fmtNum(s.kg, 1)} ${t("kg")} × ${s.reps}`;
  return s.mode === "time" ? `${fmtClock(s.t)}` : `${s.reps} ${t("reps")}`;
}
const pct = (a, b) => { const d = (b - a) / a * 100; return (d >= 0 ? "+" : "") + fmtNum(d, 1) + "%"; };
function repHint(x) {
  const e = EX[x.ex];
  if (x.pct && maxFor(x.ex)) return t("hint_pct", { p: fmtNum(x.pct, 1), m: fmtNum(maxFor(x.ex), 1) });
  if (e.cat === "power") return t("hint_power");
  if (x.mode !== "reps" || e.cat === "warmup" || e.cat === "stretch") return "";
  return x.w ? t("hint_reps", { n: x.reps }) : t("hint_bw", { n: x.reps });
}
function allPRs() {
  const best = {}, out = [];
  for (const h of D.history) {
    const seen = {};
    for (const s of h.sets) { const sc = setScore(s); if (sc > 0 && (!seen[s.ex] || sc > setScore(seen[s.ex]))) seen[s.ex] = s; }
    for (const [ex, s] of Object.entries(seen)) {
      if (best[ex] === undefined || setScore(s) > best[ex]) { if (best[ex] !== undefined) out.push({ ex, set: s, date: h.end }); best[ex] = setScore(s); }
    }
  }
  const latest = {}; for (const r of out) latest[r.ex] = r;
  return Object.values(latest).sort((a, b) => b.date - a.date);
}
function recentPRs(k) { return allPRs().filter(r => Date.now() - r.date < 14 * DAY).slice(0, k); }

/* ===== Dashboard-Bausteine ===== */
export function weekBar() {
  const ti = todayIdx(), wk = startOfWeek(Date.now());
  const doneDays = new Set(D.history.filter(h => h.end >= wk).map(h => (new Date(h.end).getDay() + 6) % 7));
  return `<div class="week">${t("days_short").map((d, i) => {
    const ps = D.programs.filter(p => (p.days || []).includes(i));
    return `<button class="wd ${i === ti ? "today" : ""} ${doneDays.has(i) ? "done" : ""} ${ps.length || i in D.runDays || planDay(i) ? "planned" : ""}" data-sheet="day|${i}" aria-label="${t("days_long")[i]}">
      <span class="wd-n">${d}</span><span class="wd-m">${doneDays.has(i) ? ic("check") : `${ps.length ? `<b class="num">${ps.length}</b>` : ""}${i in D.runDays || planDay(i) ? ic("run") : ""}`}</span></button>`;
  }).join("")}</div>`;
}
export function sheet() {
  if (!U.sheet) return "";
  if (U.sheet === "ask" && U.ask) {
    const a = U.ask;
    return `<div class="sheet-back" data-closesheet></div><div class="ask" role="alertdialog" aria-modal="true" aria-labelledby="askT"><span class="ask-ic">${ic(a.icon || "info")}</span><h2 id="askT">${a.title}</h2>${a.text ? `<p>${a.text}</p>` : ""}${a.pct != null ? `<div class="rl-bar"><i style="width:${a.pct}%"></i></div>` : ""}
      <div class="ask-btns"><button class="btn ${a.keep || "primary"} lg" data-ask="no">${a.no}</button>${a.btns.map((b, k) => `<button class="btn ${b.cls || ""}" data-ask="${k}">${b.icon ? ic(b.icon) : ""} ${b.label}</button>`).join("")}</div></div>`;
  }
  const [kind, arg] = U.sheet.split("|");
  let body = "", foot = `<button class="btn primary lg" data-closesheet>${t("done")}</button>`;
  if (kind === "share" && U.share) {
    const s = U.share, h = D.history.find(x => x.id === s.id), sw = (k, label, sub, on, off) => `<div class="set-row ${off ? "off" : ""}"><span>${label}<small>${sub}</small></span><button class="switch ${on ? "on" : ""}" data-shset="${k}" ${off ? "disabled" : ""} role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`;
    body = `<h2>${t("share_title")}</h2><div class="share-pv ${s.fmt}">${s.url ? `<img class="${s.blob ? "" : "wait"}" src="${s.url}" alt="${t("share_title")}">${s.blob ? "" : `<span class="spin"></span>`}` : `<span class="spin"></span>`}</div>
      <div class="seg">${["story", "post"].map(f => `<button class="${s.fmt === f ? "on" : ""}" data-shfmt="${f}">${t("share_" + f)}</button>`).join("")}</div>
      ${h?.kind === "run" && h.run.path?.length ? `<div>${sw("route", t("share_route"), t("share_route_s"), s.route)}${sw("map", t("share_map"), t(s.noMap ? "share_map_no" : "share_map_s"), s.map && s.route, !s.route)}${sw("hide", t("share_hide"), t("share_hide_s"), s.hide && s.route, !s.route)}</div>` : ""}`;
    foot = `<div class="${s.can ? "grid-2 gap" : ""}"><button class="btn ${s.can ? "" : "primary lg"}" data-act="shareSave" ${s.blob ? "" : "disabled"}>${ic("download")} ${t("share_save")}</button>${s.can ? `<button class="btn primary" data-act="shareGo" ${s.blob ? "" : "disabled"}>${ic("share")} ${t("share_go")}</button>` : ""}</div>`;
  } else if (kind === "duel") {
    const s = duelSheet(U.sheet.split("|").slice(1)); if (!s) return ""; ({ body, foot } = s);
  } else if (kind === "day") {
    const i = +arg;
    body = `<h2>${t("assign_title", { d: t("days_long")[i] })}</h2><p class="muted small">${t("assign_hint")}</p>
      <div class="sheet-grp"><small class="eyebrow">${t("run_title")}</small>
        ${planNext() ? `<div class="set-row"><span>${t("rp_plan")}<small>${planTitle(planNow().key)}</small></span><button class="switch ${planDay(i) ? "on" : ""}" data-rpday="p|${i}" role="switch" aria-checked="${planDay(i)}" aria-label="${t("rp_plan")}"></button></div>` : ""}
        ${planDay(i) ? "" : `<div class="set-row"><span>${i in D.runDays ? `${t("run_one")} · ${runGoalName(D.runDays[i])}` : t("run_plan")}</span><button class="switch ${i in D.runDays ? "on" : ""}" data-rplan="${i}" role="switch" aria-checked="${i in D.runDays}" aria-label="${t("run_plan")}"></button></div>
        ${i in D.runDays ? `<div class="chips">${GOALS.map(g => `<button class="chip ${D.runDays[i] === g ? "on" : ""}" data-rgoal="${i}|${g}">${g ? `${n(fmtGoal(g))} ${t("km")}` : t("run_free")}</button>`).join("")}</div>${D.runDays[i] ? stepper("rday", D.runDays[i] / 1000, i + "|0.5", `${t("run_distance")} (${t("km")})`) : ""}` : ""}`}</div>
      ${programGroups().map(g => `<div class="sheet-grp"><small class="eyebrow">${esc(g.title)}</small>
        ${g.items.map(p => `<div class="set-row"><span>${esc(progName(p))}</span><button class="switch ${(p.days || []).includes(i) ? "on" : ""}" data-dayprog="${p.id}|${i}" role="switch" aria-checked="${(p.days || []).includes(i)}" aria-label="${esc(progName(p))}"></button></div>`).join("")}</div>`).join("")}
      ${D.programs.length ? "" : `<div class="empty small">${t("no_program")}</div>`}`;
  } else if (kind === "filter") {
    const count = filterEx(U).length;
    body = `<h2>${t("filter")}</h2>
      <div class="set-row"><span>${t("my_eq_only")}</span><button class="switch ${U.eqOnly ? "on" : ""}" data-act="eqOnly" role="switch" aria-checked="${U.eqOnly}" aria-label="${t("my_eq_only")}"></button></div>
      <small class="eyebrow">${t("category")}</small><div class="chips">${["all", "warmup", "strength", "power", "stretch"].map(c => `<button class="chip ${U.cat === c ? "on" : ""}" data-cat="${c}">${t("cat_" + c)}</button>`).join("")}</div>
      <small class="eyebrow">${t("muscle_group")}</small><div class="chips">${["all", "legs", "chest", "back", "shoulders", "arms", "core", "full"].map(m => `<button class="chip ${U.mu === m ? "on" : ""}" data-mu="${m}">${m === "all" ? t("all") : tt("mu", m)}</button>`).join("")}</div>
      <small class="eyebrow">${t("eq_filter")}</small><div class="chips">${["all", ...ALL_EQ].map(q => `<button class="chip ${U.eqF === q ? "on" : ""} ${q !== "all" && !D.profile.eq.includes(q) ? "missing" : ""}" data-eqf="${q}">${q === "all" ? t("all") : tt("eq", q)}</button>`).join("")}</div>`;
    foot = `<div class="grid-2 gap"><button class="btn" data-clearf="all">${t("reset_filter")}</button><button class="btn primary" data-closesheet>${t("show_n", { n: count })}</button></div>`;
  } else if (kind === "kp" && U.kp) {
    const k = U.kp, qs = k.quick;
    body = `<div class="kp"><small class="eyebrow">${esc(k.label)}</small>
      <div class="kp-disp"><b class="num">${esc(k.val || "0")}</b><span class="kp-cur"></span><small>${esc(k.unit)}</small></div>
      <div class="kp-quick">${qs.map(q => `<button data-kq="${q}">${q > 0 ? "+" : "−"}${fmtNum(Math.abs(q), 1)}</button>`).join("")}</div>
      <div class="kp-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-kk="${n}">${n}</button>`).join("")}
        <button data-kk="," ${k.dec ? "" : "disabled"}>,</button><button data-kk="0">0</button><button data-kk="del" aria-label="⌫">${ic("bksp")}</button></div></div>`;
    foot = `<button class="btn go lg" data-kok>${ic("check")} ${t("apply")}</button>`;
  } else if (kind === "list" && W.active) {
    body = `<h2>${t("list")}</h2>${runList()}`;
  } else if (kind === "info" && W.active) {
    const e = EX[cur().ex];
    body = `<h2>${esc(exName(e.id))}</h2>${media(e.id, "sheet-media")}<ol class="steps">${(e.steps[lang()] || e.steps.en).map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      <small class="muted">${t("target")}: ${e.tm.map(muscle).join(", ")}</small>`;
  }
  return `<div class="sheet-back" data-closesheet></div><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div><div class="sheet-body">${body}</div><div class="sheet-foot">${foot}</div></div>`;
}
function goalRing(done, goal) {
  const r = 42, c = 2 * Math.PI * r, f = Math.min(1, done / goal);
  return `<div class="goal-ring"><svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--s3)" stroke-width="10"/>
    <circle class="gr-arc" cx="50" cy="50" r="${r}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" style="--c:${c}"/></svg>
    <div class="gr-val"><b class="num">${Math.round(f * 100)}</b><small>%</small></div></div>`;
}
function activityBars() {
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, k) => day0.getTime() - (6 - k) * DAY);
  const mins = days.map(d => Math.round(D.history.filter(h => h.end >= d && h.end < d + DAY).reduce((a, h) => a + h.dur, 0) / 6e4));
  const max = Math.max(1, ...mins);
  return `<div class="act">${days.map((d, k) => `<div class="act-c"><span class="act-v num">${mins[k] || ""}</span>
    <div class="act-b"><i style="height:${Math.max(mins[k] ? 10 : 4, mins[k] / max * 100)}%;animation-delay:${k * 60}ms" class="${k === 6 ? "now" : ""}"></i></div>
    <span class="act-d">${t("days_short")[(new Date(d).getDay() + 6) % 7]}</span></div>`).join("")}</div>`;
}
function recommendedPlans() {
  const { goal, lvl } = D.profile, L_ = { beg: 0, int: 1, adv: 2 };
  return PLANS.filter(p => planFits(p)).map(p => ({ p, s: (p.goal === goal ? 3 : 0) + (p.lvl === lvl ? 2 : 0) - Math.abs(L_[p.lvl] - L_[lvl]) }))
    .filter(x => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.p);
}
function coverMosaic(p) {
  const ids = [...new Set(p.workouts.flatMap(w => w.main.length ? w.main.map(m => m.id) : w.cool))].slice(0, 3);
  return `<div class="mosaic m${ids.length}">${ids.map(id => `<div class="mo">${gif(id, true)}</div>`).join("")}</div>`;
}
function planCard(p) {
  const fits = planFits(p), days = new Set(p.workouts.flatMap(w => w.days)).size;
  const added = D.programs.some(x => x.planKey === p.key);
  return `<button class="card plan-card" data-go="plan/${p.key}">${coverMosaic(p)}
    <div class="pc-body"><div class="pc-top"><b>${esc(L(p.name))}</b>${added ? `<span class="tag ok">${ic("check")}</span>` : ""}</div>
      <div class="tags"><span class="tag accent">${t("lvl_" + p.lvl)}</span><span class="tag">${t("g_" + p.goal)}</span>${days ? `<span class="tag">${t("per_week_short", { n: days })}</span>` : ""}${fits ? "" : `<span class="tag warn">${t("needs")}…</span>`}</div></div></button>`;
}

const matchQ = (e, q) => { const qq = q.trim().toLowerCase(); return !qq || Object.values(e.name).some(v => v.toLowerCase().includes(qq)); };
export function filterEx({ cat, q, eqOnly, mu, eqF = "all" }) {
  return EXERCISES.filter(e => (cat === "all" || e.cat === cat) && (mu === "all" || e.mu === mu) && (eqF === "all" || e.eq.includes(eqF)) && (!eqOnly || canDo(e)) && matchQ(e, q));
}
export function pickList(pid, b) {
  const p = D.programs.find(x => x.id === pid);
  const all = U.pickAll ?? (D.profile.lvl === "adv");
  const mus = new Set((p?.items || []).filter(x => x.b === "main").map(x => EX[x.ex].mu));
  const have = new Set((p?.items || []).filter(x => x.b === b).map(x => x.ex));
  let list = EXERCISES.filter(e => canDo(e) && matchQ(e, U.pickQ) && !have.has(e.id));
  if (all) return list.filter(e => U.pickCat === "all" || e.cat === U.pickCat);
  if (b === "warm") list = list.filter(e => e.cat === "warmup" || (e.cat === "stretch" && /circle|dynamic|greatest/i.test(e.name.en)));
  else if (b === "cool") list = list.filter(e => e.cat === "stretch");
  else return list.filter(e => e.cat === "strength" || e.cat === "power");
  const score = e => (mus.has(e.mu) ? 2 : 0) + (e.mu === "full" ? 1 : 0);
  return list.sort((a, c) => score(c) - score(a));
}
export function libGrid() {
  const list = filterEx(U);
  return `<small class="muted count">${n(list.length)} ${t("results")}</small>` + (list.length
    ? `<div class="ex-grid">${list.map(e => `<button class="ex-tile ${canDo(e) ? "" : "na"}" data-ex="${e.id}"><div class="ex-img">${gif(e.id, true)}${canDo(e) ? "" : `<span class="na-badge">${t("not_avail")}</span>`}</div>
        <div class="ex-txt"><b>${esc(exName(e.id))}</b><small>${tt("mu", e.mu)} · ${tt("eq", e.eq[0])}</small></div></button>`).join("")}</div>`
    : `<div class="card empty small">${t("no_results")}</div>`);
}
export function pickRows(list, pid, b) {
  return list.length ? list.map(e => `<button class="li" data-pickadd="${pid}|${b}|${e.id}">${thumb(e.id)}<span class="grow"><b>${esc(exName(e.id))}</b><small>${tt("mu", e.mu)} · ${tt("eq", e.eq[0])}</small></span><span class="add-dot">${ic("plus")}</span></button>`).join("")
    : `<div class="empty small">${t("no_results")}</div>`;
}
const itemTxt = (y, kg) => (y.mode === "time" ? `${y.sets} × ${y.t} ${t("sec")}` : `${y.sets} × ${y.reps}`) + (y.w ? ` · ${fmtNum(kg, 1)} ${t("kg")}` : "");
function nextInfo() {
  const np = nextPos();
  if (np.i >= W.items.length) return null;
  const y = W.items[np.i];
  const same = np.i === W.i || groupOf(W.i).includes(np.i);
  const txt = (same ? `${t("set_x")} ${np.set} · ` : "") + itemTxt(y, np.i === W.i ? W.kg : (W.vals[np.i]?.kg ?? kgFor(y)));
  const label = np.i === W.i ? t("set_of", { a: np.set, b: y.sets }) : same ? t("superset") : t("next_ex");
  return { ex: y.ex, txt, label, i: np.i, set: np.set };
}
// Fortschritt als Segmente oben (eins pro Übung)
// Fortschritt oben: fertige Übungen rot, aktuelle füllt sich grün, Pause füllt sich blau
export function segFrac() {
  const x = cur(); if (!x) return 0;
  if (W.phase === "rest") return W.total ? 1 - W.left / W.total : 0;
  const live = x.mode === "time" && W.total && (W.running || W.left < W.total) ? 1 - W.left / W.total : 0;
  return Math.min(1, (doneSets(W.i) + live) / x.sets);
}
function segments() {
  const restAt = W.phase === "rest" ? (doneSets(W.i) >= W.items[W.i].sets && W.next ? W.next.i : W.i) : -1;
  return `<div class="segs">${W.items.map((y, i) => {
    const done = doneSets(i) >= y.sets;
    if (i === restAt) return `<i class="sg-rest"><b id="segCur" style="width:${(segFrac() * 100).toFixed(1)}%"></b></i>`;
    if (i === W.i && W.phase !== "rest") return `<i class="sg-cur"><b id="segCur" style="width:${(segFrac() * 100).toFixed(1)}%"></b></i>`;
    const d = done ? 1 : Math.min(1, doneSets(i) / y.sets);
    return `<i class="${done ? "sg-done" : d ? "sg-part" : ""}"><b style="width:${Math.round(d * 100)}%"></b></i>`;
  }).join("")}</div>`;
}
function runList() {
  return `<div class="list rl">${W.items.map((y, i) => {
    const st = i < W.i ? (doneSets(i) ? "done" : "skipped") : i === W.i ? "cur" : "todo";
    const g = groupOf(i);
    return `<button class="li rl-row ${st} b-${y.b} ${g.length > 1 ? "ss" : ""}" ${i === W.i ? "disabled" : `data-jump="${i}"`}>${thumb(y.ex)}
      <span class="grow"><b>${esc(exName(y.ex))}</b><small class="num">${itemTxt(y, W.vals[i]?.kg ?? kgFor(y))}</small></span>
      <span class="rl-st">${st === "done" ? ic("check") : st === "cur" ? ic("play") : st === "skipped" ? "–" : ""}</span></button>`;
  }).join("")}</div>`;
}
// Google-Drive-Abgleich in den Einstellungen
function driveCard() {
  const err = DS.err ? `<div class="note warn">${t("drive_err_" + DS.err)}</div>` : "";
  if (!driveOn()) return `<p class="muted small">${t("drive_info")}</p>
    <button class="btn go" data-act="driveConnect" ${DS.busy ? "disabled" : ""}>${ic("cloud")} ${DS.busy ? t("drive_busy") : t("drive_connect")}</button>${err}`;
  const last = DRIVE.last ? fmtDate(DRIVE.last, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–";
  return `<div class="set-row"><span class="grow"><b>${ic("cloud")} ${t("drive_on")}</b><small class="muted block">${esc(DRIVE.email || "")}</small></span></div>
    <div class="set-row"><span>${t("drive_last")}</span><span class="num muted">${DS.busy ? t("drive_busy") : last}</span></div>
    <div class="drive-btns"><button class="btn" data-act="driveSync" ${DS.busy ? "disabled" : ""}>${ic("refresh")} ${t("drive_now")}</button>
      <button class="btn sm danger" data-act="driveOff">${t("drive_off")}</button></div>
    <p class="muted small">${t("drive_auto")}</p>${err}`;
}
// Kleine, zugeklappte Anleitung: was der KI-Coach kann und wie man Groq verbindet
function aiGuide() {
  const li = (pre, n) => Array.from({ length: n }, (_, k) => `<li>${t(pre + (k + 1))}</li>`).join("");
  return `<details class="adv guide"><summary>${ic("info")}<span class="grow"><b>${t("guide_title")}</b><small>${t("guide_sub")}</small></span>${ic("chev")}</summary>
    <div class="guide-in"><b class="eyebrow">${t("without_ai")}</b><ul class="ai-steps">${li("can_free", 3)}</ul>
      <b class="eyebrow">${t("with_grok")}</b><ul class="ai-steps">${li("can_ai", 5)}</ul>
      <b class="eyebrow">${t("guide_setup")}</b><ol class="ai-steps">${li("ai_step", 4)}</ol>
      <p class="muted small">${t("guide_safe")}</p>
      ${hasAI() ? "" : `<button class="btn sm" data-act="aiOpen">${ic("spark")} ${t("ai_connect")}</button>`}</div></details>`;
}
// Steuerung unter der Uhr: − Zeit · Start/Pause · + Zeit
function clockCtl(step) {
  return `<div class="rest-adj"><button class="chip" data-radj="-${step}">${n("−" + step)}</button>
    <button class="playbtn ${W.running ? "on" : ""}" data-act="clock" aria-label="${W.running ? t("pause_btn") : t("resume")}">${ic(W.running ? "pause" : "play")}</button>
    <button class="chip" data-radj="${step}">${n("+" + step)}</button></div>`;
}
const R_ = 110, C_ = 2 * Math.PI * R_;
export function ring(left, total, label, color, attr = "", playable = false) {
  const off = C_ * (1 - (total ? left / total : 1));
  return `<div class="clock" ${attr} role="timer"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="${R_}" fill="none" stroke="var(--s3)" stroke-width="14"/>
    <circle id="ringArc" cx="125" cy="125" r="${R_}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C_}" stroke-dashoffset="${off}"/></svg>
    <span class="clock-v"><b id="clk" class="num" role="timer">${fmtClock(left)}</b>${label ? `<small>${label}</small>` : ""}</span></div>`;
}
export const RING_C = C_;
