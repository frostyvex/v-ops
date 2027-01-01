/* V-OPS 4.105.0 · gastar menos leituras e gravações do Firestore sem perder nada. Nomes fictícios. */
const path = require('path'), assert = require('assert'), C = require(path.join(__dirname, '..', 'vops-cloud.js'));
let T = Date.parse('2027-01-04T12:00:00Z'), n = 0; const m = {}, d = {}, cp = x => JSON.parse(JSON.stringify(x));
C._store({ get: k => k in m ? m[k] : null, set: (k, v) => (m[k] = String(v), true), del: k => { delete m[k]; }, keys: () => Object.keys(m) }); C._clock(() => T);
let listas = [], escutas = [], cb = null, prefs = null, pLe = 0, cache = false;
C._adapter({ getVoo: async (u, id) => ({ exists: !!d[id], data: d[id] || null }), setVoo: async (u, id, x) => { d[id] = cp(x); },
  listVoos: async (u, s) => { listas.push(s); const r = Object.keys(d).filter(i => !s || d[i].upd > s).map(id => ({ id, data: cp(d[id]) })); r.cache = cache; return r; },
  watchVoos: (u, f, e, s) => { escutas.push(s); cb = f; f(Object.keys(d).filter(i => !s || d[i].upd > s).map(id => ({ id, type: 'added', data: cp(d[id]) }))); return () => {}; },
  getPrefs: async () => prefs, setPrefs: async () => {}, updatePrefs: async (u, f) => { pLe++; return prefs = f(prefs); } });
const voo = x => ({ m: { unit: 'MV26', etd: '14:25', date: '30/12/2026' }, ida: [{ n: 'Jinx de Zaun', c: x }], ret: [] }), nuvem = (id, x) => { d[id] = { id, upd: T, dev: 'outro', rev: 1, schema: 1, data: voo(x) }; };
const abre = () => { C._setUser({ uid: 'u' }); C.core.startWatch(); return C.reconcile(); }, t = async (nome, f) => { await f(); n++; console.log('OK   ' + nome); };
(async () => {
  for (let i = 0; i < 5; i++) nuvem('v' + i, 'a');
  await t('primeira vez: lê tudo, e depois passa a escutar só o que mudar', async () => { await abre(); assert.deepStrictEqual(listas, [0]); assert.deepStrictEqual(escutas, [0, T - 7200000]); assert(m.loc6_v4); });
  await t('abriu de novo: só o que mudou depois da última vez', async () => { T += 864e5; nuvem('v9', 'b'); d.v1 = { id: 'v1', del: 1, upd: T, dev: 'outro', schema: 1 }; listas = []; escutas = []; await abre(); assert(escutas[0] > 0 && escutas.length === 1); assert(listas.every(x => x > 0)); assert(m.loc6_v9 && !m.loc6_v1 && m.loc6_v4); });
  await t('"saiu da lista" na consulta parcial não apaga o voo', () => { cb([{ id: 'v4', type: 'removed', data: d.v4 }]); assert(m.loc6_v4); });
  await t('resposta sem internet não conta como vista', async () => { const a = m.loc6u_u_v; T += 1000; cache = true; await C.reconcile(); assert.strictEqual(m.loc6u_u_v, a); cache = false; await C.reconcile(); assert.notStrictEqual(m.loc6u_u_v, a); });
  await t('faltou um voo no aparelho: lê tudo e ele volta', async () => { delete m.loc6_v3; escutas = []; await abre(); assert.strictEqual(escutas[0], 0); assert(m.loc6_v3); });
  await t('uma vez por semana confere tudo', async () => { T += 8 * 864e5; escutas = []; await abre(); assert.strictEqual(escutas[0], 0); });
  await t('memórias iguais: não lê nem grava de novo; mudou, grava', async () => { m.loc6_pm = JSON.stringify({ vi: { n: 'Vi', e: 'MMS', u: 5 } }); await C.core.pushPrefs(); const a = pLe; for (let i = 0; i < 5; i++) await C.core.pushPrefs(); assert.strictEqual(pLe, a); m.loc6_pm = JSON.stringify({ vi: { n: 'Vi', e: 'ASA', u: 6 } }); await C.core.pushPrefs(); assert.strictEqual(pLe, a + 1); assert.strictEqual(prefs.pm.vi.e, 'ASA'); });
  await t('dois aparelhos com as listas em ordem diferente param na ordem da nuvem', () => { const a = { ce: ['X', 'Y'] }, b = { ce: ['Y', 'X', 'Z'] }; assert.deepStrictEqual(C.core.mergePrefsData(a, b).ce, ['X', 'Y', 'Z']); });
  await t('o relatório mostra as gravações do dia por tipo', () => { assert(/^\d+ \(.*memórias \d/.test(C.gastoHoje()), C.gastoHoje()); });
  console.log(n + ' verificações'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
