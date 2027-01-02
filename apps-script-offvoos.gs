/**
 * V-OPS · LEITURA AUTOMÁTICA DO OFFVOOS E AVISOS NO CELULAR (Google Apps Script)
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
 * Para desligar tudo: execute a função "desligar".
 *
 * JÁ TINHA O SCRIPT? 1) Apague tudo, cole este arquivo e salve. 2) Execute "instalar" (a chave continua a mesma).
 *   3) Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar. O URL continua o mesmo. 4) Abra o V-OPS uma vez na conta de administrador.
 *
 * AVISOS NO CELULAR (com o V-OPS fechado): a cada 5 minutos o script vê se chegou a hora de algum aviso e manda direto ao navegador da pessoa,
 * pelo serviço de notificação do próprio navegador (Google, Mozilla, Apple ou Microsoft). É grátis e não usa chave do Firebase.
 * Aqui ficam só o endereço de notificação de cada aparelho, a unidade, a aeronave e os horários dos voos. Nunca passageiros.
 * Só entra quem está na equipe: o Firebase confere o login a cada hora.
 *
 * RADAR DAS AERONAVES (opcional): em Configurações do projeto → Propriedades do script, crie ADSB com a chave do adsb.lol. Sem ela, tudo funciona igual, só sem radar.
 */
const PAGINAS = ['jacarepagua', 'marica', 'cabo-frio', 'macae', 'sao-tome', 'vitoria'];   // apague os que não usar
const MINUTOS = 10, ESPERA_MIN = 3, HORA_INI = 5, HORA_FIM = 20, FUSO = 'America/Sao_Paulo';

function instalar() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CHAVE')) p.setProperty('CHAVE', Utilities.getUuid().replace(/-/g, ''));
  p.deleteProperty('PAUSA');
  desligar();
  ScriptApp.newTrigger('ler').timeBased().everyMinutes(MINUTOS).create();
  chaves_();
  ScriptApp.newTrigger('avisar').timeBased().everyMinutes(5).create();
  lerAgora_();
  Logger.log('Ligado. Agora faça a implantação (passo 3).');
  minhaChave();
}
function desligar() { ScriptApp.getProjectTriggers().forEach(t => { if (['ler', 'avisar'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); }); }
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
      if (voos.length) { try { mudou_(JSON.parse(c.get('v_' + pg) || '{}').voos, voos); } catch (x) {} }   // o aviso nunca atrapalha a leitura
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
  const q = (e && e.parameter) || {};
  /* Só diz se os avisos estão ligados e a chave PÚBLICA deles. A parte secreta nunca sai do script. */
  if (q.avisos === '1') return saida({ ok: true, avisos: { pub: chaves_().pub, radar: !!props_().getProperty('ADSB'), gat: ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'avisar') } });
  const k = PropertiesService.getScriptProperties().getProperty('CHAVE');
  if (!k || q.k !== k) return saida({ ok: false, err: 'link' });
  if (PAGINAS.indexOf(q.b) < 0) return saida({ ok: false, err: 'base' });
  if (q.agora === '1') naHora_(q.b);
  const c = CacheService.getScriptCache(), v = c.get('v_' + q.b), er = c.get('e_' + q.b);
  return saida({ ok: true, naHora: true, base: q.b, dados: v ? JSON.parse(v) : null, erro: er && er !== '-' ? er : '' });
}

/* ═════════════ AVISOS NO CELULAR ═════════════
   Guardado por conta (uid), nas propriedades do script: d_ = aparelhos, g_ = avisos com hora marcada, w_ = voos para vigiar, s_ = o que já foi mandado. */
const FIRESTORE = 'https://firestore.googleapis.com/v1/projects/v-ops-8aa9f/databases/(default)/documents/';
const SERVICOS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const ATRASO_MAX = 20 * 60000, MAX_APARELHOS = 5;
const props_ = () => PropertiesService.getScriptProperties();
const txt_ = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num_ = v => String(v || '').replace(/\D/g, '').replace(/^0+/, '');

