/**
 * V-OPS · LEITURA AUTOMÁTICA DO OFFVOOS (Google Apps Script) — USO PESSOAL
 * Roda sozinho na SUA conta Google: a cada 10 minutos, das 5h às 20h, abre as páginas públicas dos aeroportos no Offvoos,
 * guarda só as listas de voos e entrega ao seu V-OPS. Não há passageiros nem dados pessoais nesses dados.
 *
 * Termos do Offvoos (https://offvoos.com.br/termos): "Uso programático moderado para fins pessoais ou de pesquisa é tolerado.
 * Para integrações em produção, entre em contato." Por isso o link é só seu: não passe para a equipe antes do ok deles.
 * Se o site recusar a leitura, o script para por 1 hora e avisa no V-OPS. Ele não tenta contornar bloqueio.
 *
 * COMO LIGAR (uma vez só):
 *   1) Abra https://script.google.com → Novo projeto → apague o que estiver lá → cole este arquivo inteiro → Salvar.
 *   2) Escolha a função "instalar" no alto → Executar → autorize com a sua conta. Embaixo aparece a sua CHAVE: copie.
 *   3) Implantar → Nova implantação → tipo "App da Web" → Executar como: Eu · Quem pode acessar: Qualquer pessoa → Implantar.
 *   4) Copie o "URL do App da Web" que aparece ao implantar. Em V-OPS → Configurações → Offvoos automático, cole o URL e a chave, cada um no seu campo.
 * Perdeu a chave? Execute "minhaChave". Perdeu o URL? Implantar → Gerenciar implantações.
 * Para mudar os aeroportos depois: edite PAGINAS, salve, execute "instalar" e, em Implantar → Gerenciar implantações → lápis, escolha Nova versão. O link continua o mesmo.
 * Para desligar: execute a função "desligar".
 */
const PAGINAS = ['jacarepagua', 'marica', 'cabo-frio', 'macae', 'sao-tome', 'vitoria'];   // apague os que não usar
const MINUTOS = 10, ESPERA_MIN = 3, HORA_INI = 5, HORA_FIM = 20, FUSO = 'America/Sao_Paulo';

