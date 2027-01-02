/* V-OPS · Listas antigas: passageiros dos voos já finalizados, fora do registro do voo.
   No aparelho ficam no IndexedDB (o localStorage tem uns 5 milhões de letras e guarda cada voo duas vezes). Na conta, um documento por mês em
   /users/{uid}/meta/lista-AAAA-MM, que só a própria conta lê: um mês inteiro = 1 leitura ou 1 gravação.
   poe() preenche o voo finalizado que não tem passageiro; enxuga() tira de novo ao salvar, se ninguém mexeu na lista. */
(function (root) {
  'use strict';
  var MES = /^20\d{2}-(0[1-9]|1[0-2])$/, DIA = 864e5, uid = '', mem = {}, H = null, abre = null, indo = {}, CAMPOS = ['prefix', 'etd', 'cia'];
  function nuvem() { return root.VOPSCloud && root.VOPSCloud.listasVoo; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function mesDe(s) { var q = /^\d{2}\/(\d{2})\/(20\d{2})$/.exec(s && s.m && s.m.date || ''), m = q ? q[2] + '-' + q[1] : ''; return MES.test(m) ? m : ''; }
  function falta(s) { return !!(s && s.m && s.fin && !s.fl && !s.free && !arr(s.ida).length && !arr(s.ret).length); }
  function curto(p) { return p.c ? [p.n, p.e, p.d || '', p.c] : p.d ? [p.n, p.e, p.d] : [p.n, p.e]; }
  function longo(L) { return arr(L).filter(Array.isArray).map(function (q) { var p = { n: String(q[0] || ''), e: String(q[1] || ''), c: String(q[3] || '') }; if (q[2]) p.d = String(q[2]).slice(-5); return p; }); }
  function valido(r) { return !!r && typeof r === 'object' && Array.isArray(r.i) && Array.isArray(r.r); }
  /* De cada voo vale a lista impressa por último. */
  function une(a, b) { var o = {}; [a, b].forEach(function (L) { Object.keys(L || {}).forEach(function (id) { var r = L[id]; if (valido(r) && (!o[id] || String(r.x || '') >= String(o[id].x || ''))) o[id] = r; }); }); return o; }
  function deDoc(d) { try { return une(JSON.parse(d && d.t || '{}')); } catch (e) { return {}; } }

  function banco() {
    return abre = abre || new Promise(function (ok, no) {
      var r = indexedDB.open('vops-listas', 1); r.onupgradeneeded = function () { r.result.createObjectStore('m'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { abre = null; no(r.error); };
    });
  }
  function grava(u, m, reg) {
    return banco().then(function (db) { return new Promise(function (ok, no) { var t = db.transaction('m', 'readwrite'); t.objectStore('m').put(reg, u + '|' + m); t.oncomplete = function () { ok(); }; t.onerror = t.onabort = function () { no(t.error); }; }); });
  }
  function leTudo(u) {
    return banco().then(function (db) { return new Promise(function (ok, no) {
      var o = {}, c = db.transaction('m').objectStore('m').openCursor(IDBKeyRange.bound(u + '|', u + '|\uffff'));
      c.onsuccess = function () { var k = c.result; if (!k) return ok(o); o[String(k.key).slice(u.length + 1)] = k.value; k.continue(); }; c.onerror = function () { no(c.error); };
    }); }).catch(function () { return {}; });
  }

  function troca(u, m, v, sujo, lido) { if (u !== uid) return Promise.resolve(); var reg = mem[m] = { v: v, sujo: sujo ? 1 : 0, lido: lido || 0 }; return grava(u, m, reg); }
  function busca(m) {
    var c = nuvem(), u = uid; if (!u || !c || !MES.test(m)) return Promise.resolve(false);
    return indo[u + m] = indo[u + m] || c.ler('lista-' + m).then(function (d) {
      if (u !== uid) return false; var a = mem[m]; return troca(u, m, une(a && a.v, deDoc(d)), a && a.sujo, Date.now()).then(function () { return true; }, function () { return true; });
    }).catch(function () { return false; }).then(function (r) { delete indo[u + m]; return r; });
  }
  function sobe() {
    var c = nuvem(), u = uid, L = Object.keys(mem).filter(function (m) { return mem[m].sujo; }); if (!u || !c) return Promise.resolve(L.length);
    return L.reduce(function (p, m) { return p.then(function (n) {
      if (n || u !== uid) return 1; var foi, antes = mem[m];
      return c.junta('lista-' + m, function (d) { foi = une(deDoc(d), antes.v); var t = JSON.stringify(foi); if (new Blob([t]).size > 9e5) throw new Error('mês grande demais'); return { schema: 1, upd: Date.now(), t: t }; })
        .then(function () { if (u !== uid) return 1; var mudou = mem[m] !== antes; return troca(u, m, une(foi, mem[m].v), mudou, Date.now()).then(function () { return 0; }, function () { return 0; }); }, function () { return 1; });
    }); }, Promise.resolve(0)).then(sujos);
  }

  /* id = voo aberto na tela; só para consultar, id vazio e o voo em de. */
  function poe(id, s, de) {
    if (!falta(s)) return s; var g = mem[mesDe(s)], r = g && g.v[id || de]; if (!r) return s;
    var a = s.ida, b = s.ret; s.ida = longo(r.i); s.ret = longo(r.r); if (id) H = { id: id, a: a, b: b, j: JSON.stringify([s.ida, s.ret]) }; if (r.x) s.mx = s.mx || r.x;
    CAMPOS.forEach(function (k) { if (!s.m[k] && r[k]) s.m[k] = r[k]; });
    if (s.man && !s.man.troca) s.man.troca = ('0' + s.ida.length).slice(-2) + 'x' + ('0' + s.ret.length).slice(-2);
    return s;
  }
  function enxuga(id, s) { return H && H.id === id && s && s.fin && JSON.stringify([s.ida, s.ret]) === H.j ? Object.assign({}, s, { ida: arr(H.a), ret: arr(H.b) }) : s; }
  /* Voo aberto sem passageiros: lê o mês dele na conta, no máximo uma vez por dia. */
  function confere() {
    var b = root.vopsBridge, id = b && b.id(), s = null; if (!uid || !id) return Promise.resolve(); try { s = JSON.parse(localStorage.getItem('loc6_' + id)); } catch (e) {}
    var m = falta(s) && mesDe(s), g = m && mem[m]; if (!m) return Promise.resolve();
    function mostra() { if (b.id() === id && mem[m] && mem[m].v[id] && !(H && H.id === id) && b.open()) { b.reload(); b.render(); } }
    mostra(); return g && Date.now() - g.lido < DIA ? Promise.resolve() : busca(m).then(mostra);
  }
  function entrou(u) { if (u === uid) return Promise.resolve(); uid = u || ''; mem = {}; H = null; if (!uid) return Promise.resolve(); return leTudo(u).then(function (o) { if (u !== uid) return; mem = Object.assign(o, mem); return confere().then(sobe); }); }
  /* Lê na conta os meses que este aparelho ainda não tem. */
  function tudo() {
    var M = {}; try { JSON.parse(localStorage.getItem('loc6i') || '[]').forEach(function (x) { if (x.f) return; var s = JSON.parse(localStorage.getItem('loc6_' + x.id) || 'null'), m = falta(s) && mesDe(s); if (m && !(mem[m] && mem[m].lido)) M[m] = 1; }); } catch (e) {}
    return Promise.all(Object.keys(M).map(busca));
  }
  /* Lista guardada de um voo, só para consulta (busca). O mesmo objeto enquanto nada mudar. */
  function doVoo(id, s) { var g = falta(s) && mem[mesDe(s)]; return g && g.v[id] || null; }
  /* Para a busca: lê na conta os meses dos voos ainda sem lista aqui, cada um no máximo uma vez por dia. Devolve { leu, falhou }. */
  function completa() {
    var M = {}; try { JSON.parse(localStorage.getItem('loc6i') || '[]').forEach(function (x) { if (x.f) return; var s = vooLido(x.id), m = falta(s) && mesDe(s), g = m && mem[m]; if (m && !(g && g.v[x.id]) && !(g && Date.now() - g.lido < DIA)) M[m] = 1; }); } catch (e) {} /* eslint-disable-line no-undef */
    var L = Object.keys(M); if (!uid || !nuvem()) return Promise.resolve({ leu: 0, falhou: 0 });
    return Promise.all(L.map(busca)).then(function (r) { var ok = r.filter(Boolean).length; return { leu: ok, falhou: L.length - ok }; });
  }
  /* L = [{ id, s, x }]: s = voo, x = manifesto lido. Devolve { n, falta }: falta = meses que ainda não subiram para a conta. */
  function guarda(L) {
    var u = uid, P = {}; L.forEach(function (q) { var r = { i: q.x.ida.map(curto), r: q.x.ret.map(curto), x: q.x.mx || '' }, m = mesDe(q.s); CAMPOS.forEach(function (k) { if (!q.s.m[k] && q.x.m[k]) r[k] = q.x.m[k]; }); (P[m] = P[m] || {})[q.id] = r; });
    return Promise.all(Object.keys(P).map(function (m) { return troca(u, m, une(mem[m] && mem[m].v, P[m]), 1, mem[m] && mem[m].lido); })).then(sobe).then(function (f) { return { n: L.length, falta: f }; });
  }
  function exporta() { var o = {}; Object.keys(mem).forEach(function (m) { if (Object.keys(mem[m].v).length) o[m] = mem[m].v; }); return Object.keys(o).length ? o : null; }
  function importa(o) { var u = uid, n = 0; if (!u || !o || typeof o !== 'object') return Promise.resolve(0); return Promise.all(Object.keys(o).filter(function (m) { return MES.test(m); }).map(function (m) { var v = une(o[m]); n += Object.keys(v).length; return troca(u, m, une(v, mem[m] && mem[m].v), 1, mem[m] && mem[m].lido); })).then(sobe).then(function () { return n; }); }

  function sujos() { return Object.keys(mem).filter(function (m) { return mem[m].sujo; }).length; }
  /* Sair e apagar deste aparelho. */
  function apaga(u) { uid = ''; mem = {}; H = null; return banco().then(function (db) { return new Promise(function (ok) { var t = db.transaction('m', 'readwrite'); t.objectStore('m').delete(IDBKeyRange.bound(u + '|', u + '|\uffff')); t.oncomplete = t.onerror = t.onabort = function () { ok(); }; }); }).catch(function () {}); }

  root.addEventListener('hashchange', function () { H = null; });
  root.addEventListener('hashchange', function () { setTimeout(confere, 0); });
  root.addEventListener('online', sobe);
  setInterval(function () { if (sujos()) sobe(); }, 6e5);   /* tela parada aberta: sobe quando a pausa da nuvem acaba */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sobe(); });
  root.VOPSListas = { entrou: entrou, poe: poe, enxuga: enxuga, pode: function (s) { return !!uid && !!s.fin && !!mesDe(s) && !!root.indexedDB; }, guarda: guarda, tudo: tudo, doVoo: doVoo, completa: completa, exporta: exporta, importa: importa, sobe: sobe, sujos: sujos, apaga: apaga };
})(window);
