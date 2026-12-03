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
     fez antes de aceitar não é enviado depois. */
(function () {
  "use strict";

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
  var NOMES = {
    pt: { ads: "Google Ads", ga4: "Google Analytics", clarity: "Microsoft Clarity", tiktok: "pixel do TikTok" },
    es: { ads: "Google Ads", ga4: "Google Analytics", clarity: "Microsoft Clarity", tiktok: "píxel de TikTok" },
    en: { ads: "Google Ads", ga4: "Google Analytics", clarity: "Microsoft Clarity", tiktok: "TikTok pixel" }
  };
  var TEXTOS = {
    pt: { e: " e ", frase: "Este site usa cookies para medir as visitas ({lista}). Se você recusar, nenhuma dessas ferramentas é carregada.",
          politica: "Política de Privacidade", aceitar: "Aceitar", recusar: "Recusar", rotulo: "Aviso de cookies" },
    es: { e: " y ", frase: "Este sitio usa cookies para medir las visitas ({lista}). Si las rechazas, no se carga ninguna de estas herramientas.",
          politica: "Política de privacidad (en portugués)", aceitar: "Aceptar", recusar: "Rechazar", rotulo: "Aviso de cookies" },
    en: { e: " and ", frase: "This site uses cookies to measure visits ({lista}). If you decline, none of these tools is loaded.",
          politica: "Privacy policy (in Portuguese)", aceitar: "Accept", recusar: "Decline", rotulo: "Cookie notice" }
  };
  var T = TEXTOS[lingua];

  function lista() {
    var n = ferramentas.map(function (f) { return NOMES[lingua][f]; });
    return n.length > 1 ? n.slice(0, -1).join(", ") + T.e + n[n.length - 1] : n[0];
  }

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
    ".aviso-cookies{position:fixed;left:0;right:0;bottom:0;z-index:1090;background:#f6f4f1;" +
    "border-top:1px solid #cacfee;box-shadow:0 -4px 16px rgba(26,26,46,.08);color:#1a1a2e;" +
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
    "@media (max-width:600px){.aviso-cookies{font-size:14px;line-height:1.45}" +
    ".aviso-cookies-dentro{padding:.6rem .8rem .7rem;gap:.5rem}" +
    ".aviso-cookies-botoes{width:100%}#aviso-cookies button{flex:1 1 0;min-height:42px}}";

  var aviso = null;
  var folgaAnterior = "";
  var observador = null;

  function escapar(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function mostrarAviso() {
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
      '<div class="aviso-cookies-dentro"><p>' + escapar(T.frase.replace("{lista}", lista())) +
      ' <a href="/privacidade/#cookies">' + escapar(T.politica) + '</a></p>' +
      '<div class="aviso-cookies-botoes">' +
      '<button type="button" data-escolha="recusado">' + escapar(T.recusar) + '</button>' +
      '<button type="button" data-escolha="aceito">' + escapar(T.aceitar) + '</button></div></div>';
    aviso.addEventListener("click", function (evento) {
      var b = evento.target.closest("button[data-escolha]");
      if (b) escolher(b.getAttribute("data-escolha"));
    });
    document.body.appendChild(aviso);
    // Espaço no fim da página do tamanho do aviso: nada fica escondido
    // embaixo dele. Acompanha a altura do aviso (que muda quando a fonte
    // carrega ou a tela gira).
    folgaAnterior = document.body.style.paddingBottom;
    var ajustar = function () { if (aviso) document.body.style.paddingBottom = aviso.offsetHeight + "px"; };
    ajustar();
    if (window.ResizeObserver) { observador = new ResizeObserver(ajustar); observador.observe(aviso); }
  }

  function esconderAviso() {
    if (!aviso) return;
    if (observador) { observador.disconnect(); observador = null; }
    aviso.remove();
    aviso = null;
    document.body.style.paddingBottom = folgaAnterior;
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
    if (precisaPerguntar(r)) mostrarAviso();
    else if (r.escolha === "aceito") carregar();
    else apagarCookies();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
