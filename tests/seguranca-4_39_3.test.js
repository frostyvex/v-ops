/* V-OPS 4.39.3 · backup com id adulterado e documento vindo do cadastro da equipe. Dados fictícios. */
const path = require('path'), assert = require('assert');
const api = require(path.join(__dirname, '..', 'vops-cloud.js')), C = api.core;
let mem = {}, n = 0;
const t = async (nome, f) => { try { await f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
const zera = () => { mem = {}; api._reset(); };
api._store({ get: k => k in mem ? mem[k] : null, set: (k, v) => { mem[k] = String(v); return true; }, del: k => { delete mem[k]; }, keys: () => Object.keys(mem) });
const voo = () => ({ m: { date: '01/01/2099', unit: 'MV22' }, ida: [{ n: 'Ahri Fox' }], ret: [], ok: true });
const bk = (id, extra) => Object.assign({ app: 'V-OPS', voos: { [id]: voo() } }, extra);
(async () => {
  await t('backup normal entra, inclusive cópia de conflito e próximo voo', async () => {
    zera(); const r = await C.importBackup(bk('mabc12-c1x', { programados: [{ id: 'mabc13', voo: '1' }] }), {});
    assert(r.ok, JSON.stringify(r)); assert('loc6_mabc12-c1x' in mem); assert.strictEqual(JSON.parse(mem.loc6_pv).length, 1);
  });
  await t('id adulterado é recusado e nada é gravado', async () => {
    for (const id of ["a'b", 'a"b', '<b>x', 'a b', 'pm', 'pv']) {
      zera(); const r = await C.importBackup(bk(id), {});
      assert.strictEqual(r.ok, false, id); assert.deepStrictEqual(mem, {}, id);
    }
    zera(); const r = await C.importBackup(bk('a1', { programados: [{ id: "a'b" }] }), {});
    assert.strictEqual(r.ok, false); assert.deepStrictEqual(mem, {});
  });
  await t('documento guarda só o final', () => {
    const m = C.mergePrefsData({}, { pm: { x: { n: 'Jinx', u: 5, d: '111.222.088-09' }, y: { n: 'Vi', u: 5, d: '08809' }, z: { n: 'Ekko', u: 5, d: '<b>' } } });
    assert.strictEqual(m.pm.x.d, '08809'); assert.strictEqual(m.pm.y.d, '08809'); assert.strictEqual(m.pm.z.d, 'B');
  });
  console.log(n + '/3');
})();
