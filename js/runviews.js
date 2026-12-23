// Bildschirme für das Laufen: Auswahl (lauf), unterwegs (laufen), Ergebnis (laufinfo/<id>)
import { D, startOfWeek, DAY } from "./store.js";
import { t, lang } from "./i18n.js";
import { ic, esc, fmtNum, fmtDate, barChart, confetti } from "./ui.js";
import { U, page, head, sec, stepper, historyRow, weekBar } from "./views.js";
import { R, GOALS, IVS, cfg, goalOf, runs, pathOf, fmtKm, fmtGoal, fmtTime, fmtPace, planNow, planNext, ranToday } from "./run.js";
import { RUN_PLANS, runPlan, sessions, stepsOf, daysUntil, daysToEnd, records, brokenBy, WARM, COOL } from "./runplan.js";
import { DIST, beats, myBest, valueOf, bestKind, lead } from "./duel.js";
import { running, walking, phaseLeft, stepsLeft, nowPace, pace } from "./track.js";
import { routeSvg } from "./map.js";
import { bodyForExercise } from "./body.js";

const n = v => `<span class="num">${v}</span>`;
const JOG = "oLrKqDH";
const goalName = m => m ? `${fmtGoal(m)} ${t("km")}` : t("run_free");
const ivName = iv => `${n(fmtNum(iv[0] / 6e4, 1))} ${t("min")} ${t("run_run")} / ${n(fmtNum(iv[1] / 6e4, 1))} ${t("min")} ${t("run_walk")}`;
const sw = (k, label, sub = "") => { const on = cfg()[k]; return `<div class="set-row"><span>${label}${sub ? `<small>${sub}</small>` : ""}</span><button class="switch ${on ? "on" : ""}" data-lset="${k}" role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`; };
const tile = (label, val, unit, id) => `<div class="rl-t"><small>${label}</small><b class="num" ${id ? `id="${id}"` : ""}>${val}</b><span>${unit}</span></div>`;

/* ===== Laufplan ===== */
const mins = x => n(fmtNum(x, 1));
const today = () => (new Date().getDay() + 6) % 7;
export const planTitle = key => { const p = runPlan(key); return t("rp_title", { u: p.weeks.length > 10 ? "أسبوعًا" : "أسابيع" /* nur Arabisch: Mehrzahl je nach Zahl */, w: n(p.weeks.length), k: p.km > 21 ? t("rp_half") : `${n(p.km)} ${t("km")}` }); };
// Kurzer Name einer Einheit und eine Zeile Erklärung dazu
export const sessName = s => s.iv ? `${n(s.iv[0] + " × " + fmtNum(s.iv[1], 1))} ${t("min")}` : s.min ? `${n(s.min)} ${t("min")}` : `${n(fmtKm(s.m, s.m % 1000 ? 1 : 0))} ${t("km")}`;
const sessSub = s => s.iv ? t("rp_iv", { a: mins(s.iv[2]) }) : s.min ? t("rp_steady") : t(s.goal ? "rp_goal" : s.long ? "rp_long" : "rp_easy");
export const sessPos = s => t("rp_pos", { w: n(s.w + 1), e: n(s.j + 1) });
const inDays = k => k <= 0 ? t("today") : k === 1 ? t("rp_tomorrow") : t("days_long")[(today() + k) % 7];
const nextIn = p => daysUntil(p.days, today(), !ranToday());
const pbar = (a, b) => `<div class="rl-bar"><i style="width:${(a / b * 100).toFixed(1)}%"></i></div>`;
const dayPick = (days, who) => `<div class="rp-days">${t("days_short").map((d, i) => `<button class="chip ${days.includes(i) ? "on" : ""}" data-rpday="${who}|${i}" aria-pressed="${days.includes(i)}" aria-label="${t("days_long")[i]}">${d}</button>`).join("")}</div>`;
const live = () => R.phase === "live";
function planCard() {
  const p = planNow(), s = planNext();
  if (!p) return `<button class="card row-card" data-go="laufplan"><span class="play-sm jog">${ic("target")}</span><span class="grow"><b>${t("rp_cta")}</b><small>${t("rp_cta_s")}</small></span>${ic("chev", "flip")}</button>`;
  const total = sessions(p.key).length;
  return `<div class="card rp-card"><button class="rp-top" data-go="laufplan"><span class="grow"><small class="eyebrow">${t("rp_plan")}</small><b>${planTitle(p.key)}</b></span>${ic("chev", "flip")}</button>${pbar(p.at, total)}
    ${s ? `<div class="rp-next"><span class="grow"><small>${inDays(nextIn(p))} · ${sessPos(s)}</small><b class="disp">${sessName(s)}</b><small>${sessSub(s)}</small></span></div>
      <button class="btn go" data-act="${live() ? "runBack" : "rpRun"}">${ic("play")} ${t(live() ? "resume" : "rp_start")}</button>` : `<p><b>${t("rp_done")}</b></p><button class="btn primary" data-act="rpNew">${t("rp_next_plan")}</button>`}</div>`;
}
function weekList(key, at) {
  const all = sessions(key), cur = all[at]?.w ?? -1, act = at >= 0;
  return runPlan(key).weeks.map((w, i) => { const row = all.slice(i * 3, i * 3 + 3), ok = act && at >= i * 3 + 3;
    return `<details class="card rp-wk" ${i === (act ? cur : 0) ? "open" : ""}><summary><b>${t("rp_week", { n: n(i + 1) })}</b><span class="rp-dots">${row.map(s => `<i class="${act && s.i < at ? "ok" : act && s.i === at ? "cur" : ""}"></i>`).join("")}</span>${ok ? `<span class="tag ok">${ic("check")}</span>` : ""}${ic("chev", "rp-chev")}</summary>
      ${row.map(s => `<${act ? `button data-rpjump="${s.i}"` : "div"} class="rp-s ${act && s.i < at ? "ok" : act && s.i === at ? "cur" : ""}"><span class="rp-n num">${act && s.i < at ? ic("check") : s.j + 1}</span><span class="grow"><b>${sessName(s)}</b><small>${sessSub(s)}</small></span>${s.goal ? ic("trophy") : ""}</${act ? "button" : "div"}>`).join("")}</details>`; }).join("");
}

