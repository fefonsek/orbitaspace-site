"""Gera as 4 imagens de prévia de uma landing a partir das páginas do PDF.

Uso, na pasta do site:
    python saline-astral/ebook/scripts/gerar_previas.py <arquivo.pdf> <p1> <p2> <p3> <p4> [--saida PASTA] [--nomes a,b,c,d]

Os quatro números são as páginas do PDF (contando a partir de 1).
Sem --saida e --nomes, gera as prévias do ebook da Saline Astral em
saline-astral/ebook/img/ (previa_1_capa, previa_2_sumario,
previa_3_capitulo1, previa_4_praticas). No PDF v3 do ebook (dezembro de
2026, em Montserrat, 25 páginas) as páginas são 1, 3, 6 e 18.
O mini-kit em PDF usa o mesmo script (veja o README, seção do mini-kit):
    ... gerar_previas.py mini-kit/pdf/Mini-kit_10_prompts_indicadores_FeFonsek.pdf 1 3 8 10
        --saida mini-kit/pdf/img
        --nomes previa_minikit_1_capa,previa_minikit_2_prompts,previa_minikit_3_exemplo,previa_minikit_4_planilha

Cada imagem sai com 1000 px de largura (o bastante para o carrossel e para a
ampliação), em JPG de qualidade 82. Mostra o peso de cada uma. Precisa do
PyMuPDF (pip install pymupdf) e do Pillow.
"""
import argparse
import io
from pathlib import Path

import pymupdf
from PIL import Image

LARGURA = 1000
QUALIDADE = 82
NOMES = "previa_1_capa,previa_2_sumario,previa_3_capitulo1,previa_4_praticas"
SAIDA = Path(__file__).resolve().parent.parent / "img"


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("pdf")
    args.add_argument("paginas", type=int, nargs=4)
    args.add_argument("--saida", type=Path, default=SAIDA)
    args.add_argument("--nomes", default=NOMES)
    a = args.parse_args()
    nomes = a.nomes.split(",")
    if len(nomes) != 4:
        args.error("--nomes precisa de 4 nomes separados por vírgula")

    pdf = pymupdf.open(a.pdf)
    a.saida.mkdir(parents=True, exist_ok=True)
    for nome, numero in zip(nomes, a.paginas):
        pagina = pdf[numero - 1]
        zoom = LARGURA / pagina.rect.width
        png = pagina.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False).tobytes("png")
        imagem = Image.open(io.BytesIO(png)).convert("RGB")
        destino = a.saida / f"{nome}.jpg"
        imagem.save(destino, "JPEG", quality=QUALIDADE, optimize=True, progressive=True)
        print(f"{destino.name}: página {numero}, {imagem.width} x {imagem.height} px, "
              f"{destino.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
