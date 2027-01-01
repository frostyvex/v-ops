/**
 * V-OPS · ENVIO PARA O TELEGRAM PESSOAL (Google Apps Script)
 * Recebe do V-OPS a folha, os relatórios, os manifestos, os documentos e o backup, e publica no grupo do Telegram, cada um no seu tópico.
 * Só a conta DONO consegue usar: o Firebase confere o login a cada envio. Não guarda o conteúdo, só o número da mensagem enviada.
 *
 * COMO LIGAR (uma vez só):
 *   1) Abra https://script.google.com → Novo projeto → apague o que estiver lá → cole este arquivo inteiro → Salvar.
 *   2) Na barra da esquerda, a engrenagem (Configurações do projeto) → Propriedades do script → Adicionar propriedade.
 *      Propriedade: TOKEN   Valor: o token do bot. Salvar. O token fica só ali: nunca neste arquivo, no V-OPS ou no GitHub.
 *   3) Volte ao editor, escolha a função "conferir" no alto → Executar → autorize. Embaixo tem de aparecer o nome do bot e o do grupo.
 *   4) Implantar → Nova implantação → tipo "App da Web" → Executar como: Eu · Quem pode acessar: Qualquer pessoa → Implantar.
 *   5) Copie o "URL do App da Web" e cole no V-OPS → Minha folha → Telegram.
 * Para trocar o código depois: cole, salve e em Implantar → Gerenciar implantações → lápis, escolha Nova versão. O link continua o mesmo.
 */
const DONO = 'frostyvex@gmail.com';
const GRUPO = '';   // número do grupo, começando com -100
const TOPICOS = { escala: 0, relatorios: 0, manifestos: 0, documentos: 0, backup: 0 };   // número de cada tópico; 1 ou 0 é o Geral
const VERSAO = 1;
const FIRESTORE = 'https://firestore.googleapis.com/v1/projects/v-ops-8aa9f/databases/(default)/documents/';
const props_ = () => PropertiesService.getScriptProperties();

/* O endereço do Telegram leva o token. Por isso nenhum erro daqui é repassado com o texto original. */
function tg_(metodo, dados) {
  const k = props_().getProperty('TOKEN');
  if (!k) return { ok: false, err: 'token' };
  let r;
  try { r = UrlFetchApp.fetch('https://api.telegram.org/bot' + k.trim() + '/' + metodo, { method: 'post', payload: dados, muteHttpExceptions: true }); } catch (e) { return { ok: false, err: 'rede' }; }
  let j; try { j = JSON.parse(r.getContentText()); } catch (e) { return { ok: false, err: 'rede' }; }
  if (j.ok) return { ok: true, res: j.result };
  const d = String(j.description || '');
  return { ok: false, d: d, err: j.error_code === 401 || j.error_code === 404 ? 'token' : j.error_code === 429 ? 'espera' : /thread not found|topic/i.test(d) ? 'topico' : /chat not found|kicked|not a member/i.test(d) ? 'grupo' : /rights|forbidden/i.test(d) ? 'permissao' : 'recusado' };
}
function conferir() {
  const b = tg_('getMe', {}), g = b.ok ? tg_('getChat', { chat_id: GRUPO }) : b;
  Logger.log(b.ok ? 'Bot: @' + b.res.username : 'O token não funcionou. Confira a propriedade TOKEN.');
  if (b.ok) Logger.log(g.ok ? 'Grupo: ' + g.res.title : 'O bot não achou o grupo. Confira se ele está lá.');
}
/* Quem está pedindo? O Firestore só responde "achei" ou "não existe" a quem tem login válido nesta conta; aí o e-mail do login vale. */
function dono_(t) {
  t = String(t || ''); if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(t) || t.length > 4000) return false;
  let c; try { const p = t.split('.')[1]; c = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p + '==='.slice((p.length + 3) % 4))).getDataAsString('UTF-8')); } catch (e) { return false; }
  if (!c || c.email !== DONO || c.email_verified !== true || !/^[A-Za-z0-9]{10,128}$/.test(c.user_id || '')) return false;
  let r; try { r = UrlFetchApp.fetch(FIRESTORE + 'users/' + c.user_id + '/meta/ponto-cfg', { headers: { Authorization: 'Bearer ' + t }, muteHttpExceptions: true }); } catch (e) { return false; }
  return r.getResponseCode() === 200 || r.getResponseCode() === 404;
}
function html_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/^\*([^*\n]+)\*/gm, '<b>$1</b>'); }
function destino_(topico) { const n = Number(TOPICOS[topico]) || 0, o = { chat_id: GRUPO }; if (n > 1) o.message_thread_id = String(n); return o; }

