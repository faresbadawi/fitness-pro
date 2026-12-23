// Offline-Speicher. Nach Änderungen VERSION erhöhen (oder tools/update-sw.mjs ausführen).
const VERSION = "fp-v26";
const MEDIA = "fp-media-360";
const MAP = "fp-karte", MAP_MAX = 1500;   // schon gesehene Kartenteile für unterwegs ohne Netz
let puts = 0;
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/style.css", "css/fonts.css",
  "js/app.js", "js/views.js", "js/workout.js", "js/store.js", "js/plans.js", "js/i18n.js", "js/sound.js", "js/ui.js", "js/coach.js", "js/body.js", "js/track.js", "js/run.js", "js/runviews.js", "js/runplan.js", "js/duel.js", "js/map.js", "js/share.js", "js/drive.js", "js/config.js", "js/data/exercises.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== MEDIA && k !== MAP).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Karte (OpenFreeMap): Kacheln, Schrift und Symbole zuerst aus dem Speicher, Stil und Verzeichnis zuerst aus dem Netz
  if (e.request.method === "GET" && url.hostname === "tiles.openfreemap.org") {
    const fixed = /\/planet\/\d|\/fonts\/|\/sprites\//.test(url.pathname);
    e.respondWith(caches.open(MAP).then(async c => {
      const find = () => c.match(e.request, { ignoreVary: true });
      if (fixed) { const hit = await find(); if (hit) return hit; }
      try {
        const res = await fetch(e.request);
        if (res.ok) { c.put(e.request, res.clone()); if (++puts % 100 === 0) c.keys().then(ks => ks.slice(0, Math.max(0, ks.length - MAP_MAX)).forEach(k => c.delete(k))); }
        return res;
      } catch (err) { const hit = await find(); if (hit) return hit; throw err; }
    }));
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Animationen und Schriften: beim ersten Laden speichern, danach offline aus dem Speicher
  if (url.pathname.includes("/assets/anim/") || url.pathname.includes("/assets/fonts/") || url.pathname.includes("/assets/sfx/") || url.pathname.includes("/assets/voice/")) {
    e.respondWith(caches.open(MEDIA).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  // App-Dateien: erst Netz (damit Updates ankommen), ohne Internet aus dem Speicher
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match("index.html"))));
});