function instalar() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CHAVE')) p.setProperty('CHAVE', Utilities.getUuid().replace(/-/g, ''));
  p.deleteProperty('PAUSA');
  desligar();
  ScriptApp.newTrigger('ler').timeBased().everyMinutes(MINUTOS).create();
  lerAgora_();
  Logger.log('Ligado. Agora faça a implantação (passo 3).');
  minhaChave();
}
function desligar() { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'ler') ScriptApp.deleteTrigger(t); }); }
/* O Google às vezes devolve aqui um endereço de implantação que não abre. Por isso o script mostra só a chave, e o URL sai da tela Implantar. */
function minhaChave() {
  Logger.log('Sua chave (não passe para ninguém): ' + (PropertiesService.getScriptProperties().getProperty('CHAVE') || 'ainda não existe. Execute "instalar".'));
}
function meuLink() { minhaChave(); }   // nome antigo
function ler() {
  const h = Number(Utilities.formatDate(new Date(), FUSO, 'H'));
  if (h < HORA_INI || h >= HORA_FIM) return;
  if (Number(PropertiesService.getScriptProperties().getProperty('PAUSA')) > Date.now()) return;
  lerAgora_();
}
function lerAgora_() {
  let parou = '';   // se o site recusar, não insiste nas outras páginas
  PAGINAS.forEach((pg, i) => {
    if (parou) { CacheService.getScriptCache().put('e_' + pg, parou, 21600); return; }
    if (i) Utilities.sleep(1500);
    parou = lerPagina_(pg);
  });
}
/* Lê uma página. Devolve o motivo se o site recusou e a leitura precisa parar. */
function lerPagina_(pg) {
  const c = CacheService.getScriptCache();
  let erro = '', parou = '';
  try {
    const r = UrlFetchApp.fetch('https://offvoos.com.br/' + pg, { muteHttpExceptions: true }), st = r.getResponseCode();
    if (st === 200) {
      const voos = extrair(r.getContentText('UTF-8'));
      if (voos.length) c.put('v_' + pg, JSON.stringify({ ts: Date.now(), voos: voos }), 21600);
      else erro = 'A página abriu, mas não achei voos.';
    } else {
      erro = 'O Offvoos respondeu ' + st + '.';
      if (st === 403 || st === 429) { parou = erro; PropertiesService.getScriptProperties().setProperty('PAUSA', String(Date.now() + 3600000)); }
    }
  } catch (e) { erro = 'Não consegui abrir o Offvoos.'; }
  c.put('e_' + pg, erro || '-', 21600);
  return parou;
}
/* Botão "Atualizar" do V-OPS: lê um aeroporto na hora. O Offvoos se atualiza a cada 3 minutos, então antes disso vale a leitura guardada. */
function naHora_(pg) {
  if (Number(PropertiesService.getScriptProperties().getProperty('PAUSA')) > Date.now()) return;
  const t = LockService.getScriptLock(); if (!t.tryLock(15000)) return;
  try {
    const c = CacheService.getScriptCache(), v = JSON.parse(c.get('v_' + pg) || '{}');
    if (Date.now() - Math.max(Number(v.ts) || 0, Number(c.get('a_' + pg)) || 0) < ESPERA_MIN * 60000) return;
    c.put('a_' + pg, String(Date.now()), 600);
    lerPagina_(pg);
  } finally { t.releaseLock(); }
}
function limpo_(s) { return String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
/* Uma linha da tabela por voo. Só o que o V-OPS usa. */
function extrair(html) {
  return (String(html).match(/<tr class="flight-row"[\s\S]*?<\/tr>/g) || []).map(tr => {
    const um = rx => limpo_((rx.exec(tr) || [])[1]);
    const dests = tr.split(/<span class="unit-pill"/).slice(1).map(d => [limpo_((/class="code">([\s\S]*?)<\/span>/.exec(d) || [])[1]), limpo_((/class="alias">([\s\S]*?)<\/span>/.exec(d) || [])[1]).replace(/^·\s*/, '')]);
    return { n: um(/class="col-flight">([\s\S]*?)<\/td>/).replace(/\D/g, ''), dia: (/data-scheduled-iso="(\d{4}-\d{2}-\d{2})/.exec(tr) || [])[1] || '', h: um(/class="time-main">([\s\S]*?)<\/div>/), dep: um(/class="time-actual">([\s\S]*?)<\/div>/).replace(/[^\d:]/g, ''), ac: um(/class="reg">([\s\S]*?)<\/div>/), mod: um(/class="model">([\s\S]*?)<\/div>/), cia: um(/class="company">([\s\S]*?)<\/div>/), d: dests, st: um(/class="status-pill[^"]*">([\s\S]*?)<\/span>/), t: um(/class="status-time[^>]*>([\s\S]*?)<\/div>/) };
  }).filter(v => v.n && v.h);
}
/* O V-OPS chama aqui. Sem a chave do link, não entrega nada. */
function doGet(e) {
  const saida = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const q = (e && e.parameter) || {}, k = PropertiesService.getScriptProperties().getProperty('CHAVE');
  if (!k || q.k !== k) return saida({ ok: false, err: 'link' });
  if (PAGINAS.indexOf(q.b) < 0) return saida({ ok: false, err: 'base' });
  if (q.agora === '1') naHora_(q.b);
  const c = CacheService.getScriptCache(), v = c.get('v_' + q.b), er = c.get('e_' + q.b);
  return saida({ ok: true, naHora: true, base: q.b, dados: v ? JSON.parse(v) : null, erro: er && er !== '-' ? er : '' });
}
if (typeof module !== 'undefined') module.exports = { extrair: extrair };
