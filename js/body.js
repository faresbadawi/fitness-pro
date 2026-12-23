// Muskel-Figur: gezeichnete Figur von vorne und hinten, beanspruchte Muskeln eingefärbt.
// Gezeichnet ist nur die linke Hälfte, die rechte wird gespiegelt.
import { EX } from "./store.js";
import { t, muscle } from "./i18n.js";

const HEAD = "M100 6C88.5 6 82.5 13 82.8 24C83 32 84.5 38 88 43.5C91.5 48.5 96 51.5 100 51.5Z";
const SKIN = "M100 43.4L88.8 43.4C89.8 54 88.3 60 81.6 65C73.1 70 62 71 53.4 75C42 80 36.7 90 37 102C35 114 29.7 126 29.9 140C26.6 152 20.6 166 20.4 182L17.5 204C13.5 210 10.5 217 11.5 224C12.5 230 15.5 235 19.5 236C24.5 237 28.5 231 29.5 224L31.5 206C39 192 52.5 176 51.5 156C57.7 144 59.4 130 59.7 116C63.8 132 70.4 146 73.4 160C72.1 172 66.7 184 62.7 198C57.1 222 56 250 65.5 280C67.8 290 69 296 68.9 304C62.2 320 63.9 342 71.7 362C74.9 374 77 384 76 392C71 398 66 404 66 408C70 412 82 412 88 409C91 402 90 392 89 382C90.5 362 95.3 340 93.5 320C91.5 310 92 302 93.1 294C97.7 272 99 248 100 222Z";
const FRONT = {
  neck: ["M98.9 54L91.2 50C91.8 58 89.5 63 86.3 67L97.8 74Z"],
  traps: ["M84 66C77.6 70 71.1 72 64.5 74L86.6 79L95.6 77Z"],
  delts: ["M65.6 76C51.2 75 40.4 84 39.2 101C39.4 107 40.6 111 42.8 114C51.7 108 61.7 99 67.3 87C69.8 82 68.8 78 65.6 76Z"],
  chest: ["M97.8 81C87.7 79 77.7 80 71.9 84C67.2 92 61.7 100 59.5 106C63.1 117 74.7 122 85.6 121C92.2 120 96.6 117 97.8 114Z"],
  biceps: ["M57.3 108C52.8 112 47.3 115 41.7 117C37 126 34.1 136 35.1 146C40.9 151 48.5 149 51.9 143C57 132 58 120 57.3 108Z"],
  forearms: ["M34.2 149C27.5 160 23.9 174 23 190L21.5 203L29.5 205C35.8 193 44.5 178 48.7 160L49.6 150C44.3 153 38.7 152 34.2 149Z"],
  serratus: ["M60.5 111L71.3 121L70.7 126L63.7 122Z", "M64.1 125L72.1 129L72.4 134L67 132Z", "M68.2 135L73.5 137L74.1 143L70.7 141Z"],
  obliques: ["M81.6 126L74.9 124L76.3 144L72.3 145C75.7 154 76.2 162 74.1 170L70.7 181L84 194C83.7 170 82.9 148 81.6 126Z"],
  abs: ["M97.8 122C93.4 124 88 125 84.8 125L85.2 137L97.9 137Z", "M85.3 140L97.9 140L98 153L86.3 153Z", "M86.5 156L98.1 156L98.1 169L86.6 169Z", "M86.5 172L98.1 172L98.2 212C91.9 206 87 196 86.2 188Z"],
  hipflex: ["M69.6 185C68.4 190 66 195 64.6 199L75.5 206L90 213C84.7 203 77.1 193 69.6 185Z"],
  quads: ["M63.3 203C59.1 224 58.2 250 66.5 274C69.5 270 71.5 262 71.2 250C71.3 232 69.5 216 63.3 203Z", "M67.4 205C73.6 218 75.6 234 74.5 252C74.6 262 72.7 270 72.7 278C76.9 283 81 282 83.1 276C86.4 254 85.2 230 80.7 211Z", "M87.5 246C88.4 262 88.3 274 86.2 284C83 290 88.1 293 91.2 287C94.5 274 92.8 258 87.5 246Z", "M67.5 279C68.7 286 69.9 291 72 294C75 292 73.9 286 71.7 281Z"],
  adductors: ["M83.8 213C88.3 226 89.6 238 89.7 246C92.9 252 94.9 258 95.8 264C98.3 250 99.2 234 98.6 222C93.3 219 88 216 83.8 213Z"],
  shin: ["M79 309C75.6 324 76.9 346 82 374L86.1 374C87.4 356 88 330 84.2 309Z"],
  calves: ["M71.8 308C65.4 324 68.2 342 75.9 362C75.8 344 74.4 324 75.8 310Z", "M88.4 310C90.3 328 89.7 344 88.4 358C93 344 93.7 326 90.5 311Z"]
};
const BACK = {
  neck: ["M98.9 47.8L91 47.8C92.1 54 90.7 59 88.3 62L98.8 62Z"],
  traps: ["M98.8 65L86.2 65C77.7 71 68.9 73 62.3 75C73.2 80 81.9 88 87.6 100C92.2 112 95.6 124 98.9 136Z"],
  rdelts: ["M61.1 77C48.9 77 40.3 86 39.2 102C39.4 107 40.6 111 42.8 114C51.7 109 61.7 100 68.4 87C67.5 82 65.4 79 61.1 77Z"],
  upback: ["M71.9 85C69.5 92 65.1 99 60.7 105L63 114C73.1 113 83.2 114 91.1 118C88.8 105 81.9 92 71.9 85Z"],
  lats: ["M63.1 117C65.9 131 72.3 145 76.1 158C82 162 86.7 164 89.5 166C90.4 156 92.9 148 96.9 141C95.8 134 93.5 127 92.3 122C82.1 117 72 116 63.1 117Z"],
  lowback: ["M99 142C94 150 92.4 160 91.4 170L90.2 184C94.1 186 97 189 99 192Z", "M76.2 161C76.1 168 73.9 175 71.6 181C76.6 180 82.4 181 87.3 183L88.5 169C83.8 167 80 165 76.2 161Z"],
  triceps: ["M50 113.5C47.3 115.5 43.9 117 41.7 118C38.2 126 35.2 135 35 145C38.5 147 41.7 145 42.7 141C47.1 132 50.1 123 50 113.5Z", "M58.4 108C56.1 111 53.9 112 51.7 113C52 124 49.7 134 45.1 143C45.1 146 47.3 147 49.6 147C55.7 136 58.3 122 58.4 108Z"],
  forearms: ["M34.2 149C27.5 160 23.9 174 23 190L21.5 203L29.5 205C35.8 193 44.5 178 48.7 160L49.7 151C44.1 150 39.7 150 34.2 149Z"],
  abductors: ["M70.6 184C67.4 191 64.8 197 63.3 204C69.8 197 78.2 191 87.2 187C82.4 184 76.5 183 70.6 184Z"],
  glutes: ["M99 195C95.1 190 91.2 188 88.2 189C78.1 193 68.6 200 63.3 208C61.3 217 63.1 226 69.3 230C79.9 233 92.6 230 99 221Z"],
  hams: ["M62.9 230C60.3 248 63.1 266 69.7 284C70.9 290 70.9 294 71 298C76 292 78.9 276 79.9 262C81 250 79.9 240 77.7 234C72.3 235 67 234 62.9 230Z", "M82 235C84.2 248 83.1 262 81 276C82.1 284 85 292 89 298C92.3 284 94.7 266 96.2 250C96.2 242 94.9 236 93.7 231C89.5 234 86.3 235 82 235Z"],
  adductors: ["M96.8 229L99 226C99 240 99.3 252 96.9 262C98.3 250 98.3 240 96.8 229Z"],
  calves: ["M70.9 304C63.5 318 64.5 334 71.5 347C77.9 346 80.1 338 80.1 326C80 316 77.9 308 70.9 304Z", "M88.1 304C83.1 310 82.3 320 82.4 330C82.3 340 85.4 347 89.7 346C94.6 334 92.9 314 88.1 304Z", "M72.7 351C74.8 362 78 374 79 388L86 388C87.1 376 88.4 362 89.6 350C85.3 351 82.2 347 81.2 342C79 348 75.8 351 72.7 351Z"]
};
// Muskelnamen der Übungsdaten → Flächen der Figur
const MAP = {
  pectorals: "chest", chest: "chest", abdominals: "abs", abs: "abs", core: "abs obliques", obliques: "obliques", "serratus anterior": "serratus",
  deltoids: "delts rdelts", delts: "delts rdelts", shoulders: "delts rdelts", "rear deltoids": "rdelts", "rotator cuff": "upback",
  biceps: "biceps", brachialis: "biceps", triceps: "triceps", forearms: "forearms", wrists: "forearms", hands: "forearms",
  "latissimus dorsi": "lats", lats: "lats", "upper back": "upback", rhomboids: "upback", back: "lats upback", trapezius: "traps", traps: "traps",
  "levator scapulae": "neck", sternocleidomastoid: "neck", "erector spinae": "lowback", spine: "lowback", "lower back": "lowback",
  glutes: "glutes", abductors: "abductors", adductors: "adductors", "hip flexors": "hipflex", quadriceps: "quads", quads: "quads",
  hamstrings: "hams", calves: "calves", soleus: "calves", ankles: "shin", "ankle stabilizers": "shin"
};
// Fläche → Name, der in der Liste steht
const NAME = { chest: "pectorals", abs: "abdominals", obliques: "obliques", serratus: "serratus anterior", delts: "deltoids", rdelts: "rear deltoids", biceps: "biceps", triceps: "triceps",
  forearms: "forearms", lats: "latissimus dorsi", upback: "upper back", traps: "trapezius", neck: "neck", lowback: "lower back", glutes: "glutes", abductors: "abductors",
  adductors: "adductors", hipflex: "hip flexors", quads: "quadriceps", hams: "hamstrings", calves: "calves", shin: "ankles" };