/* Um item por vez. O mesmo item com o mesmo conteúdo não vai de novo; texto corrigido muda a mensagem que já está no grupo. */
function envia_(q) {
  const id = String(q.id || ''), h = String(q.h || '');
  if (!/^[a-z0-9-]{3,80}$/.test(id) || !/^[a-z0-9]{1,40}$/.test(h) || Object.keys(TOPICOS).indexOf(q.topico) < 0) return { ok: false, err: 'pedido' };
  const p = props_(), k = 'm_' + id, ja = JSON.parse(p.getProperty(k) || 'null');
  if (ja && ja.h === h) return { ok: true, como: 'igual' };
  let r, como = 'novo';
  if (q.arq) {
    const nome = String(q.arq.nome || 'arquivo').replace(/[^\wÀ-ÿ .()-]/g, '_').slice(0, 120);
    let b; try { b = Utilities.newBlob(Utilities.base64Decode(String(q.arq.b64 || '')), String(q.arq.mime || 'application/octet-stream').slice(0, 80), nome); } catch (e) { return { ok: false, err: 'pedido' }; }
    r = tg_('sendDocument', Object.assign(destino_(q.topico), { document: b }, q.texto ? { caption: String(q.texto).slice(0, 1000) } : {}));
  } else {
    const t = String(q.texto || ''); if (!t.trim() || t.length > 4000) return { ok: false, err: 'pedido' };
    const m = { text: html_(t), parse_mode: 'HTML' };
    if (ja && ja.m) {
      r = tg_('editMessageText', Object.assign({ chat_id: GRUPO, message_id: String(ja.m) }, m)); como = 'editado';
      if (!r.ok && /not modified/i.test(r.d || '')) r = { ok: true, res: { message_id: ja.m } };
      else if (!r.ok && /not found|can't be edited/i.test(r.d || '')) r = null;   // apagada no grupo: manda de novo
    }
    if (!r) { r = tg_('sendMessage', Object.assign(destino_(q.topico), m)); como = 'novo'; }
  }
  if (!r.ok) return { ok: false, err: r.err };
  p.setProperty(k, JSON.stringify({ h: h, m: r.res.message_id, t: Date.now() }));
  return { ok: true, como: como };
}
/* Guarda só os envios dos últimos 120 dias, para não encher as propriedades. */
function limpa_() {
  const p = props_(), T = p.getProperties(), de = Date.now() - 120 * 864e5;
  Object.keys(T).forEach(k => { if (/^m_/.test(k)) { try { if (JSON.parse(T[k]).t < de) p.deleteProperty(k); } catch (e) { p.deleteProperty(k); } } });
}
const saida_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function doGet() { return saida_({ ok: true, pessoal: VERSAO }); }
function doPost(e) {
  let q; try { q = JSON.parse(e.postData.contents); } catch (x) { return saida_({ ok: false, err: 'pedido' }); }
  if (!dono_(q.t)) return saida_({ ok: false, err: 'conta' });
  const t = LockService.getScriptLock(); if (!t.tryLock(30000)) return saida_({ ok: false, err: 'espera' });
  try {
    if (q.acao === 'teste') {
      const N = { escala: 'a escala do dia', relatorios: 'os relatórios dos voos', manifestos: 'os manifestos', documentos: 'a folha de ponto assinada e os documentos', backup: 'o backup' };
      limpa_();
      return saida_({ ok: true, r: Object.keys(TOPICOS).map(k => { const r = tg_('sendMessage', Object.assign(destino_(k), { text: 'Teste do V-OPS: aqui vai chegar ' + N[k] + '.' })); return { k: k, ok: r.ok, err: r.err }; }) });
    }
    return saida_(envia_(q));
  } finally { t.releaseLock(); }
}
if (typeof module !== 'undefined') module.exports = { doPost: doPost, doGet: doGet, conferir: conferir, html: html_ };
