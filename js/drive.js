// Abgleich über das eigene Google Drive des Nutzers (versteckter App-Ordner „appDataFolder“).
// Es gibt keinen eigenen Server: die Daten liegen nur auf den Geräten und im Drive des Nutzers.
// Berechtigung: drive.appdata (laut Google „nicht sensibel“) – die App sieht nur ihren eigenen Ordner, keine anderen Dateien.
import { mergeDuels } from "./duel.js";
import { D, save, fillFrom, onSave } from "./store.js";
import { GOOGLE_CLIENT_ID } from "./config.js";

const KEY = "fitnesspro.drive";          // { on, email, last } – nur auf diesem Gerät
const TOK = "fitnesspro.drive.tok";      // Zugangsschlüssel (1 Stunde gültig), nur für diese Sitzung
const FILE = "fitnesspro.json";
const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";

export const DRIVE = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(DRIVE)); } catch (e) { /* voll */ } };
let tok = (() => { try { const t = JSON.parse(sessionStorage.getItem(TOK)); return t && t.exp > Date.now() + 60e3 ? t : null; } catch (e) { return null; } })();
export const driveReady = () => !!GOOGLE_CLIENT_ID;
export const driveOn = () => !!DRIVE.on;
export const hasToken = () => !!tok && tok.exp > Date.now() + 60e3;
export const state = { busy: false, err: "", synced: false };
let notify = () => {};
export function onDriveChange(fn) { notify = fn; }

/* ===== Google-Anmeldung (Google Identity Services, Token im Browser) ===== */
let gis = null;
function loadGis() {
  if (gis) return gis;
  gis = new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => ok(window.google); s.onerror = () => { gis = null; no(new Error("net")); };
    document.head.appendChild(s);
  });
  return gis;
}
// Muss direkt aus einem Tippen kommen (sonst blockiert der Browser das Google-Fenster)
function getToken(prompt) {
  return loadGis().then(g => new Promise((ok, no) => {
    const c = g.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID, scope: SCOPE, prompt, login_hint: DRIVE.email || undefined,
      callback: r => {
        if (r.error || !r.access_token) return no(new Error(r.error === "access_denied" ? "denied" : "auth"));
        if (!g.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return no(new Error("denied"));
        tok = { t: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 };
        try { sessionStorage.setItem(TOK, JSON.stringify(tok)); } catch (e) { /* egal */ }
        ok(tok);
      },
      error_callback: e => no(new Error(e?.type === "popup_closed" ? "closed" : e?.type === "popup_failed_to_open" ? "popup" : "auth"))
    });
    c.requestAccessToken();
  }));
}

async function api(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { Authorization: "Bearer " + tok.t, ...(opt.headers || {}) } });
  if (r.status === 401) { tok = null; try { sessionStorage.removeItem(TOK); } catch (e) { /* egal */ } throw new Error("expired"); }
  if (!r.ok) throw new Error("net");
  return r;
}

/* ===== Zusammenführen: nichts geht verloren ===== */
// Trainings und Körpergewicht werden vereinigt; bei Programmen, Profil und Maximalwerten gewinnt der neuere Stand.
// Gelöschtes (gone) bleibt gelöscht. Einstellungen (Sprache, Klang, Design) bleiben pro Gerät.
export function mergeData(local, remote) {
  if (!remote) return local;
  const newer = (remote.mod || 0) > (local.mod || 0) ? remote : local, older = newer === local ? remote : local;
  const gone = [...new Set([...(local.gone || []), ...(remote.gone || [])])].slice(-500), g = new Set(gone);
  // Frisches Gerät (Einrichtung nicht fertig): sein leeres Profil darf das gespeicherte nie überschreiben, auch wenn es neuer ist
  const setUp = x => !!x.profile?.onboarded, prof = setUp(newer) || !setUp(older) ? [older, newer] : [newer, older];
  const byId = (a, b) => { const m = new Map(); for (const x of b || []) m.set(x.id, x); for (const x of a || []) m.set(x.id, x); return [...m.values()].filter(x => !g.has(x.id)); };
  const history = byId(newer.history, older.history).sort((a, b) => a.start - b.start);
  // Programme in der Reihenfolge des neueren Stands, Programme nur vom anderen Gerät hinten an
  const progs = byId(newer.programs, older.programs), order = new Map((newer.programs || []).map((p, i) => [p.id, i]));
  progs.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));
  const bw = new Map(); for (const x of [...(older.bwLog || []), ...(newer.bwLog || [])]) bw.set(x.d, x);
  return {
    ...local, v: 1, gone, history, programs: progs,
    bwLog: [...bw.values()].sort((a, b) => a.d - b.d),
    profile: { ...prof[0].profile, ...prof[1].profile, onboarded: !!(local.profile?.onboarded || remote.profile?.onboarded) },
    runDays: newer.runDays || older.runDays || {},
    duels: mergeDuels(newer.duels, older.duels, g),
    runPlan: newer.runPlan === undefined ? older.runPlan : newer.runPlan,   // null = Plan beendet
    maxes: { ...(older.maxes || {}), ...(newer.maxes || {}) },
    settings: local.settings, mod: Math.max(local.mod || 0, remote.mod || 0)
  };
}

