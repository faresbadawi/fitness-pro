// Alle Bildschirme. Jede Funktion gibt HTML zurück; Klicks laufen über data-Attribute (siehe app.js).
import { D, EX, ALL_EQ, TEMPLATES, tplFits, canDo, exerciseSessions, personalBest, setScore, startOfWeek, DAY } from "./store.js";
import { EXERCISES } from "./data/exercises.js";
import { t, tt, lang, muscle } from "./i18n.js";
import { W, cur } from "./workout.js";
import { ic, esc, exName, gif, thumb, fmtClock, fmtNum, fmtKg, fmtDur, fmtDate, lineChart, barChart, confetti } from "./ui.js";

// Zustand der Oberfläche (Filter, Bestätigungen)
export const U = { cat: "all", mu: "all", eqOnly: true, q: "", range: 0, confirm: null, pickCat: "all", pickQ: "" };

export const progName = p => p.tpl && !p.renamed ? tt("pg", p.tpl) : (p.name || tt("pg", "mine"));
const n = v => `<span class="num">${v}</span>`;

const tabbar = active => `<nav class="tabbar" aria-label="Menü">
  ${[["home", "home", "nav_home"], ["programs", "list", "nav_programs"], ["go", "play", "nav_go"], ["library", "book", "nav_library"], ["progress", "chart", "nav_progress"]]
    .map(([r, i, k]) => r === "go"
      ? `<button class="tab go" data-act="quickstart"><span class="dot">${ic(i)}</span>${t(k)}</button>`
      : `<button class="tab ${active === r ? "on" : ""}" data-go="${r}" ${active === r ? 'aria-current="page"' : ""}>${ic(i)}${t(k)}</button>`).join("")}
</nav>`;
const top = (title, back, extra = "") =>
  `<div class="top-bar">${back ? `<button class="icon-btn flat" data-back="${back}" aria-label="Zurück">${ic("back", "flip")}</button>` : ""}<h1>${title}</h1>${extra}</div>`;
const stepper = (attr, val, step, label) =>
  `<div class="fld">${label ? `<small>${label}</small>` : ""}<div class="stepper"><button data-${attr}="-${step}" aria-label="−">−</button><output class="num">${fmtNum(val, 1)}</output><button data-${attr}="${step}" aria-label="+">+</button></div></div>`;
