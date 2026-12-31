/* V-OPS 4.39.0 · troca de conta no mesmo aparelho, administradores extras e saída. Dados fictícios. */
const path = require('path'), fs = require('fs'), assert = require('assert');
const api = require(path.join(__dirname, '..', 'vops-cloud.js')), C = api.core;
let mem = {}, n = 0;
const t = async (nome, f) => { try { await f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
const zera = o => { mem = Object.assign({}, o); api._reset(); };
api._store({ get: k => k in mem ? mem[k] : null, set: (k, v) => { mem[k] = String(v); return true; }, del: k => { delete mem[k]; }, keys: () => Object.keys(mem) });
const perfil = (nome, u) => JSON.stringify({ name: nome, updatedAt: u });
(async () => {
  await t('conta nova não herda chave da equipe nem avisos, e o perfil dela na nuvem vale mais', () => {
    zera({ loc6u_dono: 'geralt', loc6_key: 'K', loc6_since: '9', vops_avisos_v1: '{"a":[]}', vops_preposto_nome: 'Geralt de Rivia', vops_preposto_profile_v1: perfil('Geralt de Rivia', 50) });
    C.trocaConta('jinx');
    assert(!('loc6_key' in mem) && !('loc6_since' in mem) && !('vops_avisos_v1' in mem));
    assert.strictEqual(mem.vops_preposto_nome, 'Geralt de Rivia'); assert.strictEqual(JSON.parse(mem.vops_preposto_profile_v1).updatedAt, 0);
    mem.vops_preposto_nome = 'Jinx de Zaun'; mem.vops_preposto_profile_v1 = perfil('Jinx de Zaun', 99);
    C.trocaConta('geralt');
    assert.strictEqual(mem.loc6_key, 'K'); assert.strictEqual(mem.vops_preposto_nome, 'Geralt de Rivia'); assert.strictEqual(JSON.parse(mem.vops_preposto_profile_v1).updatedAt, 50);
    C.trocaConta('jinx'); assert(!('loc6_key' in mem)); assert.strictEqual(mem.vops_preposto_nome, 'Jinx de Zaun');
  });
  await t('sair desativa a chave; a mesma conta recebe de volta, outra não', () => {
    zera({ loc6u_dono: 'geralt', loc6_key: 'K', vops_preposto_nome: 'Geralt de Rivia' });
    C.guardaConta('geralt'); assert(!('loc6_key' in mem)); assert(mem.vops_preposto_nome);
    const saiu = Object.assign({}, mem);
    C.trocaConta('geralt'); assert.strictEqual(mem.loc6_key, 'K');
    mem = saiu; C.trocaConta('jinx'); assert(!('loc6_key' in mem)); C.trocaConta('geralt'); assert.strictEqual(mem.loc6_key, 'K');
  });
  await t('apagar do aparelho preserva a cópia de outra conta e o tema', () => {
    zera({ loc6u_geralt: '{}', loc6u_geralt_q: '[]', loc6u_jinx: '{}', loc6u_jinx_q: '[1]', loc6t: 'x', loc6_key: 'K', vops_offvoos_link: 'L', outro: '1' });
    C.apagaAparelho('geralt'); assert.deepStrictEqual(Object.keys(mem).sort(), ['loc6t', 'loc6u_jinx', 'loc6u_jinx_q', 'outro']);
  });
  await t('não apaga do aparelho com voo pendente', async () => {
    zera({ loc6u_geralt_q: '[{"op":"set","id":"a1"}]', loc6_a1: '{}' }); api._setUser({ uid: 'geralt', email: 'geralt@kaermorhen.test' });
    assert.strictEqual(C.pendentes(), 1); assert.strictEqual(await api.signOutNow(true), false); assert('loc6_a1' in mem);
  });
  await t('administrador extra vem do documento /admins; erro ou ausência não promove', async () => {
    for (const [r, quer] of [[() => Promise.resolve(true), true], [() => Promise.resolve(false), false], [() => Promise.reject(new Error('x')), false]]) {
      zera({}); let pedido = ''; api._setUser({ uid: 'jinx', email: 'Jinx@Zaun.test' }); api._adapter({ getAdmin: e => { pedido = e; return r(); } });
      await C.loadAdmin(); assert.strictEqual(api.isAdmin(), quer); assert.strictEqual(pedido, 'jinx@zaun.test');
    }
  });
  await t('só o e-mail principal está no código e nas regras', () => {
    ['vops-cloud.js', 'firestore.rules', 'index.html'].forEach(f => { const m = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').match(/[\w.]+@gmail\.com/g) || []; assert(m.every(x => x === 'frostyvex@gmail.com'), f); });
  });
  console.log(n + ' verificações');
})();
