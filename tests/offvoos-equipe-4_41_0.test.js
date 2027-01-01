/* V-OPS 4.41.0 · leitura do Offvoos vinda da equipe: só passa o que tem formato conhecido. */
const path = require('path'), assert = require('assert');
const P = require(path.join(__dirname, '..', 'vops-programacao.js')), C = require(path.join(__dirname, '..', 'vops-cloud.js'));
const bom = { num: '900000001', etd: '07:30', dep: '', prefix: 'PR-XYZ', model: 'AW139', cia: 'Líder', dests: [{ c: 'FPCA', n: 'FPSO Cidade de Caraguatatuba' }], sit: 'checkin', pouso: '', pousoPrev: '~08:00', unit: 'ERRADA', extra: 1 };
let L = P.daEquipe(JSON.stringify([bom, { num: '1', etd: 'x' }, null, Object.assign({}, bom, { num: '"><img>', prefix: '<b>', sit: 'constructor', dests: [{ c: { a: 1 } }, { c: 'P-68', n: 5 }] })]));
assert.strictEqual(L.length, 2); assert.strictEqual(L[0].unit, 'MV27'); assert(!('extra' in L[0])); assert.strictEqual(L[0].pousoPrev, '');
assert.strictEqual(L[1].num, ''); assert.strictEqual(L[1].prefix, ''); assert.strictEqual(L[1].sit, 'previsto'); assert.deepStrictEqual(L[1].dests, [{ c: 'P-68', n: '' }]);
assert.deepStrictEqual(P.daEquipe('{'), []); assert.deepStrictEqual(P.daEquipe('{"a":1}'), []);
(async () => {
  const w = {}, g = [], api = C; api._reset();
  api._setUser({ uid: 'jinx', email: 'jinx@zaun.test' }); api._adapter({ watchOffvoos: (id, cb) => { w[id] = cb; return () => { delete w[id]; }; }, getOffvoos: async () => null, setOffvoos: async (id, d) => { g.push([id, d]); } });
  api.core.startOffvoos(); assert.strictEqual(await api.offvoos.enviar('SBJR', '2026-12-31', 5, []), false);
  api.offvoos.observar('SBJR'); assert(!w.SBJR);
  w.ajuste({ ligado: true }); api.offvoos.observar('SBJR'); assert(w.SBJR); api.offvoos.observar('SBMI'); assert(w.SBMI && !w.SBJR);
  api.offvoos.observar(['SBJR', 'SBMI', 'SBCB']); assert(w.SBJR && w.SBMI && w.SBCB); api.offvoos.observar('SBMI'); assert(w.SBMI && !w.SBJR && !w.SBCB);
  assert.strictEqual(await api.offvoos.enviar('SBMI', '2026-12-31', 5, [bom]), true); assert.strictEqual(await api.offvoos.enviar('SBMI', '2026-12-31', 5, [bom]), false);
  assert.deepStrictEqual(Object.keys(g[0][1]).sort(), ['dia', 'schema', 'ts', 'txt']); await assert.rejects(api.offvoos.ligar(true));
  w.ajuste({ ligado: false }); assert(!w.SBMI); console.log('OK · leitura da equipe');
})().catch(e => { console.error(e); process.exit(1); });
