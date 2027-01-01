/* V-OPS 4.108.0 · mesmo voo antigo importado em dois aparelhos: fica o mais completo, sem perguntar. Nomes fictícios. */
const path = require('path'), assert = require('assert'), C = require(path.join(__dirname, '..', 'vops-cloud.js'));
const T = new Date(2027, 0, 2, 9).getTime(), m = {}, d = {}, cp = x => JSON.parse(JSON.stringify(x)); let g = 0;
C._store({ get: k => k in m ? m[k] : null, set: (k, v) => (m[k] = String(v), true), del: k => { delete m[k]; }, keys: () => Object.keys(m) }); C._clock(() => T);
C._adapter({ getVoo: async (u, id) => ({ exists: !!d[id], data: d[id] || null }), setVoo: async (u, id, x) => { g++; d[id] = cp(x); }, listVoos: async () => Object.keys(d).map(id => ({ id, data: cp(d[id]) })), watchVoos: () => () => {}, getPrefs: async () => null, setPrefs: async () => {} });
C._setUser({ uid: 'u' });
const voo = (date, x) => Object.assign({ m: { unit: 'MV27', date, etd: '14:25' }, ida: [{ n: 'Ciri de Cintra' }], ret: [] }, x), aqui = (id, x) => { m['loc6_' + id] = JSON.stringify(x); C.core.touch(id); }, la = (id, x) => { d[id] = { id, upd: T - 5, dev: 'outro', rev: 1, schema: 1, data: x }; }, le = id => JSON.parse(m['loc6_' + id]);
(async () => {
  for (let i = 0; i < 50; i++) { aqui('h' + i, voo('10/03/2026')); la('h' + i, voo('10/03/2026', { fin: 1, vdS: { at: 5 }, pouso: '15:10' })); }
  aqui('rico', voo('11/03/2026', { fin: 1, pouso: '16:00' })); la('rico', voo('11/03/2026'));
  aqui('hoje', voo('02/01/2027', { pouso: '1' })); la('hoje', voo('02/01/2027', { obs: 'Axii' }));
  await C.core.flush();
  for (let i = 0; i < 50; i++) assert.strictEqual(le('h' + i).pouso, '15:10');
  assert.strictEqual(d.rico.data.pouso, '16:00'); assert.strictEqual(le('rico').fin, 1);
  const cf = C.state().conflicts; assert.deepStrictEqual(cf.map(x => x.id), ['hoje']);   // voo do dia continua perguntando
  assert.strictEqual(Object.keys(d).filter(k => /^h\d+-c/.test(k)).length, 0); assert(g <= 4, g);
  // depois de sincronizado, mudança dos dois lados continua perguntando, mesmo em voo antigo
  aqui('h1', voo('10/03/2026', { fin: 1, pouso: '17:00' })); d.h1.data.pouso = '18:00'; d.h1.upd = T + 9; await C.core.flush();
  assert(C.state().conflicts.some(x => x.id === 'h1'));
  console.log('OK · 50 voos antigos sem pergunta, fica o mais completo; voo de hoje e voo já sincronizado continuam perguntando'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
