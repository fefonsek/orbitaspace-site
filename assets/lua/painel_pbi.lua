-- Shortcode {{< painel-pbi titulo="..." botao="..." >}}: painel do Power BI
-- publicado na web ("Publicar na Web").
--
-- O link fica num lugar só: uma chave do _quarto.yml. Sem chave="...", usa
-- painel-pbi (o Radar); com chave="painel-pbi-cestaria", o painel de turnover.
--   chave:  nome da chave do _quarto.yml com o link (padrão: painel-pbi)
-- No computador, mostra o painel num iframe; no celular (até 600 px), troca
-- o iframe por um botão que abre o painel em tela cheia numa nova aba.
--   titulo: nome do iframe lido por leitores de tela
--   botao:  texto do botão do celular
--
-- Com imagem="...", o painel só carrega no clique (usado na landing de
-- People Analytics): aparece a imagem do painel com o botão, e o iframe só é
-- inserido quando a pessoa clica (script em assets/html/idiomas.html). Sem
-- JavaScript, e no celular, o clique abre o painel numa nova aba.
--   imagem:      imagem do painel (1600 x 900), relativa à página
--   imagem-mini: versão leve da imagem (640 x 360), usada no celular
--   alt:         texto alternativo da imagem
--   nota:        linha curta embaixo da imagem (o aviso de que o Power BI
--                carrega no clique); some junto com a imagem quando o painel entra
--
-- Aviso de carregamento: o Power BI leva de 5 a 10 s para aparecer, e nesse
-- tempo a caixa fica branca. O shortcode põe na página, junto de cada
-- painel, um estilo e um script que mostram "Carregando o painel..." no meio da caixa,
-- na língua da página, e tiram o aviso 4 s depois do evento load do iframe
-- (o load chega antes de o Power BI pintar, e a página não consegue saber
-- quando ele termina de pintar, porque o iframe é de outro domínio). Se o
-- load não chegar, o aviso sai sozinho em 30 s. O aviso não bloqueia o
-- clique no painel. Fica tudo aqui, e não em orbita.scss ou idiomas.html,
-- para mudar só as páginas que têm painel.

local CARREGANDO = {
  pt = "Carregando o painel…",
  es = "Cargando el tablero…",
  en = "Loading the dashboard…",
}

local AVISO = [[
<style>
.painel-pbi-carregando {
  position: absolute; left: 50%; top: 36%; transform: translate(-50%, -50%);
  z-index: 2; pointer-events: none;
  display: inline-flex; align-items: center; gap: 0.6rem;
  padding: 0.55rem 1.1rem; border-radius: 999px;
  background: rgba(26, 26, 46, 0.88); color: #f6f4f1;
  font-size: 0.9rem; letter-spacing: 0.01em; white-space: nowrap;
  transition: opacity 0.4s ease;
}
.painel-pbi-carregando::before {
  content: ""; width: 0.5rem; height: 0.5rem; border-radius: 50%;
  background: #cacfee; animation: painel-pbi-pulso 1.4s ease-in-out infinite;
}
.painel-pbi-carregando.saindo { opacity: 0; }
@keyframes painel-pbi-pulso { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) { .painel-pbi-carregando::before { animation: none; } }
</style>
<script>
window.orbitaPainelCarregando = window.orbitaPainelCarregando || function (iframe, caixa, texto) {
  if (!iframe || !caixa || !texto || caixa.querySelector(".painel-pbi-carregando")) return;
  var aviso = document.createElement("div");
  aviso.className = "painel-pbi-carregando";
  aviso.setAttribute("role", "status");
  aviso.textContent = texto;
  caixa.appendChild(aviso);
  var tirar = function () {
    aviso.classList.add("saindo");
    setTimeout(function () { aviso.remove(); }, 450);
  };
  iframe.addEventListener("load", function () { setTimeout(tirar, 4000); }, { once: true });
  setTimeout(tirar, 30000);
};
</script>
]]

