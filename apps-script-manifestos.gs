/**
 * V-OPS · MANIFESTOS PELO E-MAIL (Google Apps Script)
 * Roda sozinho na conta Gmail criada só para o V-OPS: a cada 5 minutos procura os manifestos da Petrobras encaminhados pelo e-mail da empresa,
 * confere se o XML e o PDF abrem e entrega ao V-OPS só o que ele usa (o documento vai com os 5 últimos).
 * Na caixa fica só o e-mail da última versão de cada voo; os mais antigos são apagados. Se o PDF da última vier quebrado, fica também
 * a última versão com PDF bom. Se o XML vier quebrado, o e-mail fica e vale a versão anterior.
 *
 * ANTES: o e-mail traz o CPF completo dos passageiros. Só ligue o encaminhamento com o ok da empresa, use uma conta que só você acessa
 * e ligue nela a verificação em duas etapas.
 *
 * COMO LIGAR (uma vez só), dentro da conta Gmail do V-OPS:
 *   1) Abra https://script.google.com → Novo projeto → apague o que estiver lá → cole este arquivo inteiro → Salvar.
 *   2) À esquerda, em "Serviços", toque no + → Gmail API → Adicionar. É o que permite apagar de vez as versões antigas, sem passar pela lixeira.
 *   3) Escolha a função "instalar" no alto → Executar → autorize. Embaixo aparece a sua CHAVE: copie.
 *   4) Implantar → Nova implantação → tipo "App da Web" → Executar como: Eu · Quem pode acessar: Qualquer pessoa → Implantar.
 *   5) Copie o URL do App da Web. Em V-OPS → Configurações → Conexões → E-mail do V-OPS, cole o URL e a chave.
 * Perdeu a chave? Execute "minhaChave". Para desligar tudo e apagar o que está guardado: execute "desligar".
 */
const MINUTOS = 5, FUSO = 'America/Sao_Paulo', REMETENTE = /@(petrobras|locatrans)\.com\.br>?\s*$/i, ASSUNTO = /Manifesto do Voo/i;
const BUSCA = 'in:anywhere -in:trash newer_than:3d subject:"Manifesto do Voo"', MAX = 80;

function instalar() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CHAVE')) p.setProperty('CHAVE', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  gatilhos_(); ScriptApp.newTrigger('ler').timeBased().everyMinutes(MINUTOS).create();
  ler();
  Logger.log(typeof Gmail === 'undefined' ? 'ATENÇÃO: falta o passo 2 (Gmail API). Sem ele, a versão antiga fica 30 dias na lixeira.' : 'Ligado. Agora faça a implantação (passo 4).');
  minhaChave();
}
function gatilhos_() { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'ler') ScriptApp.deleteTrigger(t); }); }
function desligar() { gatilhos_(); const p = PropertiesService.getScriptProperties(); p.getKeys().forEach(k => { if (/^[vmr]_/.test(k)) p.deleteProperty(k); }); Logger.log('Desligado. Tire também o encaminhamento no e-mail da empresa.'); }
function minhaChave() { Logger.log('Sua chave (não passe para ninguém): ' + (PropertiesService.getScriptProperties().getProperty('CHAVE') || 'ainda não existe. Execute "instalar".')); }

