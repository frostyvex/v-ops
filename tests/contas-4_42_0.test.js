/* V-OPS 4.42.0 · contas, castigo, banimento, aprovação e mensalidade. Contas fictícias. */
const path = require('path'), assert = require('assert');
const V = require(path.join(__dirname, '..', 'vops-contas.js')), api = require(path.join(__dirname, '..', 'vops-cloud.js')), C = api.core;
const d = (a, m, x) => new Date(a, m - 1, x, 15, 0);
let n = 0; const t = async (nome, f) => { try { await f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
let mem = {};
api._store({ get: k => k in mem ? mem[k] : null, set: (k, v) => { mem[k] = String(v); return true; }, del: k => { delete mem[k]; }, keys: () => Object.keys(mem) });
const tick = () => new Promise(r => setTimeout(r, 5));
(async () => {
  await t('pago vale até o dia 9 do mês seguinte; renovar adiantado soma um mês; vencido recomeça', () => {
    assert.strictEqual(V.proximo(null, d(2027, 1, 10)), '2027-02-09'); assert.strictEqual(V.proximo(null, d(2026, 12, 31)), '2027-01-09');
    assert.strictEqual(V.proximo({ tipo: 'pago', ate: '2027-01-09' }, d(2027, 1, 8)), '2027-02-09'); assert.strictEqual(V.proximo({ tipo: 'pago', ate: '2027-01-09' }, d(2027, 1, 9)), '2027-02-09');
    assert.strictEqual(V.proximo({ tipo: 'pago', ate: '2027-01-09' }, d(2027, 1, 31)), '2027-02-09'); assert.strictEqual(V.proximo({ tipo: 'pago', ate: '2026-12-09' }, d(2026, 12, 9)), '2027-01-09');
  });
  await t('etiqueta: em dia, perto, último dia, vencida no dia 10, isento e sem etiqueta', () => {
    const m = { tipo: 'pago', ate: '2027-02-09' }, k = x => V.etiqueta(m, x).k;
    assert.strictEqual(k(d(2027, 2, 5)), 'ok'); assert.strictEqual(k(d(2027, 2, 6)), 'perto'); assert.strictEqual(k(d(2027, 2, 9)), 'perto'); assert.strictEqual(k(d(2027, 2, 10)), 'ruim');
    assert.strictEqual(V.etiqueta({ tipo: 'isento' }, d(2027, 2, 10)).t, 'Isento'); assert.strictEqual(V.etiqueta({ tipo: 'aberto' }, d(2027, 2, 10)).k, 'ruim'); assert.strictEqual(V.etiqueta(null, d(2027, 2, 10)).k, 'nada');
  });
  await t('lista: online só com sinal recente; bloqueada não conta; administrador sem mensalidade nem bloqueio', () => {
    const a = 1e12, L = V.montar({ contas: { x: { email: 'jinx@zaun.test', visto: a - 60000, on: true }, y: { email: 'vi@zaun.test', visto: a - 400000, on: true }, z: { email: 'silco@zaun.test', visto: a, on: true }, w: { email: 'yen@vengerberg.test', visto: a, on: false } }, acesso: { z: { estado: 'castigo', ate: a + 1 }, y: { estado: 'castigo', ate: a - 1 }, w: { estado: 'banido' } }, mensalidade: {}, admins: { 'yen@vengerberg.test': {} } }, { agora: a, eu: 'x', principal: () => false });
    const g = u => L.find(x => x.uid === u); assert.strictEqual(L[0].uid, 'x'); assert(g('x').online && g('x').eu && !g('y').online && !g('z').online && !g('w').online);
    assert.strictEqual(g('z').bloqueio, 'castigo'); assert.strictEqual(g('y').bloqueio, ''); assert(g('w').adm && !g('w').bloqueio && g('w').et === null);
  });
  await t('cálculo do bloqueio', () => {
    assert.strictEqual(C.calcBloqueio(null, false, 5), null); assert.strictEqual(C.calcBloqueio(null, true, 5).tipo, 'espera'); assert.strictEqual(C.calcBloqueio({ estado: 'liberado' }, true, 5), null);
    assert.strictEqual(C.calcBloqueio({ estado: 'castigo', ate: 9 }, true, 5).ate, 9); assert.strictEqual(C.calcBloqueio({ estado: 'castigo', ate: 5 }, false, 5), null); assert.strictEqual(C.calcBloqueio({ estado: 'banido' }, false, 5).tipo, 'banido');
  });
  const monta = (extra) => { const w = {}; const ad = Object.assign({ watchVoos: () => () => {}, listVoos: async () => [], getPrefs: async () => null, setPrefs: async () => {}, getVoo: async () => ({ exists: false }), setVoo: async () => {}, getAdmin: async () => false, watchUm: (c, id, cb) => { w[c] = cb; return () => {}; }, marcaConta: async () => {} }, extra); api._adapter(ad); return w; };
  await t('banir guarda os dados da conta fora de vista; desbanir devolve, inclusive voo que não tinha subido', async () => {
    mem = { loc6_a1: JSON.stringify({ m: { unit: 'MV22' }, ida: [], ret: [] }), loc6i: '[{"id":"a1"}]', loc6u_last: 'jinx', loc6u_dono: 'jinx', loc6_key: 'K', loc6u_jinx_q: '[{"id":"a1","op":"set","upd":1}]' };
    api._reset(); const w = monta(); C.onSignedIn({ uid: 'jinx', email: 'jinx@zaun.test' }); w.config(null); w.acesso(null); await tick();
    assert.strictEqual(api.state().uid, 'jinx');
    w.acesso({ estado: 'banido' }); await tick();
    assert.strictEqual(api.state().uid, null); assert(!('loc6_a1' in mem) && !('loc6_key' in mem)); assert.strictEqual(api.state().bloq.tipo, 'banido');
    api._reset(); const w2 = monta(); C.onSignedIn({ uid: 'jinx', email: 'jinx@zaun.test' }); assert.strictEqual(api.state().uid, null, 'reabrir continua bloqueado, mesmo sem internet');
    w2.acesso({ estado: 'liberado' }); await tick();
    assert.strictEqual(api.state().uid, 'jinx'); assert('loc6_a1' in mem); assert.strictEqual(mem.loc6_key, 'K'); assert(!('loc6u_bloq' in mem));
  });
  await t('segunda aba não grava cópia vazia por cima da primeira', async () => {
    mem = { loc6u_last: 'vi', loc6u_dono: 'vi' }; api._reset(); const w = monta(); C.onSignedIn({ uid: 'vi', email: 'vi@zaun.test' });
    mem.loc6u_vi = '{"voos":{"b1":{}}}'; mem.loc6u_bloq = '{"uid":"vi","tipo":"banido","ate":0}'; w.config(null); w.acesso({ estado: 'banido' }); await tick();
    assert.strictEqual(mem.loc6u_vi, '{"voos":{"b1":{}}}');
  });
  await t('administrador nunca é bloqueado na tela', async () => {
    for (const [e, adm] of [['frostyvex@gmail.com', false], ['yen@vengerberg.test', true]]) { mem = {}; api._reset(); const w = monta({ getAdmin: async () => adm }); C.onSignedIn({ uid: 'q', email: e }); w.config({ aprovar: true }); w.acesso(null); await tick(); assert.strictEqual(api.state().uid, 'q'); w.acesso({ estado: 'banido' }); await tick(); assert.strictEqual(api.state().uid, 'q'); }
  });
  await t('sem as regras novas publicadas, ninguém é bloqueado', async () => {
    mem = {}; api._reset(); monta({ watchUm: (c, i, cb, er) => { er(new Error('permission-denied')); return () => {}; }, marcaConta: async () => { throw new Error('x'); } }); C.onSignedIn({ uid: 'vi', email: 'vi@zaun.test' }); await tick(); assert.strictEqual(api.state().uid, 'vi');
  });
  await t('conta comum não consegue bloquear pela API', async () => { mem = {}; api._reset(); monta({ setDocHora: async () => { throw new Error('chegou'); } }); api._setUser({ uid: 'vi', email: 'vi@zaun.test' }); await assert.rejects(api.contas.banir('jinx'), /sem permissão/); });
  console.log(n + ' verificações'); process.exit();
})();
