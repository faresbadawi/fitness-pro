// Packt die App in eine einzelne HTML-Datei (für die Vorschau als Claude-Artifact):
// node tools/bundle-artifact.mjs  →  dist-artifact/index.html (GIFs bleiben unter assets/gif/)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
const ORDER = ["js/data/exercises.js", "js/i18n.js", "js/plans.js", "js/store.js", "js/sound.js", "js/ui.js", "js/workout.js", "js/views.js", "js/app.js"];
let out = "const __M = {};\n";
for (const f of ORDER) {
  let src = readFileSync(f, "utf8");
  const exports = [];
  src = src.replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?/gm, (_, names, from) => {
    const target = normalize(join(dirname(f), from)).replace(/\\/g, "/");
    if (!ORDER.includes(target)) throw new Error(`${f}: unbekannter Import ${from}`);
    const list = names.split(",").map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ": ")).join(", ");
    return `const { ${list} } = __M[${JSON.stringify(target)}];`;
  });
  src = src.replace(/^export\s+(const|let|function|async function|class)\s+([A-Za-z_$][\w$]*)/gm, (_, kind, name) => { exports.push(name); return `${kind} ${name}`; });
  // Offline-Speicher gibt es in der Vorschau nicht
  src = src.replace(/^if \("serviceWorker" in navigator.*$/m, "");
  if (/^\s*(import|export)\s/m.test(src)) throw new Error(`${f}: nicht unterstützte import/export-Zeile`);
  out += `__M[${JSON.stringify(f)}] = (() => {\n${src}\nreturn { ${exports.join(", ")} };\n})();\n`;
}
if (out.includes("</script")) throw new Error("</script im Code");
const css = readFileSync("css/style.css", "utf8");
const html = `<title>Fitness Pro</title>
<meta name="theme-color" content="#0b0b0c">
<style>
${css}
</style>
<main id="app"></main>
<script>
${out}
</script>
`;
mkdirSync("dist-artifact", { recursive: true });
writeFileSync("dist-artifact/index.html", html);
console.log("dist-artifact/index.html", Math.round(html.length / 1024), "KB");
