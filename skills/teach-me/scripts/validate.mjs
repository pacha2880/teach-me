// Valida las lecciones de <TEACHME_HOME>/lessons contra LESSON-FORMAT.md. Sale con código 1 si hay errores.
// Uso: node validate.mjs            (TEACHME_HOME, o ~/teach-me si no está definida)
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import vm from "node:vm";

const HOME = process.env.TEACHME_HOME || join(homedir(), "teach-me");
const dir = join(HOME, "lessons");
const TYPES = ["text", "callout", "flow", "steps", "compare", "code", "terms", "quiz", "order", "match", "explain"];
const INTERACTIVE = ["quiz", "order", "match", "explain"];
const errors = [], warnings = [];

const sandbox = { window: {}, TeachMe: null };
const lessons = {};
sandbox.TeachMe = { lesson: (l) => (lessons[l.id] = l) };
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(dir, "catalog.js"), "utf8"), sandbox);
const catalog = sandbox.window.TEACHME_CATALOG || [];

const files = readdirSync(dir).filter((f) => f.endsWith(".js") && f !== "catalog.js");
for (const f of files) {
  const before = Object.keys(lessons).length;
  try { vm.runInContext(readFileSync(join(dir, f), "utf8"), sandbox, { filename: f }); }
  catch (e) { errors.push(`${f}: no se pudo ejecutar: ${e.message}`); continue; }
  const id = f.replace(/\.js$/, "");
  if (Object.keys(lessons).length === before || !lessons[id]) errors.push(`${f}: el id de la lección debe ser "${id}"`);
  if (!catalog.includes(id)) errors.push(`${f}: falta en catalog.js`);
}
for (const id of catalog) if (!files.includes(id + ".js")) errors.push(`catalog.js: "${id}" no tiene archivo`);

const need = (cond, msg) => { if (!cond) errors.push(msg); };
const warn = (cond, msg) => { if (!cond) warnings.push(msg); };

function checkFlow(where, f, extraOn = []) {
  need(Array.isArray(f.nodes) && f.nodes.length, `${where}: flow sin nodes`);
  const ids = new Set((f.nodes || []).map((n) => n.id));
  (f.edges || []).forEach((e) => need(ids.has(e.from) && ids.has(e.to), `${where}: edge ${e.from}>${e.to} apunta a un nodo que no existe`));
  const edgeIds = new Set((f.edges || []).map((e) => e.from + ">" + e.to));
  extraOn.forEach((o) => need(ids.has(o) || edgeIds.has(o), `${where}: "on" menciona "${o}", que no es nodo ni edge`));
  const cells = new Set();
  (f.nodes || []).forEach((n, i) => {
    const c = (n.col ?? (f.direction === "down" ? 0 : i)) + "," + (n.row ?? (f.direction === "down" ? i : 0));
    need(!cells.has(c), `${where}: dos nodos en la misma celda ${c}`);
    cells.add(c);
  });
}

for (const [id, L] of Object.entries(lessons)) {
  for (const k of ["title", "answer", "blocks", "cards"]) need(L[k], `${id}: falta "${k}"`);
  const blocks = L.blocks || [];
  for (const d of [1, 2, 3]) {
    const at = blocks.filter((b) => (b.depth || 1) === d);
    need(at.length, `${id}: el nivel ${d} no tiene bloques`);
    need(at.some((b) => INTERACTIVE.includes(b.type)), `${id}: el nivel ${d} no tiene ninguna actividad`);
  }
  warn(blocks[0] && ["flow", "steps"].includes(blocks[0].type), `${id}: conviene que el primer bloque sea un dibujo (flow o steps)`);
  blocks.forEach((b, i) => {
    const w = `${id} bloque ${i} (${b.type})`;
    need(TYPES.includes(b.type), `${w}: tipo desconocido`);
    need([1, 2, 3].includes(b.depth || 1), `${w}: depth debe ser 1, 2 o 3`);
    if (b.type === "quiz") {
      need(Array.isArray(b.options) && b.options.length >= 2 && b.options.length <= 5, `${w}: entre 2 y 5 opciones`);
      need(Number.isInteger(b.answer) && b.answer >= 0 && b.answer < (b.options || []).length, `${w}: answer fuera de rango`);
      need(b.explain, `${w}: falta explain`);
      const lens = (b.options || []).map((o) => o.length);
      warn(Math.max(...lens) <= Math.min(...lens) * 1.8 + 4, `${w}: las opciones tienen largos muy distintos (dan pistas)`);
    }
    if (b.type === "order") need((b.items || []).length >= 3, `${w}: mínimo 3 items`);
    if (b.type === "match") need((b.pairs || []).length >= 3, `${w}: mínimo 3 pares`);
    if (b.type === "explain") need(b.q && b.model, `${w}: falta q o model`);
    if (b.type === "flow") checkFlow(w, b, b.on || []);
    if (b.type === "steps") {
      need((b.steps || []).length >= 2, `${w}: mínimo 2 pasos`);
      if (b.flow) checkFlow(w, b.flow, (b.steps || []).flatMap((s) => s.on || []));
    }
    if (b.type === "compare") need(b.a && b.b && b.a.items && b.b.items, `${w}: falta a o b con items`);
  });
  need((L.cards || []).length >= 2, `${id}: mínimo 2 tarjetas de repaso`);
  (L.sources || []).forEach((s) => need(/^https?:\/\//.test(s.url), `${id}: fuente sin URL válida: ${s.label}`));
}

warnings.forEach((m) => console.log("aviso  " + m));
errors.forEach((m) => console.log("ERROR  " + m));
console.log(`\n${Object.keys(lessons).length} lecciones · ${errors.length} errores · ${warnings.length} avisos`);
process.exit(errors.length ? 1 : 0);
