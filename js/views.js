// Alle Bildschirme. Jede Funktion gibt HTML zurück; Klicks laufen über data-Attribute (siehe app.js).
import { D, EX, ALL_EQ, canDo, exerciseSessions, personalBest, setScore, startOfWeek, DAY, planByKey, planEquipment, planFits, maxFor, estimatedMax, kgFor, KEY_LIFTS, epley, round25 } from "./store.js";
import { PLANS } from "./plans.js";
import { EXERCISES } from "./data/exercises.js";
import { t, tt, lang, muscle, L, LANG_LIST } from "./i18n.js";
import { W, cur, doneSets } from "./workout.js";
import { ic, esc, exName, gif, thumb, fmtClock, fmtNum, fmtKg, fmtDur, fmtDate, lineChart, barChart, confetti } from "./ui.js";

// Zustand der Oberfläche (Filter, Bestätigungen)
export const U = { cat: "all", mu: "all", eqOnly: true, q: "", range: 0, confirm: null, pickAll: null, pickQ: "", pickCat: "all", allPlans: false, calcKg: 60, calcReps: 5, goalF: "all", eqF: "all", sheet: null };

/* ===== Namen von Programmen ===== */
const workoutOf = p => planByKey(p.planKey)?.workouts.find(w => w.key === p.wkey);
export const progName = p => (!p.planKey || p.renamed) ? (p.name || t("mine")) : L(workoutOf(p)?.name) || L(planByKey(p.planKey)?.name);
export const planName = p => p.planKey ? L(planByKey(p.planKey)?.name) : "";
// Voller Name (für Start, Verlauf): „Plan · Trainingstag“, wenn ein Plan mehrere Tage hat
export function fullName(p) {
  if (!p.planKey || p.renamed) return progName(p);
  const pl = planByKey(p.planKey);
  return pl && pl.workouts.length > 1 ? `${L(pl.name)} · ${progName(p)}` : progName(p);
}
const n = v => `<span class="num">${v}</span>`;

const tabbar = active => `<nav class="tabbar" aria-label="Menü">
  ${[["home", "home", "nav_home"], ["programs", "list", "nav_programs"], ["go", "play", "nav_go"], ["library", "book", "nav_library"], ["progress", "chart", "nav_progress"]]
    .map(([r, i, k]) => r === "go"
      ? `<button class="tab go" data-act="quickstart"><span class="dot">${ic(i)}</span>${t(k)}</button>`
      : `<button class="tab ${active === r ? "on" : ""}" data-go="${r}" ${active === r ? 'aria-current="page"' : ""}>${ic(i)}<span>${t(k)}</span></button>`).join("")}
</nav>`;
const top = (title, back, extra = "") =>
  `<div class="top-bar">${back ? `<button class="icon-btn flat" data-back="${back}" aria-label="Zurück">${ic("back", "flip")}</button>` : ""}<h1>${title}</h1>${extra}</div>`;
const stepper = (attr, val, step, label) =>
  `<div class="fld">${label ? `<small>${label}</small>` : ""}<div class="stepper"><button data-${attr}="-${step}" aria-label="−">−</button><output class="num">${fmtNum(val, 1)}</output><button data-${attr}="${step}" aria-label="+">+</button></div></div>`;
const liveBanner = () => W.active ? `<button class="live-banner" data-go="run">${ic("play")}<span>${t("live")}</span>${ic("chev", "flip")}</button>` : "";
const todayIdx = () => (new Date().getDay() + 6) % 7;
const kgStep = id => ["db", "kb"].includes(EX[id].eq[0]) ? 1 : 2.5;

/* ======================= Einrichtung ======================= */
const dots = k => `<div class="dots">${[1, 2, 3, 4].map(i => `<i class="${i <= k ? "on" : ""}"></i>`).join("")}</div>`;
const obFoot = next => D.profile.onboarded
  ? `<div class="foot"><button class="btn primary" data-back="settings">${t("save")}</button></div>`
  : `<div class="foot"><button class="btn primary" data-go="${next}">${t("cont")}</button></div>`;

