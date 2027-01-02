/* V-OPS 4.37.0 · Programação do aeroporto (lista de voos do dia).
   Não busca nada na internet: o Offvoos não libera leitura por outro site e o uso em produção depende de autorização.
   A pessoa copia a página do aeroporto e cola aqui. Tudo fica só neste aparelho (chave fora do prefixo loc6, que sincroniza). */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.VOPSProgramacao = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var KEY = 'vops_prog_v1', DIAS = 7;

  /* Código do ativo na programação → unidade do V-OPS. */
  var ATIVO = { FSME: 'MV15', FPNT: 'MV18', FPCS: 'MV20', FPAR: 'MV22', FPSP: 'MV23', FPMA: 'MV24', FPIT: 'MV26', FPCA: 'MV27', FPCG: 'MV29', FPCR: 'MV30', FPGU: 'MV31', FPAB: 'MV32', FPAG: 'MV33', FPIB: 'FPIB', FPMR: 'FPMR', FPPA: 'FPPA', FPSA: 'FPSA' };
  var MODEC = ['BAC', 'MV15', 'MV18', 'MV20', 'MV22', 'MV23', 'MV24', 'MV26', 'MV27', 'MV29', 'MV30', 'MV31', 'MV32', 'MV33', 'TEMIS'];
  var SBM = ['FPIB', 'FPMR', 'FPPA', 'FPSA'];
  /* Nomes usados pelo Offvoos (guia "Status do voo offshore"). As etapas de briefing e embarque viram uma só. */
  var SIT = {
    PREVISTO: 'previsto', PROGRAMADO: 'previsto', CONFIRMADO: 'previsto', AGENDADO: 'previsto', PENDENTE: 'previsto',
    'CHECK-IN': 'checkin', 'CHECK-IN ABERTO': 'checkin', 'CHECK-IN CONCLUIDO': 'ckfim', 'CHECK-IN ENCERRADO': 'ckfim',
    'ESPERANDO EMBARQUE': 'embarque', 'ESPERANDO BRIEFING': 'embarque', 'EM BRIEFING': 'embarque', EMBARCANDO: 'embarque', EMBARQUE: 'embarque',
    ACIONAMENTO: 'acionamento', DECOLAGEM: 'voando', 'EM VOO': 'voando', POUSO: 'pousou', TRANSFERIDO: 'transferido', CANCELADO: 'cancelado', ANEXADO: 'anexado', INTERROMPIDO: 'interrompido', ATRASADO: 'atrasado'
  };
  var SITTXT = { previsto: 'Previsto', checkin: 'Check-in aberto', ckfim: 'Check-in concluído', embarque: 'Embarque', acionamento: 'Acionamento', voando: 'Em voo', pousou: 'Pousou', transferido: 'Transferido', cancelado: 'Cancelado', anexado: 'Anexado', interrompido: 'Interrompido', atrasado: 'Atrasado' };
  var FORA = ['transferido', 'cancelado', 'anexado'];

  function semAcento(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim(); }
  function p2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function br(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function brIso(s) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  function min(h) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(h || '').trim()); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; }

  /* Unidade do V-OPS a partir do código e do nome; '' quando não há correspondência conhecida. */
  function unidade(codigo, nome) {
    var c = semAcento(codigo), n = semAcento(nome);
    if (ATIVO[c]) return ATIVO[c];
    if (MODEC.indexOf(c) >= 0 || SBM.indexOf(c) >= 0) return c;
    var mv = /\bMV-?(\d{2})\b/.exec(c + ' ' + n);
    if (mv && MODEC.indexOf('MV' + mv[1]) >= 0) return 'MV' + mv[1];
    if (/BACALHAU/.test(c + ' ' + n)) return 'BAC';
    if (/\bTEMIS\b/.test(c + ' ' + n)) return 'TEMIS';
    return '';
  }
  function grupo(un) { return MODEC.indexOf(un) >= 0 ? 'MODEC' : SBM.indexOf(un) >= 0 ? 'SBM' : 'Outros'; }
  /* Voo com mais de um destino: vale o primeiro MODEC; sem MODEC, o primeiro SBM. */
  function unidadeDoVoo(dests) {
    var us = (dests || []).map(function (d) { return unidade(d.c, d.n); }).filter(Boolean);
    return us.filter(function (u) { return grupo(u) === 'MODEC'; })[0] || us[0] || '';
  }

  /* Lê o texto copiado da página de um aeroporto do Offvoos. Não completa o que faltar. */
  function parseOffvoos(texto) {
    var L = String(texto || '').replace(/\r/g, '').split(/[\n\t]/).map(function (s) { return s.replace(/\u00a0/g, ' ').trim(); }).filter(Boolean);
    var out = { base: '', date: '', flights: [], ignorados: 0, translados: 0 }, i, k;
    for (i = 0; i < L.length; i++) {
      var pb = /PARTINDO DE (SB[A-Z]{2})\b/i.exec(L[i]);
      if (pb && !out.base) out.base = pb[1].toUpperCase();
      if (!out.date && /^\d{2}\/\d{2}\/\d{4}$/.test(L[i])) out.date = brIso(L[i]);
    }
    var at = [];
    L.forEach(function (s, n) { if (/^#\d{4,}(?:\s|$)/.test(s)) at.push(n); });
    function inicio(n) { /* volta do número até a hora publicada */
      var a = n - 1; if (a >= 0 && /^✓\s*\d{1,2}:\d{2}$/.test(L[a])) a--;
      return a >= 0 && /^\d{1,2}:\d{2}$/.test(L[a]) ? a : -1;
    }
    at.forEach(function (n, x) {
      var a = inicio(n);
      if (a < 0) { out.ignorados++; return; }
      var prox = x + 1 < at.length ? inicio(at[x + 1]) : -1, fim = prox > n ? prox : (x + 1 < at.length ? at[x + 1] : Math.min(L.length, n + 24));
      var v = { num: /^#(\d+)/.exec(L[n])[1], etd: hora(L[a]), dep: '', prefix: '', model: '', cia: '', dests: [], sit: 'previsto', pouso: '', pousoPrev: '' };
      if (n - a === 2) v.dep = hora(L[a + 1].replace(/^✓\s*/, ''));
      var fase = 0, translado = false;
      for (k = n + 1; k < fim; k++) {
        var s = L[k];
        if (fase === 0) {
          if (/^P[A-Z]-[A-Z]{3}$/.test(s)) v.prefix = s;
          else if (/→\s*$/.test(s)) { v.de = s.replace(/\s*→\s*$/, ''); fase = 1; }
          else if (/→.*mudan[çc]a de base/i.test(s)) { translado = true; break; }   /* só a aeronave muda de aeroporto: não leva passageiros */
          else if (/^✈/.test(s)) continue;
          else if (!v.model) v.model = s;
          else if (!v.cia) v.cia = s;
          continue;
        }
        if (fase === 1) {
          var st = SIT[semAcento(s)];
          if (st) { v.sit = st; fase = 2; continue; }
          if (/^PATROCINAD/i.test(s) || /^COMO FUNCIONA/i.test(s)) break;
          if (/^·/.test(s)) { if (v.dests.length) v.dests[v.dests.length - 1].n = s.replace(/^·\s*/, ''); continue; }
          if (/^[A-Z0-9][A-Z0-9-]{1,8}$/.test(s) && v.dests.length < 6) v.dests.push({ c: s, n: '' });
          continue;
        }
        var h = /^(~?)(\d{1,2}:\d{2})$/.exec(s);
        if (h && v.sit === 'pousou') v[h[1] ? 'pousoPrev' : 'pouso'] = hora(h[2]);
        break;
      }
      if (v.sit === 'previsto' && v.dep) v.sit = 'voando';
      if (translado) { out.translados++; return; }
      if (!v.etd || !v.dests.length) { out.ignorados++; return; }
      v.unit = unidadeDoVoo(v.dests);
      out.flights.push(v);
    });
    return out;
  }
  function hora(s) { var m = min(s); return m == null ? '' : p2(Math.floor(m / 60)) + ':' + p2(m % 60); }

  /* Separa os voos pelo aeroporto escrito em cada um ("Maricá → "). A página "todos os voos" traz onze aeroportos juntos.
     Sem origem no voo, vale o aeroporto do título da página; sem nenhum dos dois, fica em semBase e a tela pergunta. */
  function porBase(r) {
    var o = { bases: {}, semBase: [], outros: {} };
    r.flights.forEach(function (v) {
      var x = Object.assign({}, v), de = x.de || '', b = de ? basePt(de, 1) : r.base; delete x.de;
      if (b) (o.bases[b] = o.bases[b] || []).push(x); else if (de) o.outros[de] = (o.outros[de] || 0) + 1; else o.semBase.push(x);
    });
    return o;
  }

  /* Lista já separada em campos, vinda do script da conta Google (apps-script-offvoos.gs). Agrupa por dia. */
  function doServidor(voos) {
    var dias = {};
    (Array.isArray(voos) ? voos : []).slice(0, 400).forEach(function (x) {
      if (!x || !/^\d{4,}$/.test(x.n || '') || !/^\d{4}-\d{2}-\d{2}$/.test(x.dia || '') || !hora(x.h)) return;
      var t = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); }, h = /^(~?)(\d{1,2}:\d{2})$/.exec(t(x.t, 9)), sit = SIT[semAcento(x.st)];
      var v = { num: x.n, etd: hora(x.h), dep: hora(x.dep), prefix: /^P[A-Z]-[A-Z]{3}$/.test(x.ac || '') ? x.ac : '', model: t(x.mod, 20), cia: t(x.cia, 40), dests: (Array.isArray(x.d) ? x.d : []).slice(0, 6).filter(function (d) { return Array.isArray(d) && d[0]; }).map(function (d) { return { c: t(d[0], 16), n: t(d[1], 60) }; }), sit: sit || (x.dep ? 'voando' : 'previsto'), pouso: '', pousoPrev: '' };
      if (!v.dests.length) return;
      if (h && v.sit === 'pousou') v[h[1] ? 'pousoPrev' : 'pouso'] = hora(h[2]);
      if (v.sit === 'previsto' && v.dep) v.sit = 'voando';
      v.unit = unidadeDoVoo(v.dests); (dias[x.dia] = dias[x.dia] || []).push(v);
    });
    return dias;
  }

  /* Leitura que veio de outra pessoa da equipe pela nuvem: só passam campos conhecidos e no formato certo. */
  function daEquipe(txt) {
    var L; try { L = JSON.parse(txt); } catch (e) { return []; }
    var t = function (v, n) { return typeof v === 'string' ? v.trim().slice(0, n) : ''; };
    return (Array.isArray(L) ? L : []).slice(0, 400).map(function (x) {
      if (!x || typeof x !== 'object' || !hora(t(x.etd, 5))) return null;
      var v = { num: /^\d{4,14}$/.test(x.num || '') ? String(x.num) : '', etd: hora(t(x.etd, 5)), dep: hora(t(x.dep, 5)), prefix: /^P[A-Z]-[A-Z]{3}$/.test(x.prefix || '') ? x.prefix : '', model: t(x.model, 20), cia: t(x.cia, 40),
        dests: (Array.isArray(x.dests) ? x.dests : []).slice(0, 6).map(function (d) { return { c: t(d && d.c, 16), n: t(d && d.n, 60) }; }).filter(function (d) { return d.c; }),
        sit: Object.prototype.hasOwnProperty.call(SITTXT, x.sit) ? x.sit : 'previsto', pouso: hora(t(x.pouso, 5)), pousoPrev: hora(t(x.pousoPrev, 5)) };
      v.unit = unidadeDoVoo(v.dests); return v.dests.length ? v : null;
    }).filter(Boolean);
  }

  /* O que mudou em UM voo entre duas leituras. n = nível: r (grave), y (atenção), g (andamento). */
  function mudancas(a, b, la, lb) {
    var o = [], add = function (n, t) { o.push({ n: n, t: t }); };
    if (!a || !b) return o;
    if (a.etd !== b.etd) add('y', 'Horário de saída mudou: ' + a.etd + ' → ' + b.etd + '.');
    if (a.prefix !== b.prefix && b.prefix) add('y', 'Aeronave mudou: ' + (a.prefix || 'sem prefixo') + ' → ' + b.prefix + '.');
    if (a.sit !== b.sit) {
      var T = { checkin: ['g', 'Check-in aberto.'], ckfim: ['g', 'Check-in concluído.'], embarque: ['g', 'Passageiros em embarque.'], acionamento: ['g', 'Aeronave acionada.'], voando: ['g', 'Decolou' + (b.dep ? ' às ' + b.dep : '') + '.'], pousou: ['g', 'Pousou de volta' + (b.pouso || b.pousoPrev ? ' às ' + (b.pouso ? '' : '~') + (b.pouso || b.pousoPrev) : '') + '.'], atrasado: ['y', 'Voo atrasado.'], transferido: ['r', 'Voo transferido: não sai mais hoje. Volta em outro dia, com outro número.'], cancelado: ['r', 'Voo cancelado.'], anexado: ['r', 'Voo anexado: passageiros remanejados para outros voos do dia.'], interrompido: ['r', 'Voo interrompido: a aeronave voltou antes de completar.'], previsto: ['y', 'Voltou para Previsto.'] }[b.sit];
      if (T) add(T[0], T[1]);
    }
    if (FORA.indexOf(b.sit) < 0 && ['voando', 'pousou', 'interrompido'].indexOf(b.sit) < 0) {
      var x = anterior(a, la), y = anterior(b, lb);
      if (x && y && x.voo.num === y.voo.num && x.voo.sit !== y.voo.sit) {
        if (y.voo.sit === 'pousou') { var s = aeronave(b, lb, null); add(s.k === 'risco' || s.k === 'apertado' ? 'y' : 'g', 'A aeronave ' + b.prefix + ' voltou do voo anterior' + (y.hora ? ' às ' + (y.estimado ? '~' : '') + y.hora : '') + '.' + (s.pronta ? ' Pronta entre ' + s.pronta.replace(' a ', ' e ') + '.' : '')); }
        else if (y.voo.sit === 'voando') add('g', 'A aeronave ' + b.prefix + ' decolou para o voo anterior ao seu.');
      }
    }
    return o;
  }

  /* ───────── Painel de voos da Petrobras: complemento, colado pela pessoa. Nunca troca nada do Offvoos. ─────────
     O texto copiado não traz o prefixo da aeronave nem o motivo da transferência. */
  var KEY_PT = 'vops_ptbr_v1';
  var AEROP = [['JACAREPAGUA', 'SBJR'], ['MARICA', 'SBMI'], ['CABO FRIO', 'SBCB'], ['MACAE', 'SBME'], ['SAO TOME', 'SBFS'], ['FAROL DE SAO TOME', 'SBFS'], ['VITORIA', 'SBVT']];
  var AEROP_MAIS = [['ARACAJU', 'SBAR'], ['FORTALEZA', 'SBFZ'], ['SALVADOR', 'SBSV'], ['MACAPA', 'SBMQ'], ['OIAPOQUE', 'SBOI']];   /* só no Offvoos */
  function basePt(s, mais) { var n = semAcento(s); return ((mais ? AEROP.concat(AEROP_MAIS) : AEROP).filter(function (a) { return n === a[0] || n.indexOf(a[0] + ' ') === 0 || n.indexOf(a[0] + '-') === 0; })[0] || [])[1] || ''; }
  function parsePetrobras(texto) {
    var L = String(texto || '').replace(/\r/g, '').split(/[\n\t]/).map(function (s) { return s.replace(/\u00a0/g, ' ').trim(); }).filter(Boolean), at = [], out = { ts: 0, bases: {}, total: 0, lidos: 0, fora: 0, ignorados: 0 };
    var DH = /^(\d{2}\/\d{2}\/\d{4}) (\d{2}:\d{2})(?::\d{2})?$/;
    L.forEach(function (s, i) {
      if (DH.test(s)) at.push(i);
      var u = /ltima informa.*?(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/i.exec(s); if (u) out.ts = new Date(+u[3], u[2] - 1, +u[1], +u[4], +u[5]).getTime();
    });
    at.forEach(function (a, x) {
      var m = DH.exec(L[a]), R = L.slice(a + 1, x + 1 < at.length ? at[x + 1] : a + 9), n = -1, s = -1; out.total++;
      R.forEach(function (t, i) { if (n < 0 && i > 0 && /^\d{6,14}$/.test(t)) n = i; else if (n >= 0 && s < 0 && i > n && SIT[semAcento(t)]) s = i; });
      if (n > 0 && s < 0) R.slice(n + 1, n + 3).forEach(function (t, i) { if (/\d/.test(t) && R[n + i + 2] && /^[^\d]{3,40}$/.test(R[n + i + 2])) s = n + i + 2; });   /* situação que o V-OPS não conhece: vem logo depois do modelo */
      var dia = brIso(m[1]), etd = hora(m[2]);
      if (n < 1 || !dia || !etd || s < 0) { out.ignorados++; return; }
      var b = basePt(R[0]); if (!b) { out.fora++; return; }
      var meio = R.slice(n + 1, s), v = { num: R[n], etd: etd, dep: '', prefix: '', model: '', cia: '', dests: R.slice(1, n).join(' / ').split(/\s*\/\s*/).filter(Boolean).slice(0, 6).map(function (c) { return { c: c.slice(0, 16), n: '' }; }), sit: SIT[semAcento(R[s])] || 'previsto', pouso: '', pousoPrev: '' };
      if (!SIT[semAcento(R[s])]) v.sitPt = R[s].slice(0, 40);
      meio.forEach(function (t) { if (/\d/.test(t)) v.model = t.slice(0, 20); else if (!v.cia) v.cia = t.slice(0, 40); });
      if (!v.dests.length) { out.ignorados++; return; }
      v.unit = unidadeDoVoo(v.dests); out.lidos++;
      var B = out.bases[b] = out.bases[b] || {}; (B[dia] = B[dia] || []).push(v);
    });
    return out;
  }
  function tudoPt() { try { var o = JSON.parse(store().getItem(KEY_PT) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function lerPt(base, dia) { var o = tudoPt()[base + '|' + dia]; return o && Array.isArray(o.flights) ? o : null; }
  function gravarPt(r) {
    var o = tudoPt(), lim = new Date(); lim.setDate(lim.getDate() - DIAS); lim = iso(lim);
    Object.keys(o).forEach(function (k) { if (k.split('|')[1] < lim) delete o[k]; });
    Object.keys(r.bases).forEach(function (b) { Object.keys(r.bases[b]).forEach(function (d) { o[b + '|' + d] = { ts: r.ts || Date.now(), flights: r.bases[b][d] }; }); });
    try { store().setItem(KEY_PT, JSON.stringify(o)); return true; } catch (e) { return false; }
  }
  /* Tudo que está guardado neste aparelho, em lista corrida, para a busca. O da Petrobras só entra quando o Offvoos não tem o voo. */
  var GV = null;
  function guardados() {
    var a = '', b = ''; try { a = store().getItem(KEY) || ''; b = store().getItem(KEY_PT) || ''; } catch (e) {} if (GV && GV.a === a && GV.b === b) return GV.l;
    var o = tudo(), p = tudoPt(), l = [], poe = function (k, v) { k = k.split('|'); if (v && Array.isArray(v.dests)) l.push({ base: k[0], dia: k[1], v: v }); };
    Object.keys(o).forEach(function (k) { (o[k] && Array.isArray(o[k].flights) ? o[k].flights : []).forEach(function (v) { poe(k, v); }); });
    Object.keys(p).forEach(function (k) {
      var pts = p[k] && Array.isArray(p[k].flights) ? p[k].flights : [], usado = (o[k] && Array.isArray(o[k].flights) ? o[k].flights : []).map(function (v) { return parPt(v, pts); });
      pts.forEach(function (v) { if (usado.indexOf(v) < 0) poe(k, v); });
    });
    GV = { a: a, b: b, l: l }; return l;
  }
  function zeros(n) { return String(n || '').replace(/^0+/, ''); }
  /* Voo do painel que corresponde a um voo do Offvoos: pelo número; sem número em um dos lados, por horário e destino iguais. */
  function parPt(v, pts) {
    return (pts || []).filter(function (p) { return v.num && zeros(p.num) === zeros(v.num); })[0] ||
      (v.num ? null : (pts || []).filter(function (p) { return p.etd === v.etd && p.dests.some(function (d) { return v.dests.some(function (e) { return semAcento(e.c) === semAcento(d.c); }); }); })[0]) || null;
  }
  function cia1(s) { return semAcento(s).split(/[^A-Z]+/)[0]; }
  function mod(s) { return semAcento(s).replace(/[^A-Z0-9]/g, ''); }
  /* O que o painel da Petrobras diz de diferente. Lista vazia = confere. */
  function difPt(v, p) {
    var o = []; if (!v || !p) return o;
    if (p.etd !== v.etd) o.push('saída às ' + p.etd + ' (no Offvoos, ' + v.etd + ')');
    if (p.sitPt) o.push('situação “' + p.sitPt + '” (no Offvoos, ' + SITTXT[v.sit].toLowerCase() + ')');
    else if ((FORA.indexOf(p.sit) >= 0) !== (FORA.indexOf(v.sit) >= 0) || FORA.indexOf(p.sit) >= 0 && p.sit !== v.sit) o.push('situação ' + SITTXT[p.sit].toLowerCase() + ' (no Offvoos, ' + SITTXT[v.sit].toLowerCase() + ')');
    if (p.cia && v.cia && cia1(p.cia) !== cia1(v.cia)) o.push('companhia ' + p.cia + ' (no Offvoos, ' + v.cia + ')');
    if (p.model && v.model && mod(p.model) !== mod(v.model)) o.push('modelo ' + p.model + ' (no Offvoos, ' + v.model + ')');
    if (v.dests.length && !p.dests.some(function (d) { return v.dests.some(function (e) { return semAcento(e.c) === semAcento(d.c); }); }) && !(p.unit && p.unit === v.unit)) o.push('destino ' + p.dests.map(function (d) { return d.c; }).join(' + ') + ' (no Offvoos, ' + v.dests.map(function (d) { return d.c; }).join(' + ') + ')');
    return o;
  }
  /* A aba Chegadas tem o mesmo desenho, com a hora do retorno. Se quase todos os voos em comum saem em outro horário, é ela.
     Voo da Petrobras transferido guarda o número: achar o mesmo número num dia anterior é transferência, não prova nada.
     O contrário conta: à noite, Chegadas mostra os voos de amanhã com a data de hoje. */
  function pareceChegadas(r) {
    var n = 0, longe = 0, X = {}, junta = function (o) { Object.keys(o).forEach(function (k) { (o[k].flights || []).forEach(function (v) { if (v.num) (X[zeros(v.num)] = X[zeros(v.num)] || []).push(k.split('|')[1] + ' ' + v.etd); }); }); };
    junta(tudoPt()); junta(tudo());
    Object.keys(r.bases).forEach(function (b) { Object.keys(r.bases[b]).forEach(function (d) { r.bases[b][d].forEach(function (p) {
      var h = (X[zeros(p.num)] || []).filter(function (q) { return q.slice(0, 10) >= d; }); if (!h.length) return; n++;
      if (h.every(function (q) { return q.slice(0, 10) !== d || Math.abs(min(q.slice(11)) - min(p.etd)) > 60; })) longe++;
    }); }); });
    return n >= 3 && longe / n > 0.7;
  }

  function store() { return root && root.localStorage; }
  function tudo() { try { var o = JSON.parse(store().getItem(KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function ler(base, dia) { var o = tudo()[base + '|' + dia]; return o && Array.isArray(o.flights) ? o : null; }
  function gravar(base, dia, dados) {
    var o = tudo(), lim = new Date(); lim.setDate(lim.getDate() - DIAS); lim = iso(lim);
    Object.keys(o).forEach(function (k) { if (k.split('|')[1] < lim) delete o[k]; });
    o[base + '|' + dia] = dados;
    try { store().setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
  }
  /* Destinos sem unidade do V-OPS que apareceram na programação guardada neste aparelho. */
  function vistos() {
    var o = {}, t = tudo();
    Object.keys(t).forEach(function (k) { (t[k] && Array.isArray(t[k].flights) ? t[k].flights : []).forEach(function (v) { (v.dests || []).forEach(function (d) { var c = semAcento(d && d.c); if (/^[A-Z][A-Z0-9-]{2,7}$/.test(c) && !/^SB[A-Z]{2}$/.test(c) && !unidade(c, d.n)) o[c] = o[c] || String(d.n || '').slice(0, 60); }); }); });
    return Object.keys(o).map(function (c) { return { c: c, n: o[c] }; });
  }
  function apagar(base, dia) { var o = tudo(); delete o[base + '|' + dia]; try { store().setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }

  /* Mesmo voo? Primeiro o número; sem número igual, só data + aeronave + saída idênticas. */
  function mesmo(v, dia, m, orig) {
    if (!m || brIso(m.date) !== dia) return false;
    if (v.num && orig && orig.num) return String(orig.num) === String(v.num);
    var a = /^\d{6,}$/.test(String(m.atend || '').trim()) ? String(m.atend).trim().replace(/^0+/, '') : '';
    if (v.num && a) return a === String(v.num).replace(/^0+/, '');
    return !!(v.prefix && v.etd && m.prefix === v.prefix && m.etd === v.etd);
  }

  /* Links para ver a aeronave em sites de rastreio. Só abre a página deles em outra aba: o V-OPS não lê nada de lá. Sem prefixo válido, não mostra. */
  function radar(prefix, etd, dia, min, id) {
    var p = semAcento(prefix); if (!/^P[A-Z]-[A-Z]{3}$/.test(p)) return '';
    return '<div class="radar"><span>Ver no radar</span>' + [['Flightradar24', 'https://www.flightradar24.com/data/aircraft/' + p.toLowerCase()], ['FlightAware', 'https://www.flightaware.com/live/flight/' + p.replace('-', '')]].map(function (x) {
      return '<a href="' + x[1] + '" target="_blank" rel="noopener noreferrer" aria-label="Ver ' + p + ' no ' + x[0] + ' (abre em outra aba)">' + x[0] + '</a>'; }).join('') + '</div>' + radarCaixa(p, etd, dia, min, id);
  }
  /* Lugar do que o radar sabe deste voo. Quem preenche é o vops-avisos.js; sem chave ou sem script novo, fica vazio. id = voo aberto, para oferecer a decolagem. */
  function radarCaixa(prefix, etd, dia, min, id) {
    var p = semAcento(prefix), h = /^(\d{1,2}):(\d{2})$/.exec(String(etd || '').trim()), d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia || ''); if (!h || !d || !/^P[A-Z]-[A-Z]{3}$/.test(p)) return '';
    return '<div class="radar-cx" hidden data-radar="' + p + '" data-e="' + new Date(+d[1], d[2] - 1, +d[3], +h[1], +h[2]).getTime() + '" data-m="' + (Number(min) || 0) + '"' + (/^[\w-]{1,80}$/.test(id || '') ? ' data-voo="' + id + '"' : '') + '></div>';
  }

  /* Voo anterior da mesma aeronave no dia. O Offvoos marca com "~" o horário estimado: a tela avisa. */
  function anterior(v, lista) {
    if (!v || !v.prefix) return null;
    var t = min(v.etd);
    var a = (lista || []).filter(function (x) { return x !== v && x.prefix === v.prefix && min(x.etd) < t && FORA.indexOf(x.sit) < 0; })
      .sort(function (x, y) { return min(y.etd) - min(x.etd); })[0];
    if (!a) return null;
    return { voo: a, voltou: a.sit === 'pousou', hora: a.pouso || a.pousoPrev, estimado: !a.pouso && !!a.pousoPrev };
  }

  /* Situação da aeronave para o voo escolhido. SOLO = minutos em solo após o pouso (abastecer e inspecionar), regra do Caio. */
  var SOLO = [30, 40];
  function hm(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  function aeronave(v, lista, agora) {
    var a = anterior(v, lista);
    if (!v || !v.prefix) return { k: 'sem', txt: 'Aeronave não informada na programação.' };
    if (!a) return { k: 'livre', txt: 'Nenhum voo anterior desta aeronave na programação do dia.' };
    var r = { voo: a.voo, hora: a.hora, estimado: a.estimado }, etd = min(v.etd), d = a.voo.dests[0] ? a.voo.dests[0].c : '';
    r.ant = a.voo.etd + ' para ' + d;
    if (['voando', 'pousou'].indexOf(v.sit) >= 0) { r.k = 'ok'; r.txt = 'Este voo já decolou.'; return r; }
    if (FORA.indexOf(v.sit) >= 0) { r.k = 'sem'; r.txt = 'Este voo não sai hoje: ' + SITTXT[v.sit].toLowerCase() + '.'; return r; }
    if (a.voltou) {
      if (!a.hora) { r.k = 'voltou'; r.txt = 'Já pousou de volta. A fonte não informou o horário.'; return r; }
      var p = min(a.hora), t0 = p + SOLO[0], t1 = p + SOLO[1];
      r.pronta = hm(t0) + ' a ' + hm(t1); r.atraso = Math.max(0, t1 - etd);
      r.k = t0 > etd ? 'risco' : t1 > etd ? 'apertado' : 'voltou';
      r.txt = 'Já pousou de volta às ' + (a.estimado ? '~' : '') + a.hora + '.';
      return r;
    }
    if (a.voo.sit === 'voando') {
      r.txt = 'Ainda está em outro voo.';
      r.k = agora != null && agora + SOLO[1] > etd ? 'risco' : 'emvoo';
      if (r.k === 'risco') r.atraso = Math.max(0, agora + SOLO[1] - etd);
      return r;
    }
    r.k = agora != null && agora + SOLO[0] > etd ? 'risco' : 'antes'; r.txt = a.voo.sit === 'interrompido' ? 'O voo anterior foi interrompido.' : 'Ainda tem outro voo antes deste.';
    return r;
  }

  /* Junta um manifesto lido agora (n) com um voo que já existe (o). Não apaga nada do que a pessoa já fez:
     check-in, no-show, carros, horários e passageiros adicionados à mão continuam. Diferenças viram avisos. */
  var CAMPOS = [['atend', 'Atendimento'], ['prefix', 'Aeronave'], ['unit', 'Unidade'], ['date', 'Data'], ['etd', 'Saída'], ['cia', 'Cia aérea'], ['eta', 'Chegada'], ['tipo', ''], ['dir', '']];
  function nzz(s) { return semAcento(s).replace(/\s+/g, ' '); }
  function troca(x) { return p2(x.ida.length) + 'x' + p2(x.ret.length); }
  /* De qual aeroporto o voo sai, pelo texto do manifesto: a linha com a hora ("SBMI »» 14:00h"), o começo da rota ou o único aeroporto citado. Na dúvida, ''. */
  function saidaDe(txt) {
    var t = semAcento(txt).replace(/\bSBST\b/g, 'SBFS'), A = AEROP.concat(AEROP_MAIS), ok = {}, nome = A.map(function (a) { return a[0]; }).join('|'), m;
    A.forEach(function (a) { ok[a[1]] = 1; }); var cod = function (x) { return ok[x] ? x : basePt(x, 1); };
    m = new RegExp('\\b(SB[A-Z]{2}|' + nome + ')\\s*»+\\s*\\d{1,2}[:H]\\d{2}').exec(t) || new RegExp('(?:^|\\n|ROUTE|ROTEIRO PREVISTO:?)[ \\t]*(SB[A-Z]{2})\\b[^>\\n]{0,30}>').exec(t);
    if (m && cod(m[1])) return cod(m[1]);
    var v = (t.match(/\bSB[A-Z]{2}\b/g) || []).filter(function (x, i, l) { return ok[x] && l.indexOf(x) === i; });
    return v.length === 1 ? v[0] : '';
  }
  /* Mesmo voo em alguma programação guardada neste aparelho: o aeroporto é o da lista. */
  function baseDoVoo(dia, m, orig) {
    var t = tudo(), b = ''; if (!dia || !m) return '';
    Object.keys(t).some(function (k) { var p = k.split('|'); return p[1] === dia && (t[k] && t[k].flights || []).some(function (v) { return mesmo(v, dia, m, orig) ? (b = p[0]) : false; }); }); return b;
  }
  function juntar(o, n) {
    var r = JSON.parse(JSON.stringify(o)), av = [], add = 0, igual = 0;
    r.ida = r.ida || []; r.ret = r.ret || []; r.man = r.man || JSON.parse(JSON.stringify(n.man));
    /* Manifesto impresso antes do que já está no voo: não muda nada. */
    if (o.mx && n.mx && n.mx < o.mx) { var q = window.VOPSManifestoXml ? window.VOPSManifestoXml.quando : String; r.al = ['Este manifesto é mais antigo (' + q(n.mx) + ') que o que já está no voo (' + q(o.mx) + '). Não mudei nada.']; r.jt = { add: 0, igual: r.ida.length + r.ret.length }; return r; }
    if (n.mx) r.mx = n.mx;
    /* ed = campos que a pessoa escreveu. Valem mais que o manifesto; o que ela escreveu junto com este manifesto (n) vale mais que o antigo. */
    var edO = o.m.ed || {}, edN = n.m.ed || {}, sai = [], novos = [];
    var auto = !r.man.troca || r.man.troca === troca(r);
    CAMPOS.forEach(function (c) {
      var k = c[0], a = String(r.m[k] || ''), b = String(n.m[k] || '');
      if (!b || a === b) return;
      if (k === 'cia' && a && /sugerida/.test(n.m.ciaSrc || '')) return;
      if (k === 'atend' && a.replace(/^0+/, '') === b.replace(/^0+/, '')) return;
      if (a && k === 'tipo' && edO.atend && !edN.atend) return;
      if (a && edO[k] && !edN[k]) { av.push(c[1] + ': você escreveu ' + a + ' e o manifesto diz ' + b + '. Mantive o seu.'); return; }
      r.m[k] = b; if (k === 'cia') r.m.ciaSrc = n.m.ciaSrc;
      if (a && c[1]) av.push(c[1] + ' mudou: ' + a + ' → ' + b + ' (valor do manifesto).' + (k === 'atend' || k === 'date' || k === 'unit' ? ' Confira se é o mesmo voo.' : ''));
    });
    Object.keys(edN).forEach(function (k) { (r.m.ed = r.m.ed || {})[k] = 1; });
    if (n.m.sai && !r.m.saiM) r.m.sai = n.m.sai;   /* aeroporto: o que a pessoa escolheu vale mais que o manifesto */
    ['ida', 'ret'].forEach(function (k) {
      var A = r[k], B = n[k] || [], usado = {}, mapa = {}, L = [];
      if (!B.length) return;
      function acha(f) { for (var i = 0; i < A.length; i++) if (!usado[i] && f(A[i])) return i; return -1; }
      B.forEach(function (p) {
        var i = p.d ? acha(function (x) { return x.d === p.d && nzz(x.nO || x.n).split(' ')[0] === nzz(p.n).split(' ')[0]; }) : -1;
        if (i < 0) i = acha(function (x) { return (nzz(x.nO || x.n) === nzz(p.n) || nzz(x.n) === nzz(p.n)) && !(x.d && p.d && x.d !== p.d); });
        if (i < 0) { L.push(p); add++; novos.push(p.n); return; }
        usado[i] = 1; mapa[i] = L.length; igual++;
        var x = Object.assign({}, p, A[i]); if (!A[i].nO) x.n = p.n; if (p.d) x.d = p.d;
        if (!A[i].e || /não informada/i.test(A[i].e)) x.e = p.e; if (!A[i].c) x.c = p.c;
        /* p.mem: a pessoa editou este passageiro (talvez em outro voo). A edição vale mais que o que este voo trouxe de um manifesto. */
        if (p.mem) ['e', 'c', 't', 'o', 'mem'].forEach(function (f) { if (p[f] !== undefined) x[f] = p[f]; });
        delete x.man; L.push(x);
      });
      A.forEach(function (x, i) {
        if (usado[i]) return;
        /* O XML traz a lista inteira: quem saiu dela e em quem ninguém mexeu sai também. Com check-in, edição ou no-show, fica com aviso. */
        var ns = k === 'ida' && r.man.ns && Array.isArray(r.man.ns.sel) && r.man.ns.sel.indexOf(i) >= 0;
        if (n.mx && !x.man && !x.mem && !x.nO && !x.k && !x.t && !ns && !(r.cars && r.cars.length)) { sai.push(x.n + (k === 'ret' ? ' (retorno)' : '')); return; }
        mapa[i] = L.length; L.push(x);
        av.push((x.man ? 'Adicionado à mão e fora do manifesto: ' : 'Estava no voo e não veio no manifesto: ') + x.n + (k === 'ret' ? ' (retorno)' : '') + '. Mantido na lista.');
      });
      if (k === 'ida' && r.man.ns && Array.isArray(r.man.ns.sel)) r.man.ns.sel = r.man.ns.sel.map(function (i) { return mapa[i]; }).filter(function (i) { return i != null; });
      r[k] = L;
    });
    if (n.man && n.man.trocaTx) r.man.troca = n.man.trocaTx; else if (auto) r.man.troca = troca(r);
    r.al = (n.al || []).filter(function (a) { return !(/^Prefixo não/.test(a) && r.m.prefix) && !(/^Companhia/.test(a) && r.m.cia) && !(/^Unidade não/.test(a) && r.m.unit); }).concat(av);
    r.jt = { add: add, igual: igual };
    if (n.mx && o.mx) { r.jt.novos = novos; } if (sai.length) r.jt.sai = sai;
    return r;
  }

  /* O link do script está certo e as leituras estão chegando? L = [{ nome, j }], com j = resposta do script (null = não respondeu).
     O script lê das 5h às 20h (Brasília), a cada 10 min; fora disso, estar sem leitura é normal. */
  function situacaoOffvoos(L, agora) {
    var h = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false }), hh = function (t) { return h.format(new Date(t)); };
    var m = hh(agora).split(':'), min = (+m[0] % 24) * 60 + +m[1], noite = min < 330 || min >= 1200, itens = [], ult = 0, ruins = 0, vazios = 0, sem = 0;
    if (L.some(function (x) { return x.j && x.j.err === 'link'; })) return { s: 'ruim', t: 'O script recusou o link: a chave está errada. No Google, execute "minhaChave" (ou "instalar"), copie a chave e cole aqui.', itens: [] };
    L.forEach(function (x) {
      var j = x.j, ts = j && j.dados && +j.dados.ts || 0, vazio = !!j && /não achei voos/.test(j.erro || ''), t = ''; if (ts > ult) ult = ts;
      if (!j) { sem++; t = 'o script não respondeu'; }
      else if (!j.ok) t = j.err === 'base' ? 'não está no seu script. Cole a versão nova dele no Google' : 'o script deu erro';
      else if (noite || (ts && agora - ts < 18e5)) return;
      else if (vazio) { vazios++; return; }
      else t = (j.erro || (ts ? 'leitura parada' : 'nenhuma leitura ainda')).replace(/\.$/, '') + (ts ? ' (última às ' + hh(ts) + ')' : '');
      ruins++; itens.push(x.nome + ': ' + t + '.');
    });
    if (L.length && sem === L.length) return { s: 'ruim', t: 'O script da sua conta Google não respondeu. Confira no Google, em Implantar e Gerenciar implantações: o URL do App da Web tem de ser o mesmo daqui, e Quem pode acessar tem de ser "Qualquer pessoa".', itens: [] };
    if (L.length && ruins === L.length) return { s: 'ruim', t: L.length > 1 ? 'Nenhum aeroporto está sendo lido.' : itens[0].slice(L[0].nome.length + 2).replace(/^./, function (c) { return c.toUpperCase(); }), itens: L.length > 1 ? itens : [] };
    if (ruins) return { s: 'parcial', t: ult ? 'Última leitura às ' + hh(ult) + '.' : '', itens: itens };
    if (vazios && vazios === L.length) return { s: 'parcial', t: 'O Offvoos abriu, mas não achei voos. Ou não há voos agora, ou a página deles mudou.', itens: [] };
    return { s: 'ok', t: noite ? 'O script descansa das 20h às 5h e volta a ler sozinho.' : 'Última leitura às ' + hh(ult) + '.', itens: [] };
  }

  return { vistos: vistos, guardados: guardados, saidaDe: saidaDe, baseDoVoo: baseDoVoo, basePt: basePt, situacaoOffvoos: situacaoOffvoos, porBase: porBase, parsePetrobras: parsePetrobras, lerPt: lerPt, gravarPt: gravarPt, parPt: parPt, difPt: difPt, pareceChegadas: pareceChegadas, KEY_PT: KEY_PT, FORA: FORA, doServidor: doServidor, daEquipe: daEquipe, mudancas: mudancas, SOLO: SOLO, radar: radar, radarCaixa: radarCaixa, aeronave: aeronave, juntar: juntar, hm: hm, ATIVO: ATIVO, MODEC: MODEC, SBM: SBM, SITTXT: SITTXT, unidade: unidade, unidadeDoVoo: unidadeDoVoo, grupo: grupo, parseOffvoos: parseOffvoos, ler: ler, gravar: gravar, apagar: apagar, mesmo: mesmo, anterior: anterior, min: min, iso: iso, br: br, brIso: brIso, KEY: KEY };
});
