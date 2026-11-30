// Prüft Syntax aller Module, Vorlagen und Übungsdaten: node tools/check.mjs
import { readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const files = ["js/app.js", "js/views.js", "js/workout.js", "js/store.js", "js/i18n.js", "js/sound.js", "js/ui.js", "js/data/exercises.js", "sw.js"];
for (const f of files) execFileSync(process.execPath, ["--check", f]);
const { EXERCISES } = await import("../js/data/exercises.js");
const { TEMPLATES } = await import("../js/store.js");
const { LANGS } = await import("../js/i18n.js");
const ids = new Set(EXERCISES.map(e => e.id));
let bad = 0;
for (const t of TEMPLATES) for (const id of [...t.warm, ...t.main, ...t.cool]) if (!ids.has(id)) { console.log("Vorlage", t.key, "unbekannte Übung", id); bad++; }
for (const e of EXERCISES) {
  if (!existsSync(e.gif)) { console.log("GIF fehlt", e.id); bad++; }
  for (const l of ["de", "en", "ar"]) if (!e.name[l] || !e.steps[l]?.length) { console.log("Text fehlt", e.id, l); bad++; }
}
for (const l of ["en", "ar"]) for (const k of Object.keys(LANGS.de)) if (!(k in LANGS[l])) { console.log("Übersetzung fehlt", l, k); bad++; }
const counts = {}; for (const e of EXERCISES) counts[e.g] = (counts[e.g] || 0) + 1;
console.log(EXERCISES.length, "Übungen", JSON.stringify(counts));
console.log(bad ? `${bad} Probleme` : "Alles in Ordnung");
process.exit(bad ? 1 : 0);