export const views = {
  ob1() {
    return `<div class="ob">${dots(1)}
      <div class="logo">${ic("dumbbell")}</div>
      <h1>${t("ob_welcome")}<br>${t("ob_lang")}</h1><p>${t("ob_lang_sub")}</p>
      ${LANG_LIST.map(([l, nm, s]) =>
        `<button class="opt ${D.settings.lang === l ? "on" : ""}" data-lang="${l}"><span class="ic">${ic("globe")}</span><span class="grow">${nm}<small>${s}</small></span>${D.settings.lang === l ? ic("check") : ""}</button>`).join("")}
      ${obFoot("obp")}</div>`;
  },
  obp() {
    const p = D.profile;
    return `<div class="ob">${p.onboarded ? top(t("profile"), "settings") : dots(2) + `<h1>${t("ob_profile")}</h1>`}
      <p>${t("ob_profile_sub")}</p>
      <label class="flabel" for="pfName">${t("name")}</label>
      <input class="inp" id="pfName" data-input="name" placeholder="${t("your_name")}" value="${esc(p.name)}" autocomplete="given-name" maxlength="30">
      <div class="pf-grid">
        <div><span class="flabel">${t("bodyweight")} (${t("kg")})</span>${stepper("pf", p.bw, "bw|1")}</div>
        <div><span class="flabel">${t("height")} (${t("cm")}) · ${t("optional")}</span>${stepper("pf", p.height, "height|1")}</div>
      </div>
      ${p.onboarded ? `<div class="sec-title">${t("goal")}</div>${goalOpts()}<div class="sec-title">${t("level")}</div>${lvlSeg()}` : ""}
      ${obFoot("ob2")}</div>`;
  },
  ob2() {
    const p = D.profile;
    return `<div class="ob">${p.onboarded ? top(t("my_equipment"), "settings") : dots(3) + `<h1>${t("ob_equip")}</h1>`}
      <p>${t("ob_equip_sub")}</p>
      ${[["none", "body", "p_none"], ["home", "home2", "p_home"], ["gym", "gym", "p_gym"]].map(([k, i, key]) =>
        `<button class="opt ${p.preset === k ? "on" : ""}" data-preset="${k}"><span class="ic">${ic(i)}</span><span class="grow">${t(key)}<small>${t(key + "_s")}</small></span></button>`).join("")}
      <div class="sec-title">${t("or_pick")}</div>
      <div class="chips wrap">${ALL_EQ.map(k => `<button class="chip ${p.eq.includes(k) ? "on" : ""}" data-eq="${k}" ${k === "body" ? "disabled" : ""}>${tt("eq", k)}</button>`).join("")}</div>
      ${obFoot("ob3")}</div>`;
  },
  ob3() {
    return `<div class="ob">${dots(4)}<h1>${t("ob_goal")}</h1><p></p>${goalOpts()}
      <div class="sec-title">${t("level")}</div>${lvlSeg()}
      <div class="foot"><button class="btn primary" data-act="finishOnboarding">${t("go")}</button></div></div>`;
  },
  obdone() {
    const p = D.programs[0];
    const who = D.profile.name ? (lang() === "ar" ? " يا " : ", ") + esc(D.profile.name) : "";
    return `<div class="done-wrap">${confetti()}
      <div class="done-check">${ic("check")}</div>
      <h1>${t("done_title")}${who}!</h1><p>${t("done_sub")}</p>
      ${p ? `<div class="card prog" style="width:100%"><div class="pic">${ic("dumbbell")}</div><div class="grow"><b>${esc(planName(p) || progName(p))}</b><small>${D.programs.filter(x => x.plan === p.plan).map(x => esc(progName(x))).join(" · ")}</small></div></div>` : ""}
      <button class="btn primary" data-go="home">${t("open_app")}</button></div>`;
  },

  /* ======================= Start ======================= */
  home() {
    const name = D.profile.name;
    const hello = name ? `${t("hello")}${lang() === "ar" ? " يا " : ", "}${esc(name)}!` : t("hello") + "!";
    const ti = todayIdx(), now = Date.now(), wk = startOfWeek(now), lastWk = wk - 7 * DAY;
    const todays = D.programs.filter(p => (p.days || []).includes(ti));
    const thisW = D.history.filter(h => h.end >= wk), prevW = D.history.filter(h => h.end >= lastWk && h.end < wk);
    const sum = (a, f) => a.reduce((x, h) => x + f(h), 0);
    const doneDays = new Set(thisW.map(h => (new Date(h.end).getDay() + 6) % 7));
    const delta = (a, b, f = v => v) => { const d = a - b; return d ? `<em class="${d > 0 ? "up" : "down"}">${d > 0 ? "+" : "−"}${f(Math.abs(d))}</em>` : ""; };
    const prs = recentPRs(3);
    const next = nextScheduled();
    const hero = (p, label) => `<div class="hero">
        <div class="hero-txt"><small>${label}${p.planKey && !p.renamed ? " · " + esc(planName(p)) : ""}</small><h2>${esc(progName(p))}</h2>
          <div class="meta"><span>${ic("list")} ${n(p.items.length)} ${t("exercises")}</span><span>${ic("clock")} ${n(estMin(p))} ${t("min")}</span></div>
          <button class="btn" data-start="${p.id}">${ic("play")} ${t("start")}</button></div>
        <div class="hero-ic" aria-hidden="true">${ic("dumbbell")}</div></div>`;
    let heroHtml;
    if (!D.programs.length) heroHtml = `<div class="card empty">${ic("list")}<p>${t("no_program")}</p><button class="btn primary" data-go="programs">${t("create_program")}</button></div>`;
    else if (todays.length) heroHtml = hero(todays[0], t("today_workout")) + todays.slice(1).map(p => `<div class="card prog mini"><button class="pic" data-start="${p.id}" aria-label="${t("start")}">${ic("play")}</button><div class="grow"><b>${esc(fullName(p))}</b><small>${n(p.items.length)} ${t("exercises")} · ${n(estMin(p))} ${t("min")}</small></div></div>`).join("");
    else heroHtml = `<div class="rest-hero"><div><small>${t("today")}</small><h2>${t("today_rest")}</h2>
        ${next ? `<p class="muted small">${t("next_workout")}: <b>${esc(fullName(next.p))}</b> · ${t("days_long")[next.d]}</p>` : ""}</div>
        <button class="btn" data-go="programs">${ic("play")} ${t("other_workout")}</button></div>`;
    const planned = new Set(D.programs.flatMap(p => p.days || [])).size;
    const goalN = Math.max(planned, thisW.length, 1);
    return `<div class="scroll home">
      <div class="hello"><div><h1>${hello}</h1><div class="muted small">${t("hello_sub")}</div></div>
        <button class="icon-btn gear" data-go="settings" aria-label="${t("settings")}">${ic("gear")}</button></div>
      <div class="home-grid"><div class="col">
      ${liveBanner()}${heroHtml}
      <div class="sec-title">${t("week_plan")}<span class="streak">${ic("flame")} ${n(weekStreak())} ${t("streak_weeks")}</span></div>
      ${weekBar()}
      </div><div class="col">
      <div class="card goal-card">${goalRing(thisW.length, goalN)}
        <div class="goal-txt"><small>${t("week_goal")}</small><b>${t("goal_of", { a: n(thisW.length), b: n(goalN) })}</b>
          <div class="goal-stats">
            <span><small>${t("volume")}</small><b class="num" data-count="${Math.round(sum(thisW, h => h.vol))}">${fmtKg(sum(thisW, h => h.vol))}</b> ${t("kg")} ${delta(sum(thisW, h => h.vol), sum(prevW, h => h.vol), fmtKg)}</span>
            <span><small>${t("time")}</small><b class="num" data-count="${Math.round(sum(thisW, h => h.dur) / 6e4)}">${Math.round(sum(thisW, h => h.dur) / 6e4)}</b> ${t("min_short")} ${delta(Math.round(sum(thisW, h => h.dur) / 6e4), Math.round(sum(prevW, h => h.dur) / 6e4))}</span>
          </div></div></div>
      <div class="card"><div class="card-label">${t("activity")}</div>${activityBars()}</div>
      ${prs.length ? `<div class="sec-title">${t("records")}</div><div class="card">${prs.map(r => `<div class="list-item" data-ex="${r.ex}">${thumb(r.ex)}<div class="grow"><b>${esc(exName(r.ex))}</b><small>${ago(r.date)}</small></div><b class="num pr">${ic("trophy")} ${setLabel(r.set)}</b></div>`).join("")}</div>` : ""}
      <div class="sec-title">${t("recent")}${D.history.length > 3 ? `<a data-go="progress">${t("see_all")}</a>` : ""}</div>
      ${D.history.length ? `<div class="card">${D.history.slice(-3).reverse().map(historyRow).join("")}</div>`
        : `<div class="card empty small">${t("empty_home")}</div>`}
      </div></div>
    </div>${tabbar("home")}`;
  },

  day(arg) {
    const i = +arg;
    return `<div class="scroll">${top(t("assign_title", { d: t("days_long")[i] }), "home")}
      <p class="muted small">${t("assign_hint")}</p>
      ${programGroups().map(g => `<div class="card">${g.title ? `<div class="card-label">${esc(g.title)}</div>` : ""}
        ${g.items.map(p => `<div class="row"><b>${esc(progName(p))}</b><button class="switch ${(p.days || []).includes(i) ? "on" : ""}" data-dayprog="${p.id}|${i}" role="switch" aria-checked="${(p.days || []).includes(i)}" aria-label="${esc(progName(p))}"></button></div>`).join("")}</div>`).join("")}
      ${D.programs.length ? "" : `<div class="card empty small">${t("no_program")}</div>`}
      <button class="btn primary" data-go="home">${t("done")}</button></div>`;
  },

  /* ======================= Programme ======================= */
  programs() {
    const plans = (U.allPlans ? PLANS : PLANS.filter(p => planFits(p))).filter(p => U.goalF === "all" || p.goal === U.goalF);
    const rec = recommendedPlans();
    return `<div class="scroll">
      ${top(t("nav_programs"), null, `<button class="icon-btn" data-act="newProgram" aria-label="${t("new_program")}">${ic("plus")}</button>`)}
      ${liveBanner()}
      ${D.programs.length ? `<div class="sec-title">${t("my_programs")}</div>` : ""}
      ${programGroups().map(g => `<div class="card group">${g.title ? `<div class="group-head"><b>${esc(g.title)}</b>${g.plan ? `<span class="tag">${t("lvl_" + g.plan.lvl)}</span>` : ""}</div>` : ""}
        ${g.items.map(p => `<div class="prog-row"><button class="pic" data-start="${p.id}" aria-label="${t("start")}">${ic("play")}</button>
          <button class="grow plain" data-go="edit/${p.id}"><b>${esc(progName(p))}</b>
          <small>${n(p.items.length)} ${t("exercises")} · ${n(estMin(p))} ${t("min")}${(p.days || []).length ? ` · ${p.days.map(d => t("days_short")[d]).join(" ")}` : ""}</small></button>
          <button class="icon-btn flat" data-go="edit/${p.id}" aria-label="${t("edit")}">${ic("chev", "flip")}</button></div>`).join("")}</div>`).join("")}
      <button class="btn add" data-act="newProgram">${ic("plus")} ${t("new_program")}</button>
      ${rec.length ? `<div class="sec-title">${t("for_you")}</div><div class="plan-grid">${rec.map(planCard).join("")}</div>` : ""}
      <div class="sec-title">${t("templates")}<a data-act="allPlans">${U.allPlans ? t("show_fitting") : t("show_all_plans")}</a></div>
      <div class="chips">${["all", "strength", "muscle", "power", "fit", "lose"].map(g => `<button class="chip ${U.goalF === g ? "on" : ""}" data-goalf="${g}">${g === "all" ? t("all_goals") : t("g_" + g)}</button>`).join("")}</div>
      <div class="plan-grid">${plans.map(planCard).join("")}</div>
    </div>${tabbar("programs")}`;
  },
  edit(id) {
    const p = D.programs.find(x => x.id === id);
    if (!p) return views.programs();
    const blocks = [["warm", "blk_warm", "warm"], ["main", "blk_main", ""], ["cool", "blk_cool", "cool"]];
    const card = (x, i) => {
      const max = maxFor(x.ex);
      return `<div class="card ex-edit" data-idx="${i}">
      <div class="head"><span class="drag" data-drag="${i}" title="${t("drag_hint")}" aria-label="${t("drag_hint")}">${ic("grip")}</span>${thumb(x.ex)}<button class="grow plain" data-ex="${x.ex}"><b>${esc(exName(x.ex))}</b></button>
        <div class="tools">
          <button class="icon-btn sm flat" data-mv="${i}|-1" aria-label="${t("move_up")}" ${i === 0 ? "disabled" : ""}>${ic("up")}</button>
          <button class="icon-btn sm flat" data-mv="${i}|1" aria-label="${t("move_down")}" ${i === p.items.length - 1 ? "disabled" : ""}>${ic("down")}</button>
          <button class="icon-btn sm flat danger" data-rm="${i}" aria-label="${t("remove")}">${ic("trash")}</button></div></div>
      <div class="seg">${["reps", "time"].map(m => `<button class="${x.mode === m ? "on" : ""}" data-mode="${i}|${m}">${ic(m === "reps" ? "list" : "clock")} ${t("m_" + m)}</button>`).join("")}</div>
      <div class="wrow"><span>${ic("dumbbell")} ${t("with_weight")}</span><button class="switch ${x.w ? "on" : ""}" data-w="${i}" role="switch" aria-checked="${x.w}" aria-label="${t("with_weight")}"></button></div>
      ${x.w ? `<div class="wrow"><span>${ic("target")} ${t("pct_max")}</span><button class="switch ${x.pct ? "on" : ""}" data-pctw="${i}" role="switch" aria-checked="${!!x.pct}" aria-label="${t("pct_max")}"></button></div>` : ""}
      <div class="fields" style="grid-template-columns:repeat(${x.w ? 4 : 3},1fr)">
        ${stepper("st", x.sets, `${i}|sets|1`, t("sets"))}
        ${x.mode === "reps" ? stepper("st", x.reps, `${i}|reps|1`, t("reps")) : stepper("st", x.t, `${i}|t|5`, t("sec"))}
        ${x.w ? (x.pct ? stepper("st", x.pct, `${i}|pct|2.5`, "%") : stepper("st", x.kg, `${i}|kg|${kgStep(x.ex)}`, t("kg"))) : ""}
        ${stepper("st", x.rest, `${i}|rest|15`, t("rest"))}
      </div>
      ${x.w && x.pct ? `<div class="pct-note small">${max ? `= <b class="num">${fmtNum(kgFor(x), 1)} ${t("kg")}</b> (${t("my_max")}: ${fmtNum(max, 1)} ${t("kg")})` : `<a data-go="ex/${x.ex}">${t("max_missing")}</a>`}</div>` : ""}
      </div>`;
    };
    return `<div class="scroll">
      ${top(t("edit_program"), "programs")}
      <label class="flabel" for="pgName">${t("program_name")}</label>
      <input class="inp" id="pgName" data-input="pgname" value="${esc(progName(p))}" maxlength="40">
      <div class="sec-title">${t("days")}</div>
      <div class="daypick">${t("days_short").map((d, i) => `<button class="chip ${(p.days || []).includes(i) ? "on" : ""}" data-day="${i}">${d}</button>`).join("")}</div>
      ${blocks.map(([b, k, c]) => {
        const list = p.items.map((x, i) => [x, i]).filter(([x]) => x.b === b);
        return `<div class="blk ${c}" data-b="${b}">${t(k)}</div><div class="muted small blk-hint">${t(k + "_hint")}</div>
          ${list.length ? list.map(([x, i]) => card(x, i)).join("") : `<div class="muted small blk-empty">${t("empty_block")}</div>`}
          <div class="btn-row blk-end">
            <button class="btn add" data-go="pick/${p.id}/${b}">${ic("plus")} ${t("add_exercise")}</button>
            ${b === "warm" ? `<button class="btn add" data-act="suggestWarm">${ic("sparkle")} ${t("suggest_warmup")}</button>` : ""}
            ${b === "cool" ? `<button class="btn add" data-act="suggestCool">${ic("sparkle")} ${t("suggest_cool")}</button>` : ""}
          </div>`;
      }).join("")}
      <button class="btn ghost danger-text" data-act="deleteProgram">${ic("trash")} ${U.confirm === "del" ? t("confirm_delete") : t("delete_program")}</button>
      <div class="sticky"><div class="sumline">
        <div><small>${t("exercises")}</small><b class="num">${p.items.length}</b></div>
        <div><small>${t("sets")}</small><b class="num">${p.items.reduce((a, x) => a + x.sets, 0)}</b></div>
        <div><small>${t("duration")}</small><b class="num">${estMin(p)} ${t("min")}</b></div></div>
        <div class="btn-row"><button class="btn" data-act="saveProgram">${t("save")}</button><button class="btn primary" data-start="${p.id}" ${p.items.length ? "" : "disabled"}>${ic("play")} ${t("start_program")}</button></div>
      </div></div>`;
  },

  pick(arg) {
    const [pid, b] = arg.split("/");
    const all = U.pickAll ?? (D.profile.lvl === "adv");
    return `<div class="scroll">
      ${top(t("add_exercise") + " · " + t(b === "warm" ? "blk_warm" : b === "cool" ? "blk_cool" : "blk_main"), "edit/" + pid)}
      <div class="seg" style="margin-bottom:10px">${[[false, "pick_fitting"], [true, "pick_all"]].map(([v, k]) => `<button class="${all === v ? "on" : ""}" data-pickall="${v}">${t(k)}</button>`).join("")}</div>
      <div class="search">${ic("search")}<input id="pickQ" data-input="pickq" type="search" placeholder="${t("search")}" value="${esc(U.pickQ)}" aria-label="${t("search")}"></div>
      ${all ? `<div class="chips">${["all", "warmup", "strength", "power", "stretch"].map(c => `<button class="chip ${U.pickCat === c ? "on" : ""}" data-pickcat="${c}">${t("cat_" + c)}</button>`).join("")}</div>` : ""}
      <div class="card" id="pickList">${pickRows(pickList(pid, b), pid, b)}</div></div>`;
  },

  /* ======================= Bibliothek ======================= */
  library() {
    return `<div class="scroll">
      ${top(t("nav_library"))}
      <div class="search">${ic("search")}<input id="libQ" data-input="libq" type="search" placeholder="${t("search")}" value="${esc(U.q)}" aria-label="${t("search")}"></div>
      <div class="chips">${["all", "warmup", "strength", "power", "stretch"].map(c => `<button class="chip ${U.cat === c ? "on" : ""}" data-cat="${c}">${t("cat_" + c)}</button>`).join("")}</div>
      <div class="chips"><button class="chip ${U.eqOnly ? "on" : ""}" data-act="eqOnly">${ic("dumbbell")} ${t("my_eq_only")}</button>
        ${["all", "legs", "chest", "back", "shoulders", "arms", "core", "full"].map(m => `<button class="chip ${U.mu === m ? "on" : ""}" data-mu="${m}">${m === "all" ? t("cat_all") : tt("mu", m)}</button>`).join("")}</div>
      <div class="chips"><span class="chip-label">${t("eq_filter")}</span>${["all", ...ALL_EQ].map(q => `<button class="chip ${U.eqF === q ? "on" : ""} ${q !== "all" && !D.profile.eq.includes(q) ? "missing" : ""}" data-eqf="${q}">${q === "all" ? t("cat_all") : tt("eq", q)}</button>`).join("")}</div>
      <div id="libList">${libGrid()}</div>
    </div>${tabbar("library")}`;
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
    return `<div class="scroll">
      ${top(esc(exName(id)), "back")}
      <div class="gif-big">${gif(id)}</div>
      <div class="tags"><span class="chip on">${tt("mu", e.mu)}</span>${e.eq.map(q => `<span class="chip ${D.profile.eq.includes(q) ? "" : "missing"}">${tt("eq", q)}</span>`).join("")}<span class="chip">${t("cat_" + e.cat)}</span></div>
      ${canDo(e) ? "" : `<div class="na-note">${ic("dumbbell")}<div class="grow"><b>${t("not_avail_hint")}</b>
        <div class="chips wrap" style="padding:6px 0 0">${e.eq.filter(q => !D.profile.eq.includes(q)).map(q => `<button class="chip on" data-addeq="${q}">${ic("plus")} ${tt("eq", q)}</button>`).join("")}</div>
        <small class="muted">${t("add_eq")}</small></div></div>`}
      <div class="card"><div class="kpi"><div><div class="muted small">${t("my_progress")}${pb ? " · " + t("best") : ""}</div><b class="num">${pb ? setLabel(pb.set) : "–"}</b></div>
        ${vals.length > 1 && vals[0] ? `<span class="badge num">${pct(vals[0], vals[vals.length - 1])}</span>` : ""}</div>
        ${ses.length ? `<div class="seg" style="margin:8px 0">${t("range").map((r, i) => `<button class="${U.range === i ? "on" : ""}" data-range="${i}">${r}</button>`).join("")}</div>
          ${lineChart(vals, labels)}<div class="muted small center">${unit}</div>` : `<p class="muted small">${t("no_history")}</p>`}</div>
      ${weighted ? `<div class="card max-card"><div class="grow"><b>${t("my_max")}</b>
          <div class="muted small">${D.maxes[id] ? "" : est ? `${t("est_max")} ${t("from_history")}: ${fmtNum(est, 1)} ${t("kg")}` : t("not_set")}</div></div>
        ${stepper("max", D.maxes[id] || est || 0, `${id}|2.5`, "")}</div>` : ""}
      <div class="sec-title">${t("target")}</div>
      <div class="card small"><b>${e.tm.map(muscle).join(", ")}</b>${e.sm.length ? `<div class="muted">${t("secondary")}: ${e.sm.map(muscle).join(", ")}</div>` : ""}</div>
      <div class="sec-title">${t("instructions")}</div>
      <div class="card"><ol class="steps">${(e.steps[lang()] || e.steps.en).map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>
      ${ses.length ? `<div class="sec-title">${t("history")}</div><div class="card">${ses.slice(-6).reverse().map(s => `<div class="hist-row"><span class="num muted">${fmtDate(s.date)}</span><b class="num">${s.sets.map(setLabel).join(" · ")}</b></div>`).join("")}</div>` : ""}
      <button class="btn primary" data-go="addto/${id}">${ic("plus")} ${t("add_to_program")}</button>
    </div>${tabbar("library")}`;
  },

  addto(id) {
    return `<div class="scroll">${top(t("choose_program"), "ex/" + id)}
      <div class="card list-item-flat">${thumb(id)}<b>${esc(exName(id))}</b></div>
      ${D.programs.map(p => `<button class="card prog plain-card" data-addto="${p.id}|${id}"><div class="pic">${ic("plus")}</div><div class="grow"><b>${esc(fullName(p))}</b><small>${n(p.items.length)} ${t("exercises")}</small></div></button>`).join("")}
      <button class="btn add" data-act="newProgramWith" data-ex="${id}">${ic("plus")} ${t("new_program")}</button></div>`;
  },

  /* ======================= Maximalwerte ======================= */
  maxes() {
    const ids = [...new Set([...KEY_LIFTS, ...Object.keys(D.maxes)])].filter(id => EX[id]);
    const est = round25(epley(U.calcKg, U.calcReps));
    return `<div class="scroll">${top(t("maxes"), "settings")}
      <p class="muted small">${t("maxes_intro")}</p>
      <div class="card"><b>${t("calc_title")}</b><div class="muted small" style="margin:4px 0 10px">${t("calc_hint")}</div>
        <div class="pf-grid" style="margin-top:0">${stepper("calc", U.calcKg, "calcKg|2.5", t("weight") + " (" + t("kg") + ")")}${stepper("calc", U.calcReps, "calcReps|1", t("reps"))}</div>
        <div class="calc-res">${t("est_max")}: <b class="num">${fmtNum(est, 1)} ${t("kg")}</b></div></div>
      <div class="card">${ids.map(id => {
        const e = estimatedMax(id);
        return `<div class="max-row">${thumb(id)}<div class="grow"><b>${esc(exName(id))}</b>
          <small class="muted">${D.maxes[id] ? "" : e ? `${t("from_history")}: ${fmtNum(e, 1)} ${t("kg")}` : t("not_set")}</small></div>
          ${stepper("max", D.maxes[id] || e || 0, `${id}|2.5`, "")}</div>`;
      }).join("")}</div></div>`;
  },

  /* ======================= Training ======================= */
  run() {
    if (!W.active) return views.home();
    const x = cur(), e = EX[x.ex], nx = nextInfo();
    const head = `<div class="run-top"><button class="icon-btn flat" data-go="home" aria-label="Zurück">${ic("back", "flip")}</button>
      <div class="t">${esc(W.name || "")}<br><span class="num" id="elapsed">${fmtClock((Date.now() - W.start) / 1000)}</span></div>
      <button class="icon-btn flat" data-act="endWorkout" aria-label="${t("end_workout")}">${ic("stop")}</button></div>
      <div class="run-bar"><i style="width:${progressPct()}%"></i></div>
      ${U.confirm === "end" ? `<button class="confirm-bar" data-act="endWorkout">${t("end_confirm")}</button>` : ""}`;
    if (W.phase === "rest") {
      const burst = W.flash && Date.now() - W.flash < 1400 ? `<div class="burst" aria-hidden="true"><span>${ic("check")}</span></div>` : "";
      return `<div class="run rest-screen">${burst}${head}
        <div class="run-l"><h2>${t("rest_now")}</h2>
        ${ring(W.left, W.total, W.running ? t("left") : t("paused"), "var(--rest)")}
        <div class="ctrls"><button class="chip" data-radj="-15">${n("−15")} ${t("sec")}</button>
          <button class="chip round" data-act="clock" aria-label="${W.running ? t("pause_btn") : t("resume")}">${ic(W.running ? "pause" : "play")}</button>
          <button class="chip" data-radj="15">${n("+15")} ${t("sec")}</button></div></div>
        <div class="run-r">${nx ? `<div class="card next-card">${thumb(nx.ex)}<div class="grow"><div class="muted small">${t("next")}</div><b>${esc(exName(nx.ex))}</b><div class="muted small num">${nx.txt}</div></div></div>` : ""}
        <button class="btn skip wide" data-act="skipRest">${ic("skip", "flip")} ${t("skip")}</button>
        ${runList()}</div></div>`;
    }
    const sugg = W.sugg ? `<button class="sugg" data-act="applySugg">${ic("sparkle")} ${t("suggestion")}: <b class="num">${W.sugg.kind === "kg" ? fmtNum(W.sugg.val, 1) + " " + t("kg") : W.sugg.kind === "reps" ? W.sugg.val + " " + t("reps") : W.sugg.val + " " + t("sec")}</b></button>` : "";
    const title = `<h2>${esc(exName(x.ex))}</h2><div class="setinfo">${t("set_x")} ${n(W.set)} ${t("of")} ${n(x.sets)}</div>`;
    const hint = repHint(x) ? `<div class="hint">${ic("sparkle")}<span>${repHint(x)}</span></div>` : "";
    const skipBtn = `<button class="btn skip" data-act="skipEx" aria-label="${t("skip_ex")}">${ic("skip", "flip")} ${t("skip")}</button>`;
    const fresh = W.flash && Date.now() - W.flash < 1400;
    if (x.mode === "time") {
      const started = W.left < W.total || W.running;
      return `<div class="run">${head}
        <div class="run-l"><div class="gif-big short">${gif(x.ex)}</div>${title}${sugg}
        ${x.w ? `<div class="cur-inputs one">${stepper("cur", W.kg, `kg|${kgStep(x.ex)}`, t("weight") + " (" + t("kg") + ")")}</div>` : ""}</div>
        <div class="run-r">${ring(W.left, W.total, W.running ? t("hold") : started ? t("paused") : t("get_ready"), "var(--accent)")}
        <div class="act-row"><button class="btn primary" data-act="clock">${ic(W.running ? "pause" : "play")} ${W.running ? t("pause_btn") : started ? t("resume") : t("start_timer")}</button>
          ${started ? `<button class="btn ok sq" data-act="setDone" aria-label="${t("set_done")}">${ic("check")}</button>` : ""}${skipBtn}</div>
        ${runList()}</div></div>`;
    }
    const rows = Array.from({ length: x.sets }, (_, k) => k + 1).map(s => {
      const log = [...W.logs].reverse().find(l => l.i === W.i && l.set === s);
      const done = s < W.set, isCur = s === W.set;
      return `<tr class="${done ? "done" : isCur ? "cur" : ""}${done && s === W.set - 1 && fresh ? " just" : ""}"><td class="num">${s}</td>${x.w ? `<td class="num">${fmtNum(done && log ? log.kg : W.kg, 1)} ${t("kg")}</td>` : ""}<td class="num">${done && log ? log.reps : W.reps}</td><td class="ck">${done ? ic("check") : ""}</td></tr>`;
    }).join("");
    return `<div class="run">${head}
      <div class="run-l"><div class="gif-big">${gif(x.ex)}</div>${title}${sugg}${hint}</div>
      <div class="run-r"><table class="sets-table"><thead><tr><th>${t("set_x")}</th>${x.w ? `<th>${t("weight")}</th>` : ""}<th>${t("reps")}</th><th></th></tr></thead><tbody>${rows}</tbody></table>
      <div class="cur-inputs ${x.w ? "" : "one"}">
        ${x.w ? stepper("cur", W.kg, `kg|${kgStep(x.ex)}`, t("weight") + " (" + t("kg") + ")") : ""}
        ${stepper("cur", W.reps, "reps|1", t("reps"))}</div>
      <div class="act-row"><button class="btn primary big" data-act="setDone">${ic("check")} ${t("set_done")}</button>${skipBtn}</div>
      ${runList()}</div></div>`;
  },

  finish() {
    const r = W.result;
    if (!r) return views.home();
    return `<div class="done-wrap scrolly">${confetti()}
      <div class="done-check">${ic("check")}</div>
      <h1>${t("finish_title")}</h1><p>${t("finish_sub")}</p>
      <div class="sumgrid">
        <div class="stat"><small>${t("time")} (${t("min")})</small><b class="num">${fmtDur(r.dur)}</b></div>
        <div class="stat"><small>${t("sets")}</small><b class="num">${r.sets.length}</b></div>
        <div class="stat"><small>${t("volume")} (${t("kg")})</small><b class="num">${fmtKg(r.vol)}</b></div>
        <div class="stat"><small>${t("exercises")}</small><b class="num">${new Set(r.sets.map(s => s.ex)).size}</b></div>
      </div>
      ${r.prs.map(p => `<div class="card pr-card">${thumb(p.ex)}<div class="grow"><div class="small pr">${ic("trophy")} ${t("new_pr")}</div><b>${esc(exName(p.ex))}</b></div><b class="num pr">${setLabel(p.set)}</b></div>`).join("")}
      <div class="muted small feel-q">${t("how_felt")}</div>
      <div class="feel">${["easy", "ok", "hard"].map(f => `<button class="chip ${r.feel === f ? "on" : ""}" data-feel="${f}">${t("feel_" + f)}</button>`).join("")}</div>
      <button class="btn primary" data-go="home">${t("back_home")}</button></div>`;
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
    const byProg = {}; for (const h of inR) { const k = histName(h); byProg[k] = (byProg[k] || 0) + 1; }
    const prList = allPRs().slice(0, 8);
    const bw = D.bwLog.slice(-20);
    return `<div class="scroll">
      ${top(t("nav_progress"))}
      <div class="seg" style="margin-bottom:12px">${t("range").map((r, i) => `<button class="${R === i ? "on" : ""}" data-range="${i}">${r}</button>`).join("")}</div>
      <div class="stats3">
        <div class="stat"><small>${t("workouts")}</small><b class="num">${inR.length}</b></div>
        <div class="stat"><small>${t("volume")} (${t("kg")})</small><b class="num">${fmtKg(inR.reduce((a, h) => a + h.vol, 0))}</b></div>
        <div class="stat"><small>${t("time")} (${t("h")})</small><b class="num">${fmtNum(inR.reduce((a, h) => a + h.dur, 0) / 36e5, 1)}</b></div></div>
      <div class="card"><div class="card-label">${t("vol_trend")}</div>${barChart(per(h => h.vol), labels)}</div>
      <div class="card"><div class="card-label">${t("freq")}</div>${barChart(per(() => 1), labels)}</div>
      <div class="card"><div class="card-label">${t("muscles")}</div>
        ${Object.keys(mus).length ? Object.entries(mus).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<div class="mrow"><div><span>${tt("mu", m)}</span><span class="num muted">${v}</span></div><div class="bar"><i style="width:${Math.round(v / musTot * 100)}%"></i></div></div>`).join("") : `<p class="muted small">${t("no_data")}</p>`}</div>
      ${Object.keys(byProg).length ? `<div class="sec-title">${t("by_program")}</div><div class="card">${Object.entries(byProg).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="list-item"><div class="thumb ic-thumb">${ic("dumbbell")}</div><div class="grow"><b>${esc(k)}</b></div><span class="num muted">${v}</span></div>`).join("")}</div>` : ""}
      <div class="sec-title">${t("body_weight")}</div>
      <div class="card">${bw.length > 1 ? lineChart(bw.map(b => b.kg), bw.map(b => fmtDate(b.d))) : bw.length ? `<b class="num">${fmtNum(bw[0].kg, 1)} ${t("kg")}</b>` : `<p class="muted small">${t("no_data")}</p>`}
        <div class="bw-add">${stepper("bw", D.profile.bw, "0.5", "")}<button class="btn primary" data-act="addBw">${ic("plus")} ${t("add_entry")}</button></div></div>
      ${prList.length ? `<div class="sec-title">${t("prs")}</div><div class="card">${prList.map(r => `<div class="list-item" data-ex="${r.ex}">${thumb(r.ex)}<div class="grow"><b>${esc(exName(r.ex))}</b><small>${fmtDate(r.date)}</small></div><b class="num pr">${setLabel(r.set)}</b></div>`).join("")}</div>` : ""}
      ${D.history.length ? `<div class="sec-title">${t("history_all")}</div><div class="card">${D.history.slice(-30).reverse().map(historyRow).join("")}</div>` : ""}
    </div>${tabbar("progress")}`;
  },

  /* ======================= Einstellungen ======================= */
  settings() {
    const p = D.profile, s = D.settings;
    const sw = (k, label) => `<div class="row"><b>${label}</b><button class="switch ${s[k] ? "on" : ""}" data-tog="${k}" role="switch" aria-checked="${s[k]}" aria-label="${label}"></button></div>`;
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${s[k] === v ? "on" : ""}" data-set="${k}|${v}">${l}</button>`).join("")}</div>`;
    return `<div class="scroll">
      ${top(t("settings"), "home")}
      <div class="card profile-card"><div class="avatar big">${p.name ? esc(p.name.trim()[0].toUpperCase()) : ic("user")}</div>
        <div class="grow"><b>${esc(p.name) || t("your_name")}</b><div class="muted small">${n(fmtNum(p.bw, 1))} ${t("kg")} · ${t("g_" + p.goal)} · ${t("lvl_" + p.lvl)}</div></div>
        <button class="chip" data-go="obp">${t("edit")}</button></div>
      <div class="sec-title">${t("week_plan")}</div>
      ${weekBar()}
      <div class="sec-title">${t("my_equipment")}</div>
      <div class="card"><div class="chips wrap" style="padding:0">${ALL_EQ.map(k => `<button class="chip ${p.eq.includes(k) ? "on" : ""}" data-eq="${k}" ${k === "body" ? "disabled" : ""}>${tt("eq", k)}</button>`).join("")}</div></div>
      <div class="card"><button class="row plain" data-go="maxes"><b>${t("maxes")}</b><span class="row-val">${Object.keys(D.maxes).length || ""} ${ic("chev", "flip")}</span></button></div>
      <div class="card">
        <div class="row"><b>${t("language")}</b>${seg("lang", [["ar", "ع"], ["de", "DE"], ["en", "EN"], ["tr", "TR"]])}</div>
        <div class="row"><b>${t("appearance")}</b>${seg("theme", [["dark", t("dark")], ["light", t("light")]])}</div>
        <div class="row"><b>${t("accent")}</b>${seg("accent", [["red", t("red")], ["gold", t("gold")]])}</div>
        ${sw("sound", t("tap_sounds"))}${sw("vib", t("vibration"))}${sw("wake", t("keep_awake"))}
      </div>
      <div class="sec-title">${t("backup")}</div>
      <div class="card">
        <button class="row plain" data-act="export"><b>${t("export")}</b>${ic("download")}</button>
        <label class="row plain" for="importFile"><b>${t("import")}</b>${ic("upload")}</label>
        <input type="file" id="importFile" accept="application/json,.json" hidden>
        <button class="row plain danger-text" data-act="reset"><b>${U.confirm === "reset" ? t("reset_confirm") : t("reset")}</b>${ic("trash")}</button>
      </div>
      <p class="muted small center">${t("about")} · ${t("version")} 1.2</p>
    </div>`;
  }
};

