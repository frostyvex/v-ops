/* V-OPS 4.43.0 · regras de /etiquetas, /uso e mensalidade por empresa no emulador. Contas fictícias. Uso: igual a regras-4_42_0.emulador.js */
const T = require('@firebase/rules-unit-testing'), F = require('firebase/firestore'), fs = require('fs'), path = require('path');
const { assertSucceeds: sim, assertFails: nao } = T, ag = F.serverTimestamp;
(async () => {
  const env = await T.initializeTestEnvironment({ projectId: 'demo-vops', firestore: { host: '127.0.0.1', port: Number(process.env.PORTA || 8085), rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') } });
  await env.clearFirestore();
  const mail = { chefe: 'frostyvex@gmail.com', yen: 'yen@vengerberg.test', jinx: 'jinx@zaun.test' }, db = {};
  for (const u in mail) db[u] = env.authenticatedContext(u, { email: mail[u], email_verified: true }).firestore();
  db.fora = env.unauthenticatedContext().firestore();
  await env.withSecurityRulesDisabled(c => F.setDoc(F.doc(c.firestore(), 'admins', mail.yen), {}));
  const D = (u, ...p) => F.doc(db[u], ...p), base = u => ({ schema: 1, uid: u, dev: 'dabc1', dia: '2026-12-31', versao: '4.43.0', nav: 'Chrome 140', so: 'Windows 11', apar: 'computador', ast: '', base: 'SBJR', emp: '', telas: { dash: 1 }, voos: [], erros: [], ult: 1, upd: ag() });
  const uso = (q, x, id) => { const d = Object.assign(base(q), x); return F.setDoc(D(q, 'uso', id || d.uid + '_' + d.dev + '_' + d.dia), d); };
  let n = 0; const ok = async (nome, ...ps) => { for (const p of ps) await p(); n++; console.log('OK   ' + nome); };
  await ok('cada conta grava e regrava só o próprio resumo', () => sim(uso('jinx')), () => sim(uso('jinx', { telas: { dash: 2 } })), () => sim(uso('chefe')), () => sim(uso('yen')), () => nao(uso('jinx', { uid: 'chefe' })), () => nao(uso('jinx', {}, 'chefe_dabc1_2026-12-31')), () => nao(F.setDoc(D('fora', 'uso/x'), base('x'))));
  await ok('formato fechado', () => nao(uso('jinx', { nome: 'x' })), () => nao(uso('jinx', { dia: 'hoje' })), () => nao(uso('jinx', { nav: 'x'.repeat(61) })), () => nao(uso('jinx', { erros: Array(41).fill({}) })), () => nao(uso('jinx', { upd: new Date(0) })), () => nao(uso('jinx', { telas: 'x' })));
  const q = u => F.getDocs(F.query(F.collection(db[u], 'uso'), F.where('dia', '>=', '2026-12-25')));
  await ok('só administrador lê e apaga', () => sim(q('chefe')), () => sim(q('yen')), () => nao(q('jinx')), () => nao(F.getDoc(D('jinx', 'uso/jinx_dabc1_2026-12-31'))), () => nao(F.deleteDoc(D('jinx', 'uso/jinx_dabc1_2026-12-31'))), () => sim(F.deleteDoc(D('yen', 'uso/yen_dabc1_2026-12-31'))));
  const et = (q2, x) => F.setDoc(D(q2, 'etiquetas/jinx'), Object.assign({ schema: 1, empresa: 'MMS', paga: 'empresa', upd: ag() }, x));
  await ok('etiqueta de empresa só entre administradores', () => sim(et('chefe')), () => sim(et('yen', { paga: 'pessoa' })), () => nao(et('jinx')), () => nao(F.getDoc(D('jinx', 'etiquetas/jinx'))), () => nao(et('chefe', { paga: 'outro' })), () => nao(et('chefe', { empresa: 'x'.repeat(61) })));
  await ok('mensalidade da empresa usa a regra que já existia', () => sim(F.setDoc(D('yen', 'mensalidade/emp-mms'), { schema: 1, tipo: 'pago', ate: '2027-01-09', upd: ag() })), () => nao(F.getDoc(D('jinx', 'mensalidade/emp-mms'))));
  await ok('conta banida não envia', () => sim(F.setDoc(D('jinx', 'contas/jinx'), { schema: 1, email: mail.jinx, nome: 'Jinx', versao: '4.43.0', on: true, criado: ag(), visto: ag() })), () => sim(F.setDoc(D('chefe', 'acesso/jinx'), { schema: 1, estado: 'banido', upd: ag() })), () => nao(uso('jinx')));
  console.log(n + ' grupos'); await env.cleanup();
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
