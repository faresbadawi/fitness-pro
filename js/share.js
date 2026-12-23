// Bild zum Teilen: entsteht komplett auf dem Gerät (Canvas), es wird nichts hochgeladen.
// Hinter der Strecke liegt die echte Karte (nur der Ausschnitt wird geladen), ohne Internet bleibt die Linie allein. Start und Ziel lassen sich ausblenden, damit niemand den Wohnort sieht.
import { EX } from "./store.js";
import { t, lang } from "./i18n.js";
import { fmtDate, fmtNum, fmtKg, fmtDur } from "./ui.js";
import { pathOf, fmtKm, fmtTime, fmtPace, fmtGoal } from "./run.js";
import { dist, pace } from "./track.js";
import { mapShot } from "./map.js";
import { bodyForItems, bodyForExercise } from "./body.js";

const JOG = "oLrKqDH", W = 1080, PAD = 84;
const DISP = '"Barlow Condensed","Noto Sans Arabic",system-ui,sans-serif', BODY = 'Barlow,"Noto Sans Arabic",system-ui,sans-serif';
export const SIZES = { story: 1920, post: 1350 };

// Alles rund um Start und Ziel entfernen. Der Kreis sitzt absichtlich versetzt, sonst verriete seine Mitte die Adresse.
export function hideEnds(segs, id = "") {
  const pts = segs.flat(); if (pts.length < 2) return [];
  let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const shift = (p, k) => { const a = ((h >>> k) % 360) * Math.PI / 180, r = 40 + (h >>> (k + 3)) % 60; return [p[0] + Math.sin(a) * r / 111320, p[1] + Math.cos(a) * r / (111320 * Math.cos(p[0] * Math.PI / 180))]; };
  const zones = [shift(pts[0], 0), shift(pts.at(-1), 5)], out = [];
  for (const g of segs) {
    let cur = [];
    // Lange gerade Stücke in kleine Schritte teilen, damit auch sie sauber abgeschnitten werden
    const fine = g.flatMap((p, i) => { if (!i) return [p]; const a = g[i - 1], n = Math.max(1, Math.ceil(dist(a, p) / 15)); return Array.from({ length: n }, (_, k) => [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n]); });
    for (const p of fine) { if (zones.some(z => dist(z, p) < 220)) { if (cur.length > 1) out.push(cur); cur = []; } else cur.push(p); }
    if (cur.length > 1) out.push(cur);
  }
  return out;
}

const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// Muskel-Figur als Bild: Klassen durch feste Farben ersetzen, weil ein einzelnes SVG das Stylesheet nicht kennt
async function figureImg(html) {
  const m = html.match(/<svg[\s\S]*?<\/svg>/); if (!m) return null;
  const col = { l0: "#4b4b55", l1: "#6d2430", l2: "#ab2234", l3: "#f01f35" };
  const s = m[0].replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1672"').replace(/ aria-label="[^"]*"/, "")
    .replaceAll('class="bd-skin"', 'fill="#2c2c34" stroke="#2c2c34" stroke-width=".6"').replace(/class="bd-m (l\d)"/g, (_, l) => `fill="${col[l]}" stroke="#101014" stroke-width=".8"`);
  return img("data:image/svg+xml;charset=utf-8," + encodeURIComponent(s));
}

