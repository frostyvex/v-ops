/* V-OPS 4.42.0 · regras do Firestore no emulador: castigo, banimento, aprovação e mensalidade. Contas fictícias.
   Precisa de firebase-tools@13, firebase e @firebase/rules-unit-testing@3 numa pasta fora do repositório (NODE_PATH).
   Uso: firebase emulators:exec --only firestore --project demo-vops "node tests/regras-4_42_0.emulador.js" */
const T = require('@firebase/rules-unit-testing'), F = require('firebase/firestore'), fs = require('fs'), path = require('path');
const { assertSucceeds: sim, assertFails: nao } = T, h = 3600000;
(async () => {
  const env = await T.initializeTestEnvironment({ projectId: 'demo-vops', firestore: { host: '127.0.0.1', port: 8085, rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') } });
  await env.clearFirestore();
  const mail = { chefe: 'frostyvex@gmail.com', yen: 'yen@vengerberg.test', jinx: 'jinx@zaun.test', vi: 'vi@zaun.test' }, db = {};
  for (const u in mail) db[u] = env.authenticatedContext(u, { email: mail[u], email_verified: true }).firestore();
  const D = (u, ...p) => F.doc(db[u], ...p), ag = F.serverTimestamp, semRegra = f => env.withSecurityRulesDisabled(c => f(c.firestore()));
  await semRegra(async a => { await F.setDoc(F.doc(a, 'admins', mail.yen), {}); await F.setDoc(F.doc(a, 'equipe', mail.jinx), {}); await F.setDoc(F.doc(a, 'offvoos/ajuste'), { schema: 1, ligado: true, upd: 1 }); });
  const cartao = (u, x) => Object.assign({ schema: 1, email: mail[u], nome: u, versao: '4.42.0', on: true, criado: ag(), visto: ag() }, x);
  const acesso = (quem, alvo, x) => F.setDoc(D(quem, 'acesso', alvo), Object.assign({ schema: 1, upd: ag() }, x)), em = ms => new Date(Date.now() + ms);
  const voo = u => F.setDoc(D(u, 'users', u, 'voos', 'a1'), { id: 'a1', upd: 1, schema: 1 });
  let n = 0; const ok = async (nome, ...ps) => { for (const p of ps) await p(); n++; console.log('OK   ' + nome); };
  await ok('cada conta grava só o próprio cartão, com e-mail e hora verdadeiros', ...Object.keys(mail).map(u => () => sim(F.setDoc(D(u, 'contas', u), cartao(u)))),
    () => nao(F.setDoc(D('jinx', 'contas', 'vi'), cartao('jinx'))), () => nao(F.setDoc(D('jinx', 'contas', 'jinx'), cartao('jinx', { email: mail.vi }))), () => nao(F.setDoc(D('jinx', 'contas', 'jinx'), cartao('jinx', { visto: em(h) }))), () => nao(F.setDoc(D('jinx', 'contas', 'jinx'), cartao('jinx'))),
    async () => { const c = (await F.getDoc(D('jinx', 'contas', 'jinx'))).data().criado; await sim(F.setDoc(D('jinx', 'contas', 'jinx'), cartao('jinx', { criado: c }))); });
  await ok('só administrador vê a lista de contas, bloqueios, mensalidades e administradores', ...['contas', 'acesso', 'mensalidade', 'admins'].flatMap(c => [() => sim(F.getDocs(F.collection(db.chefe, c))), () => sim(F.getDocs(F.collection(db.yen, c))), () => nao(F.getDocs(F.collection(db.jinx, c)))]),
    () => nao(F.getDoc(D('jinx', 'contas', 'vi'))), () => nao(F.getDoc(D('jinx', 'mensalidade', 'jinx'))));
  await ok('conta comum usa normalmente', () => sim(voo('jinx')), () => sim(voo('vi')), () => sim(F.getDoc(D('jinx', 'config/listas'))), () => sim(F.getDoc(D('jinx', 'offvoos/SBJR'))));
  await ok('conta comum não bloqueia nem libera ninguém', () => nao(acesso('jinx', 'vi', { estado: 'banido' })), () => nao(acesso('jinx', 'jinx', { estado: 'liberado' })));
  await ok('ninguém bloqueia a si mesmo, a conta principal ou outro administrador', () => nao(acesso('chefe', 'chefe', { estado: 'banido' })), () => nao(acesso('yen', 'yen', { estado: 'banido' })), () => nao(acesso('yen', 'chefe', { estado: 'banido' })), () => nao(acesso('chefe', 'yen', { estado: 'castigo', ate: em(h) })));
  await ok('banida: perde voos, perfil, equipe, listas e Offvoos, mas vê o próprio aviso', () => sim(acesso('chefe', 'jinx', { estado: 'banido' })), () => nao(voo('jinx')), () => nao(F.getDoc(D('jinx', 'users/jinx/voos/a1'))), () => nao(F.getDoc(D('jinx', 'users/jinx/meta/prefs'))), () => nao(F.getDoc(D('jinx', 'pax/p1'))), () => nao(F.getDoc(D('jinx', 'config/listas'))), () => nao(F.getDoc(D('jinx', 'offvoos/SBJR'))),
    () => sim(F.getDoc(D('jinx', 'acesso/jinx'))), () => nao(acesso('jinx', 'jinx', { estado: 'liberado' })), () => nao(F.deleteDoc(D('jinx', 'acesso/jinx'))));
  await ok('desbanir devolve o acesso e os dados', () => sim(acesso('yen', 'jinx', { estado: 'liberado' })), () => sim(F.getDoc(D('jinx', 'users/jinx/voos/a1'))), () => sim(F.getDoc(D('jinx', 'pax/p1'))));
  await ok('castigo exige hora futura, vale até ela e acaba sozinho', () => nao(acesso('chefe', 'vi', { estado: 'castigo' })), () => nao(acesso('chefe', 'vi', { estado: 'castigo', ate: em(-h) })), () => sim(acesso('chefe', 'vi', { estado: 'castigo', ate: em(3000) })), () => nao(voo('vi')), () => new Promise(r => setTimeout(r, 3500)), () => sim(voo('vi')));
  await ok('com aprovação ligada, conta nova espera; aprovada e administrador entram', () => nao(F.setDoc(D('jinx', 'config/acesso'), { schema: 1, aprovar: false, upd: ag() })), () => sim(F.setDoc(D('chefe', 'config/acesso'), { schema: 1, aprovar: true, upd: ag() })), () => sim(voo('jinx')), () => sim(voo('chefe')), () => sim(voo('yen')),
    async () => { db.novo = env.authenticatedContext('novo', { email: 'silco@zaun.test', email_verified: true }).firestore(); mail.novo = 'silco@zaun.test'; await nao(voo('novo')); await sim(F.getDoc(D('novo', 'config/acesso'))); await sim(F.setDoc(D('novo', 'contas/novo'), cartao('novo'))); await sim(acesso('chefe', 'novo', { estado: 'liberado' })); await sim(voo('novo')); });
  const eq = (q, x) => F.setDoc(D(q, 'equipe', mail.vi), Object.assign({ schema: 1, upd: ag() }, x));
  await ok('equipe: só administrador inclui e tira, e vale na hora', () => nao(eq('vi')), () => nao(F.getDocs(F.collection(db.vi, 'equipe'))), () => nao(F.getDoc(D('vi', 'pax/p1'))), () => sim(eq('yen')), () => sim(F.getDocs(F.collection(db.chefe, 'equipe'))), () => sim(F.getDoc(D('vi', 'pax/p1'))), () => nao(F.deleteDoc(D('vi', 'equipe', mail.jinx))), () => sim(F.deleteDoc(D('chefe', 'equipe', mail.vi))), () => nao(F.getDoc(D('vi', 'pax/p1'))));
  const mens = (q, x) => F.setDoc(D(q, 'mensalidade/jinx'), Object.assign({ schema: 1, upd: ag() }, x));
  await ok('mensalidade: só administrador grava, e em formato certo', () => sim(mens('chefe', { tipo: 'pago', ate: '2027-02-09' })), () => sim(mens('yen', { tipo: 'isento' })), () => nao(mens('chefe', { tipo: 'pago' })), () => nao(mens('chefe', { tipo: 'outro' })), () => nao(mens('jinx', { tipo: 'isento' })));
  console.log(n + ' grupos'); await env.cleanup();
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
