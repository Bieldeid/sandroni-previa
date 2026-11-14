/* ============================================================
   Home — efeitos do conceito "gráfico da marca"
   - frase da abertura em palavras (história + escadinha na rolagem)
   - demonstração do teto do MEI (valores fictícios)
   - linha de rolagem (o eixo do L) com pontos por seção
   - parallax da seção de fases + números contando
   - curva final: a linha vira a seta e para no botão
   - cards com tilt (só com mouse)
   Todo estado ligado à rolagem é recalculado nos dois sentidos.
   ============================================================ */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var brl = function (v) { return "R$ " + Math.round(v).toLocaleString("pt-BR"); };

  /* ---------- 1. Frase da abertura ---------- */
  var title = document.querySelector(".h-title");
  var line1 = document.querySelector(".h-line-1");
  var line2Words = [].slice.call(document.querySelectorAll(".h-line-2 .w"));
  document.querySelectorAll(".h-line").forEach(function (line) {
    line.querySelectorAll(".w > span").forEach(function (s, i) { s.style.setProperty("--i", i); });
  });

  function heroScroll() {
    if (!title || reduce) { return; }
    var r = title.getBoundingClientRect();
    var p = clamp((window.innerHeight * 0.35 - r.top) / (window.innerHeight * 0.6), 0, 1);
    if (line1) {
      line1.style.opacity = String(1 - p * 1.4);
      line1.style.transform = "translateY(" + (-p * 40) + "px)";
    }
    line2Words.forEach(function (w, i) { w.style.transform = "translateY(" + (-p * i * 10) + "px)"; });
  }

  /* ---------- 2. Demonstração: teto do MEI ---------- */
  var demo = document.querySelector("[data-demo]");
  var stopScript = function () {};
  if (demo) {
    var LIMITS = { 2026: 81000, 2027: 110000 };
    var year = 2026;
    var months = new Array(12).fill(0);
    var taps = 0;
    var el = {
      total: demo.querySelector("[data-demo-total]"),
      pct: demo.querySelector("[data-demo-pct]"),
      limit: demo.querySelector("[data-demo-limit]"),
      meter: demo.querySelector("[data-demo-meter]"),
      status: demo.querySelector("[data-demo-status]"),
      bars: demo.querySelector("[data-demo-bars]"),
      line: demo.querySelector("[data-demo-line]")
    };
    var X0 = 22, X1 = 296, Y0 = 140, YL = 18; // eixo e linha do teto no viewBox 300x150
    var slot = (X1 - X0) / 12;

    // barras vazias (uma por mês)
    var svgNS = "http://www.w3.org/2000/svg";
    var rects = months.map(function (_, i) {
      var r = document.createElementNS(svgNS, "rect");
      r.setAttribute("class", "h-demo-bar");
      r.setAttribute("x", (X0 + i * slot + slot * 0.18).toFixed(1));
      r.setAttribute("width", (slot * 0.64).toFixed(1));
      r.setAttribute("rx", "2");
      r.setAttribute("y", Y0); r.setAttribute("height", "0");
      el.bars.appendChild(r);
      return r;
    });

    var animTotal = 0, rafTotal = 0;
    function countTo(target) {
      cancelAnimationFrame(rafTotal);
      var from = animTotal, t0 = performance.now();
      (function step(t) {
        var k = reduce ? 1 : clamp((t - t0) / 400, 0, 1);
        animTotal = from + (target - from) * (1 - Math.pow(1 - k, 3));
        el.total.textContent = brl(animTotal);
        if (k < 1) { rafTotal = requestAnimationFrame(step); }
      })(t0);
    }

    function render() {
      var limit = LIMITS[year];
      var total = months.reduce(function (a, b) { return a + b; }, 0);
      var pct = total / limit * 100;
      // escala: o teto fica sempre na linha tracejada; acima dele a barra passa do topo
      var perMonthMax = limit / 12;
      var scaleMonth = function (v) { return (Y0 - YL) * (v / (perMonthMax * 1.6)); };
      rects.forEach(function (r, i) {
        var h = Math.min(Y0 - 4, scaleMonth(months[i]));
        r.setAttribute("y", (Y0 - h).toFixed(1));
        r.setAttribute("height", h.toFixed(1));
      });
      // seta prateada = acumulado do ano (chega no teto quando total = limite)
      var acc = 0, pts = [X0 + "," + Y0];
      months.forEach(function (v, i) {
        acc += v;
        var y = Y0 - (Y0 - YL) * (acc / limit);
        pts.push((X0 + (i + 1) * slot).toFixed(1) + "," + Math.max(-20, y).toFixed(1));
      });
      var lastFilled = 0;
      months.forEach(function (v, i) { if (v > 0) { lastFilled = i + 1; } });
      el.line.setAttribute("points", pts.slice(0, Math.max(1, lastFilled + 1)).join(" "));

      countTo(total);
      el.pct.textContent = Math.round(pct) + "%";
      el.limit.textContent = "R$ " + (limit / 1000) + " mil";
      el.meter.style.width = Math.min(100, pct) + "%";

      var level, msg;
      if (total === 0) { level = ""; msg = "Toque em uma venda para simular o seu ano."; }
      else if (pct < 60) { level = "ok"; msg = "Tranquilo: ainda há bastante espaço dentro do limite."; }
      else if (pct < 85) { level = "medio"; msg = "Atenção: vale planejar os próximos meses para não estourar o teto."; }
      else if (pct <= 100) { level = "alto"; msg = "Perto do teto. É hora de conversar sobre a passagem para ME."; }
      else { level = "passou"; msg = "Passou do limite. Isso exige orientação para regularizar o enquadramento."; }
      demo.setAttribute("data-level", level);
      el.status.textContent = msg;
    }

    function add(value) {
      months[Math.min(11, Math.floor(taps / 2))] += value;
      taps += 1;
      render();
    }
    function reset() { months = new Array(12).fill(0); taps = 0; render(); }

    demo.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) { return; }
      stopScript();
      if (b.hasAttribute("data-add")) { if (taps >= 24) { reset(); } add(Number(b.getAttribute("data-add"))); }
      else if (b.hasAttribute("data-reset")) { reset(); }
      else if (b.hasAttribute("data-demo-year")) {
        year = Number(b.getAttribute("data-demo-year"));
        demo.querySelectorAll("[data-demo-year]").forEach(function (y) {
          var on = y === b; y.classList.toggle("is-on", on); y.setAttribute("aria-pressed", on ? "true" : "false");
        });
        render();
      }
    });

    render();

    // Roteiro: registra vendas sozinho ao abrir e para no primeiro toque do visitante
    if (!reduce) {
      var script = [2500, 800, 2500, 9000, 800, 2500, 2500, 800, 9000, 2500, 800, 2500, 9000, 2500, 800, 2500];
      var idx = 0, timer = setTimeout(function tick() {
        if (idx >= script.length) { return; }
        add(script[idx++]);
        timer = setTimeout(tick, 650);
      }, 2400);
      stopScript = function () { clearTimeout(timer); stopScript = function () {}; };
      demo.addEventListener("pointerdown", function () { stopScript(); }, { once: true });
    }
  }

  /* ---------- 3. Linha de rolagem ---------- */
  var trail = document.querySelector("[data-trail]");
  var rail = trail && trail.querySelector(".trail-rail");
  var nodes = trail ? [].slice.call(trail.querySelectorAll("[data-node]")) : [];

  function trailScroll() {
    if (!trail || !rail) { return; }
    var r = trail.getBoundingClientRect();
    var mark = window.innerHeight * 0.62;
    var p = clamp((mark - r.top) / r.height, 0, 1);
    rail.style.setProperty("--trail-p", p.toFixed(4));
    nodes.forEach(function (n) {
      n.classList.toggle("is-on", n.getBoundingClientRect().top + 7 < mark); // liga e desliga
    });
  }

  /* ---------- 4. Parallax da seção de fases ---------- */
  var evo = document.querySelector("[data-parallax]");
  var counters = evo ? [].slice.call(evo.querySelectorAll("[data-count]")) : [];
  function evoScroll() {
    if (!evo || reduce) { return; }
    var r = evo.getBoundingClientRect();
    var p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1);
    evo.style.setProperty("--evo-p", p.toFixed(4));
    // k: desenho e contagem terminam quando a seção chega ao meio da tela,
    // para nunca ficar parado mostrando um limite intermediário
    var k = clamp((p - 0.04) / 0.26, 0, 1);
    evo.style.setProperty("--evo-k", k.toFixed(4));
    counters.forEach(function (c) {
      var target = parseFloat(c.getAttribute("data-count"));
      var dec = Number(c.getAttribute("data-decimals") || 0);
      c.textContent = (target * k).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    });
  }

  /* ---------- 5. Curva final ---------- */
  var close = document.querySelector("[data-close]");
  var cPath = close && close.querySelector("[data-close-path]");
  var cDot = close && close.querySelector("[data-close-dot]");
  var cTarget = close && close.querySelector("[data-close-target]");
  var cLen = 0;

  function buildClose() {
    if (!close || !cPath || !cTarget) { return; }
    var cr = close.getBoundingClientRect();
    var br = cTarget.getBoundingClientRect();
    var railX = rail ? rail.getBoundingClientRect().left + 1.5 - cr.left : 24;
    var endX = br.left - cr.left - 18;
    var endY = br.top - cr.top + br.height / 2;
    var cornerY = Math.min(cr.height - 40, endY + 120);
    var rad = 34;
    var d;
    if (endX - railX < 80) {
      // tela estreita: a linha desce até a altura do botão e encosta nele pela esquerda
      endX = br.left - cr.left - 6;
      var stop = Math.max(railX + 4, endX - 14);
      d = "M" + railX + ",0 V" + (endY - rad) + " Q" + railX + "," + endY + " " + Math.min(stop, railX + rad) + "," + endY + " H" + stop;
      cDot.style.left = stop + "px"; cDot.style.top = endY + "px";
    } else {
      // a curva do L e a seta subindo na diagonal até o botão
      var midX = railX + (endX - railX) * 0.45;
      d = "M" + railX + ",0 V" + (cornerY - rad) + " Q" + railX + "," + cornerY + " " + (railX + rad) + "," + cornerY +
          " H" + midX + " L" + endX + "," + endY;
      cDot.style.left = endX + "px"; cDot.style.top = endY + "px";
    }
    cPath.setAttribute("d", d);
    cLen = cPath.getTotalLength();
    cPath.style.strokeDasharray = cLen + " " + cLen;
    closeScroll();
  }

  function closeScroll() {
    if (!close || !cPath || !cLen) { return; }
    var r = close.getBoundingClientRect();
    var p = reduce ? 1 : clamp((window.innerHeight * 0.85 - r.top) / (r.height * 0.75), 0, 1);
    cPath.style.strokeDashoffset = String(cLen * (1 - p));
    cDot.classList.toggle("is-on", p >= 0.98); // desliga ao subir
  }

  /* ---------- 6. Tilt ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    document.querySelectorAll(".trail .card, .tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Barras douradas dos passos acendem junto com o reveal ---------- */
  // (o main.js adiciona .is-visible; aqui só garantimos sem JS de reveal)

  /* ---------- Laço de rolagem ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) { return; }
    ticking = true;
    requestAnimationFrame(function () {
      heroScroll(); trailScroll(); evoScroll(); closeScroll();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { buildClose(); onScroll(); });
  window.addEventListener("load", function () { buildClose(); onScroll(); });
  buildClose();
  onScroll();
})();