const liveBanner = () => W.active ? `<button class="live-banner" data-go="run">${ic("play")}<span>${t("live")}</span>${ic("chev", "flip")}</button>` : "";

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
      ${[["ar", "العربية", "Arabic"], ["de", "Deutsch", "German"], ["en", "English", "English"]].map(([l, nm, s]) =>
        `<button class="opt ${D.settings.lang === l ? "on" : ""}" data-lang="${l}"><span class="ic">${ic("globe")}</span><span class="grow">${nm}<small>${s}</small></span>${D.settings.lang === l ? ic("check") : ""}</button>`).join("")}
      ${obFoot("obp")}</div>`;
  },
  obp() {
    const p = D.profile;
    return `<div class="ob">${D.profile.onboarded ? top(t("ob_profile"), "settings") : dots(2) + `<h1>${t("ob_profile")}</h1>`}
      <p>${t("ob_profile_sub")}</p>
      <label class="flabel" for="pfName">${t("name")}</label>
      <input class="inp" id="pfName" data-input="name" placeholder="${t("your_name")}" value="${esc(p.name)}" autocomplete="given-name" maxlength="30">
      <div class="pf-grid">
        <div><span class="flabel">${t("bodyweight")} (${t("kg")})</span>${stepper("pf", p.bw, "bw|1")}</div>
        <div><span class="flabel">${t("height")} (${t("cm")}) · ${t("optional")}</span>${stepper("pf", p.height, "height|1")}</div>
      </div>
      ${D.profile.onboarded ? `<div class="sec-title">${t("goal")}</div>${goalOpts()}<div class="sec-title">${t("level")}</div>${lvlSeg()}` : ""}
      ${obFoot("ob2")}</div>`;
  },
  ob2() {
    const p = D.profile;
    return `<div class="ob">${D.profile.onboarded ? top(t("my_equipment"), "settings") : dots(3) + `<h1>${t("ob_equip")}</h1>`}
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
      ${p ? `<div class="card prog" style="width:100%"><div class="pic">${ic("dumbbell")}</div><div class="grow"><b>${esc(progName(p))}</b><small>${n(p.items.length)} ${t("exercises")} · ${n(estMin(p))} ${t("min")}</small></div></div>` : ""}
      <button class="btn primary" data-go="home">${t("open_app")}</button></div>`;
  },

  /* ======================= Start ======================= */
  home() {
    const name = D.profile.name;
    const hello = name ? `${t("hello")}${lang() === "ar" ? " يا " : ", "}${esc(name)}!` : t("hello") + "!";
    const p = todaysProgram();
    const now = Date.now(), wk = startOfWeek(now), lastWk = wk - 7 * DAY;
    const thisW = D.history.filter(h => h.end >= wk), prevW = D.history.filter(h => h.end >= lastWk && h.end < wk);
    const sum = (a, f) => a.reduce((x, h) => x + f(h), 0);
    const doneDays = new Set(thisW.map(h => (new Date(h.end).getDay() + 6) % 7));
    const todayIdx = (new Date().getDay() + 6) % 7;
    const plannedDays = new Set(D.programs.flatMap(x => x.days || []));
    const delta = (a, b, f = v => v) => { const d = a - b; return d ? `<em class="${d > 0 ? "up" : "down"}">${d > 0 ? "+" : "−"}${f(Math.abs(d))}</em>` : ""; };
    const prs = recentPRs(3);
    return `<div class="scroll">
      <div class="hello"><div><h1>${hello}</h1><div class="muted small">${t("hello_sub")}</div></div>
        <button class="avatar" data-go="settings" aria-label="${t("settings")}">${name ? esc(name.trim()[0].toUpperCase()) : ic("user")}</button></div>
      ${liveBanner()}
      ${p ? `<div class="hero">
        <svg class="deco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/></svg>
        <small>${(p.days || []).includes(todayIdx) ? t("today_workout") : t("next_workout")}</small><h2>${esc(progName(p))}</h2>
        <div class="meta"><span>${ic("list")} ${n(p.items.length)} ${t("exercises")}</span><span>${ic("clock")} ${n(estMin(p))} ${t("min")}</span></div>
        <button class="btn" data-start="${p.id}">${ic("play")} ${t("start")}</button></div>`
      : `<div class="card empty">${ic("list")}<p>${t("no_program")}</p><button class="btn primary" data-go="programs">${t("create_program")}</button></div>`}
      <div class="card"><div class="sec-title" style="margin-top:0">${t("week")}<span class="streak">${ic("flame")} ${n(weekStreak())} ${t("streak_weeks")}</span></div>
        <div class="week">${t("days_short").map((d, i) => `<div class="day ${doneDays.has(i) ? "done" : ""} ${i === todayIdx ? "today" : ""} ${plannedDays.has(i) && !doneDays.has(i) ? "plan" : ""}"><i>${doneDays.has(i) ? ic("check") : ""}</i>${d}</div>`).join("")}</div></div>
      <div class="stats3">
        <div class="stat"><small>${t("workouts")}</small><b class="num">${thisW.length}</b>${delta(thisW.length, prevW.length)}</div>
        <div class="stat"><small>${t("volume")}</small><b class="num">${fmtKg(sum(thisW, h => h.vol))}</b>${delta(sum(thisW, h => h.vol), sum(prevW, h => h.vol), fmtKg)}</div>
        <div class="stat"><small>${t("time")} (${t("min")})</small><b class="num">${fmtDur(sum(thisW, h => h.dur))}</b>${delta(Math.round(sum(thisW, h => h.dur) / 6e4), Math.round(sum(prevW, h => h.dur) / 6e4))}</div>
      </div>
      ${prs.length ? `<div class="sec-title">${t("records")}</div><div class="card">${prs.map(r => `<div class="list-item" data-ex="${r.ex}">${thumb(r.ex)}<div class="grow"><b>${esc(exName(r.ex))}</b><small>${ago(r.date)}</small></div><b class="num pr">${ic("trophy")} ${setLabel(r.set)}</b></div>`).join("")}</div>` : ""}
      <div class="sec-title">${t("recent")}${D.history.length ? `<a data-go="progress">${t("see_all")}</a>` : ""}</div>
      ${D.history.length ? `<div class="card">${D.history.slice(-3).reverse().map(h => `<div class="list-item"><div class="thumb">${ic("dumbbell")}</div><div class="grow"><b>${esc(h.name ? progNameById(h) : "")}</b><small>${ago(h.end)} · ${n(fmtDur(h.dur))} ${t("min")}</small></div><span class="num muted">${h.vol ? fmtKg(h.vol) + " " + t("kg") : n(h.sets.length) + " " + t("sets")}</span></div>`).join("")}</div>`
      : `<div class="card empty small">${t("empty_home")}</div>`}
    </div>${tabbar("home")}`;
  },

  /* ======================= Programme ======================= */
  programs() {
    const tpls = TEMPLATES.filter(x => tplFits(x));
    return `<div class="scroll">
      ${top(t("nav_programs"), null, `<button class="icon-btn" data-act="newProgram" aria-label="${t("new_program")}">${ic("plus")}</button>`)}
      ${liveBanner()}
      <div class="sec-title">${t("my_programs")}</div>
      ${D.programs.map(p => `<div class="card prog"><button class="pic" data-start="${p.id}" aria-label="${t("start")}">${ic("play")}</button>
        <button class="grow plain" data-go="edit/${p.id}"><b>${esc(progName(p))}</b>
        <small>${n(p.items.length)} ${t("exercises")} · ${n(estMin(p))} ${t("min")}${(p.days || []).length ? ` · ${p.days.map(d => t("days_short")[d]).join(" ")}` : ""}</small></button>
        <button class="icon-btn flat" data-go="edit/${p.id}" aria-label="${t("edit")}">${ic("chev", "flip")}</button></div>`).join("")}
      <button class="btn add" data-act="newProgram">${ic("plus")} ${t("new_program")}</button>
      <div class="sec-title">${t("templates")}</div>
      ${tpls.map(x => `<div class="card prog"><div class="pic soft">${ic(x.key === "warm5" ? "flame" : x.key === "stretch" ? "body" : "target")}</div>
        <div class="grow"><b>${tt("pg", x.key)}</b><small>${n(x.warm.length + x.main.length + x.cool.length)} ${t("exercises")}</small></div>
        <button class="chip" data-tpl="${x.key}">${ic("plus")} ${t("use_template")}</button></div>`).join("")}
    </div>${tabbar("programs")}`;
  },

  edit(id) {
    const p = D.programs.find(x => x.id === id);
    if (!p) return views.programs();
    const blocks = [["warm", "blk_warm", "warm"], ["main", "blk_main", ""], ["cool", "blk_cool", "cool"]];
    const card = (x, i) => `<div class="card ex-edit">
      <div class="head">${thumb(x.ex)}<button class="grow plain" data-ex="${x.ex}"><b>${esc(exName(x.ex))}</b></button>
        <div class="tools">
          <button class="icon-btn sm flat" data-mv="${i}|-1" aria-label="${t("move_up")}" ${i === 0 ? "disabled" : ""}>${ic("up")}</button>
          <button class="icon-btn sm flat" data-mv="${i}|1" aria-label="${t("move_down")}" ${i === p.items.length - 1 ? "disabled" : ""}>${ic("down")}</button>
          <button class="icon-btn sm flat danger" data-rm="${i}" aria-label="${t("remove")}">${ic("trash")}</button></div></div>
      <div class="seg">${["reps", "time"].map(m => `<button class="${x.mode === m ? "on" : ""}" data-mode="${i}|${m}">${ic(m === "reps" ? "list" : "clock")} ${t("m_" + m)}</button>`).join("")}</div>
      <div class="wrow"><span>${ic("dumbbell")} ${t("with_weight")}</span><button class="switch ${x.w ? "on" : ""}" data-w="${i}" role="switch" aria-checked="${x.w}" aria-label="${t("with_weight")}"></button></div>
      <div class="fields" style="grid-template-columns:repeat(${x.w ? 4 : 3},1fr)">
        ${stepper("st", x.sets, `${i}|sets|1`, t("sets"))}
        ${x.mode === "reps" ? stepper("st", x.reps, `${i}|reps|1`, t("reps")) : stepper("st", x.t, `${i}|t|5`, t("sec"))}
        ${x.w ? stepper("st", x.kg, `${i}|kg|${EX[x.ex].eq[0] === "db" || EX[x.ex].eq[0] === "kb" ? 1 : 2.5}`, t("kg")) : ""}
        ${stepper("st", x.rest, `${i}|rest|15`, t("rest"))}
      </div></div>`;
    return `<div class="scroll">
      ${top(t("edit_program"), "programs")}
      <label class="flabel" for="pgName">${t("program_name")}</label>
      <input class="inp" id="pgName" data-input="pgname" value="${esc(progName(p))}" maxlength="40">
      <div class="sec-title">${t("days")}</div>
      <div class="daypick">${t("days_short").map((d, i) => `<button class="chip ${(p.days || []).includes(i) ? "on" : ""}" data-day="${i}">${d}</button>`).join("")}</div>
      ${blocks.map(([b, k, c]) => {
        const list = p.items.map((x, i) => [x, i]).filter(([x]) => x.b === b);
        return `<div class="blk ${c}">${t(k)}</div>
          ${list.length ? list.map(([x, i]) => card(x, i)).join("") : `<div class="muted small blk-empty">${t("empty_block")}</div>`}
          <div class="btn-row">
            <button class="btn add" data-go="pick/${p.id}/${b}">${ic("plus")} ${t("add_exercise")}</button>
            ${b === "warm" ? `<button class="btn add" data-act="suggestWarm">${ic("sparkle")} ${t("suggest_warmup")}</button>` : ""}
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
    const list = filterEx({ cat: U.pickCat, q: U.pickQ, eqOnly: true, mu: "all" });
    return `<div class="scroll">
      ${top(t("add_exercise") + " · " + t(b === "warm" ? "blk_warm" : b === "cool" ? "blk_cool" : "blk_main"), "edit/" + pid)}
      <div class="search">${ic("search")}<input id="pickQ" data-input="pickq" type="search" placeholder="${t("search")}" value="${esc(U.pickQ)}" aria-label="${t("search")}"></div>
      <div class="chips">${["all", "warmup", "strength", "cardio", "stretch"].map(c => `<button class="chip ${U.pickCat === c ? "on" : ""}" data-pickcat="${c}">${t("cat_" + c)}</button>`).join("")}</div>
      <div class="card" id="pickList">${pickRows(list, pid, b)}</div></div>`;
  },

  /* ======================= Bibliothek ======================= */
  library() {
    return `<div class="scroll">
      ${top(t("nav_library"))}
      <div class="search">${ic("search")}<input id="libQ" data-input="libq" type="search" placeholder="${t("search")}" value="${esc(U.q)}" aria-label="${t("search")}"></div>
      <div class="chips">${["all", "warmup", "strength", "cardio", "stretch"].map(c => `<button class="chip ${U.cat === c ? "on" : ""}" data-cat="${c}">${t("cat_" + c)}</button>`).join("")}</div>
      <div class="chips"><button class="chip ${U.eqOnly ? "on" : ""}" data-act="eqOnly">${ic("dumbbell")} ${t("my_eq_only")}</button>
        ${["all", "legs", "chest", "back", "shoulders", "arms", "core", "full"].map(m => `<button class="chip ${U.mu === m ? "on" : ""}" data-mu="${m}">${m === "all" ? t("cat_all") : tt("mu", m)}</button>`).join("")}</div>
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
    return `<div class="scroll">
      ${top(esc(exName(id)), "back")}
      <div class="gif-big">${gif(id)}</div>
      <div class="tags"><span class="chip on">${tt("mu", e.mu)}</span>${e.eq.map(q => `<span class="chip">${tt("eq", q)}</span>`).join("")}<span class="chip">${t("cat_" + e.cat)}</span></div>
      <div class="card"><div class="kpi"><div><div class="muted small">${t("my_progress")}${pb ? " · " + t("best") : ""}</div><b class="num">${pb ? setLabel(pb.set) : "–"}</b></div>
        ${vals.length > 1 && vals[0] ? `<span class="badge num">${pct(vals[0], vals[vals.length - 1])}</span>` : ""}</div>
        ${ses.length ? `<div class="seg" style="margin:8px 0">${t("range").map((r, i) => `<button class="${U.range === i ? "on" : ""}" data-range="${i}">${r}</button>`).join("")}</div>
          ${lineChart(vals, labels)}<div class="muted small center">${unit}</div>` : `<p class="muted small">${t("no_history")}</p>`}</div>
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
      ${D.programs.map(p => `<button class="card prog plain-card" data-addto="${p.id}|${id}"><div class="pic">${ic("plus")}</div><div class="grow"><b>${esc(progName(p))}</b><small>${n(p.items.length)} ${t("exercises")}</small></div></button>`).join("")}
      <button class="btn add" data-act="newProgramWith" data-ex="${id}">${ic("plus")} ${t("new_program")}</button></div>`;
  },

  /* ======================= Training ======================= */
  run() {
    if (!W.active) return views.home();
    const x = cur(), e = EX[x.ex], nx = nextInfo();
    const head = `<div class="run-top"><button class="icon-btn flat" data-go="home" aria-label="Zurück">${ic("back", "flip")}</button>
      <div class="t">${esc(W.name ? progNameById({ prog: W.progId, name: W.name }) : "")}<br><span class="num" id="elapsed">${fmtClock((Date.now() - W.start) / 1000)}</span></div>
      <button class="icon-btn flat" data-act="endWorkout" aria-label="${t("end_workout")}">${ic("stop")}</button></div>
      <div class="run-bar"><i style="width:${progressPct()}%"></i></div>
      ${U.confirm === "end" ? `<button class="confirm-bar" data-act="endWorkout">${t("end_confirm")}</button>` : ""}`;
    const nextRow = nx ? `<div class="nextup">${t("next")}: ${thumb(nx.ex)}<b>${esc(exName(nx.ex))}</b><span class="num">${nx.txt}</span></div>` : "";
    if (W.phase === "rest") {
      return `<div class="run rest-screen">${head}
        <h2>${t("rest_now")}</h2>
        ${ring(W.left, W.total, W.running ? t("left") : t("paused"), "var(--rest)")}
        <div class="ctrls"><button class="chip" data-radj="-15">${n("−15")} ${t("sec")}</button>
          <button class="chip round" data-act="clock" aria-label="${W.running ? t("pause_btn") : t("resume")}">${ic(W.running ? "pause" : "play")}</button>
          <button class="chip" data-radj="15">${n("+15")} ${t("sec")}</button></div>
        ${nx ? `<div class="card next-card">${thumb(nx.ex)}<div class="grow"><div class="muted small">${t("next")}</div><b>${esc(exName(nx.ex))}</b><div class="muted small num">${nx.txt}</div></div></div>` : ""}
        <button class="btn primary" data-act="skipRest">${t("skip")} ${ic("chev", "flip")}</button></div>`;
    }
    const sugg = W.sugg ? `<button class="sugg" data-act="applySugg">${ic("sparkle")} ${t("suggestion")}: <b class="num">${W.sugg.kind === "kg" ? fmtNum(W.sugg.val, 1) + " " + t("kg") : W.sugg.kind === "reps" ? W.sugg.val + " " + t("reps") : W.sugg.val + " " + t("sec")}</b></button>` : "";
    const title = `<h2>${esc(exName(x.ex))}</h2><div class="setinfo">${t("set_x")} ${n(W.set)} ${t("of")} ${n(x.sets)}</div>`;
    if (x.mode === "time") {
      const started = W.left < W.total || W.running;
      return `<div class="run">${head}
        <div class="gif-big short" data-ex-info="${x.ex}">${gif(x.ex)}</div>${title}${sugg}
        ${x.w ? `<div class="cur-inputs one">${stepper("cur", W.kg, `kg|${e.eq[0] === "db" || e.eq[0] === "kb" ? 1 : 2.5}`, t("weight") + " (" + t("kg") + ")")}</div>` : ""}
        ${ring(W.left, W.total, W.running ? t("hold") : started ? t("paused") : t("get_ready"), "var(--accent)")}
        <div class="btn-row"><button class="btn primary" data-act="clock">${ic(W.running ? "pause" : "play")} ${W.running ? t("pause_btn") : started ? t("resume") : t("start_timer")}</button>
          ${started ? `<button class="btn" data-act="setDone">${ic("check")}</button>` : ""}</div>
        ${nextRow}</div>`;
    }
    const rows = Array.from({ length: x.sets }, (_, k) => k + 1).map(s => {
      const log = [...W.logs].reverse().find(l => l.ex === x.ex && l.set === s);
      const done = s < W.set, isCur = s === W.set;
      return `<tr class="${done ? "done" : isCur ? "cur" : ""}"><td class="num">${s}</td>${x.w ? `<td class="num">${fmtNum(done && log ? log.kg : W.kg, 1)} ${t("kg")}</td>` : ""}<td class="num">${done && log ? log.reps : W.reps}</td><td class="ck">${done ? ic("check") : ""}</td></tr>`;
    }).join("");
    return `<div class="run">${head}
      <div class="gif-big">${gif(x.ex)}</div>${title}${sugg}
      <table class="sets-table"><thead><tr><th>${t("set_x")}</th>${x.w ? `<th>${t("weight")}</th>` : ""}<th>${t("reps")}</th><th></th></tr></thead><tbody>${rows}</tbody></table>
      <div class="cur-inputs ${x.w ? "" : "one"}">
        ${x.w ? stepper("cur", W.kg, `kg|${e.eq[0] === "db" || e.eq[0] === "kb" ? 1 : 2.5}`, t("weight") + " (" + t("kg") + ")") : ""}
        ${stepper("cur", W.reps, "reps|1", t("reps"))}</div>
      <button class="btn primary big" data-act="setDone">${ic("check")} ${t("set_done")}</button>
      ${nextRow}</div>`;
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
    const byProg = {}; for (const h of inR) { const k = progNameById(h); byProg[k] = (byProg[k] || 0) + 1; }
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
      ${Object.keys(byProg).length ? `<div class="sec-title">${t("by_program")}</div><div class="card">${Object.entries(byProg).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="list-item"><div class="thumb">${ic("dumbbell")}</div><div class="grow"><b>${esc(k)}</b></div><span class="num muted">${v} ${t("workouts")}</span></div>`).join("")}</div>` : ""}
      <div class="sec-title">${t("body_weight")}</div>
      <div class="card">${bw.length > 1 ? lineChart(bw.map(b => b.kg), bw.map(b => fmtDate(b.d))) : bw.length ? `<b class="num">${fmtNum(bw[0].kg, 1)} ${t("kg")}</b>` : `<p class="muted small">${t("no_data")}</p>`}
        <div class="bw-add">${stepper("bw", D.profile.bw, "0.5", "")}<button class="btn primary" data-act="addBw">${ic("plus")} ${t("add_entry")}</button></div></div>
      ${prList.length ? `<div class="sec-title">${t("prs")}</div><div class="card">${prList.map(r => `<div class="list-item" data-ex="${r.ex}">${thumb(r.ex)}<div class="grow"><b>${esc(exName(r.ex))}</b><small>${fmtDate(r.date)}</small></div><b class="num pr">${setLabel(r.set)}</b></div>`).join("")}</div>` : ""}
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
      <div class="sec-title">${t("my_equipment")}<a data-go="ob2">${t("edit")}</a></div>
      <div class="card"><div class="chips wrap" style="padding:0">${p.eq.map(k => `<span class="chip on">${tt("eq", k)}</span>`).join("")}</div></div>
      <div class="card">
        <div class="row"><b>${t("language")}</b>${seg("lang", [["ar", "ع"], ["de", "DE"], ["en", "EN"]])}</div>
        <div class="row"><b>${t("appearance")}</b>${seg("theme", [["dark", t("dark")], ["light", t("light")]])}</div>
        <div class="row"><b>${t("accent")}</b>${seg("accent", [["red", t("red")], ["gold", t("gold")]])}</div>
        ${sw("sound", t("tap_sounds"))}${sw("vib", t("vibration"))}${sw("voice", t("voice"))}${sw("wake", t("keep_awake"))}
      </div>
      <div class="sec-title">${t("backup")}</div>
      <div class="card">
        <button class="row plain" data-act="export"><b>${t("export")}</b>${ic("download")}</button>
        <label class="row plain" for="importFile"><b>${t("import")}</b>${ic("upload")}</label>
        <input type="file" id="importFile" accept="application/json,.json" hidden>
        <button class="row plain danger-text" data-act="reset"><b>${U.confirm === "reset" ? t("reset_confirm") : t("reset")}</b>${ic("trash")}</button>
      </div>
      <p class="muted small center">${t("about")} · ${t("version")} 1.0</p>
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
export function estMin(p) {
  const s = p.items.reduce((a, x) => a + x.sets * ((x.mode === "time" ? x.t : x.reps * 3.5) + x.rest), 0);
  return Math.max(1, Math.round(s / 60));
}
export function todaysProgram() {
  if (!D.programs.length) return null;
  const today = (new Date().getDay() + 6) % 7;
  for (let k = 0; k < 7; k++) { const d = (today + k) % 7; const p = D.programs.find(x => (x.days || []).includes(d)); if (p) return p; }
  return D.programs[0];
}
function progNameById(h) { const p = D.programs.find(x => x.id === h.prog); return p ? progName(p) : (h.name || ""); }
function weekStreak() {
  let n = 0, w = startOfWeek(Date.now());
  const has = ws => D.history.some(h => h.end >= ws && h.end < ws + 7 * DAY);
  if (!has(w)) w -= 7 * DAY;
  while (has(w)) { n++; w -= 7 * DAY; }
  return n;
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

export function filterEx({ cat, q, eqOnly, mu }) {
  const qq = q.trim().toLowerCase();
  return EXERCISES.filter(e => (cat === "all" || e.cat === cat) && (mu === "all" || e.mu === mu) && (!eqOnly || canDo(e)) &&
    (!qq || e.name.de.toLowerCase().includes(qq) || e.name.en.toLowerCase().includes(qq) || e.name.ar.includes(q.trim())));
}
export function libGrid() {
  const list = filterEx(U);
  return `<div class="muted small count">${n(list.length)} ${t("results")}</div>` + (list.length
    ? `<div class="grid2">${list.map(e => `<button class="ex-card" data-ex="${e.id}"><div class="gif">${gif(e.id, true)}</div>
        <div class="txt"><b>${esc(exName(e.id))}</b><small>${tt("mu", e.mu)} · ${tt("eq", e.eq[0])}</small></div></button>`).join("")}</div>`
    : `<div class="card empty small">${t("no_results")}</div>`);
}
export function pickRows(list, pid, b) {
  return list.length ? list.map(e => `<button class="list-item plain" data-pickadd="${pid}|${b}|${e.id}">${thumb(e.id)}<div class="grow"><b>${esc(exName(e.id))}</b><small>${tt("mu", e.mu)} · ${tt("eq", e.eq[0])}</small></div><span class="add-dot">${ic("plus")}</span></button>`).join("")
    : `<div class="empty small">${t("no_results")}</div>`;
}
function nextInfo() {
  const x = cur(); let i = W.i, set = W.set + 1;
  if (set > x.sets) { i++; set = 1; }
  if (i >= W.items.length) return null;
  const y = W.items[i];
  const txt = (i === W.i ? `${t("set_x")} ${set} · ` : "") + (y.mode === "time" ? `${y.sets} × ${y.t} ${t("sec")}` : `${y.sets} × ${y.reps}`) + (y.w ? ` · ${fmtNum(i === W.i ? W.kg : y.kg, 1)} ${t("kg")}` : "");
  return { ex: y.ex, txt };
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
