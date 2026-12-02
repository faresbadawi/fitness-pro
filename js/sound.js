// Töne und Vibration. Vier Klangpakete (in den Einstellungen wählbar) plus echter Applaus am Ende.
// Applaus und Gong: LibreOffice-Galerie (MPL 2.0), siehe assets/sfx/QUELLE.txt
import { D } from "./store.js";

let AC = null, master = null;
const buf = {};
export function unlockAudio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createDynamicsCompressor(); master.connect(AC.destination);
      for (const k of ["applause", "gong"]) load(k);
    }
    if (AC.state === "suspended") AC.resume();
  } catch (e) { AC = null; }
}
function load(k) {
  fetch(`assets/sfx/${k}.mp3`).then(r => r.arrayBuffer())
    .then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no)))
    .then(b => { buf[k] = b; }).catch(() => {});
}
function file(k, vol = .9, delay = 0) {
  if (!AC || !buf[k]) return false;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = buf[k]; g.gain.value = vol;
  s.connect(g).connect(master); s.start(AC.currentTime + delay);
  return true;
}

// Ein Ton. o: { type, delay, to (Gleitton), lp (Tiefpass), force (auch wenn Tippgeräusche aus) }
function tone(freq, dur = .08, vol = .12, o = {}) {
  if (!AC || (!o.force && !D.settings.sound)) return;
  const osc = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + (o.delay || 0);
  osc.type = o.type || "sine"; osc.frequency.setValueAtTime(freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur * .8);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + .006);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  let node = osc.connect(g);
  if (o.lp) { const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; node = node.connect(f); }
  node.connect(master); osc.start(t0); osc.stop(t0 + dur + .03);
}
const sig = (f, d, v, o = {}) => tone(f, d, v, { ...o, force: true });
// Glocke wie im Boxring: Grundton mit unharmonischen Obertönen
const bell = (f, delay = 0, v = .16) => [[1, 1, 1.6], [2.76, .45, .9], [5.4, .22, .5], [8.9, .1, .3]]
  .forEach(([m, a, d]) => sig(f * m, d, v * a, { delay }));
const chord = (fs, d, v, o) => fs.forEach(f => sig(f, d, v, o));

const PACKS = {
  // Kräftig und treibend: Sägezahn durch Tiefpass, schnelle Anstiege
  sport: {
    tap() { tone(160, .05, .14, { to: 70 }); tone(2600, .012, .03, { type: "triangle" }); },
    toggle() { tone(700, .05, .07, { type: "triangle" }); tone(1050, .06, .07, { type: "triangle", delay: .05 }); },
    tick() { sig(1046, .11, .2, { type: "triangle" }); sig(2093, .05, .05, { delay: .005 }); },
    go() {
      [523, 659, 784].forEach((f, i) => sig(f, .12, .12, { type: "sawtooth", lp: 2600, delay: i * .07 }));
      chord([1046, 1568], .5, .1, { type: "sawtooth", lp: 3200, delay: .21 }); sig(130, .35, .25, { to: 60, delay: .21 });
    },
    set() { sig(1318, .16, .14, { type: "triangle" }); sig(1760, .3, .14, { type: "triangle", delay: .09 }); },
    rest() { sig(880, .35, .12, { type: "triangle", to: 520 }); sig(440, .3, .08, { delay: .12 }); },
    done() {
      [392, 523, 659].forEach((f, i) => sig(f, .14, .12, { type: "sawtooth", lp: 2400, delay: i * .12 }));
      chord([523, 659, 784, 1046], 1.1, .08, { type: "sawtooth", lp: 2800, delay: .38 }); sig(98, .6, .25, { to: 55, delay: .38 });
    }
  },
  // 8-Bit wie alte Spielkonsolen
  arcade: {
    tap() { tone(1400, .025, .045, { type: "square" }); },
    toggle() { tone(880, .04, .05, { type: "square" }); tone(1320, .05, .05, { type: "square", delay: .045 }); },
    tick() { sig(660, .09, .09, { type: "square" }); },
    go() { sig(988, .08, .09, { type: "square" }); sig(1319, .35, .09, { type: "square", delay: .08 }); },
    set() { [784, 988, 1175, 1568].forEach((f, i) => sig(f, .07, .07, { type: "square", delay: i * .05 })); },
    rest() { sig(784, .5, .08, { type: "square", to: 196 }); },
    done() { [523, 659, 784, 1046, 784, 1046, 1319, 1568].forEach((f, i) => sig(f, i === 7 ? .5 : .1, .08, { type: "square", delay: i * .09 })); }
  },
  // Boxring: Glocke, Holzschlag und Gong
  boxing: {
    tap() { tone(820, .035, .1, { type: "triangle", to: 600 }); },
    toggle() { tone(620, .04, .09, { type: "triangle" }); tone(900, .04, .08, { type: "triangle", delay: .05 }); },
    tick() { sig(1200, .05, .22, { type: "triangle", to: 700 }); },
    go() { bell(880, 0); bell(880, .32); bell(880, .64); },
    set() { bell(1175, 0, .12); },
    rest() { bell(660, 0, .18); },
    done() { if (!file("gong", 1)) bell(220, 0, .3); }
  },
  // Leise und weich (bisheriger Klang)
  soft: {
    tap() { tone(1700, .03, .05, { type: "triangle" }); },
    toggle() { tone(1200, .04, .06, { type: "triangle" }); tone(1600, .04, .05, { type: "triangle", delay: .045 }); },
    tick() { sig(880, .12, .16); },
    go() { sig(1320, .45, .18); },
    set() { sig(990, .2, .12); },
    rest() { sig(660, .2, .14); sig(520, .3, .14, { delay: .18 }); },
    done() { [523, 659, 784, 1047].forEach((f, i) => sig(f, .35, .13, { delay: i * .11 })); }
  }
};
export const SOUND_PACKS = Object.keys(PACKS);
const P = () => PACKS[D.settings.sfx] || PACKS.sport;

export const snd = {
  tap() { P().tap(); },
  toggle() { P().toggle(); },
  tick() { P().tick(); },
  go() { P().go(); },
  set() { P().set(); },
  rest() { P().rest(); },
  done() { P().done(); },
  // Ende des Trainings: Fanfare des Pakets und danach Applaus
  finish() { P().done(); if (D.settings.applause) file("applause", .9, D.settings.sfx === "boxing" ? 1.2 : .9); },
  preview() { P().go(); setTimeout(() => P().set(), 900); },
  applause() { file("applause", .9); }
};
export function buzz(p) {
  if (!D.settings.vib || !navigator.userActivation?.hasBeenActive) return;
  try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* nicht unterstützt */ }
}