/* ===== Rekorde ===== */
export const recName = k => t("rec_" + k);
export const recVal = (k, v) => k === "far" ? `${fmtKm(v)} ${t("km")}` : fmtTime(v);
function recordList(all) {
  const r = records(all), wk = {}; for (const h of all) { const w = startOfWeek(h.end); wk[w] = (wk[w] || 0) + h.run.m; }
  const top = Object.entries(wk).sort((a, b) => b[1] - a[1])[0];
  return `${sec(t("rec_title"))}<div class="card list">${["k1", "k5", "k10", "k21", "far"].filter(k => r[k]).map(k => `<button class="li" data-go="laufinfo/${r[k].id}"><span class="ic-box gold">${ic("trophy")}</span><span class="grow"><b>${recName(k)}</b><small>${fmtDate(r[k].date, { day: "numeric", month: "short", year: "numeric" })}</small></span><b class="num pr">${recVal(k, r[k].v)}</b></button>`).join("")}
    ${top ? `<div class="li"><span class="ic-box gold">${ic("flame")}</span><span class="grow"><b>${t("rec_week")}</b><small>${t("rec_week_s", { d: fmtDate(+top[0], { day: "numeric", month: "short", year: "numeric" }) })}</small></span><b class="num pr">${fmtKm(top[1], 1)} ${t("km")}</b></div>` : ""}</div>${r.k5 ? "" : `<p class="muted small">${t("rec_hint")}</p>`}`;
}

