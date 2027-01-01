/* V-OPS 4.45.0 · regras de /empresas, /vinculos e cadastro separado por empresa no emulador. Contas fictícias. Uso: igual a regras-4_42_0.emulador.js */
const T = require('@firebase/rules-unit-testing'), F = require('firebase/firestore'), fs = require('fs'), path = require('path');
const { assertSucceeds: sim, assertFails: nao } = T, ag = F.serverTimestamp;
(async () => {
  const env = await T.initializeTestEnvironment({ projectId: 'demo-vops', firestore: { host: '127.0.0.1', port: Number(process.env.PORTA || 8085), rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') } });
  await env.clearFirestore();
  const mail = { chefe: 'frostyvex@gmail.com', jinx: 'jinx@zaun.test', vi: 'vi@piltover.test', novo: 'viktor@hexcore.test' }, db = {};
  for (const u in mail) db[u] = env.authenticatedContext(u, { email: mail[u], email_verified: true }).firestore();
  db.fora = env.unauthenticatedContext().firestore();
  await env.withSecurityRulesDisabled(async c => { const d = c.firestore(); await F.setDoc(F.doc(d, 'equipe', mail.jinx), {}); await F.setDoc(F.doc(d, 'pax/p1'), { schema: 1, k: 'a', u: 1 }); });
  const D = (u, ...p) => F.doc(db[u], ...p), URL1 = 'https://script.google.com/macros/s/' + 'h'.repeat(30) + '/exec';
  const emp = (u, id, x) => F.setDoc(D(u, 'empresas', id), Object.assign({ schema: 1, nome: 'Hextech', planilha: URL1, equipes: [{ id: 'piltover', nome: 'Piltover', vdrops: false }], upd: ag() }, x));
  const vin = (u, de, x) => F.setDoc(D(u, 'vinculos', de), Object.assign({ schema: 1, emp: 'hextech', nome: 'Hextech', equipes: ['piltover'], em: 1, upd: ag() }, x));
  const pax = { schema: 1, k: 'ekko', u: 2, n: 'Ekko' }, lista = (u, ...p) => F.getDocs(F.query(F.collection(db[u], ...p), F.where('u', '>', 0)));
  let n = 0; const ok = async (nome, ...ps) => { for (const p of ps) await p(); n++; console.log('OK   ' + nome); };
  await ok('só administrador muda a lista de empresas', () => sim(emp('chefe', 'hextech')), () => sim(emp('chefe', 'zaun', { planilha: '', equipes: [] })), () => nao(emp('jinx', 'hextech')), () => nao(emp('novo', 'x')), () => nao(F.deleteDoc(D('jinx', 'empresas/zaun'))), () => sim(F.deleteDoc(D('chefe', 'empresas/zaun'))));
  await ok('link estranho e campo a mais (senha) são recusados', () => nao(emp('chefe', 'hextech', { planilha: 'https://evil.test/exec' })), () => nao(emp('chefe', 'hextech', { planilha: URL1 + '?x' })), () => nao(emp('chefe', 'hextech', { senha: 'x' })), () => nao(emp('chefe', 'Hex Tech')));
  await ok('quem entra lê a lista; sem conta, não', () => sim(F.getDocs(F.collection(db.novo, 'empresas'))), () => nao(F.getDocs(F.collection(db.fora, 'empresas'))));
  await ok('cada um muda o próprio vínculo; administrador muda o de todos', () => sim(vin('vi', 'vi')), () => sim(vin('vi', 'vi', { emp: '-', equipes: [] })), () => nao(vin('vi', 'jinx')), () => sim(vin('chefe', 'vi')), () => nao(F.getDoc(D('jinx', 'vinculos/vi'))), () => sim(F.getDocs(F.collection(db.chefe, 'vinculos'))), () => nao(F.getDocs(F.collection(db.vi, 'vinculos'))), () => nao(vin('vi', 'vi', { emp: '../x' })));
  await ok('escolher a empresa não abre cadastro nenhum', () => nao(lista('vi', 'pax')), () => nao(lista('vi', 'empresas', 'hextech', 'pax')));
  await ok('equipe antiga, sem empresa marcada, continua na Locatrans', () => sim(lista('jinx', 'pax')), () => sim(F.setDoc(D('jinx', 'pax/p2'), pax)), () => nao(lista('jinx', 'empresas', 'hextech', 'pax')));
  const eq = (u, m, e) => F.setDoc(D(u, 'equipe', m), Object.assign({ schema: 1, upd: ag() }, e));
  await ok('equipe de outra empresa só vê o cadastro dela', () => nao(eq('vi', mail.vi, { emp: 'hextech' })), () => sim(eq('chefe', mail.vi, { emp: 'hextech' })), () => sim(F.setDoc(D('vi', 'empresas/hextech/pax/p1'), pax)), () => sim(lista('vi', 'empresas', 'hextech', 'pax')), () => nao(lista('vi', 'pax')), () => nao(F.setDoc(D('vi', 'pax/p3'), pax)), () => nao(lista('vi', 'empresas', 'locatrans', 'pax')), () => nao(F.deleteDoc(D('vi', 'empresas/hextech/pax/p1'))));
  await ok('mudar de empresa troca o cadastro', () => sim(eq('chefe', mail.vi, {})), () => sim(lista('vi', 'pax')), () => nao(lista('vi', 'empresas', 'hextech', 'pax')));
  await ok('conta banida perde tudo', () => sim(F.setDoc(D('vi', 'contas/vi'), { schema: 1, email: mail.vi, nome: 'Vi', versao: '4.45.0', on: true, criado: ag(), visto: ag() })), () => sim(F.setDoc(D('chefe', 'acesso/vi'), { schema: 1, estado: 'banido', upd: ag() })), () => nao(F.getDocs(F.collection(db.vi, 'empresas'))), () => nao(vin('vi', 'vi')), () => nao(lista('vi', 'pax')));
  const V = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8').match(/REGRAS (\S+)/)[1];
  await ok('a versão das regras responde só ao próprio número, até sem conta', () => sim(F.getDoc(D('fora', 'regras', V))), () => nao(F.getDoc(D('fora', 'regras', '4.45.0'))), () => nao(F.getDocs(F.collection(db.fora, 'regras'))), () => nao(F.setDoc(D('chefe', 'regras', V), { a: 1 })));
  console.log(n + ' grupos'); await env.cleanup();
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
