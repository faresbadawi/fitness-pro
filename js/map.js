// 3D-Karte für den Lauf: MapLibre mit der freien Vektorkarte von OpenFreeMap (ohne Schlüssel, ohne Konto).
// Der Stil ist aus der Tourplan-App übernommen und fürs Laufen umgebaut: keine Hausnummern und kaum Symbole,
// dafür Wege, Parks und Wasser deutlich. Wird erst geladen, wenn eine Karte gebraucht wird.
import { D } from "./store.js";
const OFM = "https://tiles.openfreemap.org", KEY = "fitnesspro.karte";
let lib = null;
function loadLib() {
  return lib ||= new Promise((ok, no) => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "vendor/maplibre-gl.css"; document.head.append(l);
    const s = document.createElement("script"); s.src = "vendor/maplibre-gl.js";
    s.onload = () => ok(window.maplibregl); s.onerror = () => { lib = null; s.remove(); no(new Error("lib")); };
    document.head.append(s);
  });
}
const DARK = { bg: "#12161f", resid: "#161b26", park: "#17382a", wood: "#143226", grass: "#1a3a2c", pitch: "#1f4a37", sand: "#3a3527", area: "#1b2130", water: "#123a5e", river: "#1d5583",
  casing: "#0b0e15", minor: "#3d475b", service: "#333c4e", path: "#d9b382", big: "#59657e", rail: "#39425a", bound: "#4a546c", text: "#eef2fb", halo: "#0b0e15", wtext: "#86b6e8", ptext: "#e6cba6", lo: "#222a3a", hi: "#3d4a63" };
const LIGHT = { bg: "#f1efea", resid: "#ece9e3", park: "#c4e3b8", wood: "#aed6a4", grass: "#d0e8c4", pitch: "#a8d8b0", sand: "#f1e6c4", area: "#e6e4e6", water: "#9fd0f0", river: "#86c1ea",
  casing: "#d5d0c8", minor: "#ffffff", service: "#fbfaf8", path: "#b8793a", big: "#ffe2a6", rail: "#b9b6b6", bound: "#a5a0b5", text: "#252a36", halo: "#ffffff", wtext: "#2c6fa8", ptext: "#7c4b1c", lo: "#e3dfd8", hi: "#cbc5bc" };
const Z = (...a) => ["interpolate", ["exponential", 1.4], ["zoom"], ...a];

async function runStyle(dark) {
  let st = null;
  try { const r = await fetch(OFM + "/styles/liberty"); if (r.ok) { st = await r.json(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* voll */ } } } catch (e) { /* offline */ }
  if (!st) try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* leer */ }
  if (!st) throw new Error("style");
  const C = dark ? DARK : LIGHT;
  // Weg damit: Schattenbild, Symbole, Einbahnpfeile, Straßenschilder, Muster
  st.layers = st.layers.filter(l => l.type !== "raster" && !/^poi_|one_way|shield|pattern|hatching|^airport|^landuse_(hospital|school)|^boundary_disputed/.test(l.id));
  for (const l of st.layers) {
    const id = l.id, p = l.paint ||= {}, y = l.layout ||= {};
    if (l.type === "background") p["background-color"] = C.bg;
    else if (l.type === "fill") {
      const c = /^park/.test(id) ? C.park : /wood/.test(id) ? C.wood : /grass|wetland|cemetery/.test(id) ? C.grass : /pitch|track/.test(id) ? C.pitch : /sand/.test(id) ? C.sand : id === "water" ? C.water : /residential/.test(id) ? C.resid : id === "building" ? C.lo : C.area;
      p["fill-color"] = c; delete p["fill-pattern"]; delete p["fill-outline-color"];
      p["fill-opacity"] = id === "building" ? .9 : 1;
    } else if (l.type === "line") {
      if (/path_pedestrian$/.test(id)) { // Lauf- und Fußwege: früher sichtbar, breiter, warm
        l.minzoom = 12.5; delete p["line-dasharray"]; y["line-cap"] = "round"; y["line-join"] = "round";
        p["line-color"] = C.path; p["line-width"] = Z(13, .8, 15, 1.8, 17, 4, 20, 14); p["line-opacity"] = dark ? .75 : .8; continue;
      }
      p["line-color"] = /^park_outline/.test(id) ? C.park : /^waterway/.test(id) ? C.river : /^aeroway/.test(id) ? C.area : /^boundary/.test(id) ? C.bound : /rail/.test(id) ? C.rail
        : /casing/.test(id) ? C.casing : /motorway|trunk|secondary|_link/.test(id) ? C.big : /service_track/.test(id) ? C.service : C.minor;
    } else if (l.type === "fill-extrusion") {
      l.minzoom = 14; delete l.maxzoom;
      Object.assign(p, { "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 0], 0, C.lo, 60, C.hi], "fill-extrusion-opacity": Z(14, 0, 15.2, dark ? .82 : .88), "fill-extrusion-vertical-gradient": true });
    } else if (l.type === "symbol") {
      p["text-color"] = /water/.test(id) ? C.wtext : /name-path/.test(id) ? C.ptext : C.text;
      p["text-halo-color"] = C.halo; p["text-halo-width"] = 1.6; delete p["text-halo-blur"];
      if (/^highway-name-(minor|major|path)$/.test(id)) { y["text-font"] = ["Noto Sans Bold"]; y["symbol-spacing"] = 320; y["text-size"] = Z(13, 10, 16, 12.5, 19, 16); l.minzoom = /major/.test(id) ? 13 : 14.5; }
    }
  }
  return st;
}

const toGeo = segs => ({ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: segs.filter(g => g.length > 1).map(g => g.map(p => [p[1], p[0]])) } });
const el = (cls, html = "") => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; return d; };

