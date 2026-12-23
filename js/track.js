// Reine Rechenlogik für den Lauf (ohne Browser, mit node tools/check-run.mjs prüfbar).
// Bekommt GPS-Punkte und Uhrzeiten, liefert Strecke, Laufzeit, Tempo, Kilometerzeiten und Intervalle.
const R = 6371000, rad = Math.PI / 180;
export function dist(a, b) {
  const dLa = (b[0] - a[0]) * rad, dLo = (b[1] - a[1]) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function bearing(a, b) {
  const y = Math.sin((b[1] - a[1]) * rad) * Math.cos(b[0] * rad);
  const x = Math.cos(a[0] * rad) * Math.sin(b[0] * rad) - Math.sin(a[0] * rad) * Math.cos(b[0] * rad) * Math.cos((b[1] - a[1]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
const MAX_ACC = 35, MAX_V = 9, IDLE = 9000;   // ungenaue Punkte (m), unmögliche Sprünge (m/s), Stillstand bis zur Auto-Pause (ms)

// steps: fester Ablauf aus dem Laufplan [[warm|run|rest|cool, ms], …], danach frei weiter
// goal: Meter oder 0 (frei) · iv: null oder { run, rest } in ms · auto: automatische Pause
export function newTrack({ goal = 0, iv = null, steps = null, auto = true, now = 0 } = {}) {
  return { goal, iv: steps ? null : iv, steps, si: 0, auto, start: now, m: 0, ms: 0, seg: [], splits: [], paused: false, idle: false, last: null, lastT: now, moveT: now, bad: 0, phase: steps ? steps[0][0] : iv ? "run" : "", phaseMs: 0, round: 1, hit: false, acc: null, head: 0, win: [] };
}
export const walking = s => WALK.includes(s.phase);
const WALK = ["rest", "warm", "cool"];
// Rest der laufenden Phase und Rest bis zum Ende des letzten Laufstücks (ms)
export const phaseLeft = s => s.phase ? Math.max(0, (s.steps ? s.steps[s.si][1] : s.iv[s.phase]) - s.phaseMs) : 0;
export function stepsLeft(s) {
  const end = s.steps.findLastIndex(x => x[0] === "run"), sum = (a, b) => s.steps.slice(a, b).reduce((x, y) => x + y[1], 0);
  const all = sum(0, end + 1); return { all, left: s.hit ? 0 : Math.max(0, all - sum(0, s.si) - s.phaseMs) };
}
export const running = s => !s.paused && !s.idle;

// Uhr weiterstellen. Gibt Ereignisse zurück: phase
export function tick(s, now) {
  const dt = Math.max(0, now - s.lastT), ev = []; s.lastT = now;
  if (!running(s)) return ev;
  s.ms += dt;
  if (s.steps && s.phase) {
    s.phaseMs += dt;
    while (s.phase && s.phaseMs >= s.steps[s.si][1]) {
      s.phaseMs -= s.steps[s.si][1];
      const was = s.phase; s.si++; s.phase = s.steps[s.si]?.[0] || "";
      if (was === "rest") s.round++;
      // Geschafft ist die Einheit nach dem letzten Laufstück, das Ausgehen ist Zugabe
      if (was === "run" && !s.hit && !s.steps.slice(s.si).some(x => x[0] === "run")) { s.hit = true; ev.push("goal"); }
      ev.push("phase");
    }
  } else if (s.iv) {
    s.phaseMs += dt;
    let len = s.iv[s.phase];
    while (s.phaseMs >= len) {
      s.phaseMs -= len;
      if (s.phase === "rest") s.round++;
      s.phase = s.phase === "run" ? "rest" : "run"; len = s.iv[s.phase]; ev.push("phase");
    }
  }
  return ev;
}
// Neuer GPS-Punkt. Ereignisse: km, goal, idle, move
export function feed(s, now, la, lo, acc) {
  const ev = tick(s, now); s.acc = acc;
  if (acc > MAX_ACC) return ev;
  const p = [la, lo];
  if (s.paused) { s.last = null; return ev; }
  if (!s.last) { s.last = { p, t: now }; s.seg.push([p]); s.moveT = now; return ev; }
  const d = dist(s.last.p, p), dt = Math.max(.5, (now - s.last.t) / 1000);
  if (d / dt > MAX_V && d > 15) {
    // Ausreißer ignorieren; bleibt das GPS dabei, dort neu ansetzen, ohne die Lücke zu zählen
    if (++s.bad >= 4) { s.bad = 0; s.last = { p, t: now }; s.seg.push([p]); s.moveT = now; }
    return ev;
  }
  s.bad = 0;
  // Mindestschritt gegen GPS-Zittern; aus dem Stand heraus erst ab einem deutlichen Weg weiterzählen
  if (d < (s.idle ? Math.max(12, Math.min(25, acc * 1.4)) : Math.max(6, Math.min(15, acc * .8)))) {
    if (s.auto && !s.idle && !WALK.includes(s.phase) && now - s.moveT > IDLE) {
      // Stillstand: die Wartezeit wieder abziehen
      const back = Math.min(s.ms, now - s.moveT); s.ms -= back; if (s.iv || s.steps) s.phaseMs = Math.max(0, s.phaseMs - back);
      s.idle = true; ev.push("idle");
    }
    return ev;
  }
  if (s.idle) { s.idle = false; ev.push("move"); s.win = []; }
  const before = s.m; s.m += d; s.head = bearing(s.last.p, p);
  s.seg[s.seg.length - 1].push(p); s.last = { p, t: now }; s.moveT = now;
  s.win.push([s.ms, s.m]); while (s.win.length > 2 && s.ms - s.win[0][0] > 25000) s.win.shift();
  // Volle Kilometer: Zeitpunkt zwischen den beiden Punkten anteilig bestimmen
  const msPrev = s.prevMs ?? 0;
  for (let k = Math.floor(before / 1000) + 1; k * 1000 <= s.m; k++) {
    const at = msPrev + (s.ms - msPrev) * (k * 1000 - before) / d, sum = s.splits.reduce((a, b) => a + b, 0);
    s.splits.push(Math.round(at - sum)); ev.push("km");
  }
  s.prevMs = s.ms;
  if (s.goal && !s.hit && s.m >= s.goal) { s.hit = true; ev.push("goal"); }
  return ev;
}
export function pause(s, now) { tick(s, now); s.paused = true; s.idle = false; s.last = null; s.win = []; }
export function resume(s, now) { s.lastT = now; s.moveT = now; s.paused = false; }

// Tempo in Sekunden pro Kilometer (0 = noch keins)
export const pace = (m, ms) => m > 20 && ms > 0 ? ms / m : 0;
export function nowPace(s) {
  if (!running(s) || s.win.length < 3) return 0;
  const a = s.win[0], b = s.win[s.win.length - 1];
  return b[1] - a[1] > 12 ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
}

/* ===== Route klein speichern ===== */
// Punkte weglassen, die weniger als tol Meter von der Linie abweichen (Douglas-Peucker)
export function simplify(pts, tol = 3) {
  if (pts.length < 3) return pts.slice();
  const k = Math.cos(pts[0][0] * rad), X = p => p[1] * k * rad * R, Y = p => p[0] * rad * R;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), ax = X(pts[a]), ay = Y(pts[a]), dx = X(pts[b]) - ax, dy = Y(pts[b]) - ay, l = dx * dx + dy * dy;
    let mi = 0, md = 0;
    for (let i = a + 1; i < b; i++) {
      const px = X(pts[i]) - ax, py = Y(pts[i]) - ay, u = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0;
      const d = Math.hypot(px - u * dx, py - u * dy); if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// Kompakter Text (Google-Polyline-Verfahren, 5 Nachkommastellen ≈ 1 m)
export function encode(pts) {
  let out = "", la = 0, lo = 0;
  const num = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { out += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } out += String.fromCharCode(v + 63); };
  for (const p of pts) { const a = Math.round(p[0] * 1e5), b = Math.round(p[1] * 1e5); num(a - la); num(b - lo); la = a; lo = b; }
  return out;
}
export function decode(str) {
  const out = []; let i = 0, la = 0, lo = 0;
  const num = () => { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < str.length) { la += num(); lo += num(); out.push([la / 1e5, lo / 1e5]); }
  return out;
}
