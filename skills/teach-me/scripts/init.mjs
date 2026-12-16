// Crea o actualiza la carpeta de lecciones (TEACHME_HOME, o ~/teach-me).
// Copia el sitio desde template/. Las páginas y assets/ se actualizan siempre; lecciones y catálogo nunca se pisan.
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const HOME = process.env.TEACHME_HOME || join(homedir(), "teach-me");
const TPL = join(dirname(fileURLToPath(import.meta.url)), "..", "template");
mkdirSync(join(HOME, "lessons"), { recursive: true });
for (const f of readdirSync(TPL)) if (f !== "lessons") cpSync(join(TPL, f), join(HOME, f), { recursive: true });
for (const f of readdirSync(join(TPL, "lessons"))) if (!existsSync(join(HOME, "lessons", f))) cpSync(join(TPL, "lessons", f), join(HOME, "lessons", f));
console.log("teach-me listo en " + HOME);