export async function makeCard(h, { fmt = "story", route = true, hide = true, map = true, bg = null } = {}) {
  const run = h.kind === "run", H = SIZES[fmt], rtl = lang() === "ar", up = s => String(s).toLocaleUpperCase(lang());
  await Promise.all(["italic 800 100px", "800 40px", "700 40px"].map(f => document.fonts.load(`${f} "Barlow Condensed"`, "Az09")).concat(["600", "700"].map(f => document.fonts.load(`${f} 40px Barlow`, "Az09")))).catch(() => {});
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), css = getComputedStyle(document.documentElement), acc = css.getPropertyValue("--accent").trim() || "#e5172c", acc2 = css.getPropertyValue("--accent-2").trim() || "#ff4a5c";
  const x0 = rtl ? W - PAD : PAD, x1 = W - x0, dir = rtl ? -1 : 1, top = fmt === "story" ? 210 : 74, bot = H - (fmt === "story" ? 230 : 84);
  c.direction = rtl ? "rtl" : "ltr"; c.textBaseline = "alphabetic";
  const text = (s, x, y, font, color, align = "start") => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y); return c.measureText(s).width; };
  const it = rtl ? "" : "italic ";

  // Hintergrund: dunkel mit rotem Schein und schräger Fläche wie in der App
  c.fillStyle = "#0a0a0c"; c.fillRect(0, 0, W, H);
  let g = c.createRadialGradient(W * .78, H * .3, 0, W * .78, H * .3, W * 1.05); g.addColorStop(0, acc + "5c"); g.addColorStop(.55, acc + "1c"); g.addColorStop(1, acc + "00"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (bg) {
    c.drawImage(bg, 0, 0);
    g = c.createLinearGradient(0, 0, 0, top + 250); g.addColorStop(0, "rgba(10,10,12,.94)"); g.addColorStop(.5, "rgba(10,10,12,.72)"); g.addColorStop(1, "rgba(10,10,12,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createLinearGradient(0, bot - 760, 0, bot - 380); g.addColorStop(0, "rgba(10,10,12,0)"); g.addColorStop(.55, "rgba(10,10,12,.72)"); g.addColorStop(1, "rgba(10,10,12,.95)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  c.fillStyle = "rgba(255,255,255,.028)"; c.beginPath(); c.moveTo(W * .66, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(W * .36, H); c.fill();

  // Kopf: Zeichen, Name, Datum
  const logo = await img("icons/icon-192.png").catch(() => null);
  if (logo) { c.save(); c.beginPath(); c.roundRect(rtl ? x0 - 84 : x0, top, 84, 84, 22); c.clip(); c.drawImage(logo, rtl ? x0 - 84 : x0, top, 84, 84); c.restore(); }
  c.direction = "ltr"; text("FITNESS PRO", x0 + dir * 106, top + 57, `italic 800 48px ${DISP}`, "#fff", rtl ? "right" : "left"); c.direction = rtl ? "rtl" : "ltr";
  text(fmtDate(h.start, { day: "numeric", month: "long", year: "numeric" }), x1, top + 55, `600 32px ${BODY}`, "#a2a2ad", "end");

  // Unten: Werte
  const stats = run ? [[t("time"), fmtTime(h.dur), ""], [t("run_avg"), fmtPace(pace(h.run.m, h.dur)), "/" + t("km")], [t("run_speed"), fmtNum(h.dur ? h.run.m / h.dur * 3600 : 0, 1), "km/h"]]
    : [[t("time"), fmtDur(h.dur), t("min")], [t("sets"), String(h.sets.length), ""], h.vol ? [t("volume"), fmtKg(h.vol), t("kg")] : [t("exercises"), String(new Set(h.sets.map(s => s.ex)).size), ""]];
  const colW = (W - 2 * PAD) / 3;
  c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(PAD, bot - 158, W - 2 * PAD, 2);
  stats.forEach(([l, v, u], i) => {
    const x = x0 + dir * colW * i;
    let fs = 28; c.font = `700 ${fs}px ${BODY}`; while (c.measureText(up(l)).width > colW - 16 && fs > 16) c.font = `700 ${--fs}px ${BODY}`;
    text(up(l), x, bot - 104, `700 ${fs}px ${BODY}`, "#a2a2ad");
    const w = text(v, x, bot - 14, `${it}800 92px ${DISP}`, "#fff"); if (u) text(u, x + dir * (w + 12), bot - 14, `700 34px ${DISP}`, "#a2a2ad");
  });

  // Große Zeile: Kilometer oder Name des Trainings
  let y = bot - 210, head;
  if (run) {
    const w = text(fmtKm(h.run.m), x0, y, `${it}800 290px ${DISP}`, "#fff"); text(t("km"), x0 + dir * (w + 26), y, `800 84px ${DISP}`, acc2); head = y - 225;
    if (h.run.goal && h.run.m >= h.run.goal) { text(`✓ ${t("run_goal_ok")} · ${fmtGoal(h.run.goal)} ${t("km")}`, x0, head - 22, `700 40px ${BODY}`, "#34d975"); head -= 66; }
    if (h.best?.length) { const more = h.best.length > 1 ? ` +${h.best.length - 1}` : ""; text(`★ ${t("rec_new")}: ${h.best[0]}${more}`, x0, head - 22, `700 40px ${BODY}`, "#ffc531"); head -= 66; }
  } else {
    const parts = String(h.title || h.name || t("workouts")).split(" · "), title = up(parts.at(-1));
    let fs = 150, lines; const wrap = () => { const out = [""]; for (const w of title.split(" ")) { const n = (out.at(-1) + " " + w).trim(); if (c.measureText(n).width > W - 2 * PAD && out.at(-1)) out.push(w); else out[out.length - 1] = n; } return out; };
    do { fs -= 6; c.font = `${it}800 ${fs}px ${DISP}`; lines = wrap(); } while (fs > 60 && (lines.length > 2 || lines.some(l => c.measureText(l).width > W - 2 * PAD)));
    y -= 6;
    // Lateinischer Name in der arabischen App: rechts stehen lassen, aber von links nach rechts setzen (sonst springen Klammern)
    const latin = rtl && !/[\u0600-\u06ff]/.test(title); if (latin) c.direction = "ltr";
    lines.toReversed().forEach((l, i) => text(l, x0, y - i * fs * .95, `${it}800 ${fs}px ${DISP}`, "#fff", rtl ? "right" : "left"));
    c.direction = rtl ? "rtl" : "ltr";
    head = y - (lines.length - 1) * fs * .95 - fs * .8;
    const sub = h.records ? `★ ${h.records === 1 ? t("new_pr") : t("share_pr", { n: h.records })}` : parts.length > 1 ? parts[0] : "";
    if (sub) { text(sub, x0, head - 22, `700 40px ${BODY}`, h.records ? "#ffc531" : acc2); head -= 66; }
  }

  // Mitte: Strecke oder Muskel-Figur
  const box = { x: PAD, y: top + 130, w: W - 2 * PAD, h: head - 40 - (top + 130) };
  const segs = run && route ? (hide ? hideEnds(pathOf(h), h.id) : pathOf(h)).filter(s => s.length > 1) : [];
  if (segs.length && map && !bg) {
    const shot = await mapShot(segs, W, H, { x: box.x + 30, y: box.y + 30, w: box.w - 60, h: box.h - 60 }).catch(() => null);
    if (shot) return makeCard(h, { fmt, route, hide, map, bg: shot });
    cv.noMap = true;
  }
  if (bg) { c.direction = "ltr"; text("© OpenMapTiles © OpenStreetMap", W / 2, H - 28, `600 22px ${BODY}`, "#8b8b96", "center"); }
  else if (segs.length) drawRoute(c, segs, box, acc, acc2, !hide);
  else {
    const main = h.sets.filter(s => ["strength", "power"].includes(EX[s.ex]?.cat)), fig = await figureImg(run ? bodyForExercise(JOG) : bodyForItems((main.length ? main : h.sets).map(s => ({ ex: s.ex })))).catch(() => null);
    if (fig) { const s = Math.min(box.w / 400, box.h / 418); c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 40; c.drawImage(fig, (W - 400 * s) / 2, box.y + (box.h - 418 * s) / 2, 400 * s, 418 * s); c.restore(); }
  }
  return cv;
}
function drawRoute(c, segs, b, acc, acc2, ends) {
  const pts = segs.flat(), k = Math.cos(pts[0][0] * Math.PI / 180), X = pts.map(p => p[1] * k), Y = pts.map(p => -p[0]);
  const ax = Math.min(...X), ay = Math.min(...Y), dx = Math.max(...X) - ax, dy = Math.max(...Y) - ay, m = 34, s = Math.min((b.w - 2 * m) / (dx || 1e-9), (b.h - 2 * m) / (dy || 1e-9));
  const P = p => [b.x + (b.w - dx * s) / 2 + (p[1] * k - ax) * s, b.y + (b.h - dy * s) / 2 + (-p[0] - ay) * s];
  const path = () => { c.beginPath(); for (const g of segs) g.forEach((p, i) => i ? c.lineTo(...P(p)) : c.moveTo(...P(p))); };
  c.save(); c.lineCap = c.lineJoin = "round";
  c.shadowColor = acc2; c.shadowBlur = 60; c.strokeStyle = acc; c.lineWidth = 20; path(); c.stroke();
  c.shadowBlur = 0; c.strokeStyle = "#fff"; c.lineWidth = 22; path(); c.stroke(); c.strokeStyle = acc; c.lineWidth = 13; path(); c.stroke();
  if (ends) for (const [p, col] of [[pts.at(-1), "#14161c"], [pts[0], "#22c55e"]]) { c.beginPath(); c.arc(...P(p), 19, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 8; c.strokeStyle = "#fff"; c.stroke(); }
  c.restore();
}

/* ===== Weitergeben ===== */
export const toBlob = cv => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("bild")), "image/jpeg", .93));
const file = (blob, h) => new File([blob], `fitness-pro-${new Date(h.start).toISOString().slice(0, 10)}.jpg`, { type: "image/jpeg" });
export function canShare(blob, h) { try { return !!navigator.canShare?.({ files: [file(blob, h)] }); } catch (e) { return false; } }
export async function shareCard(blob, h) {
  const url = new URL(".", location.href).href.split(/[?#]/)[0];
  const txt = h.kind === "run" ? t("share_txt_run", { n: `${fmtKm(h.run.m)} ${t("km")}` }) : t("share_txt_work");
  try { await navigator.share({ files: [file(blob, h)], text: `${txt} ${url}` }); return true; } catch (e) { if (e.name === "AbortError") return false; throw e; }
}
export function saveCard(blob, h) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file(blob, h).name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
