# Formato de una lección

Una lección es `lessons/<id>.js` dentro de la carpeta de lecciones, y llama `TeachMe.lesson({...})`. Es JS y no JSON
para que el sitio abra con doble clic (los navegadores no dejan hacer `fetch` de archivos locales).

- `id`: `NNNN-tema-en-kebab`, igual al nombre del archivo. `NNNN` = el más alto de `lessons/catalog.js` + 1.
- Agrega el id al final de `lessons/catalog.js`.

```js
TeachMe.lesson({
  id: "0002-ejemplo",
  title: "Título que nombra la pregunta, no el tema",
  project: "mi-proyecto",                 // agrupa en la biblioteca
  source: { label: "De dónde sale (sesión, repo, documento)", date: "AAAA-MM-DD" },
  answer: "La respuesta en una frase. Admite **negrita** y `código`.",
  hook: "Opcional: el momento real que motiva la lección.",
  blocks: [ /* abajo */ ],
  cards: [ { q: "Pregunta de repaso", a: "Respuesta corta" } ],   // 2 a 5
  sources: [ { label: "Fuente", url: "https://..." } ],           // solo URLs que abriste
});
```

## Dos formas de leerla

- **Notas** (`notas.html#<id>`, y en PDF): todo, de corrido, sin juegos. Es lo primero que se lee. Cada `quiz`
  sale como su `explain`, `order` como lista, `match` como vocabulario, `explain` como su `model`, y las `cards`
  al final como autoexamen. Por eso **`explain` y `model` tienen que entenderse solos**, sin la pregunta.
- **Interactiva** (`leccion.html#<id>`): los mismos bloques por niveles, con las actividades.

## Niveles (`depth` de cada bloque)

| Nivel | Para qué | Contenido |
|---|---|---|
| 1 · Mapa | La idea y el dibujo, 2 min | Un `flow`, una explicación corta y una actividad. |
| 2 · Mecanismo | Cómo funciona, ~5 min | `steps` sobre el mismo dibujo o `compare`, y 1–2 actividades. |
| 3 · A fondo | Bordes y porqués | `code` real, `callout` warn, y un `explain`. |

Cada nivel tiene al menos una actividad (`quiz`, `order`, `match` o `explain`): es lo que abre el siguiente.
No hay pestañas: se ve el nivel 1; abajo, «Seguir» se activa cuando el lector resolvió **bien** sus actividades, y
al tocarlo el nivel siguiente aparece debajo. Por eso los bloques van ordenados por `depth` y cada nivel se apoya en
el anterior. Lo respondido se guarda en el navegador y vuelve al recargar.

Cuándo cuenta como resuelta: `quiz` al elegir la correcta (un error muestra su `why` y deja probar otra, sin revelar
la correcta); `order` y `match` al completarlos; `explain` cuando la IA dice que captó la idea o cuando el lector abre
la versión modelo (así nadie queda trabado sin IA).

## Bloques

Texto: `**negrita**`, `*cursiva*`, `` `código` ``, `[link](https://...)`, listas con `- ` o `1. `, párrafos
separados por una línea en blanco.

| type | Campos | Uso |
|---|---|---|
| `text` | `title?`, `md` | Prosa corta. |
| `callout` | `kind: idea\|warn\|analogy\|note`, `title?`, `md` | Una idea clave o un peligro. |
| `flow` | `title?`, `nodes`, `edges`, `caption`, `w?`, `gapX?`, `direction?: "down"` | Cajas y flechas. |
| `steps` | `title?`, `flow`, `steps: [{label, md, on: [ids]}]` | Paso a paso que resalta el dibujo. |
| `compare` | `title?`, `a: {title, items}`, `b: {title, items}` | Dos opciones lado a lado. |
| `code` | `title?`, `code`, `caption?` | Código o salida real. |
| `terms` | `title?`, `items: [[término, definición]]` | Glosario. |
| `quiz` | `mode: predict\|check`, `q`, `options`, `answer`, `why?`, `explain` | Opción múltiple con feedback. |
| `order` | `q`, `items` (en orden correcto), `explain?` | Ordenar 3–6 pasos. |
| `match` | `q?`, `pairs: [[término, definición]]` | Emparejar 3–6 pares. |
| `explain` | `q`, `model`, `checks?` | Explicarlo con tus palabras; una IA da feedback (abajo). |

`flow`: `nodes: [{ id, label, note?, kind?: you|store|good|bad }]`, `edges: [{ from, to, label }]`. **Cada flecha
lleva un verbo.** En `steps`, `on` lista ids de nodos y de flechas (`"from>to"`).

### Feedback de IA en `explain`

«Pedir feedback» manda la pregunta, `model`, `checks` y el texto del lector a una IA, que responde
`{ok, feedback, got}` (`got`: qué `checks` mencionó; se marcan solos). Busca IA en este orden (`TM.ai` en
`assets/teachme.js`):

1. **Claude de la página**, si el sitio se publica como página de Claude con la capacidad `sample`: usa la cuenta
   de quien la mira, sin claves.
2. **Tu propia IA**: «Conectar tu propia IA» guarda en el navegador una clave de Anthropic (modelo por defecto
   `claude-opus-5-5`) o de cualquier API compatible con OpenAI (OpenAI, OpenRouter, Gemini, Ollama local…).
3. **Siempre**: «Copiar pedido», «Abrir Claude» o «Abrir ChatGPT», con el pedido listo para pegar en cualquier chat.

Por eso `model` y `checks` tienen que ser concretos: son la vara con la que la IA mide.

## Reglas (de la investigación: Mayer, coherencia; Dunlosky et al., 2013)

1. **Explica primero, pregunta después.** `predict` solo si el lector ya tiene base; si el tema es nuevo, `check`
   sobre lo que acabas de explicar.
2. **Quita todo lo que no enseña**: anécdotas, datos curiosos, números que no deciden nada. El nivel 1 se lee en
   2 minutos.
3. **Un dibujo por idea**, y el `caption` dice esa idea en una frase.
4. **Datos reales**: rutas, comandos y nombres del proyecto. Nada inventado. Solo cita URLs que abriste.
5. **Frases cortas**, voz activa. Opciones de quiz del mismo largo y sin pistas.