function addRoute(gl, segs, dark) {
  const red = getComputedStyle(document.documentElement).getPropertyValue("--accent-2").trim() || "#ff4a5c";
  const top = gl.getStyle().layers.find(l => l.type === "symbol")?.id, line = { "line-cap": "round", "line-join": "round" };
  gl.addSource("lauf", { type: "geojson", data: toGeo(segs) });
  gl.addLayer({ id: "lauf-glow", type: "line", source: "lauf", layout: line, paint: { "line-color": red, "line-width": Z(11, 10, 17, 30), "line-blur": Z(11, 8, 17, 22), "line-opacity": dark ? .55 : .35 } }, top);
  gl.addLayer({ id: "lauf-rand", type: "line", source: "lauf", layout: line, paint: { "line-color": "#fff", "line-width": Z(11, 5, 17, 11), "line-opacity": .95 } }, top);
  gl.addLayer({ id: "lauf-linie", type: "line", source: "lauf", layout: line, paint: { "line-color": dark ? "#f01f35" : "#e5172c", "line-width": Z(11, 3.2, 17, 7.5) } }, top);
}

// Kartenbild fürs Teilen: unsichtbar in doppelter Auflösung zeichnen und als Canvas zurückgeben.
// box = Bereich im Bild (Pixel), in dem die Strecke liegen soll. Straßennamen bleiben weg, sie würden den Ort verraten.
export async function mapShot(segs, w, h, box) {
  const host = el("rm-shot"); host.style.cssText = `position:fixed;left:-9999px;top:0;width:${w / 2}px;height:${h / 2}px`; document.body.append(host);
  let gl, timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("karte")), 15000); }); late.catch(() => {});
  const wait = p => Promise.race([p, late]);
  try {
    const [ml, style] = await wait(Promise.all([loadLib(), runStyle(true)]));
    style.layers = style.layers.filter(l => !/^highway-name/.test(l.id));
    const pts = segs.flat(), la = pts.map(p => p[0]), lo = pts.map(p => p[1]);
    let tiles = 0;
    gl = new ml.Map({ container: host, style, center: [(Math.min(...lo) + Math.max(...lo)) / 2, (Math.min(...la) + Math.max(...la)) / 2], zoom: 13, pitch: 42, pixelRatio: 2, interactive: false, attributionControl: false, preserveDrawingBuffer: true, fadeDuration: 0 });
    gl.on("data", e => { if (e.tile && e.sourceId !== "lauf") tiles++; });
    await wait(new Promise(ok => gl.once("load", ok)));
    addRoute(gl, segs, true);
    // Geneigte Karte: so lange nachstellen, bis die Strecke genau in den Bereich passt
    const b = { x: box.x / 2, y: box.y / 2, w: box.w / 2, h: box.h / 2 };
    for (let i = 0; i < 8; i++) {
      const P = pts.map(p => gl.project([p[1], p[0]])), X = P.map(p => p.x), Y = P.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
      const c = gl.unproject([(x0 + x1) / 2 + w / 4 - (b.x + b.w / 2), (y0 + y1) / 2 + h / 4 - (b.y + b.h / 2)]);
      gl.jumpTo({ center: c, zoom: Math.min(16, gl.getZoom() + Math.log2(Math.min(b.w / (x1 - x0 || 1), b.h / (y1 - y0 || 1)))) });
    }
    await wait(new Promise(ok => { gl.once("idle", ok); gl.triggerRepaint(); }));
    if (!tiles) throw new Error("kacheln");
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(gl.getCanvas(), 0, 0, w, h);
    return cv;
  } finally { clearTimeout(timer); try { gl?.remove(); } catch (e) { /* egal */ } host.remove(); }
}

