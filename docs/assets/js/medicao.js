/* Medição do site e aviso de cookies (LGPD). Veja a seção "Medição e aviso
   de cookies" do README.

   De onde vêm os códigos:
   - window.orbitaMedicao = {ga4, clarity, tiktok}: escrito no <head> de cada
     página pelo filtro assets/lua/medicao.lua, a partir dos campos ga4_id e
     clarity_id (_quarto.yml) e tiktok_pixel_id (front matter das landings).
   - window.orbitaGoogleAds: só nas duas landings do Google Ads
     (assets/html/google-ads.html).
   Campo vazio: aquela ferramenta não carrega. Tudo vazio: nada acontece, sem
   aviso.

   Regras:
   - Nenhuma ferramenta carrega antes de "Aceitar". Com "Recusar", nada
     carrega e nada é enviado.
   - A escolha fica no localStorage (não é cookie), com a lista das
     ferramentas aceitas. O aviso volta só se a página usar uma ferramenta
     que a pessoa ainda não aceitou, ou se VERSAO mudar.
   - O link "Preferências de cookies" do rodapé reabre o aviso. Recusar
     depois de ter aceitado apaga os cookies das ferramentas e recarrega a
     página.
   - Eventos das landings (GA4 e TikTok): só depois do aceite. O que a pessoa
     fez antes de aceitar não é enviado depois.

   Contador de visitas (independente do aviso): uma única requisição por
   página aberta, para o Google Apps Script dos formulários
   (window.orbitaVisitasEndpoint, do campo visitas_endpoint do _quarto.yml),
   com só a página, a utm_source, a utm_campaign, o domínio de onde a pessoa
   veio e a hora. Sem cookie, sem identificador. Só conta no domínio do site
   (orbitaspace.com.br): a prévia local não grava nada na planilha.

   Etapa "abriu-formulario" (também independente do aviso): nas duas landings
   com formulário, quando a pessoa abre o formulário, uma única requisição
   por página aberta, igual à da visita, com tipo "etapa".

   Visitas do dono (P-0010, P-0011): abrir qualquer página com ?eu=<código>
   (o código está no LEIA.md do painel, no computador do dono) marca
   aquele navegador no localStorage (chave "orbita-interno", não é cookie e
   não guarda nada da pessoa). Daí em diante, a visita e a etapa daquele
   navegador saem com "interno": 1 e referencia "interno", e o painel conta à
   parte. ?eu=sair desfaz. O parâmetro sai da barra de endereço logo depois
   de lido e um aviso curto confirma.

   Aviso adiado nas landings com formulário (página com
   [data-formulario-painel]): o aviso não aparece ao carregar. Aparece quando
   a pessoa rola mais de 200 px ou clica fora do botão de baixar e do
   formulário. Com o formulário aberto, ele espera o download aparecer. Até
   lá nada carrega, como antes do aceite. Nessas landings o aviso fica por
   cima do topo, sem empurrar a página. As outras páginas não mudam. */