/* ===== Herausforderungen ===== */
export const who = x => x ? `<bdi>${esc(x)}</bdi>` : t("du_friend");
// „5 km in 27:18“ oder „6,60 km weit“
export const duelTxt = (k, v) => k === "far" ? t("du_far", { n: n(fmtKm(v)) }) : t("du_in", { k: k === "k21" ? t("rp_half") : `${n(DIST[k] / 1000)} ${t("km")}`, n: n(fmtTime(v)) });
// Unter einer Minute „43 s“, sonst „1:05“
const fmtGap = ms => { const s = Math.round(Math.abs(ms) / 1000); return s < 60 ? `${s} ${t("sec_short")}` : fmtTime(s * 1000); };
const gap = (k, a, b) => n(k === "far" ? `${fmtKm(Math.abs(a - b))} ${t("km")}` : fmtGap(a - b));
const verdict = (k, me, other, name) => me === other ? t("du_tie") : t(beats(k, me, other) ? (k === "far" ? "du_won_far" : "du_won") : k === "far" ? "du_lost_far" : "du_lost", { n: gap(k, me, other), x: who(name) });
export const duels = () => (D.duels ||= []);
export const openDuels = () => duels().filter(d => d.dir === "in" && !myBest(d, runs()));
export const duelRow = d => `<button class="card row-card du-in" data-go="duell"><span class="play-sm du">${ic("swords")}</span><span class="grow"><b>${t("du_calls", { x: who(d.n) })}</b><small>${duelTxt(d.k, d.v)}</small></span>${ic("chev", "flip")}</button>`;
function duelCard(d) {
  const del = `<button class="ib" data-act="duDel" data-id="${d.id}" aria-label="${t("delete")}">${ic("trash")}</button>`;
  if (d.dir === "in") {
    const b = myBest(d, runs()), win = b && beats(d.k, b.v, d.v);
    return `<div class="card du-card ${U.duNew === d.id ? "new" : ""}"><div class="du-top"><span class="play-sm du">${ic(win ? "trophy" : "swords")}</span><span class="grow"><small>${t("du_calls", { x: who(d.n) })}</small><b>${duelTxt(d.k, d.v)}</b></span>${del}</div>
      ${b ? `<p class="${win ? "du-win" : ""}">${verdict(d.k, b.v, d.v, d.n)}</p><p class="muted small">${t("du_mine")}: ${duelTxt(d.k, b.v)}</p>` : ""}
      ${b ? `<button class="btn ${win ? "primary" : ""}" data-sheet="duel|a|${d.id}">${ic("share")} ${t("du_answer")}</button>` : ""}
      ${win ? "" : `<button class="btn ${b ? "primary" : "go"}" data-act="${live() ? "runBack" : "duRun"}" data-id="${d.id}">${ic("play")} ${t(live() ? "resume" : b ? "du_again" : "du_accept")}</button>`}</div>`;
  }
  return `<div class="card du-card ${U.duNew === d.id ? "new" : ""}"><div class="du-top"><span class="play-sm du out">${ic("send")}</span><span class="grow"><small>${t("du_sent")}</small><b>${duelTxt(d.k, d.v)}</b></span>${del}</div>
    ${d.res.length ? d.res.toReversed().map(r => { const i = d.res.indexOf(r), lost = beats(d.k, r.v, d.v) && r.v !== d.v; return `<div class="du-res"><span class="grow"><b>${who(r.n)}: ${duelTxt(d.k, r.v)}</b><small class="${lost ? "" : "du-win"}">${verdict(d.k, d.v, r.v, r.n)}</small></span></div>${lost && !duels().some(x => x.from === d.id && x.v === r.v) ? `<button class="btn primary" data-act="duBack" data-id="${d.id}" data-r="${i}">${ic("swords")} ${t("du_back")}</button>` : ""}`; }).join("") : `<p class="muted small">${t("du_wait")}</p>`}
    <button class="btn" data-sheet="duel|c|${d.k}|${d.v}">${ic("share")} ${t("du_more")}</button></div>`;
}
// Unter einem Lauf: Was bedeutet er für offene Herausforderungen?
function duelResult(h) {
  return duels().filter(d => d.dir === "in" && h.start >= d.at).map(d => {
    const v = valueOf(d.k, h); if (!v && h.run.duel !== d.id) return "";
    const win = v && beats(d.k, v, d.v);
    return `<div class="card du-card"><div class="du-top"><span class="play-sm du">${ic(win ? "trophy" : "swords")}</span><span class="grow"><small>${t("du_vs", { x: who(d.n) })} · ${duelTxt(d.k, d.v)}</small><b class="${win ? "du-win" : ""}">${v ? verdict(d.k, v, d.v, d.n) : t("du_short")}</b></span></div>
      ${v ? `<button class="btn ${win ? "primary" : ""}" data-sheet="duel|a|${d.id}">${ic("share")} ${t("du_answer")}</button>` : ""}</div>`; }).join("");
}
// Fenster vor dem Verschicken: Vorschau, Name, was im Link steht
export function duelSheet(p) {
  const ans = p[0] === "a", d = ans && duels().find(x => x.id === p[1]), b = ans ? d && myBest(d, runs()) : { v: +p[2] }, k = ans ? d?.k : p[1];
  if (!b) return null;
  return { body: `<h2>${t(ans ? "du_answer" : "du_send_t")}</h2><div class="du-pv"><span class="play-sm du">${ic("swords")}</span><b class="disp">${duelTxt(k, b.v)}</b>${ans ? `<small>${verdict(k, b.v, d.v, d.n)}</small>` : `<small>${t("du_can")}</small>`}</div>
      <label class="flabel" for="duName">${t("du_name")}</label><input class="inp" id="duName" data-input="name" placeholder="${t("your_name")}" value="${esc(D.profile.name)}" autocomplete="given-name" maxlength="20">
      <div class="note small">${ic("lock")}<span>${t("du_priv")}</span></div>`,
    foot: `<div class="grid-2 gap"><button class="btn" data-act="duCopy">${ic("link")} ${t("du_copy")}</button><button class="btn primary" data-act="duSend">${ic("share")} ${t("share_go")}</button></div>` };
}

