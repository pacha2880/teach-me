/* teach-me · motor de lecciones.
 * Sin build ni servidor: cada lección es un <script> que llama TeachMe.lesson({...}),
 * así el sitio funciona abriendo el HTML con doble clic y en cualquier hosting estático.
 * Formato de lección: docs/LESSON-FORMAT.md */
(function () {
  "use strict";
  const TM = (window.TeachMe = window.TeachMe || {});
  TM.lessons = TM.lessons || {};
  TM.order = TM.order || [];
  TM.lesson = function (l) {
    if (!TM.lessons[l.id]) TM.order.push(l.id);
    TM.lessons[l.id] = l;
  };

  /* ---------- estado (localStorage) ---------- */
  const KEY = "teachme.v1";
  const blank = () => ({ lessons: {}, cards: {}, notes: {}, hidden: {} });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* modo privado */ } };
  const today = () => new Date().toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  // done: bloques resueltos · completed: niveles terminados (fecha) · unlocked: hasta qué nivel se ve
  // ans: lo que respondió en cada bloque, para que nada se pierda al recargar o seguir
  const lessonState = (id) => {
    const st = (S.lessons[id] = S.lessons[id] || {});
    st.done = st.done || {}; st.completed = st.completed || {}; st.ans = st.ans || {};
    if (!st.unlocked) st.unlocked = Math.max(1, st.depth || 1); // st.depth: el selector de antes
    return st;
  };
  TM.state = S;
  TM.save = save;
  TM.reset = () => { localStorage.removeItem(KEY); location.reload(); };

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function inline(s) {
    const codes = [];
    s = esc(s).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    s = s
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+|[\w./#?=-]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => "<code>" + codes[+i] + "</code>");
  }
  function md(src) {
    if (!src) return "";
    return String(src).trim().split(/\n\s*\n/).map((para) => {
      const lines = para.split("\n");
      if (lines.every((l) => /^\s*- /.test(l))) return "<ul>" + lines.map((l) => "<li>" + inline(l.replace(/^\s*- /, "")) + "</li>").join("") + "</ul>";
      if (lines.every((l) => /^\s*\d+\. /.test(l))) return "<ol>" + lines.map((l) => "<li>" + inline(l.replace(/^\s*\d+\. /, "")) + "</li>").join("") + "</ol>";
      return "<p>" + lines.map(inline).join("<br>") + "</p>";
    }).join("");
  }
  TM.md = md;
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
    return el;
  }
  TM.h = h;
  const shuffle = (a, seed) => {
    a = a.slice();
    let s = seed || 7;
    for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const t = h("textarea", {}, text); document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    if (btn) { const o = btn.textContent; btn.textContent = "Copiado ✓"; setTimeout(() => (btn.textContent = o), 1500); }
  }
  TM.copy = copy;

  /* ---------- topbar compartida ---------- */
  TM.topbar = function (current) {
    const logo = '<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8" fill="var(--accent)"/><path d="M9 22V10h7a5 5 0 0 1 0 10h-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const link = (href, label, key) => h("a", { href, "aria-current": current === key ? "page" : null }, label);
    const bar = h("header", { class: "topbar" },
      h("div", { class: "wrap wide" },
        h("a", { class: "brand", href: "index.html", html: logo + "<span>teach me</span>" }),
        h("nav", {},
          link("index.html", "Biblioteca", "lib"),
          link("repaso.html", "Repaso", "rev"))));
    document.body.prepend(bar);
  };

  /* ---------- figura de flujo (SVG) ---------- */
  // nodes: [{id, label, note?, kind?: you|store|good|bad, col?, row?}]  edges: [{from, to, label?, bend?}]
  function flowSVG(f, on) {
    on = on || [];
    const W = f.w || 190, H = f.h || 70, GX = f.gapX || 96, GY = f.gapY || 60, P = 14;
    // una fila de 4+ cajas no entra en pantallas angostas: si nadie fijó col/row, se apila hacia abajo
    const auto = !f.direction && f.nodes.every((n) => n.col == null && n.row == null);
    const rowW = f.nodes.length * W + (f.nodes.length - 1) * GX + 2 * P;
    // en las notas (PDF) hay más ancho útil: TM.flowMaxW sube el límite para no apilar sin necesidad
    const down = f.direction === "down" || (auto && rowW > 1.15 * Math.min(TM.flowMaxW || 720, window.innerWidth - 40));
    const pos = {};
    f.nodes.forEach((n, i) => {
      const col = n.col != null ? n.col : down ? 0 : i;
      const row = n.row != null ? n.row : down ? i : 0;
      pos[n.id] = { x: P + col * (W + GX), y: P + row * (H + GY), n };
    });
    const maxX = Math.max(...Object.values(pos).map((p) => p.x)) + W + P;
    const maxY = Math.max(...Object.values(pos).map((p) => p.y)) + H + P;
    const uid = "m" + Math.random().toString(36).slice(2, 8);
    let s = '<svg class="flow' + (on.length ? " focus" : "") + '" style="max-width:' + maxX + 'px;margin:0 auto" viewBox="0 0 ' + maxX + " " + maxY + '" role="img" aria-label="' + esc(f.title || "Diagrama") + '">';
    s += '<defs><marker id="' + uid + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker>';
    s += '<marker id="' + uid + 'on" class="on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>';
    const center = (p) => ({ x: p.x + W / 2, y: p.y + H / 2 });
    const clip = (c, dx, dy) => {
      const t = Math.min(dx ? W / 2 / Math.abs(dx) : Infinity, dy ? H / 2 / Math.abs(dy) : Infinity);
      return { x: c.x + dx * t, y: c.y + dy * t };
    };
    (f.edges || []).forEach((e) => {
      const A = pos[e.from], B = pos[e.to];
      if (!A || !B) return;
      const a = center(A), b = center(B);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, dx = (b.x - a.x) / len, dy = (b.y - a.y) / len;
      const s1 = clip(a, dx, dy), e1 = clip(b, -dx, -dy);
      const bend = e.bend || 0, mx = (s1.x + e1.x) / 2 - dy * bend, my = (s1.y + e1.y) / 2 + dx * bend;
      const isOn = on.includes(e.from + ">" + e.to);
      const d = bend ? "M" + s1.x + "," + s1.y + " Q" + mx + "," + my + " " + e1.x + "," + e1.y : "M" + s1.x + "," + s1.y + " L" + e1.x + "," + e1.y;
      s += '<g class="edge' + (isOn ? " on" : "") + '"><path d="' + d + '" marker-end="url(#' + uid + (isOn ? "on" : "") + ')"/>';
      if (e.label) {
        const lx = bend ? (s1.x + 2 * mx + e1.x) / 4 : mx, ly = bend ? (s1.y + 2 * my + e1.y) / 4 : my;
        const tw = e.label.length * 6.4 + 10;
        s += '<rect x="' + (lx - tw / 2) + '" y="' + (ly - 10) + '" width="' + tw + '" height="18" rx="4"/><text x="' + lx + '" y="' + (ly + 4) + '" text-anchor="middle">' + esc(e.label) + "</text>";
      }
      s += "</g>";
    });
    Object.values(pos).forEach(({ x, y, n }) => {
      const isOn = on.includes(n.id);
      s += '<g class="node ' + (n.kind || "") + (isOn ? " on" : "") + '"><rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="10"/>';
      const lines = wrap(n.label, Math.floor(W / 8.2));
      const noteLines = n.note ? wrap(n.note, Math.floor((W - 12) / 7.4)) : [];
      const total = lines.length * 17 + noteLines.length * 15;
      let ty = y + H / 2 - total / 2 + 13;
      lines.forEach((l) => { s += '<text x="' + (x + W / 2) + '" y="' + ty + '" text-anchor="middle">' + esc(l) + "</text>"; ty += 17; });
      noteLines.forEach((l) => { s += '<text class="note" x="' + (x + W / 2) + '" y="' + ty + '" text-anchor="middle">' + esc(l) + "</text>"; ty += 15; });
      s += "</g>";
    });
    return s + "</svg>";
  }
  function wrap(text, max) {
    const out = []; let cur = "";
    // las rutas largas sin espacios se cortan después de / o -
    const words = String(text).split(" ").flatMap((w) => w.length <= max ? [w] : w.match(new RegExp(".{1," + (max - 1) + "}(?:[/-]|$)|.{1," + max + "}", "g")));
    words.forEach((w) => {
      if ((cur + " " + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
    });
    if (cur) out.push(cur);
    return out;
  }
  TM.flowSVG = flowSVG;

  /* ---------- bloques ---------- */
  const INTERACTIVE = ["quiz", "order", "match", "explain"];
  const R = {};

  R.text = (b) => h("div", { class: "prose", html: (b.title ? "<h2>" + inline(b.title) + "</h2>" : "") + md(b.md) });

  R.callout = (b) => {
    const names = { idea: "Idea clave", warn: "Ojo", analogy: "Analogía", note: "Nota" };
    return h("div", { class: "callout " + (b.kind || "note") },
      h("span", { class: "label" }, b.title || names[b.kind] || "Nota"),
      h("div", { class: "prose", html: md(b.md) }));
  };

  R.flow = (b) => h("figure", { class: "card" },
    b.title ? h("span", { class: "label" }, b.title) : null,
    h("div", { html: flowSVG(b, b.on) }),
    b.caption ? h("figcaption", { html: inline(b.caption) }) : null);

  R.steps = (b, ctx) => {
    let i = 0;
    const fig = h("div");
    const text = h("div", { class: "step-text prose", "aria-live": "polite" });
    const dots = h("div", { class: "dots" }, b.steps.map(() => h("i")));
    const prev = h("button", { class: "btn ghost", onclick: () => go(i - 1), "aria-label": "Paso anterior" }, "←");
    const next = h("button", { class: "btn primary", onclick: () => go(i + 1) }, "Siguiente →");
    function go(n) {
      i = Math.max(0, Math.min(b.steps.length - 1, n));
      const st = b.steps[i];
      if (b.flow) fig.innerHTML = flowSVG(b.flow, st.on || []);
      text.innerHTML = '<p><b class="n">' + (i + 1) + "/" + b.steps.length + "</b> · <strong>" + inline(st.label) + "</strong></p>" + md(st.md);
      [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
      prev.disabled = i === 0;
      next.disabled = i === b.steps.length - 1;
      next.textContent = i === b.steps.length - 1 ? "Fin" : "Siguiente →";
      if (ctx && ctx.store && n !== start) ctx.store({ i });
    }
    const el = h("figure", { class: "card stepper" },
      h("span", { class: "label" }, b.title || "Paso a paso"), fig, text,
      h("div", { class: "controls" }, prev, dots, next));
    const start = (ctx && ctx.saved && ctx.saved.i) || 0;
    go(start);
    return el;
  };

  R.compare = (b) => h("div", {},
    b.title ? h("span", { class: "label" }, b.title) : null,
    h("div", { class: "compare" },
      ["a", "b"].map((k) => h("div", { class: "side " + k },
        h("h3", {}, b[k].title),
        h("ul", {}, b[k].items.map((it) => h("li", { html: inline(it) })))))));

  R.code = (b) => h("figure", {},
    b.title ? h("span", { class: "label" }, b.title) : null,
    h("pre", {}, h("code", {}, b.code)),
    b.caption ? h("figcaption", { html: inline(b.caption) }) : null);

  R.terms = (b) => h("div", { class: "card" },
    h("span", { class: "label" }, b.title || "Vocabulario"),
    h("dl", { class: "terms" }, b.items.flatMap(([t, d]) => [h("dt", {}, t), h("dd", { html: inline(d) })])));

  // Un error no revela la correcta: muestra por qué esa no, y deja probar otra.
  // Se completa (y suma para desbloquear el siguiente nivel) solo al dar con la correcta.
  R.quiz = (b, ctx) => {
    const a = { tried: ((ctx.saved && ctx.saved.tried) || []).slice() };
    const fb = h("div", { class: "feedback", hidden: true, "aria-live": "polite" });
    const opts = b.options.map((o, k) => h("button", { class: "opt", onclick: () => pick(k) },
      h("span", { class: "k" }, "ABCDEFG"[k]), h("span", { html: inline(o) })));
    function pick(k, restoring) {
      if (!a.tried.includes(k)) a.tried.push(k);
      if (!restoring) ctx.store(a);
      const ok = k === b.answer;
      opts[k].disabled = true;
      opts[k].classList.add(ok ? "right" : "wrong");
      if (ok) opts.forEach((o) => (o.disabled = true));
      fb.hidden = false;
      fb.className = "feedback " + (ok ? "good" : "bad");
      const why = b.why && b.why[k] ? md(b.why[k]) : "";
      fb.innerHTML = ok
        ? '<strong class="v">' + (b.mode === "predict" && a.tried.length === 1 ? "¡Bien predicho!" : "Correcto.") + "</strong>" + why + md(b.explain)
        : '<strong class="v">' + (b.mode === "predict" ? "Casi todos lo predicen así, pero no." : "Esa no.") + "</strong>" + why + "<p>Prueba otra.</p>";
      if (ok && !restoring) ctx.complete();
    }
    a.tried.forEach((k) => pick(k, true));
    return h("div", { class: "card" },
      h("span", { class: "label" }, b.mode === "predict" ? "Predice antes de seguir" : "Comprueba"),
      h("div", { class: "q", html: inline(b.q) }), h("div", { class: "opts" }, opts), fb);
  };

  R.order = (b, ctx) => {
    const sv = ctx.saved || {};
    let tries = sv.tries || 0;
    let pool = shuffle(b.items.map((t, k) => ({ t, k })), b.items.length * 13 + 5);
    if (pool.every((x, k) => x.k === k)) pool.reverse();
    // lo que ya había puesto en la lista vuelve a su lugar
    let ans = (sv.ans || []).map((k) => pool.find((x) => x.k === k)).filter(Boolean);
    pool = pool.filter((x) => !ans.includes(x));
    const keep = () => ctx.store({ ans: ans.map((x) => x.k), tries, ok: !!sv.ok });
    const poolEl = h("div", { class: "pool" }), ansEl = h("div", { class: "answer-list" });
    const fb = h("div", { class: "feedback", hidden: true, "aria-live": "polite" });
    const check = h("button", { class: "btn primary", onclick: () => verify(), disabled: true }, "Comprobar");
    function draw(marks) {
      poolEl.innerHTML = ""; ansEl.innerHTML = "";
      pool.forEach((x) => poolEl.append(h("button", { class: "item", onclick: () => { pool = pool.filter((y) => y !== x); ans.push(x); keep(); draw(); } }, x.t)));
      ans.forEach((x, k) => ansEl.append(h("button", {
        class: "item" + (marks ? (x.k === k ? " right" : " wrong") : ""),
        onclick: () => { if (sv.ok || (marks && x.k === k)) return; ans = ans.filter((y) => y !== x); pool.push(x); keep(); draw(); },
      }, x.t)));
      if (!ans.length) ansEl.append(h("span", { class: "hint" }, "Toca los pasos en el orden correcto…"));
      check.disabled = pool.length > 0 || !!sv.ok;
    }
    function verify(restoring) {
      if (!restoring) tries++;
      const good = ans.every((x, k) => x.k === k);
      draw(true);
      fb.hidden = false;
      if (good) {
        sv.ok = true;
        fb.className = "feedback good";
        fb.innerHTML = "<strong class='v'>Orden perfecto" + (tries > 1 ? " (intento " + tries + ")" : "") + ".</strong>" + md(b.explain);
        check.disabled = true;
        if (!restoring) { keep(); ctx.complete(); }
      } else {
        fb.className = "feedback bad";
        fb.innerHTML = "<strong class='v'>Los rojos están fuera de lugar.</strong> Tócalos para devolverlos y vuelve a intentar.";
        if (!restoring) keep();
      }
    }
    if (sv.ok) verify(true); else draw();
    return h("div", { class: "card order" },
      h("span", { class: "label" }, "Juego · ordena"), h("div", { class: "q", html: inline(b.q || "Ordena los pasos") }),
      poolEl, ansEl, h("div", { class: "row" }, check), fb);
  };

  R.match = (b, ctx) => {
    const sv = ctx.saved || {};
    const got = (sv.got || []).slice();
    let sel = null, miss = sv.miss || 0, left = b.pairs.length;
    const keep = () => ctx.store({ got, miss });
    const fb = h("div", { class: "feedback", hidden: true });
    const terms = b.pairs.map(([t], k) => h("button", { class: "tile term", onclick: (e) => choose(e.currentTarget, k), html: inline(t) }));
    const defEls = [];
    const defs = shuffle(b.pairs.map(([, d], k) => ({ d, k })), b.pairs.length * 31).map(({ d, k }) =>
      (defEls[k] = h("button", { class: "tile", onclick: (e) => tryDef(e.currentTarget, k), html: inline(d) })));
    function choose(el, k) {
      if (el.classList.contains("ok")) return;
      terms.forEach((t) => t.classList.remove("sel"));
      el.classList.add("sel"); sel = k;
    }
    function pair(k, restoring) {
      const el = defEls[k];
      el.classList.add("ok"); terms[k].classList.remove("sel"); terms[k].classList.add("ok");
      el.disabled = terms[k].disabled = true; sel = null;
      if (!restoring) { got.push(k); keep(); }
      if (--left === 0) {
        fb.hidden = false; fb.className = "feedback good";
        fb.innerHTML = "<strong class='v'>Todo emparejado" + (miss ? " con " + miss + " error" + (miss > 1 ? "es" : "") : " sin errores") + ".</strong>" + md(b.explain);
        if (!restoring) ctx.complete();
      }
    }
    function tryDef(el, k) {
      if (sel == null || el.classList.contains("ok")) return;
      if (k === sel) pair(k);
      else { miss++; keep(); el.classList.remove("no"); void el.offsetWidth; el.classList.add("no"); }
    }
    got.forEach((k) => defEls[k] && pair(k, true));
    return h("div", { class: "card match" },
      h("span", { class: "label" }, "Juego · empareja"), h("div", { class: "q", html: inline(b.q || "Une cada término con lo que significa") }),
      h("div", { class: "cols" }, h("div", { class: "col" }, terms), h("div", { class: "col" }, defs)), fb);
  };

  // Escribes, una IA te devuelve feedback (TM.ai: Claude de la página, tu propia IA, o cualquier IA
  // copiando el pedido). Se completa cuando la IA dice que captaste la idea o cuando abres la versión modelo:
  // si no hay ninguna IA a mano, nunca te quedas trabado.
  R.explain = (b, ctx) => {
    const key = ctx.lesson.id + ":" + ctx.key;
    const a = Object.assign({ checks: [] }, ctx.saved);
    const ta = h("textarea", { placeholder: "Escríbelo como si se lo contaras a un amigo. No mires arriba.", "aria-label": "Tu explicación" });
    ta.value = S.notes[key] || "";
    ta.addEventListener("input", () => { S.notes[key] = ta.value; save(); });
    const boxes = (b.checks || []).map((c, i) => h("input", { type: "checkbox", onchange: () => { a.checks[i] = boxes[i].checked; ctx.store(a); } }));
    boxes.forEach((x, i) => (x.checked = !!a.checks[i]));
    const model = h("div", { class: "model", hidden: true },
      h("div", { class: "callout idea" }, h("span", { class: "label" }, "Cómo lo diría Claude"), h("div", { class: "prose", html: md(b.model) })),
      b.checks ? h("div", { class: "checks" }, h("p", { class: "small muted" }, "Lo que tu explicación sí mencionó:"),
        b.checks.map((c, i) => h("label", {}, boxes[i], h("span", { html: inline(c) })))) : null);
    const fbEl = h("div", { class: "feedback", hidden: true, "aria-live": "polite" });
    const other = h("div", { class: "ai-other", hidden: true });
    const ask = h("button", { class: "btn primary", onclick: () => askAI() }, a.fb ? "Volver a pedir feedback" : "Pedir feedback");
    const show = h("button", { class: "btn ghost", onclick: () => reveal(true) }, "Ver la versión de Claude");
    const otherBtn = h("button", { class: "linkish small", onclick: () => openOther() }, "Usar otra IA");
    function reveal(complete) {
      model.hidden = false; show.hidden = true;
      if (!a.shown) { a.shown = true; ctx.store(a); }
      if (complete) ctx.complete();
    }
    function showFb(f) {
      fbEl.hidden = false;
      fbEl.className = "feedback " + (f.ok ? "good" : "bad");
      fbEl.innerHTML = "";
      fbEl.append(h("strong", { class: "v" }, f.ok ? "Captaste la idea." : "Todavía no. Ajusta tu texto y vuelve a pedir feedback."),
        h("p", { style: "margin:6px 0 0" }, f.feedback), // texto de la IA: siempre como texto, nunca HTML
        f.via ? h("div", { class: "small muted", style: "margin-top:6px" }, "Feedback de " + f.via) : null);
    }
    function openOther(why) {
      other.hidden = false;
      other.innerHTML = "";
      other.append(TM.ai.otherPanel(TM.ai.prompt(ctx.lesson, b, ta.value.trim(), false), why));
    }
    async function askAI() {
      if (ta.value.trim().length < 15) {
        fbEl.hidden = false; fbEl.className = "feedback"; fbEl.textContent = "Escribe una o dos frases primero: escribirlo es lo que fija el recuerdo.";
        ta.focus(); return;
      }
      ask.disabled = true; ask.textContent = "Pensando…";
      try {
        const r = await TM.ai.grade(ctx.lesson, b, ta.value.trim());
        a.fb = r;
        (r.got || []).forEach((i) => { if (boxes[i]) { boxes[i].checked = true; a.checks[i] = true; } });
        ctx.store(a);
        other.hidden = true;
        showFb(r);
        if (r.ok) { reveal(false); ctx.complete(); }
      } catch (e) {
        openOther(e && e.message);
      } finally {
        ask.disabled = false; ask.textContent = a.fb ? "Volver a pedir feedback" : "Pedir feedback";
      }
    }
    if (a.fb) showFb(a.fb);
    if (a.shown) reveal(false);
    return h("div", { class: "card explain" },
      h("span", { class: "label" }, "Explícalo con tus palabras"), h("div", { class: "q", html: inline(b.q) }),
      ta, h("div", { class: "row" }, ask, show, otherBtn), fbEl, other, model);
  };

  /* ---------- IA para el feedback ----------
   * Orden: 1) Claude de la página (claude.use("sample"), cuando el sitio corre como página de Claude:
   * gasta el uso de Claude de quien la mira, le pide permiso la primera vez); 2) tu propia IA, configurada
   * en este navegador (clave de Anthropic o cualquier API compatible con OpenAI: OpenAI, OpenRouter,
   * Gemini, Ollama…); 3) siempre: copiar el pedido y pegarlo en cualquier IA. */
  const AIKEY = "teachme.ai";
  const DEFAULT_CLAUDE = "claude-opus-5-5";
  let sampleP = null, sampleOff = false;
  const pageClaude = () => {
    if (sampleOff || !window.claude || typeof window.claude.use !== "function") return Promise.resolve(null);
    if (!sampleP) sampleP = Promise.resolve().then(() => window.claude.use("sample")).catch(() => null);
    return sampleP;
  };
  const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
  const aiCfg = () => { try { return JSON.parse(localStorage.getItem(AIKEY) || "null"); } catch (e) { return null; } };
  function parseJSON(t) {
    t = String(t || "").trim();
    try { return JSON.parse(t); } catch (e) { /* sigue */ }
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fence) try { return JSON.parse(fence[1]); } catch (e) { /* sigue */ }
    const i = t.indexOf("{"), j = t.lastIndexOf("}");
    if (i >= 0 && j > i) return JSON.parse(t.slice(i, j + 1));
    throw new Error("La IA no respondió en el formato esperado.");
  }
  function norm(v, via) {
    v = v || {};
    return { ok: v.ok === true, feedback: String(v.feedback || "").trim() || "(sin comentario)", got: Array.isArray(v.got) ? v.got.map(Number) : [], via };
  }
  async function anthropic(prompt, c) {
    const model = c.model || DEFAULT_CLAUDE;
    const body = { model, max_tokens: 16000, messages: [{ role: "user", content: prompt }] };
    const headers = {
      "content-type": "application/json", "x-api-key": c.key, "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    };
    // si un clasificador rechaza el pedido, la API reintenta sola con otro modelo
    if (model === DEFAULT_CLAUDE) { body.fallbacks = "default"; headers["anthropic-beta"] = "server-side-fallback-2026-07-01"; }
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("Anthropic: " + ((j.error && j.error.message) || "error " + r.status));
    if (j.stop_reason === "refusal") throw new Error("Claude no quiso evaluar este texto.");
    return (j.content || []).filter((x) => x.type === "text").map((x) => x.text).join("");
  }
  async function openaiLike(prompt, c) {
    const headers = { "content-type": "application/json" };
    if (c.key) headers.authorization = "Bearer " + c.key;
    const r = await fetch(String(c.base || "").replace(/\/+$/, "") + "/chat/completions", {
      method: "POST", headers, body: JSON.stringify({ model: c.model, messages: [{ role: "user", content: prompt }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("Tu IA: " + ((j.error && (j.error.message || j.error)) || "error " + r.status));
    return j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : "";
  }
  const cfgLabel = (c) => c.provider === "anthropic" ? "tu clave de Anthropic (" + (c.model || DEFAULT_CLAUDE) + ")" : (c.model || "tu IA") + " · " + String(c.base || "").replace(/^https?:\/\//, "").split("/")[0];
  const SAMPLE_MSG = {
    not_granted: "No diste permiso a esta página para usar Claude.", sampling_disabled: "Claude no está disponible en esta cuenta.",
    rate_limited: "Llegaste al límite de uso de Claude por ahora.", session_expired: "Tu sesión de Claude expiró: vuelve a entrar.",
    refused: "Claude no quiso evaluar este texto.", invalid_json: "Claude respondió en otro formato. Prueba otra vez.",
  };

  TM.ai = {
    config: aiCfg,
    setConfig(c) { if (c) localStorage.setItem(AIKEY, JSON.stringify(c)); else localStorage.removeItem(AIKEY); },
    // json=true: para evaluar en la página; false: el mismo pedido para pegar en cualquier chat de IA
    prompt(L, b, text, json) {
      const checks = (b.checks || []).map((c, i) => i + ". " + c.replace(/[*`]/g, "")).join("\n");
      return [
        "Eres un tutor cálido y honesto. Un estudiante explicó con sus palabras una idea de la lección «" + L.title + "».",
        "", "Pregunta: " + b.q.replace(/[*`]/g, ""),
        "", "Respuesta de referencia:", b.model,
        checks ? "\nPuntos que una buena explicación menciona:\n" + checks : "",
        "", "Explicación del estudiante:", '"""', text || "(pega aquí tu explicación)", '"""',
        "",
        "Juzga si capta la idea central; no exijas las mismas palabras ni todos los detalles. " +
        "Feedback en español, de tú, en 2 a 4 frases: primero lo que entendió bien, luego lo que falta o está mal, concreto.",
        json ? 'Responde solo con JSON: {"ok": true o false, "feedback": "…", "got": [números de los puntos que sí mencionó]}' : "",
      ].join("\n");
    },
    async grade(L, b, text) {
      const prompt = TM.ai.prompt(L, b, text, true);
      let why = "";
      const sample = await within(pageClaude(), 2500);
      if (sample) {
        try { return norm(await sample.json(prompt), "Claude"); } catch (e) {
          if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e && e.code)) sampleOff = true;
          why = SAMPLE_MSG[e && e.code] || "Claude no respondió.";
        }
      }
      const c = aiCfg();
      if (c && (c.provider === "anthropic" ? c.key : c.base && c.model)) {
        const raw = c.provider === "anthropic" ? await anthropic(prompt, c) : await openaiLike(prompt, c);
        return norm(parseJSON(raw), cfgLabel(c));
      }
      throw new Error(why || "Esta página no tiene una IA conectada.");
    },
    // El camino que siempre funciona: copiar el pedido a cualquier IA. Y el formulario para conectar la tuya.
    otherPanel(prompt, why) {
      const pre = h("pre", { class: "ai-prompt", tabindex: "0" }, prompt);
      const open = (url) => (e) => { copy(prompt, e.currentTarget); window.open(url + encodeURIComponent(prompt), "_blank", "noopener"); };
      return h("div", { class: "callout analogy" },
        why ? h("p", { style: "margin:0 0 6px" }, h("strong", {}, why)) : null,
        h("p", { style: "margin:0 0 8px" }, "Pide el feedback a cualquier IA: copia este pedido y pégalo en su chat."),
        h("div", { class: "row", style: "margin:0 0 8px" },
          h("button", { class: "btn small primary", onclick: (e) => copy(prompt, e.currentTarget) }, "Copiar pedido"),
          h("button", { class: "btn small", onclick: open("https://claude.ai/new?q=") }, "Abrir Claude"),
          h("button", { class: "btn small", onclick: open("https://chatgpt.com/?q=") }, "Abrir ChatGPT")),
        h("details", {}, h("summary", { class: "small" }, "Ver el pedido"), pre),
        TM.ai.setupForm());
    },
    setupForm() {
      const c = aiCfg() || { provider: "anthropic" };
      const prov = h("select", { "aria-label": "Proveedor" },
        h("option", { value: "anthropic" }, "Claude (clave de API de Anthropic)"),
        h("option", { value: "openai" }, "Compatible con OpenAI (OpenAI, OpenRouter, Gemini, Ollama…)"));
      prov.value = c.provider;
      const key = h("input", { type: "password", autocomplete: "off", placeholder: "Clave de API", "aria-label": "Clave de API" });
      const model = h("input", { placeholder: "Modelo", "aria-label": "Modelo" });
      const base = h("input", { placeholder: "URL base, p. ej. https://openrouter.ai/api/v1", "aria-label": "URL base", list: "tm-bases" });
      const bases = h("datalist", { id: "tm-bases" }, ["https://api.openai.com/v1", "https://openrouter.ai/api/v1",
        "https://generativelanguage.googleapis.com/v1beta/openai", "http://localhost:11434/v1"].map((u) => h("option", { value: u })));
      key.value = c.key || ""; model.value = c.model || ""; base.value = c.base || "";
      const msg = h("span", { class: "small muted" }, aiCfg() ? "Conectada: " + cfgLabel(aiCfg()) : "");
      const sync = () => { base.hidden = prov.value !== "openai"; model.placeholder = prov.value === "anthropic" ? "Modelo (vacío = " + DEFAULT_CLAUDE + ")" : "Modelo (obligatorio)"; };
      prov.addEventListener("change", sync); sync();
      return h("details", { class: "ai-setup" }, h("summary", { class: "small" }, "Conectar tu propia IA (se guarda solo en este navegador)"),
        h("div", { class: "ai-form" }, prov, key, model, base, bases,
          h("div", { class: "row" },
            h("button", { class: "btn small primary", onclick: () => {
              TM.ai.setConfig({ provider: prov.value, key: key.value.trim(), model: model.value.trim(), base: base.value.trim() });
              msg.textContent = "Guardada. Vuelve a pedir feedback.";
            } }, "Guardar"),
            h("button", { class: "btn small ghost", onclick: () => { TM.ai.setConfig(null); key.value = ""; msg.textContent = "Olvidada."; } }, "Olvidar"),
            msg),
          h("p", { class: "small muted", style: "margin:6px 0 0" }, "La clave queda en este navegador y solo viaja al proveedor que elijas. Dentro de la página de Claude no hace falta: usa tu cuenta.")));
    },
  };

  /* ---------- página de lección ---------- */
  const DEPTHS = [
    { n: 1, name: "Mapa", hint: "La idea y el dibujo" },
    { n: 2, name: "Mecanismo", hint: "Cómo funciona por dentro" },
    { n: 3, name: "A fondo", hint: "Bordes, código y porqués" },
  ];

  TM.renderLesson = function (root, id) {
    const L = TM.lessons[id];
    if (!L) { root.innerHTML = "<div class='wrap'><p>No encontré la lección <code>" + esc(id) + "</code>.</p><a href='index.html'>Volver</a></div>"; return; }
    document.title = L.title + " · teach me";
    const st = lessonState(id);
    const head = h("div", { class: "wrap lesson-head" },
      h("div", { class: "meta" },
        L.project ? h("span", { class: "proj" }, L.project) : null,
        L.source ? h("span", {}, L.source.label) : null,
        L.tags ? h("span", {}, L.tags.map((t) => "#" + t).join(" ")) : null,
        h("a", { href: "notas.html#" + encodeURIComponent(id) }, "Notas para leer o imprimir")),
      h("h1", {}, L.title),
      L.hook ? h("p", { class: "hook" }, L.hook) : null,
      L.answer ? h("p", { class: "answer", html: inline(L.answer) }) : null);

    // Sin pestañas: un nivel debajo del otro. El siguiente se abre con un botón que se activa
    // cuando resolviste bien las actividades del nivel de arriba. Nada se vuelve a dibujar:
    // lo que respondiste queda en pantalla (y en st.ans, para la próxima visita).
    const levels = DEPTHS.map((d) => Object.assign({}, d, {
      items: L.blocks.map((b, k) => ({ b, k })).filter(({ b }) => (b.depth || 1) === d.n),
    })).filter((lv) => lv.items.length);
    const blocksEl = h("div", { class: "wrap blocks" });
    const endEl = h("div", { class: "wrap end" });
    root.append(head, blocksEl, endEl);
    let gate = null; // { lv, next, el, bar, label, btn }

    const acts = (lv) => lv.items.filter(({ b }) => INTERACTIVE.includes(b.type));
    const doneIn = (lv) => acts(lv).filter(({ k }) => st.done[k]).length;

    function levelCheck() {
      levels.forEach((lv) => {
        if (lv.n > st.unlocked || st.completed[lv.n] || doneIn(lv) < acts(lv).length) return;
        st.completed[lv.n] = today();
        if (acts(lv).length) addCards(L);
        save();
        drawEnd();
      });
      if (gate) refreshGate();
    }
    function renderBlock(b, k) {
      let wrapEl;
      const mark = () => { if (wrapEl && !wrapEl.querySelector(":scope > .done-mark")) wrapEl.append(h("span", { class: "done-mark" }, "✓ hecho")); };
      const ctx = {
        lesson: L, key: k, saved: st.ans[k],
        store: (v) => { st.ans[k] = v; save(); },
        complete: () => { if (!st.done[k]) { st.done[k] = true; save(); } mark(); levelCheck(); },
      };
      const r = R[b.type];
      wrapEl = h("section", { class: "block" }, r ? r(b, ctx) : h("pre", {}, "Bloque desconocido: " + b.type));
      if (st.done[k] && INTERACTIVE.includes(b.type)) mark();
      return wrapEl;
    }
    function drawLevel(i, reveal) {
      const lv = levels[i];
      const sec = h("div", { class: "level d" + lv.n + (reveal ? " reveal" : "") },
        i > 0 ? h("div", { class: "level-head" }, h("b", {}, lv.name), h("span", {}, lv.hint)) : null,
        lv.items.map(({ b, k }) => renderBlock(b, k)));
      blocksEl.append(sec);
      return sec;
    }
    function refreshGate() {
      const { lv, next, bar, label, btn } = gate;
      const total = acts(lv).length, done = doneIn(lv), ready = done === total;
      bar.style.width = total ? (100 * done) / total + "%" : "100%";
      label.textContent = ready ? "Listo: puedes seguir." : "Responde bien " + (total - done === 1 ? "la actividad que falta" : "las " + (total - done) + " actividades que faltan") + " para seguir.";
      btn.disabled = !ready;
      btn.classList.toggle("ready", ready);
      btn.textContent = "Seguir: " + next.name + (L.minutes && L.minutes[next.n] ? " · " + L.minutes[next.n] + " min" : "") + " ↓";
    }
    function drawGate(i) {
      const lv = levels[i], next = levels[i + 1];
      const bar = h("i"), label = h("span", { class: "small muted", "aria-live": "polite" });
      const btn = h("button", { class: "btn primary", onclick: () => {
        gate.el.remove(); gate = null;
        st.unlocked = next.n; save();
        const sec = drawLevel(i + 1, true);
        drawFrom(i + 1);
        sec.scrollIntoView({ behavior: "smooth", block: "start" });
      } });
      const el = h("div", { class: "gate" }, h("div", { class: "progress" }, bar), h("div", { class: "row" }, btn, label));
      blocksEl.append(el);
      gate = { lv, next, el, bar, label, btn };
      refreshGate();
    }
    // dibuja desde el nivel i (ya dibujado) hacia abajo: los ya abiertos, y la puerta del primero cerrado
    function drawFrom(i) {
      for (; i < levels.length - 1; i++) {
        if (levels[i + 1].n > st.unlocked) { drawGate(i); return; }
        drawLevel(i + 1, false);
      }
    }
    function drawEnd() {
      endEl.innerHTML = "";
      endEl.append(h("h2", {}, "Qué te llevas"));
      if (L.cards && L.cards.length) endEl.append(h("ul", { class: "takeaways" }, L.cards.map((c) => h("li", {}, h("b", { html: inline(c.q) }), h("span", { html: inline(c.a) })))));
      if (L.cards && L.cards.length) endEl.append(h("p", { class: "small muted" }, Object.keys(st.completed).length
        ? "Estas " + L.cards.length + " tarjetas ya están en tu repaso. Vuelven mañana, en 3 días y en una semana."
        : "Termina las actividades y estas tarjetas entran a tu repaso espaciado."));
      endEl.append(h("div", { class: "row" }, h("a", { class: "btn", href: "repaso.html" }, "Ir al repaso")));
      if (L.sources && L.sources.length) endEl.append(h("div", { class: "sources" }, h("h3", { style: "margin:26px 0 6px" }, "Fuentes"),
        L.sources.map((s) => h("a", { href: s.url, target: "_blank", rel: "noopener" }, (s.primary ? "★ " : "") + s.label))));
      const prompt = "/teach-me " + L.title + " — no me quedó claro: ";
      const askBtn = h("button", { class: "btn ghost small", onclick: (e) => copy(prompt, e.currentTarget) }, "Copiar pregunta para Claude");
      endEl.append(h("div", { class: "callout analogy ask" }, h("span", { class: "label" }, "¿Algo no cerró?"),
        h("p", { style: "margin:0 0 8px" }, "Copia esto, pégalo en tu asistente (Claude Code o Codex) y completa la frase:"),
        h("pre", {}, prompt), h("div", { class: "row" }, askBtn)));
    }
    if (levels.length) { drawLevel(0, false); drawFrom(0); }
    drawEnd();
    levelCheck();
  };

  /* ---------- notas: la lección entera, sin juegos, lista para PDF ---------- */
  // Mismos diagramas; las actividades se vuelven el texto que enseñaban (el `explain` de cada quiz,
  // el orden correcto, el vocabulario). Las preguntas quedan juntas al final, con las respuestas aparte,
  // para poder taparlas: ponerse a prueba es lo que más fija (Dunlosky et al., 2013).
  const prose = (src) => (src ? h("div", { class: "prose", html: md(src) }) : null);
  const NOTE = {
    steps: (b) => h("figure", { class: "card" },
      h("span", { class: "label" }, b.title || "Paso a paso"),
      b.flow ? h("div", { html: flowSVG(b.flow) }) : null,
      h("ol", { class: "note-steps prose" }, b.steps.map((st) => h("li", { html: "<strong>" + inline(st.label) + "</strong>" + md(st.md) })))),
    quiz: (b) => prose(b.explain),
    order: (b) => h("div", {}, h("ol", { class: "prose" }, b.items.map((it) => h("li", { html: inline(it) }))), prose(b.explain)),
    match: (b) => R.terms({ title: "Vocabulario", items: b.pairs }),
    explain: (b) => h("div", { class: "callout idea" }, h("span", { class: "label" }, "En resumen"), h("p", { class: "q", html: inline(b.q) }), prose(b.model)),
  };

  TM.renderNotes = function (root, id) {
    const L = TM.lessons[id];
    if (!L) { root.innerHTML = "<div class='wrap'><p>No encontré la lección <code>" + esc(id) + "</code>.</p></div>"; return; }
    document.title = L.title + " · notas";
    TM.flowMaxW = 1000;
    const doc = h("article", { class: "wrap notes" },
      h("h1", {}, L.title),
      L.answer ? h("p", { class: "answer", html: inline(L.answer) }) : null,
      h("div", { class: "row no-print" },
        h("button", { class: "btn primary", onclick: () => window.print() }, "Guardar como PDF"),
        h("a", { class: "btn", href: "leccion.html#" + encodeURIComponent(id) }, "Versión interactiva")));
    DEPTHS.forEach((d) => {
      const bs = L.blocks.filter((b) => (b.depth || 1) === d.n);
      if (!bs.length) return;
      doc.append(h("h2", { class: "note-depth" }, d.n + " · " + d.name));
      bs.forEach((b) => {
        const el = (NOTE[b.type] || R[b.type] || (() => null))(b);
        if (el) doc.append(h("section", { class: "note-block" }, el));
      });
    });
    if (L.cards && L.cards.length) {
      doc.append(h("section", { class: "note-block" }, h("h2", { class: "note-depth" }, "Ponte a prueba"),
        h("p", { class: "small muted" }, "Contesta de memoria antes de mirar las respuestas."),
        h("ol", { class: "selftest" }, L.cards.map((c) => h("li", { html: inline(c.q) }))),
        h("div", { class: "answers" }, h("b", {}, "Respuestas"),
          h("ol", {}, L.cards.map((c) => h("li", { html: inline(c.a) }))))));
    }
    const src = [L.source && inline(L.source.label), ...(L.sources || []).map((s) => '<a href="' + esc(s.url) + '">' + esc(s.label) + "</a>")].filter(Boolean);
    if (src.length) doc.append(h("p", { class: "src small muted", html: "Fuente: " + src.join(" · ") }));
    root.append(doc);
  };

  /* ---------- tarjetas y repaso espaciado (Leitner) ---------- */
  const BOX_DAYS = [0, 1, 3, 7, 16, 35];
  function addCards(L) {
    (L.cards || []).forEach((c, k) => {
      const key = L.id + "#" + k;
      if (!S.cards[key]) S.cards[key] = { box: 1, due: addDays(today(), 1) };
    });
  }
  TM.dueCards = function () {
    const t = today();
    return Object.entries(S.cards)
      .filter(([, c]) => c.due <= t)
      .map(([key, c]) => {
        const [id, k] = key.split("#");
        const L = TM.lessons[id];
        return L && L.cards && L.cards[+k] ? { key, c, card: L.cards[+k], lesson: L } : null;
      })
      .filter(Boolean);
  };
  TM.grade = function (key, remembered) {
    const c = S.cards[key];
    c.box = remembered ? Math.min(c.box + 1, BOX_DAYS.length - 1) : 1;
    c.due = addDays(today(), BOX_DAYS[c.box]);
    save();
  };

  /* ---------- biblioteca ---------- */
  TM.renderLibrary = function (root) {
    const ids = TM.order.filter((id) => !S.hidden[id]);
    const due = TM.dueCards().length;
    root.append(h("section", { class: "wrap wide hero" },
      h("h1", {}, "Lo que hicimos, explicado."),
      h("p", {}, "Cada lección tiene notas para leer o imprimir y una versión interactiva."),
      due ? h("div", { class: "card cta" }, h("p", {}, h("strong", {}, due + " preguntas para hoy. "), "Repasar a tiempo es lo que evita olvidar."),
        h("a", { class: "btn", href: "repaso.html" }, "Repasar")) : null));

    const projects = [...new Set(ids.map((id) => TM.lessons[id].project || "General"))];
    let filter = null;
    const grid = h("div", { class: "grid" });
    const chips = h("div", { class: "filters" });
    const drawChips = () => {
      chips.innerHTML = "";
      if (projects.length > 1) [null, ...projects].forEach((p) => chips.append(h("button", { "aria-pressed": String(filter === p), onclick: () => { filter = p; drawChips(); drawGrid(); } }, p || "Todo")));
    };
    // × quita la lección de esta biblioteca (y sus preguntas de repaso). Toca dos veces para confirmar.
    const remove = (id, btn) => {
      if (btn.dataset.armed) {
        S.hidden[id] = true;
        Object.keys(S.cards).forEach((k) => { if (k.startsWith(id + "#")) delete S.cards[k]; });
        save(); ids.splice(ids.indexOf(id), 1); drawGrid();
      } else { btn.dataset.armed = "1"; btn.textContent = "¿Borrar?"; setTimeout(() => { delete btn.dataset.armed; btn.textContent = "×"; }, 3000); }
    };
    const drawGrid = () => {
      grid.innerHTML = "";
      if (!ids.length) grid.append(h("p", { class: "muted" }, "Todavía no hay lecciones. Pídele una a tu asistente con /teach-me."));
      ids.slice().reverse().filter((id) => !filter || (TM.lessons[id].project || "General") === filter).forEach((id) => {
        const L = TM.lessons[id], st = S.lessons[id] || { completed: {} };
        grid.append(h("article", { class: "lcard" },
          h("button", { class: "del", title: "Quitar lección", "aria-label": "Quitar " + L.title, onclick: (e) => remove(id, e.currentTarget) }, "×"),
          h("div", { class: "meta" }, h("span", { class: "proj" }, L.project || "General"), L.source ? h("span", {}, L.source.date || "") : null),
          h("h3", {}, h("a", { href: "notas.html#" + id }, L.title)),
          L.answer ? h("p", { html: inline(L.answer) }) : null,
          h("div", { class: "foot" },
            h("a", { class: "btn small primary", href: "notas.html#" + id }, "Notas"),
            h("a", { class: "btn small", href: "leccion.html#" + id }, "Interactiva"),
            h("span", { class: "pips", title: "Niveles completados" }, [1, 2, 3].map((n) => h("i", { class: st.completed && st.completed[n] ? "d" + n : "" }))))));
      });
    };
    drawChips(); drawGrid();
    root.append(h("section", { class: "wrap wide" }, chips, grid));
  };

  /* ---------- carga de lecciones para páginas que necesitan todas ---------- */
  TM.loadAll = function (done) {
    const ids = (window.TEACHME_CATALOG || []).slice();
    let left = ids.length;
    if (!left) return done();
    ids.forEach((id) => {
      const s = document.createElement("script");
      s.src = "lessons/" + id + ".js";
      s.onload = s.onerror = () => { if (--left === 0) { TM.order.sort((a, b) => ids.indexOf(a) - ids.indexOf(b)); done(); } };
      document.head.append(s);
    });
  };
})();
