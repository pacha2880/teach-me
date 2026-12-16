TeachMe.lesson({
  id: "0001-aprender-con-ia-sin-deuda",
  title: "Aprender con IA sin acumular deuda de comprensión",
  project: "teach-me",
  source: { kind: "research", label: "Investigación para este proyecto · 10 fuentes", date: "2026-12-15" },
  tags: ["aprendizaje", "ia", "memoria"],
  minutes: { 1: 2, 2: 6, 3: 10 },
  hook: "Claude hace en una tarde lo que te tomaría una semana. ¿Por qué al final sientes que no entiendes tu propio proyecto?",
  answer: "Porque **delegar sin preguntar** te deja código que funciona pero que no sabes explicar: eso se llama **deuda de comprensión**. Se paga prediciendo, preguntando y repasando.",
  blocks: [
    {
      depth: 1, type: "flow", title: "Dos formas de usar la misma IA",
      nodes: [
        { id: "t", label: "Una tarea con IA", kind: "you", col: 0, row: 0 },
        { id: "d", label: "Delegar todo", note: "«hazlo tú»", kind: "bad", col: 1, row: 0 },
        { id: "g", label: "Generar y entender", note: "«hazlo y explícame»", kind: "good", col: 1, row: 1 },
        { id: "o1", label: "Funciona, pero no sabes por qué", col: 2, row: 0 },
        { id: "o2", label: "Puedes decidir y arreglar", col: 2, row: 1 },
      ],
      edges: [
        { from: "t", to: "d", label: "camino corto" },
        { from: "t", to: "g", label: "camino útil" },
        { from: "d", to: "o1", label: "deja" },
        { from: "g", to: "o2", label: "deja" },
      ],
      caption: "**La IA es la misma; cambia cómo la usas.** El estudio de Anthropic encontró patrones que conservan el aprendizaje y patrones que lo borran.",
    },
    {
      depth: 1, type: "quiz", mode: "predict",
      q: "Anthropic hizo un experimento: 52 programadores aprendieron una librería nueva, con IA o sin ella. En el quiz final, ¿cómo le fue al grupo con IA?",
      options: [
        "Mucho mejor que el grupo sin IA",
        "Igual que el grupo sin IA",
        "Peor: cerca de 50% contra 65%",
        "Mejor, aunque tardaron bastante más",
      ],
      answer: 2,
      explain: "El grupo con IA sacó **~50%** y el grupo sin IA **~65%**. Además, terminaron apenas ~2 minutos antes, y esa diferencia no fue significativa. Ojo: el promedio esconde que **algunos** usuarios de IA aprendieron bien. Depende del patrón de uso.",
    },
    {
      depth: 1, type: "callout", kind: "idea", title: "La regla de este proyecto",
      md: "Cada cosa que Claude hace contigo puede volverse una lección: **mapa en 1 minuto**, mecanismo si quieres más, y tarjetas que vuelven para que no se te olvide.",
    },
    {
      depth: 2, type: "compare", title: "Los 6 patrones del estudio",
      a: { title: "Borran el aprendizaje", items: [
        "**Delegar:** pedir el código y pegarlo",
        "**Dependencia progresiva:** empiezas tú, terminas delegando todo",
        "**Depurar a ciegas:** «sigue fallando, arréglalo» una y otra vez",
      ] },
      b: { title: "Conservan el aprendizaje", items: [
        "**Generar y luego entender:** pides el código y después preguntas cómo funciona",
        "**Código + explicación:** pides las dos cosas juntas",
        "**Preguntas conceptuales:** usas la IA para entender, y el código lo escribes tú",
      ] },
    },
    {
      depth: 2, type: "text", title: "La ciencia en tres ideas",
      md: "1. **Práctica de recuperación.** Recordar algo de memoria lo fija mucho más que releerlo. Por eso aquí predices y respondes, no solo lees.\n2. **Espaciado.** Repasar mañana, en 3 días y en una semana vence a estudiar todo de una vez. Por eso existe la página de repaso.\n3. **Dificultad deseable.** Sentirte claro mientras lees es **fluidez**, y engaña. Lo que dura es la **fuerza de almacenamiento**, y se gana con esfuerzo de recuperar.",
    },
    {
      depth: 2, type: "match",
      q: "Une cada idea con la parte de teach-me que la usa:",
      pairs: [
        ["Práctica de recuperación", "Las preguntas de «predice» y «comprueba»"],
        ["Espaciado", "Las tarjetas que vuelven mañana, en 3 días y en 1 semana"],
        ["Memoria de trabajo pequeña", "Los 3 niveles de profundidad: empiezas por el mapa"],
        ["Efecto de generación", "Explicarlo con tus palabras antes de ver la respuesta"],
        ["Feedback inmediato", "Cada juego te dice al instante qué estuvo bien"],
      ],
    },
    {
      depth: 3, type: "quiz", mode: "check",
      q: "Lees la explicación de Claude y te sientes 100% claro. Según Matt Pocock y la ciencia de la memoria, esa sensación es…",
      options: [
        "Fuerza de almacenamiento: ya lo aprendiste",
        "Fluidez: se siente bien, pero engaña",
        "Interleaving: mezclaste temas parecidos",
        "Comprensión profunda: ya puedes enseñarlo",
      ],
      answer: 1,
      explain: "La **fluidez** es recuperar algo en el momento, con la explicación todavía a la vista. La prueba real es recordarlo **mañana, sin mirar**. Por eso el repaso pregunta antes de mostrar.",
    },
    {
      depth: 3, type: "text", title: "Qué dicen las fuentes",
      md: "- **Anthropic (2026):** la IA no es un atajo a la competencia; el patrón de uso decide si aprendes. [Estudio](https://www.anthropic.com/research/AI-assistance-coding-skills)\n- **Addy Osmani:** la deuda de comprensión es peor que la técnica porque no avisa: da **falsa confianza**. [Ensayo](https://addyosmani.com/blog/comprehension-debt/)\n- **Simon Willison:** pídele al agente **explicaciones interactivas** (animaciones, recorridos) de su propio código. [Guía](https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/)\n- **Matt Pocock, skill `teach`:** lecciones cortas en HTML, ligadas a una misión, con recuperación y espaciado. [Skill](https://github.com/mattpocock/skills)\n- **Andy Matuschak:** preguntas de recuerdo **dentro** del texto, enfocadas y precisas. [Notas](https://notes.andymatuschak.org/Mnemonic_medium)\n- **nicobailon/visual-explainer:** una idea por figura; el texto es pie de foto. [Repo](https://github.com/nicobailon/visual-explainer)",
    },
    {
      depth: 3, type: "explain",
      q: "Con tus palabras: ¿qué es la deuda de comprensión y qué vas a hacer distinto la próxima vez que Claude te haga algo grande?",
      model: "Es la distancia entre el código que existe en mi proyecto y el que de verdad entiendo. No avisa: todo funciona hasta que algo se rompe y no sé dónde mirar. La próxima vez pido el plan antes del código, pregunto por qué en lo que no entiendo, y cierro con /teach-me para quedarme con una lección y tarjetas de repaso.",
      checks: [
        "Definí la deuda como **código que existe pero no entiendo**",
        "Dije que **no avisa** (falsa confianza)",
        "Nombré al menos **una acción concreta** para la próxima vez",
      ],
    },
  ],
  cards: [
    { q: "¿Qué es la deuda de comprensión?", a: "La distancia entre el código que existe y el que de verdad entiendes. No avisa: da falsa confianza." },
    { q: "Nombra 2 patrones de uso de IA que SÍ conservan el aprendizaje.", a: "Generar y luego preguntar cómo funciona · pedir código + explicación · hacer preguntas conceptuales." },
    { q: "Fluidez vs fuerza de almacenamiento: ¿cuál engaña?", a: "La **fluidez**: sentirte claro mientras lees. Lo que dura se prueba recordando sin mirar, días después." },
    { q: "¿Por qué el repaso te pregunta antes de mostrar la respuesta?", a: "Porque el esfuerzo de recuperar de memoria es lo que fija el recuerdo (práctica de recuperación)." },
  ],
  sources: [
    { label: "Anthropic — How AI assistance impacts the formation of coding skills (2026)", url: "https://www.anthropic.com/research/AI-assistance-coding-skills", primary: true },
    { label: "Addy Osmani — Comprehension debt", url: "https://addyosmani.com/blog/comprehension-debt/" },
    { label: "Simon Willison — Interactive explanations", url: "https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/" },
    { label: "Andy Matuschak — Mnemonic medium", url: "https://notes.andymatuschak.org/Mnemonic_medium" },
  ],
});
