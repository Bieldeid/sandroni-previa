/* ============================================================
   SANDroni Contabilidade — Interações e integrações
   Configuração única de WhatsApp e CRM
   ============================================================ */

(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ============ CONFIGURAÇÃO (edite aqui) ============ */
  var CONFIG = {
    // Número do WhatsApp com DDI e DDD, apenas dígitos: 5511943624803
    whatsapp: "5511943624803",

    // Endpoint para futura integração com CRM / banco de dados.
    // Deixe vazio para desativar. Ex.: "https://b9de1d9f.example/form"
    crmEndpoint: "",

    // Mensagens padrão (fragmentos pré-preenchidos)
    msgPadrao: function () {
      return "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de falar com um contador.";
    },
    msgAbertura: function () {
      return "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de abrir uma empresa.";
    },
    msgTroca: function () {
      return "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de conversar sobre a troca de contador da minha empresa.";
    },
    msgOrcamento: function () {
      return "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de solicitar um orçamento.";
    },

    // Mensagem por serviço (usada nos cards e em formulários)
    mensagensServico: {
      abertura: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço de Abertura de Empresa.",
      troca: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço de Troca de Contador.",
      contabilidade: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço de Contabilidade Empresarial.",
      fiscal: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço Fiscal e Tributário.",
      dp: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço de Departamento Pessoal.",
      simples: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço de Simples Nacional.",
      regularizacao: "Olá! Preciso verificar a situação da minha empresa e gostaria de falar com um contador.",
      ir: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de saber mais sobre o serviço de Imposto de Renda.",
      geral: "Olá! Vim pelo site da Sandroni Contabilidade e gostaria de conhecer melhor os serviços do escritório."
    }
  };

  /* ============ Utilitários ============ */
  function waLink(mensagem) {
    var url = "https://wa.me/" + CONFIG.whatsapp;
    if (mensagem) { url += "?text=" + encodeURIComponent(mensagem); }
    return url;
  }

  function openWhatsApp(mensagem) {
    window.open(waLink(mensagem), "_blank", "noopener");
  }

  function lerParametroServico() {
    var match = (location.search || "").match(/servico=([a-zA-Z0-9_-]+)/);
    return match ? match[1] : "";
  }

  /* ============ Botões de WhatsApp ============ */
  function prepararBotoesWhatsApp() {
    var doc = document;

    // Botões com data-wa="mensagem" textContent direta
    doc.addEventListener("click", function (event) {
      var el = event.target.closest("[data-wa]");
      if (!el) { return; }
      event.preventDefault();
      openWhatsApp(el.getAttribute("data-wa"));
    });

    // Botões com data-servico -> mensagem do mapa CONFIG.mensagensServico
    doc.addEventListener("click", function (event) {
      var el = event.target.closest("[data-servico]");
      if (!el) { return; }
      event.preventDefault();
      var servico = el.getAttribute("data-servico");
      var msg = (CONFIG.mensagensServico && CONFIG.mensagensServico[servico]) || CONFIG.msgPadrao();
      openWhatsApp(msg);
    });

    // Botões com data-wa-target (abre página de abertura/troca)
    doc.addEventListener("click", function (event) {
      var el = event.target.closest("[data-wa-target='abertura']");
      if (el) { event.preventDefault(); openWhatsApp(CONFIG.msgAbertura()); return; }
      el = event.target.closest("[data-wa-target='troca']");
      if (el) { event.preventDefault(); openWhatsApp(CONFIG.msgTroca()); return; }
      el = event.target.closest("[data-wa-target='orcamento']");
      if (el) { event.preventDefault(); openWhatsApp(CONFIG.msgOrcamento()); return; }
    });

    // Links com href de WhatsApp (data-formacao) já usam waLink em runtime
    doc.querySelectorAll("a[data-wa-link]").forEach(function (anchor) {
      anchor.setAttribute("href", waLink(CONFIG.msgPadrao()));
    });
  }

  /* ============ Formulários (captura de leads) ============ */
  function validarLead(form) {
    var erros = [];
    var nome = form.querySelector("[name='nome']");
    var tel = form.querySelector("[name='telefone']");
    var email = form.querySelector("[name='email']");
    var cidade = form.querySelector("[name='cidade']");
    var atividade = form.querySelector("[name='atividade']");
    var fat = form.querySelector("[name='faturamento']");

    if (!nome || !nome.value.trim()) { erros.push("Informe seu nome."); }
    if (!tel || !tel.value.trim()) {
      erros.push("Informe seu WhatsApp.");
    } else {
      var dig = tel.value.replace(/\D/g, "");
      if (dig.length < 10 || dig.length > 11) { erros.push("Informe um WhatsApp válido com DDD (ex.: 11 91234-5678)."); }
    }
    if (!email || !email.value.trim()) {
      erros.push("Informe seu e-mail.");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      erros.push("Informe um e-mail válido.");
    }
    if (!cidade || !cidade.value.trim()) { erros.push("Informe sua cidade."); }
    if (!atividade || !atividade.value.trim()) { erros.push("Informe a atividade que pretende exercer."); }
    if (!fat || !fat.value) { erros.push("Selecione o faturamento mensal estimado."); }

    return erros.join(" ");
  }

  function mostrarErro(form, mensagem) {
    var aviso = form.querySelector(".form-error-msg");
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.className = "form-error-msg";
      aviso.setAttribute("role", "alert");
      aviso.setAttribute("aria-live", "assertive");
      aviso.style.cssText = "margin:0;color:#b91c1c;font-size:0.9rem;grid-column:1/-1";
      var wrap = form.querySelector(".form-wrap") || form;
      wrap.insertBefore(aviso, wrap.firstChild);
    }
    aviso.textContent = mensagem;
    aviso.hidden = false;
  }

  function limparErro(form) {
    var aviso = form.querySelector(".form-error-msg");
    if (aviso) { aviso.hidden = true; }
  }

  /** Monta a mensagem do formulário de contato e devolve o link wa.me com o texto codificado. */
  function montarMensagemContato(form) {
    function campo(name) {
      var el = form.querySelector("[name='" + name + "']");
      return el ? el.value.trim() : "";
    }
    var linhas = ["Olá! Gostaria de entrar em contato com a Sandroni Contabilidade.", ""];
    var nome = campo("nome"); if (nome) { linhas.push("Nome: " + nome); }
    var tel = campo("telefone"); if (tel) { linhas.push("Telefone: " + tel); }
    var email = campo("email"); if (email) { linhas.push("E-mail: " + email); }
    var empresa = campo("empresa"); if (empresa) { linhas.push("Empresa: " + empresa); }
    var cnpj = campo("cnpj"); if (cnpj) { linhas.push("CNPJ: " + cnpj); }
    var assunto = campo("assunto"); if (assunto) { linhas.push("Assunto: " + assunto); }
    var servico = campo("servico_interesse"); if (servico) { linhas.push("Serviço de interesse: " + servico); }
    var msg = campo("mensagem"); if (msg) { linhas.push("Mensagem: " + msg); }
    linhas.push("", "Aguardo retorno. Obrigado(a)!");
    return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(linhas.join("\n"));
  }

  function validarContato(form) {
    var erros = [];
    var nome = form.querySelector("[name='nome']");
    var tel = form.querySelector("[name='telefone']");
    var email = form.querySelector("[name='email']");
    var assunto = form.querySelector("[name='assunto']");
    var msg = form.querySelector("[name='mensagem']");
    if (!nome || !nome.value.trim()) { erros.push("Informe seu nome."); }
    if (!tel || !tel.value.trim()) {
      erros.push("Informe seu WhatsApp.");
    } else {
      var dig = tel.value.replace(/\D/g, "");
      if (dig.length < 10 || dig.length > 11) { erros.push("Informe um WhatsApp válido com DDD (ex.: 11 91234-5678)."); }
    }
    if (!email || !email.value.trim()) {
      erros.push("Informe seu e-mail.");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      erros.push("Informe um e-mail válido.");
    }
    if (!assunto || !assunto.value) { erros.push("Selecione o assunto."); }
    if (!msg || !msg.value.trim()) { erros.push("Informe sua mensagem."); }
    return erros.join(" ");
  }

  /** Monta a mensagem do formulário de cadastro (home) e devolve o link wa.me com o texto codificado. */
  function montarMensagemCadastro(form) {
    function campo(name) {
      var el = form.querySelector("[name='" + name + "']");
      return el ? el.value.trim() : "";
    }
    var linhas = [
      "Novo cadastro pelo site — Sandroni Contabilidade",
      "",
      "Nome: " + campo("nome"),
      "WhatsApp do cliente: " + campo("telefone"),
      "E-mail: " + campo("email"),
      "Cidade: " + campo("cidade"),
      "Atividade: " + campo("atividade"),
      "Faturamento mensal estimado: " + campo("faturamento")
    ];
    return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(linhas.join("\n"));
  }

  /* Formulário → WhatsApp: valida, monta a mensagem e abre a conversa no número oficial.
     A abertura do WhatsApp NÃO confirma recebimento de dados em nenhum sistema externo. */
  function enviarCadastroWhatsApp(form, submit) {
    var url = montarMensagemCadastro(form);
    var abrir = form.querySelector("[data-wa-abrir]");
    if (abrir) { abrir.href = url; }
    var janela = window.open(url, "_blank");
    if (janela) { janela.opener = null; }
    var painel = form.querySelector(".form-success");
    if (painel) { painel.classList.add("show"); }
    var wrap = form.querySelector(".form-wrap");
    if (wrap) { wrap.style.display = "none"; }
    if (submit) { submit.disabled = false; submit.textContent = submit.getAttribute("data-label") || submit.textContent; }
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function montarLead(form) {
    function val(name) {
      var field = form.querySelector("[name='" + name + "']");
      return field ? field.value.trim() : "";
    }

    var agora = new Date();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    var dataHora = agora.getFullYear() + "-" + pad(agora.getMonth() + 1) + "-" + pad(agora.getDate()) +
      " " + pad(agora.getHours()) + ":" + pad(agora.getMinutes());

    return {
      nome: val("nome"),
      telefone: val("telefone") || val("whatsapp"),
      email: val("email"),
      empresa: val("empresa"),
      cidade: val("cidade"),
      atividade: val("atividade"),
      faturamento: val("faturamento"),
      cnpj: val("cnpj"),
      assunto: val("assunto"),
      mensagem: val("mensagem"),
      servicoInteresse: val("servico_interesse"),
      origem: "site",
      dataHora: dataHora,
      paginaOrigem: location.pathname
    };
  }

  function enviarCRM(lead) {
    if (!CONFIG.crmEndpoint) { return Promise.resolve(false); }
    return fetch(CONFIG.crmEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      mode: "no-cors",
      body: JSON.stringify(lead)
    }).then(function () { return true; }).catch(function () { return false; });
  }

  function mostrarSucesso(form) {
    var wrap = form.querySelector(".form-wrap");
    var success = form.querySelector(".form-success");
    if (success) {
      var msg = success.querySelector("[data-wa-fallback]");
      if (msg) { msg.setAttribute("data-wa", CONFIG.msgPadrao()); }
      if (wrap) { wrap.style.display = "none"; }
      success.classList.add("show");
    }
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function prepararFormularios() {
    document.querySelectorAll("form[data-lead]").forEach(function (form) {
      var servico = form.getAttribute("data-lead");

      form.addEventListener("submit", function (event) {
        event.preventDefault();

        // Formulário de contato → WhatsApp: valida, monta a mensagem e abre a conversa.
        if (form.hasAttribute("data-wa-contato")) {
          limparErro(form);
          var errosC = validarContato(form);
          if (errosC) { mostrarErro(form, errosC); form.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
          var enviarC = form.querySelector("[type='submit']");
          if (enviarC) {
            if (!enviarC.getAttribute("data-label")) { enviarC.setAttribute("data-label", enviarC.textContent); }
            enviarC.disabled = true;
            enviarC.textContent = "Abrindo o WhatsApp...";
          }
          var urlC = montarMensagemContato(form);
          var abrirC = form.querySelector("[data-wa-abrir]");
          if (abrirC) { abrirC.href = urlC; }
          var janelaC = window.open(urlC, "_blank");
          if (janelaC) { janelaC.opener = null; }
          var painelC = form.querySelector(".form-success");
          if (painelC) { painelC.classList.add("show"); }
          var wrapC = form.querySelector(".form-wrap");
          if (wrapC) { wrapC.style.display = "none"; }
          if (enviarC) { enviarC.disabled = false; enviarC.textContent = enviarC.getAttribute("data-label") || enviarC.textContent; }
          form.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }

        // Formulário de cadastro (home) → WhatsApp: valida, monta a mensagem e abre a conversa.
        if (form.hasAttribute("data-wa-cadastro")) {
          limparErro(form);
          var erros = validarLead(form);
          if (erros) { mostrarErro(form, erros); form.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
          var enviar = form.querySelector("[type='submit']");
          if (enviar) {
            if (!enviar.getAttribute("data-label")) { enviar.setAttribute("data-label", enviar.textContent); }
            enviar.disabled = true;
            enviar.textContent = "Abrindo o WhatsApp...";
          }
          enviarCadastroWhatsApp(form, enviar);
          return;
        }

        var submit = form.querySelector("[type='submit']");
        if (submit) {
          submit.disabled = true;
          submit.textContent = "Enviando...";
        }

        var lead = montarLead(form);
        if (!lead.servicoInteresse) { lead.servicoInteresse = servico; }

        enviarCRM(lead).then(function () {
          if (submit) { submit.disabled = false; }
          mostrarSucesso(form);
        });

        // Registro de lead no console para debug
        if (window.console && console.info) {
          console.info("[Lead capturado]", lead);
        }
      });
    });
  }

  /* ============ Menu mobile ============ */
  function prepararMenu() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".nav-links");
    if (!toggle || !nav) { return; }
    var header = document.querySelector(".header");

    function setMenu(open) {
      nav.classList.toggle("open", open);
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    }

    toggle.addEventListener("click", function () {
      setMenu(!nav.classList.contains("open"));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });

    // Esc fecha o menu e devolve o foco ao botão
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    // Ao voltar para a largura de desktop, garante que o menu não fique "preso" aberto
    var desktop = window.matchMedia("(min-width: 1161px)");
    var onChange = function () { if (desktop.matches) { setMenu(false); } };
    if (desktop.addEventListener) { desktop.addEventListener("change", onChange); }
    else if (desktop.addListener) { desktop.addListener(onChange); }

    if (header) {
      var onScroll = function () {
        header.classList.toggle("scrolled", window.scrollY > 10);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  /* ============ Reveal on scroll ============ */
  function prepararReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) { return; }
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ============ FAQ acordeão ============ */
  function prepararFAQ() {
    document.querySelectorAll(".faq-item .faq-q").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = btn.closest(".faq-item");
        var open = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  /* ============ Filtro de conteúdos ============ */
  function prepararFiltro() {
    var bar = document.querySelector("[data-filter-bar]");
    if (!bar) { return; }
    var cards = document.querySelectorAll("[data-category]");

    bar.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-filter]");
      if (!btn) { return; }
      bar.querySelectorAll("[data-filter]").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var cat = btn.getAttribute("data-filter");
      cards.forEach(function (card) {
        var show = cat === "todos" || (card.getAttribute("data-category") || "").indexOf(cat) !== -1;
        card.style.display = show ? "" : "none";
      });
    });
  }

  /* ============ Anos no rodapé ============ */
  function prepararAno() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ============ Init ============ */
  function init() {
    prepararBotoesWhatsApp();
    prepararFormularios();
    prepararMenu();
    prepararReveal();
    prepararFAQ();
    prepararFiltro();
    prepararAno();

    // Se a página foi acessada com ?servico=..., pré-seleciona o assunto no formulário
    var servicoEsperado = lerParametroServico();
    if (servicoEsperado) {
      var campoServico = document.querySelector("[name='servico_interesse']");
      if (campoServico && !campoServico.value) {
        var labels = {
          abertura: "Abertura de empresa",
          troca: "Troca de contador",
          regularizacao: "Regularização de empresa",
          contabilidade: "Contabilidade empresarial",
          fiscal: "Fiscal e tributário",
          simples: "Simples Nacional",
          ir: "Imposto de Renda",
          dp: "Departamento pessoal"
        };
        campoServico.value = labels[servicoEsperado] || "Serviços de contabilidade";
      }
    }

    // Expõe utilidades para uso pontual em outras páginas
    window.SandroniWA = { link: waLink, open: openWhatsApp, config: CONFIG };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();