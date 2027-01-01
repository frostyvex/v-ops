/* V-OPS 4.74.0 · regras de /perfis (foto e cargo) no emulador. Contas fictícias. Uso: igual a regras-4_42_0.emulador.js */
const T = require('@firebase/rules-unit-testing'), F = require('firebase/firestore'), fs = require('fs'), path = require('path');
const { assertSucceeds: sim, assertFails: nao } = T, ag = F.serverTimestamp;
(async () => {
  const env = await T.initializeTestEnvironment({ projectId: 'demo-vops', firestore: { host: '127.0.0.1', port: Number(process.env.PORTA || 8085), rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') } });
  await env.clearFirestore();
  const mail = { chefe: 'frostyvex@gmail.com', jinx: 'jinx@zaun.test', vi: 'vi@piltover.test' }, db = {};
  for (const u in mail) db[u] = env.authenticatedContext(u, { email: mail[u], email_verified: true }).firestore();
  db.fora = env.unauthenticatedContext().firestore();
  const J = 'data:image/jpeg;base64,', D = (u, ...p) => F.doc(db[u], ...p);
  const pf = (u, de, x) => F.setDoc(D(u, 'perfis', de), Object.assign({ schema: 1, foto: J + 'A'.repeat(30000), capa: J + 'A'.repeat(80000), google: 'https://lh3.googleusercontent.com/a/x=s96-c', cargo: 'Preposto', upd: ag() }, x));
  let n = 0; const ok = async (nome, ...ps) => { for (const p of ps) await p(); n++; console.log('OK   ' + nome); };
  await ok('cada um grava só o próprio perfil, nem o administrador grava o dos outros', () => sim(pf('jinx', 'jinx')), () => sim(pf('jinx', 'jinx', { foto: '', capa: 'noite', google: '', cargo: '' })), () => sim(pf('chefe', 'chefe')), () => nao(pf('vi', 'jinx')), () => nao(pf('chefe', 'jinx')), () => nao(pf('fora', 'jinx')));
  await ok('foto grande, de outro tipo, link estranho e campo a mais são recusados', () => nao(pf('vi', 'vi', { foto: J + 'A'.repeat(60000) })), () => nao(pf('vi', 'vi', { foto: 'data:image/svg+xml;base64,AAAAAAAAAAAAAA' })), () => nao(pf('vi', 'vi', { foto: 'x' })), () => nao(pf('vi', 'vi', { capa: J + 'A'.repeat(90000) })), () => nao(pf('vi', 'vi', { capa: 'https://evil.test/a' })), () => nao(pf('vi', 'vi', { capa: '"><b>' })), () => nao(pf('vi', 'vi', { google: 'https://evil.test/a' })), () => nao(pf('vi', 'vi', { google: 'https://evil.test/.googleusercontent.com/a' })), () => nao(pf('vi', 'vi', { cargo: 'a'.repeat(41) })), () => nao(pf('vi', 'vi', { adm: true })));
  await ok('a pessoa vê o próprio; só administrador vê o dos outros; ninguém apaga', () => sim(F.getDoc(D('jinx', 'perfis/jinx'))), () => nao(F.getDoc(D('vi', 'perfis/jinx'))), () => nao(F.getDocs(F.collection(db.vi, 'perfis'))), () => sim(F.getDocs(F.collection(db.chefe, 'perfis'))), () => nao(F.deleteDoc(D('chefe', 'perfis/jinx'))));
  await ok('conta banida não troca a foto', () => sim(F.setDoc(D('vi', 'contas/vi'), { schema: 1, email: mail.vi, nome: 'Vi', versao: '4.74.0', on: true, criado: ag(), visto: ag() })), () => sim(F.setDoc(D('chefe', 'acesso/vi'), { schema: 1, estado: 'banido', upd: ag() })), () => nao(pf('vi', 'vi')));
  console.log(n + ' grupos'); await env.cleanup();
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
