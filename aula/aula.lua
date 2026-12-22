-- Filtro usado só pela página de inscrição na aula ao vivo (aula/index.qmd), cópia do pdf.lua do mini-kit.
--
-- 1. Acrescenta <meta name="robots" content="noindex, nofollow"> ao <head>,
--    sem substituir o head.html do site (como o filtro da /mini-kit/).
-- 2. O campo endpoint_formulario do front matter é a URL do aplicativo da web
--    do Google Apps Script (o mesmo do ebook da Saline Astral, em
--    saline-astral/ebook/apps-script/registrar_contato.gs).
--    - Vazio: a página não mostra o formulário; fica só o bloco
--      #sem-formulario, com o download.
--    - Preenchido: fica o bloco #com-formulario, e a URL entra no atributo
--      data-endpoint do formulário (no lugar de __ENDPOINT__).

local endpoint = ""

local function escapar(s)
  return (s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

local function ler_campos(meta)
  endpoint = pandoc.utils.stringify(meta.endpoint_formulario or ""):gsub("^%s+", ""):gsub("%s+$", "")
  if endpoint ~= "" and not endpoint:match("^https?://") then
    error("aula: endpoint_formulario precisa começar com https://")
  end
  quarto.doc.include_text("in-header", '<meta name="robots" content="noindex, nofollow">')
end

local function trocar_blocos(div)
  if div.identifier == "com-formulario" then
    if endpoint == "" then return {} end
    return pandoc.walk_block(div, {
      RawBlock = function(raw)
        raw.text = raw.text:gsub("__ENDPOINT__", function() return escapar(endpoint) end)
        return raw
      end,
    })
  end
  if div.identifier == "sem-formulario" then
    if endpoint ~= "" then return {} end
    return div
  end
end

return {
  { Meta = ler_campos },
  { Div = trocar_blocos },
}
