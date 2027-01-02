/* V-OPS Diagnostics 2.0 · painel de diagnóstico global: problemas agrupados, teste do aparelho e registro completo.
   Persistência local por dispositivo; os erros também passam por vops-uso.js, que limpa e envia ao administrador; não registra manifesto, nomes, documentos, contatos ou valores de campos.
   O app pode registrar eventos explícitos por window.VOPSDiagnostics.log(...).
*/
(function (root, doc) {
  'use strict';
  if (root.VOPSDiagnostics && root.VOPSDiagnostics.version) return;

  const KEY = 'vops_diagnostics_v1';
  const MAX = 400;
  const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
  const levels = ['DEBUG', 'INFO', 'SUCCESS', 'WARN', 'ERROR'];
  let entries = [];
  let panel = null;
  let list = null;
  const COMPLETOS = 30;          /* só os erros mais novos guardam onde, passos e estado: o espaço do aparelho é dos voos */
  const abriu = Date.now();
  const passos = [];

  /* Últimos passos antes do erro. Só nome de tela e de botão do código: nunca texto da tela nem o que foi digitado. */
  function passo(txt) {
    const t = Date.now(), u = passos[passos.length - 1];
    if (u && u.x === txt && t - u.t < 5000) { u.n++; u.t = t; return; }
    passos.push({ t, x: String(txt).slice(0, 60), n: 1 }); if (passos.length > 10) passos.shift();
  }
  const ha = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 90 ? s + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h'; };

  /* Tela aberta, com o nome. Se dois segundos e meio depois ela continuar em branco, é erro. */
  function tela(nome) {
    passo('abriu ' + nome); log('INFO', 'NAVEGAÇÃO', 'Abriu ' + nome + '.');
    clearTimeout(tela.t); tela.t = setTimeout(() => {
      const a = doc.getElementById('app'); if (!a || doc.hidden || doc.documentElement.hasAttribute('data-vops-gate')) return;
      if (!a.textContent.trim() && !a.querySelector('input,img,canvas,svg')) log('ERROR', 'TELA VAZIA', 'A tela ' + nome + ' abriu em branco.', null, { stack: '' });
    }, 2500);
  }

  /* "função arquivo:linha:coluna", do lugar do erro para quem chamou. Vale para Chrome, Firefox e Safari. */
  function pilha(erro) {
    const L = [];
    String(erro && erro.stack || '').split('\n').forEach(l => {
      const m = l.match(/^\s*(?:at\s+)?(?:(.*?)\s*[@(])?((?:https?|blob|chrome-extension|moz-extension|safari-web-extension|file):[^\s)]*?):(\d+):(\d+)\)?\s*$/);
      if (!m || /vops-diagnostics\.js/.test(m[2])) return;
      const fora = /extension:|userscript/i.test(m[2]), arq = fora ? 'script ou extensão do navegador' : (m[2].replace(/[?#].*$/, '').split('/').pop() || 'index.html').slice(0, 40);
      const fn = String(m[1] || '').replace(/^async\s+/, '').replace(/[^\w$.<>/ ]/g, '').slice(0, 40);
      L.push((fn ? fn + ' ' : '') + arq + ':' + m[3] + ':' + m[4]);
    });
    return L.slice(0, 6);
  }
  function gerente() { try { return String(JSON.parse(doc.getElementById('vops-assistant-bridge-v1').getAttribute('data-vops-userscript-ready')).manager || '').replace(/[^\w .-]/g, '').slice(0, 30); } catch (_) { return ''; } }
  function estado() {
    const c = navigator.connection || {}, r = [navigator.onLine === false ? 'sem internet' : 'com internet' + (c.effectiveType ? ' (' + c.effectiveType + ')' : '')];
    try { const s = root.VOPSCloud && root.VOPSCloud.state(); if (s) r.push('nuvem: ' + (!s.uid ? 'sem conta' : { ok: 'em dia', sync: 'enviando', err: 'com falha', off: 'sem conexão', cota: 'em pausa pelo limite' }[s.status] || String(s.status || '?').slice(0, 12))); } catch (_) {}
    if (doc.hidden) r.push('app fora da tela');
    r.push('janela ' + root.innerWidth + 'x' + root.innerHeight, 'aberto há ' + ha(Date.now() - abriu));
    const g = gerente(); if (g) r.push('scripts pelo ' + g);
    return r.join(', ');
  }
  function contexto(erro) {
    const t = Date.now();
    return { pilha: pilha(erro), passos: passos.slice(-8).map(p => ha(t - p.t) + ' antes: ' + p.x + (p.n > 1 ? ' (' + p.n + ' vezes)' : '')), estado: estado() };
  }

  function redact(value) {
    return String(value == null ? '' : value)
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[e-mail ocultado]')
      .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[documento ocultado]')
      .replace(/\b\+?\d[\d\s().-]{8,}\d\b/g, '[telefone ocultado]')
      .replace(/(https?:\/\/[^\s?#]+)[?#][^\s]*/gi, '$1')
      .slice(0, 700);
  }

  function safeDetails(value) {
    if (typeof value === 'string' && value) value = { error: value };
    if (!value || typeof value !== 'object') return '';
    const allowed = ['file', 'path', 'expectedPath', 'version', 'manager', 'browser', 'device', 'os', 'status', 'code', 'error', 'message', 'sizeKB', 'sizeBytes', 'ttlMinutes', 'source', 'event', 'line', 'column', 'unit', 'fieldCount', 'missing', 'reason'];
    const output = {};
    Object.keys(value).forEach(key => {
      if (!allowed.includes(key)) return;
      let v = value[key];
      if (Array.isArray(v)) v = v.slice(0, 12).map(x => redact(x));
      else if (typeof v === 'object' && v !== null) return;
      else if (typeof v === 'string') v = redact(v);
      output[key] = v;
    });
    try { return Object.keys(output).length ? JSON.stringify(output) : ''; } catch (_) { return ''; }
  }

  function save() {
    const cutoff = Date.now() - MAX_AGE;
    entries = entries.filter(item => item && Number(item.time) >= cutoff);
    /* passou do limite: saem primeiro as linhas comuns mais velhas; erro e aviso ficam */
    for (let i = 0; entries.length > MAX && i < entries.length;) { if (/^(ERROR|WARN)$/.test(entries[i].level)) i++; else entries.splice(i, 1); }
    entries = entries.slice(-MAX);
    let cheios = 0;
    for (let i = entries.length - 1; i >= 0; i--) if (entries[i].ctx && ++cheios > COMPLETOS) delete entries[i].ctx;
    try { root.localStorage.setItem(KEY, JSON.stringify(entries)); } catch (_) {}
    updateBadge();
  }

  function load() {
    try {
      const raw = root.localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      entries = Array.isArray(parsed) ? parsed.slice(-MAX) : [];
    } catch (_) { entries = []; }
    save();
  }

  /* A mesma coisa repetida em seguida vira uma linha só, com quantas vezes: as 400 linhas não se enchem de repetição. */
  function repetida(item) {
    if (!/^(ERROR|WARN)$/.test(item.level) && !/^(NUVEM|REDE)$/.test(item.area)) return null;   /* aberturas e toques ficam um a um: contam a história */
    for (let i = entries.length - 1; i >= 0 && i >= entries.length - 4; i--) {
      const e = entries[i];
      if (e.level === item.level && e.area === item.area && e.message === item.message && e.details === item.details && e.page === item.page && (e.v || '') === item.v && item.time - (e.fim || e.time) < 600000) return e;
    }
    return null;
  }
  const vezes = item => item.n > 1 ? ' (' + item.n + ' vezes, a última às ' + new Date(item.fim).toLocaleTimeString('pt-BR') + ')' : '';

  function log(level, area, message, details, erro, form) {
    const item = {
      time: form && form.time || Date.now(),
      level: levels.includes(String(level).toUpperCase()) ? String(level).toUpperCase() : 'INFO',
      area: redact(area || 'Aplicação'),
      message: redact(message || ''),
      details: safeDetails(details),
      page: location.pathname || '/',
      v: String(root.VOPS_VERSAO || '').slice(0, 20)
    };
    if (form) item.ctx = { pilha: [], passos: form.passos, estado: form.estado };   /* veio do formulário do Teams: passos e estado de lá */
    else if (item.level === 'ERROR' || item.area === 'TELA' || item.area === 'DESEMPENHO' || item.level === 'WARN' && item.area === 'TESTE COM VOCÊ') { try { item.ctx = contexto(erro || new Error()); } catch (_) {} }
    const antes = repetida(item);
    if (antes) { antes.n = (antes.n || 1) + 1; antes.fim = item.time; if (item.ctx) antes.ctx = item.ctx; } else entries.push(item);
    save();
    try { if (root.VOPSUso) root.VOPSUso.registra(item); } catch (_) {}
    if (panel && !panel.hidden) render();
    return item;
  }

  function formatTime(ms) {
    try { return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' }); }
    catch (_) { return new Date(ms).toISOString(); }
  }

  /* As quatro linhas de cada abertura viram uma só. */
  const ABRE = [[/^DIAGNÓSTICO$/, /inicializado/, 'V-OPS'], [/^V-DROPS$/, /^Módulo V-Drops carregado/, 'V-Drops'], [/^ASSISTANT$/, /^Userscript ativo/, 'script'], [/^ASSISTANT · INICIALIZAÇÃO$/, /^Userscript executado/, '']];
  function linhas(L) {
    const r = []; let ab = null;
    L.slice().sort((p, q) => p.time - q.time).forEach(item => {
      const q = ABRE.find(x => x[0].test(item.area) && x[1].test(item.message));
      if (!q) { ab = null; r.push(item); return; }
      let v = ''; try { v = JSON.parse(item.details).version || ''; } catch (_) {}
      if (!ab || q[2] === 'V-OPS' || item.time - ab.time > 60000) r.push(ab = { time: item.time, level: 'INFO', area: 'ABERTURA', message: 'Abriu o V-OPS', page: item.page, details: '' });
      if (q[2] === 'V-OPS') ab.message += ' ' + v; else if (q[2]) ab.message += ', ' + q[2] + ' ' + v;
    });
    return r;
  }
  /* O mesmo problema junta numa linha só, com o mesmo código que o administrador vê em Contas, Erros. */
  function codigoDe(item) { const U = root.VOPSUso, g = { a: U.limpa(item.area).slice(0, 60) || 'APP', m: U.limpa(item.message), d: U.detalhe(item.details) }; return [U.codigo(g), U.explica(g)]; }
  function problemas() {
    const G = {}, ordem = ['defeito', 'script', 'limite', 'aviso', 'internet', 'normal'];
    entries.forEach(item => {
      if (item.level !== 'ERROR' && item.level !== 'WARN') return;
      let c; try { c = codigoDe(item); } catch (_) { c = [item.area + item.message, { k: 'defeito', t: 'Falha', p: '', f: '' }]; }
      const g = G[c[0]] || (G[c[0]] = { cod: c[0], x: c[1], n: 0, de: item.time, item }), fim = item.fim || item.time;
      g.n += item.n || 1; g.ate = Math.max(g.ate || 0, fim); g.v0 = g.v0 || item.v || ''; g.v = item.v || g.v || ''; g.item = item; if (item.ctx) g.ctx = item.ctx;
    });
    const U = root.VOPSUso, agora = root.VOPS_VERSAO || '';
    return Object.keys(G).map(k => { const g = G[k]; g.parou = !!(g.v && U && U.versaoMenor(g.v, agora)) || !!(root.VOPSTestes && root.VOPSTestes.resolvido(g.item)); return g; })
      .sort((p, q) => p.parou - q.parou || ordem.indexOf(p.x.k) - ordem.indexOf(q.x.k) || q.ate - p.ate);
  }
  /* {"file":"/x.js","status":404} vira "arquivo: /x.js · resposta: 404". */
  const NOME = { file: 'arquivo', path: 'caminho', expectedPath: 'caminho esperado', version: 'versão', manager: 'gerenciador', browser: 'navegador', status: 'resposta', code: 'código', error: 'motivo', message: 'motivo', reason: 'motivo', line: 'linha', column: 'coluna', unit: 'unidade', missing: 'faltou', source: 'origem', event: 'evento' };
  function claro(d) { try { const o = JSON.parse(d); return Object.keys(o).filter(k => o[k] !== '' && o[k] != null).map(k => (NOME[k] || k) + ': ' + (Array.isArray(o[k]) ? o[k].join(', ') : o[k])).join(' · '); } catch (_) { return d || ''; } }
  function textoProblema(g) {
    const c = g.ctx || {}, r = [g.n + (g.n === 1 ? ' vez' : ' vezes') + ', ' + (g.n > 1 ? 'de ' + formatTime(g.de) + ' a ' + formatTime(g.ate) : 'em ' + formatTime(g.ate)) + (g.v ? ' · versão ' + (g.v0 && g.v0 !== g.v ? g.v0 + ' a ' : '') + g.v : '')];
    if (g.item.details) r.push('Detalhe: ' + claro(g.item.details));
    if (g.x.p) r.push('Por quê: ' + g.x.p, 'O que fazer: ' + g.x.f);
    if (c.pilha && c.pilha.length) r.push('Onde: ' + c.pilha.join(' ← ')); if (c.passos && c.passos.length) r.push('Antes do erro: ' + c.passos.join('; ')); if (c.estado) r.push('Estado: ' + c.estado);
    return r;
  }

  /* ── Teste do aparelho ── Nada aqui usa o Firestore: não gasta leitura nem gravação. Só números e nomes técnicos, nunca dado de voo. */
  let testes = null, testando = null, resumoAntes = '';
  const LIMITE = 5242880;   /* letras que o navegador guarda por site; o teste de gravação é o que vale */
  function ocupado() { let n = 0; try { for (let i = 0; i < root.localStorage.length; i++) { const k = root.localStorage.key(i); n += k.length + (root.localStorage.getItem(k) || '').length; } } catch (_) {} return n; }
  const mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
  const versaoDoArquivo = () => [].map.call(doc.querySelectorAll('script[src*="?v="]'), x => (x.getAttribute('src').match(/([\w.-]+)\?v=(\d+\.\d+\.\d+)$/) || []).slice(1)).filter(x => x[1] && x[1] !== root.VOPS_VERSAO);
  function testar() {
    if (testando) return testando;
    const R = [], T = (t, fn) => { const i = R.length; R.push({ t, k: 'atencao', d: 'Não respondeu a tempo.' }); return Promise.race([Promise.resolve().then(fn), new Promise(ok => setTimeout(() => ok(null), 7000))]).then(x => { if (x) R[i] = { t, k: x[0], d: x[1] }; }, e => { R[i] = { t, k: 'problema', d: redact(e && e.message || e) }; }); };
    const busca = (u, o) => (root.fetch.original || root.fetch).call(root, u, o), C = root.VOPSCloud;
    let servidor = 0;
    const site = T('Internet e site', async () => {
      if (navigator.onLine === false) return ['problema', 'O aparelho está sem internet.'];
      const t = Date.now(); let r; try { r = await busca('versao.js', { method: 'HEAD', cache: 'no-store' }); } catch (_) { return ['problema', 'O site do V-OPS não respondeu. A internet caiu ou está bloqueada.']; }
      const d = Date.now() - t, h = Date.parse(r.headers.get('date') || ''); if (h) servidor = h - t - d / 2;
      return [r.ok ? d > 3000 ? 'atencao' : 'ok' : 'problema', r.ok ? 'Respondeu em ' + (d < 1000 ? d + ' ms' : (d / 1000).toFixed(1).replace('.', ',') + ' s') + (d > 3000 ? '. A internet está lenta.' : '.') : 'O site respondeu com erro ' + r.status + '.'];
    });
    const L = [site,
      T('Versão', async () => {
        let p = ''; try { p = ((await (await busca('versao.js?confere=1', { cache: 'no-cache' })).text()).match(/VOPS_VERSAO='([\d.]+)'/) || [])[1] || ''; } catch (_) {}
        const v = root.VOPS_VERSAO || '?'; return !p ? ['atencao', 'Aberta: ' + v + '. Não consegui ver a publicada.'] : p === v ? ['ok', v + ', a mais nova.'] : ['atencao', 'Aberta: ' + v + '. Publicada: ' + p + '. Recarregue o V-OPS.'];
      }),
      T('Arquivos', async () => { const x = versaoDoArquivo(); return x.length ? ['problema', 'Arquivos de outra versão: ' + x.map(q => q.join(' ')).slice(0, 5).join(', ') + '. Recarregue o V-OPS.'] : ['ok', 'Todos da mesma versão.']; }),
      T('Nuvem', async () => {
        const s = C.state(), f = C.core.pendentes(); let velho = 0; try { JSON.parse(root.localStorage.getItem('loc6u_' + s.uid + '_q') || '[]').forEach(x => { if (x && x.upd && (!velho || x.upd < velho)) velho = x.upd; }); } catch (_) {}
        if (!s.uid) return ['atencao', 'Sem conta: tudo fica só neste aparelho.'];
        const fila = f ? f + (f === 1 ? ' item espera' : ' itens esperam') + ' para subir' + (velho ? ', o mais antigo há ' + ha(Date.now() - velho) : '') + '.' : 'Nada esperando para subir.';
        if (s.status === 'cota') return ['atencao', 'Em pausa pelo limite grátis do Firebase. ' + fila];
        if (s.status === 'err') return ['problema', redact(s.msg || 'Falha na sincronização.') + ' ' + fila];
        return [s.status === 'off' || velho && Date.now() - velho > 600000 ? 'atencao' : 'ok', (s.status === 'off' ? 'Sem conexão. ' : '') + fila + (s.lastOk ? ' Última confirmação há ' + ha(Date.now() - s.lastOk) + '.' : '')];
      }),
      T('Espaço no aparelho', async () => {
        const n = ocupado(), p = Math.round(n / LIMITE * 100), txt = mb(n) + ' de cerca de 5 MB (' + p + '%).'; let grava = true;
        try { root.localStorage.setItem('vops_teste_espaco', 'x'.repeat(50000)); } catch (_) { grava = false; } try { root.localStorage.removeItem('vops_teste_espaco'); } catch (_) {}
        return grava ? [p >= 80 ? 'atencao' : 'ok', txt + (p >= 80 ? ' Está enchendo.' : '')] : ['problema', txt + ' Não cabe mais nada: o que você digitar pode não ser salvo.'];
      }),
      T('Voos salvos', async () => {
        let I = []; try { I = JSON.parse(root.localStorage.getItem('loc6i') || '[]'); } catch (_) { return ['problema', 'A lista de voos deste aparelho não pôde ser lida.']; }
        let falta = 0, ruim = 0, n = 0; (Array.isArray(I) ? I : []).forEach(x => { if (!x || !x.id) return; n++; const t = root.localStorage.getItem('loc6_' + x.id); if (t == null) { falta++; return; } try { if (!JSON.parse(t)) ruim++; } catch (_) { ruim++; } });
        return ruim || falta ? ['problema', n + ' na lista' + (falta ? ', ' + falta + ' sem os dados' : '') + (ruim ? ', ' + ruim + ' com dado quebrado' : '') + '.'] : ['ok', n + (n === 1 ? ' voo, abre' : ' voos, todos abrem') + ' sem erro.'];
      }),
      T('Banco do navegador', () => new Promise((ok, nao) => { const q = root.indexedDB.open('vops-teste'); q.onsuccess = () => { q.result.close(); root.indexedDB.deleteDatabase('vops-teste'); ok(['ok', 'Funciona.']); }; q.onerror = () => nao(q.error || new Error('O navegador não deixou usar.')); })),
      site.then(() => T('Relógio', async () => {
        const fuso = -new Date().getTimezoneOffset() / 60, m = Math.round(Math.abs(servidor) / 60000);
        if (m >= 2) return ['problema', 'O relógio do aparelho está ' + m + ' min ' + (servidor > 0 ? 'atrasado' : 'adiantado') + '. Isso confunde a sincronização: ligue a hora automática.'];
        return fuso !== -3 ? ['atencao', 'Fuso do aparelho: UTC' + (fuso >= 0 ? '+' : '') + fuso + ', diferente de Brasília.'] : ['ok', servidor ? 'Certo, no fuso de Brasília.' : 'Fuso de Brasília. Não consegui comparar com a hora do site.'];
      })),
      T('Funciona sem internet', async () => { if (!('serviceWorker' in navigator)) return ['atencao', 'Este navegador não permite.']; const r = await navigator.serviceWorker.getRegistration(), w = r && r.active; return !w ? ['atencao', 'Ainda não está pronto. Recarregue uma vez com internet.'] : navigator.serviceWorker.controller ? ['ok', 'Pronto.'] : ['atencao', 'Instalado, mas esta janela abriu sem ele. Recarregue.']; }),
      T('Permissões', async () => { const N = root.Notification, x = !N ? 'não existem neste navegador' : { granted: 'permitidas', denied: 'bloqueadas', default: 'ainda não pedidas' }[N.permission]; return [N && N.permission === 'denied' ? 'atencao' : 'ok', 'Notificações: ' + x + '. Copiar: ' + (navigator.clipboard ? root.ClipboardItem ? 'texto e imagem' : 'só texto' : 'não permitido') + '.']; }),
      T('Pendências do sininho', async () => { const P = root.VOPSPendencias ? root.VOPSPendencias.lista() : []; return P.length ? ['atencao', P.map(p => redact(p.t)).join('; ') + '.'] : ['ok', 'Nenhuma.']; })
    ];
    /* os do vops-testes.js vão um depois do outro, para não travar celular fraco */
    const V = root.VOPSTestes, a = V && V.aparelho(); let fila = Promise.resolve(); (V ? V.auto : []).forEach(x => { fila = fila.then(() => T(x[0], () => x[1](a))); }); L.push(fila);
    testando = Promise.all(L).then(() => {
      testes = { em: Date.now(), R }; testando = null;
      const q = k => R.filter(x => x.k === k), N = k => q(k).length + (q(k).length ? ' (' + q(k).map(x => x.t).join(', ') + ')' : ''), m = 'Teste do aparelho: ' + q('ok').length + ' OK, problema em ' + N('problema') + ', atenção em ' + N('atencao') + '.';
      if (m !== resumoAntes) { resumoAntes = m; log('INFO', 'TESTE', m); }
      if (panel && !panel.hidden) render(); return testes;
    });
    return testando;
  }
  const SIT = { ok: 'OK', atencao: 'ATENÇÃO', problema: 'PROBLEMA', info: 'NÃO SE APLICA' };
  const ORDEM = ['problema', 'atencao', 'ok', 'info'], emOrdem = () => testes.R.slice().sort((p, q) => ORDEM.indexOf(p.k) - ORDEM.indexOf(q.k));

  function reportText() {
    const ua = navigator.userAgent || 'não informado', U = root.VOPSUso, nuvem = root.VOPSCloud || {};
    let conta = '', ap = '', ast = '', P = [];
    try { const s = nuvem.state(); conta = s.uid ? s.user && s.user.displayName || 'conta sem nome' : 'sem conta'; } catch (_) {}
    try { const a = U.aparelhoAgora(); ap = [a.apar, a.so, a.nav].join(' · '); ast = U.assistant(); } catch (_) {}
    try { P = problemas(); } catch (_) {}
    const ab = P.filter(g => !g.parou), risco = '------------------------------------------------------------', m = root.performance && root.performance.memory;
    const r = [
      'V-OPS · RELATÓRIO DE DIAGNÓSTICO',
      'Gerado em: ' + formatTime(Date.now()),
      'Versão: ' + (root.VOPS_VERSAO || 'não identificada'),
      'Página: ' + location.origin + location.pathname,
      'Conta: ' + (conta || 'não identificada'),
      'Aparelho: ' + (ap || 'não identificado'),
      'Script do V-Drops: ' + (ast || 'não detectado') + (gerente() ? ' (' + gerente() + ')' : ''),
      'Agora: ' + estado() + (m && m.usedJSHeapSize ? ', memória ' + mb(m.usedJSHeapSize) : ''),
      'Navegador/dispositivo (User-Agent): ' + ua,
      'Gravações pedidas à nuvem hoje por este aparelho: ' + (nuvem.gastoHoje ? nuvem.gastoHoje() : 'não sei'),
      'Leituras da nuvem hoje neste aparelho (aproximado): ' + (nuvem.leituraHoje ? nuvem.leituraHoje() : 'não sei'),
      'Resumo: ' + (ab.length ? ab.length + (ab.length === 1 ? ' problema' : ' problemas') + ' nesta versão' : 'nenhum problema nesta versão') + (P.length > ab.length ? ', ' + (P.length - ab.length) + ' de versões anteriores' : ''),
      'Observação: este relatório não armazena conteúdo de manifestos nem valores dos campos operacionais.',
      risco, 'TESTE DO APARELHO' + (testes ? ' (' + formatTime(testes.em) + ')' : '')
    ];
    if (testes) emOrdem().forEach(x => r.push('[' + SIT[x.k] + '] ' + x.t + ': ' + x.d)); else r.push('Não foi feito.');
    try { r.push(risco, ...root.VOPSTestes.relatorio()); } catch (_) {}
    r.push(risco, 'PROBLEMAS (' + P.length + ')');
    P.forEach((g, i) => { r.push((i + 1) + '. ' + g.cod + ' · ' + g.x.t + (g.parou ? ' · não voltou depois da ' + g.v : ''), '   [' + g.item.area + '] ' + g.item.message); textoProblema(g).forEach(x => r.push('   ' + x)); });
    const T = linhas(entries); r.push(risco, 'LINHA DO TEMPO (' + T.length + ')');
    T.forEach(item => { let c = ''; if (/^(ERROR|WARN)$/.test(item.level)) try { c = ' | ' + codigoDe(item)[0]; } catch (_) {} r.push('[' + formatTime(item.time) + '] [' + item.level + '] [' + item.area + '] ' + item.message + vezes(item) + (item.details ? ' | ' + item.details : '') + c); });
    return r.join('\n');
  }
  function baixar() {
    const a = doc.createElement('a'), url = URL.createObjectURL(new Blob(['\ufeff' + reportText().replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' })), d = new Date(), p = n => String(n).padStart(2, '0');
    a.href = url; a.download = 'v-ops-diagnostico-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.txt';
    doc.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function copyReport() {
    const text = reportText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        log('SUCCESS', 'DIAGNÓSTICO', 'Relatório copiado para a área de transferência.');
        return true;
      }
    } catch (_) {}
    try {
      const area = doc.createElement('textarea');
      area.value = text; area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px;top:0';
      doc.body.appendChild(area); area.select();
      const ok = doc.execCommand('copy'); area.remove();
      if (ok) log('SUCCESS', 'DIAGNÓSTICO', 'Relatório copiado pelo método alternativo.');
      return ok;
    } catch (_) { return false; }
  }

  function updateBadge() {
    const badge = doc.getElementById('vops-diag-count');
    if (!badge) return;
    const count = entries.filter(item => item.level === 'ERROR' && Date.now() - item.time < 24 * 60 * 60 * 1000).length;
    badge.hidden = count === 0;
    badge.textContent = count > 99 ? '99+' : String(count);
  }

  function addStyle() {
    if (doc.getElementById('vops-diagnostics-style')) return;
    const style = doc.createElement('style');
    style.id = 'vops-diagnostics-style';
    style.textContent = `
      #vops-diag-open{position:relative;font-size:21px;line-height:1;min-width:42px}
      #vops-diag-count{position:absolute;top:1px;right:0;min-width:16px;height:16px;border-radius:10px;background:#b3263e;color:#fff;font:700 10px/16px system-ui;text-align:center;padding:0 3px}
      #vops-diag-panel{position:fixed;inset:0;z-index:1000000;background:rgba(16,11,29,.68);display:flex;align-items:center;justify-content:center;padding:12px;font-size:15px;line-height:1.4;color:var(--tx)}
      #vops-diag-panel[hidden]{display:none}
      #vops-diag-panel .vdg-card{width:min(900px,100%);height:min(860px,94%);display:flex;flex-direction:column;background:var(--cd);border:1px solid var(--bd);border-radius:18px;box-shadow:var(--sh);overflow:hidden}
      #vops-diag-panel .vdg-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;background:var(--sf);border-bottom:1px solid var(--bd)}
      #vops-diag-panel .vdg-head h2{font-size:19px;margin:0}
      #vops-diag-panel .vdg-meta{color:var(--mu);font-size:14px}
      #vops-diag-panel .vdg-actions{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px;border-bottom:1px solid var(--bd)}
      #vops-diag-panel button{min-height:40px;padding:6px 12px;font-size:15px;box-shadow:none}
      #vops-diag-panel .vdg-actions button{flex:1 1 auto}
      #vops-diag-panel button.vdg-primary,#vops-diag-panel button[aria-pressed=true]{background:var(--ac);color:#fff;border-color:var(--ac)}
      #vops-diag-panel .vdg-list{flex:1;overflow:auto;padding:10px 12px;min-height:100px}
      #vops-diag-panel .vdg-entry{border:1px solid var(--bd);border-left:4px solid var(--bi);border-radius:10px;padding:9px 11px;margin-bottom:8px;overflow-wrap:anywhere;background:var(--cd)}
      #vops-diag-panel .vdg-entry[data-level="ERROR"]{border-left-color:var(--rd)}
      #vops-diag-panel .vdg-entry[data-level="WARN"]{border-left-color:var(--li)}
      #vops-diag-panel .vdg-entry[data-level="SUCCESS"]{border-left-color:var(--gr)}
      #vops-diag-panel .vdg-line{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:14px;color:var(--mu)}
      #vops-diag-panel .vdg-line b{color:var(--tx)}
      #vops-diag-panel .vdg-entry[data-level="ERROR"] .vdg-line b{color:var(--rd)}
      #vops-diag-panel .vdg-entry[data-level="SUCCESS"] .vdg-line b{color:var(--gr)}
      #vops-diag-panel summary{cursor:pointer}
      #vops-diag-panel summary .vdg-line{display:inline}#vops-diag-panel summary .vdg-line>*{white-space:nowrap}#vops-diag-panel summary .vdg-line>*+*{margin-left:8px}
      #vops-diag-panel .vdg-message{white-space:pre-wrap}
      #vops-diag-panel .vdg-detail{font-size:14px;color:var(--mu);margin-top:6px;white-space:pre-wrap}
      #vops-diag-panel .vdg-dentro{margin-top:10px;font-size:15px}#vops-diag-panel .vdg-dentro>.vdg-entry:last-child{margin-bottom:0}#vops-diag-panel .vdg-dentro ol{margin:0 0 8px;padding-left:22px}#vops-diag-panel summary{padding:6px 0}#vops-diag-panel .vdg-dobra>summary .vdg-line>b{white-space:normal}
      #vops-diag-panel .vdg-bts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}#vops-diag-panel .vdg-bts button{flex:1 1 auto}#vops-diag-panel .vdg-list>p.vdg-meta{margin:0 0 8px}
      #vops-diag-panel .vdg-busca{width:100%;margin:0 0 8px;min-height:42px;font-size:16px}
      #vops-diag-panel .vdg-list h3{font-size:15px;margin:12px 0 8px;color:var(--mu)}
      #vops-diag-panel .vdg-foot{padding:8px 16px;border-top:1px solid var(--bd);color:var(--mu);font-size:14px}
      @media(max-width:520px){#vops-diag-panel{padding:0}#vops-diag-panel .vdg-card{height:100%;border-radius:0;border:0}#vops-diag-panel .vdg-head{padding-top:calc(10px + env(safe-area-inset-top))}#vops-diag-panel .vdg-actions{padding:8px 12px;gap:6px}#vops-diag-panel .vdg-actions button{padding:6px 8px}#vops-diag-panel .vdg-actions svg.i{display:none}#vops-diag-panel .vdg-foot{padding-bottom:calc(8px + env(safe-area-inset-bottom))}}
    `;
    (doc.head || doc.documentElement).appendChild(style);
  }

  function createPanel() {
    if (panel) return;
    panel = doc.createElement('div');
    panel.id = 'vops-diag-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Diagnóstico do V-OPS');
    panel.innerHTML = `<section class="vdg-card"><header class="vdg-head"><div><h2>Diagnóstico do V-OPS</h2><div class="vdg-meta" id="vops-diag-meta"></div></div><button type="button" data-vdg-close>Fechar</button></header><div class="vdg-actions"><button type="button" data-vdg-aba="prob">Problemas</button><button type="button" data-vdg-aba="teste">Teste do aparelho</button><button type="button" data-vdg-aba="tudo">Tudo</button></div><div class="vdg-list" id="vops-diag-list"></div><div class="vdg-actions" style="border-top:1px solid var(--bd);border-bottom:0"><button type="button" class="vdg-primary" data-vdg-copy>Copiar relatório</button><button type="button" data-vdg-baixa>Baixar TXT</button><button type="button" data-vdg-clear>Limpar</button></div><footer class="vdg-foot">Guardado por até 7 dias, sem dados do manifesto nem do que foi digitado. Com a conta conectada, os erros vão também para o administrador.</footer></section>`;
    doc.body.appendChild(panel);
    list = panel.querySelector('#vops-diag-list');
    panel.addEventListener('click', e => {
      if (e.target === panel) return close();
      const b = e.target.closest('[data-vdg-aba]'); if (b) { aba = b.dataset.vdgAba; if (aba === 'teste') testar(); render(); list.scrollTop = 0; }
      const g = e.target.closest('button[data-id]'); if (g) tocaGuiado(g);
      if (e.target.closest('[data-vdg-testar]')) { testes = null; testar(); render(); }
    });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    panel.addEventListener('input', e => { if (e.target.matches('.vdg-busca')) { busca = e.target.defaultValue = e.target.value; lista(); }   /* defaultValue: busca não conta como coisa digitada a perder ao tocar fora */ });
    panel.querySelector('[data-vdg-close]').addEventListener('click', close);
    panel.querySelector('[data-vdg-baixa]').addEventListener('click', baixar);
    panel.querySelector('[data-vdg-copy]').addEventListener('click', async () => {
      const ok = await copyReport();
      panel.querySelector('[data-vdg-copy]').textContent = ok ? 'Relatório copiado ✓' : 'Não foi possível copiar';
      setTimeout(() => { if (panel) panel.querySelector('[data-vdg-copy]').textContent = 'Copiar relatório'; }, 1800);
    });
    panel.querySelector('[data-vdg-clear]').addEventListener('click', () => {
      if (!root.confirm('Limpar os registros de diagnóstico deste dispositivo?')) return;
      entries = []; save(); render(); log('INFO', 'DIAGNÓSTICO', 'Registro limpo pelo usuário.');
    });
  }

  let aba = 'prob', busca = '';
  const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  function cartao(nivel, partes, msg, det) {
    const c = el('article', 'vdg-entry'), top = el('div', 'vdg-line'); c.dataset.level = nivel;
    partes.forEach((p, i) => top.appendChild(el(i ? 'span' : 'b', '', p))); c.append(top, el('div', 'vdg-message', msg)); if (det) c.appendChild(el('div', 'vdg-detail', det)); return c;
  }
  function pintaProblemas() {
    const P = problemas(), ab = P.filter(g => !g.parou), ja = P.filter(g => g.parou), abertos = new Set([].map.call(list.querySelectorAll('details[open]'), d => d.dataset.cod)), antes = !!list.querySelector('details');
    list.replaceChildren();
    const um = (g, abre) => {
      const d = el('details', 'vdg-entry'), s = el('summary'), top = el('div', 'vdg-line'); d.dataset.level = g.parou ? 'INFO' : /^(defeito|script)$/.test(g.x.k) ? 'ERROR' : 'WARN'; d.dataset.cod = g.cod; d.open = antes ? abertos.has(g.cod) : abre;
      top.append(el('b', '', g.x.t), el('span', '', (g.n > 1 ? g.n + ' vezes, última ' : '') + 'há ' + ha(Date.now() - g.ate)), el('span', '', g.cod));
      s.append(top, el('div', 'vdg-message', g.item.message)); d.append(s, el('div', 'vdg-detail', textoProblema(g).join('\n'))); list.appendChild(d);
    };
    if (!ab.length) list.appendChild(el('p', '', 'Nenhum problema registrado nesta versão.'));
    ab.forEach((g, i) => um(g, i < 2));
    if (ja.length) { list.appendChild(el('h3', '', 'De versões anteriores, não voltaram (' + ja.length + ')')); ja.forEach(g => um(g, false)); }
  }
  /* Aba do teste: o que o V-OPS confere sozinho e, embaixo, o que depende da pessoa (vops-testes.js). Blocos abertos continuam abertos ao redesenhar. */
  const abertos = {}; let diz = {}, negando = '';
  function dobra(cod, abre, titulo, sub, nivel) {
    const d = el('details', 'vdg-entry vdg-dobra'), s = el('summary'), top = el('div', 'vdg-line'); d.dataset.cod = cod; d.dataset.level = nivel || 'INFO'; d.open = cod in abertos ? abertos[cod] : abre;
    d.addEventListener('toggle', () => { abertos[cod] = d.open; }); top.append(el('b', '', titulo)); if (sub) top.append(el('span', '', sub)); s.append(top); d.append(s); return d;
  }
  function pintaTestes() {
    const y = list.scrollTop; list.replaceChildren();
    if (!testes) list.appendChild(el('p', '', 'Testando…'));
    else {
      const L = emOrdem(), C = x => cartao({ ok: 'SUCCESS', atencao: 'WARN', problema: 'ERROR', info: 'INFO' }[x.k], [{ ok: 'OK', atencao: 'Atenção', problema: 'Problema', info: 'Não se aplica' }[x.k], x.t], x.d), ruins = L.filter(x => /problema|atencao/.test(x.k)), bons = L.filter(x => x.k === 'ok'), fora = L.filter(x => x.k === 'info');
      list.appendChild(el('h3', '', 'O V-OPS conferiu sozinho')); ruins.forEach(x => list.appendChild(C(x)));
      [['auto-ok', bons, ' sem problema', 'SUCCESS'], ['auto-info', fora, ' não se aplicam ou estão desligados', 'INFO']].forEach(x => { if (!x[1].length) return; const d = dobra(x[0], false, x[1].length + x[2], '', x[3]), c = el('div', 'vdg-dentro'); x[1].forEach(q => c.appendChild(C(q))); d.append(c); list.appendChild(d); });
      const b = el('button', '', 'Testar de novo'); b.type = 'button'; b.setAttribute('data-vdg-testar', ''); list.appendChild(b);
    }
    pintaGuiados(); list.scrollTop = y;
  }
  function pintaGuiados() {
    const V = root.VOPSTestes; if (!V) return;
    const L = V.lista(), feitos = L.filter(x => x.r).length, G = {}; L.forEach(x => { const g = x.falta ? 'Falta confirmar' : x.t.g; (G[g] = G[g] || []).push(x); });
    list.append(el('h3', '', 'Testes com você (' + feitos + ' de ' + L.length + ' feitos)'), el('p', 'vdg-meta', 'Faça quando quiser e marque se funcionou. O resultado entra no relatório. São só os que servem para este aparelho.'));
    Object.keys(G).sort((p, q) => (q === 'Falta confirmar') - (p === 'Falta confirmar')).forEach(g => {
      const X = G[g], n = X.filter(x => x.r).length, mal = X.some(x => x.r && x.r.r === 'nao'), d = dobra('g-' + g, g === 'Falta confirmar', g, n + ' de ' + X.length, mal ? 'ERROR' : n === X.length ? 'SUCCESS' : 'INFO'), c = el('div', 'vdg-dentro');
      X.forEach(x => c.appendChild(guiado(x, V))); d.append(c); list.appendChild(d);
    });
  }
  function guiado(x, V) {
    const t = x.t, r = x.r, d = dobra('t-' + t.id, false, t.t, r ? (r.r === 'sim' ? 'Funcionou' : 'Não funcionou') : 'Por fazer', r ? r.r === 'sim' ? 'SUCCESS' : 'ERROR' : 'INFO'), c = el('div', 'vdg-dentro'), ol = el('ol');
    const bt = (txt, dado, v, cls) => { const b = el('button', cls || '', txt); b.type = 'button'; b.setAttribute(dado, v); b.dataset.id = t.id; return b; }, linha = B => { const l = el('div', 'vdg-bts'); l.append(...B); return l; };
    t.p.forEach(p => ol.appendChild(el('li', '', p))); c.append(ol, el('div', '', 'Está certo se ' + t.certo));
    if (t.faz) c.append(linha(t.faz.map((f, i) => bt(f[0], 'data-vdg-faz', i))));
    const st = el('div', 'vdg-meta', diz[t.id] || ''); st.setAttribute('role', 'status'); st.dataset.diz = t.id; c.append(st);
    if (negando === t.id) c.append(el('b', '', 'O que aconteceu?'), linha(t.nao.concat('Outra coisa').map(m => bt(m, 'data-vdg-nao', m))));
    else c.append(linha([bt('Funcionou', 'data-vdg-sim', '1', 'vdg-primary'), bt('Não funcionou', 'data-vdg-nega', '1')].concat(r ? [bt('Limpar resposta', 'data-vdg-apaga', '1')] : [])));
    if (r) c.append(el('div', 'vdg-detail', (r.m ? r.m + '. ' : '') + 'Marcado em ' + V.conta(x) + '.' + (r.d ? ' O aparelho respondeu: ' + r.d : '')));
    d.append(c); return d;
  }
  function tocaGuiado(b) {
    const V = root.VOPSTestes, D = b.dataset, id = D.id, diga = t => { diz[id] = t; const e = list.querySelector('[data-diz="' + id + '"]'); if (e) e.textContent = t; };
    if ('vdgFaz' in D) { b.disabled = true; diga('Aguarde…'); V.roda(id, +D.vdgFaz, diga).then(t => { b.disabled = false; diga(t); }); return; }
    if ('vdgNega' in D) negando = id; else { negando = ''; if (!V.marca(id, 'vdgSim' in D ? 'sim' : 'vdgNao' in D ? 'nao' : '', D.vdgNao)) diz[id] = 'Não coube no aparelho: a resposta não foi guardada.'; else if (!('vdgApaga' in D)) diz[id] = 'vdgSim' in D ? 'Anotado.' : 'Anotado. Copie o relatório e mande na conversa com o Claude.'; else diz[id] = ''; }
    render(); const f = list.querySelector('[data-cod="t-' + id + '"]'); if (f) { const q = f.querySelector(negando ? '[data-vdg-nao]' : 'summary'); if (q) q.focus({ preventScroll: true }); }
  }
  const NIVEL = { ERROR: 'Erro', WARN: 'Aviso', INFO: 'Informação', SUCCESS: 'Certo', DEBUG: 'Detalhe' };
  function lista() {
    list.querySelectorAll('article,p').forEach(x => x.remove()); const q = busca.trim().toLowerCase();
    const L = linhas(entries).reverse().filter(i => !q || (NIVEL[i.level] + ' ' + i.area + ' ' + i.message + ' ' + i.details).toLowerCase().includes(q));
    if (!L.length) list.appendChild(el('p', '', q ? 'Nada com esse texto.' : 'Nenhum evento registrado.'));
    L.forEach(i => list.appendChild(cartao(i.level, [NIVEL[i.level] || i.level, formatTime(i.time), i.area], i.message + vezes(i), claro(i.details))));
  }
  function render() {
    if (!panel || !list) return;
    panel.querySelector('#vops-diag-meta').textContent = 'Versão ' + (root.VOPS_VERSAO || 'não identificada') + ' · ' + (navigator.onLine === false ? 'sem internet' : 'com internet') + ' · ' + entries.length + (entries.length === 1 ? ' registro' : ' registros');
    panel.querySelectorAll('[data-vdg-aba]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vdgAba === aba)));
    if (aba !== 'tudo') return aba === 'teste' ? pintaTestes() : pintaProblemas();
    if (!list.querySelector('.vdg-busca')) { list.replaceChildren(); const i = el('input', 'vdg-busca'); i.type = 'search'; i.placeholder = 'Buscar nos registros'; i.setAttribute('aria-label', i.placeholder); i.value = busca; list.appendChild(i); }
    lista();
  }

  function open() { createPanel(); panel.hidden = false; render(); testar(); const closeBtn = panel.querySelector('[data-vdg-close]'); if (closeBtn) closeBtn.focus(); }
  function close() { if (panel) panel.hidden = true; }

  function installButton() {
    const button = doc.getElementById('vops-diag-open');
    if (!button || button.dataset.bound === '1') return;
    button.dataset.bound = '1'; button.addEventListener('click', open);
    button.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    updateBadge();
  }

  const assistantSeen = new Set();
  let assistantBridgeObserved = null;
  function observeAssistantBridge() {
    const bridge = doc.getElementById('vops-assistant-bridge-v1');
    if (!bridge || bridge === assistantBridgeObserved) return;
    assistantBridgeObserved = bridge;
    const ingest = () => {
      const readyRaw = bridge.getAttribute('data-vops-userscript-ready');
      if (readyRaw && !assistantSeen.has('ready:' + readyRaw)) {
        assistantSeen.add('ready:' + readyRaw);
        try {
          const info = JSON.parse(readyRaw);
          log('SUCCESS', 'ASSISTANT', 'Userscript ativo nesta página.', { version: info.version || '', manager: info.manager || '' });
        } catch (_) { log('INFO', 'ASSISTANT', 'Sinal de inicialização do userscript recebido.'); }
      }
      const raw = bridge.getAttribute('data-vops-diagnostics');
      if (!raw) return;
      let events = [];
      try { events = JSON.parse(raw); } catch (_) { return; }
      if (!Array.isArray(events)) return;
      events.slice(-100).forEach(item => {
        if (!item || !item.id || assistantSeen.has(String(item.id))) return;
        assistantSeen.add(String(item.id));
        const level = String(item.level || 'INFO').toUpperCase();
        const allowedLevel = levels.includes(level) ? level : 'INFO';
        const stage = String(item.stage || 'GERAL').slice(0, 70);
        const message = String(item.message || 'Evento do script do V-Drops').slice(0, 500).replace(/\bpágina Beta\b/g, 'página do V-OPS');   /* texto antigo do script */
        const limpo = t => root.VOPSUso && root.VOPSUso.limpa ? root.VOPSUso.limpa(t) : redact(t);
        if (item.form) log(allowedLevel, 'ASSISTANT · FORMULÁRIO · ' + stage, limpo(message), item.details || {}, null, { time: Math.min(Date.now(), Number(item.time) || Date.now()), passos: (Array.isArray(item.steps) ? item.steps : []).slice(0, 8).map(limpo), estado: limpo(item.state) });
        else log(allowedLevel, 'ASSISTANT · ' + stage, message, item.details || {});
      });
      if (assistantSeen.size > 500) assistantSeen.clear();
    };
    ingest();
    const observer = new MutationObserver(ingest);
    observer.observe(bridge, { attributes: true, attributeFilter: ['data-vops-userscript-ready', 'data-vops-diagnostics'] });
  }

  load(); addStyle();
  root.VOPSDiagnostics = { version: '2.0.0', log, passo, tela, testar, problemas, texto: reportText, contexto, pilha, open, close, copy: copyReport, getEntries: () => entries.slice(), clear: () => { entries = []; save(); } };

  const noErro = event => {
    const target = event.target;
    if (target && target !== root) {
      const file = target.src || target.href || target.currentSrc || '';
      if (file) log('ERROR', 'RECURSO', 'Falha ao carregar arquivo da aplicação.', { file: new URL(file, location.href).pathname });
      return;
    }
    log('ERROR', 'JAVASCRIPT', event.message || 'Erro JavaScript não identificado.', { file: event.filename ? new URL(event.filename, location.href).pathname : '', line: event.lineno, column: event.colno }, event.error);
  };
  root.addEventListener('error', noErro, true);
  if (root.VOPS_CEDO_F) { root.removeEventListener('error', root.VOPS_CEDO_F, true); (root.VOPS_CEDO || []).forEach(e => { try { noErro(e); } catch (_) {} }); root.VOPS_CEDO = []; root.VOPS_CEDO_F = null; }

  root.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    const message = reason && reason.message ? reason.message : String(reason || 'Promise rejeitada sem detalhe');
    log('ERROR', 'PROMISE', (reason && reason.code && !String(message).includes(reason.code) ? '[' + reason.code + '] ' : '') + message, null, reason instanceof Error ? reason : { stack: '' });
  });

  /* Junta tudo o que foi escrito no console. Antes ia só o primeiro pedaço, e o do Firebase é só hora e nome: o motivo ficava de fora.
     O que vem depois do primeiro pedaço passa pela limpeza do vops-uso.js, e caminhos da nuvem (têm o código da conta) saem. */
  function textoConsole(args) {
    const um = v => {
      if (v instanceof Error) return (v.code ? '[' + v.code + '] ' : '') + v.name + ': ' + v.message;
      if (v && typeof v === 'object') return ['code', 'status', 'message'].filter(k => /^(string|number)$/.test(typeof v[k])).map(k => k + ' ' + v[k]).join(', ');
      return v == null ? '' : String(v);
    };
    const limpo = v => {
      const t = um(v).replace(/RPC '(\w+)'/g, 'RPC $1').replace(/\b0x[0-9a-f]+\s*/gi, '').replace(/\b(users|contas|equipe|admins|perfis|vinculos|acesso|uso|pax|empresas|etiquetas|mensalidade)\/[^\s,;)"']+/g, '$1/…');
      return root.VOPSUso && root.VOPSUso.limpa ? root.VOPSUso.limpa(t) : t.slice(0, 240);
    };
    return args.slice(0, 5).map((v, i) => i ? limpo(v) : um(v).replace(/^\[\d{4}-\d\d-\d\dT[\d:.]+Z\]\s*/, '')).filter(Boolean).join(' ').trim();
  }

  /* Pedido cortado porque a página fechou, recarregou ou o celular pôs o app para dormir não é falha: fica como informação, com o motivo. */
  let saindo = 0, escondeu = doc.hidden ? Date.now() : 0, voltou = 0;
  const sai = () => { saindo = Date.now(); };
  root.addEventListener('beforeunload', sai); root.addEventListener('pagehide', sai);
  root.addEventListener('pageshow', () => { saindo = 0; });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) escondeu = Date.now(); else { escondeu = 0; voltou = Date.now(); } });
  function cortado(error, inicio) {
    if (Date.now() - saindo < 10000) return 'a página foi recarregada ou fechada';
    if (escondeu || voltou > inicio || Date.now() - voltou < 3000) return 'o app estava em segundo plano';
    return error && error.name === 'AbortError' ? 'o V-OPS desistiu de esperar' : '';
  }
  const canalFirestore = path => /\/google\.firestore\.v1\.Firestore\/(Listen|Write)\/channel$/.test(path);

  ['error', 'warn'].forEach(method => {
    const original = console[method];
    if (typeof original !== 'function') return;
    console[method] = function (...args) {
      try { original.apply(console, args); } catch (_) {}
      const message = textoConsole(args) || 'Mensagem de console ' + method;
      /* queda da conexão contínua do Firestore: ele religa sozinho. Se não conseguir, ele mesmo avisa com outro texto, que continua como erro. */
      const religa = /@firebase\/firestore/.test(message) && /transport errored/.test(message);
      log(religa ? 'INFO' : method === 'error' ? 'ERROR' : 'WARN', religa ? 'NUVEM' : 'CONSOLE', message, null, args.find(v => v instanceof Error));
    };
  });

  if (typeof root.fetch === 'function') {
    const originalFetch = root.fetch;
    root.fetch = async function (...args) {
      const input = args[0], inicio = Date.now(), onde = new Error();
      let url = '';
      try { url = new URL(typeof input === 'string' ? input : input.url, location.href).href; } catch (_) {}
      try {
        const response = await originalFetch.apply(this, args);
        const demora = Date.now() - inicio;
        if (demora >= 10000 && !escondeu && voltou < inicio && !/\/google\.firestore\.v1\.Firestore\//.test(url)) { let p = ''; try { p = new URL(url).pathname; } catch (_) {} log('WARN', 'REDE', 'Pedido lento: respondeu depois de mais de ' + (demora < 20000 ? 10 : demora < 40000 ? 20 : 40) + ' segundos.', { file: p }); }
        if (!response.ok) {
          let path = ''; try { path = new URL(url).pathname; } catch (_) {}
          /* a conferência da versão das regras usa o 404 como "está em dia" (vops-contas.js) */
          if (response.status === 404 && /\/documents\/regras\/[\d.]+$/.test(path)) return response;
          if (response.status === 400 && canalFirestore(path)) log('INFO', 'NUVEM', 'A conexão com a nuvem expirou e é refeita sozinha.', { file: path, status: 400 });
          else log(response.status >= 500 ? 'ERROR' : 'WARN', 'REDE', 'Requisição retornou HTTP ' + response.status + '.', { file: path, status: response.status }, onde);
        }
        return response;
      } catch (error) {
        let path = ''; try { path = new URL(url).pathname; } catch (_) {}
        const motivo = cortado(error, inicio);
        if (motivo) log('INFO', 'REDE', 'Pedido interrompido: ' + motivo + '.', { file: path });
        else if (canalFirestore(path)) log('INFO', 'NUVEM', 'A conexão com a nuvem caiu e é refeita sozinha.', { file: path });
        else log('ERROR', 'REDE', error && error.message ? error.message : 'Falha na requisição.', { file: path }, onde);
        throw error;
      }
    };
    root.fetch.original = originalFetch;   /* o teste do aparelho mede sem entrar no registro */
  }

  /* Tela travada: 3 segundos ou mais sem responder. Só o Chrome e parecidos medem isso; celular dormindo não conta. */
  try {
    new PerformanceObserver(l => l.getEntries().forEach(x => {
      if (x.duration < 3000 || doc.hidden || Date.now() - voltou < 5000) return;
      log('WARN', 'DESEMPENHO', 'A tela ficou travada por ' + (x.duration < 6000 ? 'mais de 3' : x.duration < 15000 ? 'mais de 6' : 'mais de 15') + ' segundos.', null, { stack: '' });
    })).observe({ entryTypes: ['longtask'] });
  } catch (_) {}

  root.addEventListener('online', () => passo('a internet voltou')); root.addEventListener('offline', () => passo('a internet caiu'));
  doc.addEventListener('visibilitychange', () => passo(doc.hidden ? 'saiu do app' : 'voltou ao app'));
  root.addEventListener('online', () => log('SUCCESS', 'CONEXÃO', 'Conexão com a internet restabelecida.'));
  root.addEventListener('offline', () => log('WARN', 'CONEXÃO', 'Dispositivo ficou sem conexão com a internet.'));

  /* O V-OPS fechou de repente? Enquanto está na tela, deixa uma marca com os últimos passos; ao sair, apaga. Marca velha na abertura = travou ou foi encerrado à força. */
  const K_SES = 'vops_diag_sessao', eu = Math.random().toString(36).slice(2, 10);
  function marcas(fn) { try { const o = JSON.parse(root.localStorage.getItem(K_SES) || '{}') || {}; fn(o); if (Object.keys(o).length) root.localStorage.setItem(K_SES, JSON.stringify(o)); else root.localStorage.removeItem(K_SES); } catch (_) {} }
  const marca = () => { if (!doc.hidden) marcas(o => { o[eu] = { t: Date.now(), p: contexto({ stack: '' }).passos, e: estado() }; }); }, desmarca = () => marcas(o => { delete o[eu]; });
  marcas(o => Object.keys(o).forEach(k => {
    const x = o[k] || {}; if (Date.now() - x.t < 90000) return; delete o[k];
    if (Date.now() - x.t < MAX_AGE) setTimeout(() => log('WARN', 'SESSÃO', 'O V-OPS fechou de repente da última vez.', null, null, { time: x.t, passos: Array.isArray(x.p) ? x.p : [], estado: x.e || '' }), 0);
  }));
  marca(); setInterval(marca, 20000); root.addEventListener('pagehide', desmarca); root.addEventListener('pageshow', marca);
  doc.addEventListener('visibilitychange', () => doc.hidden ? desmarca() : marca());

  /* Pouco depois de abrir: espaço quase cheio e arquivos de versões misturadas. */
  setTimeout(() => {
    const p = ocupado() / LIMITE * 100, x = versaoDoArquivo();
    if (p >= 80) log('WARN', 'ESPAÇO', 'O espaço do V-OPS neste navegador passou de ' + (p >= 95 ? 95 : p >= 90 ? 90 : 80) + '%.');
    if (x.length) log('ERROR', 'ARQUIVOS', 'O V-OPS abriu com arquivos de versões diferentes.', { file: x[0][0], version: x[0][1] }, { stack: '' });
  }, 8000);
  doc.addEventListener('click', event => {
    const button = event.target && event.target.closest ? event.target.closest('button,a') : null;
    if (!button) return;
    const acao = String(button.getAttribute('onclick') || '').match(/([A-Za-z_$][\w$.]*)\s*\(/);
    passo('tocou em ' + (acao ? acao[1] : button.id && /^[a-zA-Z][\w-]*$/.test(button.id) ? '#' + button.id : 'um botão'));
    const label = redact((button.innerText || button.getAttribute('aria-label') || button.title || '').trim());
    if (/v-drops|sharepoint|copiar imagem|imagem para o teams|colar imagem|anexar imagem|transferir imagem/i.test(label)) {
      log('INFO', 'AÇÃO', 'Usuário acionou: ' + label.slice(0, 100));
    }
  }, true);

  installButton();
  observeAssistantBridge();
  const observer = new MutationObserver(() => { installButton(); observeAssistantBridge(); });
  observer.observe(doc.documentElement, { childList: true, subtree: true });
  log('SUCCESS', 'DIAGNÓSTICO', 'Painel global de diagnóstico inicializado.', { version: root.VOPS_VERSAO || 'unknown' });
})(window, document);
