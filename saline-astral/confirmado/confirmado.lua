-- Filtro usado só pela página de "confirmado" da Saline Astral
-- (saline-astral/confirmado/index.qmd): acrescenta
-- <meta name="robots" content="noindex, nofollow"> ao <head>, sem substituir
-- o head.html do site (include-in-header na página substituiria a lista do
-- projeto). Mesmo jeito do mini-kit.lua.
function Meta(meta)
  local extra = meta["header-includes"]
  local bloco = pandoc.RawBlock("html", '<meta name="robots" content="noindex, nofollow">')
  if extra == nil then
    meta["header-includes"] = pandoc.MetaList({ pandoc.MetaBlocks({ bloco }) })
  elseif extra.t == "MetaList" then
    table.insert(extra, pandoc.MetaBlocks({ bloco }))
  else
    meta["header-includes"] = pandoc.MetaList({ extra, pandoc.MetaBlocks({ bloco }) })
  end
  return meta
end
