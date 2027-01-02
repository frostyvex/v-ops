/* V-OPS 4.118.0 · limite de leituras do Firestore: a conferência também lê, a transação não insiste, e reabrir não relê tudo. Nomes fictícios. */
const path = require('path'), assert = require('assert'), C = require(path.join(__dirname, '..', 'vops-cloud.js'));
let T = Date.parse('2027-01-02T04:00:00Z'), n = 0; const m = {}, d = {}, cp = x => JSON.parse(JSON.stringify(x));
C._store({ get: k => k in m ? m[k] : null, set: (k, v) => (m[k] = String(v), true), del: k => { delete m[k]; }, keys: () => Object.keys(m) }); C._clock(() => T);
/* Firestore de mentira com os dois limites separados. Como o de verdade, a transação insiste 5 vezes quando o erro é um FirebaseError de limite. */
let leLim = false, leu = 0, gravou = 0, escutas = [];
const erro = () => Object.assign(new Error('Quota exceeded.'), { name: 'FirebaseError', code: 'resource-exhausted' }), ref = (...p) => ({ path: p.slice(1).join('/') });
const foto = r => ({ ref: r, metadata: { fromCache: false }, exists: () => r.path in d, data: () => cp(d[r.path]) });
const F = { doc: ref, collection: ref, where: (c, o, v) => ({ v }), query: (c, w) => ({ c: c.path, v: w ? w.v : 0 }), serverTimestamp: () => T,
  getDoc: async r => { leu++; if (leLim) throw Object.assign(new Error('offline'), { code: 'unavailable' }); return foto(r); }, setDoc: async (r, x) => { gravou++; d[r.path] = cp(x); },
  onSnapshot: (q, a, b) => { const cb = typeof a === 'function' ? a : b; if (q.c) { escutas.push(q.v); const L = acha(q); cb({ metadata: { fromCache: false }, docChanges: () => L.map(s => ({ type: 'added', doc: s })), forEach: f => L.forEach(f) }); } return () => {}; },
  getDocs: async q => { const L = acha(q); return { metadata: { fromCache: false }, forEach: f => L.forEach(f) }; },
  runTransaction: async (db, fn, o) => { for (let i = (o && o.maxAttempts) || 5; ; i--) { const W = []; try { const r = await fn({ get: async r => { leu++; if (leLim) throw erro(); return foto(r); }, set: (r, x) => W.push([r.path, x]), update: () => {} }); W.forEach(w => { gravou++; d[w[0]] = cp(w[1]); }); return r; } catch (e) { if (i > 1 && e.name === 'FirebaseError') continue; throw e; } } } };
const acha = q => Object.keys(d).filter(p => p.startsWith(q.c + '/') && p.split('/').length === q.c.split('/').length + 1 && (!q.v || d[p].upd > q.v)).map(p => Object.assign(foto({ path: p }), { id: p.split('/').pop() }));
const A = C.core.comCota(C.core.adaptador({}, F)), entra = () => { C._adapter(A); C._setUser({ uid: 'u', email: 'vi@zaun.test' }); };
const voo = i => ({ id: 'v' + i, upd: T - 60000, dev: 'outro', rev: 1, schema: 1, data: { m: { unit: 'MV26', etd: '14:25', date: '30/12/2026' }, ida: [{ n: 'Jinx de Zaun' }], ret: [] } });
const t = async (nome, f) => { await f(); n++; console.log('OK   ' + nome); };
(async () => {
  await t('leitura recusada por limite: um pedido só, e a nuvem entra em pausa', async () => { entra(); leLim = true; leu = 0; m.loc6_pm = JSON.stringify({ vi: { n: 'Vi', u: 5 } }); await C.core.pushPrefs(); assert.strictEqual(leu, 1); assert(C.cota()); });
  await t('só a leitura acabou: a conferência não diz que voltou', async () => { T = C.cota().ate; leu = gravou = 0; assert.strictEqual(await C.core.cotaTenta(), false); assert(C.cota()); assert.deepStrictEqual([leu, gravou], [1, 0]); assert.strictEqual(C.cota().n, 2); });
  await t('e a seguinte fica para dali a 1 hora, não 10 minutos', () => { assert.strictEqual(C.cota().ate - T, 3600000); });
  await t('voltou de verdade: sai da pausa', async () => { leLim = false; T = C.cota().ate; assert.strictEqual(await C.core.cotaTenta(), true); assert(!C.cota()); await new Promise(r => setTimeout(r, 30)); });
  await t('reabrir em poucos minutos repete a mesma consulta', async () => {
    for (let i = 0; i < 30; i++) d['users/u/voos/v' + i] = voo(i); escutas = []; C.core.startWatch(); await C.reconcile(); await C.reconcile(); const a = JSON.parse(m.loc6u_u_v).desde; assert(a > 0);
    for (let i = 0; i < 3; i++) { T += 300000; escutas = []; C.core.startWatch(); await C.reconcile(); assert.strictEqual(escutas[0], a); } });
  await t('depois de 25 minutos parado avança, sem perder voo novo', async () => { const a = JSON.parse(m.loc6u_u_v).desde; T += 1800000; d['users/u/voos/v99'] = voo(99); escutas = []; C.core.startWatch(); await C.reconcile(); assert(escutas[0] > a); assert(m.loc6_v99); });
  await t('o relatório mostra as leituras por tipo', () => { assert(/^\d+ \(.*voos \d+/.test(C.leituraHoje()), C.leituraHoje()); assert(!/NaN|undefined/.test(C.leituraHoje())); });
  console.log(n + ' verificações'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