async function findFile() {
  const q = encodeURIComponent(`name='${FILE}'`);
  const j = await (await api(`${API}/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`)).json();
  return j.files?.[0]?.id || null;
}
async function upload(id, data) {
  const body = JSON.stringify(data);
  if (id) return api(`${UP}/files/${id}?uploadType=media`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body });
  const meta = JSON.stringify({ name: FILE, parents: ["appDataFolder"], mimeType: "application/json" });
  const b = "fp" + Math.random().toString(36).slice(2);
  const multi = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
  return api(`${UP}/files?uploadType=multipart`, { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + b }, body: multi });
}
async function who() {
  try { const j = await (await api(`${API}/about?fields=user(emailAddress)`)).json(); return j.user?.emailAddress || ""; } catch (e) { return ""; }
}

/* ===== Abgleich ===== */
let running = null;
export function sync() {
  if (running) return running;
  if (!hasToken()) return Promise.resolve(false);
  state.busy = true; state.err = ""; notify();
  running = (async () => {
    try {
      const id = await findFile();
      const remote = id ? await (await api(`${API}/files/${id}?alt=media`)).json() : null;
      const merged = mergeData(JSON.parse(JSON.stringify(D)), remote);
      const changed = JSON.stringify({ ...merged, settings: 0, mod: 0 }) !== JSON.stringify({ ...D, settings: 0, mod: 0 });
      if (changed) fillFrom(merged);
      const { settings, ...share } = D;           // Einstellungen bleiben auf dem Gerät
      if (!remote || JSON.stringify({ ...share, mod: 0 }) !== JSON.stringify({ ...remote, settings: undefined, mod: 0 })) await upload(id, share);
      DRIVE.last = Date.now(); keep(); state.synced = true;
      return changed;
    } catch (e) {
      state.err = e.message === "expired" ? "" : e.message;
      return false;
    } finally { state.busy = false; running = null; notify(); }
  })();
  return running;
}

// Verbinden (erstes Mal: Google fragt nach Erlaubnis)
export async function connect() {
  state.err = ""; state.busy = true; notify();
  try {
    await getToken(DRIVE.on ? "" : "consent");
    DRIVE.on = true; DRIVE.email = (await who()) || DRIVE.email || ""; keep();
    state.busy = false;
    return await sync();
  } catch (e) { state.err = e.message; state.busy = false; notify(); return false; }
}
// Nach Ablauf des Schlüssels (1 Stunde) neu holen – geht ohne Rückfrage, braucht aber ein Tippen
export async function resume() {
  if (hasToken()) return sync();
  try { await getToken(""); return await sync(); } catch (e) { state.err = e.message; notify(); return false; }
}
export function disconnect() {
  try { if (tok && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(tok.t, () => {}); } catch (e) { /* egal */ }
  tok = null; try { sessionStorage.removeItem(TOK); } catch (e) { /* egal */ }
  for (const k of Object.keys(DRIVE)) delete DRIVE[k]; keep();
  state.synced = false; state.err = ""; notify();
}

// Nach jedem Speichern kurz warten und dann hochladen (nur solange der Schlüssel gilt)
let timer = 0;
onSave(() => {
  if (!DRIVE.on || !hasToken()) return;
  clearTimeout(timer); timer = setTimeout(sync, 4000);
});
// Schon verbunden: Google-Skript vorab laden, damit das Fenster beim Tippen sofort aufgeht (Safari blockiert es sonst)
if (DRIVE.on && driveReady() && !hasToken()) loadGis().catch(() => {});
// Beim Öffnen der App: abgleichen, wenn der Schlüssel aus dieser Sitzung noch gilt
if (DRIVE.on && hasToken()) setTimeout(sync, 800);
// Beim Schließen/Wechseln der App ausstehende Änderungen sofort hochladen
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && timer && hasToken()) { clearTimeout(timer); timer = 0; sync(); } });