// Karte „Laufen“ im Fortschritt: Kilometer pro Woche oder Monat
export function runStats(buckets, labels) {
  const all = runs(); if (!all.length) return "";
  const km = buckets.map(([a, b]) => Math.round(all.filter(h => h.end >= a && h.end < b).reduce((x, h) => x + h.run.m, 0) / 100) / 10);
  return `<div class="card"><small class="eyebrow">${t("run_title")} · ${t("km")}</small>${barChart(km, labels)}</div>`;
}

export const runViews = {
  lauf() {
    const c = cfg(), all = runs(), wk = startOfWeek(Date.now());
    const sum = a => a.reduce((x, h) => x + h.run.m, 0);
    return page(`${head(t("run_title"), "home")}
      ${all.length ? `<div class="stat3-row"><div class="stat3"><small>${t("run_week")}</small><b class="num">${fmtKm(sum(all.filter(h => h.end >= wk)), 1)}</b><span>${t("km")}</span></div>
        <div class="stat3"><small>${t("rp_total")}</small><b class="num">${fmtKm(sum(all), 1)}</b><span>${t("km")}</span></div>
        <div class="stat3"><small>${t("rp_runs")}</small><b class="num">${all.length}</b></div></div>` : ""}
      ${planCard()}
      <button class="card row-card" data-go="duell"><span class="play-sm du">${ic("swords")}</span><span class="grow"><b>${t("du_title")}</b><small>${openDuels().length ? t("du_open", { n: n(openDuels().length) }) : t("du_cta")}</small></span>${ic("chev", "flip")}</button>
      ${sec(t(planNow() ? "rp_free" : "run_goal"))}
      <div class="lauf-goals">${GOALS.map(g => `<button class="opt ${!c.custom && c.goal === g ? "on" : ""}" data-lgoal="${g}">${g ? `<b class="num">${fmtGoal(g)}</b><small>${t("km")}</small>` : `<b>${t("run_free")}</b>`}</button>`).join("")}
        <button class="opt ${c.custom ? "on" : ""}" data-lgoal="own"><b>${t("run_own")}</b></button></div>
      ${c.custom ? stepper("lauf", c.km, "km|0.5", t("run_distance") + " (" + t("km") + ")", "big") : ""}
      ${sec(t("run_breaks"))}
      <div class="card">${sw("auto", t("run_auto"), t("run_auto_s"))}${sw("iv", t("run_iv"), t("run_iv_s"))}
        ${c.iv ? `<div class="chips lauf-ivs">${IVS.map(([a, b]) => `<button class="chip ${c.ivr === a && c.ivw === b ? "on" : ""}" data-liv="${a}|${b}">${a} / ${b} ${t("min")}</button>`).join("")}</div>
          <div class="grid-2 gap">${stepper("lauf", c.ivr, "ivr|0.5", `${t("run_run")} (${t("min")})`)}${stepper("lauf", c.ivw, "ivw|0.5", `${t("run_walk")} (${t("min")})`)}</div>` : ""}</div>
      <div class="card">${sw("map", t("run_map"), t("run_map_s"))}${sw("voice", t("run_voice"), t("run_voice_s"))}</div>
      <button class="btn go xl" data-act="${R.phase === "live" ? "runBack" : "runOpen"}">${ic("play")} ${t(R.phase === "live" ? "resume" : "run_start")}</button>
      <div class="note small">${ic("info")}<span>${t("run_note")}</span></div>
      <div class="week-box">${sec(t("week_plan"))}${weekBar()}<p class="muted small">${t("run_week_hint")}</p></div>
      ${all.length ? recordList(all) : ""}
      ${all.length ? `${sec(t("run_last"))}<div class="card list">${all.slice(-10).reverse().map(historyRow).join("")}</div>` : ""}`, "home");
  },

  // laufplan = laufender Plan oder Auswahl, laufplan/<key> = Vorschau
  laufplan(key) {
    const p = planNow();
    if (runPlan(key) && p?.key !== key) {
      const pl = runPlan(key), len = sessions(key).length, days = U.rpDays, end = Date.now() + daysToEnd(days, today(), !ranToday(), len) * DAY;
      return page(`${head(planTitle(key), "laufplan/alle")}<p class="muted">${t("rp_d_" + key)}</p>
        <div class="stat3-row"><div class="stat3"><small>${t("rp_weeks")}</small><b class="num">${pl.weeks.length}</b></div><div class="stat3"><small>${t("rp_runs")}</small><b class="num">${len}</b></div><div class="stat3"><small>${t("run_goal")}</small><b class="num">${fmtGoal(pl.km * 1000)}</b><span>${t("km")}</span></div></div>
        ${sec(t("rp_days"))}${dayPick(days, "u")}<p class="muted small">${t("rp_days_s")} ${t("rp_end", { d: fmtDate(end, { day: "numeric", month: "long", year: "numeric" }) })}</p>
        <button class="btn go xl" data-act="rpStart" data-k="${key}">${ic("check")} ${t("rp_begin")}</button>
        <div class="note small">${ic("info")}<span>${t("rp_health")}</span></div>${sec(t("rp_sched"))}${weekList(key, -1)}`, "home");
    }
    if (!p || key === "alle") return page(`${head(t("rp_plans"), p ? "laufplan" : "lauf")}<p class="muted">${t("rp_intro")}</p>
      ${RUN_PLANS.map(x => `<button class="card rp-pick" data-go="laufplan/${x.key}"><span class="rp-km"><b class="num">${x.km > 21 ? 21 : x.km}</b><small>${t("km")}</small></span><span class="grow"><small class="eyebrow">${p?.key === x.key ? t("rp_running") : t("lvl_" + x.lvl)}</small><b>${planTitle(x.key)}</b><small>${t("rp_d_" + x.key)}</small></span>${ic("chev", "flip")}</button>`).join("")}`, "home");
    const s = planNext(), all = sessions(p.key), left = all.length - p.at;
    return page(`${head(planTitle(p.key), "lauf")}
      ${s ? `<section class="hero3"><div class="h3-top"><span class="eyebrow">${inDays(nextIn(p))} · ${sessPos(s)}</span></div><h2 class="disp">${sessName(s)}</h2><p class="muted">${sessSub(s)}${s.m ? "" : `. ${t("rp_walk", { a: n(WARM), b: n(COOL), c: n(Math.round(stepsOf(s).reduce((a, x) => a + x[1], 0) / 6e4)) })}`}</p>
        <button class="btn go" data-act="${live() ? "runBack" : "rpRun"}">${ic("play")} ${t(live() ? "resume" : "rp_start")}</button></section>`
        : `<section class="hero3"><div class="h3-top"><span class="eyebrow">${t("rp_plan")}</span></div><h2 class="disp">${t("rp_done")}</h2><p class="muted">${t("rp_done_s")}</p><button class="btn go" data-act="rpNew">${t("rp_next_plan")}</button></section>`}
      <div class="rp-prog">${pbar(p.at, all.length)}<small class="muted">${t("rp_prog", { a: n(p.at), b: n(all.length) })}${s ? " · " + t("rp_end", { d: fmtDate(Date.now() + daysToEnd(p.days, today(), !ranToday(), left) * DAY, { day: "numeric", month: "long" }) }) : ""}</small></div>
      ${s ? `${sec(t("rp_days"))}${dayPick(p.days, "p")}<p class="muted small">${t("rp_late")}</p>` : ""}
      ${sec(t("rp_sched"))}<p class="muted small">${t("rp_tap")}</p>${weekList(p.key, p.at)}
      ${s ? `<button class="btn" data-go="laufplan/alle">${ic("list")} ${t("rp_other")}</button><button class="btn danger" data-act="rpEnd">${ic("x")} ${t("rp_stop")}</button>` : ""}`, "home");
  },

  duell() {
    const all = duels().toReversed(), rec = records(runs()), ks = ["k1", "k5", "k10", "k21", "far"].filter(k => rec[k]);
    return page(`${head(t("du_title"), "lauf")}${all.length ? "" : `<p class="muted">${t("du_intro")}</p>`}
      ${all.map(duelCard).join("")}
      ${sec(t("du_new"))}${ks.length ? `<p class="muted small">${t("du_pick")}</p><div class="card list">${ks.map(k => `<button class="li" data-sheet="duel|c|${k}|${rec[k].v}"><span class="ic-box gold">${ic("trophy")}</span><span class="grow"><b>${recName(k)}</b><small>${recVal(k, rec[k].v)}</small></span><span class="tag accent">${t("du_call")}</span></button>`).join("")}</div>` : `<div class="card empty small">${t("du_none")}</div>`}
      ${sec(t("du_got"))}<div class="coach-in"><input class="inp" id="duPaste" data-input="dupaste" placeholder="${t("du_paste")}" value="${esc(U.duDraft || "")}" autocomplete="off" enterkeyhint="go"><button class="btn primary" data-act="duTake" aria-label="${t("du_take")}">${ic("check")}</button></div><p class="muted small">${t("du_iphone")}</p>`, "home");
  },

  laufen() {
    const s = R.s, c = cfg(), live = R.phase === "live";
    const mapHost = c.map ? `<div class="rl-map" data-map="live"></div><div class="rl-tools"><button data-act="run3d" aria-label="3D"><b>3D</b></button><button id="rlFollow" class="hide" data-act="runCenter" aria-label="${t("run_center")}">${ic("target")}</button></div>` : "";
    const err = R.err && !(live && R.err === "signal") ? `<div class="note warn">${ic("info")}<span>${t("run_err_" + R.err)}</span></div>${R.err === "denied" ? `<button class="btn" data-act="runRetry">${ic("refresh")} ${t("run_retry")}</button>` : ""}` : "";
    if (!live) {
      const ok = R.pos && R.pos.acc <= 35;
      return `<div class="rl ${c.map ? "" : "nomap"}">${mapHost}
        <button class="rl-x" data-act="runCancel" aria-label="${t("back")}">${ic("x")}</button>
        <div class="rl-panel"><div class="rl-chips"><span class="chip on sm"><span>${R.sess?.duel ? `${t("du_vs", { x: who(R.sess.duel.n) })}` : R.sess ? `${t("rp_plan")} · ${sessName(R.sess)}` : goalName(goalOf(c))}</span></span>${R.sess ? `<span class="chip sm"><span>${R.sess.duel ? duelTxt(R.sess.duel.k, R.sess.duel.v) : sessSub(R.sess)}</span></span>` : c.iv ? `<span class="chip sm">${ivName([c.ivr * 6e4, c.ivw * 6e4])}</span>` : ""}</div>
          <div class="rl-gps ${ok ? "ok" : ""}" id="rlGps">${gpsText()}</div>${err}
          <button class="btn go xl" data-act="runGo" ${R.pos ? "" : "disabled"}>${ic("play")} ${t("run_go")}</button></div></div>`;
    }
    const L = liveVals(), state = s.paused ? "paused" : s.idle ? "idle" : walking(s) ? "rest" : "";
    return `<div class="rl ${c.map ? "" : "nomap"} ${state}">${mapHost}
      <button class="rl-x" data-go="home" aria-label="${t("nav_home")}">${ic("down")}</button>
      <div class="rl-panel">
        ${s.paused || s.idle ? `<div class="rl-state">${ic("pause")} ${t(s.paused ? "run_paused" : "run_idle")}</div>` : s.phase ? `<div class="rl-state iv">${t({ run: "run_run", rest: "run_walk", warm: "rp_warm", cool: "rp_cool" }[s.phase])} <b class="num" id="rlIv">${L.iv}</b>${roundTxt(s)}</div>` : ""}
        <div class="rl-main"><b class="num" id="rlKm">${L.km}</b><span>${t("km")}</span></div>
        ${s.goal || s.steps ? `<div class="rl-bar"><i id="rlBar" style="width:${L.pct}%"></i></div><small class="rl-left" id="rlLeft">${L.left}</small>` : ""}${s.duel ? `<div class="rl-duel ${L.ahead ? "up" : ""}" id="rlDuel">${ic("swords")}<span id="rlDuelT">${esc(L.duel)}</span></div>` : ""}
        <div class="rl-row">${tile(t("time"), L.time, "", "rlTime")}${tile(t("run_avg"), L.avg, "/" + t("km"), "rlAvg")}${tile(t("run_now"), L.now, "/" + t("km"), "rlNow")}${tile(t("run_speed"), L.speed, "km/h", "rlSpeed")}</div>
        ${err}<div class="rl-gps ${R.pos && R.pos.acc <= 35 ? "hide" : ""}" id="rlGps">${gpsText()}</div>
        <div class="rl-btns">${s.paused ? `<button class="btn" data-act="runEnd">${ic("stop")} ${t("run_end")}</button><button class="btn go" data-act="runResume">${ic("play")} ${t("resume")}</button>`
          : `<button class="btn" data-act="runDark">${ic("lock")} ${t("run_dark")}</button><button class="btn go" data-act="runPause">${ic("pause")} ${t("run_paused")}</button>`}</div>
      </div>
      ${R.dark ? `<div class="rl-dark" id="rlDark"><b class="num" id="rdKm">${L.km}</b><span>${t("km")}</span><div><b class="num" id="rdTime">${L.time}</b><b class="num" id="rdAvg">${L.avg}</b></div><small>${t("run_unlock")}</small><i id="rdHold"></i></div>` : ""}</div>`;
  },

  laufinfo(id) {
    const h = runs().find(x => x.id === id); if (!h) return page(`${head(t("run_title"), "lauf")}<div class="empty">${t("no_data")}</div>`);
    const r = h.run, segs = pathOf(h), fresh = U.freshRun === id, avg = pace(r.m, h.dur), max = Math.max(...r.splits, 1), min = Math.min(...r.splits);
    const rest = r.m - r.splits.length * 1000, restMs = h.dur - r.splits.reduce((a, b) => a + b, 0);
    return page(`${fresh ? confetti() : ""}${head(fresh ? t("run_done") : t("run_title"), fresh ? "home" : "back")}
      <p class="muted">${fmtDate(h.start, { weekday: "long", day: "numeric", month: "long" })} · ${n(new Date(h.start).toLocaleTimeString(lang() === "ar" ? "en-GB" : lang(), { hour: "2-digit", minute: "2-digit" }))}</p>
      ${segs.length ? `<div class="lauf-map">${cfg().map ? `<div class="lm-host" data-map="${id}"></div><div class="rl-tools"><button data-act="run3d" aria-label="3D"><b>3D</b></button><button data-act="runCenter" aria-label="${t("run_center")}">${ic("target")}</button></div>` : ""}<div class="lm-svg">${routeSvg(segs)}</div></div>` : ""}
      <div class="lauf-big"><b class="num">${fmtKm(r.m)}</b><span>${t("km")}</span>${r.goal ? `<em class="tag ${r.m >= r.goal ? "ok" : ""}">${r.m >= r.goal ? ic("check") + " " + t("run_goal_ok") : t("run_goal") + " " + goalName(r.goal)}</em>` : ""}</div>
      ${brokenBy(h, runs()).map(x => `<div class="card li-flat pr-card"><span class="ic-box gold">${ic("trophy")}</span><span class="grow"><small class="pr">${t("rec_new")}</small><b>${recName(x.k)}</b><small class="muted">${t(x.k === "far" ? "rec_more" : "rec_faster", { n: n(recVal(x.k, x.diff)) })}</small></span><b class="num pr">${recVal(x.k, x.v)}</b></div>`).join("")}${duelResult(h)}${planResult(h)}
      <div class="stat3-row four"><div class="stat3"><small>${t("time")}</small><b class="num">${fmtTime(h.dur)}</b></div>
        <div class="stat3"><small>${t("run_avg")}</small><b class="num">${fmtPace(avg)}</b><span>${t("min")}/${t("km")}</span></div>
        <div class="stat3"><small>${t("run_speed")}</small><b class="num">${fmtNum(h.dur ? r.m / h.dur * 3600 : 0, 1)}</b><span>km/h</span></div>
        <div class="stat3"><small>${t("run_kcal")}</small><b class="num">${fmtNum(r.kcal)}</b><span>kcal</span></div></div>
      ${r.iv ? `<div class="note small">${ic("clock")}<span>${ivName(r.iv)}</span></div>` : ""}
      <button class="btn lg" data-share="${id}">${ic("share")} ${t("share_btn")}</button>
      ${bestKind(h) ? `<button class="btn" data-sheet="duel|c|${bestKind(h).k}|${bestKind(h).v}">${ic("swords")} ${t("du_call_f")}</button>` : ""}
      ${r.splits.length ? `<div class="card"><small class="eyebrow">${t("run_splits")}</small><div class="splits">${r.splits.map((x, i) => `<div class="sp"><span class="num">${i + 1}</span><div class="bar"><i class="${x === min && r.splits.length > 1 ? "best" : ""}" style="width:${Math.max(12, x / max * 100).toFixed(1)}%"></i></div><b class="num">${fmtPace(x / 1000)}</b><span class="sp-b">${x === min && r.splits.length > 1 ? ic("trophy") : ""}</span></div>`).join("")}
        ${rest > 50 ? `<div class="sp rest"><span class="num">+${Math.round(rest)} m</span><div class="grow"></div><b class="num">${fmtTime(restMs)}</b><span class="sp-b"></span></div>` : ""}</div></div>` : ""}
      <div class="card bd-card"><small class="eyebrow">${t("bd_title")}</small>${bodyForExercise(JOG)}</div>
      ${fresh ? `<button class="btn go lg" data-go="home">${ic("check")} ${t("done")}</button>` : ""}
      <button class="btn danger" data-delh="${id}">${ic("trash")} ${t("delete")}</button>`);
  }
};
// Runde nur bei echten Wechseln anzeigen
function roundTxt(s) {
  if (!s.steps) return `<small>${t("run_round", { n: s.round })}</small>`;
  const k = s.steps.filter(x => x[0] === "run").length; return k > 1 && (s.phase === "run" || s.phase === "rest") ? `<small>${n(s.round + " / " + k)}</small>` : "";
}
// Nach einer Plan-Einheit: geschafft oder nicht, und was als Nächstes kommt
function planResult(h) {
  const x = h.run.plan; if (!x || !runPlan(x.key)) return "";
  const s = sessions(x.key)[x.i], p = planNow(), mine = p?.id === x.id, nx = mine && planNext(), open = mine && !x.ok && p.at === x.i;
  return `<div class="card rp-res ${x.ok ? "ok" : ""}"><small class="eyebrow">${planTitle(x.key)} · ${sessPos(s)}</small><b>${x.ok ? ic("check") : ""} ${t(x.ok ? (s.goal ? "rp_done" : "rp_ok") : "rp_miss")}</b>
    ${mine ? pbar(p.at, sessions(p.key).length) : ""}${open ? `<p class="muted small">${t("rp_miss_s")}</p><button class="btn" data-act="rpCount" data-h="${h.id}">${ic("check")} ${t("rp_count")}</button>` : nx ? `<p class="muted small">${t("rp_nx", { d: inDays(nextIn(p)), s: sessName(nx) })}</p>` : ""}</div>`;
}
export function gpsText() {
  return R.err ? "" : !R.pos ? `<span class="spin sm"></span> ${t("run_gps_wait")}` : `${ic("target")} ${t(R.pos.acc <= 12 ? "run_gps_good" : R.pos.acc <= 35 ? "run_gps_ok" : "run_gps_bad")} · ±${n(Math.round(R.pos.acc) + " m")}`;
}
export function liveVals() {
  const s = R.s, np = nowPace(s), st = s.steps && stepsLeft(s), ld = s.duel && !s.hit ? lead(s.duel, s.m, s.ms) : null, name = s.duel?.n || t("du_friend");
  return { km: fmtKm(s.m), time: fmtTime(s.ms), avg: fmtPace(pace(s.m, s.ms)), now: fmtPace(np), speed: np ? fmtNum(3600 / np, 1) : "0", pct: st ? (100 - st.left / st.all * 100).toFixed(1) : s.goal ? Math.min(100, s.m / s.goal * 100).toFixed(1) : 0,
    left: s.hit ? t(st ? "rp_ok" : "run_goal_ok") : st ? t("rp_left", { n: fmtTime(st.left + 999) }) : t("run_left", { n: fmtKm(Math.max(0, s.goal - Math.floor(s.m / 10) * 10)) }), iv: s.phase ? fmtTime(phaseLeft(s) + 999) : "", on: running(s), ahead: ld >= 0 && ld !== null,
    duel: !s.duel ? "" : ld === null ? t("du_vs", { x: name }) : t(ld >= 0 ? "du_ahead" : "du_behind", { n: fmtGap(ld), x: name }) };
}
