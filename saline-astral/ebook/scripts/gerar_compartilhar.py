"""Ebook da Saline Astral: imagem de compartilhamento horizontal (1200 x 630).

Uso, na pasta do site (depois de gerar_previas.py, que grava a capa):
    python saline-astral/ebook/scripts/gerar_compartilhar.py [saída.jpg]

Sem argumento, grava saline-astral/ebook/img/compartilhar.jpg. Fundo #1a1a2e,
a capa (img/previa_1_capa.jpg) à esquerda com uma sombra leve e, à direita,
"Ebook gratuito · Saline Astral" em lavanda e o título em Montserrat Light.
Precisa do Pillow e da Montserrat instalada no Windows (Light e Medium).
"""
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

PASTA = Path(__file__).resolve().parent.parent
CAPA = PASTA / "img" / "previa_1_capa.jpg"
SAIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else PASTA / "img" / "compartilhar.jpg"

LARGURA, ALTURA = 1200, 630
FUNDO, LAVANDA, BRANCO = (26, 26, 46), (202, 207, 238), (255, 255, 255)
ROTULO = "EBOOK GRATUITO · SALINE ASTRAL"
TITULO = ["Como Começar Sua", "Jornada de", "Autoconhecimento"]


def fonte(nome: str, tamanho: int) -> ImageFont.FreeTypeFont:
    pastas = [Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "Windows" / "Fonts", Path("C:/Windows/Fonts")]
    for pasta in pastas:
        arquivo = pasta / f"Montserrat-{nome}.ttf"
        if arquivo.exists():
            return ImageFont.truetype(str(arquivo), tamanho)
    sys.exit(f"Montserrat-{nome}.ttf não encontrada")


def main() -> None:
    tela = Image.new("RGB", (LARGURA, ALTURA), FUNDO)

    # Capa: 470 px de altura, centrada na vertical, a 90 px da borda esquerda.
    capa = Image.open(CAPA).convert("RGB")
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

    # Texto à direita da capa, centrado na vertical.
    desenho = ImageDraw.Draw(tela)
    f_rotulo, f_titulo = fonte("Medium", 22), fonte("Light", 64)
    x_texto = x_capa + largura_capa + 80
    espaco_rotulo, entrelinha = 40, 78
    altura_bloco = espaco_rotulo + entrelinha * len(TITULO)
    y = (ALTURA - altura_bloco) // 2
    # Letras espaçadas no rótulo, como os rótulos da página da Saline.
    x = x_texto
    for letra in ROTULO:
        desenho.text((x, y), letra, font=f_rotulo, fill=LAVANDA)
        x += desenho.textlength(letra, font=f_rotulo) + 3.5
    y += espaco_rotulo + 10
    for linha in TITULO:
        desenho.text((x_texto, y), linha, font=f_titulo, fill=BRANCO)
        y += entrelinha
    largura_texto = max(desenho.textlength(l, font=f_titulo) for l in TITULO)
    if x_texto + largura_texto > LARGURA - 50:
        sys.exit(f"o título passa da margem direita ({x_texto + largura_texto:.0f} px)")

    tela.save(SAIDA, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"{SAIDA}: {LARGURA} x {ALTURA} px, {SAIDA.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
