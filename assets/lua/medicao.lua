-- Medição e aviso de cookies: escreve no <head> de cada página HTML os
-- códigos das ferramentas e o script assets/js/medicao.js (que mostra o
-- aviso e só carrega as ferramentas depois de "Aceitar").
--
-- Campos (vazios por padrão; campo vazio = a ferramenta não carrega):
--   ga4_id           _quarto.yml, todas as páginas (ex.: "G-ABC123DEF4")
--   clarity_id       _quarto.yml, todas as páginas (ex.: "abcd1234ef")
--   tiktok_pixel_id  front matter de cada landing com anúncio no TikTok
--                    (saline-astral/ebook e mini-kit/pdf), um pixel por página
--   visitas_endpoint _quarto.yml: URL do Google Apps Script que conta as
--                    visitas (window.orbitaVisitasEndpoint). O valor vem do
--                    _quarto.yml, e não do assets/html/head.html, porque um
--                    arquivo incluído não lê campos do Quarto.
-- A tag do Google Ads das duas landings do Google fica em
-- assets/html/google-ads.html. Veja "Medição e aviso de cookies" no README.

local function campo(meta, nome)
  local v = meta[nome]
  if v == nil then return "" end
  return (pandoc.utils.stringify(v):gsub("^%s+", ""):gsub("%s+$", ""))
end

local FORMATOS = {
  ga4_id = { "^G%-%w+$", "como \"G-ABC123DEF4\"" },
  clarity_id = { "^%w+$", "só letras e números" },
  tiktok_pixel_id = { "^%w+$", "só letras e números" },
}

function Meta(meta)
  if not quarto.doc.is_format("html") then return nil end
  local valores = {}
  for _, nome in ipairs({ "ga4_id", "clarity_id", "tiktok_pixel_id" }) do
    local v = campo(meta, nome)
    if v ~= "" and not v:match(FORMATOS[nome][1]) then
      error("medicao: o campo " .. nome .. " precisa ser " .. FORMATOS[nome][2] .. " (veio \"" .. v .. "\")")
    end
    valores[nome] = v
  end
  local visitas = campo(meta, "visitas_endpoint")
  if visitas ~= "" and not visitas:match('^https://[^"<>%s]+$') then
    error("medicao: o campo visitas_endpoint precisa ser uma URL https:// (veio \"" .. visitas .. "\")")
  end
  quarto.doc.include_text("in-header",
    '<script>window.orbitaMedicao = {ga4: "' .. valores.ga4_id .. '", clarity: "' .. valores.clarity_id ..
    '", tiktok: "' .. valores.tiktok_pixel_id .. '"};\n' ..
    'window.orbitaVisitasEndpoint = "' .. visitas .. '";</script>\n' ..
    '<script src="/assets/js/medicao.js" defer></script>')
  return nil
end
