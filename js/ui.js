// Kleine Bausteine: Icons, Formatierung, Diagramme, Hinweise
import { EX } from "./store.js";
import { lang } from "./i18n.js";

const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  run: '<circle cx="15" cy="4.2" r="1.9"/><path d="M6.5 9.5l4-2.3 3.4 1.6-2.6 5 3.4 2.6-1 5M11.3 13.8l-2 3.7-4.8.3M13.9 8.8l1.8 2.8 3.3.5"/>',
  share: '<path d="M12 15V3.5M7.5 7.5L12 3l4.5 4.5M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7"/>',
  swords: '<path d="M4 4l11 11M20 4L9 15M4 4v3.5M4 4h3.5M20 4v3.5M20 4h-3.5M13 17l4-4M7 13l4 4M16 16l4 4M8 16l-4 4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h8"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  bksp: '<path d="M9 5h11v14H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  dumbbell: '<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.8 1.2 2.7 2 3 0-3-.5-5.5.5-8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 20h8"/>',
  body: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M7 9.5l5-1 5 1M9 21l3-7 3 7"/>',
  home2: '<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',
  gym: '<path d="M2 12h3M19 12h3M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  skip: '<path d="M5 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14" stroke-width="2.5"/>',
  grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor"/><circle cx="15" cy="6" r="1.4" fill="currentColor"/><circle cx="9" cy="12" r="1.4" fill="currentColor"/><circle cx="15" cy="12" r="1.4" fill="currentColor"/><circle cx="9" cy="18" r="1.4" fill="currentColor"/><circle cx="15" cy="18" r="1.4" fill="currentColor"/>',
  minus: '<path d="M5 12h14"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01" stroke-width="2.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'
};
export const ic = (n, cls = "") =>
  `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const exName = id => EX[id]?.name[lang()] || EX[id]?.name.en || id;
export const gif = (id, lazy = false) => `<img src="${EX[id]?.gif}" alt="" ${lazy ? 'loading="lazy" ' : ""}decoding="async">`;
export const thumb = id => `<div class="thumb">${gif(id, true)}</div>`;

export function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
export function fmtNum(n, d = 0) {
  return Number(n).toLocaleString(lang() === "ar" ? "en-US" : lang(), { maximumFractionDigits: d, minimumFractionDigits: 0 });
}
export function fmtKg(n) { return n >= 10000 ? fmtNum(n / 1000, 1) + "t" : fmtNum(n); }
export function fmtDur(ms) {
  const m = Math.round(ms / 60000);
  return m >= 60 ? Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") : String(m);
}
export function fmtDate(ts, opts = { day: "numeric", month: "numeric" }) {
  // Richtungszeichen entfernen, sonst stehen arabische Datumsangaben in Diagrammen verdreht
  return new Date(ts).toLocaleDateString(lang() === "ar" ? "ar-EG-u-nu-latn" : lang(), opts).replace(/[‎‏؜]/g, "");
}

/* Diagramme (SVG, Farben aus den Design-Tokens) */
let gid = 0;
export function lineChart(vals, labels, { w = 340, h = 130 } = {}) {
  if (vals.length < 2) vals = vals.length ? [vals[0], vals[0]] : [0, 0];
  const n = vals.length, max = Math.max(...vals), min = Math.min(...vals);
  const span = max - min || Math.max(1, max * .2);
  const lo = min - span * .15, hi = max + span * .15;
  const X = i => 16 + i * (w - 32) / (n - 1), Y = v => h - 22 - (v - lo) / (hi - lo) * (h - 36);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const id = "lg" + (++gid);
  const every = Math.ceil(n / 7);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${[0, 1, 2].map(k => `<line x1="16" x2="${w - 16}" y1="${14 + k * (h - 36) / 2}" y2="${14 + k * (h - 36) / 2}" stroke="var(--line)" stroke-dasharray="3 4"/>`).join("")}
    <path d="${d} L${X(n - 1)} ${h - 22} L16 ${h - 22}Z" fill="url(#${id})"/>
    <path d="${d}" fill="none" stroke="var(--accent-2)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === n - 1 ? 4.5 : 2.5}" fill="${i === n - 1 ? "var(--accent-2)" : "var(--panel)"}" stroke="var(--accent-2)" stroke-width="2"/>`).join("")}
    <text x="${pts[n - 1][0]}" y="${pts[n - 1][1] - 9}" font-size="10" font-weight="700" fill="var(--text)" text-anchor="end">${fmtNum(vals[n - 1], 1)}</text>
    ${(labels || []).map((l, i) => (i % every && i !== n - 1) ? "" : `<text x="${X(i)}" y="${h - 5}" font-size="9" fill="var(--muted)" text-anchor="middle">${esc(l)}</text>`).join("")}
  </svg>`;
}
export function barChart(vals, labels, { w = 340, h = 120 } = {}) {
  const max = Math.max(1, ...vals), n = vals.length, slot = (w - 32) / n, bw = Math.min(26, slot * .6);
  const every = Math.ceil(n / 8);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img">${vals.map((v, i) => {
    const x = 16 + i * slot + (slot - bw) / 2, bh = Math.max(v ? 3 : 0, v / max * (h - 36));
    return `<rect x="${x}" y="${h - 22 - bh}" width="${bw}" height="${bh}" rx="4" fill="${i === n - 1 ? "var(--accent)" : "color-mix(in srgb,var(--accent) 45%,var(--panel-2))"}"/>
      ${v ? `<text x="${x + bw / 2}" y="${h - 26 - bh}" font-size="9" fill="var(--muted)" text-anchor="middle">${fmtKg(v)}</text>` : ""}
      ${(i % every && i !== n - 1) ? "" : `<text x="${x + bw / 2}" y="${h - 6}" font-size="9" fill="var(--muted)" text-anchor="middle">${esc(labels[i])}</text>`}`;
  }).join("")}</svg>`;
}

let toastT;
export function toast(msg) {
  let el = document.getElementById("toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.append(el); }
  el.textContent = msg; el.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2200);
}

export function confetti() {
  const c = ["var(--accent)", "var(--accent-2)", "var(--warm)", "#fff", "var(--rest)"];
  let h = '<div class="confetti" aria-hidden="true">';
  for (let i = 0; i < 40; i++) h += `<i style="left:${(i * 37) % 100}%;background:${c[i % 5]};animation-delay:${(i % 9) * .09}s;animation-duration:${1.8 + (i % 5) * .3}s"></i>`;
  return h + "</div>";
}