function ler() {
  const trava = LockService.getScriptLock(); if (!trava.tryLock(1000)) return;
  const p = PropertiesService.getScriptProperties();
  try {
    const P = p.getProperties(), visto = {}; let n = 0;
    Object.keys(P).forEach(k => { if (/^m_/.test(k)) { const m = JSON.parse(P[k]); visto[m.id] = visto[m.ant] = 1; } else if (/^r_/.test(k)) visto[k.slice(2)] = 1; });
    GmailApp.search(BUSCA, 0, MAX).forEach(t => t.getMessages().forEach(m => {
      if (n >= MAX || visto[m.getId()] || m.isInTrash() || !ASSUNTO.test(m.getSubject()) || !REMETENTE.test(m.getFrom())) return;
      n++; let v = null, pdf = 0;
      m.getAttachments({ includeInlineImages: false }).forEach(a => {
        if (/\.xml$/i.test(a.getName())) v = v || enxuto_(a.getDataAsString('UTF-8')); else if (/^Voo.*\.pdf$/i.test(a.getName()) && pdfBom_(a.getBytes())) pdf = 1;
      });
      if (!v) { p.setProperty('r_' + m.getId(), String(Date.now())); return; }
      if (v.dia >= ontem_()) guarda_(p, v);
      versao_(p, v, m.getId(), pdf);
    }));
    limpa_(p); p.setProperty('ok', String(Date.now())); p.deleteProperty('erro');
  } catch (e) { p.setProperty('erro', String(e && e.message || e).slice(0, 200)); } finally { trava.releaseLock(); }
}
/* O SITAER às vezes manda uma página da web com nome de PDF. PDF bom começa com %PDF e tem %%EOF no fim. */
function pdfBom_(b) { const tx = L => L.map(x => String.fromCharCode(x & 255)).join(''); return b.length > 500 && tx(Array.from(b.slice(0, 5))) === '%PDF-' && tx(Array.from(b.slice(-1200))).indexOf('%%EOF') >= 0; }
/* m_ = o e-mail que fica de cada voo: id = última versão; ant = última com PDF bom, só quando o da última veio quebrado. */
function versao_(p, v, id, pdf) {
  const k = 'm_' + v.n + '_' + v.dia, ja = p.getProperty(k), m = ja ? JSON.parse(ja) : null, fora = []; let o;
  if (!m) o = { mx: v.mx, id: id, pdf: pdf, ant: '' };
  else if (v.mx >= m.mx) { o = { mx: v.mx, id: id, pdf: pdf, ant: pdf ? '' : m.pdf ? m.id : m.ant }; [m.id, m.ant].forEach(x => { if (x && x !== o.ant) fora.push(x); }); }
  else { o = m; if (!m.pdf && pdf && !m.ant) o.ant = id; else fora.push(id); }
  p.setProperty(k, JSON.stringify(o));   // primeiro anota quem fica, depois apaga
  fora.forEach(apaga_);
}
function apaga_(id) { if (typeof Gmail !== 'undefined') Gmail.Users.Messages.remove('me', id); else GmailApp.getMessageById(id).moveToTrash(); }
function ontem_() { return Utilities.formatDate(new Date(Date.now() - 864e5), FUSO, 'yyyyMMdd'); }
/* Um registro por voo e data, comprimido (cada propriedade aceita 9 mil letras). Vale o impresso por último. */
function guarda_(p, v) {
  const k = 'v_' + v.n + '_' + v.dia, ja = p.getProperty(k); if (ja && ja.split('|')[0] > v.mx) return;
  const z = v.mx + '|' + Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(v.t, 'text/plain')).getBytes()); if (z.length < 9000) p.setProperty(k, z);
}
/* As anotações somem depois que o e-mail sai da busca; o e-mail fica na caixa. */
function limpa_(p) {
  const d = ontem_(), a = Utilities.formatDate(new Date(Date.now() - 5 * 864e5), FUSO, 'yyyyMMdd'), P = p.getProperties();
  Object.keys(P).forEach(k => { const q = /^([vm])_\d+_(\d{8})$/.exec(k); if (q ? q[2] < (q[1] === 'v' ? d : a) : /^r_/.test(k) && Date.now() - Number(P[k]) > 5 * 864e5) p.deleteProperty(k); });
}
function campo_(t, k) { const q = new RegExp('<' + k + '>([^<]*)</' + k + '>').exec(t); return q ? q[1].trim() : ''; }
/* Só os campos que o V-OPS lê. O documento completo para aqui. */
function enxuto_(t) {
  const r = (/<Relatorios_VooDTO[\s>][\s\S]*<\/Relatorios_VooDTO>/.exec(String(t)) || [''])[0]; if (!r) return null;
  const R = r.match(/<RotasDTO>[\s\S]*?<\/RotasDTO>/g) || [], c = r.replace(/<RotasDTO>[\s\S]*?<\/RotasDTO>/g, '');
  const tag = (x, k) => '<' + k + '>' + (k === 'Documento' ? campo_(x, k).replace(/[^0-9A-Za-z]/g, '').slice(-5) : campo_(x, k)) + '</' + k + '>';
  const n = campo_(c, 'IdVooSap').replace(/^0+/, ''), d = /(\d{2})\/(\d{2})\/(\d{4})/.exec(campo_(c, 'Data')), i = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2}:\d{2})/.exec(campo_(c, 'DataImpressao'));
  if (!/^\d{6,}$/.test(n) || !d) return null;
  return { n: n, dia: d[3] + d[2] + d[1], mx: i ? i[3] + i[2] + i[1] + i[4] : '',
    t: '<Relatorios_VooDTO>' + ['IdVooSap', 'Data', 'Hora', 'Equipamento', 'Empresa', 'Roteiro', 'DataImpressao'].map(k => tag(c, k)).join('')
      + R.map(x => '<RotasDTO>' + ['Origem', 'Destino', 'Passageiro', 'Documento', 'Empresa', 'Cancelado'].map(k => tag(x, k)).join('') + '</RotasDTO>').join('') + '</Relatorios_VooDTO>' };
}
/* O V-OPS chama aqui com os números dos voos abertos da pessoa e recebe só esses. Sem a chave, não entrega nada. */
function doGet(e) {
  const saida = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const q = (e && e.parameter) || {}, p = PropertiesService.getScriptProperties(), P = p.getProperties();
  if (!P.CHAVE || q.k !== P.CHAVE) return saida({ ok: false, err: 'link' });
  const quer = {}; String(q.v || '').split(',').slice(0, 60).forEach(n => { if (/^\d{6,12}$/.test(n)) quer[n] = 1; });
  const L = Object.keys(P).filter(k => { const m = /^v_(\d+)_/.exec(k); return m && quer[m[1]]; }).map(k => Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(P[k].split('|')[1]), 'application/x-gzip')).getDataAsString('UTF-8'));
  return saida({ ok: true, lido: Number(P.ok) || 0, erro: P.erro || '', n: Object.keys(P).filter(k => /^v_/.test(k)).length, ruins: Object.keys(P).filter(k => /^r_/.test(k)).length, L: L });
}
