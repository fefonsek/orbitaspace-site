"""Imagem de compartilhamento horizontal (1200 x 630) de uma landing.

Uso, na pasta do site:
    python saline-astral/ebook/scripts/gerar_compartilhar.py [saída.jpg] [--capa CAPA] [--rotulo TEXTO] [--titulo "linha 1|linha 2|..."]

Sem opções, faz a do ebook da Saline Astral: capa img/previa_1_capa.jpg e
saída img/compartilhar.jpg (em saline-astral/ebook/). Fundo #1a1a2e, a capa à
esquerda com uma sombra leve e, à direita, o rótulo em lavanda e o título em
Montserrat Light. O título diminui sozinho (de 64 px para baixo) até caber.
O mini-kit em PDF usa o mesmo script (veja o README, seção do mini-kit).
Precisa do Pillow e da Montserrat instalada no Windows (Light e Medium).
"""
import argparse
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

PASTA = Path(__file__).resolve().parent.parent
LARGURA, ALTURA = 1200, 630
FUNDO, LAVANDA, BRANCO = (26, 26, 46), (202, 207, 238), (255, 255, 255)
MARGEM_DIREITA, MARGEM_VERTICAL = 50, 60


def fonte(nome: str, tamanho: int) -> ImageFont.FreeTypeFont:
    pastas = [Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "Windows" / "Fonts", Path("C:/Windows/Fonts")]
    for pasta in pastas:
        arquivo = pasta / f"Montserrat-{nome}.ttf"
        if arquivo.exists():
            return ImageFont.truetype(str(arquivo), tamanho)
    sys.exit(f"Montserrat-{nome}.ttf não encontrada")


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("saida", nargs="?", type=Path, default=PASTA / "img" / "compartilhar.jpg")
    args.add_argument("--capa", type=Path, default=PASTA / "img" / "previa_1_capa.jpg")
    args.add_argument("--rotulo", default="Ebook gratuito · Saline Astral")
    args.add_argument("--titulo", default="Como Começar Sua|Jornada de|Autoconhecimento")
    a = args.parse_args()
    rotulo, titulo = a.rotulo.upper(), a.titulo.split("|")

    tela = Image.new("RGB", (LARGURA, ALTURA), FUNDO)

    # Capa: 470 px de altura, centrada na vertical, a 90 px da borda esquerda.
    capa = Image.open(a.capa).convert("RGB")
    altura_capa = 470
    largura_capa = round(capa.width * altura_capa / capa.height)
    capa = capa.resize((largura_capa, altura_capa), Image.LANCZOS)
    x_capa, y_capa = 90, (ALTURA - altura_capa) // 2

    # Sombra leve: um retângulo escuro desfocado, um pouco abaixo da capa.
    sombra = Image.new("RGBA", (LARGURA, ALTURA), (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rectangle([x_capa + 6, y_capa + 14, x_capa + largura_capa + 6, y_capa + altura_capa + 14],
                                     fill=(0, 0, 0, 150))
    sombra = sombra.filter(ImageFilter.GaussianBlur(18))
    tela = Image.alpha_composite(tela.convert("RGBA"), sombra).convert("RGB")
    tela.paste(capa, (x_capa, y_capa))

    # Texto à direita da capa, centrado na vertical. O título começa com 64 px
    # e diminui até caber na largura e na altura.
    desenho = ImageDraw.Draw(tela)
    f_rotulo = fonte("Medium", 22)
    x_texto = x_capa + largura_capa + 80
    largura_livre = LARGURA - MARGEM_DIREITA - x_texto
    # Centro vertical: rótulo (40 px) mais as linhas; o título começa 50 px
    # abaixo do topo do rótulo.
    espaco_rotulo = 40
    for tamanho in range(64, 30, -2):
        f_titulo = fonte("Light", tamanho)
        entrelinha = round(tamanho * 1.22)
        altura_bloco = espaco_rotulo + entrelinha * len(titulo)
        cabe = (max(desenho.textlength(l, font=f_titulo) for l in titulo) <= largura_livre
                and altura_bloco <= ALTURA - 2 * MARGEM_VERTICAL)
        if cabe:
            break
    else:
        sys.exit("o título não cabe: divida em mais linhas com |")

    y = (ALTURA - altura_bloco) // 2
    # Letras espaçadas no rótulo, como os rótulos das páginas do site.
    x = x_texto
    for letra in rotulo:
        desenho.text((x, y), letra, font=f_rotulo, fill=LAVANDA)
        x += desenho.textlength(letra, font=f_rotulo) + 3.5
    if x > LARGURA - MARGEM_DIREITA:
        sys.exit(f"o rótulo passa da margem direita ({x:.0f} px)")
    y += espaco_rotulo + 10
    for linha in titulo:
        desenho.text((x_texto, y), linha, font=f_titulo, fill=BRANCO)
        y += entrelinha

    a.saida.parent.mkdir(parents=True, exist_ok=True)
    tela.save(a.saida, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"{a.saida}: {LARGURA} x {ALTURA} px, título em {tamanho} px, {a.saida.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