-- Script de cada bloco: no painel direto, liga o aviso ao iframe da caixa;
-- no painel com imagem, espera o clique (o script de idiomas.html troca a
-- imagem pelo iframe no mesmo clique) e liga o aviso ao iframe novo.
local LIGAR_DIRETO = [[
<script>(function () {
  var caixa = document.currentScript.previousElementSibling.previousElementSibling;
  window.orbitaPainelCarregando(caixa.querySelector("iframe"), caixa, caixa.getAttribute("data-carregando"));
})();</script>]]

local LIGAR_CLIQUE = [[
<script>(function () {
  var bloco = document.currentScript.previousElementSibling;
  var src = bloco.getAttribute("data-src"), texto = bloco.getAttribute("data-carregando");
  bloco.querySelector(".painel-pbi-capa").addEventListener("click", function () {
    setTimeout(function () {
      var molduras = document.querySelectorAll(".painel-pbi");
      for (var i = 0; i < molduras.length; i++) {
        var iframe = molduras[i].querySelector("iframe");
        if (iframe && iframe.getAttribute("src") === src) window.orbitaPainelCarregando(iframe, molduras[i], texto);
      }
    }, 0);
  });
})();</script>]]

local function idioma()
  local entrada = quarto.doc.input_file:gsub("\\", "/")
  local raiz = quarto.project.directory:gsub("\\", "/")
  local primeiro = entrada:sub(#raiz + 2):match("^([^/]+)/")
  if primeiro == "es" or primeiro == "en" then
    return primeiro
  end
  return "pt"
end

local function escapar(texto)
  return (texto:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

local function texto(kwargs, chave)
  return escapar(pandoc.utils.stringify(kwargs[chave] or ""))
end

return {
  ["painel-pbi"] = function(_args, kwargs, meta)
    local chave = pandoc.utils.stringify(kwargs["chave"] or "")
    if chave == "" then
      chave = "painel-pbi"
    end
    local url = escapar(pandoc.utils.stringify(meta[chave] or ""))
    if url == "" then
      error("painel-pbi: falta o link na chave " .. chave .. " do _quarto.yml")
    end
    local titulo = texto(kwargs, "titulo")
    local botao = texto(kwargs, "botao")
    local imagem = texto(kwargs, "imagem")
    local carregando = escapar(CARREGANDO[idioma()])
    -- O estilo e a função vão em cada painel (o Quarto pode rodar o
    -- shortcode mais de uma vez por página, então não dá para marcar "já
    -- pus"); a função não se redefine, e o estilo repetido não muda nada.
    local inicio = AVISO
    if imagem ~= "" then
      local mini = texto(kwargs, "imagem-mini")
      if mini == "" then
        mini = imagem
      end
      local nota = texto(kwargs, "nota")
      if nota ~= "" then
        nota = '<p class="painel-pbi-nota">' .. nota .. "</p>\n"
      end
      return pandoc.RawBlock("html", inicio .. string.format(
        '<div class="painel-pbi-clique" data-src="%s" data-titulo="%s" data-carregando="%s">\n'
          .. '<a class="painel-pbi-capa" href="%s" target="_blank" rel="noopener">'
          .. '<img src="%s" srcset="%s 640w, %s 1600w" sizes="(max-width: 600px) 100vw, 800px"'
          .. ' alt="%s" width="1600" height="900" loading="lazy">'
          .. '<span class="btn btn-primary painel-pbi-abrir">%s</span></a>\n'
          .. "%s</div>",
        url, titulo, carregando, url, mini, mini, imagem, texto(kwargs, "alt"), botao, nota) .. LIGAR_CLIQUE)
    end
    return pandoc.RawBlock("html", inicio .. string.format(
      '<div class="painel-pbi so-computador" data-carregando="%s">\n'
        .. '<iframe src="%s" title="%s" loading="lazy" allowfullscreen></iframe>\n'
        .. "</div>\n"
        .. '<p class="painel-pbi-botao so-celular">'
        .. '<a class="btn btn-primary" href="%s" target="_blank" rel="noopener">%s</a></p>',
      carregando, url, titulo, url, botao) .. LIGAR_DIRETO)
  end,
}
