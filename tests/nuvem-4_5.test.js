/* Testes 4.5: cargos/telefones na nuvem, conflito entre dois aparelhos (iPhone x Android), escolha de versão.
   Uso: node tests/nuvem-4_5.test.js
   Usa um Firestore FALSO (em memória) com a mesma interface do adaptador real e o código de produção de vops-cloud.js. */
const path = require('path');
const MOD = path.join(__dirname, '..', 'vops-cloud.js');
let pass = 0, fail = 0;
const ok = (n, c, d) => { c ? pass++ : fail++; console.log((c ? 'OK   ' : 'FALHA') + ' ' + n + (d ? ' — ' + d : '')); };

function makeCloud() {
  const docs = {}, prefs = {};
  return {
    docs, prefs,
    adapter() {
      return {
        kind: 'fake',
        getVoo: async (u, id) => ({ exists: !!docs[id], data: docs[id] ? JSON.parse(JSON.stringify(docs[id])) : null }),
        setVoo: async (u, id, d) => { docs[id] = JSON.parse(JSON.stringify(d)); },
        listVoos: async () => Object.keys(docs).map(id => ({ id, data: JSON.parse(JSON.stringify(docs[id])) })),
        watchVoos: () => () => {},
        getPrefs: async () => prefs.p ? JSON.parse(JSON.stringify(prefs.p)) : null,
        setPrefs: async (u, d) => { prefs.p = JSON.parse(JSON.stringify(d)); },
        updatePrefs: async (u, fn) => { const next = fn(prefs.p ? JSON.parse(JSON.stringify(prefs.p)) : null); prefs.p = JSON.parse(JSON.stringify(next)); return next; }
      };
    }
  };
}
let T = 1000000;
function device(cloud) {
  delete require.cache[require.resolve(MOD)];
  const api = require(MOD);
  const mem = {};
  api._store({ get: k => (k in mem ? mem[k] : null), set: (k, v) => { mem[k] = String(v); return true; }, del: k => { delete mem[k]; }, keys: () => Object.keys(mem) });
  api._clock(() => (T += 10));
  api._adapter(cloud.adapter());
  api._setUser({ uid: 'u1', email: 'eu@x.com' });
  const d = {
    api, mem,
    put(id, data) { mem['loc6_' + id] = JSON.stringify(data); const ix = JSON.parse(mem.loc6i || '[]'); if (!ix.some(x => x.id === id)) ix.push(api.core.indexEntry(id, data)); mem.loc6i = JSON.stringify(ix); },
    get(id) { return mem['loc6_' + id] ? JSON.parse(mem['loc6_' + id]) : null; },
    ids() { return JSON.parse(mem.loc6i || '[]').map(x => x.id); }
  };
  return d;
}
const pax = (n, k) => Array.from({ length: n }, (_, i) => ({ n: 'Pax ' + i, e: 'Modec', c: '', k: i < k ? 1 : 0 }));
const voo = (n, k, extra) => Object.assign({ m: { date: '03/12/2026', etd: '07:30', unit: 'MV27', prefix: 'PR-OOV', atend: '501' }, ida: pax(n, k), ret: [], man: { ci: '', troca: '' } }, extra || {});

