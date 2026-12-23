// Herausforderungen per Link. Alles steckt im Link hinter dem #, das schickt der Browser an keinen Server.
// Im Link stehen nur: Kennung, Art, Wert und Vorname. Keine Strecke, kein Ort, kein Datum.
// Reine Rechnung ohne Bildschirm (prüfbar mit node tools/check-run.mjs).
import { RECORDS, records } from "./runplan.js";

export const DIST = { k1: 1000, k5: 5000, k10: 10000, k21: 21097.5 };   // far = weitester Lauf in Metern
const okVal = (k, v) => Number.isInteger(v) && (k === "far" ? v >= 100 && v <= 300000 : k in DIST && v >= DIST[k] * 130 && v <= DIST[k] * 3600);
// Name aus einem fremden Link: ohne Steuer- und Richtungszeichen, höchstens 20 Zeichen
export const cleanName = s => [...String(s ?? "").replace(/[\p{C}<>]/gu, "").trim()].slice(0, 20).join("");
// Gewonnen hat, wer mindestens gleich gut ist
export const beats = (k, mine, theirs) => k === "far" ? mine >= theirs : mine <= theirs;

/* type: c = Herausforderung, a = Antwort (o = Wert, der zu schlagen war). Das x am Ende verhindert, dass Messenger ein letztes - oder _ abschneiden. */
export function encodeDuel({ type, id, k, v, n = "", o = 0 }) {
  const bytes = new TextEncoder().encode(JSON.stringify([1, type, id, k, v, cleanName(n), ...(type === "a" ? [o] : [])]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") + "x";
}
export function decodeDuel(code) {
  try {
    const s = String(code).trim(); if (s.length > 400 || !/^[\w-]+x$/.test(s)) return null;
    const raw = atob(s.slice(0, -1).replace(/-/g, "+").replace(/_/g, "/"));
    const [ver, type, id, k, v, n, o] = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
    if (ver !== 1 || !["c", "a"].includes(type) || typeof id !== "string" || !/^[a-z0-9]{6,24}$/.test(id) || !okVal(k, v) || type === "a" && !okVal(k, o)) return null;
    return { type, id, k, v, n: cleanName(n), ...(type === "a" ? { o } : {}) };
  } catch (e) { return null; }
}
export const codeIn = text => String(text).match(/duell\/([\w-]+)/)?.[1] || "";

// Link in die Liste übernehmen. Gibt { d, state } zurück: new, known, own, answer
export function takeDuel(list, x, now) {
  let d = list.find(y => y.id === x.id);
  if (x.type === "c") {
    if (d) return { d, state: d.dir === "out" ? "own" : "known" };
    d = { id: x.id, k: x.k, v: x.v, n: x.n, at: now, dir: "in", res: [] }; list.push(d); return { d, state: "new" };
  }
  if (d && d.dir !== "out") return { d, state: "known" };
  if (!d) { d = { id: x.id, k: x.k, v: x.o, n: "", at: now, dir: "out", res: [] }; list.push(d); }
  if (!d.res.some(r => r.n === x.n && r.v === x.v)) d.res.push({ n: x.n, v: x.v, at: now });
  return { d, state: "answer" };
}
export const valueOf = (k, h) => RECORDS.find(r => r[0] === k)[1](h);
// Mein bestes Ergebnis, seit die Herausforderung da ist: { v, id } oder nichts. Frühere Läufe zählen nicht.
export const myBest = (d, runs) => records(runs.filter(h => h.start >= d.at))[d.k];
// Womit fordert man nach diesem Lauf am besten heraus? Die längste volle Strecke, sonst die Weite.
export function bestKind(h) { for (const k of ["k21", "k10", "k5", "k1", "far"]) { const v = valueOf(k, h); if (v && okVal(k, v)) return { k, v }; } return null; }
export const goalFor = d => d.k === "far" ? d.v + 10 : d.k === "k21" ? 21100 : DIST[d.k];
// Unterwegs: Vorsprung in ms gegenüber gleichmäßigem Tempo des anderen (minus = Rückstand)
export const lead = (d, m, ms) => d.k in DIST && m > 100 ? d.v * m / DIST[d.k] - ms : null;
export function mergeDuels(a = [], b = [], gone = new Set()) {
  const out = new Map(b.map(d => [d.id, d]));
  for (const d of a) { const o = out.get(d.id), res = [...(d.res || [])]; for (const r of o?.res || []) if (!res.some(x => x.n === r.n && x.v === r.v)) res.push(r); out.set(d.id, { ...d, at: Math.min(d.at, o?.at ?? d.at), res }); }
  return [...out.values()].filter(d => !gone.has(d.id)).sort((x, y) => x.at - y.at);
}
