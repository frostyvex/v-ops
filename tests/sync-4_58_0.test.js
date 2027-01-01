/* V-OPS 4.58.0 · aviso de conflito só com diferença real. Nuvem falsa que, como o Firestore, devolve os campos em ordem alfabética. Nomes fictícios. */
const path = require('path'), assert = require('assert'), R = f => path.join(__dirname, '..', f), MOD = R('vops-cloud.js'), U = require(R('vops-uso.js'));
const ord = v => Array.isArray(v) ? v.map(ord) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ord(v[k])])) : v, cp = v => JSON.parse(JSON.stringify(v));
let T = 1e12, n = 0; const t = async (nome, f) => { try { await f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
function nuvem() { const d = {}; let g = 0; return { d, get g() { return g; }, antes: null, ad() { const c = this; return { getVoo: async (u, id) => ({ exists: !!d[id], data: d[id] ? cp(d[id]) : null }), setVoo: async (u, id, x) => { if (c.antes) { const f = c.antes; c.antes = null; f(); } g++; d[id] = ord(cp(x)); }, listVoos: async () => Object.keys(d).map(id => ({ id, data: cp(d[id]) })), watchVoos: () => () => {}, getPrefs: async () => null, setPrefs: async () => {}, updatePrefs: async (u, f) => f(null) }; } }; }
function aparelho(c) {
  delete require.cache[require.resolve(MOD)]; const a = require(MOD), m = {};
  a._store({ get: k => k in m ? m[k] : null, set: (k, v) => (m[k] = String(v), true), del: k => { delete m[k]; }, keys: () => Object.keys(m) }); a._clock(() => T += 10); a._adapter(c.ad()); a._setUser({ uid: 'u', email: 'vi@zaun.test' });
  const o = { a, m, le: id => JSON.parse(m['loc6_' + id] || 'null'), mexe(id, f) { const v = o.le(id) || {}; f(v); m['loc6_' + id] = JSON.stringify(v); a.core.touch(id); }, envia: () => a.core.flush(), recebe: () => { a.core.onRemoteChanges(Object.keys(c.d).map(id => ({ id, type: 'modified', data: cp(c.d[id]) }))); return new Promise(r => setTimeout(r, 15)); }, conf: () => a.state().conflicts };
  return o;
}
const base = v => Object.assign(v, { m: { unit: 'MV26', prefix: 'PR-XXX', etd: '14:25', date: '30/12/2026' }, ok: true, ida: ['Jinx de Zaun', 'Vi de Piltover', 'Geralt de Rívia'].map(x => ({ n: x, e: 'MMS', k: 0 })), ret: [], al: [], tab: 'ck' });
const par = async () => { const c = nuvem(), A = aparelho(c), B = aparelho(c); A.mexe('v1', base); await A.envia(); await B.recebe(); return { c, A, B }; };
(async () => {
  await t('voo idêntico não é reenviado, mesmo com os campos em outra ordem', async () => { const { c, A, B } = await par(), g = c.g; for (let i = 0; i < 4; i++) for (const x of [A, B]) { await x.a.reconcile(); await x.envia(); await x.recebe(); } assert.strictEqual(c.g, g); assert(!A.conf().length && !B.conf().length); });
  await t('abrir o voo ou trocar de aba não envia nem muda a aba do outro', async () => { const { c, A, B } = await par(), g = c.g; A.mexe('v1', v => { v.tab = 'st'; }); await A.envia(); assert.strictEqual(c.g, g); B.mexe('v1', v => { v.ida[0].k = 1; }); await B.envia(); await A.recebe(); assert(A.le('v1').tab === 'st' && A.le('v1').ida[0].k === 1); });
  await t('mesma mudança feita nos dois não pergunta', async () => { const { A, B } = await par(); A.mexe('v1', v => { v.ida[1].k = 1; v.fin = 1; v.finAt = 1; }); B.mexe('v1', v => { v.ida[1].k = 1; v.fin = 1; v.finAt = 2; v.dup = ''; v.dImg = { s: 'x', g: 2 }; }); await A.envia(); await B.envia(); await A.recebe(); assert(!A.conf().length && !B.conf().length); });
  await t('mudança só em um lado passa sem perguntar, mesmo marcada para envio', async () => { const { A, B } = await par(); A.mexe('v1', v => { v.ida[2].c = 'Bruxo'; }); await A.envia(); B.mexe('v1', v => { v.ida[0].k = 1; }); B.mexe('v1', v => { v.ida[0].k = 0; }); await B.envia(); assert(B.le('v1').ida[2].c === 'Bruxo' && !B.conf().length); });
  await t('os dois mudaram de verdade: pergunta uma vez, guarda as duas e diz o que mudou', async () => {
    const { A, B } = await par(); A.mexe('v1', v => { v.ida[0].k = 1; }); B.mexe('v1', v => { v.ida[1].c = 'Lutadora'; }); await A.envia(); await Promise.all([B.envia(), B.recebe()]); assert.strictEqual(B.conf().length, 1);
    const k = B.conf()[0], L = B.a.core.difs(B.le(k.mainSide === 'local' ? k.id : k.copyId), B.le(k.mainSide === 'local' ? k.copyId : k.id)); assert.deepStrictEqual(L, [{ t: 'Jinx de Zaun, check-in', a: 'não marcado', b: 'marcado' }, { t: 'Vi de Piltover, cargo', a: 'Lutadora', b: 'vazio' }]);
    await A.recebe(); assert(A.le(k.copyId)); await B.a.resolveConflict(k.copyId, 'local'); await B.envia(); await A.recebe(); assert(!A.le(k.copyId) && A.le('v1').ida[1].c === 'Lutadora' && !A.conf().length);
  });
  await t('o que a pessoa muda durante o envio também sobe', async () => { const { c, A } = await par(); A.mexe('v1', v => { v.ida[0].k = 1; }); c.antes = () => A.mexe('v1', v => { v.ida[1].k = 1; }); await A.envia(); assert.strictEqual(JSON.parse(A.m.loc6u_u_q).length, 1); await A.envia(); assert(c.d.v1.data.ida[1].k === 1); });
  await t('mudança que ficou fora da fila é achada', async () => { const { c, A } = await par(), v = A.le('v1'); v.ida[2].k = 1; A.m.loc6_v1 = JSON.stringify(v); await A.a.reconcile(); await A.envia(); assert(c.d.v1.data.ida[2].k === 1); });
  await t('apagar e desfazer sem internet mantém o voo', async () => { const { c, A } = await par(); A.a.core.touchDelete('v1'); A.a.core.touch('v1', true); await A.envia(); assert(!c.d.v1.del); });
  await t('cópia idêntica antiga sai sozinha; a diferente fica', async () => {
    const { c, A } = await par(), d = A.le('v1'), x = cp(d); x.ida[0].k = 1;
    for (const [id, v] of [['v1-cmjabcde1', d], ['v1-cmjabcde2', x]]) { A.m['loc6_' + id] = JSON.stringify(v); c.d[id] = ord({ id, upd: T, dev: 'z', data: cp(v) }); }
    await A.a.reconcile(); await A.envia(); assert(!A.le('v1-cmjabcde1') && c.d['v1-cmjabcde1'].del === 1 && A.le('v1-cmjabcde2') && !c.d['v1-cmjabcde2'].del);
  });
  await t('monitor: soma e média por tipo de aparelho; não aparece como tela', () => {
    const D = [{ uid: 'a', dev: '1', so: 'iOS 18', telas: { dash: 1, sEnv: 4, sPerda: 1 } }, { uid: 'a', dev: '1', so: 'iOS 18', telas: { sEnv: 1 } }, { uid: 'a', dev: '2', so: 'Android 16', telas: { sEnv: 2 } }, { uid: 'b', dev: '3', so: 'Windows 11', telas: null }], Y = U.sincronia(D);
    assert(Y.length === 2 && Y[0].aparelhos === 1 && Y[0].ruim === 1 && Y[0].linhas[0].media === '2,5' && !Y[1].ruim); assert.strictEqual(U.telasUsadas(D).length, 1);
  });
  console.log(n + ' verificações');
})();