// Eine Karte mit eigenem Element: Die App baut Bildschirme neu auf, die Karte wird dabei nur umgehängt.
export class RunMap {
  constructor(key, { onFree } = {}) {
    this.key = key; this.box = el("rm-box"); this.follow = true; this.tilt = true; this.segs = []; this.dead = false; this.onFree = onFree || (() => {});
    this.dark = D.settings.theme !== "light";
  }
  attach(host) { if (this.box.parentNode !== host) { host.append(this.box); host.classList.toggle("ready", !!this.ready); this.gl?.resize(); } }
  async init({ center, segs, live }) {
    const [ml, style] = await Promise.all([loadLib(), runStyle(this.dark)]);
    if (this.dead) return;
    this.segs = segs || []; this.live = live;
    const gl = this.gl = new ml.Map({ container: this.box, style, center: center || [10.4, 51.2], zoom: center ? 16 : 5, pitch: center ? 55 : 0, maxPitch: 70, attributionControl: { compact: true }, fadeDuration: 150 });
    gl.on("dragstart", () => { if (this.follow) { this.follow = false; this.onFree(); } });
    await new Promise(ok => gl.once("load", ok));
    if (this.dead) return;
    addRoute(gl, this.segs, this.dark);
    this.ready = true;
    if (live) { if (this.pos) this.move(this.pos, this.head, true); }
    else this.overview(0);
  }
  marker(html, cls, lngLat) { return new window.maplibregl.Marker({ element: el(cls, html) }).setLngLat(lngLat).addTo(this.gl); }
  setRoute(segs) { this.segs = segs; if (this.ready) this.gl.getSource("lauf").setData(toGeo(segs)); }
  move(p, head, jump) {
    this.pos = p; this.head = head; if (!this.ready) return;
    const at = [p.lo, p.la];
    if (!this.me) this.me = new window.maplibregl.Marker({ element: el("rm-me", "<i></i>"), pitchAlignment: "map", rotationAlignment: "map" }).setLngLat(at).addTo(this.gl);
    this.me.setLngLat(at).setRotation(head || 0);
    if (!this.follow) return;
    const o = { center: at, bearing: this.tilt ? head || 0 : 0, pitch: this.tilt ? 58 : 0, zoom: jump || this.gl.getZoom() < 14 ? 16.4 : this.gl.getZoom() };
    if (jump) this.gl.jumpTo(o); else this.gl.easeTo({ ...o, duration: 900, easing: x => x });
  }
  recenter() { this.follow = true; if (this.pos) this.move(this.pos, this.head, true); else this.overview(500); }
  toggle3d() { this.tilt = !this.tilt; if (this.live) { this.follow = true; if (this.pos) this.move(this.pos, this.head); } else this.gl?.easeTo({ pitch: this.tilt ? 52 : 0, bearing: 0, duration: 600 }); return this.tilt; }
  // Fertiger Lauf: ganze Strecke zeigen, mit Start, Ziel und Kilometern
  overview(duration) {
    const pts = this.segs.flat(); if (!pts.length || !this.ready) return;
    const la = pts.map(p => p[0]), lo = pts.map(p => p[1]);
    this.gl.fitBounds([[Math.min(...lo), Math.min(...la)], [Math.max(...lo), Math.max(...la)]], { padding: { top: 70, bottom: 40, left: 40, right: 40 }, maxZoom: 16.5, pitch: this.tilt ? 48 : 0, duration });
  }
  pins(list) { for (const m of list) this.marker(m.text || "", "rm-pin " + m.cls, [m.p[1], m.p[0]]); }
  destroy() { this.dead = true; try { this.gl?.remove(); } catch (e) { /* egal */ } this.box.remove(); }
}

// Strecke ohne Karte zeichnen: für ausgeschaltete Karte, ohne Internet und als kleines Bild im Verlauf
export function routeSvg(segs, w = 340, h = 220, pad = 18, stroke = 4) {
  const pts = segs.flat(); if (pts.length < 2) return "";
  const k = Math.cos(pts[0][0] * Math.PI / 180), X = pts.map(p => p[1] * k), Y = pts.map(p => -p[0]);
  const x0 = Math.min(...X), y0 = Math.min(...Y), dx = Math.max(...X) - x0, dy = Math.max(...Y) - y0, s = Math.min((w - 2 * pad) / (dx || 1e-9), (h - 2 * pad) / (dy || 1e-9));
  const P = p => [(w - dx * s) / 2 + (p[1] * k - x0) * s, (h - dy * s) / 2 + (-p[0] - y0) * s].map(v => v.toFixed(1)).join(" ");
  const a = P(pts[0]).split(" "), b = P(pts.at(-1)).split(" ");
  return `<svg class="rsvg" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true"><path d="${segs.filter(g => g.length > 1).map(g => "M" + g.map(P).join("L")).join("")}" fill="none" stroke="var(--accent-2)" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${a[0]}" cy="${a[1]}" r="${stroke * 1.4}" fill="var(--ok)"/><circle cx="${b[0]}" cy="${b[1]}" r="${stroke * 1.4}" fill="var(--text)"/></svg>`;
}
