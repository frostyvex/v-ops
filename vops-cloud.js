/* ══════════════════════════════════════════════════════════════════════════
   V-OPS 1.4 · CONTA GOOGLE + NUVEM
   Flight & Ground Operations — camada ADITIVA de autenticação e sincronização.

   O que este arquivo faz:
     • tela de acesso com "Entrar com Google" (Firebase Authentication);
     • carrega/grava os voos do usuário no Cloud Firestore (plano Spark);
     • espelha os dados por conta no próprio aparelho (funciona offline);
     • detecta alterações simultâneas e preserva as duas versões (conflito);
     • migra os dados locais existentes com conferência e sem apagar nada;
     • exporta/importa backup em JSON;
     • mostra o estado: Sincronizando / Sincronizado / Sem conexão / Falha.

   O que este arquivo NÃO faz (de propósito):
     • não altera leitura de manifesto, check-in, status, desembarque, regras,
       cálculos, mensagens nem relatórios;
     • não mexe nas chaves locais do app a não ser para hidratar/espelhar;
     • não simula sincronização: só diz "Sincronizado" após confirmação da
       gravação no Firestore.

   Carregado por <script src="vops-cloud.js" defer>. Também exporta as funções
   de núcleo para testes em Node (module.exports).
   ══════════════════════════════════════════════════════════════════════════ */
