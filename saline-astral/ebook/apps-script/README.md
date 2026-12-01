# Formulário do ebook: planilha no Google

O formulário da página https://orbitaspace.com.br/saline-astral/ebook/ grava
cada contato numa planilha do Google, por meio do script
`registrar_contato.gs` (nesta pasta), publicado como aplicativo da web.
Esta pasta não vai para o ar: fica só no repositório.

Enquanto o campo `endpoint_formulario` de `saline-astral/ebook/index.qmd`
estiver vazio, a página não mostra o formulário, só o botão de download.

## 1. Criar a planilha

1. No Google Drive, crie uma planilha nova, por exemplo
   **Saline Astral · contatos do ebook**.
2. Não compartilhe a planilha com ninguém: a Política de Privacidade diz que
   o acesso é restrito a você.

## 2. Colar o script

1. Na planilha, abra **Extensões > Apps Script**.
2. Apague o que estiver no arquivo `Código.gs` e cole todo o conteúdo de
   `registrar_contato.gs`.
3. Clique em **Salvar** (ícone de disquete).
4. Em **Configurações do projeto** (ícone de engrenagem, à esquerda), em
   **Fuso horário**, escolha **(GMT-03:00) Horário de Brasília**. Assim a
   coluna Data e hora sai no horário de Brasília.

## 3. Publicar como aplicativo da web

1. Clique em **Implantar > Nova implantação**.
2. Em **Selecionar tipo** (engrenagem), escolha **App da Web**.
3. Preencha:
   - **Descrição:** Formulário do ebook
   - **Executar como:** Eu (o seu e-mail)
   - **Quem pode acessar:** Qualquer pessoa
4. Clique em **Implantar** e em **Autorizar acesso**. Escolha a sua conta.
   Se aparecer "O Google não verificou este app", clique em **Avançado** e em
   **Acessar (nome do projeto)**: o app é o seu próprio script. Permita o
   acesso às planilhas.
5. Copie a **URL do app da Web** (termina em `/exec`).

## 4. Ligar a página à planilha

1. Abra a URL copiada no navegador. Deve aparecer a frase
   "Formulário do ebook da Saline Astral: no ar."
2. Cole a URL no campo `endpoint_formulario` do front matter de
   `saline-astral/ebook/index.qmd`, entre aspas:
   `endpoint_formulario: "https://script.google.com/macros/s/.../exec"`
3. Gere a prévia do site e preencha o formulário com os seus dados. Na
   planilha deve aparecer a aba **Contatos**, com o cabeçalho e uma linha.
   Apague essa linha de teste depois.
4. Publique o site.

## Colunas da aba Contatos

Data e hora · Nome · E-mail · WhatsApp · Consentimento · Lista de espera do
curso · Origem (a página) · Agente (o navegador).

## Bom saber

- **A página não sabe se a linha foi gravada.** O envio usa o modo
  "no-cors", que evita a checagem prévia do navegador, mas não deixa a
  página ler a resposta. Por isso o download aparece sempre, também se o
  envio falhar ou demorar mais de 5 segundos. Nesse caso o envio não é
  cancelado: segue até o Google responder (a primeira chamada depois de um
  tempo parado costuma passar de 5 segundos) e, com `keepalive`, termina
  mesmo se a pessoa fechar a aba. Para conferir, olhe a planilha.
- **Robôs:** o formulário tem um campo escondido. Quando ele vem preenchido,
  o script não grava nada.
- **Valores que começam com =, +, - ou @** (como um WhatsApp escrito
  "+55 ...") entram com um apóstrofo na frente, que a planilha esconde: assim
  nada vira fórmula.
- **Mudou o script?** Use **Implantar > Gerenciar implantações**, clique no
  lápis, escolha **Nova versão** em "Versão" e clique em **Implantar**. A URL
  continua a mesma. Uma "Nova implantação" geraria outra URL.
- **Pedido de exclusão** (pelo e-mail saline.astral@orbitaspace.com.br):
  apague a linha da pessoa na planilha.