const areas = list => new Set(list.flatMap(m => (MAP[m] || "").split(" ").filter(Boolean)));

// Punkte je Fläche: Hauptmuskel zählt jeden Satz voll, mitbeteiligter Muskel halb
export function muscleLoad(items) {
  const load = {};
  for (const { ex, sets = 1 } of items) {
    const e = EX[ex]; if (!e) continue;
    const main = areas(e.tm), also = areas(e.sm);
    for (const a of main) load[a] = (load[a] || 0) + sets;
    for (const a of also) if (!main.has(a)) load[a] = (load[a] || 0) + sets / 2;
  }
  return load;
}
const side = (shapes, lv, x) => {
  const half = `<path class="bd-skin" d="${SKIN}"/><path class="bd-skin" d="${HEAD}"/>` +
    Object.entries(shapes).map(([k, ds]) => ds.map(d => `<path class="bd-m l${lv[k] || 0}" d="${d}"/>`).join("")).join("");
  return `<g transform="translate(${x} 0)"><g>${half}</g><g transform="translate(200 0) scale(-1 1)">${half}</g></g>`;
};
const figure = (lv, label) => `<div class="bd-fig"><svg viewBox="0 0 400 418" role="img" aria-label="${label}">${side(FRONT, lv, 0)}${side(BACK, lv, 200)}</svg>
  <div class="bd-cap"><small>${t("bd_front")}</small><small>${t("bd_back")}</small></div></div>`;