/* ======================= Hilfsfunktionen ======================= */
function goalOpts() {
  return [["strength", "trophy"], ["muscle", "dumbbell"], ["fit", "flame"], ["lose", "target"]].map(([g, i]) =>
    `<button class="opt ${D.profile.goal === g ? "on" : ""}" data-goal="${g}"><span class="ic">${ic(i)}</span><span class="grow">${t("g_" + g)}</span></button>`).join("");
}
function lvlSeg() {
  return `<div class="seg">${["beg", "int", "adv"].map(l => `<button class="${D.profile.lvl === l ? "on" : ""}" data-lvl="${l}">${t("lvl_" + l)}</button>`).join("")}</div>`;
}
// Programme nach Plan gruppieren (eigene Programme ohne Überschrift zuletzt)
export function programGroups() {
  const groups = [], byPlan = {};
  for (const p of D.programs) {
    if (p.plan) {
      if (!byPlan[p.plan]) { byPlan[p.plan] = { title: planName(p), plan: planByKey(p.planKey), items: [] }; groups.push(byPlan[p.plan]); }
      byPlan[p.plan].items.push(p);
    }
  }
  const own = D.programs.filter(p => !p.plan);
  if (own.length) groups.push({ title: "", plan: null, items: own });
  return groups;
}
export function estMin(p) {
  const s = p.items.reduce((a, x) => a + x.sets * ((x.mode === "time" ? x.t : x.reps * 3.5) + x.rest), 0);
  return Math.max(1, Math.round(s / 60));
}
// Programm für heute, sonst das nächste geplante, sonst das erste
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
function histName(h) { const p = D.programs.find(x => x.id === h.prog); return p ? fullName(p) : (h.name || ""); }
function historyRow(h) {
  const confirm = U.confirm === "h" + h.id;
  return `<div class="list-item hist"><div class="thumb ic-thumb">${ic("dumbbell")}</div><div class="grow"><b>${esc(histName(h))}</b>
    <small>${ago(h.end)} · ${n(fmtDur(h.dur))} ${t("min")} · ${h.vol ? n(fmtKg(h.vol)) + " " + t("kg") : n(h.sets.length) + " " + t("sets")}</small></div>
    <button class="icon-btn sm ${confirm ? "danger-solid" : "flat danger"}" data-delh="${h.id}" aria-label="${confirm ? t("confirm_again") : t("delete")}">${confirm ? `<span class="small">${t("delete")}</span>` : ic("trash")}</button></div>`;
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
// Hinweis zur Gewichtswahl im Training
function repHint(x) {
  const e = EX[x.ex];
  if (x.pct && maxFor(x.ex)) return t("hint_pct", { p: fmtNum(x.pct, 1), m: fmtNum(maxFor(x.ex), 1) });
  if (e.cat === "power") return t("hint_power");
  if (x.mode !== "reps" || e.cat === "warmup" || e.cat === "stretch") return "";
  return x.w ? t("hint_reps", { n: x.reps }) : t("hint_bw", { n: x.reps });
}
// Bestwerte: jeweils der Satz, mit dem eine Übung ihren bisherigen Bestwert übertroffen hat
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


/* ===== Version 1.2: Dashboard-Bausteine ===== */
// Wochenplan als Leiste; antippen öffnet das Pop-up für den Tag
export function weekBar() {
  const ti = todayIdx(), wk = startOfWeek(Date.now());
  const doneDays = new Set(D.history.filter(h => h.end >= wk).map(h => (new Date(h.end).getDay() + 6) % 7));
  return `<div class="weekbar">${t("days_short").map((d, i) => {
    const ps = D.programs.filter(p => (p.days || []).includes(i));
    return `<button class="wb-day ${i === ti ? "today" : ""} ${doneDays.has(i) ? "done" : ""} ${ps.length ? "planned" : ""}" data-sheet="day|${i}" aria-label="${t("days_long")[i]}">
      <span class="wb-name">${d}</span>
      <span class="wb-mark">${doneDays.has(i) ? ic("check") : ps.length ? `<b class="num">${ps.length}</b>` : ""}</span>
      <span class="wb-label">${ps.length ? esc(progName(ps[0])) : t("rest_day")}</span></button>`;
  }).join("")}</div>`;
}
// Pop-up (unten einfahrendes Blatt)
export function sheet() {
  if (!U.sheet) return "";
  const [kind, arg] = U.sheet.split("|");
  let body = "";
  if (kind === "day") {
    const i = +arg;
    body = `<h2>${t("assign_title", { d: t("days_long")[i] })}</h2><p class="muted small">${t("assign_hint")}</p>
      ${programGroups().map(g => `<div class="sheet-group">${g.title ? `<div class="card-label">${esc(g.title)}</div>` : ""}
        ${g.items.map(p => `<div class="row"><b>${esc(progName(p))}</b><button class="switch ${(p.days || []).includes(i) ? "on" : ""}" data-dayprog="${p.id}|${i}" role="switch" aria-checked="${(p.days || []).includes(i)}" aria-label="${esc(progName(p))}"></button></div>`).join("")}</div>`).join("")}
      ${D.programs.length ? "" : `<div class="empty small">${t("no_program")}</div>`}`;
  }
  return `<div class="sheet-back" data-closesheet></div>
    <div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>${body}
      <button class="btn primary" data-closesheet>${t("done")}</button></div>`;
}
// Ring: erledigte Trainings dieser Woche im Verhältnis zum Wochenziel (animiert)
function goalRing(done, goal) {
  const r = 42, c = 2 * Math.PI * r, f = Math.min(1, done / goal);
  return `<div class="goal-ring"><svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--line)" stroke-width="9"/>
    <circle class="gr-arc" cx="50" cy="50" r="${r}" fill="none" stroke="url(#grGrad)" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" style="--c:${c}"/>
    <defs><linearGradient id="grGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent-2)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs></svg>
    <div class="gr-val"><b class="num">${Math.round(f * 100)}%</b></div></div>`;
}
// Balken: Trainingsminuten der letzten 7 Tage (wachsen beim Öffnen)
function activityBars() {
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, k) => day0.getTime() - (6 - k) * DAY);
  const mins = days.map(d => Math.round(D.history.filter(h => h.end >= d && h.end < d + DAY).reduce((a, h) => a + h.dur, 0) / 6e4));
  const max = Math.max(1, ...mins);
  return `<div class="act">${days.map((d, k) => `<div class="act-col"><span class="act-v num">${mins[k] || ""}</span>
    <div class="act-bar"><i style="height:${Math.max(mins[k] ? 8 : 3, mins[k] / max * 100)}%;animation-delay:${k * 60}ms" class="${k === 6 ? "now" : ""}"></i></div>
    <span class="act-d">${t("days_short")[(new Date(d).getDay() + 6) % 7]}</span></div>`).join("")}</div>`;
}
// Empfehlung: passt zu Ziel, Erfahrung und Geräten
function recommendedPlans() {
  const { goal, lvl } = D.profile, L_ = { beg: 0, int: 1, adv: 2 };
  return PLANS.filter(p => planFits(p)).map(p => ({ p, s: (p.goal === goal ? 3 : 0) + (p.lvl === lvl ? 2 : 0) - Math.abs(L_[p.lvl] - L_[lvl]) }))
    .filter(x => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.p);
}
function planCard(p) {
  const fits = planFits(p), days = new Set(p.workouts.flatMap(w => w.days)).size;
  const missing = planEquipment(p).filter(q => !D.profile.eq.includes(q));
  const added = D.programs.some(x => x.planKey === p.key);
  return `<div class="card plan">
    <div class="plan-top"><b>${esc(L(p.name))}</b><span class="tag">${t("lvl_" + p.lvl)}</span></div>
    <p class="small muted">${esc(L(p.desc))}</p>
    <div class="plan-tags"><span>${ic("target")} ${t("g_" + p.goal)}</span>${days ? `<span>${ic("clock")} ${t("per_week_n", { n: days })}</span>` : ""}<span>${ic("list")} ${p.workouts.map(w => esc(L(w.name))).join(" · ")}</span></div>
    ${fits ? `<div class="fit ok">${ic("check")} ${t("fits")}</div>` : `<div class="fit">${t("needs")}: ${missing.map(q => tt("eq", q)).join(", ")}</div>`}
    <button class="btn ${fits && !added ? "primary" : ""}" data-plan="${p.key}">${ic(added ? "check" : "plus")} ${t("use_template")}</button></div>`;
}

