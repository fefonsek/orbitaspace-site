/**
 * Formulários das landings: grava cada contato numa planilha do Google, numa
 * aba por landing.
 *
 * Fica vinculado à planilha (Extensões > Apps Script) e publicado como
 * aplicativo da web ("Executar como: eu", "Quem pode acessar: qualquer
 * pessoa"). As páginas enviam um POST com o corpo em JSON (Content-Type
 * text/plain, sem preflight). O campo "landing" diz de qual página veio:
 *   "ebook-saline"  https://orbitaspace.com.br/saline-astral/ebook/
 *                   { nome, email, whatsapp (opcional), consentimento,
 *                     lista_espera, site, origem, agente }  -> aba "Ebook Saline"
 *   "mini-kit-pdf"  https://orbitaspace.com.br/mini-kit/pdf/
 *                   { nome, email, whatsapp, negocio (opcional),
 *                     consentimento, site, origem, agente }  -> aba "Mini-kit"
 * Sem o campo "landing", o envio vai para "Ebook Saline" (a landing do ebook
 * enviava sem ele). "site" é o campo escondido contra robôs: preenchido, o
 * envio é ignorado. A aba antiga "Contatos" vira "Ebook Saline" sozinha, no
 * primeiro envio depois desta versão. Passo a passo em README.md.
 *
 * Contador de visitas: todas as páginas do site mandam { tipo: "visita",
 * pagina, origem, campanha, referencia, quando } (assets/js/medicao.js), que
 * vira uma linha na aba "Visitas", criada no primeiro envio, com a coluna
 * Etapa vazia. As duas landings mandam também { tipo: "etapa", etapa:
 * "abriu-formulario", ... } quando a pessoa abre o formulário: vai para a
 * mesma aba, com "abriu-formulario" na coluna Etapa.
 */

var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var ABA_ANTIGA = 'Contatos';

var LANDINGS = {
  'ebook-saline': {
    aba: 'Ebook Saline',
    cabecalho: ['Data e hora', 'Nome', 'E-mail', 'WhatsApp', 'Consentimento',
                'Lista de espera do curso', 'Origem', 'Agente'],
    linha: function (d, nome, email) {
      return [seguro(nome), seguro(email), seguro(limitar(texto(d.whatsapp), 30)), 'Sim',
              d.lista_espera === true ? 'Sim' : 'Não'];
    }
  },
  'mini-kit-pdf': {
    aba: 'Mini-kit',
    cabecalho: ['Data e hora', 'Nome', 'E-mail', 'WhatsApp', 'Negócio', 'Consentimento',
                'Origem', 'Agente'],
    linha: function (d, nome, email) {
      var whatsapp = formatarWhatsApp(texto(d.whatsapp));
      if (whatsapp === null) return null;   // obrigatório
      // O apóstrofo faz a planilha guardar o WhatsApp como texto.
      return [seguro(nome), seguro(email), "'" + whatsapp, seguro(limitar(texto(d.negocio), 120)), 'Sim'];
    }
  }
};

function doPost(e) {
  var dados;
  try {
    dados = JSON.parse(e.postData.contents);
  } catch (erro) {
    return resposta('formato inválido');
  }

  // Contador de visitas (todas as páginas do site) e etapa do funil das
  // landings: uma linha na aba "Visitas" e fim. Os formulários nunca mandam
  // "tipo", então o caminho deles abaixo não muda.
  var tipo = texto(dados.tipo);
  if (tipo === 'visita' || tipo === 'etapa') return registrarVisita(dados, tipo);

  // Robô: o campo escondido veio preenchido. Nada é gravado.
  if (texto(dados.site) !== '') return resposta('ok');

  var landing = LANDINGS[texto(dados.landing) || 'ebook-saline'];
  if (!landing) return resposta('landing desconhecida');

  var nome = limitar(texto(dados.nome), 120);
  var email = limitar(texto(dados.email).toLowerCase(), 160);
  if (nome === '' || !EMAIL.test(email)) return resposta('dados inválidos');
  if (dados.consentimento !== true) return resposta('sem consentimento');

  var meio = landing.linha(dados, nome, email);
  if (meio === null) return resposta('dados inválidos');
  var linha = [new Date()].concat(meio, [
    seguro(limitar(texto(dados.origem), 300)),
    seguro(limitar(texto(dados.agente), 300))
  ]);

  // Dois envios ao mesmo tempo não se atrapalham.
  var trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    var aba = obterAba(landing);
    aba.appendRow(linha);
    aba.getRange(aba.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm:ss');
  } finally {
    trava.releaseLock();
  }
  return resposta('ok');
}

