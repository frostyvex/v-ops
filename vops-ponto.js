/* V-OPS 4.112.0 · Minha folha: entrada, intervalos, saída e folga, escala do dia com os voos e envio para o Telegram pessoal.
   Só aparece na conta principal. Os horários ficam em /users/{uid}/meta/ponto-AAAA-MM (um documento por mês: uma leitura abre o mês,
   edições seguidas viram uma gravação). Quem barra os outros é a regra de /users/{uid}, não esta tela.
   Não toca em notificação nenhuma: intervalo é só um horário anotado. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSPonto = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var HORA = /^([01]\d|2[0-3]):[0-5]\d$/, DIA = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, MES = /^20\d{2}-(0[1-9]|1[0-2])$/;
  var URLOK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,200}\/exec$/, CAMPOS = ['e', 'p', 's', 'f', 'o'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function J(v) { return JSON.stringify(v); }
  function copia(v) { return JSON.parse(J(v)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hora(v) { return HORA.test(v || '') ? v : ''; }
  function min(h) { return +h.slice(0, 2) * 60 + +h.slice(3); }
  function dur(m) { return Math.floor(m / 60) + 'h' + pad(m % 60); }
  function br(d) { return d.split('-').reverse().join('/'); }
  /* dia = { e: entrada, p: [[início, fim]...], s: saída, f: folga, o: anotação ou motivo da folga, ant: correções } */
  function limpa(d) {
    d = d && typeof d === 'object' ? d : {};
    var o = { e: hora(d.e), p: (Array.isArray(d.p) ? d.p : []).slice(0, 8).map(function (x) { if (typeof x === 'string') x = x.split('-'); return [hora(x && x[0]), hora(x && x[1])]; }), s: hora(d.s), f: d.f ? 1 : 0, o: typeof d.o === 'string' ? d.o.replace(/\s+/g, ' ').trim().slice(0, 200) : '' };
    var a = (Array.isArray(d.ant) ? d.ant : []).filter(function (x) { return x && typeof x === 'object'; }).slice(-10).map(function (x) { var c = limpa({ e: x.e, p: x.p, s: x.s, f: x.f, o: x.o }); c.em = Number(x.em) || 0; return c; });
    if (a.length) o.ant = a; return o;
  }
  /* O Firestore recusa lista dentro de lista: na nuvem o intervalo vai como '12:00-13:00'. `limpa` lê os dois jeitos. */
  function praNuvem(d) {
    var o = limpa(d), t = function (x) { return x.join('-'); };
    o.p = o.p.map(t); if (o.ant) o.ant.forEach(function (a) { a.p = a.p.map(t); }); return o;
  }
  function vazio(d) { return !d || !d.e && !d.s && !d.f && !d.o && !(d.p || []).some(function (x) { return x[0] || x[1]; }); }
  function cheias(d) { return d.p.filter(function (x) { return x[0] || x[1]; }).sort(function (a, b) { return (a[0] || a[1]) < (b[0] || b[1]) ? -1 : 1; }); }
  function estado(d) { d = limpa(d); return d.f ? 'folga' : !d.e ? 'fora' : d.s ? 'fim' : d.p.some(function (x) { return x[0] && !x[1]; }) ? 'pausa' : 'trabalho'; }
  function erros(d) {
    d = limpa(d); var L = [], P = cheias(d); if (d.f) return L;
    if (d.s && !d.e) L.push('Falta a entrada.');
    if (d.e && d.s && d.s <= d.e) L.push('A saída está antes da entrada.');
    P.forEach(function (x, i) {
      var n = (i + 1) + 'º intervalo';
      if (!x[0]) L.push('Falta o começo do ' + n + '.'); else if (!x[1]) { if (d.s) L.push('Falta a volta do ' + n + '.'); } else if (x[1] <= x[0]) L.push('A volta do ' + n + ' está antes do começo.');
      if (x[0] && d.e && x[0] < d.e || d.s && (x[1] || x[0]) > d.s) L.push('O ' + n + ' está fora do expediente.');
      if (i && P[i - 1][1] && x[0] && x[0] < P[i - 1][1]) L.push('O ' + n + ' começa antes de o anterior acabar.');
    });
    return L;
  }
  /* Tempo trabalhado: só com tudo preenchido e sem erro. Nunca adivinha. */
  function conta(d) {
    d = limpa(d); if (d.f || !d.e || !d.s || erros(d).length) return null;
    var p = cheias(d).reduce(function (t, x) { return t + min(x[1]) - min(x[0]); }, 0), t = min(d.s) - min(d.e);
    return { total: t, pausa: p, liquido: t - p };
  }
  /* Regras do termo da folha de ponto. Só avisa: não trava, não muda a conta nem o que está salvo.
     v = { ant: dia anterior, seg: dia seguinte, passou: 1 se o dia já acabou } */
  function avisos(d, v) {
    d = limpa(d); v = v || {}; var L = [], a = limpa(v.ant), n = limpa(v.seg), t = conta(d), m; if (d.f) return L;
    if (v.passou && d.e && !d.s) L.push('Falta a saída.');
    if (d.e && a.s && !a.f) { m = 1440 - min(a.s) + min(d.e); if (m < 660) L.push('Só ' + dur(m) + ' de descanso desde a saída do dia anterior (' + a.s + '). O mínimo é 11h.'); }
    if (d.s && n.e && !n.f) { m = 1440 - min(d.s) + min(n.e); if (m < 660) L.push('Só ' + dur(m) + ' de descanso até a entrada do dia seguinte (' + n.e + '). O mínimo é 11h.'); }
    cheias(d).forEach(function (x, i) { if (x[0] && x[1] && min(x[1]) - min(x[0]) > 120) L.push('O ' + (i + 1) + 'º intervalo tem ' + dur(min(x[1]) - min(x[0])) + '. O máximo é 2h.'); });
    if (t) {
      var M = cheias(d).reduce(function (y, x) { return Math.max(y, min(x[1]) - min(x[0])); }, 0), q = M ? 'O maior intervalo tem ' + (M < 60 ? M + ' min' : dur(M)) : 'Não há intervalo';
      if (t.liquido > 360 && M < 60) L.push(q + '. Acima de 6h de trabalho, o mínimo é 1h seguida.');
      else if (t.liquido > 240 && t.liquido <= 360 && M < 15) L.push(q + '. Acima de 4h e até 6h de trabalho, o mínimo é 15 min.');
    }
    return L;
  }
  /* Junta campo a campo: vale o que mudou aqui desde a última leitura; o resto vem da nuvem. Assim dois aparelhos não apagam o horário um do outro. */
  function junta(base, aqui, la) {
    var b = limpa(base), a = limpa(aqui), n = limpa(la), o = {}, vi = {};
    CAMPOS.forEach(function (k) { o[k] = J(a[k]) !== J(b[k]) ? a[k] : n[k]; });
    var h = (n.ant || []).concat(a.ant || []).filter(function (x) { var k = J(x); if (vi[k]) return false; vi[k] = 1; return true; }).sort(function (x, y) { return x.em - y.em; }).slice(-10);
    if (h.length) o.ant = h; return o;
  }
  function corrigiu(antes, novo) { return !!(antes.f && !novo.f || antes.e && antes.e !== novo.e || antes.s && antes.s !== novo.s || antes.p.some(function (x, i) { var y = novo.p[i] || []; return x[0] && x[0] !== y[0] || x[1] && x[1] !== y[1]; })); }
  function folga(d) { return !d.o ? 'Folga' : /^folga/i.test(d.o) ? d.o : 'Folga: ' + d.o; }
  function horas(d) {
    return ['Entrada: ' + (d.e || 'não registrada')].concat(cheias(d).map(function (x, i) { return (i + 1) + 'º intervalo: ' + (x[0] || 'não registrado') + ' - ' + (x[1] || 'não registrado'); }), 'Saída: ' + (d.s || 'não registrada'));
  }
  function porHora(a, b) { return a.h < b.h ? -1 : a.h > b.h ? 1 : 0; }
  /* Um dia dentro do resumo do mês, no formato que ela já usa no grupo: data, voos, horários. */
  function diaMes(data, d, voos) {
    d = limpa(d); var p = data.split('-'), L = [p[2] + '/' + MESES[+p[1] - 1].slice(0, 3) + '/' + p[0]];
    (voos || []).slice().sort(porHora).forEach(function (v) { L.push([v.un, v.h].filter(Boolean).join(' - ') + (v.st === 'Transferido' ? ' (transferido)' : '')); });
    if (d.f) L.push('⚠️ ' + folga(d)); else { if (d.e || d.s || cheias(d).length) L = L.concat(horas(d)); if (d.o) L.push('Obs.: ' + d.o); }
    return L.join('\n');
  }
  function tituloMes(m) { var n = MESES[+m.slice(5) - 1]; return '*' + n.charAt(0).toUpperCase() + n.slice(1) + ' de ' + m.slice(0, 4) + '*'; }
  function escala(o) {
    var d = limpa(o.dia), L = [], g = {}, ordem = [];
    if (o.nome) L.push('*' + String(o.nome).replace(/[*\n]/g, '').trim() + '*', '');
    L.push('*' + br(o.data) + '*');
    L = L.concat(d.f ? folga(d) : horas(d)); if (d.o && !d.f) L.push('Obs.: ' + d.o);
    (o.voos || []).slice().sort(porHora).forEach(function (v) { if (!g[v.local]) { g[v.local] = []; ordem.push(v.local); } g[v.local].push(v); });
    if (d.f && !ordem.length) return L.join('\n');
    L.push('', '---------------------------', '', '*Voos do dia*');
    ordem.sort(function (a, b) { return (a === 'Saguão') - (b === 'Saguão') || (a < b ? -1 : 1); }).forEach(function (k) { L.push('', k + ':'); g[k].forEach(function (v) { L.push([v.un, v.h].filter(Boolean).join(' ') + ' - ' + v.st); }); });
    if (!ordem.length) L.push('', 'Nenhum voo');
    return L.join('\n');
  }
  /* Mensagem do Telegram vai até 4096 letras: os relatórios do dia saem em uma só, ou em partes sem cortar nenhum no meio. */
  function partes(titulo, L) {
    var R = [], a = titulo; L.forEach(function (t) { if ((a + '\n\n' + t).length > 3900 && a !== titulo) { R.push(a); a = titulo; } a += '\n\n' + t; }); if (L.length) R.push(a); return R;
  }
  function resumo(s) { var a = 5381, b = 52711, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36) + s.length.toString(36); }
  var puro = { limpa: limpa, praNuvem: praNuvem, estado: estado, erros: erros, avisos: avisos, conta: conta, junta: junta, corrigiu: corrigiu, escala: escala, diaMes: diaMes, tituloMes: tituloMes, partes: partes, resumo: resumo, dur: dur };
  if (!root || !root.document) return puro;

  var DOC = root.document, sel = '', cal = '', calT = 0, ed = {}, pdfs = [], docs = [], sobra = [], lidoPdf = null, lido = {}, ocupado = {}, timer = 0, env = null, tst = '';
  function C() { return root.VOPSCloud; }
  function pode() { try { return C().pessoal.pode(); } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(i) { return DOC.getElementById(i); }
  function toast(t) { if (root.toast) root.toast(t); }
  function K() { return 'loc6u_' + C().uso.eu() + '_ponto'; }
  /* m = { mês: { d: dias daqui, b: última versão igual à da nuvem, x: 1 se falta subir } }, cfg = { nome, url, desde } */
  function tudo() { var v; try { v = JSON.parse(root.localStorage.getItem(K())); } catch (e) {} v = v && typeof v === 'object' ? v : {}; v.m = v.m || {}; v.cfg = v.cfg || {}; return v; }
  function guarda(v) { try { root.localStorage.setItem(K(), J(v)); return true; } catch (e) { toast('Sem espaço neste aparelho. O horário não foi salvo.'); return false; } }
  function mesDe(v, m) { return v.m[m] = v.m[m] || { d: {}, b: {} }; }
  function diaDe(d) { var m = tudo().m[d.slice(0, 7)]; return limpa(m && m.d[d.slice(8)]); }
  /* A base é no Brasil: o relógio da folha é sempre o de São Paulo, mesmo com o aparelho em outro fuso. */
  function agora() { var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; }); return { dia: p.year + '-' + p.month + '-' + p.day, h: p.hour + ':' + p.minute }; }
  /* O descanso de 11h olha o dia vizinho: na virada do mês, lê também o outro mês (le já evita repetir leitura). */
  function leDia(d) { var M = [d, outro(d, -1), outro(d, 1)].map(function (x) { return x.slice(0, 7); }); return Promise.all(M.filter(function (m, i) { return M.indexOf(m) === i; }).map(function (m) { return le(m); })).then(function (r) { return r.some(Boolean); }); }
  function outro(d, n) { var p = d.split('-'), x = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return x.toISOString().slice(0, 10); }
  function semana(d) { var p = d.split('-'); return ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; }

  function poe(d, novo) {
    var v = tudo(), m = d.slice(0, 7), M = mesDe(v, m); novo = limpa(novo); var a = (M.d[d.slice(8)] || {}).ant; if (a && !novo.ant) novo.ant = a;
    M.d[d.slice(8)] = novo; M.x = 1; if (!v.cfg.desde || m < v.cfg.desde) { v.cfg.desde = m; mudouCfg(v, 'desde'); }
    if (!guarda(v)) return false; delete ed[d]; agenda(); return true;
  }
  function agenda(ms) { clearTimeout(timer); timer = setTimeout(sobe, ms || 5000); }
  function aplica(m, antes, nuvem) {   /* antes = o que estava aqui quando o pedido saiu */
    var v = tudo(), M = mesDe(v, m), N = {}, x = 0, dias = {};
    [M.d, nuvem].forEach(function (o) { Object.keys(o).forEach(function (k) { dias[k] = 1; }); });
    Object.keys(dias).forEach(function (k) { N[k] = junta(antes[k], M.d[k], nuvem[k]); if (J(limpa(N[k])) !== J(limpa(nuvem[k]))) x = 1; });
    v.m[m] = { d: N, b: copia(nuvem) }; if (x) v.m[m].x = 1; guarda(v);
  }
  function dias(r) { var o = {}; Object.keys(r && r.dias || {}).forEach(function (k) { if (/^(0[1-9]|[12]\d|3[01])$/.test(k)) o[k] = limpa(r.dias[k]); }); return o; }
  function sobeMes(m) {
    if (ocupado[m]) return ocupado[m];
    var fica = {}, M = tudo().m[m], eu = C().uso.eu(), daqui = copia(M.d), base = copia(M.b || {});
    ocupado[m] = C().pessoal.junta('ponto-' + m, function (r) {
      var la = dias(r), o = {}, mudou = false; Object.keys(la).forEach(function (k) { o[k] = la[k]; });
      Object.keys(daqui).forEach(function (k) {
        var n = junta(base[k], daqui[k], la[k]), a = limpa(la[k]);
        if (CAMPOS.every(function (c) { return J(n[c]) === J(a[c]); })) return;
        if (corrigiu(a, n)) n.ant = (n.ant || []).concat({ e: a.e, p: a.p, s: a.s, f: a.f, o: a.o, em: Date.now() }).slice(-10);
        o[k] = n; mudou = true;
      });
      fica = o; if (!mudou) return null; var w = {}; Object.keys(o).forEach(function (k) { w[k] = praNuvem(o[k]); }); return { schema: 1, upd: Date.now(), dias: w };
    }).then(function () { if (C().uso.eu() === eu) { aplica(m, daqui, fica); lido[eu + m] = Date.now(); } return true; }, function (e) {
      if (e && e.code === 'invalid-argument') try { root.VOPSDiagnostics.log('ERROR', 'MINHA FOLHA', 'A nuvem recusou o formato da folha de ' + m, String(e.message).replace(/\/[\w-]{20,}/g, '/…')); } catch (x) { /* segue: tenta de novo depois */ }
      return false; }).then(function (ok) { delete ocupado[m]; return ok; });
    return ocupado[m];
  }
  function sobe() {
    clearTimeout(timer); if (!pode() || root.navigator.onLine === false) return Promise.resolve(false);
    var v = tudo(), eu = C().uso.eu(), L = [], fila = Promise.resolve();
    /* Um mês de cada vez: com a folha de 2 anos importada, 25 pedidos juntos eram recusados juntos quando o limite acabava. */
    Object.keys(v.m).filter(function (m) { return MES.test(m) && v.m[m].x; }).forEach(function (m) { L.push(fila = fila.then(function () { return C().uso.eu() === eu && (tudo().m[m] || {}).x ? sobeMes(m) : true; })); });
    if (v.cfg.x) L.push(C().pessoal.junta('ponto-cfg', function (r) { return Object.assign({ schema: 1, upd: Date.now() }, juntaCfg(v.cfg, r)); }).then(function (r) { if (C().uso.eu() !== eu) return true; var w = tudo(), n = juntaCfg(w.cfg, r); if (J(w.cfg) !== J(v.cfg)) n.x = w.cfg.x; w.cfg = n; guarda(w); return true; }, function () { return false; }));
    return Promise.all(L).then(function (r) { var ok = r.every(Boolean); if (!ok) agenda(60000); if (L.length) pintaPartes(); return ok; });
  }
  /* Lê o mês na nuvem no máximo a cada 5 minutos. */
  function le(m, ja) {
    var k = C().uso.eu() + m; if (!pode() || root.navigator.onLine === false || !ja && Date.now() - (lido[k] || 0) < 300000) return Promise.resolve(false);
    lido[k] = Date.now(); var eu = C().uso.eu();
    return C().pessoal.ler('ponto-' + m).then(function (r) {
      if (C().uso.eu() !== eu) return false; var M = tudo().m[m] || { d: {}, b: {} }, antes = J(M.d); aplica(m, M.b || {}, dias(r));
      return antes !== J(tudo().m[m].d);
    }, function () { delete lido[k]; return false; });
  }
  function fl(c) { return root.VOPSFolha ? root.VOPSFolha.limpa(c) : c || null; }
  /* Folha do RH (vops-folha.js): cabeçalho guardado na conta, meses do período e o que falta nele. */
  function folhaCfg(c) { var v = tudo(); if (c === undefined) return v.cfg.folha || null; v.cfg.folha = fl(c); mudouCfg(v, 'folha'); if (!guarda(v)) return false; agenda(500); var e = $('pt-rh'); if (e) e.innerHTML = root.VOPSFolha.cartao(sel); return true; }
  function garante(D) { return Promise.all(D.map(function (d) { return le(d.slice(0, 7)); })); }
  function falta(D, d) {
    var L = [], h = agora().dia, v = D.filter(function (x) { return x < h && vazio(diaDe(x)); }), q = diaDe(d);
    if (v.length) L.push((v.length === 1 ? 'Dia em branco: ' : 'Dias em branco: ') + v.slice(0, 8).map(function (x) { return br(x).slice(0, 5); }).join(', ') + (v.length > 8 ? ' e mais ' + (v.length - 8) : '') + '.');
    if (d >= h && vazio(q)) L.push('O dia ' + br(d).slice(0, 5) + ' ainda está em branco.'); else if (d === h && q.e && !q.s) L.push('A saída de hoje ainda não foi marcada.');
    D.forEach(function (x) { var y = diaDe(x); erros(y).concat(x === d ? avisos(y, { ant: diaDe(outro(x, -1)) }) : []).concat(x < h && y.e && !y.s && x !== h ? ['Falta a saída.'] : []).forEach(function (m) { L.push(br(x).slice(0, 5) + ': ' + m); }); });
    return L;
  }
  /* cfg.x = { campo: 1 }: só o que a pessoa mudou aqui vale sobre a nuvem. Com um x para tudo, aparelho que nunca viu o link do Telegram apagava o link da conta (até a 4.124.0).
     x = 1 veio da versão antiga: valem os campos preenchidos. */
  function mudouCfg(v) { var x = v.cfg.x; if (x && typeof x !== 'object') { x = {}; ['nome', 'url', 'auto', 'folha'].forEach(function (k) { if (v.cfg[k]) x[k] = 1; }); } x = x || {}; for (var i = 1; i < arguments.length; i++) x[arguments[i]] = 1; v.cfg.x = x; }
  function juntaCfg(c, r) {
    r = r || {}; var x = c.x, q = function (k) { return (x && typeof x === 'object' ? x[k] : x && c[k]) ? c[k] : r[k]; }, u = String(q('url') || '');
    return { nome: String(q('nome') || ''), url: URLOK.test(u) ? u : '', auto: q('auto') ? 1 : 0, desde: [c.desde, r.desde].filter(function (z) { return MES.test(z || ''); }).sort()[0] || '', folha: fl(q('folha')) };
  }
  function leCfg() {
    var k = C().uso.eu() + 'cfg'; if (!pode() || root.navigator.onLine === false || lido[k]) return Promise.resolve(false); lido[k] = 1;
    return C().pessoal.ler('ponto-cfg').then(function (r) { if (!r) return false; var v = tudo(), x = v.cfg.x; v.cfg = juntaCfg(v.cfg, r); if (x) v.cfg.x = x;   /* mudança daqui que ainda não subiu continua valendo */
      guarda(v); return true; }, function () { delete lido[k]; return false; });
  }

  /* ── voos do dia: os que já estão no V-OPS ── */
  function voosDe(d) {
    var L = []; try { L = JSON.parse(root.localStorage.getItem('loc6i')) || []; } catch (e) {}
    return L.filter(function (x) { return x && !x.f && /^[0-9a-z][\w-]*$/i.test(x.id || ''); }).map(function (x) {
      if (x.d && x.d !== d) return null; var f; try { f = JSON.parse(root.localStorage.getItem('loc6_' + x.id)); } catch (e) {} var m = f && f.m; if (!m || f.free || f.fl || m.treino || br(d) !== String(m.date || '').trim()) return null;
      var l = ''; try { l = local(m) || ''; } catch (e) {} /* eslint-disable-line no-undef */
      return { id: x.id, at: String(m.atend || ''), un: m.unit === 'BAC' ? 'Bacalhau' : m.unit || m.atend || 'Voo', h: m.etd || '', local: /^Sagu/.test(l) ? 'Saguão' : m.unit === 'MV27' ? 'Omni' : m.cia || 'Outros', st: f.tr ? 'Transferido' : f.fin ? 'Finalizado' : 'Em aberto', fin: f.fin ? 1 : 0 };
    }).filter(Boolean);
  }
  function nome() { var n = tudo().cfg.nome; if (n) return n; try { return root.VOPSPreposto.get() || ''; } catch (e) { return ''; } }
  function texto(d) { return ed[d] != null ? ed[d] : escala({ nome: nome(), data: d, dia: diaDe(d), voos: voosDe(d) }); }
  /* Resumo do mês: os dias preenchidos e os que têm voo, até hoje. */
  function mesPartes(m) {
    var M = (tudo().m[m] || { d: {} }).d, L = [], i, k, d, v, h = agora().dia;
    for (i = 1; i <= 31; i++) { k = m + '-' + pad(i); d = M[pad(i)]; if (vazio(d) && k > h) continue; v = voosDe(k); if (!vazio(d) || v.length) L.push(diaMes(k, d, v)); }
    return partes(tituloMes(m), L);
  }
  function relatorios(d) { return voosDe(d).sort(function (a, b) { return a.h < b.h ? -1 : 1; }).map(function (v) { try { return relData(v.id).s; } catch (e) { return ''; } }).filter(Boolean); } /* eslint-disable-line no-undef */

  /* ── registrar na hora ── */
  var NOMES = { e: 'Entrada', pi: 'Começo do intervalo', pf: 'Volta do intervalo', s: 'Saída' };
  function bate(t) {
    if (!pode()) return Promise.resolve(false); var n = agora(), d = n.dia;
    /* Confere antes o que outro aparelho já registrou; sem internet, segue em 3 segundos. */
    return Promise.race([le(d.slice(0, 7), true), new Promise(function (r) { setTimeout(r, 3000); })]).then(function () {
      var x = diaDe(d), antes = copia(x), e = estado(x);
      if (!({ e: e === 'fora' || e === 'folga', pi: e === 'trabalho', pf: e === 'pausa', s: e === 'trabalho' })[t]) { toast('Isso já estava registrado em outro aparelho.'); fechaMenu(); pintaTela(); return false; }
      if (t === 'e') { x.e = n.h; x.f = 0; } else if (t === 's') x.s = n.h; else if (t === 'pi') { x.p = x.p.filter(function (y) { return y[0] || y[1]; }); x.p.push([n.h, '']); } else x.p.filter(function (y) { return y[0] && !y[1]; })[0][1] = n.h;
      if (!poe(d, x)) return false;
      fechaMenu(); pintaTela();
      var m = NOMES[t] + ' às ' + n.h; if (root.undoBar) root.undoBar(m, function () { poe(d, antes); pintaTela(); }); else toast(m);
      return true;
    });
  }
  function botoes(e) {
    var b = function (t, n, p) { return '<button' + (p ? ' class="p"' : '') + ' onclick="VOPSPonto.bate(\'' + t + '\')">' + n + '</button>'; };
    return e === 'fora' || e === 'folga' ? b('e', 'Registrar entrada', 1) : e === 'trabalho' ? b('pi', 'Começar intervalo', 1) + b('s', 'Registrar saída') : e === 'pausa' ? b('pf', 'Voltar do intervalo', 1) : '';
  }
  function frase(d) { var x = limpa(d), e = estado(x), a = x.p.filter(function (y) { return y[0] && !y[1]; })[0]; return { folga: 'Hoje está marcado como folga.', fora: 'Entrada ainda não registrada.', trabalho: 'Trabalhando desde ' + x.e + '.', pausa: 'Em intervalo desde ' + (a && a[0]) + '. Os avisos continuam ligados.', fim: 'Expediente encerrado às ' + x.s + '.' }[e]; }
  function menu() {
    if (!pode()) return C().openAccount(); fechaMenu(); var o = DOC.createElement('div'); o.id = 'pt-menu'; o.className = 'vops-ov'; DOC.body.appendChild(o); pintaMenu();
    le(agora().dia.slice(0, 7)).then(function (m) { if (m) { pintaMenu(); pintaTela(); } });
  }
  function pintaMenu() { var o = $('pt-menu'); if (!o) return; var x = diaDe(agora().dia); o.innerHTML = '<div class="cd vops-modal pt-mn" role="dialog" aria-modal="true" aria-label="Sua jornada"><b>Jornada de hoje</b><p class="sm">' + esc(frase(x)) + '</p>' + botoes(estado(x)) + '<button onclick="VOPSPonto.fechaMenu();VOPSPonto.abre()">Abrir minha folha</button><button onclick="VOPSPonto.fechaMenu();VOPSCloud.openAccount()">Minha conta e perfil</button><button onclick="VOPSPonto.fechaMenu()">Fechar</button></div>'; }
  function fechaMenu() { var o = $('pt-menu'); if (o) o.remove(); }

  /* ── tela ── */
  function estilo() {
    if ($('pt-css')) return; var s = DOC.createElement('style'); s.id = 'pt-css';
    s.textContent = '.pt-mn{width:100%;max-width:380px}.pt-mn button{width:100%;margin-top:10px}.pt-d{display:flex;align-items:center;gap:8px}.pt-d>button{flex:none;min-width:48px;padding:10px}.pt-d>div{flex:1;min-width:0;text-align:center}.pt-d b{font-size:20px}'
      + '.pt-l{display:flex;align-items:center;gap:8px;margin-top:10px}.pt-l>span:first-child{flex:0 0 96px;font-size:16px;font-weight:600}.pt-l input{flex:1 1 0;min-width:0;width:auto;margin:0;padding:8px;min-height:46px}.pt-l>button,.pt-l>i{flex:none;width:44px;min-height:44px;padding:0}'
      + '.pt-t{width:100%;min-height:200px;margin-top:10px}.pt-c{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:16px}.pt-av{margin-top:12px;padding:10px 12px;border:1px solid var(--ac,currentColor);border-radius:12px}.pt-av .pt-r{margin:4px 0 0}.pt-m{display:grid;gap:6px;margin-top:10px}.pt-m button{width:100%;justify-content:space-between;min-height:44px;padding:8px 12px;box-shadow:none;font-size:15px;text-align:left}.pt-m span:last-child{font-weight:400;color:var(--mu);text-align:right}#vsn-ponto:empty,#vsh-ponto:empty{display:none}#ini-ponto{display:contents}.pt-dt{width:100%;gap:10px;flex-wrap:wrap;padding:8px}.pt-dt .sm{flex-basis:100%}.pt-cal{margin-top:12px}.pt-ct{display:flex;gap:8px;align-items:center}.pt-ct>button{flex:none;width:48px;min-height:46px;padding:0}.pt-ct select{flex:1 1 0;min-width:0;width:auto;margin:0;padding:8px;min-height:46px}.pt-ct select:last-of-type{flex:0 0 92px}.pt-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px 2px;margin-top:10px;text-align:center}.pt-g button,.pt-k i{border:1.5px solid transparent;background:none;box-shadow:none}.pt-g button{position:relative;min-height:46px;padding:0 0 8px;font-size:16px;border-radius:10px}.pt-g .h,.pt-k .h{background:var(--sf);border-color:var(--bd)}.pt-g .f,.pt-k .f{border:1.5px dashed var(--fc)}.pt-g .v::after,.pt-k .v::after{content:"";position:absolute;left:50%;bottom:6px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:var(--lk)}.pt-g .n{text-decoration:underline;text-underline-offset:3px;font-weight:800}.pt-g .s{background:var(--ac);border-color:var(--ac);color:#fff}.pt-g .s::after{background:#fff}.pt-k{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-top:10px}.pt-k span{display:inline-flex;align-items:center;gap:6px}.pt-k i{position:relative;width:20px;height:20px;border-radius:6px}.pt-k button{margin-left:auto;min-height:44px;padding:6px 14px}.pt-r{margin:6px 0 0}'
      + '@media (max-width:480px){.pt-l>span:first-child{flex-basis:74px;font-size:15px}.pt-l{gap:6px}.pt-l input{position:relative;padding:8px 6px;text-align:center}.pt-l input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:auto;height:auto;margin:0;opacity:0}}';
    DOC.head.appendChild(s);
  }
  function ic(n) { return '<svg class="i" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; }
  function pinta() {   /* menus e Início: aparece e some junto com a conta */
    estilo(); var ok = pode(), b = ok ? '<button class="ni" data-n="ponto" onclick="nav(\'ponto\')">' + ic('pencil') + '<span>Minha folha</span></button>' : '';
    [['vsn-ponto', b], ['vsh-ponto', b], ['ini-ponto', ok ? '<button class="tile" onclick="nav(\'ponto\')"><span class="ic">' + ic('pencil') + '</span><span class="tx"><b>Minha folha</b><small>Horários, escala do dia e Telegram</small></span>' + ic('chev').replace('class="i"', 'class="i go"') + '</button>' : '']].forEach(function (x) { var e = $(x[0]); if (e && e._h !== x[1]) { e._h = x[1]; e.innerHTML = x[1]; } });
    if (ok && !timer) agenda(8000); if (!ok && $('pt-tela')) { $('pt-tela').innerHTML = ''; fechaMenu(); }
  }
  function abre(d) {
    if (!pode()) return toast('Esta tela é só da conta principal.'); estilo(); sel = DIA.test(d || '') ? d : agora().dia; cal = ''; pdfs = sobra.slice(); docs = []; env = null;
    root.scr('ponto', '<h2>Minha folha</h2><div id="pt-tela"></div>'); monta();
    Promise.all([leDia(sel), leCfg()]).then(function (r) { if (r.some(Boolean)) pintaTela(); });
  }
  function monta() {
    var t = $('pt-tela'); if (!t) return;
    t.innerHTML = '<div class="cd" id="pt-dia"></div><div class="cd" id="pt-rh"></div><div class="cd" id="pt-esc"></div><div class="cd" id="pt-env"></div><div id="pt-mes"></div><div id="pt-cfg"></div>';
    pintaDia(); pintaRh(); pintaEsc(); pintaEnv(); pintaMes(); pintaCfg();
  }
  function pintaRh() { var e = $('pt-rh'); if (e && root.VOPSFolha && !e.contains(DOC.activeElement)) e.innerHTML = root.VOPSFolha.cartao(sel); }
  /* Mudança vinda de fora: não mexe no campo em que a pessoa está digitando. */
  function pintaTela() { if (!$('pt-tela')) return; var a = DOC.activeElement, dentro = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && $('pt-tela').contains(a); if (dentro) return pintaPartes(); pintaDia(); pintaRh(); pintaEsc(); pintaEnv(); pintaMes(); pintaCfg(); }
  function pintaPartes() { if (!$('pt-tela')) return; pintaRes(); var e = $('pt-txt'); if (e && DOC.activeElement !== e) e.value = texto(sel); pintaMes(); }
  function pintaDia() {
    var d = diaDe(sel), h = sel === agora().dia, P = d.p, c = function (k, v, r) { return '<input type="time" value="' + v + '" data-k="' + k + '" aria-label="' + r + '">'; };
    $('pt-dia').innerHTML = '<div class="pt-d"><button onclick="VOPSPonto.vai(-1)" aria-label="Dia anterior">' + ic('back') + '</button><div><button id="pt-dt" class="pt-dt" aria-expanded="' + !!cal + '" aria-controls="pt-cal" onclick="VOPSPonto.calend()">' + ic('cal') + '<b>' + br(sel) + '</b><span class="sm">' + (h ? 'hoje, ' : '') + semana(sel) + '</span></button></div><button onclick="VOPSPonto.vai(1)" aria-label="Próximo dia" style="transform:scaleX(-1)">' + ic('back') + '</button></div><div id="pt-cal"></div>'
      + (h && botoes(estado(d)) ? '<div class="row" style="margin-top:14px">' + botoes(estado(d)) + '</div>' : '')
      + '<label class="pt-c"><input type="checkbox" id="pt-folga"' + (d.f ? ' checked' : '') + '> Folga</label>'
      + (d.f ? '' : '<div class="pt-l"><span>Entrada</span>' + c('e', d.e, 'Entrada') + '</div>'
        + P.map(function (x, i) { var n = (i + 1) + 'º intervalo'; return '<div class="pt-l"><span>' + n + '</span>' + c(i + '-0', x[0], 'Começo do ' + n) + c(i + '-1', x[1], 'Volta do ' + n) + '<button onclick="VOPSPonto.tira(' + i + ')" aria-label="Tirar o ' + n + '">' + ic('trash') + '</button></div>'; }).join('')
        + '<div class="pt-l"><span>Saída</span>' + c('s', d.s, 'Saída') + '</div>' + (P.length < 8 ? '<button style="margin-top:12px" onclick="VOPSPonto.mais()">Adicionar intervalo</button>' : '')) + '<label class="pt-l"><span>' + (d.f ? 'Motivo' : 'Anotação') + '</span><input type="text" maxlength="200" data-k="o" value="' + esc(d.o) + '" placeholder="' + (d.f ? 'Ano Novo, férias…' : 'opcional') + '"></label><div id="pt-res" role="status"></div>';
    pintaCal(); pintaRes();
  }
  /* Calendário: escolhe o dia e mostra quais têm horário, folga e voo. Cada mês aberto custa no máximo uma leitura. */
  function calend(m) {
    cal = m ? (MES.test(m) ? m : cal) : cal ? '' : sel.slice(0, 7); var b = $('pt-dt'); if (b) b.setAttribute('aria-expanded', !!cal); pintaCal(); clearTimeout(calT);
    if (cal) calT = setTimeout(function () { var q = cal; if (q) le(q).then(function (x) { if (x && cal === q) pintaCal(); }); }, 500);   /* passar rápido pelos meses não lê todos */
  }
  function calMes(n) { calend(outro(cal + '-15', n * 30).slice(0, 7)); }
  function pintaCal() {
    var e = $('pt-cal'); if (!e) return; if (!cal) { e.innerHTML = ''; return; }
    var y = +cal.slice(0, 4), mm = cal.slice(5), M = (tudo().m[cal] || { d: {} }).d, V = {}, hj = agora().dia, h = '', i, k, n = new Date(Date.UTC(y, +mm, 0)).getUTCDate(), ini = new Date(Date.UTC(y, +mm - 1, 1)).getUTCDay(), A = [], a0 = Math.min(y, 2024, +(tudo().cfg.desde || '9999').slice(0, 4)), a1 = Math.max(y, +hj.slice(0, 4) + 1);
    try { (JSON.parse(root.localStorage.getItem('loc6i')) || []).forEach(function (x) { if (x && !x.f && String(x.d || '').slice(0, 7) === cal) V[x.d] = 1; }); } catch (_) {} Object.keys(V).forEach(function (d) { V[d] = voosDe(d).length; });
    for (i = a0; i <= a1; i++) A.push('<option' + (i === y ? ' selected' : '') + '>' + i + '</option>');
    for (i = 0; i < ini; i++) h += '<span></span>';
    for (i = 1; i <= n; i++) { k = cal + '-' + pad(i); var d = limpa(M[pad(i)]), v = V[k] || 0, t = !vazio(d) && !d.f && (d.e || d.s || cheias(d).length);
      h += '<button class="' + (t ? 'h ' : d.f ? 'f ' : '') + (v ? 'v ' : '') + (k === hj ? 'n ' : '') + (k === sel ? 's' : '') + '"' + (k === sel ? ' aria-current="date"' : '') + ' aria-label="' + br(k) + ', ' + semana(k) + (k === hj ? ', hoje' : '') + (t ? ', com horário' : d.f ? ', folga' : '') + (v ? ', ' + v + (v === 1 ? ' voo' : ' voos') : '') + '" onclick="VOPSPonto.abreDia(\'' + k + '\')">' + i + '</button>'; }
    var f = DOC.activeElement, id = f && e.contains(f) && f.id; e.innerHTML = '<div class="pt-cal" role="group" aria-label="Calendário"><div class="pt-ct"><button id="pt-c0" onclick="VOPSPonto.calMes(-1)" aria-label="Mês anterior">' + ic('back') + '</button><select id="pt-cm" aria-label="Mês">' + MESES.map(function (x, j) { return '<option value="' + pad(j + 1) + '"' + (pad(j + 1) === mm ? ' selected' : '') + '>' + x.slice(0, 3) + '</option>'; }).join('') + '</select><select id="pt-ca" aria-label="Ano">' + A.join('') + '</select><button id="pt-c1" onclick="VOPSPonto.calMes(1)" aria-label="Próximo mês" style="transform:scaleX(-1)">' + ic('back') + '</button></div><div class="pt-g">' + ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map(function (x) { return '<span class="sm">' + x + '</span>'; }).join('') + h + '</div><div class="pt-k sm"><span><i class="h"></i>Horário</span><span><i class="f"></i>Folga</span><span><i class="v"></i>Voo</span>' + (sel === hj && cal === hj.slice(0, 7) ? '' : '<button onclick="VOPSPonto.abreDia(\'' + hj + '\')">Hoje</button>') + '</div></div>';
    if (id && $(id)) $(id).focus();
  }
  function pintaRes() {
    var e = $('pt-res'); if (!e) return; var d = diaDe(sel), t = conta(d), L = erros(d), V = avisos(d, { ant: diaDe(outro(sel, -1)), seg: diaDe(outro(sel, 1)), passou: sel < agora().dia }), x = (tudo().m[sel.slice(0, 7)] || {}).x, A = d.ant || [];
    e.innerHTML = (t ? '<p class="sm pt-r"><b>' + dur(t.liquido) + ' trabalhadas</b>, ' + (t.pausa ? dur(t.pausa) + ' de intervalo' : 'sem intervalo') + '</p>' : '') + L.map(function (m) { return '<p class="sm pt-r"><b>' + esc(m) + '</b></p>'; }).join('')
      + (V.length ? '<div class="pt-av"><b>Confira a folha</b>' + V.map(function (m) { return '<p class="sm pt-r">' + esc(m) + '</p>'; }).join('') + '</div>' : '')
      + (sel.slice(8) === '15' ? '<p class="sm pt-r">Dia 15: mande a foto da folha completa, assinada, legível e sem rasura.</p>' : '')
      + (x ? '<p class="sm pt-r">Salvo neste aparelho. Subindo para a sua conta.</p>' : vazio(d) ? '' : '<p class="sm pt-r">Salvo na sua conta.</p>')
      + (A.length ? '<details class="pt-r"><summary class="sm">Correções (' + A.length + ')</summary>' + A.slice().reverse().map(function (a) { return '<p class="sm pt-r">Antes: ' + (a.f ? 'folga' : 'entrada ' + (a.e || '-') + cheias(a).map(function (p) { return ', intervalo ' + (p[0] || '-') + ' a ' + (p[1] || '-'); }).join('') + ', saída ' + (a.s || '-')) + '</p>'; }).join('') + '</details>' : '');
  }
  function pintaEsc() { $('pt-esc').innerHTML = '<b>Escala do dia</b><p class="sm" style="margin-top:6px">Pode mudar o texto antes de copiar ou enviar.</p><textarea id="pt-txt" class="pt-t" rows="' + (texto(sel).split('\n').length + 1) + '" aria-label="Texto da escala">' + esc(texto(sel)) + '</textarea><div class="row" style="margin-top:10px"><button class="p" onclick="VOPSPonto.copia()">Copiar escala</button>' + (ed[sel] != null ? '<button onclick="VOPSPonto.refaz()">Refazer o texto</button>' : '') + '</div>'; }
  var ERR = { token: 'O script está sem o token do bot, ou o token está errado.', rede: 'O Telegram não respondeu. Tente de novo.', espera: 'O Telegram pediu para esperar. Tente em 1 minuto.', topico: 'O tópico não foi encontrado no grupo.', grupo: 'O bot não achou o grupo.', permissao: 'O bot não pode escrever nesse tópico.', conta: 'O script não reconheceu a sua conta.', recusado: 'O Telegram recusou esta mensagem.', pedido: 'O script não entendeu este item.', link: 'O link do script não respondeu. Confira em Telegram, mais abaixo.' };
  function pintaEnv() {
    var e = $('pt-env'); if (!e) return; var n = relatorios(sel).length, ok = URLOK.test(tudo().cfg.url || ''), ck = function (i, t, on) { var a = $(i); return '<label class="pt-c"><input type="checkbox" id="' + i + '"' + ((a ? a.checked : on) ? ' checked' : '') + '> ' + t + '</label>'; };
    e.innerHTML = '<b>Enviar ao Telegram</b>' + (!ok ? '<p class="sm" style="margin-top:6px">Falta ligar o Telegram, mais abaixo nesta tela.</p>' : ck('pt-k0', 'Resumo do mês, com folgas e voos', 1) + ck('pt-k1', 'Escala só deste dia', 0) + (n ? ck('pt-k2', 'Relatórios dos voos (' + n + ')', 1) : '') + ck('pt-k3', 'Backup completo do V-OPS', 1)
      + '<button style="margin-top:12px" onclick="document.getElementById(\'pt-pdf\').click()">Juntar manifestos em PDF' + (pdfs.length ? ' (' + pdfs.length + ')' : '') + '</button><input type="file" id="pt-pdf" accept="application/pdf,.pdf" multiple hidden>' + pdfs.map(function (x) { return '<p class="sm pt-r">' + esc(x.leg || x.f.name) + '</p>'; }).join('')
      + '<button style="margin-top:12px" onclick="document.getElementById(\'pt-doc\').click()">Juntar folha de ponto ou documento' + (docs.length ? ' (' + docs.length + ')' : '') + '</button><input type="file" id="pt-doc" accept="image/*,application/pdf,.pdf" multiple hidden>' + docs.map(function (x) { return '<p class="sm pt-r">' + esc(x.f.name) + '</p>'; }).join('')
      + '<div class="row" style="margin-top:12px"><button class="p" onclick="VOPSPonto.pede()"' + (env && env.vai ? ' disabled' : '') + '>' + (env && env.vai ? 'Enviando…' : 'Conferir e enviar') + '</button></div>')
      + '<div role="status">' + (env ? env.L.map(function (x) { return '<p class="sm pt-r"><b>' + esc(x.n) + '</b>: ' + esc(x.r) + '</p>'; }).join('') : '') + '</div>';
  }
  function pintaMes() {
    var e = $('pt-mes'); if (!e) return; var m = sel.slice(0, 7), T = tudo().m, M = (T[m] || { d: {} }).d, hj = agora().dia, av = {}, na = 0, L = Object.keys(M).filter(function (k) { return !vazio(M[k]); }).sort(), t = 0, n = 0, f = 0;
    L.forEach(function (k) { var c = conta(M[k]), o = outro(m + '-' + k, -1), y = T[o.slice(0, 7)]; if (erros(M[k]).length || avisos(M[k], { ant: y && y.d[o.slice(8)], passou: m + '-' + k < hj }).length) { av[k] = 1; na++; } if (M[k].f) f++; else n++; if (c) t += c.liquido; });
    var tot = L.length ? n + (n === 1 ? ' dia trabalhado' : ' dias trabalhados') + ', ' + f + (f === 1 ? ' folga' : ' folgas') + ', ' + dur(t) + (na ? ', ' + na + (na === 1 ? ' dia' : ' dias') + ' para conferir' : '') : 'Nenhum dia preenchido', ab = e.querySelector('details'), h = '<details class="cd"' + (ab && ab.open ? ' open' : '') + '><summary><b>Mês ' + m.slice(5) + '/' + m.slice(0, 4) + '</b><div class="sm">' + tot + '</div></summary>' + (L.length ? '<div class="row" style="margin-top:12px"><button class="p" onclick="VOPSPonto.copiaMes()">Copiar o mês</button></div>' : '') + '<div class="pt-m">'
      + L.map(function (k) { var d = limpa(M[k]), c = conta(d); return '<button onclick="VOPSPonto.abreDia(\'' + m + '-' + k + '\')"><span>' + k + '/' + m.slice(5) + ' ' + semana(m + '-' + k).slice(0, 3) + '</span><span>' + (d.f ? esc(folga(d)) : (d.e || '?') + ' às ' + (d.s || '?') + (c ? ' · ' + dur(c.liquido) : '')) + (av[k] ? ' · <b>conferir</b>' : '') + '</span></button>'; }).join('') + '</div></details>';
    if (e._h !== h) { e._h = h; e.innerHTML = h; }
  }
  function pintaCfg() {
    var e = $('pt-cfg'); if (!e) return; var c = tudo().cfg, ok = URLOK.test(c.url || ''), ab = e.querySelector('details');
    e.innerHTML = '<details class="cd"' + (ab && ab.open ? ' open' : '') + '><summary><b>Telegram e nome</b><div class="sm">' + (ok ? 'Script ligado' : 'Ainda não ligado') + '</div></summary><label class="sm" for="pt-nome">Nome que abre a escala</label><input id="pt-nome" maxlength="40" value="' + esc(c.nome || '') + '" placeholder="' + esc(nome()) + '"><label class="sm" for="pt-url">Link do script do Telegram</label><input id="pt-url" type="url" autocomplete="off" value="' + esc(c.url || '') + '" placeholder="https://script.google.com/macros/s/…/exec"><p class="sm">O token do bot não entra aqui: ele fica só no script do Google.</p><label class="pt-c" style="margin-bottom:12px"><input type="checkbox" id="pt-auto"' + (c.auto ? ' checked' : '') + '> Mandar sozinho o PDF do manifesto quando eu confirmar o voo</label><div class="row"><button class="p" onclick="VOPSPonto.salvaCfg()">Salvar</button>' + (ok ? '<button onclick="VOPSPonto.teste()">Mandar um teste em cada tópico</button>' : '') + '</div><p class="sm" role="status">' + esc(tst) + '</p></details>';
  }
  /* ── ações ── */
  function vai(n) { abreDia(outro(sel, n)); }
  function abreDia(d) { if (!DIA.test(d)) return; sel = d; cal = ''; pdfs = sobra.slice(); docs = []; env = null; monta(); root.scrollTo(0, 0); leDia(d).then(function (m) { if (m) pintaTela(); }); }
  function muda(k, v) { var d = diaDe(sel), q = /^(\d)-([01])$/.exec(k); if (q) d.p[+q[1]][+q[2]] = v; else d[k] = v; if (poe(sel, d)) pintaPartes(); }
  function mais() { var d = diaDe(sel); d.p.push(['', '']); poe(sel, d); pintaDia(); }
  function tira(i) { var s = sel, d = diaDe(s), a = copia(d); d.p.splice(i, 1); poe(s, d); pintaTela(); if (!root.undoBar || !a.p[i][0] && !a.p[i][1]) return; root.undoBar('Intervalo apagado', function () { poe(s, a); pintaTela(); }); }
  function copiaMes() { root.cpy(mesPartes(sel.slice(0, 7)).join('\n\n')); }
  function copiaTxt() { root.cpy(texto(sel)); }
  function refaz() { delete ed[sel]; pintaEsc(); }
  function salvaCfg() {
    var u = $('pt-url').value.trim(), n = $('pt-nome').value.replace(/[*\n]/g, '').trim(); if (u && !URLOK.test(u)) { tst = 'O link precisa começar com https://script.google.com/macros/s/ e terminar em /exec.'; $('pt-cfg').querySelector('[role=status]').textContent = tst; return; }
    var v = tudo(); v.cfg.nome = n; v.cfg.url = u; v.cfg.auto = $('pt-auto').checked ? 1 : 0; mudouCfg(v, 'nome', 'url', 'auto'); if (!guarda(v)) return; tst = 'Salvo.'; agenda(500); pintaCfg(); pintaEsc(); pintaEnv();
  }
  function pedeScript(c) {
    return C().avisos.token().then(function (t) { c.t = t; return root.fetch(tudo().cfg.url, { method: 'POST', body: J(c), credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=utf-8' } }); }).then(function (r) { if (!r.ok) throw Error('http'); return r.json(); }).catch(function () { return { ok: false, err: 'link' }; });
  }
  function teste() {
    tst = 'Enviando…'; pintaCfg(); var N = { escala: 'Escala', relatorios: 'Relatórios', manifestos: 'Manifestos', documentos: 'Documentos', backup: 'Backup' };
    return pedeScript({ acao: 'teste' }).then(function (j) { tst = !j.ok ? ERR[j.err] || ERR.link : j.r.every(function (x) { return x.ok; }) ? 'As ' + j.r.length + ' mensagens de teste saíram. Confira no Telegram se cada mensagem está no lugar certo.' : j.r.filter(function (x) { return !x.ok; }).map(function (x) { return N[x.k] + ': ' + (ERR[x.err] || ERR.recusado); }).join(' '); pintaCfg(); });
  }
  function b64(b) { return new Promise(function (ok, no) { var r = new root.FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(b); }); }
  function itens() {
    var d = sel, L = [], q = function (i) { var e = $(i); return e && e.checked; }, T = texto(d);
    if (q('pt-k0')) mesPartes(d.slice(0, 7)).forEach(function (t, i, A) { L.push({ n: 'Resumo do mês' + (A.length > 1 ? ', parte ' + (i + 1) : ''), o: { id: 'mes-' + d.slice(0, 7) + '-' + (i + 1), topico: 'escala', texto: t } }); });
    if (q('pt-k1')) L.push({ n: 'Escala do dia', o: { id: 'escala-' + d, topico: 'escala', texto: T } });
    if (q('pt-k2')) partes('*Voos ' + br(d) + '*', relatorios(d)).forEach(function (t, i, A) { L.push({ n: 'Relatórios dos voos' + (A.length > 1 ? ', parte ' + (i + 1) : ''), o: { id: 'relatorios-' + d + '-' + (i + 1), topico: 'relatorios', texto: t } }); });
    pdfs.forEach(function (x) { L.push({ n: 'Manifesto ' + (x.leg || x.f.name), f: x.f, leg: x.leg, t: 'manifestos' }); });
    docs.forEach(function (x) { L.push({ n: 'Documento ' + x.f.name, f: x.f, t: 'documentos' }); });
    if (q('pt-k3')) L.push({ n: 'Backup completo', bk: 1 });
    return L;
  }
  function pede() {
    var L = itens(); if (!L.length) return toast('Marque o que você quer enviar.'); if (L.some(function (x) { return x.o && x.o.texto.length > 4000; })) return toast('A escala passou do tamanho que o Telegram aceita.');
    var o = DOC.createElement('div'); o.id = 'pt-conf'; o.className = 'vops-ov'; o.innerHTML = '<div class="cd vops-modal pt-mn" role="dialog" aria-modal="true" aria-label="Confirmar envio"><b>Enviar ao Telegram?</b><p class="sm">Dia ' + br(sel) + '</p>' + L.map(function (x) { return '<p class="sm pt-r"><b>' + esc(x.n) + '</b></p>'; }).join('') + '<button class="p">Enviar</button><button>Cancelar</button></div>';
    var b = o.querySelectorAll('button'); b[0].onclick = function () { o.remove(); envia(L); }; b[1].onclick = function () { o.remove(); }; DOC.body.appendChild(o);
  }
  /* Um por vez: se um falhar, os outros seguem, e mandar de novo não repete o que já chegou. */
  function envia(L) {
    var d = sel, E = env = { vai: 1, L: L.map(function (x) { return { n: x.n, r: 'na fila' }; }) }; pintaEnv();
    return L.reduce(function (p, x, i) {
      return p.then(function () { E.L[i].r = 'enviando…'; if (env === E) pintaEnv(); return prepara(x, d); }).then(function (o) { return pedeScript(o); }, function () { return { ok: false, err: 'arquivo' }; }).then(function (j) {
        if (j.ok && x.f) sobra = sobra.filter(function (y) { return y.f !== x.f; });
        E.L[i].r = j.ok ? { igual: 'já estava no Telegram.', editado: 'mensagem atualizada.' }[j.como] || 'enviado.' : j.err === 'arquivo' ? 'não consegui preparar o arquivo agora. Cada um pode ter até 30 MB.' : ERR[j.err] || ERR.link; if (env === E) pintaEnv();
      });
    }, Promise.resolve()).then(function () { E.vai = 0; if (env === E) pintaEnv(); });
  }
  function prepara(x, d) {
    if (x.o) { x.o.h = resumo(x.o.texto); return Promise.resolve(x.o); }
    if (x.f) { if (x.f.size > 30e6) return Promise.reject(Error()); return b64(x.f).then(function (b) { var h = resumo(b); return { id: (x.t === 'manifestos' ? 'manifesto-' : 'doc-') + h, h: h, topico: x.t, texto: x.leg || br(d), arq: { nome: x.f.name, mime: x.f.type || 'application/pdf', b64: b } }; }); }
    return trazMeses().then(function () {
      var k = C().core.buildBackup(), q = k.exportadoEm, h; delete k.exportadoEm; h = resumo(J(k)); k.exportadoEm = q; var b = new root.Blob([J(k)], { type: 'application/json' }); if (b.size > 30e6) throw Error();
      return b64(b).then(function (s) { return { id: 'backup-' + d, h: h, topico: 'backup', texto: 'Backup do V-OPS, ' + br(d) + '. Para recuperar: V-OPS, Minha conta, Importar backup.', arq: { nome: 'vops-backup-' + d + '.json', mime: 'application/json', b64: s } }; });
    });
  }
  /* PDF lido no Novo voo (ou recebido pelo Compartilhar): espera ela confirmar o voo para saber a legenda. Só vai o PDF daquele voo:
     a maioria dos passageiros tem de estar escrita nele (o fretado nem sempre traz o número de atendimento). Se ela não ligou o envio sozinho, ou se falhar, ele fica separado na folha. */
  function letras(t) { return String(t || '').normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }
  function pdfLido(f, t) { lidoPdf = pode() ? { f: f, t: letras(t) } : null; if (lidoPdf) lidoPdf.c = leCfg(); }
  function confirmado(m, nomes) {
    var x = lidoPdf, N = (nomes || []).map(letras).filter(Boolean); if (!x || !pode() || !m) return Promise.resolve(false);
    lidoPdf = null; if (!N.length || N.filter(function (n) { return x.t.indexOf(n) >= 0; }).length * 2 < N.length) return Promise.resolve(false);
    var y = { f: x.f, leg: [m.unit === 'BAC' ? 'Bacalhau' : m.unit, m.etd, m.atend].filter(Boolean).join(' ') + ', ' + (m.date || '') }; sobra.push(y); sobra = sobra.slice(-10);
    return x.c.then(function () { var c = tudo().cfg; if (!c.auto || !URLOK.test(c.url || '')) return false; return manda(y); });
  }
  function manda(y) {
    return prepara({ f: y.f, leg: y.leg, t: 'manifestos' }, agora().dia).then(pedeScript, function () { return { ok: false }; }).then(function (j) {
      if (j.ok) { sobra = sobra.filter(function (z) { return z !== y; }); toast(j.como === 'igual' ? 'Este manifesto já estava no Telegram.' : 'Manifesto guardado no Telegram.'); } else toast('O manifesto não foi para o Telegram. Ele está separado em Minha folha.');
      return !!j.ok;
    });
  }
  /* O backup leva a folha inteira: busca os meses que este aparelho ainda não tem. */
  function trazMeses() {
    return leCfg().then(function () { var v = tudo(), m = v.cfg.desde, fim = agora().dia.slice(0, 7), L = []; while (m && m <= fim && L.length < 120) { if (!v.m[m]) L.push(m); m = outro(m + '-28', 7).slice(0, 7); } return Promise.all(L.map(function (x) { return le(x, true); })).then(function () { var w = tudo(); if (L.some(function (x) { return !w.m[x]; })) throw Error(); }); });
  }
  function exporta() { if (!pode()) return null; var v = tudo(), o = {}; Object.keys(v.m).forEach(function (m) { if (MES.test(m) && Object.keys(v.m[m].d).length) o[m] = v.m[m].d; }); return Object.keys(o).length ? { nome: v.cfg.nome || '', meses: o } : null; }
  /* Restaurar só preenche dia vazio: nunca troca horário que já está aqui. Lê a nuvem antes, senão um dia ainda não baixado pareceria vazio. */
  function importa(p) {
    if (!pode() || !p || typeof p.meses !== 'object' || !p.meses) return Promise.resolve(0); var L = Object.keys(p.meses).filter(function (m) { return MES.test(m); });
    return Promise.all(L.map(function (m) { return le(m, true); })).then(function () {
      var v = tudo(), n = 0; L.forEach(function (m) { var M = mesDe(v, m), D = dias({ dias: p.meses[m] }); Object.keys(D).forEach(function (k) { if (vazio(M.d[k]) && !vazio(D[k])) { M.d[k] = D[k]; M.x = 1; n++; } }); if (M.x && (!v.cfg.desde || m < v.cfg.desde)) { v.cfg.desde = m; mudouCfg(v, 'desde'); } });
      if (n && guarda(v)) { agenda(); pintaTela(); } return n;
    });
  }
  DOC.addEventListener('change', function (e) {
    var t = e.target; if (!t.closest || !t.closest('#pt-tela')) return;
    if (t.dataset.k) muda(t.dataset.k, t.value); else if (t.id === 'pt-cm' || t.id === 'pt-ca') calend($('pt-ca').value + '-' + $('pt-cm').value); else if (t.id === 'pt-folga') { var d = diaDe(sel); d.f = t.checked ? 1 : 0; poe(sel, d); pintaDia(); pintaPartes(); }
    else if (t.id === 'pt-pdf') { pdfs = pdfs.concat([].slice.call(t.files).map(function (f) { return { f: f }; })).slice(0, 10); pintaEnv(); }
    else if (t.id === 'pt-doc') { docs = docs.concat([].slice.call(t.files).map(function (f) { return { f: f }; })).slice(0, 10); pintaEnv(); }
  });
  DOC.addEventListener('input', function (e) { if (e.target.id === 'pt-txt') { var n = ed[sel] == null; ed[sel] = e.target.value; if (n) { var r = e.target.parentNode.querySelector('.row'); r.insertAdjacentHTML('beforeend', '<button onclick="VOPSPonto.refaz()">Refazer o texto</button>'); } } });
  root.addEventListener('online', function () { if (pode()) sobe(); });
  DOC.addEventListener('visibilitychange', function () { if (!pode()) return; if (DOC.hidden) sobe(); else if ($('pt-tela')) le(sel.slice(0, 7)).then(function (m) { if (m) pintaTela(); }); });
  return Object.assign(puro, { pode: pode, pinta: pinta, abre: abre, abreDia: abreDia, calend: calend, calMes: calMes, vai: vai, menu: menu, fechaMenu: fechaMenu, bate: bate, mais: mais, tira: tira, copia: copiaTxt, copiaMes: copiaMes, pdfLido: pdfLido, confirmado: confirmado, refaz: refaz, salvaCfg: salvaCfg, teste: teste, pede: pede, sobe: sobe, exporta: exporta, importa: importa, dia: diaDe, folhaCfg: folhaCfg, garante: garante, falta: falta, aberto: function () { return sel; } });
});