const matchQ = (e, q) => { const qq = q.trim().toLowerCase(); return !qq || Object.values(e.name).some(v => v.toLowerCase().includes(qq)); };
export function filterEx({ cat, q, eqOnly, mu, eqF = "all" }) {
  return EXERCISES.filter(e => (cat === "all" || e.cat === cat) && (mu === "all" || e.mu === mu) && (eqF === "all" || e.eq.includes(eqF)) && (!eqOnly || canDo(e)) && matchQ(e, q));
}
// Auswahl für einen Block: „Passend“ = Aufwärm-/Dehnübungen für die Muskeln des Hauptteils, „Alle“ = alles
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
  // Passende Muskeln zuerst
  const score = e => (mus.has(e.mu) ? 2 : 0) + (e.mu === "full" ? 1 : 0);
  return list.sort((a, c) => score(c) - score(a));
}
export function libGrid() {
  const list = filterEx(U);
  return `<div class="muted small count">${n(list.length)} ${t("results")}</div>` + (list.length
    ? `<div class="grid2">${list.map(e => `<button class="ex-card ${canDo(e) ? "" : "na"}" data-ex="${e.id}"><div class="gif">${gif(e.id, true)}${canDo(e) ? "" : `<span class="na-badge">${t("not_avail")}</span>`}</div>
        <div class="txt"><b>${esc(exName(e.id))}</b><small>${tt("mu", e.mu)} · ${tt("eq", e.eq[0])}</small></div></button>`).join("")}</div>`
    : `<div class="card empty small">${t("no_results")}</div>`);
}
export function pickRows(list, pid, b) {
  return list.length ? list.map(e => `<button class="list-item plain" data-pickadd="${pid}|${b}|${e.id}">${thumb(e.id)}<div class="grow"><b>${esc(exName(e.id))}</b><small>${tt("mu", e.mu)} · ${tt("eq", e.eq[0])} · ${t("cat_" + e.cat)}</small></div><span class="add-dot">${ic("plus")}</span></button>`).join("")
    : `<div class="empty small">${t("no_results")}</div>`;
}
function nextInfo() {
  const x = cur(); let i = W.i, set = W.set + 1;
  if (set > x.sets) { i++; set = 1; }
  if (i >= W.items.length) return null;
  const y = W.items[i];
  const txt = (i === W.i ? `${t("set_x")} ${set} · ` : "") + itemTxt(y, i === W.i ? W.kg : kgFor(y));
  return { ex: y.ex, txt };
}
const itemTxt = (y, kg) => (y.mode === "time" ? `${y.sets} × ${y.t} ${t("sec")}` : `${y.sets} × ${y.reps}`) + (y.w ? ` · ${fmtNum(kg, 1)} ${t("kg")}` : "");
// Liste aller Übungen im Training mit Status; antippen springt zur Übung
function runList() {
  const left = W.items.length - W.i - 1;
  return `<div class="card run-list"><div class="card-label">${t("workout_list")} · ${t("remaining", { n: left })}</div>
    ${W.items.map((y, i) => {
      const st = i < W.i ? (doneSets(i) ? "done" : "skipped") : i === W.i ? "cur" : "todo";
      const blk = y.b === "warm" ? "warm" : y.b === "cool" ? "cool" : "";
      return `<button class="rl-row ${st} ${blk}" ${i === W.i ? "disabled" : `data-jump="${i}"`}>${thumb(y.ex)}
        <span class="grow"><b>${esc(exName(y.ex))}</b><small class="num">${itemTxt(y, kgFor(y))}</small></span>
        <span class="rl-st">${st === "done" ? ic("check") : st === "cur" ? ic("play") : st === "skipped" ? "–" : ""}</span></button>`;
    }).join("")}</div>`;
}
function progressPct() {
  const all = W.items.reduce((a, x) => a + x.sets, 0);
  const done = W.items.slice(0, W.i).reduce((a, x) => a + x.sets, 0) + W.set - 1 + (W.phase === "rest" ? 1 : 0);
  return Math.round(done / all * 100);
}
const R_ = 110, C_ = 2 * Math.PI * R_;
export function ring(left, total, label, color) {
  const off = C_ * (1 - (total ? left / total : 1));
  return `<div class="clockwrap"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="${R_}" fill="none" stroke="var(--line)" stroke-width="12"/>
    <circle id="ringArc" cx="125" cy="125" r="${R_}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C_}" stroke-dashoffset="${off}"/></svg>
    <div class="val"><b id="clk" role="timer">${fmtClock(left)}</b><small>${label}</small></div></div>`;
}
export const RING_C = C_;
