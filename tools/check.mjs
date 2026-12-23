// Prüft Syntax aller Module, Vorlagen und Übungsdaten: node tools/check.mjs
import { readdirSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
const files = ["js/app.js", "js/drive.js", "js/config.js", "js/coach.js", "js/body.js", "js/track.js", "js/run.js", "js/runviews.js", "js/runplan.js", "js/duel.js", "js/map.js", "js/share.js", "js/views.js", "js/workout.js", "js/store.js", "js/plans.js", "js/i18n.js", "js/sound.js", "js/ui.js", "js/data/exercises.js", "sw.js"];
for (const f of files) execFileSync(process.execPath, ["--check", f]);
const { EXERCISES } = await import("../js/data/exercises.js");
const { PLANS } = await import("../js/plans.js");
const { LANGS } = await import("../js/i18n.js");
const ids = new Set(EXERCISES.map(e => e.id));
let bad = 0;
for (const p of PLANS) for (const w of p.workouts) for (const id of [...w.warm, ...w.main.map(m => m.id), ...w.cool]) if (!ids.has(id)) { console.log("Plan", p.key, w.key, "unbekannte Übung", id); bad++; }
for (const p of PLANS) for (const k of ["de", "en", "ar", "tr"]) if (!p.name[k] || !p.desc[k] || p.workouts.some(w => !w.name[k])) { console.log("Plantext fehlt", p.key, k); bad++; }
for (const e of EXERCISES) {
  if (!existsSync(e.gif) || !statSync(e.gif).size) { console.log("GIF fehlt oder ist leer", e.id); bad++; }
  for (const l of ["de", "en", "ar", "tr"]) if (!e.name[l] || !e.steps[l]?.length) { console.log("Text fehlt", e.id, l); bad++; }
}
for (const l of ["en", "ar", "tr"]) for (const k of Object.keys(LANGS.de)) if (!(k in LANGS[l])) { console.log("Übersetzung fehlt", l, k); bad++; }
const counts = {}; for (const e of EXERCISES) counts[e.g] = (counts[e.g] || 0) + 1;
console.log(EXERCISES.length, "Übungen", JSON.stringify(counts));
console.log(bad ? `${bad} Probleme` : "Alles in Ordnung");
process.exit(bad ? 1 : 0);