const legend = keys => `<div class="bd-leg">${keys.map(([l, k]) => `<span><i class="l${l}"></i>${t(k)}</span>`).join("")}</div>`;
const names = keys => [...new Set(keys.map(k => muscle(NAME[k])))];

// Eine Übung: Hauptmuskeln kräftig, mitbeteiligte heller
export function bodyForExercise(id) {
  const e = EX[id], main = areas(e.tm), also = areas(e.sm), lv = {};
  for (const a of also) lv[a] = 1;
  for (const a of main) lv[a] = 3;
  if (!Object.keys(lv).length) return "";
  return figure(lv, names(Object.keys(lv)).join(", ")) + legend([...(main.size ? [[3, "bd_main"]] : []), ...([...also].some(a => !main.has(a)) ? [[1, "bd_also"]] : [])]);
}
// Mehrere Übungen (Trainingstag oder fertiges Training): je mehr Sätze, desto kräftiger
export function bodyForItems(items) {
  const load = muscleLoad(items), max = Math.max(0, ...Object.values(load));
  if (!max) return "";
  const lv = {};
  for (const k in load) lv[k] = load[k] >= max * .6 ? 3 : load[k] >= max * .3 ? 2 : 1;
  const by = l => names(Object.keys(lv).filter(k => lv[k] === l && !(k === "rdelts" && lv.delts)).sort((a, b) => load[b] - load[a]));
  const rows = [[3, "bd_hi"], [2, "bd_mid"], [1, "bd_lo"]].map(([l, k]) => [l, k, by(l)]).filter(r => r[2].length);
  return `<div class="bd-split">${figure(lv, names(Object.keys(lv)).join(", "))}<div class="bd-rows">${rows.map(([l, k, ns]) => `<div><i class="l${l}"></i><span><b>${t(k)}</b> ${ns.join(", ").replaceAll("Oberschenkel", "Oberschenkel&shy;").replaceAll("Schultermuskel", "Schulter&shy;muskel")}</span></div>`).join("")}</div></div>`;
}
