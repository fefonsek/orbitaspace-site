/**
 * Ebook da Saline Astral: grava cada contato do formulário numa planilha.
 *
 * Fica vinculado à planilha (Extensões > Apps Script) e publicado como
 * aplicativo da web ("Executar como: eu", "Quem pode acessar: qualquer
 * pessoa"). A página https://orbitaspace.com.br/saline-astral/ebook/ envia um
 * POST com o corpo em JSON (Content-Type text/plain, sem preflight):
 *   { nome, email, whatsapp, consentimento, lista_espera, site, origem, agente }
 * "site" é o campo escondido contra robôs: preenchido, o envio é ignorado.
 * Passo a passo em README.md, nesta mesma pasta.
 */

var ABA = 'Contatos';
var CABECALHO = ['Data e hora', 'Nome', 'E-mail', 'WhatsApp', 'Consentimento',
                 'Lista de espera do curso', 'Origem', 'Agente'];
var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function doPost(e) {
  var dados;
  try {
    dados = JSON.parse(e.postData.contents);
  } catch (erro) {
    return resposta('formato inválido');
  }

  // Robô: o campo escondido veio preenchido. Nada é gravado.
  if (texto(dados.site) !== '') return resposta('ok');

  var nome = limitar(texto(dados.nome), 120);
  var email = limitar(texto(dados.email).toLowerCase(), 160);
  if (nome === '' || !EMAIL.test(email)) return resposta('dados inválidos');
  if (dados.consentimento !== true) return resposta('sem consentimento');

  var linha = [
    new Date(),
    seguro(nome),
    seguro(email),
    seguro(limitar(texto(dados.whatsapp), 30)),
    'Sim',
    dados.lista_espera === true ? 'Sim' : 'Não',
    seguro(limitar(texto(dados.origem), 300)),
    seguro(limitar(texto(dados.agente), 300))
  ];

  // Dois envios ao mesmo tempo não se atrapalham.
  var trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    var aba = obterAba();
    aba.appendRow(linha);
    aba.getRange(aba.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm:ss');
  } finally {
    trava.releaseLock();
  }
  return resposta('ok');
}

// Abrir a URL no navegador mostra esta mensagem: serve para testar.
function doGet() {
  return resposta('Formulário do ebook da Saline Astral: no ar.');
}

function obterAba() {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  var aba = planilha.getSheetByName(ABA) || planilha.insertSheet(ABA);
  if (aba.getLastRow() === 0) {
    aba.appendRow(CABECALHO);
    aba.getRange(1, 1, 1, CABECALHO.length).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

function texto(valor) {
  return valor === undefined || valor === null ? '' : String(valor).trim();
}

function limitar(valor, tamanho) {
  return valor.length > tamanho ? valor.slice(0, tamanho) : valor;
}

// Um valor que começa com = + - ou @ viraria fórmula na planilha. O
// apóstrofo na frente faz a planilha guardar como texto (e não aparece).
function seguro(valor) {
  return /^[=+\-@]/.test(valor) ? "'" + valor : valor;
}

function resposta(mensagem) {
  return ContentService.createTextOutput(mensagem).setMimeType(ContentService.MimeType.TEXT);
}
