"""Troca os players do Spotify e do YouTube por cartões que só carregam no clique.

Uso: python scripts/players_no_clique.py <arquivo.qmd> [...]

Cada bloco
    <div class="saline-player"> ou <div class="video ...">
    <iframe src="..." title="..." ...></iframe>
    </div>
vira
    <div class="saline-player"> (o mesmo invólucro)
    <div class="incorporado" style="--altura: 352px">
    <a class="incorporado-capa" href="(página do álbum ou do vídeo)" ...>nome, botão e aviso</a>
    <template>(o iframe original, intacto)</template>
    </div>
    </div>
O script de assets/html/idiomas.html (item 7) põe o iframe no lugar no clique.
O idioma sai do caminho do arquivo (es/, en/ ou português).
Roda de novo sem mudar nada: blocos já trocados não têm o iframe solto.
"""
import html
import re
import sys

TEXTOS = {
    "pt": {
        "spotify": ("Ouvir no Spotify", "Ao tocar, o player do Spotify carrega aqui e pode gravar cookies."),
        "youtube": ("Assistir no YouTube", "Ao tocar, o player do YouTube carrega aqui e pode gravar cookies."),
    },
    "es": {
        "spotify": ("Escuchar en Spotify", "Al tocar, el reproductor de Spotify se carga aquí y puede guardar cookies."),
        "youtube": ("Ver en YouTube", "Al tocar, el reproductor de YouTube se carga aquí y puede guardar cookies."),
    },
    "en": {
        "spotify": ("Listen on Spotify", "When you tap, the Spotify player loads here and may set cookies."),
        "youtube": ("Watch on YouTube", "When you tap, the YouTube player loads here and may set cookies."),
    },
}

BLOCO = re.compile(
    r'(<div class="(?:saline-player|video[^"]*)">\n)(<iframe [^\n]*?></iframe>)(\n</div>)'
)


def idioma(caminho):
    c = caminho.replace("\\", "/")
    if c.startswith("es/") or "/es/" in c:
        return "es"
    if c.startswith("en/") or "/en/" in c:
        return "en"
    return "pt"


def pagina_externa(src):
    if "open.spotify.com/embed/" in src:
        return src.replace("/embed/", "/").split("?")[0]
    m = re.search(r"/embed/videoseries\?list=([\w-]+)", src)
    if m:
        return "https://www.youtube.com/playlist?list=" + m.group(1)
    m = re.search(r"/embed/([\w-]+)", src)
    if m:
        return "https://www.youtube.com/watch?v=" + m.group(1)
    raise ValueError("endereço desconhecido: " + src)


def trocar(m, lingua):
    abre, iframe, fecha = m.groups()
    src = re.search(r'src="([^"]+)"', iframe).group(1)
    titulo = html.unescape(re.search(r'title="([^"]+)"', iframe).group(1))
    altura = re.search(r'height="(\d+)"', iframe)
    servico = "spotify" if "spotify.com" in src else "youtube"
    acao, nota = TEXTOS[lingua][servico]
    nome = titulo.split(": ", 1)[-1]
    nome = nome[:1].upper() + nome[1:]
    estilo = ' style="--altura: %spx"' % altura.group(1) if altura else ""
    return (
        abre
        + '<div class="incorporado"%s>\n' % estilo
        + '<a class="incorporado-capa" href="%s" target="_blank" rel="noopener" aria-label="%s">'
        % (pagina_externa(src), html.escape(acao + ": " + nome))
        + '<span class="incorporado-nome">%s</span>' % html.escape(nome)
        + '<span class="incorporado-acao">%s</span>' % acao
        + '<span class="incorporado-nota">%s</span></a>\n' % nota
        + "<template>" + iframe + "</template>\n"
        + "</div>"
        + fecha
    )


def main(arquivos):
    for caminho in arquivos:
        texto = open(caminho, encoding="utf-8").read()
        lingua = idioma(caminho)
        novo, n = BLOCO.subn(lambda m: trocar(m, lingua), texto)
        if n:
            open(caminho, "w", encoding="utf-8", newline="").write(novo)
        print(caminho, lingua, n, "player(s)")


if __name__ == "__main__":
    main(sys.argv[1:])