/* Quem está pedindo? O Firebase só entrega este documento a quem tem login válido, está na equipe e não está bloqueado. */
function quem_(t) {
  t = String(t || ''); if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(t) || t.length > 4000) return '';
  const c = CacheService.getScriptCache(), k = 'q_' + b64_(sha_(bytes_(t)));
  const ja = c.get(k); if (ja) return ja;
  let uid = ''; try { uid = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(t.split('.')[1].replace(/=+$/, '') + '==='.slice((t.split('.')[1].length + 3) % 4))).getDataAsString('UTF-8')).user_id; } catch (e) {}
  if (!/^[A-Za-z0-9]{10,128}$/.test(uid || '')) return '';
  const r = UrlFetchApp.fetch(FIRESTORE + 'config/avisos', { headers: { Authorization: 'Bearer ' + t }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return '';
  c.put(k, uid, 1800);
  return uid;
}
/* O V-OPS chama aqui: liga ou desliga um aparelho, manda a agenda dos voos da pessoa ou pede um teste. */
function doPost(e) {
  const saida = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let q; try { q = JSON.parse(e.postData.contents); } catch (x) { return saida({ ok: false, err: 'pedido' }); }
  const uid = quem_(q.t); if (!uid) return saida({ ok: false, err: 'conta' });
  const t = LockService.getScriptLock(); if (!t.tryLock(20000)) return saida({ ok: false, err: 'ocupado' });
  if (q.r) { try { return saida(radarVoos_(q.r)); } catch (x) { return saida({ ok: false, err: 'radar' }); } finally { t.releaseLock(); } }
  let D;
  try {
    const p = props_(); D = JSON.parse(p.getProperty('d_' + uid) || '[]');
    if (q.sub) {
      const s = { e: txt_(q.sub.e, 1000), p: txt_(q.sub.p, 100), a: txt_(q.sub.a, 40), d: txt_(q.dev, 40), ts: Date.now() };
      if (!SERVICOS.test(s.e) || de64_(s.p).length !== 65 || de64_(s.a).length !== 16) return saida({ ok: false, err: 'aparelho' });
      D = D.filter(x => x.e !== s.e && x.d !== s.d); D.push(s); D = D.slice(-MAX_APARELHOS);
      p.setProperty('d_' + uid, JSON.stringify(D));
    }
    if (q.tira) { D = D.filter(x => x.e !== q.tira && x.d !== q.dev); if (D.length) p.setProperty('d_' + uid, JSON.stringify(D)); else ['d_', 'g_', 'w_', 's_'].forEach(k => p.deleteProperty(k + uid)); }
    if (D.length && Array.isArray(q.g)) {
      const lim = Date.now() + 3 * 864e5;
      p.setProperty('g_' + uid, JSON.stringify(q.g.slice(0, 30).map(x => ({ i: txt_(x.i, 90), v: txt_(x.v, 60), t: Number(x.t) || 0, h: txt_(x.h, 50), x: txt_(x.x, 90), a: x.a === 'md' ? 'md' : 'st' })).filter(x => x.i && x.h && x.t > Date.now() - ATRASO_MAX && x.t < lim)));
      p.setProperty('w_' + uid, JSON.stringify((Array.isArray(q.w) ? q.w : []).slice(0, 30).map(x => ({ n: num_(x.n).slice(0, 12), d: txt_(x.d, 10), v: txt_(x.v, 60), x: txt_(x.x, 90), p: PREFIXO.test(x.p) ? x.p : '', e: Number(x.e) || 0, m: Math.min(600, Math.max(0, Number(x.m) || 0)) })).filter(x => x.n)));
    }
  } catch (x) { return saida({ ok: false, err: 'cheio' }); } finally { t.releaseLock(); }
  if (q.teste) {
    const eu = D.filter(x => x.d === q.dev); if (!eu.length) return saida({ ok: false, err: 'aparelho', n: D.length });
    Utilities.sleep(15000);   // dá tempo de fechar o V-OPS
    const r = mandar_([{ uid: uid, s: eu[0], m: { i: 'teste', h: 'Os avisos do V-OPS estão chegando', x: 'Este é só um teste.' } }])[0];
    return saida({ ok: r.ok, err: r.ok ? '' : 'envio', cod: r.cod, n: D.length });
  }
  return saida({ ok: true, n: D.length });
}

/* Compara duas leituras do mesmo aeroporto. Só o que muda o trabalho: horário, aeronave e voo que não sai como previsto. */
function mudancas_(velho, novo) {
  const A = {}, L = [], hoje = Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); (velho || []).forEach(v => { A[v.n + v.dia] = v; });
  (novo || []).forEach(b => {
    const a = A[b.n + b.dia]; if (!a || b.dia !== hoje) return;
    const add = (k, h) => L.push({ n: num_(b.n), d: b.dia, i: 'mud-' + num_(b.n) + '-' + k, h: h });
    if (a.h !== b.h && a.h && b.h) add(b.h, 'Horário mudou: ' + a.h + ' → ' + b.h);
    if (a.ac !== b.ac && a.ac && b.ac) add(b.ac, 'Aeronave mudou: ' + a.ac + ' → ' + b.ac);
    const F = { CANCELADO: 'Voo cancelado', TRANSFERIDO: 'Voo transferido para outro dia', ATRASADO: 'Voo atrasado', INTERROMPIDO: 'Voo interrompido', ANEXADO: 'Voo anexado a outro' }, sb = String(b.st).toUpperCase().trim();
    if (F[sb] && sb !== String(a.st).toUpperCase().trim()) add(sb, F[sb]);
  });
  return L;
}
/* Guarda na fila; quem manda é o "avisar". */
function mudou_(velho, novo) {
  const L = mudancas_(velho, novo); if (!L.length) return;
  const c = CacheService.getScriptCache(), f = JSON.parse(c.get('fila') || '[]');
  c.put('fila', JSON.stringify(f.concat(L.map(x => Object.assign({ ts: Date.now() }, x))).slice(-80)), 3600);
}
/* Roda a cada 5 minutos. */
function avisar() {
  const t = LockService.getScriptLock(); if (!t.tryLock(10000)) return;
  try {
    const p = props_(), P = p.getProperties(), c = CacheService.getScriptCache(), agora = Date.now(), env = [], S = {};
    const fila = JSON.parse(c.get('fila') || '[]').filter(x => agora - x.ts < ATRASO_MAX);
    const quero = {}; Object.keys(P).filter(k => k.indexOf('w_') === 0 && P['d_' + k.slice(2)]).forEach(k => JSON.parse(P[k]).forEach(w => { if (w.p && Math.abs(agora - w.e) < 6 * 36e5) quero[w.p] = 1; }));
    let rad = { A: {} }; if (Object.keys(quero).length) { try { rad = radar_(Object.keys(quero)); } catch (x) { Logger.log('Radar: ' + x); } }   // o radar nunca atrapalha os outros avisos
    Object.keys(P).filter(k => k.indexOf('d_') === 0).forEach(k => {
      const uid = k.slice(2), D = JSON.parse(P[k]), s = JSON.parse(P['s_' + uid] || '{}'), M = [];
      JSON.parse(P['g_' + uid] || '[]').forEach(g => { if (g.t - 60000 <= agora && agora - g.t < ATRASO_MAX) M.push(g); });
      const W = JSON.parse(P['w_' + uid] || '[]');
      fila.forEach(f => { const w = W.filter(x => x.n === f.n && x.d === f.d)[0]; if (w) M.push({ i: f.i, v: w.v, h: f.h, x: w.x, a: 'st' }); });
      W.forEach(w => radarAvisos_(w, rad.A[w.p], agora).forEach(x => M.push(x)));
      const vistos = {};
      M.forEach(m => { const id = m.i + '@' + (m.t || ''); if (s[id] || vistos[id]) return; vistos[id] = 1; D.forEach(d => env.push({ uid: uid, s: d, m: m, id: id })); });
      S[uid] = s;
    });
    if (!env.length) return;
    const R = mandar_(env), mexeu = {}, fora = {};
    R.forEach((r, i) => {
      const x = env[i];
      if (r.ok) { S[x.uid][x.id] = agora; mexeu[x.uid] = 1; }
      if (r.cod === 404 || r.cod === 410) (fora[x.uid] = fora[x.uid] || []).push(x.s.e);   // a pessoa desligou ou saiu neste aparelho
    });
    Object.keys(mexeu).forEach(u => { const s = S[u]; Object.keys(s).forEach(k => { if (agora - s[k] > 864e5) delete s[k]; }); p.setProperty('s_' + u, JSON.stringify(s)); });
    Object.keys(fora).forEach(u => { const D = JSON.parse(P['d_' + u]).filter(x => fora[u].indexOf(x.e) < 0); if (D.length) p.setProperty('d_' + u, JSON.stringify(D)); else ['d_', 'g_', 'w_', 's_'].forEach(k => p.deleteProperty(k + u)); });
  } finally { t.releaseLock(); }
}
/* Manda cada aviso cifrado: só o navegador da pessoa consegue ler. */
function mandar_(L) {
  const K = chaves_(), J = {}, out = [];
  for (let i = 0; i < L.length; i += 40) {
    const Q = L.slice(i, i + 40).map(x => {
      const o = /^https:\/\/[^/]+/.exec(x.s.e)[0];
      J[o] = J[o] || jwt_(o, K);
      return { url: x.s.e, method: 'post', contentType: 'application/octet-stream', muteHttpExceptions: true,
        headers: { 'Content-Encoding': 'aes128gcm', TTL: '1800', Urgency: 'high', Authorization: 'vapid t=' + J[o] + ', k=' + K.pub },
        payload: sinal_(cifra_(bytes_(JSON.stringify({ i: x.m.i, v: x.m.v || '', h: x.m.h, x: x.m.x || '', a: x.m.a || '' })), de64_(x.s.p), de64_(x.s.a))) };
    });
    let R; try { R = UrlFetchApp.fetchAll(Q); } catch (e) { R = Q.map(q => { try { return UrlFetchApp.fetch(q.url, q); } catch (x) { return null; } }); }
    R.forEach(r => { const cod = r ? r.getResponseCode() : 0; out.push({ ok: cod >= 200 && cod < 300, cod: cod }); if (cod < 200 || cod >= 300) Logger.log('Aviso recusado: ' + cod + ' ' + (r ? r.getContentText().slice(0, 200) : '')); });
  }
  return out;
}

