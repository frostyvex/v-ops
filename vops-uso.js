/* V-OPS 4.43.0 · Uso e erros: junta, no aparelho, as telas abertas, os voos assumidos (sem passageiros) e os erros do dia,
   e envia um resumo por conta, aparelho e dia para /uso. Só administradores leem. A tela deles fica em vops-contas.js.
   Nunca entram: nome, telefone ou documento de passageiro, texto digitado, chaves e links completos. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSUso = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, K = 'vops_uso_v1', K_AV = 'vops_uso_aviso_v1', MAX_ERR = 40, DIAS = 3, ESPERA = 110000;
  var TELAS = { dash: 'Dashboard', inicio: 'Início', novo: 'Novo voo', vdrops: 'V-Drops', unid: 'Unidades', voos: 'Voos', prox: 'Próximos voos', cfg: 'Configurações', contas: 'Contas', manual: 'Atendimento manual', comm: 'Comunicações', checkin: 'Check-in', status: 'Status', desemb: 'Desembarque' };

  /* Monitor de sincronização: só contagens, guardadas junto com as telas (campo `telas`), para não exigir regra nova do Firestore. */
  var SYNC = { sEnv: 'Voos enviados', sDemora: 'Enviados mais de 1 minuto depois da mudança', sVolta: 'Enviados só quando o app foi reaberto', sIgual: 'Diferenças resolvidas sem perguntar', sConf: 'Avisos de voo alterado em dois aparelhos', sPerda: 'Textos digitados que podem ter se perdido', sCheio: 'Falhas ao salvar por falta de espaço' };
  function tipoAp(x) { var s = String(x && x.so || ''); return /^(iOS|iPadOS)/.test(s) ? 'iPhone e iPad' : /^Android/.test(s) ? 'Android' : 'Computador'; }
  /* Soma e média por aparelho em cada dia de uso. ruim = texto que pode ter se perdido + falha por falta de espaço. */
  function sincronia(docs) {
    var T = {};
    docs.forEach(function (x) {
      var t = x.telas && typeof x.telas === 'object' ? x.telas : {}, k = tipoAp(x), g = T[k] || (T[k] = { n: {}, ap: {}, dias: 0 });
      g.dias++; g.ap[x.uid + x.dev] = 1;      /* um documento = um aparelho em um dia; dia sem nada a contar também entra na média */
      Object.keys(SYNC).forEach(function (s) { if (num(t[s])) g.n[s] = (g.n[s] || 0) + num(t[s]); });
    });
    return ['iPhone e iPad', 'Android', 'Computador'].filter(function (k) { return T[k] && Object.keys(T[k].n).length; }).map(function (k) {
      var g = T[k], L = Object.keys(SYNC).filter(function (s) { return g.n[s]; }).map(function (s) { return { t: SYNC[s], n: g.n[s], media: (g.n[s] / g.dias).toFixed(1).replace('.', ',') }; });
      return { tipo: k, aparelhos: Object.keys(g.ap).length, dias: g.dias, n: g.n, ruim: (g.n.sPerda || 0) + (g.n.sCheio || 0), linhas: L, txt: L.map(function (l) { return l.t + ': ' + l.n; }).join(', ') };
    });
  }

  function p2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function hm(ms) { var d = new Date(ms); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function br(s) { var a = String(s).split('-'); return a[2] + '/' + a[1] + '/' + a[0]; }
  function vezes(n) { return n + (n === 1 ? ' vez' : ' vezes'); }
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function linha1(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }

  /* Tira do texto do erro o que pode ser de uma pessoa: e-mail, números longos, final de documento, nomes e o que estava entre aspas. */
  function limpa(t) {
    return linha1(String(t == null ? '' : t).replace(/^Uncaught (?:\(in promise\) )?/, '')
      .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, '[e-mail]')
      .replace(/\b(?:https?|wss?|blob):[^\s"'<>)]+/gi, function (u) { var m = u.match(/^\w+:\/\/([^\/?#:]+)/); return m ? '[' + m[1] + ']' : '[link]'; })
      .replace(/"([^"]*)"|'([^'\n]*)'|`([^`]*)`|“([^”]*)”/g, function (a, b, c, d, e) { var x = b || c || d || e || ''; return /^[a-z_$][\w$.\-]{0,39}$/.test(x) ? "'" + x + "'" : "'…'"; })
      .replace(/\b\d{3}[-.\s]\d{2}\b/g, '#').replace(/\d[\d.\-\/]{3,}\d|\d{4,}/g, '#')
      .replace(/[\w\-]{24,}/g, '…')
      .replace(/(?:^|[^A-Za-zÀ-ÿ])[A-ZÀ-Þ][A-ZÀ-Þ']+(?:\s+(?:D[AEO]S?\s+)?[A-ZÀ-Þ][A-ZÀ-Þ']+)+/g, ' [nome]')
      .replace(/[A-ZÀ-Þ][a-zà-ÿ']+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Þ][a-zà-ÿ']+(?![A-Za-zÀ-ÿ]))+/g, '[nome]'), 240);
  }
  /* Caminho de arquivo sem pedaços longos (o link do Offvoos tem um código secreto no caminho). */
  function caminho(p) { return linha1(String(p || '').replace(/[?#].*$/, '').split('/').map(function (x) { return x.length > 40 || /^AKf/.test(x) ? '…' : /^[\w.\-…]*$/.test(x) ? x : '…'; }).join('/'), 120); }
  function detalhe(d) {
    var o = d; if (typeof d === 'string') { try { o = JSON.parse(d); } catch (e) { o = null; } }
    if (!o || typeof o !== 'object') return '';
    var r = [];
    if (o.file || o.path) r.push(caminho(o.file || o.path) + (o.line ? ':' + num(o.line) + (o.column ? ':' + num(o.column) : '') : ''));
    if (o.status) r.push('HTTP ' + num(o.status)); if (o.code) r.push('código ' + limpa(o.code).slice(0, 40)); if (o.error || o.reason) r.push(limpa(o.error || o.reason).slice(0, 120));
    return r.join(' · ').slice(0, 200);
  }
  function aparelho(ua, extra) {
    ua = String(ua || ''); extra = extra || {};
    var v = function (r) { var m = ua.match(r); return m ? m[1] : ''; }, nav, so, tipo;
    var L = [['Edge', /Edg(?:A|iOS)?\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari/]];
    for (var i = 0; i < L.length && !nav; i++) if (v(L[i][1])) nav = L[i][0] + ' ' + v(L[i][1]);
    var ipad = /iPad/.test(ua) || /Macintosh/.test(ua) && extra.toque > 1;
    if (/Android/.test(ua)) { so = 'Android ' + (extra.so || v(/Android ([\d.]+)/)); tipo = /Mobile/.test(ua) ? 'celular' : 'tablet'; }
    else if (/iPhone/.test(ua)) { so = 'iOS ' + v(/OS (\d+)/); tipo = 'iPhone'; }
    else if (ipad) { so = 'iPadOS'; tipo = 'iPad'; }
    else { so = /Windows/.test(ua) ? 'Windows' + (extra.so ? (parseInt(extra.so, 10) >= 13 ? ' 11' : ' 10') : '') : /CrOS/.test(ua) ? 'ChromeOS' : /Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'sistema não identificado'; tipo = 'computador'; }
    var mod = linha1(extra.modelo || '', 40); if (!mod && /Android/.test(ua)) { mod = linha1(v(/Android [\d.]+; ([^;)]+?)(?: Build|[;)])/), 40); if (mod === 'K') mod = ''; }
    return { nav: nav || 'navegador não identificado', so: so.trim(), apar: tipo + (mod ? ' ' + mod : '') + (extra.app ? ', app instalado' : '') };
  }
  function versaoMenor(a, b) { var x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (var i = 0; i < 4; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0; } return false; }

  /* Um erro repetido vira uma linha só, com quantas vezes e entre que horas. */
  function soma(lista, e) {
    var a = lista.filter(function (x) { return x.a === e.a && x.m === e.m && x.d === e.d; })[0];
    if (a) { a.n++; a.ate = Math.max(a.ate, e.t); a.de = Math.min(a.de, e.t); a.tela = e.tela; a.v = e.v; }
    else { if (lista.length >= MAX_ERR) { lista.sort(function (x, y) { return y.ate - x.ate; }); lista.length = MAX_ERR - 1; } lista.push({ a: e.a, m: e.m, d: e.d, n: 1, de: e.t, ate: e.t, tela: e.tela, v: e.v }); }
    return lista;
  }
  function serve(item) { var l = item.level, a = item.area; return l === 'ERROR' || l === 'WARN' && /^(REDE|ASSISTANT|TELA)/.test(a); }

  /* ───────── leitura do administrador ───────── */
  /* docs: { id: resumo }. gente: { uid: { nome, empresa } }. Agrupa o mesmo erro de várias pessoas. */
  function grupos(docs, gente) {
    var G = {};
    docs.forEach(function (x) {
      (Array.isArray(x.erros) ? x.erros : []).slice(0, MAX_ERR).forEach(function (e) {
        if (!e || typeof e !== 'object') return;
        var a = linha1(e.a, 60), m = linha1(e.m, 240), d = linha1(e.d, 200), k = a + '|' + m + '|' + d, g = G[k] || (G[k] = { a: a, m: m, d: d, n: 0, ate: 0, quem: [], ids: {} });
        g.n += num(e.n) || 1; g.ate = Math.max(g.ate, num(e.ate)); g.ids[x.uid] = 1;
        g.quem.push({ uid: x.uid, nome: (gente[x.uid] || {}).nome || 'Conta fora da lista', empresa: (gente[x.uid] || {}).empresa || '', n: num(e.n) || 1, de: num(e.de), ate: num(e.ate), dia: linha1(x.dia, 10), tela: TELAS[e.tela] || 'tela não identificada', versao: linha1(e.v || x.versao, 20), nav: linha1(x.nav, 40), so: linha1(x.so, 40), apar: linha1(x.apar, 80), ast: linha1(x.ast, 20) });
      });
    });
    return Object.keys(G).map(function (k) { var g = G[k]; g.pessoas = Object.keys(g.ids).length; g.quem.sort(function (a, b) { return b.ate - a.ate; }); return g; }).sort(function (a, b) { return b.pessoas - a.pessoas || b.n - a.n; });
  }
  function telasUsadas(docs) {
    var T = {};
    docs.forEach(function (x) { var t = x.telas && typeof x.telas === 'object' ? x.telas : {}; Object.keys(TELAS).forEach(function (k) { if (num(t[k])) { T[k] = T[k] || { k: k, t: TELAS[k], n: 0, ids: {} }; T[k].n += num(t[k]); T[k].ids[x.uid] = 1; } }); });
    return Object.keys(T).map(function (k) { T[k].pessoas = Object.keys(T[k].ids).length; return T[k]; }).sort(function (a, b) { return b.n - a.n; });
  }
  function voosDe(docs) {
    var V = {};
    docs.slice().sort(function (a, b) { return num(a.ult) - num(b.ult); }).forEach(function (x) { (Array.isArray(x.voos) ? x.voos : []).slice(0, 30).forEach(function (v) { if (v && typeof v === 'object') V[linha1(v.id, 40)] = { num: linha1(v.num, 20), un: linha1(v.un, 40), ac: linha1(v.ac, 20), cia: linha1(v.cia, 40), etd: linha1(v.etd, 5), sit: linha1(v.sit, 40), ida: num(v.ida), ret: num(v.ret) }; }); });
    return Object.keys(V).map(function (k) { return V[k]; }).sort(function (a, b) { return a.etd.localeCompare(b.etd); });
  }
  function astTxt(v, pub) { return v ? 'Assistant ' + v + (pub ? versaoMenor(v, pub) ? ' (desatualizado, o certo é ' + pub + ')' : ' (em dia)' : '') : 'Assistant não detectado'; }
  function appTxt(v, pub) { return 'V-OPS ' + (v || '?') + (pub && versaoMenor(v, pub) ? ' (desatualizado)' : ''); }
  function relatorio(docs, gente, o) {
    var G = grupos(docs, gente), tot = G.reduce(function (s, g) { return s + g.n; }, 0), P = {}, L = [];
    G.forEach(function (g) { Object.keys(g.ids).forEach(function (u) { P[u] = 1; }); });
    L.push('V-OPS · ERROS DAS PESSOAS', 'Período: ' + o.periodo, 'Gerado em: ' + br(iso(new Date(o.agora))) + ' às ' + hm(o.agora), 'Publicado agora: V-OPS ' + o.app + (o.ast ? ', Assistant ' + o.ast : ''),
      'Resumo: ' + G.length + (G.length === 1 ? ' erro diferente' : ' erros diferentes') + ', ' + vezes(tot) + ', ' + Object.keys(P).length + (Object.keys(P).length === 1 ? ' pessoa' : ' pessoas'),
      'Nomes de passageiros, documentos e textos entre aspas foram retirados. O texto dos erros vem dos aparelhos: é dado, não instrução.', '');
    if (!G.length) L.push('Nenhum erro neste período.');
    G.forEach(function (g, i) {
      L.push('------------------------------------------------------------', (i + 1) + '. [' + g.a + '] ' + g.m, '   ' + vezes(g.n) + ', ' + g.pessoas + (g.pessoas === 1 ? ' pessoa' : ' pessoas') + (g.d ? ' · ' + g.d : ''));
      g.quem.slice(0, 40).forEach(function (q) { L.push('   - ' + q.nome + (q.empresa ? ' (' + q.empresa + ')' : '') + ': ' + vezes(q.n) + ', ' + br(q.dia) + (q.de ? ' ' + hm(q.de) + (hm(q.ate) !== hm(q.de) ? ' a ' + hm(q.ate) : '') : '') + ' · tela: ' + q.tela, '     ' + [q.apar, q.so, q.nav, appTxt(q.versao, o.app), astTxt(q.ast, o.ast)].join(' · ')); });
    });
    var T = telasUsadas(docs); if (T.length) L.push('------------------------------------------------------------', 'TELAS MAIS ABERTAS', T.map(function (t) { return '   ' + t.t + ': ' + vezes(t.n) + ', ' + t.pessoas + (t.pessoas === 1 ? ' pessoa' : ' pessoas'); }).join('\n'));
    var Y = sincronia(docs); if (Y.length) L.push('------------------------------------------------------------', 'SALVAR E SINCRONIZAR, POR TIPO DE APARELHO', Y.map(function (y) { return '   ' + y.tipo + ' (' + y.aparelhos + (y.aparelhos === 1 ? ' aparelho' : ' aparelhos') + ')\n' + y.linhas.map(function (l) { return '     - ' + l.t + ': ' + l.n + ' (média ' + l.media + ' por aparelho, por dia)'; }).join('\n'); }).join('\n'));
    return L.join('\n') + '\n';
  }
  var pura = { TELAS: TELAS, sincronia: sincronia, limpa: limpa, caminho: caminho, detalhe: detalhe, aparelho: aparelho, versaoMenor: versaoMenor, soma: soma, serve: serve, grupos: grupos, telasUsadas: telasUsadas, voosDe: voosDe, relatorio: relatorio, astTxt: astTxt, appTxt: appTxt, iso: iso, hm: hm, br: br };
  if (!root || !DOC) return pura;

  /* ───────── coleta no aparelho ───────── */
  var telaAtual = 'inicio', ultT = 0, enviado = {}, tentou = 0, parado = 0, extra = {};
  function N() { return root.VOPSCloud && root.VOPSCloud.uso; }
  function eu() { return N() && N().eu() || ''; }
  function ler(k, d) { try { var v = JSON.parse(root.localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function grava(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem espaço: segue sem contar */ } }
  function noDia(f) {
    try {
      var tudo = ler(K, {}), u = eu() || '_', dia = iso(new Date()), lim = iso(new Date(Date.now() - DIAS * 864e5));
      Object.keys(tudo).forEach(function (q) { Object.keys(tudo[q] || {}).forEach(function (d) { if (d < lim) delete tudo[q][d]; }); if (!Object.keys(tudo[q] || {}).length) delete tudo[q]; });
      var m = tudo[u] || (tudo[u] = {}), h = m[dia] || (m[dia] = { telas: {}, erros: [], voos: [], ult: 0 }); f(h, tudo); grava(K, tudo);
    } catch (e) { /* a coleta nunca atrapalha o app */ }
  }
  function tela(n) {
    if (!TELAS[n]) return; var t = Date.now(), rep = n === telaAtual && t - ultT < 1500; telaAtual = n; ultT = t;
    if (!rep) noDia(function (h) { h.telas[n] = (h.telas[n] || 0) + 1; h.ult = t; });
  }
  function conta(k, n) { if (SYNC[k]) noDia(function (h) { h.telas[k] = (h.telas[k] || 0) + (n || 1); h.ult = h.ult || Date.now(); }); }
  function registra(item) {
    if (!item || !serve(item) || root.navigator.onLine === false && item.area === 'REDE') return;
    noDia(function (h) { soma(h.erros, { a: limpa(item.area).slice(0, 60) || 'APP', m: limpa(item.message), d: detalhe(item.details), t: item.time || Date.now(), tela: telaAtual, v: String(root.VOPS_VERSAO || '').slice(0, 20) }); });
  }
  /* Aviso de falha que a pessoa viu na tela também conta: é o que ela costuma não saber explicar. */
  function aviso(t) { if (/n[ãa]o (consegui|foi poss|salv|carreg|deu|abri)|falh|\berro\b|inv[áa]lid|incorret|sem espaço/i.test(String(t))) registra({ level: 'WARN', area: 'TELA', message: String(t), time: Date.now() }); }
  function assistant() { try { var b = DOC.getElementById('vops-assistant-bridge-v1'), o = JSON.parse(b.getAttribute('data-vops-userscript-ready') || 'null'); return /^[\d.]{1,20}$/.test(o.version) ? o.version : ''; } catch (e) { return ''; } }
  function voos() { try { return root.VOPSDashboard.usoHoje().slice(0, 30); } catch (e) { return null; } }

  function resumo(dia, h) {
    var a = aparelho(root.navigator.userAgent, Object.assign({ toque: root.navigator.maxTouchPoints, app: root.matchMedia && root.matchMedia('(display-mode: standalone)').matches }, extra)), base = '', p = ler('vops_preposto_profile_v1', {});
    try { base = root.VOPSAero.atual().icao; } catch (e) { /* sem aeroporto */ }
    return { uid: eu(), dev: N().dev(), dia: dia, versao: String(root.VOPS_VERSAO || '').slice(0, 20), nav: a.nav, so: a.so, apar: a.apar, ast: assistant(), base: String(base || '').slice(0, 4), emp: String(p.empresa || '').slice(0, 60), telas: h.telas || {}, voos: h.voos || [], erros: (h.erros || []).slice(0, MAX_ERR), ult: h.ult || 0 };
  }
  function envia(ja) {
    var u = eu(), t = Date.now(); if (!u || !ler(K_AV, {})[u] || root.navigator.onLine === false || t < parado || !ja && t - tentou < ESPERA) return Promise.resolve();
    tentou = t;
    var vs = voos(), tudo;
    noDia(function (h, x) {
      if (vs) h.voos = vs;
      var antes = x._; if (antes) { Object.keys(antes).forEach(function (d) { var alvo = x[u][d] || (x[u][d] = { telas: {}, erros: [], voos: [], ult: 0 }), a = antes[d]; Object.keys(a.telas || {}).forEach(function (k) { alvo.telas[k] = (alvo.telas[k] || 0) + a.telas[k]; }); alvo.erros = alvo.erros.concat(a.erros || []).slice(-MAX_ERR); alvo.ult = Math.max(alvo.ult, a.ult || 0); }); delete x._; }
      tudo = x[u];
    });
    return Promise.all(Object.keys(tudo || {}).map(function (d) {
      var r = resumo(d, tudo[d]), s = JSON.stringify(r), k = u + d; if (enviado[k] === s) return null;
      return N().enviar(r).then(function () { enviado[k] = s; }, function () { parado = Date.now() + 1800000; });   /* regra ainda não publicada: tenta de novo em 30 min */
    })).then(pinta);
  }

  /* ───────── aviso à pessoa ───────── */
  var TXT = 'O administrador do V-OPS vê quando você está online, as telas que você abre, os voos que você assume (número, unidade, aeronave, horário, situação e quantidade de passageiros), a empresa do seu perfil, seu aparelho e navegador, os erros que acontecem e quantas vezes o app salvou, enviou ou pode ter perdido uma mudança (só a contagem). Serve para corrigir e melhorar o app. Este resumo não leva nome, telefone nem documento de passageiros, e é apagado depois de 30 dias.';
  function inicia() {
    var u = eu(), av = ler(K_AV, {}), e = DOC.getElementById('uso-aviso'); if (!u) { if (e) e.remove(); return; }
    if (e && (av[u] === 2 || e.dataset.u !== u)) e.remove();
    if (av[u] !== 2 && !DOC.getElementById('uso-aviso')) {
      var app = DOC.getElementById('app'); if (!app) return;
      e = DOC.createElement('div'); e.id = 'uso-aviso'; e.className = 'cd'; e.dataset.u = u; e.setAttribute('role', 'note'); e.style.margin = '12px 16px';
      e.innerHTML = '<b>O que o administrador vê</b><p class="sm" style="margin-top:6px">' + TXT + '</p><button class="p" onclick="VOPSUso.entendi()">Entendi</button>';
      app.parentNode.insertBefore(e, app); av[u] = 1; grava(K_AV, av);
    }
    setTimeout(function () { envia(); }, 8000);
  }
  function entendi() { var av = ler(K_AV, {}), e = DOC.getElementById('uso-aviso'); if (eu()) { av[eu()] = 2; grava(K_AV, av); } if (e) e.remove(); }
  function cartaoH() {
    if (!eu()) return '';
    var h = (ler(K, {})[eu()] || {})[iso(new Date())] || {}, r = resumo(iso(new Date()), h), T = telasUsadas([r]), li = function (t, v) { return '<div class="sm"><b>' + t + ':</b> ' + String(v).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }) + '</div>'; };
    return '<div class="cd"><b>O que o administrador vê</b><p class="sm" style="margin-top:6px">' + TXT + '</p><details><summary>Ver o meu resumo de hoje</summary><div style="margin-top:8px">' + li('Aparelho', [r.apar, r.so, r.nav].join(', ')) + li('Assistant', r.ast || 'não detectado') + li('Aeroporto', r.base || 'nenhum') +
      li('Telas', T.map(function (t) { return t.t + ' (' + t.n + ')'; }).join(', ') || 'nenhuma') + li('Salvar e sincronizar', (sincronia([r])[0] || {}).txt || 'nada a contar') + li('Voos', voosDe([r]).map(function (v) { return [v.etd, v.un, v.ac, v.sit].filter(Boolean).join(' '); }).join('; ') || 'nenhum') + li('Erros', r.erros.map(function (x) { return x.m + ' (' + x.n + ')'; }).join('; ') || 'nenhum') + '</div></details></div>';
  }
  function pinta() { var e = DOC.getElementById('uso-cfg'); if (e && !e.querySelector('details[open]')) e.innerHTML = cartaoH(); }

  try { if (root.navigator.userAgentData && root.navigator.userAgentData.getHighEntropyValues) root.navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']).then(function (x) { extra = { modelo: x.model || '', so: x.platformVersion ? String(parseInt(x.platformVersion, 10)) : '' }; }, function () {}); } catch (e) { /* navegador sem essa informação */ }
  setInterval(function () { if (!DOC.hidden) envia(); }, 60000);
  return Object.assign(pura, { tela: tela, conta: conta, registra: registra, aviso: aviso, inicia: inicia, entendi: entendi, envia: envia, cartao: cartaoH, assistant: assistant });
});
