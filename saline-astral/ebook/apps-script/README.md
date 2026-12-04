# Formulários das landings: planilha no Google

Os formulários de duas landings gravam cada contato numa planilha do Google,
por meio do script `registrar_contato.gs` (nesta pasta), publicado como
aplicativo da web. As duas usam a mesma URL; cada uma grava na sua aba:

| Landing | Campo `landing` | Aba | Colunas |
|---|---|---|---|
| https://orbitaspace.com.br/saline-astral/ebook/ | `ebook-saline` (ou nenhum) | Ebook Saline | Data e hora · Nome · E-mail · WhatsApp · Consentimento · Lista de espera do curso · Origem · Agente |
| https://orbitaspace.com.br/mini-kit/pdf/ | `mini-kit-pdf` | Mini-kit | Data e hora · Nome · E-mail · WhatsApp · Negócio · Consentimento · Origem · Agente |

Os contatos das duas landings ficam separados, e cada um é usado só para a
finalidade do próprio formulário (veja a Política de Privacidade).

O mesmo script conta as visitas: cada página do site, ao abrir, manda
`{ tipo: "visita", pagina, origem, campanha, referencia, quando }`
(`assets/js/medicao.js`), que vira uma linha na aba **Visitas**, com as
colunas Data/hora · Página · Origem · Campanha · Referência. Origem e
Campanha vêm de `utm_source` e `utm_campaign`; Referência é o domínio de onde
a pessoa veio. Não há cookie, identificador nem IP. A contagem acontece com
ou sem o aceite dos cookies, e só no domínio do site (a prévia local não
grava nada). A URL fica no campo `visitas_endpoint` do `_quarto.yml`; vazio,
nada é contado. A aba é criada, com o cabeçalho, na primeira visita depois
de publicada a nova versão.

A mesma aba guarda a etapa do meio do funil das duas landings: quando a
pessoa toca em "Quero o PDF gratuito" ou "Quero o ebook gratuito" e o
formulário abre, a página manda, uma vez por página aberta,
`{ tipo: "etapa", etapa: "abriu-formulario", pagina, origem, campanha,
referencia, quando }`, com os mesmos cuidados da visita (sem cookie, com ou
sem aceite, só no domínio do site). A linha tem "abriu-formulario" na coluna
F, **Etapa**; nas visitas comuns essa coluna fica vazia. As linhas gravadas
antes desta versão ficam com a coluna vazia, e o título "Etapa" entra no
cabeçalho sozinho, no primeiro envio depois de publicada a versão.

**As três linhas do funil de cada landing:**

| Etapa | Onde aparece |
|---|---|
| 1. Abriu a página | aba **Visitas**, coluna Página da landing, coluna **Etapa vazia** |
| 2. Abriu o formulário | aba **Visitas**, coluna Página da landing, **Etapa = abriu-formulario** |
| 3. Enviou o formulário | uma linha na aba da landing (**Mini-kit** ou **Ebook Saline**) |

Para uma campanha, filtre a aba **Visitas** pela Página e pela Origem (o
`utm_source` do anúncio) e conte as linhas com a Etapa vazia e com
"abriu-formulario"; compare com as linhas da aba da landing no mesmo
período.

Esta pasta não vai para o ar: fica só no repositório. A URL do script fica
no campo `endpoint_formulario` do front matter de cada página
(`saline-astral/ebook/index.qmd` e `mini-kit/pdf/index.qmd`). Com o campo
vazio, a página não mostra o formulário, só o botão de download.

## Publicar uma nova versão do script (mesma URL)

Use este caminho sempre que o `registrar_contato.gs` mudar. A URL continua a
mesma, e as páginas não precisam de mudança.

1. Abra a planilha e vá em **Extensões > Apps Script**.
2. Apague todo o conteúdo do arquivo `Código.gs`, cole o novo conteúdo de
   `registrar_contato.gs` e clique em **Salvar** (ícone de disquete).
3. Clique em **Implantar > Gerenciar implantações**.
4. Na implantação ativa (a do "App da Web"), clique no **lápis** (Editar).
5. Em **Versão**, escolha **Nova versão**. A descrição é opcional, por
   exemplo "Abas por landing".
6. Confira se continuam **Executar como: Eu** e **Quem pode acessar:
   Qualquer pessoa**, e clique em **Implantar**.
7. Se o Google pedir de novo para autorizar o acesso às planilhas, autorize
   (veja o passo 4 da seção "Primeira configuração").
