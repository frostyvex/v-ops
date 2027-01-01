/* V-OPS 4.37.0 · Aeroportos, METAR/TAF (REDEMET) e NOTAM (AISWEB).
   As chaves ficam no aparelho e na área da própria pessoa na nuvem (meta/senhas), nunca no repositório. Sem chave, dá para colar o METAR/TAF à mão.
   METAR e TAF nunca dizem se o aeroporto está aberto. Sem NOTAM de fechamento o estado é "Indeterminado", não "Aberto". */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.VOPSAero = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var K_KEYS = 'vops_aero_keys', K_CACHE = 'vops_aero_cache_v1', K_SEL = 'vops_aero_sel', K_EXTRA = 'vops_aero_extra';
  var CACHE_MS = 10 * 60000, VELHO_MIN = 90;
  var BASES = [
    { icao: 'SBJR', nome: 'Aerojac', full: 'Aeroporto de Jacarepaguá', cid: 'Jacarepaguá', off: 'jacarepagua' },
    { icao: 'SBMI', nome: 'Maricá', full: 'Aeroporto de Maricá', cid: 'Maricá', off: 'marica' },
    { icao: 'SBCB', nome: 'Cabo Frio', full: 'Aeroporto de Cabo Frio', cid: 'Cabo Frio', off: 'cabo-frio' },
    { icao: 'SBME', nome: 'Macaé', full: 'Aeroporto de Macaé', cid: 'Macaé', off: 'macae' },
    { icao: 'SBFS', nome: 'Farol de São Tomé', full: 'Heliporto do Farol de São Tomé', cid: 'São Tomé', off: 'sao-tome', alias: ['SBST'] },
    { icao: 'SBVT', nome: 'Vitória', full: 'Aeroporto de Vitória', cid: 'Vitória', off: 'vitoria' }
  ];
  function p2(n) { return String(n).padStart(2, '0'); }
  function ls() { return root && root.localStorage; }
  function jget(k, d) { try { var v = JSON.parse(ls().getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { ls().setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function bases() { var x = jget(K_EXTRA, []); return BASES.concat((Array.isArray(x) ? x : []).filter(function (b) { return b && /^S[A-Z]{3}$/.test(b.icao); }).map(function (b) { return { icao: b.icao, nome: String(b.nome || b.icao), full: String(b.nome || b.icao), cid: '', off: '', extra: true }; })); }
  function base(icao) { return bases().filter(function (b) { return b.icao === icao || (b.alias || []).indexOf(icao) >= 0; })[0] || null; }
  function atual() { var s = ''; try { s = ls().getItem(K_SEL) || ''; } catch (e) {} if (base(s)) return base(s); try { s = root.VOPSPreposto.perfil().base || ''; } catch (e) { s = ''; } return base(s) || BASES[0]; }
  function escolher(icao) { if (!base(icao)) return false; try { ls().setItem(K_SEL, icao); } catch (e) { return false; } return true; }
  function incluir(icao, nome) {
    icao = String(icao || '').trim().toUpperCase();
    if (!/^S[A-Z]{3}$/.test(icao)) return { ok: false, erro: 'Use o código ICAO com 4 letras, por exemplo SBSV.' };
    if (base(icao)) return { ok: true, icao: icao };
    var x = jget(K_EXTRA, []); x = Array.isArray(x) ? x : []; x.push({ icao: icao, nome: String(nome || icao).trim().slice(0, 40) });
    return jset(K_EXTRA, x) ? { ok: true, icao: icao } : { ok: false, erro: 'Não foi possível salvar neste aparelho.' };
  }

  function dataDe(dd, hh, mm, ref) { /* dia do mês do METAR → data UTC mais próxima da referência */
    var r = new Date(ref || Date.now()), best = null;
    [-1, 0, 1].forEach(function (k) {
      var d = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + k, dd, hh, mm));
      if (d.getUTCDate() !== (hh === 24 ? d.getUTCDate() : dd)) return;
      if (best == null || Math.abs(d - r) < Math.abs(best - r)) best = d;
    });
    return best ? best.getTime() : 0;
  }
  var FEN = { DZ: 'chuvisco', RA: 'chuva', SN: 'neve', GR: 'granizo', GS: 'granizo pequeno', BR: 'névoa úmida', FG: 'nevoeiro', FU: 'fumaça', HZ: 'névoa seca', DU: 'poeira', SA: 'areia', SQ: 'rajada súbita', TS: 'trovoada', FC: 'tromba-d’água ou tornado', VA: 'cinza vulcânica' };
  var QUA = { SH: 'pancada de', TS: 'trovoada com', FZ: 'congelante', MI: 'baixo', BC: 'em bancos', PR: 'parcial', DR: 'rasteira', BL: 'soprada' };
  function fenomeno(t) {
    var m = /^(-|\+|VC|RE)?((?:MI|BC|PR|DR|BL|SH|TS|FZ)?)((?:DZ|RA|SN|GR|GS|BR|FG|FU|HZ|DU|SA|SQ|FC|VA)*)$/.exec(t);
    if (!m || (!m[2] && !m[3])) return '';
    var ps = (m[3].match(/../g) || []).map(function (x) { return FEN[x]; }), q = m[2], s;
    if (q === 'TS' && !ps.length) s = 'trovoada';
    else if (q === 'SH' && !ps.length) s = 'pancadas';
    else if (q === 'TS' || q === 'SH') s = QUA[q] + ' ' + ps.join(' e ');
    else s = ps.join(' e ') + (q ? ' ' + QUA[q] : '');
    return (m[1] === 'RE' ? 'recente: ' : '') + s + (m[1] === '-' ? ' fraca' : m[1] === '+' ? ' forte' : m[1] === 'VC' ? ' nas proximidades' : '');
  }
  function grupos(toks) { /* vento, visibilidade, tempo, nuvens: comum a METAR e TAF */
    var o = { vento: null, vis: null, tempo: [], nuvens: [], cavok: false, teto: null };
    toks.forEach(function (t) {
      var m;
      if ((m = /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT$/.exec(t))) { o.vento = { dir: m[1] === 'VRB' ? 'variável' : +m[1], kt: +m[2], raj: m[3] ? +m[3] : null }; return; }
      if (t === 'CAVOK') { o.cavok = true; o.vis = 10000; return; }
      if (o.vis == null && /^\d{4}$/.test(t)) { o.vis = t === '9999' ? 10000 : +t; return; }
      if ((m = /^(FEW|SCT|BKN|OVC|VV)(\d{3})(CB|TCU)?$/.exec(t))) {
        var pes = +m[2] * 100; o.nuvens.push({ q: m[1], pes: pes, tipo: m[3] || '' });
        if (['BKN', 'OVC', 'VV'].indexOf(m[1]) >= 0 && (o.teto == null || pes < o.teto)) o.teto = pes; return;
      }
      if (/^(NSC|SKC|CLR|NCD|NSW)$/.test(t)) return;
      var f = fenomeno(t); if (f) o.tempo.push(f);
    });
    return o;
  }
  function metar(txt, ref) {
    var s = String(txt || '').replace(/\s+/g, ' ').trim().toUpperCase().replace(/=\s*$/, '');
    var m = /(?:\b(METAR|SPECI)\s+)?(?:COR\s+)?\b([A-Z]{4})\s+(\d{2})(\d{2})(\d{2})Z\b(.*)$/.exec(s);
    if (!m || +m[3] > 31 || +m[4] > 23 || +m[5] > 59) return null;
    var corpo = m[6].split(/\b(?:RMK|TEMPO|BECMG|NOSIG)\b/)[0].trim(), toks = corpo.split(' ').filter(Boolean);
    var o = grupos(toks); o.tipo = m[1] || 'METAR'; o.icao = m[2]; o.ts = dataDe(+m[3], +m[4], +m[5], ref); o.raw = s; o.auto = toks.indexOf('AUTO') >= 0;
    toks.forEach(function (t) {
      var x;
      if ((x = /^(M?\d{2})\/(M?\d{2})$/.exec(t))) { o.temp = +x[1].replace('M', '-'); o.orv = +x[2].replace('M', '-'); }
      if ((x = /^Q(\d{4})$/.exec(t))) o.qnh = +x[1];
    });
    if (o.temp != null) { var a = 17.625, b = 243.04, g = function (v) { return Math.exp(a * v / (b + v)); }; o.umid = Math.round(100 * g(o.orv) / g(o.temp)); }
    return o;
  }
  function taf(txt, ref) {
    var s = String(txt || '').replace(/\s+/g, ' ').trim().toUpperCase().replace(/=\s*$/, '');
    var m = /\bTAF\s+(?:(?:AMD|COR)\s+)?([A-Z]{4})\s+(\d{2})(\d{2})(\d{2})Z\s+(\d{2})(\d{2})\/(\d{2})(\d{2})\b(.*)$/.exec(s);
    if (!m) return null;
    var o = { icao: m[1], ts: dataDe(+m[2], +m[3], +m[4], ref), de: dataDe(+m[5], +m[6], 0, ref), ate: dataDe(+m[7], +m[8], 0, ref), raw: s, partes: [] };
    var corpo = m[9].split(/\bRMK\b/)[0].replace(/\b(PROB\d{2})\s+TEMPO\b/g, '$1TEMPO');
    corpo.split(/(?=\b(?:BECMG|TEMPO|PROB\d{2}(?:TEMPO)?|FM\d{6})\b)/).forEach(function (p) {
      p = p.trim(); if (!p) return;
      var h = /^(BECMG|TEMPO|PROB(\d{2})(TEMPO)?|FM(\d{2})(\d{2})(\d{2}))\s*/.exec(p), r = grupos(p.split(' '));
      var v = /\b(\d{2})(\d{2})\/(\d{2})(\d{2})\b/.exec(p);
      r.titulo = !h ? 'Previsão principal' : h[1] === 'BECMG' ? 'Mudando para' : h[1] === 'TEMPO' ? 'Por períodos' : h[2] ? 'Probabilidade de ' + h[2] + '%' : 'A partir de';
      r.de = h && h[4] ? dataDe(+h[4], +h[5], +h[6], ref) : v ? dataDe(+v[1], +v[2], 0, ref) : o.de;
      r.ate = v ? dataDe(+v[3], +v[4], 0, ref) : (h ? null : o.ate);
      o.partes.push(r);
    });
    return o;
  }
  function hl(ts) { var d = new Date(ts); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function resumo(o) { /* uma linha em português, só com o que veio na mensagem */
    var a = [];
    if (o.vento) a.push(o.vento.kt === 0 ? 'vento calmo' : 'vento ' + (o.vento.dir === 'variável' ? 'variável' : 'de ' + p2(o.vento.dir).padStart(3, '0') + '°') + ' a ' + o.vento.kt + ' kt' + (o.vento.raj ? ', rajadas de ' + o.vento.raj + ' kt' : ''));
    if (o.cavok) a.push('visibilidade de 10 km ou mais, sem nuvens significativas');
    else if (o.vis != null) a.push('visibilidade ' + (o.vis >= 10000 ? 'de 10 km ou mais' : o.vis >= 5000 ? 'de ' + Math.round(o.vis / 1000) + ' km' : 'de ' + o.vis + ' m'));
    if (o.tempo.length) a.push(o.tempo.join(', '));
    if (o.teto != null) a.push('teto a ' + o.teto + ' pés');
    if (o.nuvens.some(function (n) { return n.tipo === 'CB'; })) a.push('nuvens CB');
    return a.join(' · ');
  }
  function kmh(kt) { return Math.round(kt * 1.852); }
  function velho(o, agora) { return !o || !o.ts || ((agora || Date.now()) - o.ts) / 60000 > VELHO_MIN; }

  /* ---------- NOTAM ---------- */
  function tag(x, n) { var m = new RegExp('<' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n + '>', 'i').exec(x); return m ? m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim() : ''; }
  function dtN(s) { var m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(String(s || '').trim()); return m ? Date.UTC(2000 + +m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; }
  function notams(xml) {
    var corpo = (/<notam\s+total=[^>]*>([\s\S]*)<\/notam>/i.exec(String(xml || '')) || [])[1], out = [];
    (String(corpo == null ? xml : corpo).match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || []).forEach(function (x) {
      var c = tag(x, 'c'), o = { n: tag(x, 'n'), loc: tag(x, 'loc') || tag(x, 'icaoairport_id'), cod: tag(x, 'cod'), tp: tag(x, 'tp'), ref: tag(x, 'ref'), de: dtN(tag(x, 'b')), ate: /^PERM/i.test(c) ? Infinity : dtN(c), est: /EST/i.test(c), hor: tag(x, 'd'), e: tag(x, 'e') };
      if (o.e) out.push(o);
    });
    return out;
  }
  function vigente(n, t) { return n.tp !== 'C' && n.de != null && n.de <= t && (n.ate == null ? false : n.est || n.ate >= t); }
  /* Só NOTAM do próprio aeródromo e em vigor muda o estado. O resto é "Indeterminado". */
  function estado(lista, icao, t) {
    t = t || Date.now();
    var r = { k: 'indet', txt: 'Indeterminado', motivo: 'Não há confirmação oficial de aeroporto aberto ou fechado.' };
    var a = (lista || []).filter(function (n) { return n.loc === icao && vigente(n, t); });
    var canc = {}; (lista || []).forEach(function (n) { if (n.tp === 'C' || n.tp === 'R') canc[n.ref] = 1; });
    a = a.filter(function (n) { return !canc[n.n]; });
    var f = a.filter(function (n) { return /\bA(?:D|ERODROME|ERODROMO|ERÓDROMO)\s+(?:FECHADO|CLSD|CLOSED|INTERDITADO)\b/i.test(n.e); })[0];
    if (f && f.hor) return { k: 'restr', txt: 'Fechamento em horários definidos', motivo: 'NOTAM ' + f.n + ' · horários: ' + f.hor, notam: f };
    if (f && /\b(EXC|EXCETO|EXCEPT)\b/i.test(f.e)) return { k: 'restr', txt: 'Fechado com exceções', motivo: 'NOTAM ' + f.n, notam: f };
    if (f) return { k: 'fech', txt: 'Fechado', motivo: 'NOTAM ' + f.n + ' em vigor.', notam: f };
    var q = a.filter(function (n) { return /\b(RWY|PISTA|AD|HELIPONTO|FATO)\b[^.]{0,60}\b(CLSD|FECHAD[AO]|INTERDITAD[AO]|RESTRIT[AO]|LTD|LIMITED)\b/i.test(n.e); })[0];
    if (q) return { k: 'restr', txt: 'Restrito', motivo: 'NOTAM ' + q.n + ' em vigor.', notam: q };
    return r;
  }

  /* ---------- chaves e consulta ---------- */
  function chaves() { var o = jget(K_KEYS, {}); return { redemet: String(o.redemet || ''), aisKey: String(o.aisKey || ''), aisPass: String(o.aisPass || '') }; }
  function salvarChaves(o) { var a = chaves(); ['redemet', 'aisKey', 'aisPass'].forEach(function (k) { if (o[k] != null) a[k] = String(o[k]).trim(); }); return jset(K_KEYS, a); }
  function erro(st) {
    if (st === 401 || st === 403) return 'A chave não foi aceita. Confira em Configurações.';
    if (st === 429) return 'Limite de consultas atingido. Tente mais tarde.';
    return st ? 'A fonte respondeu com erro (' + st + ').' : 'Sem resposta da fonte. Confira a internet.';
  }
  function buscar(url, json) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ctl && setTimeout(function () { ctl.abort(); }, 12000);
    return root.fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl ? ctl.signal : undefined }).then(function (r) {
      if (!r.ok) throw { st: r.status };
      return json ? r.json() : r.text();
    }).then(function (v) { clearTimeout(t); return v; }, function (e) { clearTimeout(t); throw e && e.st ? e : { st: 0 }; });
  }
  function msgs(j) { var d = j && j.data; d = d && Array.isArray(d.data) ? d.data : Array.isArray(d) ? d : []; return d.map(function (x) { return String(x && x.mens || ''); }).filter(Boolean); }
  function hz(t) { var d = new Date(t); return d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + p2(d.getUTCHours()); }
  function dados(icao) { var c = jget(K_CACHE, {}); return c && c[icao] || {}; }
  function guardar(icao, x) { var c = jget(K_CACHE, {}); c = c && typeof c === 'object' ? c : {}; c[icao] = Object.assign({}, c[icao], x); return jset(K_CACHE, c); }
  function recente(lista, ler, icao, agora) { return lista.map(function (m) { return { m: m, o: ler(m, agora) }; }).filter(function (x) { return x.o && x.o.icao === icao; }).sort(function (a, b) { return b.o.ts - a.o.ts; })[0]; }
  function atualizar(icao, forcar) {
    var k = chaves(), c = dados(icao), agora = Date.now(), jobs = [];
    if (k.redemet && (forcar || !c.metTs || agora - c.metTs > CACHE_MS)) {
      var R = 'https://api-redemet.decea.mil.br/mensagens/', q = '?api_key=' + encodeURIComponent(k.redemet);
      jobs.push(buscar(R + 'metar/' + icao + q + '&data_ini=' + hz(agora - 3 * 36e5) + '&data_fim=' + hz(agora), true).then(function (j) {
        var x = recente(msgs(j), metar, icao, agora); guardar(icao, x ? { metar: x.m, metSrc: 'REDEMET', metTs: agora, metErr: '' } : { metTs: agora, metErr: 'A REDEMET não tem METAR recente deste aeroporto.' });
      }, function (e) { guardar(icao, { metErr: erro(e.st) }); }));
      jobs.push(buscar(R + 'taf/' + icao + q + '&data_ini=' + hz(agora - 12 * 36e5) + '&data_fim=' + hz(agora), true).then(function (j) {
        var x = recente(msgs(j), taf, icao, agora); if (x) guardar(icao, { taf: x.m, tafSrc: 'REDEMET', tafTs: agora });
      }, function () {}));
    }
    if (k.aisKey && k.aisPass && (forcar || !c.notTs || agora - c.notTs > CACHE_MS)) {
      jobs.push(buscar('https://api.decea.mil.br/aisweb/?apiKey=' + encodeURIComponent(k.aisKey) + '&apiPass=' + encodeURIComponent(k.aisPass) + '&area=notam&icaocode=' + icao, false).then(function (x) {
        if (!/<aisweb|<notam/i.test(x)) throw { st: 403 };
        guardar(icao, { notams: notams(x).map(function (n) { if (n.ate === Infinity) n.ate = 4102444800000; return n; }), notTs: agora, notErr: '' });
      }).catch(function (e) { guardar(icao, { notErr: erro(e && e.st) }); }));
    }
    return Promise.all(jobs).then(function () { return jobs.length > 0; });
  }
  function colar(icao, texto) { /* aceita METAR/SPECI e TAF juntos; recusa mensagem de outro aeródromo */
    var agora = Date.now(), t = String(texto || '').trim(), n = 0, outro = '';
    t.split(/=|(?=\b(?:METAR|SPECI|TAF)\b)/).forEach(function (s) {
      s = s.trim(); if (!s) return;
      var f = /^TAF\b/i.test(s) ? taf(s, agora) : metar(s, agora); if (!f) return;
      if (f.icao !== icao) { outro = f.icao; return; }
      guardar(icao, f.partes ? { taf: s, tafSrc: 'colado', tafTs: agora } : { metar: s, metSrc: 'colado', metTs: agora, metErr: '' }); n++;
    });
    if (n) return { ok: true, n: n };
    return { ok: false, erro: outro ? 'Essa mensagem é de ' + outro + ', não de ' + icao + '.' : 'Não reconheci um METAR ou TAF nesse texto.' };
  }
  return { BASES: BASES, bases: bases, base: base, atual: atual, escolher: escolher, incluir: incluir, metar: metar, taf: taf, resumo: resumo, notams: notams, vigente: vigente, estado: estado, velho: velho, kmh: kmh, hl: hl, chaves: chaves, salvarChaves: salvarChaves, dados: dados, atualizar: atualizar, colar: colar, erro: erro };
});
