"""Ebook da Saline Astral: gera as 4 imagens de prévia a partir do PDF.

Uso, na pasta do site:
    python saline-astral/ebook/scripts/gerar_previas.py <ebook.pdf> <capa> <sumário> <capítulo 1> <práticas>

Os quatro números são as páginas do PDF (contando a partir de 1). No PDF v3
(dezembro de 2026, em Montserrat, 25 páginas) são 1, 3, 6 e 18. Grava em saline-astral/ebook/img/:
    previa_1_capa.jpg, previa_2_sumario.jpg, previa_3_capitulo1.jpg,
    previa_4_praticas.jpg
com 1000 px de largura (o bastante para o carrossel e para a ampliação) e
JPG de qualidade 82, que guarda a aquarela com pouco peso. Mostra o peso de
cada imagem. Precisa do PyMuPDF (pip install pymupdf) e do Pillow.
"""
import io
import sys
from pathlib import Path

import pymupdf
from PIL import Image

LARGURA = 1000
QUALIDADE = 82
NOMES = ["previa_1_capa", "previa_2_sumario", "previa_3_capitulo1", "previa_4_praticas"]
SAIDA = Path(__file__).resolve().parent.parent / "img"


def main() -> None:
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    pdf = pymupdf.open(sys.argv[1])
    paginas = [int(n) for n in sys.argv[2:]]
    SAIDA.mkdir(exist_ok=True)
    for nome, numero in zip(NOMES, paginas):
        pagina = pdf[numero - 1]
        zoom = LARGURA / pagina.rect.width
        png = pagina.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False).tobytes("png")
        imagem = Image.open(io.BytesIO(png)).convert("RGB")
        destino = SAIDA / f"{nome}.jpg"
        imagem.save(destino, "JPEG", quality=QUALIDADE, optimize=True, progressive=True)
        print(f"{destino.name}: página {numero}, {imagem.width} x {imagem.height} px, "
              f"{destino.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
