// Töne und Vibration. Vier Klangpakete (in den Einstellungen wählbar), ruhiger Abschluss-Klang.
// Gong: LibreOffice-Galerie (MPL 2.0), siehe assets/sfx/QUELLE.txt
import { D } from "./store.js";

let AC = null, master = null;
const buf = {};
export function unlockAudio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createDynamicsCompressor(); master.connect(AC.destination);
      load("gong");
    }
    if (AC.state === "suspended") AC.resume();
    loadVoice(vlang());
  } catch (e) { AC = null; }
}
function load(k) {
  fetch(`assets/sfx/${k}.mp3`).then(r => r.arrayBuffer())
    .then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no)))
    .then(b => { buf[k] = b; }).catch(() => {});
}
// Sprachansagen (bereit, Pause, geschafft) in der App-Sprache, siehe assets/voice/QUELLE.txt
const VOICE = ["get-ready", "rest", "complete"];
function loadVoice(l) {
  for (const k of VOICE) if (!(l + "/" + k in buf)) {
    buf[l + "/" + k] = null;
    fetch(`assets/voice/${l}/${k}.mp3`).then(r => r.arrayBuffer())
      .then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no)))
      .then(b => { buf[l + "/" + k] = b; }).catch(() => {});
  }
}
const vlang = () => ["de", "en", "ar", "tr"].includes(D.settings.lang) ? D.settings.lang : "en";
function say(k, delay = 0) {
  if (!AC || D.settings.voices === false) return;
  const l = vlang(); if (!buf[l + "/" + k]) { loadVoice(l); return; }
  file(l + "/" + k, 1, delay);
}
function file(k, vol = .9, delay = 0) {
  if (!AC || !buf[k]) return false;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = buf[k]; g.gain.value = vol;
  s.connect(g).connect(master); s.start(AC.currentTime + delay);
  return true;
}

// Ein Ton. o: { type, delay, to (Gleitton), lp (Tiefpass), att (Anstieg s), force (auch wenn Tippgeräusche aus) }
function tone(freq, dur = .08, vol = .12, o = {}) {
  if (!AC || (!o.force && !D.settings.sound)) return;
  const osc = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + (o.delay || 0);
  osc.type = o.type || "sine"; osc.frequency.setValueAtTime(freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur * .8);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + (o.att || .006));
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  let node = osc.connect(g);
  if (o.lp) { const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; node = node.connect(f); }
  node.connect(master); osc.start(t0); osc.stop(t0 + dur + .03);
}
const sig = (f, d, v, o = {}) => tone(f, d, v, { ...o, force: true });
// Piepton wie an der Intervall-Uhr im Studio: Sinus mit etwas Obertönen, sauberer Anfang
const beep = (f, d, v = .16, delay = 0) => { sig(f, d, v, { delay, att: .004 }); sig(f * 2, d * .7, v * .18, { delay, att: .004 }); };
// Glocke wie im Boxring: Grundton mit unharmonischen Obertönen
const bell = (f, delay = 0, v = .16) => [[1, 1, 1.6], [2.76, .45, .9], [5.4, .22, .5], [8.9, .1, .3]]
  .forEach(([m, a, d]) => sig(f * m, d, v * a, { delay }));
// Trainerpfiff: hoher Ton mit schnellem Trillern
function whistle(dur = .4, delay = 0, v = .1) {
  if (!AC) return;
  const t0 = AC.currentTime + delay, o = AC.createOscillator(), lfo = AC.createOscillator(), depth = AC.createGain(), g = AC.createGain();
  o.type = "sine"; o.frequency.value = 2650; lfo.frequency.value = 32; depth.gain.value = 110;
  lfo.connect(depth).connect(o.frequency);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .015);
  g.gain.setValueAtTime(v, t0 + dur - .05); g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(g).connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + dur + .02); lfo.stop(t0 + dur + .02);
}
// Ruhiger Abschluss (Training fertig, Plan erstellt): weiche Glocken, die langsam ausklingen
function calm(v = .085) {
  [[523, 0], [659, .14], [784, .28]].forEach(([f, d]) => { sig(f, 1.8, v, { delay: d, att: .02 }); sig(f * 2, .9, v * .25, { delay: d, att: .02 }); });
  sig(1046, 2.4, v * .7, { delay: .46, att: .05 }); sig(262, 2.4, v * .5, { delay: .28, att: .2 });
}

const PACKS = {
  // Klassische Intervall-Uhr: kurze Pieptöne beim Countdown, langer Ton zum Start
  sport: {
    tap() { tone(1800, .018, .04, { type: "triangle" }); },
    toggle() { tone(1100, .04, .06, { type: "triangle" }); tone(1650, .05, .05, { type: "triangle", delay: .05 }); },
    tick() { beep(880, .12, .17); },
    go() { beep(1320, .6, .18); },
    set() { beep(1047, .1, .13); beep(1568, .22, .13, .11); },
    rest() { beep(988, .14, .13); beep(740, .3, .12, .16); },
    done() { calm(); }
  },
  // Trainerpfiff wie auf dem Platz oder der Matte
  whistle: {
    tap() { tone(1800, .018, .04, { type: "triangle" }); },
    toggle() { tone(1100, .04, .06, { type: "triangle" }); tone(1650, .05, .05, { type: "triangle", delay: .05 }); },
    tick() { beep(880, .1, .15); },
    go() { whistle(.7); },
    set() { whistle(.14); whistle(.14, .2); },
    rest() { whistle(.45, 0, .08); },
    done() { calm(); }
  },
  // Boxring: Glocke und Gong
  boxing: {
    tap() { tone(820, .035, .08, { type: "triangle", to: 600 }); },
    toggle() { tone(620, .04, .08, { type: "triangle" }); tone(900, .04, .07, { type: "triangle", delay: .05 }); },
    tick() { sig(1200, .05, .2, { type: "triangle", to: 700 }); },
    go() { bell(880, 0); bell(880, .32); bell(880, .64); },
    set() { bell(1175, 0, .12); },
    rest() { bell(660, 0, .16); },
    done() { if (!file("gong", .6)) calm(); }
  },
  // Leise und weich
  soft: {
    tap() { tone(1700, .03, .04, { type: "triangle" }); },
    toggle() { tone(1200, .04, .05, { type: "triangle" }); tone(1600, .04, .04, { type: "triangle", delay: .045 }); },
    tick() { sig(880, .12, .12, { att: .01 }); },
    go() { sig(1320, .5, .14, { att: .01 }); },
    set() { sig(990, .25, .1, { att: .01 }); },
    rest() { sig(660, .2, .1); sig(520, .3, .1, { delay: .18 }); },
    done() { calm(.07); }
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
  finish() { P().done(); say("complete", 1.1); },   // Training geschafft
  restStart() { P().set(); say("rest", .5); },     // Satz fertig, Pause beginnt
  getReady() { say("get-ready"); },                // kurz vor Ende der Pause
  voicePreview() { say("get-ready"); },
  plan() { calm(.07); },           // Plan erstellt oder übernommen
  preview() { P().tick(); setTimeout(() => P().go(), 450); setTimeout(() => P().set(), 1500); }
};
export function buzz(p) {
  if (!D.settings.vib || !navigator.userActivation?.hasBeenActive) return;
  try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* nicht unterstützt */ }
}
