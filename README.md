# teach-me

**Tu asistente de IA hace en una tarde lo que te tomaría una semana. Después no sabes explicar cómo funciona.**
`teach-me` convierte ese trabajo en una lección corta que sí se absorbe:

- **Notas** para leer o imprimir (PDF): la idea en una frase, diagramas de cajas y flechas, el porqué, y al final
  un autoexamen con las respuestas aparte.
- **Versión interactiva**, limpia: empiezas por el mapa y, al responder bien, se abre el nivel siguiente
  (mecanismo, a fondo). Lo que respondes queda guardado. Al explicar con tus palabras, una IA te da feedback: Claude,
  tu propia clave (Anthropic u OpenAI-compatible) o cualquier chat de IA copiando el pedido. Y repaso espaciado.

Funciona con **Claude Code** y **Codex**. Sin servidor, sin cuentas y sin dependencias: las lecciones son
archivos en tu computadora (`~/teach-me`) y el sitio abre con doble clic.

*English: an agent skill that turns what your AI assistant did into printable notes with diagrams and a clean
interactive lesson with spaced review. Lessons are written in your language.*

## Instalar

**Claude Code**

```
/plugin marketplace add pacha2880/teach-me
/plugin install teach-me@teach-me
```

Úsalo con `/teach-me:teach-me` o pidiéndolo con tus palabras: «enséñame lo que hiciste».

**Codex**

```
codex plugin marketplace add pacha2880/teach-me
codex plugin add teach-me@teach-me
```

Empieza una sesión nueva de `codex` y pídelo: «enséñame lo que hiciste».

**A mano (cualquier agente que lea `SKILL.md`)**: copia la carpeta `skills/teach-me` a `~/.claude/skills/`
(Claude Code) o a `~/.agents/skills/` (Codex).

Necesitas [Node.js](https://nodejs.org) 18 o superior, y Edge o Chrome para el PDF.

## Usarlo

- «enséñame lo que hicimos en esta sesión»
- «no entendí cómo funciona el login de este repo, hazme una lección»
- «explícame este documento» (y pegas el link o el archivo)

La primera vez te hace 3 preguntas sobre cómo prefieres aprender y las guarda en `~/teach-me/learner.md`.
Cada lección queda en `~/teach-me`: abre `index.html` para ver la biblioteca. La × de cada tarjeta la quita.
Para guardar las lecciones en otro lugar, define la variable `TEACHME_HOME`.

## En qué se basa

- **Coherencia** (Mayer): se aprende mejor sin material que no enseña. Por eso las lecciones son cortas y no hay
  puntos, rachas ni adornos.
- **Práctica de recuperación y espaciado** (Dunlosky et al., 2013, *Psychological Science in the Public Interest*):
  son las dos técnicas con mayor utilidad. Por eso hay preguntas con respuesta al instante, autoexamen en las notas
  y repaso a 1, 3, 7, 16 y 35 días.
- **Explicar antes de preguntar**: adivinar sobre un tema nuevo frustra; preguntar sobre lo que acabas de leer fija.

## Estructura

```
.claude-plugin/            plugin y catálogo para Claude Code
plugin.json, .agents/      plugin y catálogo para Codex
skills/teach-me/
  SKILL.md                 lo que sigue el asistente
  LESSON-FORMAT.md         formato de una lección
  scripts/                 init.mjs (crea ~/teach-me), validate.mjs, pdf.mjs
  template/                el sitio: biblioteca, notas, lección interactiva, repaso, y una lección de ejemplo
```

Licencia MIT.