(function () {
  "use strict";

  // ------------------------------------------------- visitas do dono
  // Lido antes do contador. "referencia: interno" é o que o script dos
  // formulários já grava (coluna Referência), sem precisar mudar o script.
  var INTERNO = false;
  (function marcarInterno() {
    try {
      var q = new URLSearchParams(location.search), eu = q.get("eu"), aviso = "";
      if (eu === "os2pb67cirng") { localStorage.setItem("orbita-interno", "1"); aviso = "Este navegador agora conta como visita sua, fora da conta do painel."; }
      else if (eu === "sair") { localStorage.removeItem("orbita-interno"); aviso = "Este navegador voltou a contar como visita normal."; }
      if (eu !== null) {
        q.delete("eu");
        var resto = q.toString();
        history.replaceState(history.state, "", location.pathname + (resto ? "?" + resto : "") + location.hash);
      }
      INTERNO = localStorage.getItem("orbita-interno") === "1";
      if (aviso) {
        var mostrar = function () {
          var d = document.createElement("div");
          d.setAttribute("role", "status");
          d.textContent = aviso;
          d.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;max-width:90vw;" +
            "padding:12px 18px;border-radius:12px;background:#0d0c22;color:#f6f4f1;border:1px solid #ff6fb5;" +
            "font:500 14px/1.4 Montserrat,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)";
          document.body.appendChild(d);
          setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 5000);
        };
        if (document.body) mostrar(); else document.addEventListener("DOMContentLoaded", mostrar);
      }
    } catch (erro) {}
  })();

  // ------------------------------------------------- contador de visitas
  // Antes de qualquer verificação de consentimento. Nada aqui pode impedir o
  // resto da página: tudo fica dentro de try/catch e o envio não espera.
  (function contarVisita() {
    try {
      var url = window.orbitaVisitasEndpoint;
      if (!url || !window.fetch || window.orbitaVisitaContada) return;
      if (!/(^|\.)orbitaspace\.com\.br$/.test(location.hostname) && !window.orbitaVisitasTeste) return;
      window.orbitaVisitaContada = true;
      var q = new URLSearchParams(location.search);
      var referencia = "";
      try { referencia = document.referrer ? new URL(document.referrer).hostname : ""; } catch (erro) {}
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          tipo: "visita",
          pagina: location.pathname,
          origem: q.get("utm_source") || "",
          campanha: q.get("utm_campaign") || "",
          referencia: INTERNO ? "interno" : referencia,
          interno: INTERNO ? 1 : 0,
          quando: new Date().toISOString()
        })
      }).catch(function () {});
    } catch (erro) {}
  })();

  // ------------------------------------- etapa "abriu-formulario"
  // A landing avisa com o evento "orbita:formulario-aberto". Mesmos cuidados
  // do contador: só no domínio do site, uma vez por página aberta, sem
  // esperar resposta e sem nunca atrapalhar a página.
  var etapaEnviada = false;
  document.addEventListener("orbita:formulario-aberto", function () {
    try {
      var url = window.orbitaVisitasEndpoint;
      if (etapaEnviada || !url || !window.fetch) return;
      if (!/(^|\.)orbitaspace\.com\.br$/.test(location.hostname) && !window.orbitaVisitasTeste) return;
      etapaEnviada = true;
      var q = new URLSearchParams(location.search);
      var referencia = "";
      try { referencia = document.referrer ? new URL(document.referrer).hostname : ""; } catch (erro) {}
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          tipo: "etapa",
          etapa: "abriu-formulario",
          pagina: location.pathname,
          origem: q.get("utm_source") || "",
          campanha: q.get("utm_campaign") || "",
          referencia: INTERNO ? "interno" : referencia,
          interno: INTERNO ? 1 : 0,
          quando: new Date().toISOString()
        })
      }).catch(function () {});
    } catch (erro) {}
  });

  var VERSAO = 1;
  var CHAVE = "orbita-consentimento";
  var cfg = window.orbitaMedicao || {};
  var ids = {
    ads: window.orbitaGoogleAds || "",
    ga4: cfg.ga4 || "",
    clarity: cfg.clarity || "",
    tiktok: cfg.tiktok || ""
  };
  var ferramentas = ["ads", "ga4", "clarity", "tiktok"].filter(function (f) { return ids[f]; });
  if (!ferramentas.length) return;

  var ativo = false;
  var memoria = null; // escolha, quando o localStorage não está disponível

  // ---------------------------------------------------------------- textos
  var lingua = (document.documentElement.lang || "pt").slice(0, 2);
  if (lingua !== "es" && lingua !== "en") lingua = "pt";
  // Texto único em todas as páginas; a lista das ferramentas fica na seção
  // "Cookies e medição" da Política de Privacidade (o link do aviso).
  var TEXTOS = {
    pt: { antes: "Este site usa cookies. Saiba mais na ", link: "Política de Privacidade", depois: ".",
          aceitar: "Aceitar", recusar: "Recusar", rotulo: "Aviso de cookies" },
    es: { antes: "Este sitio usa cookies. Más información en la ", link: "Política de Privacidad", depois: ".",
          aceitar: "Aceptar", recusar: "Rechazar", rotulo: "Aviso de cookies" },
    en: { antes: "This site uses cookies. Learn more in the ", link: "Privacy Policy", depois: ".",
          aceitar: "Accept", recusar: "Decline", rotulo: "Cookie notice" }
  };
  var T = TEXTOS[lingua];

  // --------------------------------------------------------------- escolha
  function lerEscolha() {
    try {
      var r = JSON.parse(localStorage.getItem(CHAVE));
      return r && r.versao === VERSAO ? r : null;
    } catch (erro) { return memoria; }
  }

  function guardarEscolha(escolha) {
    var anterior = lerEscolha();
    var aceitas = escolha === "aceito"
      ? ferramentas.concat(anterior && anterior.escolha === "aceito" ? anterior.ferramentas || [] : [])
          .filter(function (f, i, a) { return a.indexOf(f) === i; })
      : [];
    var r = { versao: VERSAO, escolha: escolha, ferramentas: aceitas, data: new Date().toISOString() };
    memoria = r;
    try { localStorage.setItem(CHAVE, JSON.stringify(r)); } catch (erro) {}
  }

  function precisaPerguntar(r) {
    if (!r) return true;
    if (r.escolha === "recusado") return false;
    return ferramentas.some(function (f) { return (r.ferramentas || []).indexOf(f) === -1; });
  }

  // ---------------------------------------------------------- ferramentas
  function script(src) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function carregar() {
    if (ativo) return;
    ativo = true;
    window.orbitaMedicaoAtiva = true;
    if (ids.ads || ids.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      script("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ids.ads || ids.ga4));
      if (ids.ads) window.gtag("config", ids.ads);
      if (ids.ga4) window.gtag("config", ids.ga4);
    }
    if (ids.clarity) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      script("https://www.clarity.ms/tag/" + encodeURIComponent(ids.clarity));
    }
    if (ids.tiktok) carregarTikTok(ids.tiktok);
  }

  // Código base do pixel do TikTok (fila "ttq" + events.js), com o pageview
  // automático. Nada de correspondência avançada: nenhum dado pessoal vai.
  function carregarTikTok(id) {
    var ttq = window.ttq = window.ttq || [];
    window.TiktokAnalyticsObject = "ttq";
    ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias",
                   "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
    ttq.setAndDefer = function (alvo, metodo) {
      alvo[metodo] = function () { alvo.push([metodo].concat(Array.prototype.slice.call(arguments, 0))); };
    };
    for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.instance = function (t) {
      for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]);
      return e;
    };
    ttq.load = function (e, n) {
      var r = "https://analytics.tiktok.com/i18n/pixel/events.js";
      ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r;
      ttq._t = ttq._t || {}; ttq._t[e] = +new Date();
      ttq._o = ttq._o || {}; ttq._o[e] = n || {};
      script(r + "?sdkid=" + encodeURIComponent(e) + "&lib=ttq");
    };
    ttq.load(id);
    ttq.page();
  }

  // Recusar depois de aceitar: desliga as ferramentas já carregadas (para
  // não regravarem cookies ao fechar a página), apaga os cookies delas neste
  // domínio (e nos domínios-pai) e recarrega a página sem elas. Com a recusa
  // guardada, os cookies são apagados de novo a cada página aberta.
  function desligar() {
    ativo = false;
    window.orbitaMedicaoAtiva = false;
    if (ids.ads) window["ga-disable-" + ids.ads] = true;
    if (ids.ga4) window["ga-disable-" + ids.ga4] = true;
    try { if (window.clarity) window.clarity("consent", false); } catch (erro) {}
    try { if (window.ttq) { window.ttq.revokeConsent(); window.ttq.disableCookie(); } } catch (erro) {}
  }

  var COOKIES = /^(_ga|_ga_.+|_gid|_gat.*|_gcl_.+|_clck|_clsk|_ttp|_tt_enable_cookie|ttcsid.*)$/;
  function apagarCookies() {
    var partes = location.hostname.split(".");
    var dominios = [""];
    for (var i = 0; i < partes.length - 1; i++) dominios.push("; domain=." + partes.slice(i).join("."));
    document.cookie.split(";").forEach(function (c) {
      var nome = c.split("=")[0].trim();
      if (!COOKIES.test(nome)) return;
      dominios.forEach(function (d) {
        document.cookie = nome + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
      });
    });
  }

  // ----------------------------------------------------------------- aviso
  var ESTILO =
    "#aviso-cookies{position:fixed!important;left:0;right:0;top:0!important;bottom:auto!important;" +
    "z-index:2000;background:#f6f4f1;border-bottom:1px solid #cacfee;" +
    "box-shadow:0 4px 16px rgba(26,26,46,.08);color:#1a1a2e;" +
    "font-family:Montserrat,system-ui,sans-serif;font-size:15px;line-height:1.5}" +
    ".aviso-cookies-dentro{max-width:1140px;margin:0 auto;padding:.8rem 1.25rem;display:flex;" +
    "align-items:center;gap:.6rem 1.25rem;flex-wrap:wrap}" +
    "#aviso-cookies p{margin:0;flex:1 1 360px;color:#1a1a2e!important;font:inherit}" +
    "#aviso-cookies a{color:#3473C0!important;text-decoration:underline!important;font:inherit;" +
    "border:0!important;background:none!important}" +
    ".aviso-cookies-botoes{display:flex;gap:.6rem;flex:0 0 auto}" +
    "#aviso-cookies button{font:inherit;font-weight:600;min-height:44px;min-width:7.5rem;" +
    "padding:.45rem 1.1rem;border-radius:.4rem;border:1px solid #1a1a2e;background:#1a1a2e;" +
    "color:#fff;cursor:pointer}" +
    "#aviso-cookies button:hover,#aviso-cookies button:focus-visible{background:#3473C0;" +
    "border-color:#3473C0;outline:2px solid #3473C0;outline-offset:2px}" +
    "@media (max-width:600px){#aviso-cookies{font-size:14px;line-height:1.45}" +
    ".aviso-cookies-dentro{padding:.6rem .8rem .7rem;gap:.5rem}" +
    ".aviso-cookies-botoes{width:100%}#aviso-cookies button{flex:1 1 0;min-height:42px}}";

  var aviso = null;
  var observador = null;
  var anterior = null; // estilos de antes do aviso, para devolver
  var alturaAplicada = 0;

  function escapar(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // Nas landings com formulário o aviso fica por cima do topo, fixo, sem
  // padding e sem mexer no menu nem na rolagem: nada é empurrado.
  var sobreposto = !!document.querySelector("[data-formulario-painel]");

  function mostrarAviso() {
    pararGatilhos();
    if (aviso) return;
    if (!document.getElementById("aviso-cookies-estilo")) {
      var st = document.createElement("style");
      st.id = "aviso-cookies-estilo";
      st.textContent = ESTILO;
      document.head.appendChild(st);
    }
    aviso = document.createElement("div");
    aviso.className = "aviso-cookies";
    aviso.id = "aviso-cookies"; // id: as regras do aviso valem mais que as de cada página
    aviso.setAttribute("role", "region");
    aviso.setAttribute("aria-label", T.rotulo);
    aviso.innerHTML =
      '<div class="aviso-cookies-dentro"><p>' + escapar(T.antes) +
      '<a href="/privacidade/#cookies">' + escapar(T.link) + '</a>' + escapar(T.depois) + '</p>' +
      '<div class="aviso-cookies-botoes">' +
      '<button type="button" data-escolha="recusado">' + escapar(T.recusar) + '</button>' +
      '<button type="button" data-escolha="aceito">' + escapar(T.aceitar) + '</button></div></div>';
    aviso.addEventListener("click", function (evento) {
      var b = evento.target.closest("button[data-escolha]");
      if (b) escolher(b.getAttribute("data-escolha"));
    });
    document.body.insertBefore(aviso, document.body.firstChild);
    // O aviso fica fixo no topo, por cima de tudo. Para não cobrir nada:
    // - a página desce a altura do aviso (padding-top no <html>: o do <body>
    //   o Quarto regrava a cada vez que o menu aparece ou some);
    // - o menu fixo do Quarto desce junto (top do header);
    // - links para âncoras (#baixar) param abaixo do aviso (scroll-padding).
    // Tudo acompanha a altura real do aviso, que muda quando a fonte carrega
    // ou a tela gira. Se a página já estava rolada (aviso reaberto pelo
    // rodapé), a rolagem compensa, para o que está na tela não pular.
    var raiz = document.documentElement;
    var cabecalho = document.querySelector("header.fixed-top");
    anterior = { padding: raiz.style.paddingTop, rolagem: raiz.style.scrollPaddingTop,
                 topo: cabecalho ? cabecalho.style.top : "", cabecalho: cabecalho };
    alturaAplicada = 0;
    if (sobreposto) return;
    var ajustar = function () {
      if (!aviso) return;
      var h = aviso.offsetHeight;
      if (h === alturaAplicada) return;
      var diferenca = h - alturaAplicada;
      alturaAplicada = h;
      raiz.style.paddingTop = h + "px";
      raiz.style.scrollPaddingTop = h + "px";
      if (cabecalho) cabecalho.style.top = h + "px";
      if (window.scrollY > 0) window.scrollBy({ top: diferenca, behavior: "instant" });
    };
    ajustar();
    if (window.ResizeObserver) { observador = new ResizeObserver(ajustar); observador.observe(aviso); }
    else window.addEventListener("load", ajustar);
  }

  function esconderAviso() {
    if (!aviso) return;
    if (observador) { observador.disconnect(); observador = null; }
    aviso.remove();
    aviso = null;
    var raiz = document.documentElement;
    raiz.style.paddingTop = anterior.padding;
    raiz.style.scrollPaddingTop = anterior.rolagem;
    if (anterior.cabecalho) anterior.cabecalho.style.top = anterior.topo;
    if (window.scrollY > 0 && alturaAplicada) window.scrollBy({ top: -alturaAplicada, behavior: "instant" });
    alturaAplicada = 0;
  }

  function escolher(escolha) {
    var anterior = lerEscolha();
    guardarEscolha(escolha);
    esconderAviso();
    if (escolha === "aceito") { carregar(); return; }
    if (ativo || (anterior && anterior.escolha === "aceito")) {
      desligar();
      apagarCookies();
      location.reload();
    }
  }

  // ------------------------------------- aviso adiado (landings com formulário)
  var esperando = false;        // esperando o gatilho
  var pendente = false;         // houve gatilho com o formulário aberto
  var formularioAberto = false;

  function gatilho() {
    if (!esperando) return;
    if (formularioAberto) { pendente = true; return; }
    mostrarAviso();
  }
  function aoRolar() { if (window.scrollY > 200) gatilho(); }
  function aoClicar(evento) {
    var alvo = evento.target;
    if (!alvo || !alvo.closest) return;
    if (alvo.closest("[data-abre-formulario], [data-formulario-painel], #aviso-cookies, .abrir-preferencias-cookies")) return;
    gatilho();
  }
  function esperarGatilho() {
    esperando = true;
    window.addEventListener("scroll", aoRolar, { passive: true });
    document.addEventListener("click", aoClicar, true);
  }
  function pararGatilhos() {
    if (!esperando) return;
    esperando = false;
    pendente = false;
    window.removeEventListener("scroll", aoRolar);
    document.removeEventListener("click", aoClicar, true);
  }
  document.addEventListener("orbita:formulario-aberto", function () { formularioAberto = true; });
  document.addEventListener("orbita:formulario-fechado", function () {
    formularioAberto = false;
    if (pendente) gatilho();
  });
  // Toque no botão antes de este script carregar (o botão da landing já
  // funciona enquanto a página carrega): a landing guardou o aviso em
  // window.orbitaFormularioAberto, e ele é repetido aqui.
  if (window.orbitaFormularioAberto) document.dispatchEvent(new CustomEvent("orbita:formulario-aberto"));

  // ------------------------------------------------------ eventos (GA4)
  function enviar(nome, params) {
    if (!ativo) return;
    var p = params || {};
    if (ids.ga4 && window.gtag) {
      p.send_to = ids.ga4;
      window.gtag("event", nome, p);
    }
  }

  function eventosDaLanding() {
    var form = document.querySelector("form[data-medicao-landing]");
    if (!form) return;
    var landing = form.getAttribute("data-medicao-landing");
    var feitos = {};
    function umaVez(nome, params) {
      if (!ativo || feitos[nome]) return;
      feitos[nome] = true;
      params = params || {};
      params.landing = landing;
      enviar(nome, params);
    }

    document.addEventListener("click", function (evento) {
      var alvo = evento.target.closest ? evento.target : null;
      if (!alvo) return;
      if (alvo.closest('[data-medicao="cta-topo"]')) {
        enviar("clique_cta_topo", { landing: landing });
      }
      var previa = alvo.closest('a.lightbox[data-gallery="previa"]');
      if (previa) {
        var todas = [].slice.call(document.querySelectorAll('a.lightbox[data-gallery="previa"]'));
        enviar("abriu_previa", { landing: landing, pagina: todas.indexOf(previa) + 1 });
      }
      var baixar = alvo.closest('a[data-medicao="download"]');
      if (baixar) {
        var arquivo = decodeURIComponent(baixar.pathname.split("/").pop());
        enviar("download_arquivo", { landing: landing, arquivo: arquivo, transport_type: "beacon" });
      }
    }, true);

    function rolagem() {
      var total = document.documentElement.scrollHeight;
      if (!total) return;
      var visto = (window.scrollY + window.innerHeight) / total;
      if (visto >= 0.5) umaVez("rolou_50");
      if (visto >= 0.75) umaVez("rolou_75");
    }
    window.addEventListener("scroll", rolagem, { passive: true });

    form.addEventListener("focusin", function (evento) {
      var campo = evento.target;
      if (!campo.matches("input, textarea, select") || campo.getAttribute("tabindex") === "-1") return;
      umaVez("formulario_iniciado");
      if (campo.name === "whatsapp") umaVez("campo_whatsapp_focado");
    });

    // A landing avisa quando o download aparece depois de um envio válido.
    document.addEventListener("orbita:formulario-enviado", function () {
      if (!ativo) return;
      enviar("formulario_enviado", { landing: landing, transport_type: "beacon" });
      if (ids.tiktok && window.ttq) window.ttq.track("Lead");
    });
  }

  // ------------------------------------------------------------- início
  function iniciar() {
    document.querySelectorAll(".preferencias-cookies").forEach(function (el) { el.hidden = false; });
    document.addEventListener("click", function (evento) {
      var link = evento.target.closest && evento.target.closest(".abrir-preferencias-cookies");
      if (!link) return;
      evento.preventDefault();
      mostrarAviso();
    });
    eventosDaLanding();
    var r = lerEscolha();
    if (precisaPerguntar(r)) {
      if (document.querySelector("[data-formulario-painel]")) esperarGatilho();
      else mostrarAviso();
    }
    else if (r.escolha === "aceito") carregar();
    else apagarCookies();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
