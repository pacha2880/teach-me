// Convierte las notas de una lección (notas.html#<id>) en PDF con Edge o Chrome en modo headless.
// Sin dependencias: usa el navegador que ya está instalado.
//
//   node pdf.mjs <id> [<id> ...]     → <TEACHME_HOME>/pdf/<id>.pdf
//   node pdf.mjs --all                → un PDF por lección del catálogo
//
// Variable opcional: TEACHME_BROWSER = ruta a msedge.exe / chrome.exe / chromium.
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";

const HOME = process.env.TEACHME_HOME || join(homedir(), "teach-me");
const OUT = join(HOME, "pdf");

const CANDIDATES = [
  process.env.TEACHME_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
].filter(Boolean);
const browser = CANDIDATES.find((p) => existsSync(p));
if (!browser) { console.error("No encontré Edge ni Chrome. Define TEACHME_BROWSER con la ruta del navegador."); process.exit(1); }

let ids = process.argv.slice(2);
if (ids.includes("--all")) {
  const src = readFileSync(join(HOME, "lessons/catalog.js"), "utf8");
  ids = [...src.matchAll(/"(\d{4}-[^"]+)"/g)].map((m) => m[1]);
}
if (!ids.length) { console.error("Uso: node tools/pdf.mjs <id> [...]  |  --all"); process.exit(1); }

mkdirSync(OUT, { recursive: true });
let failed = 0;
for (const id of ids) {
  if (!existsSync(join(HOME, "lessons", id + ".js"))) { console.error("✗ no existe lessons/" + id + ".js"); failed++; continue; }
  const url = pathToFileURL(join(HOME, "notas.html")).href + "#" + id;
  const out = join(OUT, id + ".pdf");
  execFileSync(browser, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer",
    "--window-size=1280,1600", "--virtual-time-budget=8000",
    "--print-to-pdf=" + out, url,
  ], { stdio: "ignore", timeout: 60000 });
  if (existsSync(out) && statSync(out).size > 2000) console.log("✓ " + out);
  else { console.error("✗ no se generó " + out); failed++; }
}
process.exit(failed ? 1 : 0);
