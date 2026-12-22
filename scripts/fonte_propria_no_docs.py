"""Troca o Google Fonts pela Montserrat do próprio site nas páginas já geradas.

Uso: python scripts/fonte_propria_no_docs.py <arquivo.html> [...]

Faz em cada página o mesmo que o Quarto faz ao gerar com o assets/html/head.html
novo (conferido em 22/12/2026 contra uma página gerada de verdade): tira os dois
preconnect do Google e troca o link da folha do Google Fonts pelo preload e pelo
@font-face de assets/fonts/montserrat-latin.woff2, com o caminho relativo da
página (o mesmo do apple-touch-icon dela). Serve para não precisar gerar o site
inteiro só por causa da fonte. Rodar de novo não muda nada.
"""
import re
import sys

BLOCO = """<link rel="preload" href="{p}assets/fonts/montserrat-latin.woff2" as="font" type="font/woff2" crossorigin="">
<style>
/* Montserrat servida pelo próprio site (assets/fonts/, licença SIL OFL em
   OFL-Montserrat.txt): um arquivo variável com todos os pesos e os
   caracteres de pt, es e en. Nada é pedido ao Google Fonts. */
@font-face {{
  font-family: "Montserrat";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("{p}assets/fonts/montserrat-latin.woff2") format("woff2");
}}
</style>"""

PRECONNECT = [
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="">\n',
]
FOLHA = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600&amp;display=swap">'


def trocar(texto):
    if FOLHA not in texto:
        return texto, False
    icone = re.search(r'<link rel="apple-touch-icon" href="([^"]*)assets/img/apple-touch-icon\.png', texto)
    if not icone:
        raise ValueError("sem apple-touch-icon para achar o caminho")
    for linha in PRECONNECT:
        if texto.count(linha) != 1:
            raise ValueError("preconnect fora do esperado")
        texto = texto.replace(linha, "")
    if texto.count(FOLHA) != 1:
        raise ValueError("folha do Google repetida")
    return texto.replace(FOLHA, BLOCO.format(p=icone.group(1))), True


def main(arquivos):
    for caminho in arquivos:
        bruto = open(caminho, "rb").read()
        crlf = b"\r\n" in bruto
        texto = bruto.decode("utf-8").replace("\r\n", "\n")
        novo, mudou = trocar(texto)
        if mudou:
            if crlf:
                novo = novo.replace("\n", "\r\n")
            open(caminho, "wb").write(novo.encode("utf-8"))
        print(caminho, "trocada" if mudou else "sem mudança")


if __name__ == "__main__":
    main(sys.argv[1:])