(function (root, factory) {
  var api = factory(root);
  if (root) root.VOPSCloud = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  var DOC = root && root.document ? root.document : null;

  /* ─────────────────────────── configuração ─────────────────────────── */
  var CFG = (root && root.VOPS_FIREBASE) || {};
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.5/';
  var APP_VER = '1.5.0';
  var SCHEMA = 1;

  function isConfigured() {
    return !!(CFG && CFG.apiKey && CFG.projectId && CFG.appId);
  }

  /* ─────────────────────────── armazenamento ────────────────────────── */
  /* Trocável nos testes (api._store). No navegador usa localStorage. */
  var store = {
    get: function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { root.localStorage.removeItem(k); } catch (e) {} },
    keys: function () {
      var out = [];
      try { for (var i = 0; i < root.localStorage.length; i++) out.push(root.localStorage.key(i)); } catch (e) {}
      return out;
    }
  };

  var clock = function () { return Date.now(); };

  function jget(k, dflt) {
    var raw = store.get(k);
    if (raw == null || raw === '') return dflt;
    try { var v = JSON.parse(raw); return v == null ? dflt : v; } catch (e) { return dflt; }
  }
  function jset(k, v) { return store.set(k, JSON.stringify(v)); }

  /* Chaves do app que guardam dados OPERACIONAIS do usuário. */
  var K_IX = 'loc6i';
  var K_PM = 'loc6_pm';
  var K_CE = 'loc6_ce';
  var K_CG = 'loc6_cg';
  var K_Q = 'loc6_q';
  var K_PV = 'loc6_pv';
  var K_CL = 'loc6_cl';
  var ADMIN_EMAILS = ['frostyvex@gmail.com'];
  var LISTAS_KEYS = ['empresas', 'destinos'];   /* listas textuais; aeronaves usa estrutura própria abaixo */
  var AERONAVES_INICIAIS = [{ prefix: 'PR-CGO', modelo: 'AW139', cia: 'Omni' }];
  var K_CM = 'loc6_cm';
  var K_PMD = 'loc6_pmd';   /* exclusões de memória por passageiro (para a exclusão chegar aos outros aparelhos) */
  var K_FLIGHT = 'loc6_';
  /* Chaves que NÃO são dados de conta (tema, zoom, tabela de equipamentos, chave legada). */
  var KEEP = { loc6_pv: 1, loc6t: 1, loc6_eq: 1, loc6_key: 1, loc6_since: 1, vopsz: 1, loc6u_last: 1, loc6_pm: 1, loc6_ce: 1, loc6_cg: 1, loc6_q: 1, loc6_cm: 1, loc6_pmd: 1, loc6_cl: 1, loc6_cd: 1 };

  /* Id de voo = letras/números (base 36), podendo ter hífen das cópias (a-c1x). Chaves auxiliares do app
     (loc6_r21_seen, loc6_r21_dis, loc6_eq, loc6_pv...) têm sublinhado ou estão em KEEP e ficam de fora. */
  function isFlightKey(k) {
    return k.indexOf(K_FLIGHT) === 0 && k.length > K_FLIGHT.length && k !== K_IX && !KEEP[k] &&
      k.indexOf('loc6u_') !== 0 && /^[0-9a-z][0-9a-z-]*$/.test(k.slice(K_FLIGHT.length));
  }

  function readIndex() { var v = jget(K_IX, []); return Array.isArray(v) ? v : []; }
  function readFlight(id) { return jget(K_FLIGHT + id, null); }

  var internalWrite = 0;
  function writeFlight(id, data) {
    if (!id) return false;
    internalWrite++;
    try { return jset(K_FLIGHT + id, data); } finally { internalWrite--; }
  }

  function indexEntry(id, data) {
    /* Mesmas regras de dkey/hkey/lbl do app, sem depender delas (para testes). */
    var m = (data && data.m) || {};
    var d = '';
    if (data && (data.free || data.fl) && data.fd) d = data.fd;
    else {
      var mm = String(m.date || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (mm) d = mm[3] + '-' + mm[2] + '-' + mm[1];
      else { var dt = new Date(parseInt(id, 36) || clock()); d = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); }
    }
    var h = '';
    var g = String((m.etd) || (data && data.free && data.pouso) || '').match(/(\d{1,2}):(\d{2})/);
    if (g) h = pad(+g[1]) + ':' + g[2];
    else { var d2 = new Date(parseInt(id, 36) || clock()); h = pad(d2.getHours()) + ':' + pad(d2.getMinutes()); }
    var t = '';
    if (data && data.free) t = ['Desembarque livre Modec', data.fu, m.prefix, (data.fd || '').split('-').reverse().join('/')].filter(Boolean).join(' · ');
    else if (data && data.fl) t = ['Desembarque Locatrans livre', data.lo && data.lo.un, data.lo && data.lo.pf, (data.fd || '').split('-').reverse().join('/')].filter(Boolean).join(' · ');
    else t = [data && data.ex && 'TREINO', m.unit, m.prefix, m.etd, m.date].filter(Boolean).join(' · ') || 'Voo sem dados';
    return { id: id, t: t, d: d, a: (m.atend) || '', h: h, f: (data && (data.free || data.fl)) ? 1 : 0, z: (data && data.fin) ? 1 : 0 };
  }

  /* Na tela, a unidade aparece sempre como "MV27 Caraguatatuba" (index.html). */
  function tit(t) { try { return tituloVoo(t); } catch (e) { return t; } } /* eslint-disable-line no-undef */
  function pad(n) { return String(n).padStart(2, '0'); }

  /* ID do voo aberto. No index.html ele é "let" (não vira window.ID), por isso vem pela ponte. */
  function currentId() {
    try {
      if (root && root.vopsBridge) return root.vopsBridge.id() || '';
      return (root && root.ID) || '';
    } catch (e) { return ''; }
  }

  function upsertIndex(id, data) {
    var ix = readIndex();
    var e = indexEntry(id, data);
    var k = -1;
    for (var i = 0; i < ix.length; i++) if (ix[i] && ix[i].id === id) { k = i; break; }
    if (k >= 0) ix[k] = e; else ix.push(e);
    jset(K_IX, ix);
  }

  function removeFromIndex(id) {
    var ix = readIndex().filter(function (x) { return x && x.id !== id; });
    jset(K_IX, ix);
  }

  /* Fotografia completa dos dados operacionais deste aparelho. */
  function snapshotLocal() {
    var ix = readIndex();
    var voos = {};
    var ids = {};
    ix.forEach(function (x) { if (x && x.id) ids[x.id] = 1; });
    store.keys().forEach(function (k) { if (isFlightKey(k)) ids[k.slice(K_FLIGHT.length)] = 1; });
    Object.keys(ids).forEach(function (id) {
      var d = readFlight(id);
      if (d && typeof d === 'object') voos[id] = d;
    });
    return {
      ix: ix,
      voos: voos,
      pm: jget(K_PM, {}),
      pmd: jget(K_PMD, {}),
      ce: jget(K_CE, []),
      cg: jget(K_CG, []),
      q: jget(K_Q, []),
      pv: jget(K_PV, []),
      cm: jget(K_CM, null)
    };
  }

  function countLocal() {
    var s = snapshotLocal();
    return { voos: Object.keys(s.voos).length, passageiros: countPax(s.voos) };
  }

  function countPax(voos) {
    var n = 0;
    Object.keys(voos || {}).forEach(function (id) {
      var v = voos[id];
      try {
        if (v && v.ida) n += v.ida.length;
        if (v && v.ret) n += v.ret.length;
      } catch (e) {}
    });
    return n;
  }

  /* Apaga SOMENTE os dados operacionais do app neste aparelho.
     Nunca é chamado sozinho: só no "Sair" e antes de hidratar outra conta. */
  function wipeLocal() {
    var ids = {};
    readIndex().forEach(function (x) { if (x && x.id) ids[x.id] = 1; });
    store.keys().forEach(function (k) { if (isFlightKey(k)) ids[k.slice(K_FLIGHT.length)] = 1; });
    Object.keys(ids).forEach(function (id) { store.del(K_FLIGHT + id); });
    store.del(K_IX); store.del(K_PM); store.del(K_PMD); store.del(K_CE); store.del(K_CG); store.del(K_Q); store.del(K_PV); store.del(K_CM); store.del(K_CL);
  }

  /* ───────────────────── espelho por conta (offline) ────────────────── */
  function mirrorKey(uid) { return 'loc6u_' + uid; }
  function queueKey(uid) { return 'loc6u_' + uid + '_q'; }
  function baseKey(uid) { return 'loc6u_' + uid + '_b'; }
  function sigKey(uid) { return 'loc6u_' + uid + '_h'; }

  function saveMirror(uid) {
    if (!uid) return;
    var s = snapshotLocal();
    return jset(mirrorKey(uid), { uid: uid, at: clock(), ix: s.ix, voos: s.voos, pm: s.pm, pmd: s.pmd, ce: s.ce, cg: s.cg, pv: s.pv, cm: s.cm });
  }

  /* O espelho só PREENCHE o que falta neste aparelho. Nunca sobrescreve um voo que já existe:
     o espelho pode estar mais antigo que o que você digitou (era isso que zerava o voo ao reabrir). */
  function hydrateFromMirror(uid) {
    var m = jget(mirrorKey(uid), null);
    if (!m || !m.voos) return 0;
    var n = 0;
    var pend = {};
    jget(queueKey(uid), []).forEach(function (x) { if (x && x.op === 'del') pend[x.id] = 1; });
    var ix = readIndex();
    Object.keys(m.voos).forEach(function (id) {
      if (pend[id] || id === 'pv' || id === 'cd' || Array.isArray(m.voos[id])) return;
      if (readFlight(id) == null && writeFlight(id, m.voos[id])) {
        n++;
        if (!ix.some(function (x) { return x && x.id === id; })) ix.push(indexEntry(id, m.voos[id]));
      }
    });
    jset(K_IX, ix);
    mergePrefs({ pm: m.pm, pmd: m.pmd, ce: m.ce, cg: m.cg });
    if (Array.isArray(m.pv) && !(jget(K_PV, []) || []).length) jset(K_PV, m.pv);
    if (m.cm && typeof m.cm === 'object' && jget(K_CM, null) == null) jset(K_CM, m.cm);
    return n;
  }

  /* ───────────────────────────── hash ──────────────────────────────── */
  function hash(v) {
    var s;
    try { s = typeof v === 'string' ? v : JSON.stringify(v); } catch (e) { s = String(v); }
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8) + '-' + s.length;
  }

  /* ───────── o voo mudou de verdade? ─────────
     O Firestore devolve os campos em ordem alfabética, então o texto cru de dois voos idênticos é diferente: nunca comparar com hash() direto.
     TELA = só a aba aberta em cada aparelho; não é dado do voo, não é enviada e não troca quando chega algo da nuvem. */
  var TELA = ['tab', 'ck2', 'vopsVisualEditorOpen'];
  function semTela(d) { if (!d || typeof d !== 'object' || Array.isArray(d)) return d; var o = Object.assign({}, d); TELA.forEach(function (k) { delete o[k]; }); return o; }
  function assina(d) { return chash(JSON.parse(JSON.stringify(semTela(d)))); }
  function semVazio(v) {
    if (Array.isArray(v)) return v.map(function (x) { var y = semVazio(x); return y === undefined ? null : y; });
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { var y = semVazio(v[k]); if (y !== undefined && !((k === 'k' || k === 'fin') && !y) && !(Array.isArray(y) && !y.length)) o[k] = y; }); return Object.keys(o).length ? o : undefined; }
    return v === '' || v == null ? undefined : v;
  }
  /* Para a pergunta de conflito: campo vazio e campo que não existe são a mesma coisa, e a hora de finalizar e as marcas da imagem do desembarque (dImg) e do que já foi copiado (cop) ou salvo no Teams (vdS) sozinhas não contam. */
  function parecidos(a, b) {
    var t = function (d) { var o = semTela(d); if (o && typeof o === 'object') { o = Object.assign({}, o); delete o.finAt; delete o.dImg; delete o.cop; delete o.vdS; } return JSON.stringify(semVazio(o)) || ''; };
    return t(a) === t(b);
  }
  /* Guarda a hora e a assinatura do conteúdo que este aparelho e a nuvem tinham em comum. Grava na hora: envio e recebimento correm juntos. */
  function marca(id, upd, data) {
    var b = jget(baseKey(st.uid), {}), h = jget(sigKey(st.uid), {}), a = assina(data);
    if (b[id] === upd && h[id] === a) return;
    b[id] = upd; h[id] = a; jset(baseKey(st.uid), b); jset(sigKey(st.uid), h);
  }
  function desmarca(id) { var b = jget(baseKey(st.uid), {}), h = jget(sigKey(st.uid), {}); delete b[id]; delete h[id]; jset(baseKey(st.uid), b); jset(sigKey(st.uid), h); }
  /* Os dois lados são diferentes: quem mudou desde a última vez que estavam iguais? 'local', 'remote' ou 'conflito' (os dois mudaram). */
  function diaPassou(d) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(d && d.m && d.m.date || '')); return !!m && new Date(+m[3], m[2] - 1, +m[1] + 1).getTime() <= clock(); }
  function decide(id, local, rdata) {
    var h = jget(sigKey(st.uid), {})[id], visto = jget(baseKey(st.uid), {})[id];
    /* Voo de dia que já passou e que este aparelho nunca sincronizou só aparece dos dois lados por importação de arquivo.
       Perguntar um por um, com o ano inteiro, é inviável: fica o mais completo; empate, o da nuvem (pedido do dono, 4.108.0). */
    if (!h && visto == null && diaPassou(local) && diaPassou(rdata)) return !parecidos(local, rdata) && flightScore(semTela(local)) > flightScore(semTela(rdata)) ? 'local' : 'remote';
    if (isBlankFlight(rdata) && !isBlankFlight(local)) return 'conflito';
    if (h ? assina(local) === h : visto && !st.dirty[id]) return 'remote';
    if (parecidos(local, rdata) || h && assina(rdata) === h) return 'local';
    return 'conflito';
  }
  /* Contagem para o monitor (vops-uso.js): só números, sem dados do voo. */
  function conta(k, n) { try { if (root && root.VOPSUso && n !== 0) root.VOPSUso.conta(k, n || 1); } catch (e) { /* nunca atrapalha */ } }

  /* ─────────────────────────── estado ──────────────────────────────── */
  var st = {
    uid: null, user: null, ready: false, booted: false,
    status: 'idle', msg: '', lastOk: 0,
    dirty: {}, base: {}, conflicts: [], unsub: [], flushing: false,
    app: null, auth: null, db: null, sdk: null, adapter: null,
    pendingMigrate: null, gateHidden: false, localOnly: false, prefsPending: false
  };

  /* ── limite grátis do Firestore ──
     São 20 mil gravações e 50 mil leituras por dia no projeto inteiro, e a conta zera à meia-noite da Califórnia. Quando o Firestore recusa por limite, o V-OPS para de gravar e avisa.
     Os dois limites são separados: a conferência lê e grava. Até a 4.117.0 ela só gravava; com as leituras esgotadas, passava, o app dizia que a nuvem voltou e tudo era recusado de novo a cada 10 minutos.
     Nada se perde: os voos ficam na fila do aparelho. Uma leitura e uma gravação pequenas conferem se voltou: em 10 minutos (pode ser só excesso de velocidade), depois de hora em hora e logo após zerar.
     A leitura continua. K_COTA = { ate: próxima conferência, volta: quando zera, n: recusas seguidas }, valendo para todas as abas do aparelho. */
  var K_COTA = 'loc6u_cota', cotaVendo = null;
  function ehCota(e) { return /resource-exhausted|quota|429/i.test(String((e && (e.code || e.message)) || e)); }
  function cotaZera(t) {   /* próxima meia-noite na Califórnia */
    try {
      var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(t)).forEach(function (x) { p[x.type] = +x.value; });
      return Math.floor(t / 1000) * 1000 + (86400 - (p.hour % 24) * 3600 - p.minute * 60 - p.second) * 1000;
    } catch (e) { return t + 43200000; }
  }
  function cota() { var c = jget(K_COTA, null); return c && typeof c === 'object' && c.ate ? c : null; }
  function cotaHora(c) { var d = new Date(c.volta), h = new Date(clock()); return (d.toDateString() === h.toDateString() ? 'hoje' : 'amanhã') + ' por volta das ' + d.getHours() + 'h' + (d.getMinutes() ? pad(d.getMinutes()) : ''); }
  function cotaMsg(c) { var n = st.uid ? jget(queueKey(st.uid), []).length : 0; return 'O limite grátis de hoje do Firebase acabou. Deve voltar até ' + cotaHora(c) + '. ' + (n ? n + (n === 1 ? ' voo está guardado' : ' voos estão guardados') + ' neste aparelho e' : 'O que você fizer fica guardado neste aparelho e') + (n > 1 ? ' sobem sozinhos.' : ' sobe sozinho.') + ' Até lá, não saia da conta nem limpe os dados do navegador.'; }
  function cotaBateu() {
    var c = cota(), t = clock(), novo = !c;
    if (c && c.ate > t) return;   /* recusa de um pedido que já estava no caminho */
    var n = c ? c.n + 1 : 1, zera = cotaZera(t);
    c = { n: n, volta: zera, ate: Math.min(t + (n === 1 ? 600000 : 3600000), zera + 60000 + Math.floor(Math.random() * 540000)) };
    jset(K_COTA, c); setStatus('cota');
    if (novo) toast('Limite grátis do Firebase atingido. Seus dados ficam neste aparelho e sobem depois, ' + cotaHora(c) + '.');
    paintAll();
  }
  /* Confere se voltou. Devolve true quando pode gravar. */
  function cotaTenta(ja) {
    var c = cota(), uid = st.uid;
    if (!c) return Promise.resolve(true);
    if (!uid || !st.adapter || !ja && clock() < c.ate || root && root.navigator && root.navigator.onLine === false) return Promise.resolve(false);
    if (cotaVendo) return cotaVendo;
    cotaVendo = Promise.resolve(st.adapter.provaCota ? st.adapter.provaCota(uid) : null).then(function () {
      store.del(K_COTA); setStatus('sync');
      flush(); pushPrefs(); syncMeta(); pushShared(); paintAll();
      toast('A nuvem voltou. Enviando o que ficou guardado.');
      return true;
    }, function (e) {
      if (ehCota(e)) { jset(K_COTA, Object.assign(c, { ate: 1 })); cotaBateu(); }
      else jset(K_COTA, Object.assign(c, { ate: clock() + 60000 }));   /* sem internet: não diz nada sobre o limite */
      return false;
    }).then(function (x) { cotaVendo = null; return x; });
    return cotaVendo;
  }
  /* Toda gravação passa por aqui: na pausa nem sai do aparelho; recusada por limite, liga a pausa. */
  function comCota(a) {
    if (!a || a.__cota) return a;
    var o = Object.create(a); o.__cota = 1;
    Object.keys(a).forEach(function (k) {
      if (!/^(set|update|push|marca|apaga)/.test(k) || typeof a[k] !== 'function') return;
      o[k] = function () {
        if (cota()) return Promise.reject({ code: 'resource-exhausted', message: 'pausa' });
        gastou(k);
        return Promise.resolve(a[k].apply(a, arguments)).catch(function (e) { if (ehCota(e)) cotaBateu(); throw e; });
      };
    });
    return o;
  }

  /* Quantas gravações este aparelho pediu hoje, por tipo: sai no relatório de diagnóstico. */
  var K_GASTO = 'loc6u_gasto', GASTO = { setVoo: 'voos', marcaConta: 'presença', updatePrefs: 'memórias', pushPax: 'passageiros da equipe', setOffvoos: 'Offvoos', setNomes: 'lista para colegas' };
  function gastou(k) { var dia = new Date(clock()).toDateString(), g = jget(K_GASTO, {}), n = GASTO[k] || 'outras'; if (g.dia !== dia) g = { dia: dia, n: {} }; g.n[n] = (g.n[n] || 0) + 1; jset(K_GASTO, g); }
  /* Documentos que o servidor mandou hoje para este aparelho, por tipo. Aproximado: o que veio do próprio aparelho não conta. */
  var K_LEU = 'loc6u_leu', LEU = { voos: 'voos', pax: 'passageiros da equipe', offvoos: 'Offvoos', uso: 'uso e erros', contas: 'contas', listas: 'lista para colegas' }, leuN = {}, leuT = null;
  function leu(nome, n) {
    if (!n) return; var k = LEU[nome] || 'outras'; leuN[k] = (leuN[k] || 0) + n;
    if (!leuT) { leuT = setTimeout(leuGuarda, 1000); if (leuT && leuT.unref) leuT.unref(); }
  }
  function leuGuarda() {
    clearTimeout(leuT); leuT = null; var dia = new Date(clock()).toDateString(), g = jget(K_LEU, {}), L = Object.keys(leuN); if (!L.length) return;
    if (g.dia !== dia) g = { dia: dia, n: {} }; L.forEach(function (k) { g.n[k] = (g.n[k] || 0) + leuN[k]; }); leuN = {}; jset(K_LEU, g);
  }
  function leituraHoje() { leuGuarda(); return gastoHoje(K_LEU); }
  function gastoHoje(chave) {
    var g = jget(chave || K_GASTO, {}), n = g.dia === new Date(clock()).toDateString() ? g.n : {}, L = Object.keys(n).sort(function (a, b) { return n[b] - n[a]; });
    return L.reduce(function (t, k) { return t + n[k]; }, 0) + (L.length ? ' (' + L.map(function (k) { return k + ' ' + n[k]; }).join(', ') + ')' : '');
  }

  /* Entrada e saída de pausa ou falha vão para o diagnóstico; o vai e vem normal (enviando, em dia) não. */
  var diagRuim = '';
  function avisaDiag(s, msg) {
    var r = s === 'cota' ? 'cota' : s === 'err' ? 'err' + msg : s === 'ok' ? '' : diagRuim; if (r === diagRuim) return;
    diagRuim = r;
    try { root.VOPSDiagnostics.log(r === 'cota' ? 'WARN' : r ? 'ERROR' : 'SUCCESS', 'NUVEM', r === 'cota' ? 'A nuvem entrou em pausa: limite grátis do Firebase (resource-exhausted).' : r ? msg || 'Falha na sincronização.' : 'A nuvem voltou ao normal.', null, { stack: '' }); } catch (e) { /* diagnóstico não carregou */ }
  }
  function setStatus(s, msg) {
    var c = s !== 'off' && s !== 'local' && st.uid && cota();
    if (c) { s = 'cota'; msg = cotaMsg(c); }
    avisaDiag(s, msg);
    st.status = s;
    st.msg = msg || '';
    if (s === 'ok') st.lastOk = clock();
    paintStatus();
  }

  var STATUS_TXT = {
    idle: 'Sem conta',
    sync: 'Sincronizando…',
    ok: 'Sincronizado',
    off: 'Sem conexão',
    err: 'Falha na sincronização',
    cota: 'Nuvem em pausa',
    local: 'Somente neste aparelho'
  };

  function statusLabel() {
    if (st.localOnly) return STATUS_TXT.local;
    var t = STATUS_TXT[st.status] || STATUS_TXT.idle;
    if (st.status === 'ok' && st.lastOk) {
      var d = new Date(st.lastOk);
      t += ' às ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    return t;
  }

  /* ───────────────────── adaptador Firestore ───────────────────────── */
  function firestoreAdapter(db, fns) {
    var doc = fns.doc, getDoc = fns.getDoc, setDoc = fns.setDoc, collection = fns.collection,
        onSnapshot = fns.onSnapshot, query = fns.query, getDocs = fns.getDocs, runTransaction = fns.runTransaction,
        where = fns.where, agora = fns.serverTimestamp;
    /* Conta as leituras para o diagnóstico; nunca atrapalha a leitura. */
    function tipo(ref) { var p = String(ref && ref.path || '').split('/'); return p.length % 2 ? p[p.length - 1] : p[p.length - 2]; }
    function contaUm(s) { try { if (!(s.metadata && s.metadata.fromCache)) leu(tipo(s.ref), 1); } catch (e) { /* só contagem */ } return s; }
    function contaLista(qs) { try { if (!(qs.metadata && qs.metadata.fromCache)) { var L = qs.docChanges().map(function (c) { return c.doc; }); if (L.length) leu(tipo(L[0].ref), L.length); } } catch (e) { /* só contagem */ } return qs; }
    getDoc = function (r) { return fns.getDoc(r).then(contaUm); };
    onSnapshot = function () {
      var a = [].slice.call(arguments), i = typeof a[1] === 'function' ? 1 : 2, cb = a[i];
      a[i] = function (s) { if (s && s.docChanges) contaLista(s); else contaUm(s); cb(s); };
      return fns.onSnapshot.apply(null, a);
    };
    /* Leitura dentro da transação. Recusada por limite, sai com erro simples: o do Firestore faria a transação insistir mais 4 vezes à toa. */
    function pega(tx, ref) { return tx.get(ref).then(contaUm, function (e) { throw ehCota(e) ? { code: 'resource-exhausted', message: 'limite' } : e; }); }
    function ms(t) { return t && t.toMillis ? t.toMillis() : 0; }
    function lista(nome, cb, onErr, desde) {   /* desde = { campo, v }: só documentos a partir desse valor */
      return onSnapshot(desde ? query(collection(db, nome), where(desde.campo, '>=', desde.v)) : query(collection(db, nome)), function (qs) {
        var o = {};
        qs.forEach(function (d) { var v = Object.assign({}, d.data({ serverTimestamps: 'estimate' })); ['criado', 'visto', 'upd'].forEach(function (k) { if (k in v) v[k] = ms(v[k]); }); if (v.ate && v.ate.toMillis) v.ate = ms(v.ate); o[d.id] = v; });
        cb(o);
      }, onErr);
    }
    /* Uma gravação direta, sem a fila interna do Firestore: com o limite estourado, o setDoc nunca responde e insiste sozinho. Assim a recusa aparece. A fila é a do app. */
    function direto(ref, data) { return runTransaction(db, function (tx) { tx.set(ref, data); return Promise.resolve(); }); }
    function prova(uid) {
      var ref = doc(db, 'users', uid, 'meta', 'teste');
      return runTransaction(db, function (tx) { return pega(tx, ref).then(function () { tx.set(ref, { schema: SCHEMA, upd: clock() }); }); }, { maxAttempts: 1 });
    }
    /* Gravações que versões antigas deixaram na fila interna vão primeiro, para não passar por cima de uma mais nova. */
    var vazia = !fns.waitForPendingWrites, demoras = 0, jaConta = {};
    function esvazia(uid) {
      if (vazia) return Promise.resolve();
      var fim; return Promise.race([fns.waitForPendingWrites(db).then(function () { return true; }), new Promise(function (ok) { fim = setTimeout(function () { ok(false); }, 15000); })]).then(function (ok) {
        clearTimeout(fim);
        if (ok || ++demoras > 3) { vazia = true; return; }
        return prova(uid).then(function () { throw { code: 'unavailable', message: 'gravações antigas ainda subindo' }; });
      });
    }
    function qVoos(uid, desde) { var c = collection(db, 'users', uid, 'voos'); return desde ? query(c, where('upd', '>', desde)) : query(c); }
    function vooRef(uid, id) { return doc(db, 'users', uid, 'voos', id); }
    function prefsRef(uid) { return doc(db, 'users', uid, 'meta', 'prefs'); }
    return {
      kind: 'firestore',
      getVoo: function (uid, id) {
        return getDoc(vooRef(uid, id)).then(function (s) { return { exists: s.exists(), data: s.exists() ? s.data() : null }; });
      },
      setVoo: function (uid, id, data) { return esvazia(uid).then(function () { return direto(vooRef(uid, id), data); }); },
      provaCota: prova,
      /* desde = 0: todos os voos (uma leitura por voo). desde > 0: só o que mudou a partir dali.
         listVoos usa a mesma consulta da escuta: com ela ligada, o Firestore responde pelo que já tem e não gasta leitura. */
      listVoos: function (uid, desde) {
        return getDocs(qVoos(uid, desde)).then(function (qs) {
          var out = []; out.cache = !!(qs.metadata && qs.metadata.fromCache);
          qs.forEach(function (d) { out.push({ id: d.id, data: d.data() }); });
          return out;
        });
      },
      watchVoos: function (uid, cb, onErr, desde) {
        return onSnapshot(qVoos(uid, desde), function (qs) {
          var ch = [];
          qs.docChanges().forEach(function (c) { ch.push({ id: c.doc.id, type: c.type, data: c.doc.data(), pending: !!(c.doc.metadata && c.doc.metadata.hasPendingWrites) }); });
          cb(ch);
        }, onErr);
      },
      getPrefs: function (uid) {
        return getDoc(prefsRef(uid)).then(function (s) { return s.exists() ? s.data() : null; });
      },
      setPrefs: function (uid, data) { return setDoc(prefsRef(uid), data); },
      /* Lê, junta e grava numa transação: dois aparelhos nunca se sobrescrevem. */
      updatePrefs: function (uid, fn) {
        return runTransaction(db, function (tx) {
          var ref = prefsRef(uid);
          return pega(tx, ref).then(function (s) {
            var antes = s.exists() ? s.data() : null, next = fn(antes);
            if (!antes || ['pm', 'pmd', 'ce', 'cg'].some(function (k) { return chash(next[k]) !== chash(antes[k]); })) tx.set(ref, next);   /* igual ao que está lá: não gasta gravação */
            return next;
          });
        });
      },
      watchPrefs: function (uid, cb, onErr) {
        return onSnapshot(prefsRef(uid), function (s) {
          cb(s.exists() ? s.data() : null, !!(s.metadata && s.metadata.hasPendingWrites));
        }, onErr);
      },
      /* Documentos extras da conta (voos programados = 'pv', mensagens = 'cm'). */
      getMeta: function (uid, name) {
        return getDoc(doc(db, 'users', uid, 'meta', name)).then(function (s) { return s.exists() ? s.data() : null; });
      },
      setMeta: function (uid, name, data) { return setDoc(doc(db, 'users', uid, 'meta', name), data); },
      /* Leitura do Offvoos compartilhada: /offvoos/ajuste (liga e desliga) e um documento por aeroporto. */
      watchOffvoos: function (id, cb, onErr) { return onSnapshot(doc(db, 'offvoos', id), function (s) { if (!(s.metadata && s.metadata.hasPendingWrites)) cb(s.exists() ? s.data() : null); }, onErr); },
      getOffvoos: function (id) { return getDoc(doc(db, 'offvoos', id)).then(function (s) { return s.exists() ? s.data() : null; }); },
      setOffvoos: function (id, data) { return setDoc(doc(db, 'offvoos', id), data); },
      /* Lista para colegas (vops-nomes.js): /listas/ajuste liga e desliga; /listas/{dia} guarda os voos do dia. Grava só o voo que mudou, sem ler. */
      watchNomes: function (cb, onErr) { return onSnapshot(doc(db, 'listas', 'ajuste'), function (s) { cb(s.exists() ? s.data() : null); }, onErr); },
      getNomes: function (dia) { return getDoc(doc(db, 'listas', dia)).then(function (s) { return s.exists() ? s.data() : null; }); },
      setNomes: function (dia, num, v) { var o = {}; o[num] = v; return runTransaction(db, function (tx) { tx.set(doc(db, 'listas', dia), { schema: SCHEMA, ult: num, upd: agora(), voos: o }, { merge: true }); return Promise.resolve(); }); },
      setNomesAjuste: function (sim) { return direto(doc(db, 'listas', 'ajuste'), { schema: SCHEMA, ligado: sim, upd: agora() }); },
      apagaNomes: function (dias) { return Promise.all(dias.map(function (d) { var ref = doc(db, 'listas', d); return runTransaction(db, function (tx) { tx.delete(ref); return Promise.resolve(); }); })); },
      /* Contas: presença, bloqueio e etiqueta de mensalidade. A hora é sempre a do servidor. */
      marcaConta: function (uid, d, reserva) {   /* sem o nome de preposto, fica o que já estava; conta nova usa o do e-mail */
        var ref = doc(db, 'contas', uid), ja = jaConta[uid];
        if (ja) return runTransaction(db, function (tx) { tx.update(ref, Object.assign({ visto: agora() }, d, { nome: d.nome || ja })); return Promise.resolve(); }).catch(function (e) { delete jaConta[uid]; throw e; });
        return getDoc(ref).then(function (s) { var v = s.exists() ? s.data() : null; var nome = d.nome || (v && v.nome) || reserva || ''; return direto(ref, Object.assign({ schema: SCHEMA, criado: v ? v.criado : agora(), visto: agora() }, d, { nome: nome })).then(function () { if (nome) jaConta[uid] = nome; }); });
      },
      watchUm: function (col, id, cb, onErr) {
        return onSnapshot(doc(db, col, id), function (s) {
          if (!s.exists() && s.metadata && s.metadata.fromCache) return;   /* ausência só vale quando vem do servidor */
          var v = s.exists() ? Object.assign({}, s.data()) : null; if (v && v.ate) v.ate = ms(v.ate); cb(v);
        }, onErr);
      },
      watchLista: lista,
      /* Empresas do primeiro acesso. Vazio só vale quando vem do servidor; cb(lista, veioDoServidor). */
      watchEmpresas: function (cb, onErr) {
        return onSnapshot(query(collection(db, 'empresas')), { includeMetadataChanges: true }, function (qs) {
          var o = {}, cache = !!(qs.metadata && qs.metadata.fromCache);
          qs.forEach(function (d) { var v = d.data(); o[d.id] = { nome: v.nome, planilha: v.planilha, equipes: v.equipes }; });
          if (!cache || Object.keys(o).length) cb(o, !cache);
        }, onErr);
      },
      apagaAntes: function (col, campo, v) { return getDocs(query(collection(db, col), where(campo, '<', v))).then(function (qs) { var p = []; qs.forEach(function (d) { p.push(fns.deleteDoc(d.ref)); }); return Promise.all(p); }); },
      apagaDoc: function (col, id) { return fns.deleteDoc(doc(db, col, id)); },
      setDocHora: function (col, id, d) { return setDoc(doc(db, col, id), Object.assign({ schema: SCHEMA, upd: agora() }, d)); },
      getAdmin: function (email) { return getDoc(doc(db, 'admins', email)).then(function (s) { return s.exists(); }); },
      getListas: function () { return getDoc(doc(db, 'config', 'listas')).then(function (s) { return s.exists() ? s.data() : null; }); },
      /* Endereço do script que manda os avisos no celular (vops-avisos.js). As listas vazias são exigidas pela regra de /config. */
      getAvisos: function () { return getDoc(doc(db, 'config', 'avisos')).then(function (s) { return s.exists() ? s.data() : null; }); },
      setAvisos: function (d) { return setDoc(doc(db, 'config', 'avisos'), { schema: 1, empresas: [], destinos: [], url: d.url, pub: d.pub, upd: Date.now() }); },
      setListas: function (data) { return setDoc(doc(db, 'config', 'listas'), data); },
      updateMeta: function (uid, name, fn) {
        return runTransaction(db, function (tx) {
          var ref = doc(db, 'users', uid, 'meta', name);
          return pega(tx, ref).then(function (s) {
            var next = fn(s.exists() ? s.data() : null);
            if (next) tx.set(ref, next);
            return next;
          });
        });
      },
      watchMeta: function (uid, name, cb, onErr) {
        return onSnapshot(doc(db, 'users', uid, 'meta', name), function (s) {
          cb(s.exists() ? s.data() : null, !!(s.metadata && s.metadata.hasPendingWrites));
        }, onErr);
      },
      /* Cadastro de passageiros compartilhado entre os colegas da equipe (coleção /pax; das outras empresas, /empresas/{empresa}/pax). */
      pushPax: function (id, e, emp) {
        return runTransaction(db, function (tx) {
          var ref = emp ? doc(db, 'empresas', emp, 'pax', id) : doc(db, 'pax', id);
          return pega(tx, ref).then(function (s) {
            if (s.exists() && ((s.data().u || 0) >= e.u)) return false;
            tx.set(ref, e);
            return true;
          });
        });
      },
      watchPax: function (since, cb, onErr, emp) {
        return onSnapshot(query(emp ? collection(db, 'empresas', emp, 'pax') : collection(db, 'pax'), where('u', '>', since)), function (qs) {
          var ch = [];
          qs.docChanges().forEach(function (c) { ch.push({ id: c.doc.id, data: c.doc.data(), pending: !!(c.doc.metadata && c.doc.metadata.hasPendingWrites) }); });
          cb(ch);
        }, onErr);
      }
    };
  }

  /* ────────────────────────── núcleo de sync ───────────────────────── */
  /* Enfileira uma alteração local (voo) para envio. */
  function touch(id, forca) {
    if (!id || !st.uid) return;
    var local = readFlight(id), h = jget(sigKey(st.uid), {})[id];
    if (!forca && !st.dirty[id] && local && h && assina(local) === h) return;   /* nada mudou: só abriu o voo ou trocou de aba */
    st.dirty[id] = 1;
    var q = jget(queueKey(st.uid), []), it = q.filter(function (x) { return x && x.id === id && x.op === 'set'; })[0];
    q = q.filter(function (x) { return x && (x.id !== id || x === it); });        /* apagou e desfez: vale o voo de volta */
    if (!it) q.push(it = { id: id, op: 'set', upd: clock() });
    it.v = (it.v || 0) + 1;                                                       /* mudou de novo durante o envio: continua na fila */
    jset(queueKey(st.uid), q);
    setStatus('sync');
    scheduleFlush();
    scheduleMirror();
  }

  /* Procura, só no aparelho (sem usar a internet), voo com mudança que ficou fora da fila. */
  function varreLocal() {
    if (!st.uid) return 0;
    var h = jget(sigKey(st.uid), {}), n = 0;
    Object.keys(h).forEach(function (id) { var d = st.dirty[id] ? null : readFlight(id); if (d && assina(d) !== h[id]) { touch(id); n++; } });
    return n;
  }

  var mirrorTimer = null;
  function scheduleMirror() {
    if (mirrorTimer) clearTimeout(mirrorTimer);
    mirrorTimer = setTimeout(function () { if (st.uid) saveMirror(st.uid); }, 2500);
  }

  function touchDelete(id) {
    if (!id || !st.uid) return;
    delete st.dirty[id];
    var q = jget(queueKey(st.uid), []).filter(function (x) { return x && x.id !== id; });
    q.push({ id: id, op: 'del', upd: clock() });
    jset(queueKey(st.uid), q);
    setStatus('sync');
    scheduleFlush();
  }

  var JUNTA_MS = 5000, flushTimer = null, flushVez = 0;
  function scheduleFlush(ms) {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(function () { flush(); }, ms == null ? JUNTA_MS : ms);   /* várias mudanças seguidas no voo viram uma gravação só; ao sair do app sobe na hora */
  }

  function flush() {
    if (!st.uid || !st.adapter || st.flushing) return Promise.resolve();
    if (root && root.navigator && root.navigator.onLine === false) { setStatus('off'); return Promise.resolve(); }
    if (cota()) { setStatus('cota'); return Promise.resolve(); }
    var q = jget(queueKey(st.uid), []);
    if (!q.length) { if (st.status !== 'ok') setStatus('ok'); retryPrefs(); return Promise.resolve(); }
    st.flushing = true;
    st.flushAt = clock();
    setStatus('sync');
    var chain = Promise.resolve(), uid = st.uid, vez = flushVez = flushVez + 1;
    /* Cada voo sai da fila assim que sobe: fila grande (importação) continua de onde parou, e uma volta nova não recomeça enquanto esta anda. */
    function feito(d) {
      var rest = jget(queueKey(uid), []).filter(function (x) { return x && x.id && !(d && d.id === x.id && d.op === x.op && (d.v || 0) === (x.v || 0)); });
      jset(queueKey(uid), rest);
      if (d && d.id && !rest.some(function (x) { return x.id === d.id; })) delete st.dirty[d.id];
    }
    q.forEach(function (item) {
      chain = chain.then(function () {
        if (vez !== flushVez || st.uid !== uid) return;
        st.flushAt = clock();
        if (!item || !item.id) { feito(item); return; }
        return pushOne(item).then(function (r) { if (r && (r.ok || r.conflict) && st.uid === uid) feito(item); });
      });
    });
    return chain.then(function () {
      if (vez !== flushVez || st.uid !== uid) return;
      var rest = jget(queueKey(uid), []);
      st.flushing = false;
      if (!rest.length) setStatus('ok'); else { setStatus('sync'); scheduleFlush(); }   /* mudou enquanto enviava */
      saveMirror(st.uid);
      paintAll();
    }).catch(function (e) {
      if (vez === flushVez) st.flushing = false;
      handleError(e);
    });
  }

  function pushOne(item) {
    var uid = st.uid, id = item.id;
    if (id === 'cd') return Promise.resolve({ ok: true });
    if (item.op === 'del') {
      return st.adapter.setVoo(uid, id, { id: id, del: 1, upd: clock(), dev: deviceId(), schema: SCHEMA })
        .then(function () { if (st.uid === uid) desmarca(id); return { ok: true }; });
    }
    if (!readFlight(id)) return Promise.resolve({ ok: true });
    return st.adapter.getVoo(uid, id).then(function (remote) {
      var r = remote && remote.exists ? remote.data : null, local = readFlight(id);
      if (st.uid !== uid) return { ok: false };
      if (!local) return { ok: true };
      if (r && !r.del && r.data) {
        if (assina(r.data) === assina(local)) { marca(id, r.upd || 0, local); return { ok: true }; }   /* já está igual lá */
        if (r.dev !== deviceId() && (r.upd || 0) > (jget(baseKey(uid), {})[id] || 0)) {
          var q = decide(id, local, r.data);
          if (q === 'conflito') return makeConflict(id, local, r);
          if (q === 'remote') {
            applyRemote(id, r.data); marca(id, r.upd || 0, r.data);
            if (id === currentId()) refreshApp();
            return { ok: true };
          }
          conta('sIgual');
        }
      }
      var payload = { id: id, upd: Math.max(clock(), ((r && r.upd) || 0) + 1), dev: deviceId(), rev: ((r && r.rev) || 0) + 1, schema: SCHEMA, data: local };
      if (r && r.conflictOf) payload.conflictOf = r.conflictOf;
      return st.adapter.setVoo(uid, id, payload).then(function () {
        if (st.uid !== uid) return { ok: false };
        marca(id, payload.upd, local);
        conta('sEnv');
        if (clock() - (item.upd || 0) > 60000) conta('sDemora');
        return { ok: true };
      });
    });
  }

  /* ───────────── qual versão do voo tem mais trabalho feito ─────────────
     Usado só para escolher a versão PRINCIPAL quando dois aparelhos divergem.
     A outra nunca é apagada: fica como cópia até você escolher. */
  function leafCount(o, depth) {
    if (depth > 6 || o == null) return 0;
    if (Array.isArray(o)) { var n = 0; o.forEach(function (x) { n += leafCount(x, depth + 1); }); return n; }
    if (typeof o === 'object') { var m = 0; Object.keys(o).forEach(function (k) { m += leafCount(o[k], depth + 1); }); return m; }
    if (typeof o === 'string') return o.trim() ? 1 : 0;
    return o ? 1 : 0;
  }
  function flightStats(d) {
    var s = { pax: 0, ck: 0, ed: 0, fin: !!(d && d.fin), leaf: 0 };
    ['ida', 'ret'].forEach(function (k) {
      ((d && d[k]) || []).forEach(function (p) {
        if (!p) return;
        s.pax++;
        if (p.k) s.ck++;
        if (p.mem || p.man || p.t) s.ed++;
      });
    });
    s.leaf = leafCount(d, 0);
    return s;
  }
  function flightScore(d) {
    var s = flightStats(d);
    return (s.fin ? 100000 : 0) + s.ck * 100 + s.ed * 100 + s.pax * 5 + s.leaf;
  }
  /* Voo "vazio": sem nenhum passageiro (e que não é desembarque livre). */
  function isBlankFlight(d) {
    if (!d || typeof d !== 'object') return true;
    if (d.free || d.fl) return false;
    return (((d.ida || []).length) + ((d.ret || []).length)) === 0;
  }

  function cfKey(uid) { return 'loc6u_' + uid + '_cf'; }
  function saveConflicts() { if (st.uid) jset(cfKey(st.uid), st.conflicts); }
  function loadConflicts(uid) {
    var l = jget(cfKey(uid), []);
    return (Array.isArray(l) ? l : []).filter(function (c) { return c && c.id && c.copyId && readFlight(c.copyId) && readFlight(c.id); });
  }
  function tagCopy(cid) {
    var ix = readIndex();
    ix.forEach(function (e) { if (e && e.id === cid && String(e.t).indexOf('· cópia') < 0) e.t = e.t + ' · cópia'; });
    jset(K_IX, ix);
  }

  /* Dois aparelhos mexeram no mesmo voo. As duas versões ficam guardadas (principal + cópia).
     A principal é a que tem mais trabalho feito — nunca a vazia. Depois você escolhe. */
  var emConflito = {};
  function makeConflict(id, local, remote, opts) {
    if (emConflito[id]) return emConflito[id];          /* envio e recebimento viram o mesmo conflito ao mesmo tempo: uma cópia só */
    var fim = function () { delete emConflito[id]; };
    var p = emConflito[id] = fazConflito(id, local, remote, opts || {});
    p.then(fim, fim);
    return p;
  }
  function fazConflito(id, local, remote, opts) {
    var uid = st.uid;
    var rdata = remote.data, ru = remote.upd || 0;
    var keepLocal = flightScore(local) > flightScore(rdata);
    var cid = id + '-c' + clock().toString(36);
    var copyData = JSON.parse(JSON.stringify(keepLocal ? rdata : local));
    var copyPayload = { id: cid, upd: clock(), dev: deviceId(), rev: 1, schema: SCHEMA, data: copyData, conflictOf: id };
    var mainPayload = keepLocal
      ? { id: id, upd: Math.max(clock(), ru + 1), dev: deviceId(), rev: (remote.rev || 0) + 1, schema: SCHEMA, data: local }
      : null;
    return st.adapter.setVoo(uid, cid, copyPayload).then(function () {
      return mainPayload ? st.adapter.setVoo(uid, id, mainPayload) : null;
    }).then(function () {
      if (st.uid !== uid) return { ok: false };
      var agora = readFlight(id), mexeu = agora && assina(agora) !== assina(local);   /* a pessoa continuou mexendo durante o envio */
      if (!keepLocal) { if (mexeu) copyData = agora; applyRemote(id, rdata); }
      writeFlight(cid, copyData);
      upsertIndex(cid, copyData);
      tagCopy(cid);
      marca(id, keepLocal ? mainPayload.upd : ru, keepLocal ? local : rdata);
      marca(cid, copyPayload.upd, copyPayload.data);
      if (mexeu) touch(keepLocal ? id : cid);
      conta('sConf');
      st.conflicts.push({
        id: id, copyId: cid, mainSide: keepLocal ? 'local' : 'remote', at: clock(), remoteAt: ru,
        local: flightStats(local), remote: flightStats(rdata),
        title: indexEntry(id, keepLocal ? local : rdata).t
      });
      saveConflicts();
      setStatus('ok');
      paintConflicts();
      if (!keepLocal && id === currentId()) refreshApp();
      if (!opts.quiet) openConflict(cid);
      return { ok: true, conflict: true };
    });
  }

  /* choice: 'local' (a deste aparelho), 'remote' (a da nuvem) ou 'both' (manter as duas por enquanto). */
  function resolveConflict(copyId, choice) {
    var c = null;
    st.conflicts.forEach(function (x) { if (x.copyId === copyId) c = x; });
    if (!c) return Promise.resolve(false);
    if (choice === 'both') { dismissConflict(copyId); closeConflict(); return Promise.resolve(true); }
    var wantLocal = choice === 'local';
    var copy = readFlight(copyId), main = readFlight(c.id);
    if (!copy || !main) { dismissConflict(copyId); closeConflict(); return Promise.resolve(false); }
    if ((c.mainSide === 'local') !== wantLocal) {          /* trocar: a cópia vira o voo principal */
      writeFlight(c.id, copy);
      upsertIndex(c.id, copy);
      touch(c.id);
    }
    removeLocal(copyId);
    touchDelete(copyId);
    st.conflicts = st.conflicts.filter(function (x) { return x.copyId !== copyId; });
    saveConflicts();
    closeConflict();
    paintConflicts();
    paintAll();
    if (c.id === currentId()) refreshApp();
    toast('Mantida a versão ' + (wantLocal ? 'deste aparelho' : 'da nuvem'));
    return flush();
  }

  function applyRemote(id, data) {
    if (!data) return;
    var aqui = readFlight(id);
    if (aqui) { data = Object.assign({}, data); TELA.forEach(function (k) { if (k in aqui) data[k] = aqui[k]; }); }   /* continua na aba em que a pessoa está */
    writeFlight(id, data);
    upsertIndex(id, data);
  }

  function removeLocal(id) {
    store.del(K_FLIGHT + id);
    removeFromIndex(id);
  }

  function handleError(e) {
    var code = String((e && (e.code || e.message)) || e);
    if (/unavailable|offline|network|failed-precondition/i.test(code)) { setStatus('off'); return; }
    if (ehCota(e)) { cotaBateu(); setStatus('cota'); return; }
    if (/permission-denied/i.test(code)) {
      setStatus('err', 'Sem permissão no Firestore. Confira as regras de segurança publicadas.');
      return;
    }
    setStatus('err', 'Falha na sincronização: ' + code);
  }

  /* Aplica as mudanças vindas da nuvem (outro dispositivo). */
  function onRemoteChanges(changes) {
    if (!st.uid) return;
    var touched = false, openChanged = false;
    var openId = currentId();
    (changes || []).forEach(function (c) {
      if (!c || !c.id || c.id === 'pv') return;
      var d = c.data || {};
      if (c.id === 'cd' || Array.isArray(d.data)) {         /* até a 4.48.0 os destinos digitados (loc6_cd) subiam como se fossem um voo */
        if (Array.isArray(d.data)) { ajGrava(ajJunta(jget(ajKey(st.uid), null), ajLocal(), ajLimpa({ destinos: d.data }))); scheduleMeta(); }
        return;
      }
      if (c.pending) return;                       /* eco da gravação deste próprio aparelho */
      if (c.type === 'removed' || d.del) {
        var copia = readFlight(c.id);
        if (copia && origemDaCopia(c.id, d) && st.dirty[c.id]) return;     /* a cópia foi mexida aqui e ainda não subiu: fica */
        if (copia) { removeLocal(c.id); touched = true; if (c.id === openId) openChanged = true; }
        if (st.conflicts.some(function (x) { return x.copyId === c.id; })) { dismissConflict(c.id); closeConflict(); }   /* já escolhido em outro aparelho */
        desmarca(c.id);
        return;
      }
      if (!d.data) return;
      var localUpd = jget(baseKey(st.uid), {})[c.id] || 0;
      if ((d.upd || 0) <= localUpd) return;
      var local = readFlight(c.id);
      if (local && (d.dev === deviceId() || assina(local) === assina(d.data))) { marca(c.id, d.upd || 0, d.data); return; }   /* gravado por este aparelho, ou já igual */
      var q = local ? decide(c.id, local, d.data) : 'remote';
      if (q === 'local') { marca(c.id, d.upd || 0, d.data); touch(c.id, true); conta('sIgual'); return; }
      if (q === 'conflito') {
        /* os dois mudaram, voo antigo nunca sincronizado, ou a nuvem trouxe um voo VAZIO por cima de um
           preenchido: preserva as duas e deixa a mais trabalhada como principal */
        makeConflict(c.id, local, d).catch(handleError);
        return;
      }
      applyRemote(c.id, d.data);
      if (d.conflictOf) tagCopy(c.id);
      marca(c.id, d.upd || 0, d.data);
      touched = true;
      if (c.id === openId) openChanged = true;
    });
    if (touched) {
      saveMirror(st.uid);
      paintAll();
      if (openChanged) refreshApp();
    }
  }

  /* Confere com a nuvem: envia o que só mudou aqui, recebe o que só mudou lá e junta cópias idênticas. */
  var conferindo = null;
  function reconcile() {
    if (!st.uid || !st.adapter) return Promise.resolve();
    if (conferindo) return conferindo;
    var uid = st.uid, solta = function () { conferindo = null; };
    varreLocal();
    var desde = st.desde || 0, t0 = clock();
    conferindo = st.adapter.listVoos(uid, desde).then(function (list) {
      if (st.uid !== uid) return;
      var certo = list && !list.cache && (st.desde || 0) === desde;
      var novos = [], nuvem = {}, base = jget(baseKey(uid), {});
      (list || []).forEach(function (x) {
        var r = x && x.data;
        if (!r || r.del || !r.data || Array.isArray(r.data)) return;
        nuvem[x.id] = r;
        var local = readFlight(x.id), b = base[x.id] || 0;
        if (!local) { certo = false; return; }   /* falta aqui: não conta como "já vi tudo" */
        if (assina(local) === assina(r.data)) marca(x.id, Math.max(b, r.upd || 0), local);
        else if (b >= (r.upd || 0)) touch(x.id, true);
        else novos.push({ id: x.id, type: 'modified', data: r, pending: false });
      });
      if (novos.length) onRemoteChanges(novos);
      juntaCopias(nuvem);
      if (!certo) return;
      var v = jget(vistoKey(uid), {}); v.em = t0; if (!desde) v.tudo = t0; jset(vistoKey(uid), v);
      if (!desde && !faltaVoo(uid).length) escutaVoos(t0 - VOLTA_MS);   /* já leu tudo: daqui em diante só o que mudar */
    }).catch(handleError).then(solta, solta);
    return conferindo;
  }

  function origemDaCopia(id, r) { var m = /^(.+)-c[0-9a-z]{7,9}$/.exec(id); return (r && r.conflictOf) || (m && m[1]) || ''; }
  /* Cópia igual ao voo principal, no aparelho e na nuvem, não tem nada a perder: sai sozinha. */
  function juntaCopias(nuvem) {
    var n = 0;
    Object.keys(nuvem).forEach(function (cid) {
      var o = origemDaCopia(cid, nuvem[cid]), m = o && nuvem[o], a = m && readFlight(cid), b = m && readFlight(o);
      if (!a || !b || cid === currentId() || st.dirty[cid] || st.dirty[o]) return;
      if (assina(a) !== assina(nuvem[cid].data) || assina(b) !== assina(m.data) || !parecidos(a, b)) return;
      removeLocal(cid); touchDelete(cid); n++;
      if (st.conflicts.some(function (x) { return x.copyId === cid; })) { dismissConflict(cid); if (DOC && DOC.getElementById('vops-cf')) closeConflict(); }
    });
    if (n) { conta('sIgual', n); paintAll(); if (!currentId()) refreshApp(); }
    return n;
  }

  /* ───────────────────── preferências (memórias) ─────────────────────
     Empresa, cargo e telefone por passageiro (pm), empresas aprendidas (ce), cargos aprendidos (cg) e
     exclusões (pmd). Cada aparelho LÊ a nuvem, JUNTA com o que tem e só então grava (transação),
     então um celular nunca apaga o que o outro salvou. */
  var prefsTimer = null;
  function schedulePrefs() {
    if (prefsTimer) clearTimeout(prefsTimer);
    prefsTimer = setTimeout(function () { pushPrefs(); }, 2000);
  }

  function localPrefs() {
    return { pm: jget(K_PM, {}), pmd: jget(K_PMD, {}), ce: jget(K_CE, []), cg: jget(K_CG, []) };
  }

  function soPrefs(p) { return { pm: p.pm || {}, pmd: p.pmd || {}, ce: p.ce || [], cg: p.cg || [] }; }

  function unionList(a, b) {
    var out = [];
    [a, b].forEach(function (l) { (Array.isArray(l) ? l : []).forEach(function (n) { if (n && out.indexOf(n) < 0) out.push(n); }); });
    return out;
  }

  /* Documento só serve para separar homônimos: guarda no máximo os 5 últimos caracteres, só letras e números. */
  function docFim(d) { return String(d == null ? '' : d).replace(/[^0-9A-Za-z]/g, '').slice(-5).toUpperCase(); }
  function limpaDoc(v) {
    if (!v || typeof v !== 'object' || v.d == null || v.d === docFim(v.d)) return v;
    var o = {}; Object.keys(v).forEach(function (k) { o[k] = v[k]; });
    o.d = docFim(v.d) || undefined;
    return o;
  }

  /* Junta duas versões das preferências. A edição mais recente de cada passageiro vence;
     uma exclusão mais nova que a edição apaga a memória nos dois lados. */
  function mergePrefsData(a, b) {
    a = a || {}; b = b || {};
    var pm = {}, pmd = {};
    [a.pmd, b.pmd].forEach(function (m) {
      Object.keys(m || {}).forEach(function (k) { pmd[k] = Math.max(pmd[k] || 0, +m[k] || 0); });
    });
    [a.pm, b.pm].forEach(function (m) {
      Object.keys(m || {}).forEach(function (k) {
        var v = m[k];
        if (!v || typeof v !== 'object') return;
        var cur = pm[k];
        if (!cur || (v.u || 0) > (cur.u || 0)) pm[k] = limpaDoc(v);
      });
    });
    Object.keys(pm).forEach(function (k) { if ((pmd[k] || 0) >= (pm[k].u || 0)) delete pm[k]; });
    Object.keys(pmd).forEach(function (k) { if (pm[k]) delete pmd[k]; });
    return { pm: pm, pmd: pmd, ce: unionList(a.ce, b.ce), cg: unionList(a.cg, b.cg) };
  }

  /* Grava o resultado da junção neste aparelho SEM disparar nova gravação na nuvem (internalWrite). */
  function writeMergedLocal(m) {
    internalWrite++;
    try {
      [[K_PM, m.pm], [K_PMD, m.pmd], [K_CE, m.ce], [K_CG, m.cg]].forEach(function (x) {
        var cur = store.get(x[0]);
        var nxt = JSON.stringify(x[1]);
        if (cur !== nxt) store.set(x[0], nxt);
      });
    } finally { internalWrite--; }
    /* O app guarda as listas de empresa/cargo na memória: avisa para atualizar o autocompletar. */
    try { if (root && root.vopsBridge && root.vopsBridge.learn) root.vopsBridge.learn(); } catch (e) {}
  }

  function mergePrefs(remote) {
    if (!remote) return null;
    var m = mergePrefsData(remote, localPrefs());
    writeMergedLocal(m);
    return m;
  }

  function pushPrefs() {
    if (!st.uid || !st.adapter) return Promise.resolve();
    /* a planilha regrava a mesma lista no aparelho a cada 2 minutos: igual ao que já está na nuvem, não lê nem grava */
    if (!st.prefsPending && st.prefsIgual === st.uid + chash(localPrefs())) { pushShared(); return Promise.resolve(null); }
    var uid = st.uid, build = function (remote) {
      var m = mergePrefsData(remote, localPrefs());   /* a ordem da nuvem vale: senão dois aparelhos regravavam a mesma lista sem parar */
      return { pm: m.pm, pmd: m.pmd, ce: m.ce, cg: m.cg, upd: clock(), schema: SCHEMA };
    };
    var run;
    if (st.adapter.updatePrefs) run = st.adapter.updatePrefs(st.uid, build);
    else run = st.adapter.getPrefs(st.uid).then(function (remote) {
      var next = build(remote);
      return st.adapter.setPrefs(st.uid, next).then(function () { return next; });
    });
    return run.then(function (next) {
      st.prefsPending = false;
      if (st.uid !== uid) return next;
      writeMergedLocal(mergePrefsData(next, localPrefs()));
      st.prefsIgual = uid + chash(soPrefs(next));
      pushShared();
      return next;
    }).catch(function (e) { st.prefsPending = true; handleError(e); });
  }

  function retryPrefs() { if (st.prefsPending) pushPrefs(); }


  /* ───────── voos programados (pv), mensagens (cm) e passageiros da equipe ─────────
     Tudo fica na conta da pessoa; só o cadastro de passageiros é compartilhado com a equipe. */
  function sortKeys(v) {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { o[k] = sortKeys(v[k]); }); return o; }
    return v;
  }
  function chash(v) { return hash(sortKeys(v)); }
  function silentErr(e) {
    var code = String((e && (e.code || e.message)) || e);
    if (/permission-denied/i.test(code)) st.sharedOff = true;
  }

  function pvBaseKey(uid) { return 'loc6u_' + uid + '_pvb'; }
  function pvHashKey(uid) { return 'loc6u_' + uid + '_pvh'; }
  function cmMetaKey(uid) { return 'loc6u_' + uid + '_cmm'; }
  function ut(x) { return Math.max(+(x && x.u) || 0, +(x && x.ts) || 0); }
  function localPv() { var v = jget(K_PV, []); return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function sortPv(items) { try { if (typeof PVCore !== 'undefined' && PVCore.sort) return PVCore.sort(items); } catch (e) {} return items; }
  function writePvLocal(items) {
    var nxt = JSON.stringify(items);
    if (store.get(K_PV) === nxt) return false;
    internalWrite++;
    try { store.set(K_PV, nxt); } finally { internalWrite--; }
    return true;
  }

  /* Junta voos programados de dois aparelhos: vale o mais novo de cada voo; o que foi apagado fica marcado
     (para não voltar do outro aparelho). */
  function mergePv(local, remote, base) {
    remote = remote || {};
    var gone = {};
    var rg = remote.gone || {};
    Object.keys(rg).forEach(function (k) { gone[k] = +rg[k] || 0; });
    var have = {};
    (local || []).forEach(function (x) { if (x && x.id) have[x.id] = 1; });
    (base || []).forEach(function (id) { if (!have[id] && !gone[id]) gone[id] = clock(); });
    var map = {};
    (remote.items || []).concat(local || []).forEach(function (x) {
      if (!x || typeof x !== 'object' || !x.id) return;
      var cur = map[x.id];
      if (!cur || ut(x) >= ut(cur)) map[x.id] = x;
    });
    var items = [];
    Object.keys(map).forEach(function (id) { if (!gone[id] || ut(map[id]) > gone[id]) items.push(map[id]); });
    var cut = clock() - 90 * 86400000;
    Object.keys(gone).forEach(function (id) { if (gone[id] < cut) delete gone[id]; });
    return { items: items, gone: gone };
  }

  var metaBusy = { pv: false, cm: false };

  function pvDirty() { return st.uid && chash(localPv()) !== jget(pvHashKey(st.uid), ''); }

  function pushPv() {
    if (!st.uid || !st.adapter || !st.adapter.updateMeta || metaBusy.pv) return Promise.resolve();
    metaBusy.pv = true;
    var uid = st.uid, merged = null;
    return st.adapter.updateMeta(uid, 'pv', function (remote) {
      merged = mergePv(localPv(), remote, jget(pvBaseKey(uid), []));
      if (remote && chash(remote.items || []) === chash(merged.items) && chash(remote.gone || {}) === chash(merged.gone)) return null;
      return { schema: SCHEMA, upd: clock(), dev: deviceId(), items: merged.items, gone: merged.gone };
    }).then(function () {
      metaBusy.pv = false;
      if (!merged) return;
      var items = sortPv(merged.items);
      writePvLocal(items);
      jset(pvBaseKey(uid), items.map(function (x) { return x.id; }));
      jset(pvHashKey(uid), chash(localPv()));
    }).catch(function (e) { metaBusy.pv = false; handleError(e); });
  }

  function applyPvRemote(remote) {
    if (!st.uid || !remote) return;
    var uid = st.uid;
    var merged = mergePv(localPv(), remote, jget(pvBaseKey(uid), []));
    var items = sortPv(merged.items);
    writePvLocal(items);
    jset(pvBaseKey(uid), items.map(function (x) { return x.id; }));
    paintAll();
  }

  /* Mensagens (motivos e modelos): vale a última edição; aparelho novo recebe o que está na nuvem. */
  function applyCmRemote(remote) {
    var uid = st.uid, rd = remote && remote.data;
    if (!uid || !rd || typeof rd !== 'object') return;
    var local = jget(K_CM, null), meta = jget(cmMetaKey(uid), null);
    if (local && meta && chash(local) !== meta.h) return;           /* edição local ainda não enviada vence */
    if (local && chash(local) === chash(rd)) { jset(cmMetaKey(uid), { h: chash(rd), r: remote.upd || 0 }); return; }
    internalWrite++;
    try { store.set(K_CM, JSON.stringify(rd)); } finally { internalWrite--; }
    jset(cmMetaKey(uid), { h: chash(rd), r: remote.upd || 0 });
  }

  function syncCm() {
    if (!st.uid || !st.adapter || !st.adapter.getMeta || metaBusy.cm) return Promise.resolve();
    var uid = st.uid, local = jget(K_CM, null), meta = jget(cmMetaKey(uid), null);
    if (local && meta && chash(local) === meta.h) return Promise.resolve();   /* nada novo para enviar */
    metaBusy.cm = true;
    return st.adapter.getMeta(uid, 'cm').then(function (remote) {
      var rd = remote && remote.data;
      if (rd && (!meta || !local)) { applyCmRemote(remote); return; }          /* aparelho novo: a nuvem vale */
      if (rd && local && chash(rd) === chash(local)) { jset(cmMetaKey(uid), { h: chash(local), r: remote.upd || 0 }); return; }
      if (!local) return;
      var p = { schema: SCHEMA, upd: clock(), dev: deviceId(), data: local };
      return st.adapter.setMeta(uid, 'cm', p).then(function () { jset(cmMetaKey(uid), { h: chash(local), r: p.upd }); });
    }).then(function () { metaBusy.cm = false; }).catch(function (e) { metaBusy.cm = false; handleError(e); });
  }

  /* Ajustes da conta (/users/{uid}/meta/ajustes): destinos digitados, analista e planner de cada unidade e aeroportos incluídos.
     Listas se somam. Na equipe da unidade vale quem mudou desde a última leitura; sem mudança, vale a nuvem. */
  var K_CD = 'loc6_cd', K_EQ = 'loc6_eq', K_AEX = 'vops_aero_extra', K_TX = 'vops_texto';
  function ajKey(uid) { return 'loc6u_' + uid + '_aj'; }
  function ajLimpa(o) {
    o = o || {}; var eq = {}, L = function (v) { return Array.isArray(v) ? v : []; }, vistos = {};
    Object.keys(o.equipes && typeof o.equipes === 'object' ? o.equipes : {}).slice(0, 200).forEach(function (u) { if (Array.isArray(o.equipes[u])) eq[u] = o.equipes[u].slice(0, 3).map(function (x) { return String(x == null ? '' : x).slice(0, 80); }); });
    var tx = root && root.VOPSTexto ? root.VOPSTexto.limpa(o.texto) : null, r = { destinos: limpaLista(L(o.destinos)), equipes: eq, aeroportos: L(o.aeroportos).filter(function (b) { return b && /^S[A-Z]{3}$/.test(b.icao) && !vistos[b.icao] && (vistos[b.icao] = 1); }).map(function (b) { return { icao: b.icao, nome: String(b.nome || b.icao).slice(0, 40) }; }).slice(0, 100) };
    if (tx) r.texto = tx;   /* emojis do texto de desembarque: vale a escolha mais nova */
    return r;
  }
  function ajLocal() { return ajLimpa({ destinos: jget(K_CD, []), equipes: jget(K_EQ, {}), aeroportos: jget(K_AEX, []), texto: jget(K_TX, null) }); }
  function ajJunta(base, l, r) {
    var eq = Object.assign({}, l.equipes, r.equipes);
    if (base) Object.keys(l.equipes).forEach(function (u) { if (chash(l.equipes[u]) !== chash((base.equipes || {})[u] || null)) eq[u] = l.equipes[u]; });
    return ajLimpa({ destinos: r.destinos.concat(l.destinos), equipes: eq, aeroportos: r.aeroportos.concat(l.aeroportos), texto: l.texto && (!r.texto || l.texto.em > r.texto.em) ? l.texto : r.texto });
  }
  function ajGrava(m) {
    internalWrite++;
    try { [[K_CD, m.destinos], [K_EQ, m.equipes], [K_AEX, m.aeroportos]].forEach(function (x) { var s = JSON.stringify(x[1]), a = store.get(x[0]); if (a !== s && (a != null || s.length > 2)) store.set(x[0], s); });
      if (m.texto && chash(m.texto) !== chash(jget(K_TX, null))) { jset(K_TX, m.texto); root.VOPSTexto.pinta(); } } finally { internalWrite--; }
    try { if (root && root.loadDests) root.loadDests(); } catch (e) {}
  }
  function applyAjRemote(remote) {
    if (!st.uid || !remote) return;
    var r = ajLimpa(remote), k = ajKey(st.uid);
    ajGrava(ajJunta(jget(k, null), ajLocal(), r)); jset(k, r);   /* o que só existe aqui fica diferente da base e sobe na próxima volta */
  }
  function syncAj() {
    var uid = st.uid;
    if (!uid || !st.adapter || !st.adapter.updateMeta || metaBusy.aj || chash(ajLocal()) === chash(jget(ajKey(uid), null) || ajLimpa())) return Promise.resolve();
    metaBusy.aj = true; var m;
    return st.adapter.updateMeta(uid, 'ajustes', function (remote) {
      if (st.uid !== uid) { m = null; return null; }
      var r = ajLimpa(remote); m = ajJunta(jget(ajKey(uid), null), ajLocal(), r);
      return chash(m) === chash(r) ? null : Object.assign({ schema: SCHEMA, upd: clock(), dev: deviceId() }, m);
    }).then(function () { metaBusy.aj = false; if (m && st.uid === uid) { ajGrava(ajJunta(m, ajLocal(), m)); jset(ajKey(uid), m); } }).catch(function (e) { metaBusy.aj = false; handleError(e); });
  }

  /* Senhas da conta (/users/{uid}/meta/senhas), que só a própria pessoa lê: senha da planilha da empresa, link do Offvoos e chaves do DECEA.
     Aqui fica só a marca (hash) do último valor sincronizado, para saber quem mudou. A da planilha só sobe depois que a planilha a aceita. */
  var K_OFV = 'vops_offvoos_link', K_AERO = 'vops_aero_keys', K_COR = 'vops_correio_link', segEntrada = false;
  function segKey(uid) { return 'loc6u_' + uid + '_seg'; }
  function segTexto(v, n) { return typeof v === 'string' ? v.slice(0, n) : null; }
  function segLimpa(o) {
    o = o || {}; var p = o.planilha, a = o.aero, r = {};
    if (p && typeof p.v === 'string' && p.v && /^[a-z0-9][a-z0-9-]{0,39}$/.test(p.emp)) r.planilha = { emp: p.emp, v: p.v.slice(0, 200) };
    if (segTexto(o.offvoos, 400) != null) r.offvoos = segTexto(o.offvoos, 400);
    if (segTexto(o.correio, 400) != null) r.correio = segTexto(o.correio, 400);
    if (a && typeof a === 'object') r.aero = { redemet: segTexto(a.redemet, 200) || '', aisKey: segTexto(a.aisKey, 200) || '', aisPass: segTexto(a.aisPass, 200) || '' };
    return r;
  }
  function segLocal() { var k = store.get('loc6_key'), l = store.get(K_OFV); return segLimpa({ planilha: k ? { emp: store.get('vops_chave_emp') || 'locatrans', v: k } : null, offvoos: l, correio: store.get(K_COR), aero: jget(K_AERO, null) }); }
  /* Traz da nuvem o que falta aqui ou o que mudou lá. Um valor trocado neste aparelho e ainda não enviado não é tocado. */
  function applySeg(remote) {
    if (!st.uid || !remote) return;
    var r = segLimpa(remote), l = segLocal(), b = jget(segKey(st.uid), {}) || {}, v = jget('vops_vinculo_v1', null), nova = false;
    ['offvoos', 'correio', 'aero'].forEach(function (k) {
      if (r[k] == null || (l[k] != null && chash(l[k]) !== b[k] && chash(l[k]) !== chash(r[k]))) return;
      if (l[k] == null || chash(l[k]) !== chash(r[k])) store.set(k === 'aero' ? K_AERO : k === 'correio' ? K_COR : K_OFV, k === 'aero' ? JSON.stringify(r.aero) : r[k]);
      b[k] = chash(r[k]);
    });
    var p = r.planilha, h = p && chash(p);
    /* Sem senha aqui e a da nuvem é a mesma já conhecida: a pessoa tocou em "Trocar chave"; só volta na próxima entrada. */
    if (p && !(v && v.emp !== p.emp) && (l.planilha ? chash(l.planilha) === b.planilha || chash(l.planilha) === h : segEntrada || b.planilha !== h)) {
      if (!l.planilha || chash(l.planilha) !== h) { store.set('loc6_key', p.v); store.set('vops_chave_emp', p.emp); store.del('loc6_since'); store.del('vops_sem_senha'); nova = true; }
      b.planilha = h;
    }
    jset(segKey(st.uid), b);
    if (nova) try { root.VOPSEmpresas.avaliar(); root.syncNow(); } catch (e) {}
  }
  function enviaSeg(campos) {
    var uid = st.uid;
    if (!uid || !st.adapter || !st.adapter.updateMeta) return Promise.resolve();
    return st.adapter.updateMeta(uid, 'senhas', function (remote) {
      return st.uid !== uid ? null : Object.assign({ schema: SCHEMA, upd: clock(), dev: deviceId() }, segLimpa(remote), campos);
    }).then(function () { if (st.uid !== uid) return; var b = jget(segKey(uid), {}) || {}; Object.keys(campos).forEach(function (k) { b[k] = chash(campos[k]); }); jset(segKey(uid), b); }).catch(handleError);
  }
  function syncSeg() {
    if (!st.uid) return Promise.resolve();
    var l = segLocal(), b = jget(segKey(st.uid), {}) || {}, c = {};
    ['offvoos', 'correio', 'aero'].forEach(function (k) { if (l[k] != null && chash(l[k]) !== b[k]) c[k] = l[k]; });
    return Object.keys(c).length ? enviaSeg(c) : Promise.resolve();
  }
  /* A planilha respondeu que a senha está certa. */
  function senhaAceita() { var p = segLocal().planilha; return st.uid && p && chash(p) !== (jget(segKey(st.uid), {}) || {}).planilha ? enviaSeg({ planilha: p }) : Promise.resolve(); }
  /* No primeiro acesso: busca antes de perguntar. */
  function trazSenhas() {
    var uid = st.uid; if (!uid || !st.adapter || !st.adapter.getMeta) return Promise.resolve();
    return st.adapter.getMeta(uid, 'senhas').then(function (r) { if (st.uid === uid) applySeg(r); }).catch(function () { /* sem internet: segue com o que está no aparelho */ });
  }

  function syncMeta() {
    if (!st.uid || !st.adapter) return Promise.resolve();
    segEntrada = false;
    var a = pvDirty() ? pushPv() : Promise.resolve();
    return a.then(function () { return syncCm(); }).then(function () { return syncAj(); }).then(function () { return syncSeg(); });
  }
  var metaTimer = null;
  function scheduleMeta() {
    if (metaTimer) clearTimeout(metaTimer);
    metaTimer = setTimeout(function () { syncMeta(); }, 1500);
  }

  /* ── passageiros compartilhados com a equipe ── */
  /* st.paxEmp: undefined = ainda não sei; null = fora da equipe; '' = Locatrans (/pax, como sempre foi); outro = cadastro daquela empresa. */
  function spKey(uid) { return 'loc6u_' + uid + '_sp' + (st.paxEmp ? '_' + st.paxEmp : ''); }
  function spullKey(uid) { return 'loc6u_' + uid + '_spull' + (st.paxEmp ? '_' + st.paxEmp : ''); }
  function paxId(k) { return 'p' + hash(k); }

  function pushShared() {
    if (!st.uid || !st.adapter || !st.adapter.pushPax || st.sharedOff || st.spBusy || st.paxEmp == null) return Promise.resolve();
    var uid = st.uid, emp = st.paxEmp, chave = spKey(uid), sp = jget(chave, {}), pm = jget(K_PM, {}), pmd = jget(K_PMD, {}), todo = [];
    Object.keys(pm).forEach(function (k) {
      var v = pm[k];
      if (v && (v.u || 0) > (sp[k] || 0)) todo.push({ schema: SCHEMA, k: k, u: v.u || 0, n: String(v.n || k), e: String(v.e || ''), c: String(v.c || ''), t: String(v.t || ''), d: docFim(v.d), del: false });
    });
    Object.keys(pmd).forEach(function (k) {
      if (!pm[k] && (pmd[k] || 0) > (sp[k] || 0)) todo.push({ schema: SCHEMA, k: k, u: pmd[k] || 0, n: '', e: '', c: '', t: '', d: '', del: true });
    });
    todo = todo.slice(0, 25);
    if (!todo.length) return Promise.resolve();
    st.spBusy = true;
    var chain = Promise.resolve();
    todo.forEach(function (e) {
      chain = chain.then(function () {
        if (st.uid !== uid || st.paxEmp !== emp) return;   /* trocou de conta ou de empresa no meio */
        return st.adapter.pushPax(paxId(e.k), e, emp).then(function () { sp[e.k] = e.u; });
      });
    });
    return chain.catch(silentErr).then(function () { st.spBusy = false; jset(chave, sp); });
  }

  function applyShared(changes) {
    if (!st.uid) return;
    var uid = st.uid, remote = { pm: {}, pmd: {} }, sp = jget(spKey(uid), {}), since = jget(spullKey(uid), 0), n = 0;
    (changes || []).forEach(function (c) {
      var d = c && c.data;
      if (!d || !d.k || c.pending) return;
      var u = +d.u || 0;
      if (u > since) since = u;
      if (u > (sp[d.k] || 0)) sp[d.k] = u;                            /* não reenviar o que veio da equipe */
      if (d.del) remote.pmd[d.k] = u;
      else remote.pm[d.k] = { n: d.n || d.k, e: d.e || undefined, c: d.c || undefined, t: d.t || undefined, d: docFim(d.d) || undefined, u: u };
      n++;
    });
    if (!n) return;
    writeMergedLocal(mergePrefsData(localPrefs(), remote));
    jset(spKey(uid), sp);
    jset(spullKey(uid), since);
  }

  function startShared() {
    if (!st.adapter || !st.adapter.watchPax || !st.uid) return;
    var fim = null, uid = st.uid;
    function solta() { if (fim) { try { fim(); } catch (e) {} } fim = null; }
    function liga(emp) {
      if (st.uid !== uid || st.paxEmp === emp) return;
      solta(); st.paxEmp = emp; st.sharedOff = false;
      if (emp == null) return;
      /* Primeira vez no cadastro de outra empresa: o que já estava no aparelho não é enviado para lá. */
      if (emp && !jget(spKey(uid), null)) { var sp = {}, pm = jget(K_PM, {}), pd = jget(K_PMD, {}); Object.keys(pm).forEach(function (k) { sp[k] = (pm[k] && pm[k].u) || 0; }); Object.keys(pd).forEach(function (k) { sp[k] = Math.max(sp[k] || 0, pd[k] || 0); }); jset(spKey(uid), sp); }
      fim = st.adapter.watchPax(jget(spullKey(uid), 0), function (c) { if (st.uid === uid && st.paxEmp === emp) applyShared(c); }, silentErr, emp);
      setTimeout(pushShared, 1500);
    }
    st.paxEmp = undefined;
    st.unsub.push(function () { solta(); st.paxEmp = undefined; });
    var mail = st.user && st.user.email;
    if (!st.adapter.watchUm || !mail) { liga(''); return; }
    /* A empresa vem de /equipe/{e-mail}, que só o administrador grava. */
    st.unsub.push(st.adapter.watchUm('equipe', mail, function (d) { liga(!d ? null : d.emp && d.emp !== 'locatrans' ? String(d.emp) : ''); }, silentErr));
  }

  /* ─────────────────────────── sessão ──────────────────────────────── */
  function deviceId() {
    var k = 'loc6u_dev';
    var v = store.get(k);
    if (!v) { v = 'd' + clock().toString(36) + Math.random().toString(36).slice(2, 6); store.set(k, v); }
    return v;
  }

  /* Ler todos os voos gasta uma leitura por voo, em cada aparelho e a cada abertura. O aparelho guarda até quando já viu
     e escuta só o que mudou dali em diante (com 2 h de folga, para relógio errado). Lê tudo na primeira vez, uma vez por
     semana e quando falta aqui algum voo que já tinha vindo. */
  var VOLTA_MS = 7200000, TUDO_MS = 7 * 86400000, soltaVoos = null;
  function vistoKey(uid) { return 'loc6u_' + uid + '_v'; }
  function faltaVoo(uid) {
    var fila = {}; jget(queueKey(uid), []).forEach(function (q) { if (q && q.op === 'del') fila[q.id] = 1; });
    return Object.keys(jget(baseKey(uid), {})).filter(function (id) { return isFlightKey(K_FLIGHT + id) && !fila[id] && store.get(K_FLIGHT + id) == null; });
  }
  function desdeQuando(uid) {
    var v = jget(vistoKey(uid), {}), t = clock(), falta = faltaVoo(uid);
    falta.forEach(desmarca);   /* sem a marca, ele volta da nuvem na leitura completa */
    if (!(v.em && v.tudo && v.em <= t && t - v.tudo < TUDO_MS && !falta.length)) return 0;
    /* Reabriu em menos de 25 min: repete a mesma consulta. O Firestore a retoma e cobra só o que mudou; uma consulta nova cobraria de novo tudo das últimas 2 h
       (depois de importar 800 voos, 800 leituras a cada abertura). */
    var d = v.em - VOLTA_MS; return v.desde && v.desde <= d && d - v.desde < 86400000 && t - v.em < 1500000 ? v.desde : d;
  }
  function escutaVoos(desde) {
    if (soltaVoos) { try { soltaVoos(); } catch (e) {} }
    st.desde = desde;
    if (desde) { var v = jget(vistoKey(st.uid), {}); if (v.desde !== desde) { v.desde = desde; jset(vistoKey(st.uid), v); } }
    soltaVoos = st.adapter.watchVoos(st.uid, function (c) {
      /* na consulta parcial, "saiu da lista" não quer dizer apagado: voo apagado chega marcado com del */
      onRemoteChanges(desde ? (c || []).filter(function (x) { return x && x.type !== 'removed'; }) : c);
    }, handleError, desde);
  }

  function startWatch() {
    stopWatch();
    if (!st.adapter || !st.uid) return;
    escutaVoos(desdeQuando(st.uid));
    st.unsub.push(function () { if (soltaVoos) { try { soltaVoos(); } catch (e) {} } soltaVoos = null; });
    loadListas();
    loadAdmin();
    if (st.adapter.watchPrefs) {
      st.unsub.push(st.adapter.watchPrefs(st.uid, function (p, pending) {
        if (!pending && p) { mergePrefs(p); st.prefsIgual = st.uid + chash(soPrefs(p)); paintAll(); }
      }, handleError));
    } else {
      st.adapter.getPrefs(st.uid).then(function (p) {
        if (p) { mergePrefs(p); paintAll(); }
      }).catch(handleError);
    }
    if (st.adapter.watchMeta) {
      st.unsub.push(st.adapter.watchMeta(st.uid, 'pv', function (r, pending) { if (!pending && r) applyPvRemote(r); }, handleError));
      st.unsub.push(st.adapter.watchMeta(st.uid, 'cm', function (r, pending) { if (!pending && r) applyCmRemote(r); }, handleError));
      st.unsub.push(st.adapter.watchMeta(st.uid, 'ajustes', function (r, pending) { if (!pending && r) applyAjRemote(r); }, handleError));
      st.unsub.push(st.adapter.watchMeta(st.uid, 'senhas', function (r, pending) { if (!pending && r) applySeg(r); }, handleError));
      st.unsub.push(st.adapter.watchMeta(st.uid, 'preposto', function (r, pending) { if (!pending && r && r.profile) { try { root.VOPSPreposto.recebe(r.profile); } catch (e) {} } }, handleError));
    }
    startShared();
    startOffvoos(); startNomes();
  }

  function stopWatch() {
    st.unsub.forEach(function (u) { try { u && u(); } catch (e) {} });
    st.unsub = [];
  }

  /* Dados do aparelho que também são de cada conta. Ao entrar outra conta, os da anterior ficam guardados e voltam com ela. */
  var K_CONTA = ['loc6_key', 'loc6_since', 'vops_avisos_v1', 'vops_preposto_nome', 'vops_preposto_profile_v1', 'vops_vinculo_v1', 'vops_chave_emp', 'vops_sem_senha', 'loc6_cd', 'loc6_eq', 'vops_aero_extra', 'vops_offvoos_link', 'vops_correio_link', 'vops_aero_keys', 'vops_tempo_reg', 'vops_texto'];
  function contaKey(uid) { return 'loc6u_' + uid + '_ap'; }
  function dadosConta() { var o = {}; K_CONTA.forEach(function (k) { var v = store.get(k); if (v != null) o[k] = v; }); return o; }
  function trocaConta(uid) {
    var dono = store.get('loc6u_dono'), guard = jget(contaKey(uid), null);
    if (dono === uid) {                               /* a mesma pessoa voltou: devolve o que o "Sair" guardou */
      if (guard) K_CONTA.forEach(function (k) { if (store.get(k) == null && guard[k] != null) store.set(k, guard[k]); });
    } else if (dono) {
      if (!jset(contaKey(dono), Object.assign({}, jget(contaKey(dono), null), dadosConta()))) return;   /* sem espaço: não apaga nada */
      K_CONTA.forEach(function (k) {
        if (guard && guard[k] != null) store.set(k, guard[k]);
        else if (guard || k.indexOf('vops_preposto') !== 0) store.del(k);
      });
      /* Conta nova neste aparelho: aproveita o nome já digitado, mas o perfil salvo na nuvem dela vale mais. */
      if (!guard) { var p = jget('vops_preposto_profile_v1', null); if (p) { p.updatedAt = 0; delete p.syncedAt; jset('vops_preposto_profile_v1', p); } }
    }
    store.del(contaKey(uid));
    store.set('loc6u_dono', uid);
  }
  /* No "Sair": chave da equipe e avisos deixam de valer no aparelho até a conta voltar. O nome fica, para a tela não travar pedindo. */
  function guardaConta(uid) {
    if (!jset(contaKey(uid), dadosConta())) return false;
    K_CONTA.forEach(function (k) { if (k.indexOf('vops_preposto') !== 0) store.del(k); });
    return true;
  }

  /* ── programação do Offvoos para a equipe ──
     Quem carrega (script ou colar) grava; os outros só leem daqui, sem link nem chave. Só funciona com o ajuste ligado por um administrador. */
  var ofv = { ligado: false, semRegra: false, icao: '', ts: {}, tx: {}, vai: {}, fim: null };
  function ofvPinta() { try { if (root && root.VOPSDashboard && root.VOPSDashboard.pintaEquipe) root.VOPSDashboard.pintaEquipe(); } catch (e) {} }
  function ofvSolta() { if (ofv.fim) { try { ofv.fim(); } catch (e) {} } ofv.fim = null; ofv.icao = ''; }
  function startOffvoos() {
    ofvSolta(); ofv.ligado = false; ofv.semRegra = false; ofv.ts = {}; ofv.tx = {}; ofv.vai = {};
    if (!st.adapter || !st.adapter.watchOffvoos) return;
    st.unsub.push(function () { ofvSolta(); ofv.ligado = false; });
    st.unsub.push(st.adapter.watchOffvoos('ajuste', function (d) {
      ofv.semRegra = false; ofv.ligado = !!(d && d.ligado === true);
      if (!ofv.ligado) ofvSolta();
      ofvPinta();
    }, function () { ofv.ligado = false; ofv.semRegra = true; ofvSolta(); ofvPinta(); }));
  }
  function ofvObservar(icao) {   /* um aeroporto, ou a lista deles em "Todos os aeroportos" */
    var l = [].concat(icao), k = l.join();
    if (!ofv.ligado || !st.uid || ofv.icao === k) return;
    ofvSolta(); ofv.icao = k;
    var uns = l.map(function (i) {
      return st.adapter.watchOffvoos(i, function (d) {
        if (!d || typeof d.txt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.dia || '') || typeof d.ts !== 'number') return;
        ofv.ts[i] = d.ts; ofv.tx[i] = hash(d.dia + d.txt);
        try { root.VOPSDashboard.recebe(i, d); } catch (e) {}
      }, function () { if (ofv.icao === k) ofvSolta(); });
    });
    ofv.fim = function () { uns.forEach(function (u) { try { u && u(); } catch (e) {} }); };
  }
  function ofvEnviar(icao, dia, ts, voos) {
    if (!ofv.ligado || !st.uid || !(ts > (ofv.ts[icao] || 0))) return Promise.resolve(false);
    var txt = JSON.stringify(voos); if (txt.length > 200000) return Promise.resolve(false);
    if (ofv.vai[icao] >= ts) return Promise.resolve(false);   /* esta leitura já está indo */
    ofv.vai[icao] = ts;
    var uid = st.uid, fim = function (r) { if (ofv.vai[icao] === ts) delete ofv.vai[icao]; return r; };
    /* Ao abrir o app ainda não se sabe o que já está na nuvem. Sem olhar antes, a mesma leitura era reenviada a cada abertura, e as regras recusavam. */
    return Promise.resolve(ofv.ts[icao] == null ? st.adapter.getOffvoos(icao) : null).then(function (d) {
      if (d && typeof d.ts === 'number') { ofv.ts[icao] = Math.max(d.ts, ofv.ts[icao] || 0); ofv.tx[icao] = hash(d.dia + d.txt); }
      if (!ofv.ligado || st.uid !== uid || !(ts > (ofv.ts[icao] || 0))) return false;
      if (ofv.tx[icao] === hash(dia + txt) && ts - ofv.ts[icao] < 1800000) return false;   /* nada mudou na programação: renova só a cada 30 min */
      return st.adapter.setOffvoos(icao, { schema: SCHEMA, ts: ts, dia: dia, txt: txt }).then(function () { ofv.ts[icao] = Math.max(ts, ofv.ts[icao] || 0); ofv.tx[icao] = hash(dia + txt); return true; });
    }).then(fim, function () { return fim(false); });   /* sem internet, ou alguém mandou uma leitura mais nova no meio */
  }
  function ofvLigar(sim) {
    if (!isAdmin() || !st.adapter || !st.adapter.setOffvoos) return Promise.reject(new Error('sem permissão'));
    return st.adapter.setOffvoos('ajuste', { schema: SCHEMA, ligado: !!sim, upd: clock() });
  }

  /* ── lista para colegas: só dois nomes, só voos de hoje (vops-nomes.js) ── */
  var nms = { ligado: false, semRegra: false };
  function nmsPinta() { try { root.VOPSNomes.pinta(); } catch (e) { /* tela fechada */ } }
  function startNomes() {
    nms.ligado = false; nms.semRegra = false; if (!st.adapter || !st.adapter.watchNomes) return;
    st.unsub.push(function () { nms.ligado = false; });
    st.unsub.push(st.adapter.watchNomes(function (d) { nms.semRegra = false; nms.ligado = !!(d && d.ligado === true); nmsPinta(); }, function () { nms.ligado = false; nms.semRegra = true; nmsPinta(); }));
  }
  var nomes = {
    /* le: administrador ou pessoa aprovada, de qualquer empresa. envia: só a equipe da Locatrans (paxEmp vazio); a conta de teste do administrador não manda voo de teste. */
    estado: function () { var a = isAdmin(); return { uid: st.uid || '', adm: a, ligado: !!st.uid && nms.ligado, semRegra: nms.semRegra, le: a || st.paxEmp != null, envia: st.paxEmp === '' }; },
    enviar: function (dia, num, v) { return st.uid && nms.ligado ? st.adapter.setNomes(dia, num, v) : Promise.reject(new Error('desligado')); },
    ler: function (dia) { return st.uid && nms.ligado ? st.adapter.getNomes(dia) : Promise.reject(new Error('desligado')); },
    limpar: function (dias) { return st.uid ? st.adapter.apagaNomes(dias) : Promise.reject(new Error('conta')); },
    /* Desliga primeiro, para ninguém gravar no meio, e só então apaga. */
    ligar: function (sim, dias) { return !isAdmin() || !st.adapter ? Promise.reject(new Error('sem permissão')) : st.adapter.setNomesAjuste(!!sim).then(function () { return sim ? null : st.adapter.apagaNomes(dias); }); }
  };

  /* Administradores extras: documento /admins/{e-mail}, criado só pelo console do Firebase. O e-mail não vai para o código. */
  function loadAdmin() {
    var uid = st.uid, e = st.user && String(st.user.email || '').toLowerCase();
    if (!e || !st.adapter || !st.adapter.getAdmin) return Promise.resolve();
    return st.adapter.getAdmin(e).then(function (sim) {
      if (st.uid !== uid) return;
      st.admin = !!sim;
      if (sim) { applyListas(); paintAll(); telaPerfil('pinta'); }
    }).catch(function () { /* regra ainda não publicada ou sem internet: segue sem ser administrador */ });
  }

  /* ── acesso da conta: castigo, banimento e espera por aprovação ──
     Quem barra de verdade são as regras do Firestore; aqui o app fecha a tela e guarda os dados da conta fora de vista. */
  var K_ENTROU = 'vops_ja_entrou', K_BLOQ = 'loc6u_bloq', ac = { user: null, doc: undefined, aprovar: false, cfg: false, uns: [], timer: null };
  function soltaAcesso() { ac.uns.forEach(function (u) { try { u && u(); } catch (e) {} }); ac.uns = []; clearTimeout(ac.timer); }
  function calcBloqueio(d, aprovar, agora) {
    if (d && d.estado === 'banido') return { tipo: 'banido' };
    if (d && d.estado === 'castigo') return d.ate > agora ? { tipo: 'castigo', ate: d.ate } : null;
    return !d && aprovar ? { tipo: 'espera' } : null;
  }
  function iniciaAcesso(user) {
    soltaAcesso();
    ac.user = user; ac.doc = undefined; ac.aprovar = false; ac.cfg = false;
    if (!st.adapter || !st.adapter.watchUm) return;
    ac.uns.push(st.adapter.watchUm('acesso', user.uid, function (d) { ac.doc = d; avaliaAcesso(); }, function () { /* regra ainda não publicada: ninguém é bloqueado */ }));
    ac.uns.push(st.adapter.watchUm('config', 'acesso', function (d) { ac.aprovar = !!(d && d.aprovar === true); ac.cfg = true; avaliaAcesso(); }, function () {}));
  }
  function avaliaAcesso() {
    var u = ac.user;
    if (!u || ac.doc === undefined || (ac.doc === null && !ac.cfg)) return Promise.resolve();
    clearTimeout(ac.timer);
    var b = calcBloqueio(ac.doc, ac.aprovar, clock()), e = String(u.email || '').toLowerCase();
    if (!b) { libera(u); return Promise.resolve(); }
    if (ADMIN_EMAILS.indexOf(e) >= 0) return Promise.resolve();
    if (b.ate) ac.timer = setTimeout(avaliaAcesso, Math.min(b.ate - clock() + 1500, 3600000));
    return (st.adapter.getAdmin ? st.adapter.getAdmin(e).catch(function () { return false; }) : Promise.resolve(false)).then(function (sim) {
      if (ac.user !== u) return;
      if (sim) libera(u); else bloqueia(u, b);
    });
  }
  function libera(u) {
    store.del(K_BLOQ);
    if (!st.bloq) return;
    st.bloq = null; entra(u);
  }
  function bloqueia(u, b) {
    var antes = jget(K_BLOQ, null), outraAba = !!antes && antes.uid === u.uid;
    var salvou = jset(K_BLOQ, { uid: u.uid, tipo: b.tipo, ate: b.ate || 0 }), dentro = st.uid === u.uid;
    if (dentro) {
      stopWatch();
      st.uid = null; st.user = null; st.admin = false; st.dirty = {}; st.conflicts = [];
      /* A cópia fica guardada e volta se a conta for liberada. Se outra aba já guardou, não grava por cima. */
      if (!outraAba && saveMirror(u.uid) && guardaConta(u.uid)) wipeLocal();
      if (salvou && root && root.location) { root.location.reload(); return; }   /* limpa também o que estava aberto na tela */
    }
    st.bloq = b;
    paintAll(); showGate();
  }
  function bloqueioHTML(b) {
    var d = new Date(b.ate || 0), t = {
      banido: ['Conta bloqueada', 'O acesso desta conta ao V-OPS está bloqueado. Para voltar a usar, fale com o administrador.'],
      castigo: ['Acesso suspenso', 'Esta conta está suspensa até <b>' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' às ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '</b>. Depois disso, o acesso volta sozinho.'],
      espera: ['Aguardando liberação', 'Sua conta foi registrada. Assim que o administrador liberar, o V-OPS abre sozinho nesta tela.']
    }[b.tipo];
    return '<h2>' + t[0] + '</h2><p class="sm">' + t[1] + '</p>' + (st.bloqEmail ? '<p class="sm">Conta: ' + esc(st.bloqEmail) + '</p>' : '') +
      '<button style="width:100%;margin-top:12px" onclick="VOPSCloud.signOutNow()">Entrar com outra conta</button>';
  }

  /* ── presença: um sinal a cada 10 minutos com a tela aberta ── */
  var BATE_MS = 600000, bateAt = 0, bateNome = '';
  /* O nome que a pessoa pôs como preposto. Só vale para a conta aberta: bloqueada ou em troca, não se sabe de quem é o nome do aparelho. */
  function nomePreposto(u) { try { return st.uid && st.uid === u.uid && root.VOPSPreposto && root.VOPSPreposto.daConta ? root.VOPSPreposto.daConta().slice(0, 100) : ''; } catch (e) { return ''; } }
  function perfilMudou() {
    paintChip();
    try { if (root.VOPSPerfil) root.VOPSPerfil.mudou(); } catch (e) {}
    if (ac.user && st.uid === ac.user.uid && nomePreposto(ac.user) !== bateNome) bate(true);
  }
  function bate(on) {
    var u = ac.user;
    if (!u || !u.email || !st.adapter || !st.adapter.marcaConta) return Promise.resolve();
    if (root && root.navigator && root.navigator.onLine === false) return Promise.resolve();
    bateAt = clock(); bateNome = nomePreposto(u);
    return st.adapter.marcaConta(u.uid, { email: u.email, nome: bateNome, versao: String((root && root.VOPS_VERSAO) || '').slice(0, 20), on: on !== false }, String(u.displayName || '').slice(0, 100)).catch(function () {});
  }
  function bateSePreciso() { if (st.uid && clock() - bateAt >= BATE_MS - 5000) bate(true); }

  /* ── painel do administrador (a tela fica em vops-contas.js) ── */
  function admGrava(col, id, d) { return isAdmin() && st.adapter && st.adapter.setDocHora ? st.adapter.setDocHora(col, id, d) : Promise.reject(new Error('sem permissão')); }
  var contas = {
    eu: function () { return st.uid; },
    principal: function (e) { return ADMIN_EMAILS.indexOf(String(e || '').toLowerCase()) >= 0; },
    observar: function (cb, onErr) {
      if (!isAdmin() || !st.adapter || !st.adapter.watchLista) return function () {};
      var o = { contas: null, acesso: {}, mensalidade: {}, admins: {}, equipe: {}, etiquetas: {}, vinculos: {}, perfis: {}, aprovar: false }, uns = ['contas', 'acesso', 'mensalidade', 'admins', 'equipe'].map(function (n) {
        return st.adapter.watchLista(n, function (v) { o[n] = v; cb(o); }, onErr);
      });
      uns.push(st.adapter.watchLista('etiquetas', function (v) { o.etiquetas = v; o.semEtiquetas = false; cb(o); }, function () { o.semEtiquetas = true; cb(o); }));   /* regra da 4.43.0: sem ela, o resto da tela continua */
      uns.push(st.adapter.watchLista('vinculos', function (v) { o.vinculos = v || {}; cb(o); }, function () { /* regra da 4.45.0 ainda não publicada */ }));
      uns.push(st.adapter.watchLista('perfis', function (v) { o.perfis = v || {}; cb(o); }, function () { /* regra da 4.74.0 ainda não publicada: sem foto nem cargo */ }));
      uns.push(st.adapter.watchUm('config', 'acesso', function (d) { o.aprovar = !!(d && d.aprovar === true); cb(o); }, onErr));
      return function () { uns.forEach(function (u) { try { u && u(); } catch (e) {} }); };
    },
    castigar: function (uid, horas) { return admGrava('acesso', uid, { estado: 'castigo', ate: new Date(clock() + horas * 3600000) }); },
    banir: function (uid) { return admGrava('acesso', uid, { estado: 'banido' }); },
    liberar: function (uid) { return admGrava('acesso', uid, { estado: 'liberado' }); },
    mensalidade: function (uid, tipo, ate) { return admGrava('mensalidade', uid, tipo === 'pago' ? { tipo: tipo, ate: ate } : { tipo: tipo }); },
    empresa: function (uid, nome, paga) { return admGrava('etiquetas', uid, { empresa: nome, paga: paga }); },
    observarUso: function (dia, cb, onErr) { return isAdmin() && st.adapter && st.adapter.watchLista ? st.adapter.watchLista('uso', cb, onErr, { campo: 'dia', v: dia }) : function () {}; },
    limparUso: function (antes) { return isAdmin() && st.adapter && st.adapter.apagaAntes ? st.adapter.apagaAntes('uso', 'dia', antes) : Promise.resolve(); },
    equipe: function (email, entra, emp) { return entra ? admGrava('equipe', email, emp && emp !== 'locatrans' ? { emp: emp } : {}) : isAdmin() ? st.adapter.apagaDoc('equipe', email) : Promise.reject(new Error('sem permissão')); },
    aprovar: function (sim) { return admGrava('config', 'acesso', { aprovar: !!sim }); }
  };

  /* ── empresas do primeiro acesso e o vínculo de cada pessoa (telas em vops-empresas.js) ── */
  var empresas = {
    observar: function (cb, onErr) { if (!st.uid || !st.adapter || !st.adapter.watchEmpresas) { onErr(); return; } st.unsub.push(st.adapter.watchEmpresas(cb, onErr)); },
    salvar: function (id, d) { return admGrava('empresas', id, d); },
    apagar: function (id) { return isAdmin() ? st.adapter.apagaDoc('empresas', id) : Promise.reject(new Error('sem permissão')); }
  };
  var vinculo = {
    observar: function (cb, onErr) { if (!st.uid || !st.adapter || !st.adapter.watchUm) { onErr(); return; } st.unsub.push(st.adapter.watchUm('vinculos', st.uid, cb, onErr)); },
    gravar: function (v) { return st.uid && st.adapter && st.adapter.setDocHora ? st.adapter.setDocHora('vinculos', st.uid, v) : Promise.reject(new Error('sem conta')); },
    gravarDe: function (uid, v) { return admGrava('vinculos', uid, v); }
  };
  /* Foto e cargo da própria conta (tela em vops-perfil.js). */
  var perfil = {
    observar: function (cb, onErr) { if (!st.uid || !st.adapter || !st.adapter.watchUm) { onErr(); return; } st.unsub.push(st.adapter.watchUm('perfis', st.uid, cb, onErr)); },
    gravar: function (d) { return st.uid && st.adapter && st.adapter.setDocHora ? st.adapter.setDocHora('perfis', st.uid, d) : Promise.reject(new Error('sem conta')); }
  };
  function telaPerfil(f) { try { if (root && root.VOPSPerfil) root.VOPSPerfil[f](); } catch (e) {} }
  function telaEmpresas(f) { try { if (root && root.VOPSEmpresas) root.VOPSEmpresas[f](); } catch (e) {} }

  function onSignedIn(user) {
    var b = jget(K_BLOQ, null), last = store.get('loc6u_last');
    st.bloq = null; st.bloqEmail = user.email || '';
    if (b && b.uid === user.uid && !(b.tipo === 'castigo' && b.ate <= clock())) {   /* já estava bloqueada: nem abre */
      if (last && last !== user.uid) { wipeLocal(); store.del('loc6u_last'); }
      st.bloq = { tipo: b.tipo, ate: b.ate }; showGate();
    } else entra(user);
    iniciaAcesso(user);
    bate(true);
  }

  function entra(user) {
    var uid = user.uid;
    var last = store.get('loc6u_last');
    trocaConta(uid);
    st.admin = false;
    st.user = user;
    st.uid = uid; segEntrada = true;
    store.set('loc6u_last', uid); store.set(K_ENTROU, '1');
    try { if (/^\?entrar/.test(root.location.search)) root.history.replaceState(null, '', root.location.pathname + root.location.hash); } catch (e) {}
    if (last && last !== uid) wipeLocal();          /* nunca misturar contas */
    hydrateFromMirror(uid);
    st.base = jget(baseKey(uid), {});
    st.dirty = {};
    st.conflicts = loadConflicts(uid).filter(function (c) { return !parecidos(readFlight(c.id), readFlight(c.copyId)); });   /* as idênticas saem na primeira conferência */
    jget(queueKey(uid), []).forEach(function (x) { if (x && x.op === 'set' && x.id) st.dirty[x.id] = 1; });
    conta('sVolta', Object.keys(st.dirty).length + varreLocal());   /* mudou e o app fechou antes de enviar */
    if (readIndex().some(function (x) { return x && x.id === 'cd'; })) removeFromIndex('cd');   /* "voo" fantasma que era a lista de destinos */
    readIndex().forEach(function (x) { if (x && /^cd-/.test(x.id) && Array.isArray(readFlight(x.id))) removeLocal(x.id); });
    if (store.get('loc6u_digitando') != null) { store.del('loc6u_digitando'); conta('sPerda'); }
    hideGate();
    paintChip();
    startWatch();
    telaEmpresas('entrou');
    telaPerfil('entrou');
    if (root && root.VOPSListas) root.VOPSListas.entrou(uid);
    setStatus('sync');
    flush();
    setTimeout(function () { reconcile(); }, 1200);
    setTimeout(function () { pushPrefs(); }, 1500);
    setTimeout(function () { syncMeta(); }, 1900);
    setTimeout(function () { pushShared(); }, 2600);
    setTimeout(function () { maybeOfferMigration(); }, 900);
    paintAll();
    setTimeout(function () { try { if (root.VOPSUso) root.VOPSUso.inicia(); } catch (e) {} }, 1500);
    setTimeout(function () { try { if (root.VOPSPreposto && root.VOPSPreposto.syncCloud) root.VOPSPreposto.syncCloud(); } catch (e) {} }, 700);
  }

  /* Aparelho que nunca usou o V-OPS vê o Dashboard com voos inventados antes de entrar (vops-visita.js).
     Link com ?, voo no # ou qualquer dado do V-OPS guardado: vai direto para a entrada. */
  function visitaPrimeiro() {
    var L = root && root.location; if (!L || L.search || L.hash) return false;
    if (store.get(K_ENTROU) || store.keys().some(function (k) { return /^loc6(i$|u_|_key$)|^vops_(preposto|vinculo|chave|sem_senha)/.test(k); })) return false;
    try { root.sessionStorage.setItem('vops_sem_abertura', '1'); } catch (e) {}
    L.replace('./?visita'); return true;
  }

  function onSignedOut() {
    if (!st.uid && visitaPrimeiro()) return;
    if (root && root.VOPSListas) root.VOPSListas.entrou('');
    stopWatch(); soltaAcesso(); ac.user = null; st.bloq = null;
    st.uid = null; st.user = null; st.admin = false; st.dirty = {}; st.conflicts = [];
    paintChip();
    paintAll();
    showGate();
  }

  /* O que ainda não chegou à nuvem nesta conta. */
  function pendentes() {
    if (!st.uid) return 0;
    var n = jget(queueKey(st.uid), []).length, cm = jget(K_CM, null), meta = jget(cmMetaKey(st.uid), null);
    if (st.prefsPending) n++;
    if (root && root.VOPSListas) n += root.VOPSListas.sujos();
    if (pvDirty() && (localPv().length || jget(pvHashKey(st.uid), ''))) n++;
    if (cm && (!meta || chash(cm) !== meta.h)) n++;
    if (chash(ajLocal()) !== chash(jget(ajKey(st.uid), null) || ajLimpa())) n++;
    return n;
  }

  /* Encerra a sessão. apagar = true também remove deste aparelho a cópia da conta; só é aceito com tudo na nuvem. */
  function signOutNow(apagar) {
    var uid = st.uid;
    apagar = apagar === true;
    if (apagar && pendentes()) { toast('Ainda há dados que não subiram. Nada foi apagado.'); return Promise.resolve(false); }
    if (uid && !apagar && !saveMirror(uid)) { toast('Sem espaço no aparelho para guardar seus dados. Sincronize ou exporte antes de sair.'); return Promise.resolve(false); }
    stopWatch();
    var fim = function () {
      if (uid && !apagar) guardaConta(uid);
      st.uid = null; st.user = null; st.admin = false;
      wipeLocal();                     /* impede que a conta anterior fique visível */
      store.del('loc6u_last');
      if (apagar) apagaAparelho(uid);
      var limpa = apagar && st.db && st.sdk && st.sdk.limpaCache ? st.sdk.limpaCache(st.db).catch(function () {}) : Promise.resolve();
      if (apagar && root && root.VOPSListas) limpa = Promise.all([limpa, root.VOPSListas.apaga(uid)]);
      return limpa.then(function () { if (root && root.location) root.location.reload(); return true; });
    };
    if (st.auth && st.sdk) return Promise.race([Promise.all([bate(false), root.VOPSAvisos ? root.VOPSAvisos.sair() : null]), new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { soltaAcesso(); return st.sdk.signOut(st.auth); }).then(fim, function () {
      toast('Não consegui sair agora. Tente de novo.'); startWatch(); if (ac.user) iniciaAcesso(ac.user); return false;
    });
    return fim();
  }

  /* Remove os dados do app neste aparelho, menos tema, zoom e o que está guardado de outras contas. */
  function apagaAparelho(uid) {
    store.keys().forEach(function (k) {
      if (!/^(loc6|vops_)/.test(k) || k === 'loc6t' || k === 'loc6u_dev') return;
      if (k.indexOf('loc6u_') === 0 && k !== 'loc6u_dono' && k !== mirrorKey(uid) && k.indexOf(mirrorKey(uid) + '_') !== 0) return;
      store.del(k);
    });
  }

  /* Botão "Sair da conta": primeiro envia o que falta, depois mostra as opções. */
  function askSignOut() {
    if (!DOC || !st.user) return Promise.resolve();
    closeAccount();
    var ov = DOC.createElement('div');
    ov.id = 'vops-acc'; ov.className = 'vops-ov';
    ov.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Sair da conta"><b>Sair da conta</b>' +
      '<div class="sm" style="margin-top:6px">' + esc(st.user.email || '') + '</div>' +
      '<div id="vops-sair" role="status" style="margin-top:12px">Enviando seus dados para a nuvem antes de sair…</div>' +
      '<button style="width:100%;margin-top:10px" onclick="VOPSCloud.closeAccount()">Cancelar</button></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) closeAccount(); });
    DOC.body.appendChild(ov);
    var off = root.navigator && root.navigator.onLine === false;
    var envio = off ? Promise.resolve() : syncNowBtn().then(function () { return pushPrefs(); }).then(function () { return syncMeta(); }).catch(function () {});
    return Promise.race([envio, new Promise(function (ok) { root.setTimeout(ok, 12000); })]).then(function () {
      var h = DOC.getElementById('vops-sair'); if (!h) return;
      var n = pendentes();
      h.innerHTML = '<div>' + (n
        ? '<b>Nem tudo subiu para a nuvem.</b> O que falta fica guardado neste aparelho e sobe quando você entrar de novo nesta conta aqui. Não limpe os dados do navegador antes disso.'
        : 'Tudo está salvo na nuvem.') + '</div>' +
        '<button class="p" style="width:100%;margin-top:12px" onclick="VOPSCloud.signOutNow()">Sair</button>' +
        '<div class="sm" style="margin-top:6px">Para trocar de conta no seu aparelho. Seus voos saem da tela e voltam quando você entrar de novo.</div>' +
        (n ? '' : '<button style="width:100%;margin-top:12px" onclick="VOPSCloud.signOutNow(true)">Sair e apagar deste aparelho</button>' +
        '<div class="sm" style="margin-top:6px">Para aparelho de outra pessoa. Apaga também a chave da equipe e os links e chaves de Configurações. Os voos continuam na nuvem.</div>');
    });
  }

  /* ───────────────────────── migração local ────────────────────────── */
  function detectLocal() {
    var s = snapshotLocal();
    var ids = Object.keys(s.voos);
    return {
      total: ids.length,
      passageiros: countPax(s.voos),
      itens: ids.map(function (id) { var e = indexEntry(id, s.voos[id]); return { id: id, t: e.t, d: e.d, h: e.h }; })
        .sort(function (a, b) { return (b.d + b.h).localeCompare(a.d + a.h); }),
      pm: Object.keys(s.pm || {}).length,
      ce: (s.ce || []).length
    };
  }

  function maybeOfferMigration() {
    if (!st.uid || !st.adapter) return;
    var d = detectLocal(), b = jget(baseKey(st.uid), {});
    /* Todos já passaram pela nuvem ou estão na fila: nem pergunta (ler a lista inteira gasta uma leitura por voo). */
    if (!d.itens.some(function (x) { return !b[x.id] && !st.dirty[x.id]; })) return;
    st.adapter.listVoos(st.uid).then(function (list) {
      var cloudIds = {};
      (list || []).forEach(function (x) { cloudIds[x.id] = 1; });
      var novos = d.itens.filter(function (x) { return !cloudIds[x.id]; });
      if (!novos.length) return;                 /* já está tudo na nuvem */
      st.pendingMigrate = d;
      showMigrateModal(d, novos.length, cloudIds);
    }).catch(handleError);
  }

  function migrateConfirm(ids) {
    var d = st.pendingMigrate;
    if (!d || !st.uid || !st.adapter) return Promise.resolve(null);
    /* Seleção: lista explícita, ou as caixas marcadas na janela, ou tudo. */
    var sel = null;
    if (Array.isArray(ids)) sel = ids;
    else if (DOC) {
      var boxes = DOC.querySelectorAll('#vops-mig input[type=checkbox][data-id]');
      if (boxes && boxes.length) {
        sel = [];
        for (var bi = 0; bi < boxes.length; bi++) if (boxes[bi].checked) sel.push(boxes[bi].getAttribute('data-id'));
      }
    }
    if (!sel) sel = d.itens.map(function (x) { return x.id; });
    var selMap = {};
    sel.forEach(function (id) { selMap[id] = 1; });
    var s = snapshotLocal();
    var rep = { importados: 0, jaImportados: 0, copias: 0, ignorados: d.itens.length - sel.length, falhas: [] };
    var chain = Promise.resolve();
    d.itens.forEach(function (it) {
      if (!selMap[it.id]) return;                /* não marcado: fica só neste aparelho */
      chain = chain.then(function () {
        var local = s.voos[it.id];
        if (!local) return;
        return st.adapter.getVoo(st.uid, it.id).then(function (r) {
          var remote = r && r.exists ? r.data : null;
          if (remote && !remote.del) {
            if (assina(remote.data) === assina(local)) { rep.jaImportados++; marca(it.id, remote.upd || 0, local); return; }
            return makeConflict(it.id, local, remote, { quiet: true }).then(function () { rep.copias++; });
          }
          var p = { id: it.id, upd: clock(), dev: deviceId(), rev: 1, schema: SCHEMA, data: local };
          return st.adapter.setVoo(st.uid, it.id, p).then(function () { rep.importados++; marca(it.id, p.upd, local); });
        }).catch(function (e) { if (ehCota(e)) { touch(it.id, true); rep.guardados = (rep.guardados || 0) + 1; return; } rep.falhas.push({ id: it.id, erro: String((e && (e.code || e.message)) || e) }); });
      });
    });
    return chain.then(function () {
      return pushPrefs().then(function () { return rep; });
    }).then(function (r) {
      saveMirror(st.uid);
      setStatus('ok');
      paintAll();
      showMigrateReport(r);
      return r;
    });
  }

  /* ─────────────────────────── backup ──────────────────────────────── */
  function buildBackup() {
    var s = snapshotLocal(), fp = root && root.VOPSPonto && root.VOPSPonto.exporta ? root.VOPSPonto.exporta() : null, lp = root && root.VOPSListas ? root.VOPSListas.exporta() : null;
    return Object.assign({
      app: 'V-OPS', tipo: 'backup', versao: APP_VER, schema: SCHEMA,
      exportadoEm: new Date(clock()).toISOString(),
      conta: st.user ? { uid: st.uid, email: st.user.email || '', nome: st.user.displayName || '' } : null,
      totais: { voos: Object.keys(s.voos).length, passageiros: countPax(s.voos), programados: Array.isArray(s.pv) ? s.pv.length : 0 },
      voos: s.voos, programados: Array.isArray(s.pv) ? s.pv : [], comunicacoes: (s.cm && typeof s.cm === 'object') ? s.cm : null, indice: s.ix, prefs: { pm: s.pm, pmd: s.pmd, ce: s.ce, cg: s.cg }
    }, fp ? { ponto: fp } : {}, lp ? { listas: lp } : {});
  }

  function exportBackup() {
    var b = buildBackup();
    var txt = JSON.stringify(b, null, 2);
    try {
      var blob = new Blob([txt], { type: 'application/json' });
      var a = DOC.createElement('a');
      var d = new Date();
      a.href = URL.createObjectURL(blob);
      a.download = 'vops-backup-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json';
      DOC.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      toast('Backup gerado com ' + b.totais.voos + ' voo(s)');
    } catch (e) { toast('Não consegui gerar o arquivo'); }
    return b;
  }

  function validateBackup(obj) {
    var errs = [];
    if (!obj || typeof obj !== 'object') return { ok: false, erros: ['Arquivo não é um JSON de backup.'] };
    if (obj.app !== 'V-OPS') errs.push('O arquivo não foi gerado pelo V-OPS.');
    if (!obj.voos || typeof obj.voos !== 'object') errs.push('Não há voos no arquivo.');
    var ids = obj.voos ? Object.keys(obj.voos) : [];
    var ruins = ids.filter(function (id) { var v = obj.voos[id]; return !v || typeof v !== 'object'; });
    /* Id fora do padrão (ou igual ao nome de uma configuração) não vem de um backup gerado pelo V-OPS. */
    ruins = ruins.concat(ids.filter(function (id) { return ruins.indexOf(id) < 0 && !isFlightKey(K_FLIGHT + id); }));
    if (ruins.length) errs.push(ruins.length + ' registro(s) com formato inválido.');
    if (obj.programados != null && !Array.isArray(obj.programados)) errs.push('Lista de próximos voos inválida.');
    else if ((obj.programados || []).some(function (p) { return !p || typeof p !== 'object' || !isFlightKey(K_FLIGHT + p.id); })) errs.push('Lista de próximos voos com registro inválido.');
    if (obj.comunicacoes != null && typeof obj.comunicacoes !== 'object') errs.push('Biblioteca de comunicações inválida.');
    return { ok: errs.length === 0, erros: errs, total: ids.length, passageiros: countPax(obj.voos || {}) };
  }

  function importBackup(obj, opts) {
    opts = opts || {};
    var v = validateBackup(obj);
    if (!v.ok) return Promise.resolve({ ok: false, erros: v.erros });
    var rep = { adicionados: 0, substituidos: 0, ignorados: 0, falhas: [] };
    var ids = Object.keys(obj.voos);
    ids.forEach(function (id) {
      var existe = !!readFlight(id);
      if (existe && !opts.substituir) { rep.ignorados++; return; }
      if (writeFlight(id, obj.voos[id])) {
        upsertIndex(id, obj.voos[id]);
        if (existe) rep.substituidos++; else rep.adicionados++;
        if (st.uid) touch(id);
      } else rep.falhas.push({ id: id, erro: 'sem espaço local' });
    });
    if (Array.isArray(obj.programados)) jset(K_PV, obj.programados);
    if (obj.comunicacoes && typeof obj.comunicacoes === 'object') jset(K_CM, obj.comunicacoes);
    if (obj.prefs) {
      var pm = jget(K_PM, {});
      Object.keys(obj.prefs.pm || {}).forEach(function (k) { if (!pm[k]) pm[k] = limpaDoc(obj.prefs.pm[k]); });
      jset(K_PM, pm);
      var ce = jget(K_CE, []);
      (obj.prefs.ce || []).forEach(function (n) { if (n && ce.indexOf(n) < 0) ce.push(n); });
      jset(K_CE, ce);
      var cg = jget(K_CG, []);
      (obj.prefs.cg || []).forEach(function (n) { if (n && cg.indexOf(n) < 0) cg.push(n); });
      jset(K_CG, cg);
    }
    if (st.uid) { saveMirror(st.uid); pushPrefs(); }
    paintAll();
    var fim = { ok: true, rep: rep, total: ids.length };
    if (obj.listas && root && root.VOPSListas) root.VOPSListas.importa(obj.listas).catch(function () {});
    if (!obj.ponto || !root || !root.VOPSPonto || !root.VOPSPonto.importa) return Promise.resolve(fim);
    return root.VOPSPonto.importa(obj.ponto).then(function (n) { rep.ponto = n; return fim; }, function () { return fim; });
  }

  /* ───────────────────────────── UI ────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function $(sel) { return DOC ? DOC.querySelector(sel) : null; }
  function toast(t) {
    if (root && typeof root.toast === 'function') { try { root.toast(t); return; } catch (e) {} }
    if (!DOC) return;
    var d = DOC.getElementById('vops-toast');
    if (!d) { d = DOC.createElement('div'); d.id = 'vops-toast'; DOC.body.appendChild(d); }
    d.textContent = t; d.className = 'on';
    clearTimeout(d._t); d._t = setTimeout(function () { d.className = ''; }, 3200);
  }

  function gateHTML() {
    var pend = !isConfigured();
    return '<div class="gate-in">' +
      '<div class="gate-brand"><img src="icon-192-v2.png" alt="" width="72" height="72"><div><h1>V-OPS</h1><p>Flight &amp; Ground Operations</p><p class="gate-ver">Versão ' + esc(String((root && root.VOPS_VERSAO) || '')) + '. Desenvolvido por <a href="https://www.instagram.com/frostyvex/" target="_blank" rel="noopener noreferrer">@frostyvex</a></p></div></div>' +
      '<div class="gate-card">' +
      (st.bloq ? bloqueioHTML(st.bloq) + '</div></div>' :
      '<h2>Entrar na sua conta</h2>' +
      '<p class="sm">O acesso serve para guardar seus voos na nuvem e abrir os mesmos registros em outros aparelhos. Cada conta Google tem o seu próprio espaço. O V-OPS registra nome, foto, uso, voos assumidos e erros para melhorar, sem nomes de passageiros.</p>' +
      (pend
        ? '<div class="w" style="margin-top:12px">A configuração do Firebase ainda não foi preenchida neste site. Enquanto isso, o V-OPS funciona somente neste aparelho.</div>' +
          '<button class="p" style="width:100%;margin-top:12px" disabled>Entrar com Google</button>' +
          '<button style="width:100%;margin-top:8px" onclick="VOPSCloud.continueLocal()">Continuar sem conta (somente neste aparelho)</button>' +
          '<p class="sm" style="margin-top:10px">Para ativar a nuvem, siga o arquivo <b>PASSO-A-PASSO-FIREBASE.md</b> e preencha <b>firebase-config.js</b>.</p>'
        : '<button class="p gate-g" style="width:100%;margin-top:14px" onclick="VOPSCloud.signIn()">' +
          '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.5c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.5-4.2 6.6-10.3 6.6-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.6l-7.6-5.9c-2 1.4-4.7 2.4-7.6 2.4-6.4 0-11.7-3.7-13.6-9.2l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>' +
          '<span>Entrar com Google</span></button>' +
          '<p class="sm" style="margin-top:10px">Você escolhe a conta na janela do Google. Não pedimos senha e não criamos cadastro.</p>' +
          '<button style="width:100%;margin-top:10px" onclick="location.href=\'./?visita\'">Dar uma olhada antes</button>') +
      '<div id="gate-st" class="sm" style="margin-top:10px" role="status" aria-live="polite"></div>' +
      '</div>' +
      '<p class="gate-foot">Seus dados ficam na sua conta Google</p>' +
      '</div>');
  }

  function showGate() {
    if (!DOC) return;
    var g = DOC.getElementById('vops-gate');
    if (!g) {
      g = DOC.createElement('div');
      g.id = 'vops-gate';
      g.setAttribute('role', 'dialog');
      g.setAttribute('aria-modal', 'true');
      g.setAttribute('aria-label', 'Entrar no V-OPS');
      DOC.body.appendChild(g);
    }
    telaEmpresas('saiu');
    telaPerfil('saiu');
    g.innerHTML = gateHTML();
    g.hidden = false;
    DOC.documentElement.dataset.vopsGate = '1';
    if (st.bloq) DOC.documentElement.dataset.vopsBloq = '1'; else delete DOC.documentElement.dataset.vopsBloq;
    st.gateHidden = false;
  }

  function hideGate() {
    var g = DOC && DOC.getElementById('vops-gate');
    if (g) { g.hidden = true; g.innerHTML = ''; }
    if (DOC) { delete DOC.documentElement.dataset.vopsGate; delete DOC.documentElement.dataset.vopsBloq; }
    st.gateHidden = true;
  }

  function continueLocal() {
    st.localOnly = true;
    hideGate();
    telaEmpresas('avaliar');
    setStatus('local');
    paintChip();
    toast('Modo somente neste aparelho. Ative a nuvem quando a configuração estiver pronta.');
  }

  function paintStatus() {
    if (!DOC) return;
    var el = DOC.getElementById('vops-sync');
    if (el) {
      el.hidden = !(st.uid || st.localOnly);
      el.dataset.s = st.status === 'cota' ? 'err' : st.status;
      el.innerHTML = '<i class="dot" aria-hidden="true"></i><span>' + esc(statusLabel()) + '</span>';
      el.title = st.msg || statusLabel();
    }
    var gs = DOC.getElementById('gate-st');
    if (gs && st.msg) gs.textContent = st.msg;
  }

  function paintChip() {
    if (!DOC) return;
    var host = DOC.getElementById('vops-user');
    if (!host) return;
    if (!st.user) { host._h = ''; host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    var u = st.user;
    var PF = root.VOPSPerfil, nm = PF ? PF.nome() : u.displayName || (u.email || '').split('@')[0], h;
    h = '<button class="uchip" onclick="window.VOPSPonto&&VOPSPonto.pode()?VOPSPonto.menu():VOPSCloud.openAccount()" aria-haspopup="dialog" title="' + esc(u.email || '') + '">' + (PF ? PF.avatar(nm, PF.meu(), 'p') : '') +
      '<span class="un">' + esc(nm) + '</span></button>';
    if (host._h !== h) { host._h = h; host.innerHTML = h; }
  }

  function openAccount() {
    if (!DOC || !st.user) return;
    closeAccount();
    var u = st.user;
    var ov = DOC.createElement('div');
    ov.id = 'vops-acc';
    ov.className = 'vops-ov';
    ov.innerHTML = '<div class="cd vops-modal pf-m" role="dialog" aria-modal="true" aria-label="Sua conta">' +
      (root.VOPSPerfil ? root.VOPSPerfil.cartao() : '<div class="pf-i">' + esc(u.email || '') + '</div>') +
      '<div class="pf-i"><div class="sm" style="border-top:1px solid var(--bd);padding-top:12px">Estado: <b>' + esc(statusLabel()) + '</b></div>' +
      (st.msg ? '<div class="sm">' + esc(st.msg) + '</div>' : '') +
      '<div class="pf-b">' +
      '<button class="p" onclick="VOPSCloud.flushNow()">Sincronizar agora</button>' +
      '<button onclick="VOPSCloud.exportaTudo()">Exportar meus dados</button>' +
      '<button onclick="VOPSCloud.importPick()">Importar backup</button>' +
      '<button onclick="VOPSCloud.askSignOut()">Sair da conta</button>' +
      '</div>' +
      '<button style="width:100%;margin-top:10px" onclick="VOPSCloud.closeAccount()">Fechar</button>' +
      '</div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) closeAccount(); });
    DOC.body.appendChild(ov);
  }

  function closeAccount() {
    var ov = DOC && DOC.getElementById('vops-acc');
    if (ov) ov.remove();
  }

  function paintConflicts() {
    if (!DOC) return;
    var host = DOC.getElementById('vops-conf');
    if (!host) return;
    if (!st.conflicts.length) { host.hidden = true; host.innerHTML = ''; return; }
    host.hidden = false;
    host.innerHTML = '<div class="cd" style="border-left:3px solid #f59e0b"><b>Voo alterado em dois aparelhos</b>' +
      '<div class="sm">Nada foi perdido: as duas versões estão guardadas. Escolha qual manter.</div>' +
      st.conflicts.slice(-3).map(function (c) {
        return '<div class="sm" style="margin-top:8px">' + esc(tit(c.title) || c.id) + '</div>' +
          '<div class="row" style="margin-top:4px"><button class="p" onclick="VOPSCloud.openConflict(\'' + esc(c.copyId) + '\')">Escolher versão</button>' +
          '<button onclick="location.hash=\'' + esc(c.copyId) + '\'">Abrir cópia</button>' +
          '<button onclick="VOPSCloud.dismissConflict(\'' + esc(c.copyId) + '\')">Dispensar</button></div>';
      }).join('') + '</div>';
  }

  function dismissConflict(copyId) {
    st.conflicts = st.conflicts.filter(function (c) { return c.copyId !== copyId; });
    saveConflicts();
    paintConflicts();
  }

  function statTxt(s) {
    s = s || {};
    return (s.pax || 0) + ' passageiro(s) · ' + (s.ck || 0) + ' check-in(s) marcado(s) · ' + (s.ed || 0) + ' editado(s) (empresa/cargo/telefone)' + (s.fin ? ' · finalizado' : '');
  }

  /* O que é diferente entre a versão deste aparelho (a) e a da nuvem (b): [{ t, a, b }]. */
  var ROT_M = { unit: 'Unidade', prefix: 'Aeronave', etd: 'Decolagem prevista', date: 'Data', atend: 'Atendimento', cia: 'Companhia' };
  var ROT_P = { k: 'check-in', e: 'empresa', c: 'cargo', t: 'telefone', d: 'documento' };
  var ROT_S = { vd: 'Respostas do V-Drops', fin: 'Voo finalizado', pouso: 'Pouso', man: 'Textos do status', op21: 'Planilha operacional', radio: 'Lista do rádio', rdTx: 'Lista do rádio', lo: 'Desembarque Locatrans', modec: 'Mensagem Modec', vopsVisualEdit: 'Arte de desembarque', lb: 'Local do desembarque', cars: 'Carros', desModec: 'Precisa de desembarque MODEC', desLoc: 'Precisa de desembarque Locatrans', fd: 'Data', fu: 'Unidade' };
  function difs(a, b) {
    a = a || {}; b = b || {};
    var out = [], S = function (v) { return JSON.stringify(semVazio(v)) || ''; }, chaves = function (x, y) { return Object.keys(Object.assign({}, x, y)).filter(function (k) { return S(k === 'k' || k === 'fin' ? !!(x || {})[k] : (x || {})[k]) !== S(k === 'k' || k === 'fin' ? !!(y || {})[k] : (y || {})[k]); }); };
    var val = function (v) { v = v === true || v === 1 ? 'sim' : v == null || v === '' || v === 0 || v === false ? '' : typeof v === 'object' ? 'diferente' : String(v); return v.length > 40 ? v.slice(0, 39) + '…' : v || 'vazio'; };
    var poe = function (t, x, y) { if (!out.some(function (o) { return o.t === t; })) out.push({ t: t, a: x, b: y }); };
    chaves(a.m, b.m).forEach(function (k) { if (ROT_M[k]) poe(ROT_M[k], val((a.m || {})[k]), val((b.m || {})[k])); else poe('Outros dados do voo', 'diferente', 'diferente'); });
    [['ida', 'embarque'], ['ret', 'desembarque']].forEach(function (l) {
      var mapa = function (L) { var o = {}, v = {}; (Array.isArray(L) ? L : []).forEach(function (p) { if (!p) return; var n = String(p.n || 'Sem nome'), q = v[n] = (v[n] || 0) + 1; o[q > 1 ? n + ' (' + q + ')' : n] = p; }); return o; }, A = mapa(a[l[0]]), B = mapa(b[l[0]]), antes = out.length;
      Object.keys(Object.assign({}, A, B)).forEach(function (n) {
        if (!A[n] || !B[n]) { poe(n + ' no ' + l[1], A[n] ? 'está' : 'não está', B[n] ? 'está' : 'não está'); return; }
        chaves(A[n], B[n]).forEach(function (k) { if (ROT_P[k]) poe(n + ', ' + ROT_P[k], k === 'k' ? (A[n].k ? 'marcado' : 'não marcado') : val(A[n][k]), k === 'k' ? (B[n].k ? 'marcado' : 'não marcado') : val(B[n][k])); else poe(n + ', outros dados', 'diferente', 'diferente'); });
      });
      if (out.length === antes && S(a[l[0]]) !== S(b[l[0]])) { var ord = function (L) { return (L || []).map(function (p) { return p && p.n; }).join(); }; if (ord(a[l[0]]) !== ord(b[l[0]])) poe('Ordem da lista de ' + l[1], 'diferente', 'diferente'); }
    });
    chaves(semTela(a), semTela(b)).forEach(function (k) { if (/^(m|ida|ret|finAt|dImg|cop|vdS)$/.test(k)) return; var t = ROT_S[k] || 'Outros ajustes do voo'; poe(t, k === 'fin' ? (a.fin ? 'sim' : 'não') : val(a[k]), k === 'fin' ? (b.fin ? 'sim' : 'não') : val(b[k])); });
    return out;
  }
  function difsHTML(c) {
    var p = readFlight(c.id), q = readFlight(c.copyId), loc = c.mainSide === 'local', L = difs(loc ? p : q, loc ? q : p);
    if (!L.length) return '';
    return '<div class="sm" style="margin-top:8px"><b>O que é diferente</b></div><div class="vc-dif" style="max-height:32vh;overflow:auto">' + L.slice(0, 30).map(function (d) {
      return '<div class="sm" style="margin-top:6px;overflow-wrap:anywhere"><b>' + esc(d.t) + '</b>' + (d.a === d.b ? '' : '<br>Este aparelho: ' + esc(d.a) + '<br>Nuvem: ' + esc(d.b)) + '</div>';
    }).join('') + (L.length > 30 ? '<div class="sm" style="margin-top:6px">E mais ' + (L.length - 30) + '.</div>' : '') + '</div>';
  }

  function openConflict(copyId) {
    if (!DOC) return;
    var c = null;
    st.conflicts.forEach(function (x) { if (x.copyId === copyId) c = x; });
    if (!c) return;
    closeConflict();
    var rt = c.remoteAt ? new Date(c.remoteAt) : null;
    var when = rt ? ' · alterada em ' + pad(rt.getDate()) + '/' + pad(rt.getMonth() + 1) + ' às ' + pad(rt.getHours()) + ':' + pad(rt.getMinutes()) : '';
    var q = "'" + esc(copyId) + "'";
    function card(titulo, stats, extra, side) {
      var principal = (c.mainSide === side);
      return '<div class="vc' + (principal ? ' main' : '') + '"><b>' + titulo + '</b>' +
        (principal ? '<span class="sm" style="display:block;color:#7c3aed">Está como voo principal agora (a mais trabalhada)</span>' : '<span class="sm" style="display:block">Está guardada como cópia</span>') +
        '<div class="sm" style="margin-top:4px">' + esc(statTxt(stats)) + esc(extra) + '</div>' +
        '<button class="p" style="width:100%;margin-top:8px" onclick="VOPSCloud.resolveConfirm(this,' + q + ',\'' + side + '\')">Manter esta</button></div>';
    }
    var ov = DOC.createElement('div');
    ov.id = 'vops-cf';
    ov.className = 'vops-ov';
    ov.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Escolher a versão do voo">' +
      '<b>Este voo foi alterado em dois aparelhos</b>' +
      '<div class="sm" style="margin-top:4px">' + esc(tit(c.title) || c.id) + '</div>' +
      '<div class="sm" style="margin-top:6px">Nada foi perdido. A versão com mais trabalho feito ficou como principal e a outra foi guardada como cópia. Escolha qual manter.</div>' + difsHTML(c) +
      '<div class="vc-grid">' + card('Deste aparelho', c.local, '', 'local') + card('Da nuvem (outro aparelho)', c.remote, when, 'remote') + '</div>' +
      '<div class="row" style="margin-top:10px"><button onclick="VOPSCloud.resolveConflict(' + q + ',\'both\')">Decidir depois (manter as duas)</button></div>' +
      '<div class="sm" style="margin-top:8px">“Manter esta” pede um segundo toque para confirmar e apaga a outra versão, também na nuvem.</div>' +
      '</div>';
    DOC.body.appendChild(ov);
  }

  function closeConflict() {
    var ov = DOC && DOC.getElementById('vops-cf');
    if (ov) ov.remove();
  }

  /* Dois toques: o primeiro só pede confirmação. */
  function resolveConfirm(btn, copyId, choice) {
    if (btn && !btn.dataset.c) {
      btn.dataset.c = '1';
      btn.textContent = 'Toque de novo para confirmar';
      return;
    }
    return resolveConflict(copyId, choice);
  }

  function showMigrateModal(d, novos, cloudIds) {
    if (!DOC) return;
    var ov = DOC.createElement('div');
    ov.id = 'vops-mig';
    ov.className = 'vops-ov';
    var cid = cloudIds || {};
    var linhas = d.itens.map(function (x) {
      var na = !!cid[x.id];
      return '<tr><td><input type="checkbox" data-id="' + esc(x.id) + '"' + (na ? ' disabled' : ' checked') + '></td>' +
        '<td>' + esc(x.d.split('-').reverse().join('/')) + '</td><td>' + esc(x.h) + '</td><td>' + esc(tit(x.t)) + '</td>' +
        '<td>' + (na ? 'já na conta' : '') + '</td></tr>';
    }).join('');
    ov.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Escolher voos para importar">' +
      '<b>Escolha o que importar deste aparelho</b>' +
      '<div class="sm" style="margin-top:6px">Marque só os voos que devem ir para a sua conta Google. Nada é apagado deste aparelho e nada que já está na conta é sobrescrito.</div>' +
      '<div class="sm" style="margin-top:8px"><b>' + d.total + '</b> voo(s) · <b>' + d.passageiros + '</b> passageiro(s) · <b>' + d.pm + '</b> memória(s) de edição · <b>' + d.ce + '</b> empresa(s) aprendida(s)</div>' +
      '<div class="sm">Já existem na conta: ' + (d.total - novos) + ' · selecionados: <b id="mig-n">' + novos + '</b></div>' +
      '<div class="row" style="margin-top:8px"><button onclick="VOPSCloud.migSel(1)">Marcar todos</button><button onclick="VOPSCloud.migSel(0)">Desmarcar todos</button></div>' +
      '<div style="max-height:38vh;overflow:auto;margin-top:8px"><table class="vops-tb"><thead><tr><th></th><th>Dia</th><th>Hora</th><th>Voo</th><th></th></tr></thead><tbody>' + linhas + '</tbody></table></div>' +
      '<div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="p" onclick="VOPSCloud.migrateConfirm()">Importar selecionados</button>' +
      '<button onclick="VOPSCloud.migrateLater()">Agora não</button></div>' +
      '<div class="sm" style="margin-top:8px">Registros iguais não são duplicados. Registros diferentes com o mesmo identificador entram como cópia, sem apagar o que está na conta.</div>' +
      '</div>';
    DOC.body.appendChild(ov);
    var upd = function () {
      var n = 0, bx = ov.querySelectorAll('input[type=checkbox][data-id]');
      for (var i = 0; i < bx.length; i++) if (bx[i].checked) n++;
      var el = DOC.getElementById('mig-n'); if (el) el.textContent = n;
    };
    ov.addEventListener('change', upd);
    upd();
  }

  function migSel(on) {
    var ov = DOC && DOC.getElementById('vops-mig');
    if (!ov) return;
    var bx = ov.querySelectorAll('input[type=checkbox][data-id]');
    for (var i = 0; i < bx.length; i++) if (!bx[i].disabled) bx[i].checked = !!on;
    var n = 0;
    for (var j = 0; j < bx.length; j++) if (bx[j].checked) n++;
    var el = DOC.getElementById('mig-n'); if (el) el.textContent = n;
  }

  function migrateLater() {
    var ov = DOC && DOC.getElementById('vops-mig');
    if (ov) ov.remove();
    st.pendingMigrate = null;
    toast('Você pode importar depois em Configurações → Conta e nuvem');
  }

  function showMigrateReport(r) {
    var ov = DOC && DOC.getElementById('vops-mig');
    if (ov) ov.remove();
    st.pendingMigrate = null;
    if (!DOC) return;
    var box = DOC.createElement('div');
    box.id = 'vops-mig';
    box.className = 'vops-ov';
    box.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Resultado da importação">' +
      '<b>Importação concluída</b>' +
      '<div class="sm" style="margin-top:6px">Importados: <b>' + r.importados + '</b> · já estavam na conta: <b>' + r.jaImportados + '</b> · cópias preservadas: <b>' + r.copias + '</b> · não marcados: <b>' + (r.ignorados || 0) + '</b> · falhas: <b>' + r.falhas.length + '</b></div>' +
      (r.falhas.length ? '<div class="w" style="margin-top:8px">' + r.falhas.map(function (f) { return esc(f.id + ': ' + f.erro); }).join('<br>') + '</div>' : '') +
      '<button class="p" style="width:100%;margin-top:12px" onclick="VOPSCloud.closeMigrate()">Entendi</button>' +
      '</div>';
    DOC.body.appendChild(box);
  }

  function closeMigrate() {
    var ov = DOC && DOC.getElementById('vops-mig');
    if (ov) ov.remove();
  }

  function importPick() {
    if (!DOC) return;
    var inp = DOC.getElementById('vops-imp');
    if (!inp) {
      inp = DOC.createElement('input');
      inp.type = 'file'; inp.id = 'vops-imp'; inp.accept = 'application/json,.json'; inp.hidden = true;
      inp.addEventListener('change', function () { if (inp.files && inp.files[0]) readBackupFile(inp.files[0]); inp.value = ''; });
      DOC.body.appendChild(inp);
    }
    inp.click();
  }

  function readBackupFile(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var obj;
      try { obj = JSON.parse(String(fr.result)); } catch (e) { toast('Arquivo inválido: não é um JSON'); return; }
      var v = validateBackup(obj);
      if (!v.ok) { toast('Backup inválido: ' + v.erros[0]); return; }
      showImportPreview(obj, v);
    };
    fr.onerror = function () { toast('Não consegui ler o arquivo'); };
    fr.readAsText(file);
  }

  function showImportPreview(obj, v) {
    var ov = DOC.createElement('div');
    ov.id = 'vops-imp-prev';
    ov.className = 'vops-ov';
    ov.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Conferir backup">' +
      '<b>Conferir backup</b>' +
      '<div class="sm" style="margin-top:6px">' + v.total + ' voo(s) · ' + v.passageiros + ' passageiro(s)' + (obj.exportadoEm ? ' · gerado em ' + esc(String(obj.exportadoEm).slice(0, 10).split('-').reverse().join('/')) : '') + '</div>' +
      '<div class="sm">Nada é substituído sem a sua confirmação.</div>' +
      '<div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="p" onclick="VOPSCloud.importConfirm(false)">Adicionar sem substituir</button>' +
      '<button onclick="VOPSCloud.importConfirm(true)">Substituir os existentes</button>' +
      '<button onclick="VOPSCloud.closeImport()">Cancelar</button></div>' +
      '</div>';
    ov._backup = obj;
    DOC.body.appendChild(ov);
  }

  function importConfirm(substituir) {
    var ov = DOC && DOC.getElementById('vops-imp-prev');
    if (!ov || !ov._backup) return;
    var obj = ov._backup;
    importBackup(obj, { substituir: !!substituir }).then(function (r) {
      ov.remove();
      if (!r.ok) { toast('Backup inválido: ' + r.erros[0]); return; }
      toast('Backup: ' + r.rep.adicionados + ' adicionado(s), ' + r.rep.substituidos + ' substituído(s), ' + r.rep.ignorados + ' mantido(s)' + (r.rep.ponto ? ', ' + r.rep.ponto + ' dia(s) da folha' : ''));
      refreshApp();
    });
  }

  function closeImport() {
    var ov = DOC && DOC.getElementById('vops-imp-prev');
    if (ov) ov.remove();
  }

  function refreshApp() {
    if (!root) return;
    try {
      var b = root.vopsBridge;
      if (b && b.id()) {
        b.reload();                                /* memória do app = o que acabou de chegar da nuvem */
        var ae = DOC && DOC.activeElement;
        if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {   /* não atrapalha quem está digitando */
          clearTimeout(refreshApp._t);
          refreshApp._t = setTimeout(refreshApp, 1500);
          return;
        }
        if (b.open()) { b.render(); return; }
      }
      if (typeof root.rst === 'function' && !(b ? b.id() : root.ID)) { root.rst(); return; }
      if (typeof root.inicio === 'function') root.inicio();
    } catch (e) {}
  }

  function paintAll() {
    paintStatus();
    paintChip();
    paintConflicts();
    paintCfgCard();
    try { if (root && root.refreshAdminCard) root.refreshAdminCard(); } catch (e) {}
    try { if (root && root.VOPSContas) root.VOPSContas.liga(); } catch (e) {}
    try { if (root && root.VOPSPonto) root.VOPSPonto.pinta(); } catch (e) {}
  }

  var mudou = 0;
  function paintCfgCard() {
    if (!DOC) return;
    var host = DOC.getElementById('vops-cfg');
    if (!host) return;
    /* Roda a cada mudança na página: só conta os voos de novo se algum mudou. */
    var antes = [st.status, st.msg, st.uid || '', st.localOnly ? 1 : 0, mudou, store.get(K_IX)].join('|');
    if (host.dataset.sig && paintCfgCard._a === antes && host.innerHTML) return;
    paintCfgCard._a = antes;
    var d = detectLocal();
    var sig = [st.status, st.msg, st.uid || '', st.localOnly ? 1 : 0, d.total, d.passageiros].join('|');
    if (host.dataset.sig === sig && host.innerHTML) return;
    host.dataset.sig = sig;
    host.innerHTML = '<div class="cd"><b>Conta e nuvem</b>' +
      '<div class="sm" style="margin-top:6px">' +
      (st.user
        ? 'Conectado como <b>' + esc(st.user.email || '') + '</b> · ' + esc(statusLabel())
        : (st.localOnly ? 'Somente neste aparelho (sem conta conectada).' : 'Sem conta conectada.')) +
      '</div>' +
      (st.msg ? '<div class="sm">' + esc(st.msg) + '</div>' : '') +
      '<div class="sm" style="margin-top:6px">' + d.total + (d.total === 1 ? ' voo' : ' voos') + ' neste aparelho · ' + d.passageiros + (d.passageiros === 1 ? ' passageiro' : ' passageiros') + '</div>' +
      '<div class="row" style="margin-top:10px;flex-wrap:wrap">' +
      (st.user
        ? '<button class="p" onclick="VOPSCloud.flushNow()">Sincronizar agora</button><button onclick="VOPSCloud.askSignOut()">Sair da conta</button>'
        : '<button class="p" onclick="VOPSCloud.showGate()">Entrar com Google</button>') +
      '<button onclick="VOPSCloud.exportaTudo()">Exportar meus dados</button>' +
      '<button onclick="VOPSCloud.importPick()">Importar backup</button>' +
      (st.user ? '<button onclick="VOPSCloud.migrateNow()">Importar dados deste aparelho</button>' : '') +
      '</div></div>';
  }

  function migrateNow() {
    var d = detectLocal();
    if (!d.total) { toast('Não há dados locais para importar'); return; }
    st.pendingMigrate = d;
    showMigrateModal(d, d.total);
  }

  /* ────────────────────────── login Google ─────────────────────────── */
  function signIn() {
    if (!st.auth || !st.sdk) { toast('Configuração do Firebase pendente'); return; }
    var provider = new st.sdk.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    var gs = DOC && DOC.getElementById('gate-st');
    if (gs) gs.textContent = 'Abrindo a janela do Google…';
    st.sdk.signInWithPopup(st.auth, provider).catch(function (e) {
      var c = String((e && e.code) || e);
      if (/popup-blocked|popup-closed-by-user|cancelled-popup-request/i.test(c)) {
        if (/popup-blocked/i.test(c)) {
          st.sdk.signInWithRedirect(st.auth, provider).catch(function (e2) {
            if (gs) gs.textContent = 'Não consegui abrir o login: ' + String((e2 && e2.code) || e2);
          });
          return;
        }
        if (gs) gs.textContent = 'Login cancelado. Toque em "Entrar com Google" para tentar de novo.';
        return;
      }
      if (/unauthorized-domain/i.test(c)) { if (gs) gs.textContent = 'Domínio não autorizado no Firebase. Cadastre o domínio do GitHub Pages em Authentication → Settings → Authorized domains.'; return; }
      if (/operation-not-allowed/i.test(c)) { if (gs) gs.textContent = 'O provedor Google não está ativado no Firebase Authentication.'; return; }
      if (gs) gs.textContent = 'Não consegui entrar: ' + c;
    });
  }

  /* ───────────────────────────── boot ─────────────────────────────── */
  function boot() {
    if (st.booted || !DOC || root.VOPS_VISITA) return;   /* na visita não há conta nem nuvem */
    st.booted = true;
    if (!isConfigured()) {
      showGate();
      setStatus('idle', 'Firebase não configurado');
      paintAll();
      return;
    }
    var p = Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js')
    ]).then(function (mods) {
      var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
      st.app = appMod.initializeApp(CFG);
      st.auth = authMod.getAuth(st.app);
      authMod.setPersistence(st.auth, authMod.browserLocalPersistence).catch(function () {});
      st.db = fsMod.initializeFirestore(st.app, {
        localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() })
      });
      st.sdk = {
        GoogleAuthProvider: authMod.GoogleAuthProvider,
        signInWithPopup: authMod.signInWithPopup,
        signInWithRedirect: authMod.signInWithRedirect,
        getRedirectResult: authMod.getRedirectResult,
        signOut: authMod.signOut,
        limpaCache: function (db) { return fsMod.terminate(db).then(function () { return fsMod.clearIndexedDbPersistence(db); }); }
      };
      st.adapter = comCota(firestoreAdapter(st.db, {
        waitForPendingWrites: fsMod.waitForPendingWrites,
        doc: fsMod.doc, getDoc: fsMod.getDoc, setDoc: fsMod.setDoc,
        collection: fsMod.collection, onSnapshot: fsMod.onSnapshot,
        query: fsMod.query, getDocs: fsMod.getDocs, runTransaction: fsMod.runTransaction, deleteDoc: fsMod.deleteDoc, where: fsMod.where, serverTimestamp: fsMod.serverTimestamp
      }));
      authMod.getRedirectResult(st.auth).catch(function () {});
      authMod.onAuthStateChanged(st.auth, function (u) {
        if (u) onSignedIn(u); else onSignedOut();
      });
      st.ready = true;
    }).catch(function (e) {
      setStatus('err', 'Não consegui carregar o Firebase: ' + String((e && e.message) || e));
      showGate();
      var gs = DOC.getElementById('gate-st');
      if (gs) gs.textContent = 'Não consegui carregar o Firebase. Verifique a internet e recarregue a página.';
      paintAll();
    });
    return p;
  }

  /* ───────────────────── integração com o app ─────────────────────── */
  /* Envolve save()/del() do index.html sem alterar a lógica deles. */
  function iphone() { var n = root && root.navigator || {}, u = String(n.userAgent || ''); return /iPhone|iPad|iPod/.test(u) || /Macintosh/.test(u) && n.maxTouchPoints > 1; }

  /* Texto digitado num voo só é salvo quando o campo perde o foco. Ao sair do app, avisa o campo para salvar já.
     K_DIG marca que há texto ainda não salvo (só a hora, nunca o texto); se sobrar na próxima abertura, algo se perdeu, e o monitor conta. */
  var K_DIG = 'loc6u_digitando', campo = null;
  function digitado(sim) { if (sim) store.set(K_DIG, String(clock())); else { campo = null; if (store.get(K_DIG) != null) store.del(K_DIG); } }
  function guardaDigitando() {
    var c = campo; if (!c) return;
    campo = null;
    try {
      if (!c.isConnected) return;
      c.blur();                                          /* o navegador dispara o 'change' como se a pessoa tivesse saído do campo */
      if (store.get(K_DIG) != null && c.isConnected) c.dispatchEvent(new root.Event('change', { bubbles: true }));
    } catch (e) {}
  }
  function vigiaDigitacao() {
    if (!DOC || !DOC.addEventListener) return;
    DOC.addEventListener('input', function (e) {
      var t = e.target; if (!t || !st.uid || !currentId() || !t.closest || !t.closest('#app') || !/^(INPUT|TEXTAREA)$/.test(t.tagName) || /^(checkbox|radio|file|password|search|range)$/.test(t.type)) return;
      campo = t; digitado(true);
    }, true);
    DOC.addEventListener('change', function () { digitado(false); }, true);
  }

  function hookApp() {
    if (!root) return;
    if (typeof root.save === 'function' && !root.save.__vops) {
      var _save = root.save;
      var wrapped = function () {
        var r = _save.apply(this, arguments);
        try { var cid = currentId(); if (cid) touch(cid); } catch (e) {}
        return r;
      };
      wrapped.__vops = 1;
      root.save = wrapped;
    }
    if (typeof root.del === 'function' && !root.del.__vops) {
      var _del = root.del;
      var wdel = function (id) {
        var r = _del.apply(this, arguments);
        try { touchDelete(id); } catch (e) {}
        return r;
      };
      wdel.__vops = 1;
      root.del = wdel;
    }
    /* Qualquer gravação de voo no localStorage conta (marcar pax, horário, status, desembarque...),
       não só as que passam por save(). As gravações da própria sincronização são ignoradas. */
    try {
      var SP = root.Storage && root.Storage.prototype;
      if (SP && !SP.setItem.__vops) {
        var _si = SP.setItem;
        var wsi = function (k, v) {
          var r;
          try { r = _si.apply(this, arguments); } catch (cheio) {      /* o app engole este erro: sem o aviso, a pessoa acharia que salvou */
            if (isFlightKey(String(k))) { conta('sCheio'); toast('Sem espaço no aparelho: a última mudança não foi salva.'); }
            throw cheio;
          }
          try {
            var key = String(k);
            if (isFlightKey(key)) { mudou++; digitado(false); }
            if (!internalWrite && st.uid && this === root.localStorage) {
              if (isFlightKey(key)) touch(key.slice(K_FLIGHT.length));
              else if (key === K_PM || key === K_PMD || key === K_CE || key === K_CG) schedulePrefs();
              else if (key === K_PV || key === K_CM || key === K_CD || key === K_EQ || key === K_AEX || key === K_TX || key === K_OFV || key === K_COR || key === K_AERO) scheduleMeta();
            }
          } catch (e) {}
          return r;
        };
        wsi.__vops = 1;
        SP.setItem = wsi;
      }
    } catch (e) {}
    function bgSave() { guardaDigitando(); if (st.uid) { saveMirror(st.uid); flush(); } }
    if (root.addEventListener) {
      root.addEventListener('online', function () { setStatus('sync'); flush(); retryPrefs(); });
      root.addEventListener('offline', function () { setStatus('off'); });
      root.addEventListener('beforeunload', bgSave);
      root.addEventListener('pagehide', bgSave);                 /* iPhone não dispara beforeunload */
    }
    if (DOC && DOC.addEventListener) {
      DOC.addEventListener('visibilitychange', function () {
        if (!st.uid) return;
        if (DOC.visibilityState === 'hidden') bgSave();
        else { flush(); if (iphone() || clock() - confAt > 60000) confere(); else varreLocal(); bateSePreciso(); avaliaAcesso(); }
      });
    }
    /* Quando sincroniza:
         • mudou algo: envia na hora (900 ms) e ao sair do app; outro aparelho com o app aberto recebe na hora pela escuta do Firestore;
         • a cada 15 s: só tenta de novo o que ainda não subiu. Sem nada pendente, não usa a internet;
         • conferência completa com a nuvem: 1 min no iPhone/iPad, que fecha o app sem avisar, e 15 min no Android e no computador. */
    var TENTA_MS = 15000, CONFERE_MS = iphone() ? 60000 : 900000, confAt = clock();
    function confere() {
      confAt = clock();
      try { saveMirror(st.uid); } catch (e) {}
      reconcile(); flush(); syncMeta();
    }
    function heartbeat() {
      if (!st.uid || !st.adapter) return;
      if (DOC && DOC.visibilityState === 'hidden') return;
      if (cota()) { setStatus('cota'); cotaTenta(); return; }
      if (st.status === 'cota') { setStatus('sync'); flush(); pushPrefs(); syncMeta(); }   /* outra aba viu que voltou */
      if (st.flushing && st.flushAt && clock() - st.flushAt > 20000) st.flushing = false;   /* envio preso quando a página congelou */
      if (jget(queueKey(st.uid), []).length) flush(); else retryPrefs();
      if (clock() - confAt >= CONFERE_MS - 2000) confere();
      else if (pendentes()) syncMeta();
      bateSePreciso();
      pushShared();
    }
    try { root.setInterval(heartbeat, TENTA_MS); } catch (e) {}
    vigiaDigitacao();
    if (root.addEventListener) {
      root.addEventListener('pageshow', function (e) {
        if (!st.uid) return;
        if (st.flushing) st.flushing = false;
        flush(); if (e && e.persisted) confere();
      });
    }
    try { if (root.navigator && root.navigator.storage && root.navigator.storage.persist) root.navigator.storage.persist(); } catch (e) {}
    /* O cartão "Conta e nuvem" é desenhado quando a tela Configurações aparece. */
    if (root.MutationObserver && DOC && DOC.body) {
      try {
        new root.MutationObserver(function () {
          if (DOC.getElementById('vops-cfg')) paintCfgCard();
        }).observe(DOC.body, { childList: true, subtree: true });
      } catch (e) {}
    }
  }

  /* Botão "Sincronizar agora": envia o que está pendente, busca o que há de novo na nuvem e avisa o resultado. */
  function syncNowBtn() {
    if (!st.uid || !st.adapter) { toast('Entre com a conta Google para sincronizar'); return Promise.resolve(); }
    if (root && root.navigator && root.navigator.onLine === false) { setStatus('off'); toast('Sem conexão. Seus dados ficam salvos e sobem quando voltar a internet.'); return Promise.resolve(); }
    if (cota()) { toast('Conferindo se a nuvem voltou…'); return cotaTenta(true).then(function (sim) { if (!sim) { setStatus('cota'); toast(st.msg); } }); }
    loadListas();
    toast('Sincronizando…');
    setStatus('sync');
    return reconcile()
      .then(function () { return flush(); })
      .then(function () { return st.adapter.listVoos(st.uid, st.desde || 0); })
      .then(function (list) {
        onRemoteChanges((list || []).map(function (x) { return { id: x.id, type: 'modified', data: x.data, pending: false }; }));
        return flush();
      })
      .then(function () {
        if (st.status === 'err') toast(st.msg || 'Falha na sincronização');
        else { setStatus('ok'); toast('Sincronizado às ' + pad(new Date(clock()).getHours()) + ':' + pad(new Date(clock()).getMinutes())); }
      })
      .catch(handleError);
  }

  /* ─────────────────────────── API pública ────────────────────────── */
  function isAdmin() { var e = st.user && String(st.user.email || '').toLowerCase(); return !!e && (ADMIN_EMAILS.indexOf(e) >= 0 || st.admin === true); }
  function limpaLista(a) { var m = {}, out = []; (Array.isArray(a) ? a : []).forEach(function (x) { x = String(x == null ? '' : x).trim(); var k = x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); if (x.length >= 2 && x.length <= 60 && !m[k]) { m[k] = 1; out.push(x); } }); return out.slice(0, 500); }
  function limpaAeronaves(a) {
    var seen = {}, out = [];
    (Array.isArray(a) ? a : []).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      var prefix = String(x.prefix || x.prefixo || '').trim().toUpperCase();
      var modelo = String(x.modelo || x.model || '').trim();
      var cia = String(x.cia || x.companhia || '').trim();
      var key = prefix.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (!/^[A-Z]{2}-[A-Z]{3}$/.test(prefix) || modelo.length < 2 || modelo.length > 40 || cia.length < 2 || cia.length > 60 || seen[key]) return;
      seen[key] = 1; out.push({ prefix: prefix, modelo: modelo, cia: cia });
    });
    return out.slice(0, 500);
  }
  /* Relações por unidade (contratante, operadora, prepostos). Ausente = ainda não editado; o cadastro usa os dados iniciais. */
  function limpaRelacoes(a) { return root && root.VOPSCadastro ? root.VOPSCadastro.limpar(a) : (Array.isArray(a) ? a : []).slice(0, 600); }
  function listasLocal() {
    var o = jget(K_CL, null) || {}, r = { upd: o.upd || 0 };
    LISTAS_KEYS.forEach(function (k) { r[k] = Array.isArray(o[k]) ? o[k] : []; });
    r.aeronaves = Object.prototype.hasOwnProperty.call(o, 'aeronaves') ? limpaAeronaves(o.aeronaves) : AERONAVES_INICIAIS.map(function (x) { return Object.assign({}, x); });
    if (Array.isArray(o.relacoes)) r.relacoes = limpaRelacoes(o.relacoes);
    return r;
  }
  function applyListas() { try { if (root && root.listasShared) root.listasShared(); if (root && root.refreshAdminCard) root.refreshAdminCard(); } catch (e) {} }
  function loadListas() {
    if (!st.uid || !st.adapter || !st.adapter.getListas) return Promise.resolve();
    return st.adapter.getListas().then(function (d) {
      if (d && d.schema === 1) {
        var o = { upd: d.upd || 0 };
        LISTAS_KEYS.forEach(function (k) { o[k] = limpaLista(d[k]); });
        /* Migração compatível: documentos anteriores não tinham o campo aeronaves. */
        o.aeronaves = Object.prototype.hasOwnProperty.call(d, 'aeronaves') ? limpaAeronaves(d.aeronaves) : listasLocal().aeronaves;
        if (Array.isArray(d.relacoes)) o.relacoes = limpaRelacoes(d.relacoes);
        jset(K_CL, o); applyListas();
      }
    }).catch(function () { /* sem permissão ou sem internet: segue com a cópia local */ });
  }
  /* Perfil sincronizado do preposto: documento separado, sem misturar com voos ou preferências existentes. */
  function getPrepostoProfile() {
    if (!st.uid || !st.adapter || !st.adapter.getMeta) return Promise.resolve(null);
    return st.adapter.getMeta(st.uid, 'preposto').then(function (d) { return d && d.profile ? d.profile : null; });
  }
  function savePrepostoProfile(profile) {
    if (!st.uid || !st.adapter || !st.adapter.setMeta) return Promise.resolve({ ok:false, localOnly:true });
    var x = root && root.VOPSPreposto && root.VOPSPreposto.extras ? root.VOPSPreposto.extras(profile) : {};
    var p = { schema:1, profile:{ name:String(profile && profile.name || '').trim(), funcao:x.funcao || '', empresa:x.empresa || '', base:x.base || '', updatedAt:Number(profile && profile.updatedAt) || Date.now() }, updatedAt:Date.now() };
    return st.adapter.setMeta(st.uid, 'preposto', p).then(function () { return { ok:true, profile:p.profile }; });
  }

  function saveListas(obj) {
    if (!isAdmin() || !st.adapter || !st.adapter.setListas) return Promise.reject(new Error('sem permissão'));
    var d = { schema: 1, upd: Date.now(), por: String(st.user.email || '') };
    LISTAS_KEYS.forEach(function (k) { d[k] = limpaLista(obj && obj[k]); });
    d.aeronaves = limpaAeronaves(obj && Array.isArray(obj.aeronaves) ? obj.aeronaves : listasLocal().aeronaves);
    var rel = obj && Array.isArray(obj.relacoes) ? obj.relacoes : listasLocal().relacoes; if (Array.isArray(rel)) d.relacoes = limpaRelacoes(rel);
    return st.adapter.setListas(d).then(function () { var o = { upd: d.upd }; LISTAS_KEYS.forEach(function (k) { o[k] = d[k]; }); o.aeronaves = d.aeronaves; if (d.relacoes) o.relacoes = d.relacoes; jset(K_CL, o); applyListas(); return true; });
  }

  var api = {
    versao: APP_VER,
    senhaAceita: senhaAceita, trazSenhas: trazSenhas,
    getPrepostoProfile: getPrepostoProfile, savePrepostoProfile: savePrepostoProfile,
    isConfigured: isConfigured,
    isAdmin: isAdmin, listas: listasLocal, saveListas: saveListas, loadListas: loadListas, limpaAeronaves: limpaAeronaves,
    boot: boot, gastoHoje: function () { return gastoHoje(); }, leituraHoje: leituraHoje,
    signIn: signIn,
    contas: contas, empresas: empresas, vinculo: vinculo, perfil: perfil, perfilMudou: perfilMudou, pintaChip: paintChip,
    /* Resumo de uso e erros da própria conta (vops-uso.js). Conta bloqueada não tem st.uid e não envia. */
    uso: { eu: function () { return st.uid || ''; }, dev: deviceId, enviar: function (r) { return st.uid && r.uid === st.uid && st.adapter && st.adapter.setDocHora ? st.adapter.setDocHora('uso', r.uid + '_' + r.dev + '_' + r.dia, r) : Promise.reject(new Error('sem conta')); } },
    offvoos: { estado: function () { return { ligado: ofv.ligado, semRegra: ofv.semRegra }; }, ligar: ofvLigar, enviar: ofvEnviar, observar: ofvObservar },
    nomes: nomes,
    /* Parte pessoal (vops-ponto.js): só a conta principal, na área /users/{uid}/meta dela. Quem barra os outros é a regra do Firestore. */
    pessoal: {
      pode: function () { return !!st.uid && !!st.user && String(st.user.email || '').toLowerCase() === ADMIN_EMAILS[0]; },
      ler: function (n) { return api.pessoal.pode() && /^ponto-(20\d{2}-\d{2}|cfg)$/.test(n) && st.adapter && st.adapter.getMeta ? st.adapter.getMeta(st.uid, n) : Promise.reject(new Error('conta')); },
      junta: function (n, fn) { return api.pessoal.pode() && /^ponto-(20\d{2}-\d{2}|cfg)$/.test(n) && st.adapter && st.adapter.updateMeta ? st.adapter.updateMeta(st.uid, n, fn) : Promise.reject(new Error('conta')); }
    },
    /* Passageiros dos voos antigos, um documento por mês (vops-listas.js). */
    listasVoo: {
      ler: function (n) { return st.uid && /^lista-20\d{2}-\d{2}$/.test(n) && st.adapter && st.adapter.getMeta ? st.adapter.getMeta(st.uid, n) : Promise.reject(new Error('conta')); },
      junta: function (n, fn) { return st.uid && /^lista-20\d{2}-\d{2}$/.test(n) && st.adapter && st.adapter.updateMeta ? st.adapter.updateMeta(st.uid, n, fn) : Promise.reject(new Error('conta')); }
    },
    exportaTudo: function () { var L = root.VOPSListas; return (L ? L.tudo() : Promise.resolve()).then(exportBackup, exportBackup); },
    avisos: {
      token: function () { var u = st.auth && st.auth.currentUser; return u && u.uid === st.uid ? u.getIdToken() : Promise.reject(new Error('conta')); },
      ler: function () { return st.uid && st.adapter && st.adapter.getAvisos ? st.adapter.getAvisos() : Promise.reject(new Error('conta')); },
      gravar: function (d) { return isAdmin() ? st.adapter.setAvisos(d) : Promise.reject(new Error('sem permissão')); }
    },
    signOutNow: signOutNow, askSignOut: askSignOut,
    continueLocal: continueLocal,
    showGate: showGate,
    hideGate: hideGate,
    openAccount: openAccount,
    closeAccount: closeAccount,
    flushNow: syncNowBtn,
    reconcile: reconcile,
    exportBackup: exportBackup,
    importPick: importPick,
    importConfirm: importConfirm,
    closeImport: closeImport,
    migrateConfirm: migrateConfirm,
    migSel: migSel,
    migrateLater: migrateLater,
    migrateNow: migrateNow,
    closeMigrate: closeMigrate,
    dismissConflict: dismissConflict,
    openConflict: openConflict,
    closeConflict: closeConflict,
    resolveConflict: resolveConflict,
    resolveConfirm: resolveConfirm,
    refreshApp: refreshApp,
    state: function () { return st; },
    statusLabel: statusLabel,
    cota: cota, limiteBateu: function () { if (st.uid) cotaBateu(); }, cotaMsg: function () { var c = cota(); return c ? cotaMsg(c) : ''; },
    /* núcleo (usado pelos testes) */
    core: {
      onSignedOut: onSignedOut,
      calcBloqueio: calcBloqueio, adaptador: firestoreAdapter, comCota: comCota, cotaZera: cotaZera, cotaTenta: cotaTenta, syncAj: syncAj, applyAjRemote: applyAjRemote, onSignedIn: onSignedIn, avaliaAcesso: avaliaAcesso, bate: bate, startOffvoos: startOffvoos, startNomes: startNomes, trocaConta: trocaConta, guardaConta: guardaConta, apagaAparelho: apagaAparelho, pendentes: pendentes, loadAdmin: loadAdmin,
      snapshotLocal: snapshotLocal, wipeLocal: wipeLocal, hydrateFromMirror: hydrateFromMirror,
      saveMirror: saveMirror, detectLocal: detectLocal, indexEntry: indexEntry, hash: hash,
      buildBackup: buildBackup, validateBackup: validateBackup, importBackup: importBackup,
      touch: touch, varreLocal: varreLocal, assina: assina, parecidos: parecidos, difs: difs, entra: entra, touchDelete: touchDelete, flush: flush, onRemoteChanges: onRemoteChanges,
      startWatch: startWatch, mergePrefs: mergePrefs, mergePrefsData: mergePrefsData, pushPrefs: pushPrefs, flightScore: flightScore, flightStats: flightStats, resolveConflict: resolveConflict, setStatus: setStatus, countPax: countPax,
      keys: { IX: K_IX, PM: K_PM, PMD: K_PMD, CE: K_CE, CG: K_CG, Q: K_Q, PV: K_PV, FLIGHT: K_FLIGHT }
    },
    _store: function (s) { if (s) store = s; return store; },
    _clock: function (f) { if (f) clock = f; return clock; },
    _adapter: function (a) { if (a) st.adapter = comCota(a); return st.adapter; },
    _setUser: function (u) { st.uid = u && u.uid; st.user = u; },
    _reset: function () { st.uid = null; st.user = null; st.dirty = {}; st.base = {}; st.conflicts = []; st.adapter = null; st.status = 'idle'; st.msg = ''; st.localOnly = false; st.admin = false; st.bloq = null; soltaAcesso(); ac.user = null; }
  };

  if (DOC) {
    if (DOC.readyState === 'loading') DOC.addEventListener('DOMContentLoaded', function () { hookApp(); boot(); });
    else { hookApp(); boot(); }
  }

  return api;
});