/* ═════════════ RADAR DAS AERONAVES (adsb.lol, licença ODbL 1.0) ═════════════
   Só funciona com a propriedade do script ADSB (a chave do adsb.lol): Configurações do projeto → Propriedades do script. A chave nunca sai daqui.
   Uma consulta pega todas as aeronaves da costa; o trajeto do dia só é pedido quando uma aeronave acompanhada aparece ou some do sinal.
   Em alto-mar não há sinal: o que não foi visto fica sem resposta, nunca é inventado. */
const ADSB = 'https://api.adsb.lol', RAD_CADA = 4 * 60000, RAD_COTA = 450, RAD_BR = 3 * 36e5;
const RAD_BASES = { SBJR: [-22.987, -43.37], SBMI: [-22.919, -42.829], SBCB: [-22.921, -42.074], SBME: [-22.343, -41.766], SBFS: [-22.03, -41.07], SBVT: [-20.258, -40.286] };
const PREFIXO = /^P[A-Z]-[A-Z]{3}$/;
/* Distância em milhas náuticas e rumo em graus, de a para b. */
function dist_(a, b) { const p = Math.PI / 180, x = Math.pow(Math.sin((b[0] - a[0]) * p / 2), 2) + Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.pow(Math.sin((b[1] - a[1]) * p / 2), 2); return 6880.2 * Math.asin(Math.sqrt(x)); }
function rumo_(a, b) { const p = Math.PI / 180, d = (b[1] - a[1]) * p; return (Math.atan2(Math.sin(d) * Math.cos(b[0] * p), Math.cos(a[0] * p) * Math.sin(b[0] * p) - Math.sin(a[0] * p) * Math.cos(b[0] * p) * Math.cos(d)) / p + 360) % 360; }
function basePerto_(pos) { let m = ''; Object.keys(RAD_BASES).forEach(b => { if (!m || dist_(pos, RAD_BASES[b]) < dist_(pos, RAD_BASES[m])) m = b; }); return m; }
/* Trajeto do dia → decolagens (D) e pousos (P) vistos perto de um aeroporto. a = 1 quando o sinal começou ou acabou já no ar (hora aproximada). */
function pernas_(j, agora) {
  const T = (j && Array.isArray(j.trace) ? j.trace : []).map(q => ({ t: (Number(j.timestamp) + q[0]) * 1000, p: [q[1], q[2]], c: q[3] === 'ground', alt: Number(q[3]) || 0, v: q[4] == null ? 100 : Number(q[4]) })).filter(q => q.p[0] && q.t > agora - 20 * 36e5 && q.t < agora + 6e5);
  const ev = [], S = []; T.forEach(q => { const u = S[S.length - 1]; if (!u || q.t - u[u.length - 1].t > 3e5) S.push([q]); else u.push(q); });
  const junto = (q, mi) => { const b = basePerto_(q.p); return dist_(q.p, RAD_BASES[b]) <= mi ? b : ''; };
  S.forEach(L => {
    let ar = null, chao = null;
    L.forEach((q, i) => {
      const solo = q.c || q.v < 35 && q.alt < 700 && !!junto(q, 1.5);
      if (solo) { if (ar) { const b = junto(q, 3); if (b) ev.push({ k: 'P', t: q.t, b: b }); ar = null; } chao = q; return; }
      if (ar) return; ar = q;
      if (chao) { const b = junto(chao, 3); if (b) ev.push({ k: 'D', t: q.t, b: b }); }
      else if (!i && q.alt < 3000) { const b = junto(q, 12), f = L[Math.min(L.length - 1, 12)]; if (b && dist_(f.p, RAD_BASES[b]) > dist_(q.p, RAD_BASES[b])) ev.push({ k: 'D', t: q.t - dist_(q.p, RAD_BASES[b]) * 3e4, b: b, a: 1 }); }
    });
    const u = L[L.length - 1];
    if (ar && u.alt < 2000 && u.t < agora - 45e3) { const b = junto(u, 5), a = L[Math.max(0, L.length - 13)]; if (b && dist_(a.p, RAD_BASES[b]) > dist_(u.p, RAD_BASES[b])) ev.push({ k: 'P', t: u.t + dist_(u.p, RAD_BASES[b]) * 36e3, b: b, a: 1 }); }
  });
  ev.sort((a, b) => a.t - b.t);
  for (let i = ev.length - 2; i >= 0; i--) if (ev[i].k === 'D' && ev[i + 1].k === 'P' && ev[i + 1].t - ev[i].t < 4 * 6e4) ev.splice(i, 2);   // pulo curto no pátio não é voo
  return ev.slice(-20);
}
/* Uma leitura da área para uma aeronave. Devolve o novo estado; "pede" = vale buscar o trajeto agora. */
function passo_(a, x, agora) {
  a = a || { ev: [] }; const s = { ev: a.ev || [], h: x ? x.h : a.h, u: a.u || null, vis: !!x, c: false };
  if (x) {
    const d = s.ev.filter(e => e.k === 'D').slice(-1)[0], casa = d ? d.b : basePerto_(x.p), D = dist_(x.p, RAD_BASES[casa]), ant = a.u && agora - a.u.t < 12 * 6e4 && a.u.b === casa ? a.u.d : null;
    const dif = Math.abs((rumo_(x.p, RAD_BASES[casa]) - x.r + 540) % 360 - 180);
    s.c = x.c; s.u = { t: agora, b: casa, d: Math.round(D), v: !x.c && x.v > 60 && D > 2 && D < 110 && dif < 40 && (ant == null ? D > 15 : ant > D + 2) ? 1 : 0 };
    if (s.u.v) s.u.e = agora + (D / x.v * 60 + 4) * 6e4;
  }
  s.pede = s.vis !== !!a.vis || s.c !== !!a.c;
  return s;
}
/* O que o radar sabe de um voo. e = saída prevista, m = minutos de ida e volta da unidade (0 = não sei). */
function caso_(a, e, m, agora) {
  const ev = a && a.ev || [], r = {}, D = ev.filter(x => x.k === 'D' && x.t >= e - 25 * 6e4 && x.t <= e + 4 * 36e5)[0];
  const u = a && a.u, vol = u && u.v && agora - u.t < 11 * 6e4 ? u : null;
  if (D) {
    r.dec = D.t; if (D.a) r.da = 1; const P = ev.filter(x => x.k === 'P' && x.t > D.t)[0];
    if (P) { r.pou = P.t; if (P.a) r.pa = 1; } else if (vol && vol.t > D.t + 5 * 6e4) { r.eta = vol.e; r.mi = vol.d; }
    const L = r.pou || r.eta; if (m) r.prev = D.t + m * 6e4;
    if (L && m && L < r.prev - Math.max(20, m / 4) * 6e4) r.cedo = 1;
  } else if (agora < e + 4 * 36e5) {
    const ult = ev[ev.length - 1]; let L = 0;
    if (ult && ult.k === 'P' && ult.t > e - 6 * 36e5 && (!vol || vol.t <= ult.t)) L = r.apou = ult.t; else if (vol) { L = r.aeta = vol.e; r.mi = vol.d; }
    if (L) { r.de = L + 30 * 6e4; r.ate = L + 40 * 6e4; r.risco = r.de > e ? 2 : r.ate > e ? 1 : 0; }
  }
  return r;
}
function radPede_(rota, R) {
  if (R.pausa > Date.now() || R.n >= RAD_COTA) return null;
  R.n++; const r = UrlFetchApp.fetch(ADSB + rota, { headers: { 'x-api-key': props_().getProperty('ADSB') }, muteHttpExceptions: true }), c = r.getResponseCode();
  if (c === 200) { R.erro = ''; try { return JSON.parse(r.getContentText()); } catch (e) { return null; } }
  if (c !== 404) { R.erro = c === 401 || c === 403 ? 'chave' : c === 429 ? 'limite' : 'fora'; R.pausa = Date.now() + (c === 429 || c === 401 || c === 403 ? 36e5 : 10 * 6e4); }
  return null;
}
/* Lê o radar (no máximo a cada 4 minutos) e devolve o estado. Quem chama já está com a trava do script. */
function radar_(quero) {
  if (!props_().getProperty('ADSB')) return { erro: 'sem', A: {} };
  const c = CacheService.getScriptCache(), agora = Date.now(), dia = new Date(agora - RAD_BR).toISOString().slice(0, 10), h = new Date(agora - RAD_BR).getUTCHours();
  let R = JSON.parse(c.get('radar') || '{}'); if (R.dia !== dia) R = { dia: dia, ts: 0, n: 0, pausa: 0, erro: '', A: {}, Q: {} };
  const novo = {}; quero.forEach(p => { if (PREFIXO.test(p) && !R.Q[p]) R.Q[p] = novo[p] = 1; });
  const Q = R.Q, velho = agora - R.ts >= RAD_CADA && h >= HORA_INI && h < HORA_FIM + 1;
  if (!Object.keys(Q).length || !velho && !Object.keys(novo).length) return R;
  if (velho) {
    const j = radPede_('/v2/point/-22.3/-42.2/250', R);
    if (j && Array.isArray(j.ac)) {
      R.ts = agora; const V = {};
      j.ac.forEach(x => { const p = String(x.r || '').toUpperCase(); if (PREFIXO.test(p) && (Q[p] || R.A[p] || x.category === 'A7') && x.lat != null && !(x.seen_pos > 90)) V[p] = { h: String(x.hex || ''), p: [x.lat, x.lon], c: x.alt_baro === 'ground', v: Number(x.gs) || 0, r: Number(x.track) || 0 }; });
      Object.keys(Object.assign({}, R.A, V)).forEach(p => { const s = passo_(R.A[p], V[p], agora); if (!Q[p]) { s.pede = false; } R.A[p] = Object.assign(s, { ir: s.pede || R.A[p] && R.A[p].ir }); });
    }
  }
  Object.keys(novo).forEach(p => { if (R.A[p] && R.A[p].h) R.A[p].ir = true; });
  let n = 0;
  Object.keys(Q).forEach(p => {
    const a = R.A[p]; if (!a || !a.ir || !/^[0-9a-f]{6}$/.test(a.h) || n >= 8) return; n++;
    const antes = R.erro, t = radPede_('/1/trace/full/' + a.h, R); if (t) a.ev = pernas_(t, agora); if (t || !R.erro || antes) a.ir = false;
  });
  Object.keys(R.A).forEach(p => { delete R.A[p].pede; });
  c.put('radar', JSON.stringify(R), 21600);
  return R;
}
/* Resposta para o V-OPS: [{ p: prefixo, e: saída, m: minutos }] → o caso de cada voo, na mesma ordem. */
function radarVoos_(L) {
  L = (Array.isArray(L) ? L : []).slice(0, 12).map(x => ({ p: txt_(x && x.p, 8), e: Number(x && x.e) || 0, m: Math.min(600, Math.max(0, Number(x && x.m) || 0)) }));
  const agora = Date.now(), R = radar_(L.filter(x => Math.abs(agora - x.e) < 6 * 36e5).map(x => x.p));
  return { ok: true, radar: { ts: R.ts || 0, erro: R.erro || '', L: L.map(x => PREFIXO.test(x.p) ? caso_(R.A[x.p], x.e, x.m, agora) : {}) } };
}
/* Avisos do radar para um voo assumido: voltando, ou voltou cedo demais. Cada um sai uma vez só. */
function radarAvisos_(w, a, agora) {
  if (!w.p || !w.e || Math.abs(agora - w.e) > 6 * 36e5) return []; const r = caso_(a, w.e, w.m, agora), hh = t => Utilities.formatDate(new Date(t), FUSO, 'HH:mm'), o = [];
  const poe = (k, h, x) => o.push({ i: 'rad-' + w.n + '-' + k, v: w.v, h: h, x: txt_(x + w.x, 120), a: 'st' });
  if (r.cedo && agora - (r.pou || agora) < 36e5) poe('cedo', w.p + (r.pou ? ' voltou às ' + hh(r.pou) : ' está voltando') + ', antes do previsto', 'Era perto de ' + hh(r.prev) + '. Confirme com a companhia. ');
  else if (r.eta) poe('volta', w.p + ' está voltando', 'Pouso perto de ' + hh(r.eta) + '. ');
  else if (r.aeta) poe('antes', 'Sua aeronave está voltando', w.p + ' pousa perto de ' + hh(r.aeta) + (r.risco ? '. Seu voo pode atrasar. ' : '. '));
  return o;
}

