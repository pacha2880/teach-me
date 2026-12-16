---
name: teach-me
description: Turns work the assistant did (this session, a repo, a decision, a document) or any topic into a short lesson the user can actually absorb — printable notes with box-and-arrow diagrams plus a clean interactive version with spaced review. Use when the user says "teach me", "explain what you did", "I didn't understand", "make me a lesson about…", «enséñame», «explícame lo que hiciste», «no entendí», «hazme una lección de…».
---

# teach-me

Cuando un asistente hace mucho trabajo, la persona queda con **deuda de comprensión**: funciona, pero no sabe
cómo. Este skill convierte ese trabajo en una lección corta: **notas** para leer o imprimir (lo principal) y una
versión **interactiva** con preguntas y repaso espaciado.

`SKILL_DIR` = la carpeta de este archivo (en Claude Code, `${CLAUDE_SKILL_DIR}`).
`HOME` = la variable de entorno `TEACHME_HOME`, o `~/teach-me` si no existe. Ahí viven las lecciones del usuario.

## 0. Preparar (cada vez, 1 segundo)

1. `node "SKILL_DIR/scripts/init.mjs"`: crea `HOME` la primera vez y actualiza el sitio. No toca las lecciones.
2. Lee `HOME/learner.md` si existe: sus reglas mandan. Si no existe, pregunta en una sola tanda (con opciones si tu
   entorno lo permite) y guarda las respuestas en `HOME/learner.md`:
   - ¿Qué prefieres para entender algo: un dibujo, un ejemplo o el paso a paso?
   - ¿Cuánto tiempo le das a una lección: 2, 5 o 10 minutos?
   - ¿Términos técnicos en inglés o traducidos?

## 1. Reunir hechos

- **Nunca enseñes de memoria.** Lee los archivos, el `git log`, los tests, el documento. Cita lo real.
- Lo que solo dice un chat se atribuye al chat (`source.label`). Afirmaciones externas: abre la fuente; solo cita
  URLs que abriste.
- Si ya hay una lección del tema en `HOME/lessons/catalog.js`, continúala; no la dupliques.

## 2. Diseñar en 5 líneas (para ti, antes de escribir)

1. **Para qué** le sirve al usuario.
2. **La respuesta en una frase** (`answer`).
3. **El dibujo**: 3–5 cajas con flechas que llevan verbos. Si no puedes dibujarlo, todavía no lo entiendes.
4. **Qué quitar**: todo lo que no cambia la comprensión ni una decisión. Corta la mitad de lo que pensabas poner.
5. **2–4 preguntas** que valga la pena recordar en un mes (`cards`).

## 3. Escribir

Sigue `SKILL_DIR/LESSON-FORMAT.md` y las reglas de `learner.md`. Idioma del usuario. Frases cortas, la respuesta
primero, **explica antes de preguntar**. Agrega el id al final de `HOME/lessons/catalog.js`.

## 4. Revisar

1. `node "SKILL_DIR/scripts/validate.mjs"`: 0 errores y 0 avisos.
2. `node "SKILL_DIR/scripts/pdf.mjs" <id>` → `HOME/pdf/<id>.pdf` (usa Edge o Chrome; no instala nada).
3. Abre el PDF y míralo: sin páginas casi vacías, diagramas completos, se entiende de corrido sin las preguntas.

## 5. Entregar

Responde solo con:
- el PDF (adjúntalo si tu entorno puede; si no, su ruta),
- las notas en el navegador: `HOME/notas.html#<id>`, y la interactiva: `HOME/leccion.html#<id>`,
- una frase de qué va a entender.

Para **borrar** una lección: la × en la biblioteca la quita de ese navegador. Si el usuario te pide borrarla del
todo, elimina `HOME/lessons/<id>.js`, su línea en `catalog.js` y `HOME/pdf/<id>.pdf`.

Si el usuario muestra que ya sabe algo («eso ya lo sé»), anótalo con fecha en `HOME/learner.md`: la próxima
lección empieza más arriba.