8. Abra a URL no navegador. Deve aparecer a frase "Formulários das landings
   (ebook da Saline Astral e mini-kit em PDF), contador de visitas e etapa
   abriu-formulario: no ar."
   Se aparecer a frase antiga, a nova versão ainda não está ativa: confira o
   passo 5.

**Versão com o contador de visitas:** publique a nova versão antes de pôr no
ar as páginas com o contador. Se as páginas forem antes, a versão antiga
recebe as visitas como se fossem um formulário sem nome e não grava nada
(nenhum erro aparece para quem visita). Depois de publicar, a aba
**Visitas** aparece na primeira página aberta no site.

**Versão com a etapa abriu-formulario:** também precisa ir antes das
páginas. Na versão anterior, o envio com `tipo: "etapa"` cai no caminho dos
formulários e é descartado (sem erro para quem visita): a etapa se perderia
até a nova versão entrar.

Não use **Nova implantação**: ela cria outra URL, e as páginas continuariam
enviando para a antiga.

### Troca da aba "Contatos" por "Ebook Saline"

Na primeira versão, a aba se chamava **Contatos**. A versão com abas por
landing renomeia sozinha: no primeiro envio depois de publicada, se existir
"Contatos" e não existir "Ebook Saline", a aba é renomeada, com todas as
linhas. Não é preciso fazer nada à mão. Se preferir, renomeie você mesmo
antes; o resultado é o mesmo. A aba **Mini-kit** é criada, com o cabeçalho,
no primeiro envio do mini-kit.

## Primeira configuração (já feita em dezembro de 2026)

1. **Planilha:** no Google Drive, crie uma planilha nova, por exemplo
   **Saline Astral · contatos do ebook**. Não compartilhe com ninguém: a
   Política de Privacidade diz que o acesso é restrito a você.
2. **Script:** na planilha, abra **Extensões > Apps Script**, apague o que
   estiver em `Código.gs`, cole todo o conteúdo de `registrar_contato.gs` e
   clique em **Salvar**.
3. **Fuso horário:** em **Configurações do projeto** (engrenagem), em **Fuso
   horário**, escolha **(GMT-03:00) Horário de Brasília**.
4. **Publicar:** clique em **Implantar > Nova implantação**, escolha **App da
   Web** em **Selecionar tipo** e preencha **Descrição** (Formulários das
   landings), **Executar como: Eu** e **Quem pode acessar: Qualquer pessoa**.
   Clique em **Implantar** e em **Autorizar acesso**. Se aparecer "O Google
   não verificou este app", clique em **Avançado** e em **Acessar (nome do
   projeto)**: o app é o seu próprio script. Permita o acesso às planilhas.
5. **URL:** copie a **URL do app da Web** (termina em `/exec`), abra no
   navegador para conferir a frase de "no ar" e cole no campo
   `endpoint_formulario` das páginas, entre aspas.

## Bom saber

- **A página não sabe se a linha foi gravada.** O envio usa o modo
  "no-cors", que evita a checagem prévia do navegador, mas não deixa a
  página ler a resposta. Por isso o download aparece sempre, também se o
  envio falhar ou demorar mais de 5 segundos. Nesse caso o envio não é
  cancelado: segue até o Google responder (a primeira chamada depois de um
  tempo parado costuma passar de 5 segundos) e, com `keepalive`, termina
  mesmo se a pessoa fechar a aba. Para conferir, olhe a planilha.
- **Robôs:** os formulários têm um campo escondido. Quando ele vem
  preenchido, o script não grava nada.
- **WhatsApp do mini-kit:** obrigatório, com DDD. O script aceita 10 ou 11
  dígitos, com ou sem máscara (e tira o 55 do começo, se vier com 12 ou 13) e
  grava como texto no formato "(37) 99999-0000". No ebook, o WhatsApp é
  opcional e fica como a pessoa digitou.
- **Valores que começam com =, +, - ou @** (como um WhatsApp escrito
  "+55 ..." no ebook) entram com um apóstrofo na frente, que a planilha
  esconde: assim nada vira fórmula.
- **Envio com `landing` desconhecido** é recusado e não grava nada.
- **Visitas e formulários ao mesmo tempo:** a visita (e a etapa) espera no máximo 5
  segundos pela vez de gravar; se houver fila, ela é descartada, para nunca
  atrasar um formulário. Robôs de busca que executam JavaScript também
  entram na contagem.
- **Pedido de exclusão** (saline.astral@orbitaspace.com.br para o ebook,
  felipe.fonseca@orbitaspace.com.br para o mini-kit): apague a linha da
  pessoa na aba correspondente.