/* ───────── Criptografia do Web Push (RFC 8291 e 8292) ─────────
   O Apps Script não tem curva P-256 nem AES-GCM prontos; por isso estão aqui. Conferido em tests/avisos-4_86_0.test.js. */
/* O editor do Google recusa números escritos como "1n" ao salvar. Por isso todos nascem aqui, com BigInt(). */
const N0 = BigInt(0), N1 = BigInt(1), N2 = BigInt(2), N3 = BigInt(3), N4 = BigInt(4), N8 = BigInt(8), N96 = BigInt(96), N120 = BigInt(120), N127 = BigInt(127), N192 = BigInt(192), N224 = BigInt(224), N225 = BigInt(225), N255 = BigInt(255), N256 = BigInt(256);
const Pp = (N1 << N256) - (N1 << N224) + (N1 << N192) + (N1 << N96) - N1, Pn = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'), Pb = BigInt('0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b');
const PG = [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];
const mod_ = (a, m) => { const r = a % m; return r < N0 ? r + m : r; };
function inv_(a, m) { let r0 = m, r1 = mod_(a, m), t0 = N0, t1 = N1; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [t0, t1] = [t1, t0 - q * t1]; } return mod_(t0, m); }
/* Pontos em coordenadas jacobianas [X, Y, Z]; Z = 0 é o infinito. */
function dobra_(P) {
  const [X, Y, Z] = P; if (!Z) return P;
  const d = Z * Z % Pp, g = Y * Y % Pp, b = X * g % Pp, a = mod_(N3 * (X - d) * (X + d), Pp), x = mod_(a * a - N8 * b, Pp);
  return [x, mod_(a * (N4 * b - x) - N8 * g * g, Pp), mod_(N2 * Y * Z, Pp)];
}
function soma_(P, Q) {
  if (!P[2]) return Q; if (!Q[2]) return P;
  const z1 = P[2] * P[2] % Pp, z2 = Q[2] * Q[2] % Pp, u1 = P[0] * z2 % Pp, u2 = Q[0] * z1 % Pp, s1 = P[1] * Q[2] * z2 % Pp, s2 = Q[1] * P[2] * z1 % Pp;
  if (u1 === u2) return s1 === s2 ? dobra_(P) : [N1, N1, N0];
  const h = mod_(u2 - u1, Pp), r = mod_(s2 - s1, Pp), h2 = h * h % Pp, h3 = h * h2 % Pp, v = u1 * h2 % Pp, x = mod_(r * r - h3 - N2 * v, Pp);
  return [x, mod_(r * (v - x) - s1 * h3, Pp), h * P[2] * Q[2] % Pp];
}
function vezes_(k, P) {
  let R = [N1, N1, N0], Q = [P[0], P[1], N1]; for (; k; k >>= N1) { if (k & N1) R = soma_(R, Q); Q = dobra_(Q); }
  const i = inv_(R[2], Pp), i2 = i * i % Pp; return [R[0] * i2 % Pp, R[1] * i2 * i % Pp];
}
const num2b_ = (n, t) => { const o = []; for (let i = t - 1; i >= 0; i--) o.push(Number((n >> BigInt(8 * i)) & N255)); return o; };
const b2num_ = b => b.reduce((a, x) => (a << N8) | BigInt(x), N0);
const ponto2b_ = P => [4].concat(num2b_(P[0], 32), num2b_(P[1], 32));
function b2ponto_(b) {
  const x = b2num_(b.slice(1, 33)), y = b2num_(b.slice(33)); if (b[0] !== 4 || b.length !== 65 || mod_(y * y - x * x * x + N3 * x - Pb, Pp) !== N0) throw new Error('ponto inválido');
  return [x, y];
}
const sem_ = a => a.map(x => x & 255), sinal_ = a => a.map(x => (x > 127 ? x - 256 : x));   // o Google usa bytes de -128 a 127
const bytes_ = s => sem_(Utilities.newBlob(s).getBytes());
const sha_ = b => sem_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sinal_(b)));
const hmac_ = (k, b) => sem_(Utilities.computeHmacSha256Signature(sinal_(b), sinal_(k)));
const b64_ = b => Utilities.base64EncodeWebSafe(sinal_(b)).replace(/=+$/, '');
const de64_ = s => { s = String(s).replace(/=+$/, ''); try { return sem_(Utilities.base64DecodeWebSafe(s + '==='.slice((s.length + 3) % 4))); } catch (e) { return []; } };
const acaso_ = () => sha_(bytes_([1, 2, 3, 4].map(() => Utilities.getUuid()).join('')));   // getUuid é sorteado pelo Google: 488 bits
const escalar_ = b => mod_(b2num_(b), Pn - N1) + N1;
/* Cria a chave dos avisos uma vez só. Trocar a chave desligaria todos os aparelhos. */
function chaves_() {
  const p = props_(); let k = p.getProperty('AVISOS');
  if (!k) {
    const t = LockService.getScriptLock(), meu = t.hasLock(); if (!meu) t.waitLock(20000);
    try { k = p.getProperty('AVISOS'); if (!k) { const d = escalar_(acaso_()); k = JSON.stringify({ d: d.toString(16), pub: b64_(ponto2b_(vezes_(d, PG))) }); p.setProperty('AVISOS', k); } } finally { if (!meu) t.releaseLock(); }
  }
  return JSON.parse(k);
}
function jwt_(origem, K) {
  const d = BigInt('0x' + K.d), t = b64_(bytes_('{"typ":"JWT","alg":"ES256"}')) + '.' + b64_(bytes_(JSON.stringify({ aud: origem, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://frostyvex.github.io/v-ops/' }))), z = b2num_(sha_(bytes_(t)));
  for (;;) {
    const k = escalar_(hmac_(num2b_(d, 32), num2b_(z, 32).concat(acaso_()))), r = mod_(vezes_(k, PG)[0], Pn), s = mod_(inv_(k, Pn) * (z + r * d), Pn);
    if (r && s) return t + '.' + b64_(num2b_(r, 32).concat(num2b_(s, 32)));
  }
}
function cifra_(dados, pub, auth, teste) {
  const d = teste ? teste.d : escalar_(acaso_()), sal = teste ? teste.sal : acaso_().slice(0, 16), eu = ponto2b_(vezes_(d, PG)), seg = num2b_(vezes_(d, b2ponto_(pub))[0], 32);
  const ikm = hmac_(hmac_(auth, seg), bytes_('WebPush: info\u0000').concat(pub, eu, [1])), prk = hmac_(sal, ikm);
  const cek = hmac_(prk, bytes_('Content-Encoding: aes128gcm\u0000').concat([1])).slice(0, 16), iv = hmac_(prk, bytes_('Content-Encoding: nonce\u0000').concat([1])).slice(0, 12);
  return sal.concat([0, 0, 16, 0, 65], eu, gcm_(cek, iv, dados.concat([2])));
}
let SBOX_ = null;
function aes_(chave) {
  const x2 = a => ((a << 1) ^ (a & 128 ? 27 : 0)) & 255;
  if (!SBOX_) { SBOX_ = [99]; let p = 1, q = 1; do { p = p ^ x2(p); q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9; const r = n => ((q << n) | (q >> (8 - n))) & 255; SBOX_[p] = q ^ r(1) ^ r(2) ^ r(3) ^ r(4) ^ 99; } while (p !== 1); }
  const w = chave.slice(); let rc = 1;
  for (let i = 16; i < 176; i += 4) { let t = w.slice(i - 4, i); if (i % 16 === 0) { t = [SBOX_[t[1]] ^ rc, SBOX_[t[2]], SBOX_[t[3]], SBOX_[t[0]]]; rc = x2(rc); } for (let j = 0; j < 4; j++) w.push(w[i - 16 + j] ^ t[j]); }
  return b => {
    let s = b.map((x, i) => x ^ w[i]);
    for (let r = 1; r <= 10; r++) {
      s = s.map((_, i) => SBOX_[s[(i + 4 * (i % 4)) % 16]]);
      if (r < 10) s = s.map((_, i) => { const c = i - i % 4, a = s[i], n = s[c + (i + 1) % 4]; return x2(a) ^ x2(n) ^ n ^ s[c + (i + 2) % 4] ^ s[c + (i + 3) % 4]; });
      s = s.map((x, i) => x ^ w[16 * r + i]);
    }
    return s;
  };
}
function gcm_(chave, iv, dados) {
  const E = aes_(chave), H = b2num_(E(new Array(16).fill(0))), R = N225 << N120, bloco = n => E(iv.concat(num2b_(BigInt(n), 4)));
  const mul = x => { let z = N0, v = H; for (let i = N127; i >= N0; i--) { if ((x >> i) & N1) z ^= v; v = v & N1 ? (v >> N1) ^ R : v >> N1; } return z; };
  const c = []; for (let i = 0; i < dados.length; i += 16) { const k = bloco(2 + i / 16); dados.slice(i, i + 16).forEach((x, j) => c.push(x ^ k[j])); }
  let g = N0; for (let i = 0; i < c.length; i += 16) { const b = c.slice(i, i + 16); while (b.length < 16) b.push(0); g = mul(g ^ b2num_(b)); }
  g = mul(g ^ BigInt(c.length * 8));
  const k1 = bloco(1); return c.concat(num2b_(g, 16).map((x, i) => x ^ k1[i]));
}
if (typeof module !== 'undefined') module.exports = { extrair: extrair, mudancas: mudancas_, avisar: avisar, doPost: doPost, doGet: doGet, chaves: chaves_, jwt: jwt_, cifra: cifra_, mudou: mudou_, mandar: mandar_, sinal: sinal_, pernas: pernas_, caso: caso_, radar: radar_, radarAvisos: radarAvisos_ };
