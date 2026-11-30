// Töne (ohne Audiodateien) und Vibration
import { D } from "./store.js";

let AC = null;
export function unlockAudio() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
  } catch (e) { AC = null; }
}
function tone(freq, dur = .08, vol = .12, type = "sine", delay = 0) {
  if (!AC || !D.settings.sound) return;
  const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + .005);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + dur + .02);
}
// Signaltöne im Training klingen auch, wenn Tippgeräusche aus sind
function signal(freq, dur, vol, delay = 0) {
  if (!AC) return;
  const was = D.settings.sound; D.settings.sound = true; tone(freq, dur, vol, "sine", delay); D.settings.sound = was;
}
export const snd = {
  tap() { tone(1700, .03, .05, "triangle"); },
  toggle() { tone(1200, .04, .06, "triangle"); tone(1600, .04, .05, "triangle", .045); },
  tick() { signal(880, .12, .16); },
  go() { signal(1320, .45, .18); },
  rest() { signal(660, .2, .14); signal(520, .3, .14, .18); },
  done() { [523, 659, 784, 1047].forEach((f, i) => signal(f, .35, .13, i * .11)); }
};
export function buzz(p) {
  if (!D.settings.vib || !navigator.userActivation?.hasBeenActive) return;
  try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* nicht unterstützt */ }
}
