/* V-OPS · Busca do Dashboard: voo de qualquer dia e passageiro.
   Voos: os da pessoa (todos os anos) e a programação dos últimos dias guardada neste aparelho. Passageiros: só os dos voos da própria pessoa (LGPD).
   Só lê. Os nomes dos voos finalizados vêm de vops-listas.js, que só vai à conta para mês que falta neste aparelho. */
(function (root) {
  'use strict';
  var P = root.VOPSProgramacao, C = {};   /* C: texto já preparado de cada voo; refeito só quando o voo ou a lista dele muda */
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function palavras(q) { q = norm(q); return q ? q.split(' ').map(function (t) { return t.replace(/^0+(?=\d{6})/, ''); }) : []; }
  function dataTxt(dia) { var b = P.br(dia); return b + ' ' + b.slice(0, 6) + b.slice(8); }   /* 02/01/2027 e 02/01/27 */
  function semTraco(p) { return String(p || '').replace(/-/g, ''); }
  function un(u) { try { return unNome(u); } catch (e) { return u || ''; } } /* eslint-disable-line no-undef */
  function dests(v) { return arr(v.dests).map(function (d) { return [d.c, un(d.c), d.n].join(' '); }).join(' '); }

  /* Nome: cada palavra vale do começo ("ana" acha Ana, não Mariana). Voo: vale qualquer pedaço. Tudo que foi escrito tem de bater. */
  function temNome(k, t) { return k.indexOf(' ' + t) >= 0; }
  function casa(Q, txt, pax) {
    var f = Q.filter(function (t) { return txt.indexOf(t) < 0; });
    return { voo: !f.length, pax: arr(pax).filter(function (p) { return f.every(function (t) { return temNome(p.k, t); }) && Q.some(function (t) { return temNome(p.k, t); }); }) };
  }
  function pessoas(s, lista) {
    var o = [], ja = {}, add = function (n, e, v) { var k = norm(n); if (!k || ja[k + v]) return; ja[k + v] = ja[k] = 1; o.push({ n: String(n).trim(), e: String(e || ''), v: v, k: ' ' + k.replace(/[^a-z0-9 ]/g, ' ') + ' ' + k }); };
    arr(s.ida).forEach(function (p) { if (p) add(p.n, p.e, 'embarque'); }); arr(s.ret).forEach(function (p) { if (p) add(p.n, p.e, 'desembarque'); });
    if (lista) { arr(lista.i).forEach(function (p) { add(p[0], p[1], 'embarque'); }); arr(lista.r).forEach(function (p) { add(p[0], p[1], 'desembarque'); }); }
    arr(s.cars).forEach(function (c) { arr(c && c.p).forEach(function (p) { if (p && p.n && !ja[norm(p.n)]) add(p.n, p.e, 'desembarque'); }); });
    arr(s.lo && s.lo.rows).forEach(function (p) { if (p && p.n && !ja[norm(p.n)]) add(p.n, '', 'desembarque'); });
    return o;
  }
  function meu(x) {
    var s = null; try { s = vooLido(x.id); } catch (e) {} if (!s || !s.m) { delete C[x.id]; return null; } /* eslint-disable-line no-undef */
    var L = root.VOPSListas && root.VOPSListas.doVoo ? root.VOPSListas.doVoo(x.id, s) : null, c = C[x.id];
    if (c && c.s === s && c.L === L && c.t === x.t) return c;
    var m = s.m, livre = !!(s.free || s.fl), dia = P.brIso(m.date), tit = ''; if (livre || !dia) dia = s.fd || x.d || dia;
    try { tit = livre || !m.unit ? tituloVoo(x.t) : un(m.unit); } catch (e) { tit = x.t || m.unit || ''; } /* eslint-disable-line no-undef */
    return C[x.id] = { s: s, L: L, t: x.t, id: String(x.id), dia: dia || '', h: livre ? s.pouso || '' : m.etd || x.h || '', tit: tit, livre: livre, grupo: P.grupo(m.unit), m: m, orig: s.orig, tr: !!s.tr, pax: pessoas(s, L),
      txt: norm([dataTxt(dia), m.etd, m.atend, s.orig && s.orig.num, m.prefix, semTraco(m.prefix), m.cia, m.unit, tit, x.t, livre ? 'desembarque livre' : '', s.tr ? 'transferido' : ''].join(' ')) };
  }
  function meus() { var ix = []; try { ix = IX(); } catch (e) {} return ix.map(meu).filter(Boolean); } /* eslint-disable-line no-undef */

  /* tem(base, dia) = a lista do dia na tela já mostra esse aeroporto. Devolve do mais novo para o mais antigo. */
  function procura(q, o) {
    var Q = palavras(q), out = [], porDia = {}; if (norm(q).length < 3) return out;
    meus().forEach(function (c) {
      (porDia[c.dia] = porDia[c.dia] || []).push(c);
      if (c.dia === o.dia && !c.livre || o.grupo !== 'all' && c.grupo !== o.grupo) return;
      var r = casa(Q, c.txt, c.pax); if (r.voo || r.pax.length) out.push({ id: c.id, dia: c.dia, h: c.h, tit: c.tit, livre: c.livre, sub: [c.m.prefix, c.m.cia, c.m.atend].filter(Boolean).join(' · '), sit: c.tr ? 'Transferido' : '', pax: r.pax });
    });
    if (!o.soMeus) P.guardados().forEach(function (g) {
      if (o.tem(g.base, g.dia) || o.grupo !== 'all' && P.grupo(g.v.unit) !== o.grupo) return;
      var v = g.v, b = root.VOPSAero.base(g.base), t = norm([dataTxt(g.dia), v.etd, v.num, v.prefix, semTraco(v.prefix), v.model, v.cia, v.unit, un(v.unit), dests(v), P.SITTXT[v.sit], b && b.nome, g.base].join(' '));
      if (!b || !casa(Q, t).voo || (porDia[g.dia] || []).some(function (c) { return !c.livre && P.mesmo(v, g.dia, c.m, c.orig); })) return;
      var d = arr(v.dests), n = v.unit && d.length === 1 ? un(v.unit) : d.map(function (x) { return un(x.c); }).join(' + ');
      out.push({ dia: g.dia, h: v.etd || '', tit: n || '—', sub: [v.prefix, v.cia, v.num].filter(Boolean).join(' · '), base: g.base, nome: b.nome, sit: v.sit === 'previsto' ? '' : P.SITTXT[v.sit] || '', num: v.num || '', pax: [], ref: [g.base, g.dia, v.num || '', v.etd || '', v.prefix || ''].join('|') });
    });
    return out.sort(function (a, b) { return b.dia.localeCompare(a.dia) || a.h.localeCompare(b.h); });
  }
  /* Passageiros achados nos voos da pessoa que já estão na lista do dia. */
  function doVoo(q, id) { var c = C[id] || meu({ id: id }); return c ? casa(palavras(q), c.txt, c.pax) : { voo: false, pax: [] }; }
  root.VOPSBusca = { norm: norm, palavras: palavras, procura: procura, doVoo: doVoo };
})(window);
