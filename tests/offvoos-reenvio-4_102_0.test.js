/* V-OPS 4.102.0 · a leitura do Offvoos que já está na nuvem não é reenviada ao abrir o app. */
const path = require('path'), assert = require('assert'), C = require(path.join(__dirname, '..', 'vops-cloud.js'));
(async () => {
  const w = {}, g = [], N = { SBJR: { ts: 5 } }; let leu = 0; C._reset();
  C._setUser({ uid: 'jinx', email: 'jinx@zaun.test' });
  C._adapter({ watchOffvoos: (id, cb) => { w[id] = cb; return () => { delete w[id]; }; }, getOffvoos: async id => { leu++; if (id === 'SBVT') throw Error('sem internet'); return N[id] || null; },
    setOffvoos: async (id, d) => { assert(!N[id] || d.ts > N[id].ts, 'as regras recusariam'); N[id] = d; g.push(id + d.ts); } });
  C.core.startOffvoos(); w.ajuste({ ligado: true });
  const e = (i, ts, v) => C.offvoos.enviar(i, '2027-01-01', ts, v || []);
  assert.strictEqual(await e('SBJR', 5), false); assert.deepStrictEqual(g, []);           // já estava lá
  assert.strictEqual(await e('SBJR', 6), true); assert.strictEqual(leu, 1);               // mais nova vai, sem olhar de novo
  assert.deepStrictEqual(await Promise.all([e('SBMI', 7), e('SBMI', 7), e('SBMI', 7)]), [true, false, false]);   // três pedidos juntos, um envio
  assert.strictEqual(await e('SBMI', 8), false);                                            // 4.105.0: programação igual só renova a cada 30 min
  assert.strictEqual(await e('SBMI', 8, [{ num: 'L0L' }]), true);                           // mudou: vai na hora
  assert.strictEqual(await e('SBMI', 8 + 18e5, [{ num: 'L0L' }]), true);
  assert.strictEqual(await e('SBVT', 9), false); assert.strictEqual(await e('SBVT', 9), false); assert.strictEqual(leu, 4);   // falhou: pode tentar de novo
  assert.deepStrictEqual(g, ['SBJR6', 'SBMI7', 'SBMI8', 'SBMI1800008']);
  console.log('OK · leitura repetida do Offvoos não é reenviada');
})().catch(e => { console.error(e); process.exit(1); });