(async () => {
  /* ---------- A. cargos e telefones na nuvem ---------- */
  {
    const cloud = makeCloud();
    const A = device(cloud), B = device(cloud);
    A.mem.loc6_pm = JSON.stringify({ 'ana souza': { n: 'Ana Souza', e: 'Palfinger Marine Do Brasil Ltda.', c: 'Soldador', t: '21999990001', u: 100 } });
    A.mem.loc6_cg = JSON.stringify(['Cargo Novo A']);
    await A.api.core.pushPrefs();
    ok('A1 · cargo e telefone de um passageiro chegam ao documento de preferências da nuvem',
      cloud.prefs.p && cloud.prefs.p.pm['ana souza'].c === 'Soldador' && cloud.prefs.p.pm['ana souza'].t === '21999990001', JSON.stringify(cloud.prefs.p && cloud.prefs.p.pm));
    ok('A2 · cargo aprendido também vai', cloud.prefs.p.cg.indexOf('Cargo Novo A') >= 0);

    /* B nunca viu o que A salvou e edita OUTRO passageiro: não pode apagar o de A na nuvem */
    B.mem.loc6_pm = JSON.stringify({ 'beto lima': { n: 'Beto Lima', c: 'Mechanic', t: '21999990002', u: 200 } });
    await B.api.core.pushPrefs();
    ok('A3 · segundo aparelho NÃO apaga o que o primeiro salvou', !!cloud.prefs.p.pm['ana souza'] && !!cloud.prefs.p.pm['beto lima'], Object.keys(cloud.prefs.p.pm).join(','));
    ok('A4 · o segundo aparelho passa a ter os dados do primeiro', JSON.parse(B.mem.loc6_pm)['ana souza'] && JSON.parse(B.mem.loc6_pm)['ana souza'].t === '21999990001');

    /* aparelho novo (login limpo) */
    const C = device(cloud);
    C.api.core.mergePrefs(await cloud.adapter().getPrefs());
    const pmC = JSON.parse(C.mem.loc6_pm || '{}');
    ok('A5 · aparelho novo recebe cargo + telefone de todos', pmC['ana souza'] && pmC['ana souza'].c === 'Soldador' && pmC['beto lima'] && pmC['beto lima'].t === '21999990002');
    ok('A6 · aparelho novo recebe os cargos aprendidos', JSON.parse(C.mem.loc6_cg).indexOf('Cargo Novo A') >= 0);

    /* edição mais recente vence */
    A.mem.loc6_pm = JSON.stringify(Object.assign(JSON.parse(A.mem.loc6_pm), { 'ana souza': { n: 'Ana Souza', c: 'Supervisor', t: '21999990009', u: 300 } }));
    await A.api.core.pushPrefs();
    ok('A7 · telefone/cargo editados depois substituem os antigos na nuvem', cloud.prefs.p.pm['ana souza'].t === '21999990009' && cloud.prefs.p.pm['ana souza'].c === 'Supervisor');
    B.mem.loc6_pm = JSON.stringify(Object.assign(JSON.parse(B.mem.loc6_pm), { 'ana souza': { n: 'Ana Souza', c: 'Velho', t: '000', u: 50 } }));
    await B.api.core.pushPrefs();
    ok('A8 · aparelho com dado mais velho não derruba o mais novo', cloud.prefs.p.pm['ana souza'].t === '21999990009');

    /* exclusão ("deixar tudo vazio") chega aos outros aparelhos e não ressuscita */
    const pmA = JSON.parse(A.mem.loc6_pm); delete pmA['beto lima'];
    A.mem.loc6_pm = JSON.stringify(pmA); A.mem.loc6_pmd = JSON.stringify({ 'beto lima': 400 });
    await A.api.core.pushPrefs();
    ok('A9 · exclusão apaga na nuvem', !cloud.prefs.p.pm['beto lima']);
    B.api.core.mergePrefs(cloud.prefs.p);
    ok('A10 · exclusão chega ao outro aparelho', !JSON.parse(B.mem.loc6_pm)['beto lima']);
    await B.api.core.pushPrefs();
    ok('A11 · item excluído não ressuscita depois de outro envio', !cloud.prefs.p.pm['beto lima']);
  }

  /* ---------- B. conflito: nunca ficar com a versão vazia ---------- */
  {
    /* Android (modificada) envia depois que o iPhone já subiu uma versão vazia */
    const cloud = makeCloud();
    const IPH = device(cloud), AND = device(cloud);
    IPH.put('x1', voo(0, 0, { ida: [] }));          /* voo vazio */
    IPH.api.core.touch('x1'); await IPH.api.core.flush();
    AND.put('x1', voo(8, 5));                       /* 8 passageiros, 5 check-ins */
    AND.api.core.touch('x1'); await AND.api.core.flush();
    const main = AND.get('x1');
    ok('B1 · Android mantém a versão que ele modificou (não vira a vazia)', main.ida.length === 8 && main.ida.filter(p => p.k).length === 5, 'pax=' + main.ida.length);
    ok('B2 · a nuvem fica com a versão modificada como principal', cloud.docs.x1.data.ida.length === 8);
    const st = AND.api.state();
    ok('B3 · a vazia fica guardada como cópia (nada perdido)', st.conflicts.length === 1 && AND.get(st.conflicts[0].copyId) && AND.get(st.conflicts[0].copyId).ida.length === 0);
    ok('B4 · cópia também vai para a nuvem', !!cloud.docs[st.conflicts[0].copyId] && cloud.docs[st.conflicts[0].copyId].conflictOf === 'x1');
    ok('B5 · cópia aparece na lista com a etiqueta "cópia"', JSON.parse(AND.mem.loc6i).some(x => x.id === st.conflicts[0].copyId && /cópia/.test(x.t)));

    /* escolha: trocar para a da nuvem (vazia) e apagar a outra */
    const cid = st.conflicts[0].copyId;
    await AND.api.resolveConflict(cid, 'remote');
    await AND.api.core.flush();
    ok('B6 · escolher "da nuvem" troca o voo principal pela outra versão', AND.get('x1').ida.length === 0);
    ok('B7 · a cópia é apagada local e na nuvem', !AND.get(cid) && cloud.docs[cid] && cloud.docs[cid].del === 1);
    ok('B8 · a escolha chega à nuvem', cloud.docs.x1.data.ida.length === 0);
    ok('B9 · pendência de escolha some', AND.api.state().conflicts.length === 0);
  }
  {
    /* nuvem tem a modificada; aparelho com voo vazio sem histórico sincroniza */
    const cloud = makeCloud();
    const IPH = device(cloud), AND = device(cloud);
    IPH.put('y1', voo(6, 4));
    IPH.api.core.touch('y1'); await IPH.api.core.flush();
    AND.put('y1', voo(0, 0, { ida: [] }));
    AND.api.core.touch('y1'); await AND.api.core.flush();
    ok('B10 · aparelho com voo vazio passa a ter a versão modificada como principal', AND.get('y1').ida.length === 6);
    ok('B11 · a nuvem continua com a modificada', cloud.docs.y1.data.ida.length === 6);
    const cid = AND.api.state().conflicts[0].copyId;
    await AND.api.resolveConflict(cid, 'both');
    ok('B12 · "decidir depois" mantém principal + cópia', !!AND.get(cid) && AND.get('y1').ida.length === 6 && AND.api.state().conflicts.length === 0);
  }
  {
    /* ambas modificadas: escolher a deste aparelho / da nuvem */
    const cloud = makeCloud();
    const IPH = device(cloud), AND = device(cloud);
    IPH.put('z1', voo(6, 2));
    IPH.api.core.touch('z1'); await IPH.api.core.flush();
    AND.put('z1', voo(6, 5));                         /* Android com mais check-ins */
    AND.api.core.touch('z1'); await AND.api.core.flush();
    ok('B13 · com as duas modificadas, a com mais trabalho fica como principal', AND.get('z1').ida.filter(p => p.k).length === 5);
    const cid = AND.api.state().conflicts[0].copyId;
    await AND.api.resolveConflict(cid, 'remote');     /* prefere a do iPhone (2 check-ins) */
    ok('B14 · escolher a da nuvem mantém exatamente a do iPhone', AND.get('z1').ida.filter(p => p.k).length === 2 && !AND.get(cid));
  }
  {
    /* nuvem manda um voo VAZIO por cima de um voo preenchido que já estava sincronizado */
    const cloud = makeCloud();
    const AND = device(cloud);
    AND.put('w1', voo(7, 3));
    AND.api.core.touch('w1'); await AND.api.core.flush();
    const upd = cloud.docs.w1.upd + 1000;
    AND.api.core.onRemoteChanges([{ id: 'w1', type: 'modified', pending: false, data: { id: 'w1', upd, dev: 'outro', rev: 9, schema: 1, data: voo(0, 0, { ida: [] }) } }]);
    await new Promise(r => setTimeout(r, 50));
    ok('B15 · nuvem vazia por cima de voo preenchido NÃO apaga o voo local', AND.get('w1').ida.length === 7);
    ok('B16 · a versão vazia da nuvem fica guardada como cópia', AND.api.state().conflicts.length === 1);
  }
  {
    /* sincronização normal (sem conflito) continua simples */
    const cloud = makeCloud();
    const IPH = device(cloud), AND = device(cloud);
    IPH.put('n1', voo(5, 1));
    IPH.api.core.touch('n1'); await IPH.api.core.flush();
    AND.api.core.onRemoteChanges([{ id: 'n1', type: 'added', pending: false, data: cloud.docs.n1 }]);
    ok('B17 · voo novo vindo da nuvem entra normalmente', AND.get('n1') && AND.get('n1').ida.length === 5 && AND.api.state().conflicts.length === 0);
    const v = IPH.get('n1'); v.ida[2].k = 1; IPH.put('n1', v);
    IPH.api.core.touch('n1'); await IPH.api.core.flush();
    AND.api.core.onRemoteChanges([{ id: 'n1', type: 'modified', pending: false, data: cloud.docs.n1 }]);
    ok('B18 · edição posterior do outro aparelho chega sem criar cópia', AND.get('n1').ida[2].k === 1 && AND.api.state().conflicts.length === 0);
  }
  console.log('\nAprovados: ' + pass + ' · Falhas: ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