// Abrir a URL no navegador mostra esta mensagem: serve para testar.
function doGet() {
  return resposta('Formulários das landings (ebook da Saline Astral e mini-kit em PDF), contador de visitas e etapa abriu-formulario: no ar.');
}

// Visita: { tipo: "visita", pagina, origem (utm_source), campanha
// (utm_campaign), referencia (domínio de onde a pessoa veio), quando }.
// Etapa: os mesmos campos, com tipo "etapa" e etapa "abriu-formulario"; a
// etapa vai para a coluna F (vazia nas visitas).
// Sem cookie, sem identificador e sem IP: só estes campos. A Data/hora é a
// do servidor (fuso do projeto), e não a do aparelho, que pode estar errada.
var VISITAS = {
  aba: 'Visitas',
  cabecalho: ['Data/hora', 'Página', 'Origem', 'Campanha', 'Referência', 'Etapa']
};

function registrarVisita(dados, tipo) {
  var linha = [
    new Date(),
    seguro(limitar(texto(dados.pagina), 300)),
    seguro(limitar(texto(dados.origem), 120)),
    seguro(limitar(texto(dados.campanha), 120)),
    seguro(limitar(texto(dados.referencia), 200)),
    tipo === 'etapa' ? seguro(limitar(texto(dados.etapa), 60)) : ''
  ];
  if (linha[1] === '') return resposta('dados inválidos');
  if (tipo === 'etapa' && linha[5] === '') return resposta('dados inválidos');
  // Espera no máximo 5 segundos pela trava: se houver fila, a visita é
  // descartada, para nunca atrasar o envio de um formulário.
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(5000)) return resposta('ocupado');
  try {
    var aba = obterAba(VISITAS);
    // A aba criada pela versão anterior tem só 5 colunas no cabeçalho: a
    // coluna F ganha o título "Etapa" no primeiro envio desta versão.
    var titulo = aba.getRange(1, VISITAS.cabecalho.length);
    if (titulo.getValue() === '') titulo.setValue('Etapa').setFontWeight('bold');
    aba.appendRow(linha);
    aba.getRange(aba.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm:ss');
  } finally {
    trava.releaseLock();
  }
  return resposta('ok');
}

function obterAba(landing) {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  // A aba "Contatos" da primeira versão vira "Ebook Saline", com as linhas.
  if (!planilha.getSheetByName(LANDINGS['ebook-saline'].aba)) {
    var antiga = planilha.getSheetByName(ABA_ANTIGA);
    if (antiga) antiga.setName(LANDINGS['ebook-saline'].aba);
  }
  var aba = planilha.getSheetByName(landing.aba) || planilha.insertSheet(landing.aba);
  if (aba.getLastRow() === 0) {
    aba.appendRow(landing.cabecalho);
    aba.getRange(1, 1, 1, landing.cabecalho.length).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

// WhatsApp com DDD: só os números, 10 ou 11 dígitos (com 12 ou 13 começando
// com 55, o 55 sai). Devolve "(37) 99999-0000" ou null.
function formatarWhatsApp(valor) {
  var d = valor.replace(/\D/g, '');
  if ((d.length === 12 || d.length === 13) && d.indexOf('55') === 0) d = d.slice(2);
  if ((d.length !== 10 && d.length !== 11) || d.charAt(0) === '0') return null;
  var meio = d.length === 11 ? 7 : 6;
  return '(' + d.slice(0, 2) + ') ' + d.slice(2, meio) + '-' + d.slice(meio);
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
