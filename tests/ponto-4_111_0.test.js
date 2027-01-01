/* V-OPS 4.111.0 · folha de ponto (contas e texto) e script do Telegram com o Google e o Telegram simulados. Dados fictícios.
   Uso: node tests/ponto-4_111_0.test.js */
const assert = require('assert'), fs = require('fs'), path = require('path'), P = require('../vops-ponto.js');
/* 1. Estados e contas */
const D = { e: '07:05', p: [['11:00', '11:30'], ['14:00', '15:00']], s: '17:05' };
assert.deepStrictEqual(P.conta(D), { total: 600, pausa: 90, liquido: 510 }); assert.strictEqual(P.dur(510), '8h30');
assert.deepStrictEqual([{}, { f: 1 }, { e: '07:00' }, { e: '07:00', p: [['09:00', '']] }, D].map(P.estado), ['fora', 'folga', 'trabalho', 'pausa', 'fim']);
assert.strictEqual(P.conta({ e: '07:00', p: [['09:00', '']], s: '12:00' }), null, 'intervalo aberto não vira conta');
assert(P.erros({ e: '10:00', s: '09:00' }).length && P.erros({ e: '07:00', p: [['09:00', '10:00'], ['09:30', '11:00']], s: '12:00' }).length && !P.erros(D).length);
assert.deepStrictEqual(P.limpa({ e: '25:00', p: [['<b>', '10:00']], s: null, x: 1 }), { e: '', p: [['', '10:00']], s: '', f: 0, o: '' });
/* 2. Dois aparelhos: cada um mudou um campo, os dois ficam */
assert.deepStrictEqual(P.junta({}, { s: '17:00' }, { e: '07:00' }), { e: '07:00', p: [], s: '17:00', f: 0, o: '' });
assert.strictEqual(P.junta({ e: '07:00' }, { e: '07:10' }, { e: '07:00' }).e, '07:10'); assert.strictEqual(P.junta({ e: '07:00' }, { e: '07:00' }, { e: '07:20' }).e, '07:20');
assert(P.corrigiu(P.limpa({ e: '07:00' }), P.limpa({ e: '07:10' })) && !P.corrigiu(P.limpa({ e: '07:00' }), P.limpa({ e: '07:00', s: '12:00' })));
/* 3. Escala no formato dela */
const V = [{ un: 'MV30', h: '14:45', local: 'Saguão', st: 'Finalizado' }, { un: 'MV27', h: '12:30', local: 'Omni', st: 'Finalizado' }, { un: 'MV26', h: '14:25', local: 'Saguão', st: 'Em aberto' }];
assert.strictEqual(P.escala({ nome: 'Ciri 🐺', data: '2026-12-30', dia: { e: '10:25', p: [['15:20', '16:20'], ['12:10', '12:38']], s: '18:38' }, voos: V }),
  '*Ciri 🐺*\n\n*30/12/2026*\nEntrada: 10:25\n1º intervalo: 12:10 - 12:38\n2º intervalo: 15:20 - 16:20\nSaída: 18:38\n\n---------------------------\n\n*Voos do dia*\n\nOmni:\nMV27 12:30 - Finalizado\n\nSaguão:\nMV26 14:25 - Em aberto\nMV30 14:45 - Finalizado');
assert(/Saída: não registrada/.test(P.escala({ data: '2026-12-30', dia: { e: '10:25' }, voos: [] }))); assert.strictEqual(P.escala({ data: '2026-12-30', dia: { f: 1 }, voos: [] }), '*30/12/2026*\nFolga');
assert.strictEqual(P.diaMes('2026-12-30', { e: '10:25', p: [['12:10', '12:38']], s: '18:38' }, V), '30/dez/2026\nMV27 - 12:30\nMV26 - 14:25\nMV30 - 14:45\nEntrada: 10:25\n1º intervalo: 12:10 - 12:38\nSaída: 18:38');
assert.deepStrictEqual([{ f: 1 }, { f: 1, o: 'Ano Novo' }, { f: 1, o: 'Folga de Ano Novo' }].map(d => P.diaMes('2027-01-01', d, [])), ['01/jan/2027\n⚠️ Folga', '01/jan/2027\n⚠️ Folga: Ano Novo', '01/jan/2027\n⚠️ Folga de Ano Novo']);
assert.strictEqual(P.diaMes('2027-01-04', {}, [V[0]]), '04/jan/2027\nMV30 - 14:45', 'só os voos: não inventa horário'); assert.strictEqual(P.tituloMes('2027-03'), '*Março de 2027*');
const L = P.partes('T', ['a'.repeat(3000), 'b'.repeat(3000)]); assert(L.length === 2 && L.every(x => x.startsWith('T\n\n') && x.length < 4000)); assert.deepStrictEqual(P.partes('T', []), []);

/* 4. Script do Google */
const fonte = fs.readFileSync(path.join(__dirname, '..', 'apps-script-pessoal.gs'), 'utf8');
assert(/const GRUPO = '';/.test(fonte) && /escala: 0, relatorios: 0, manifestos: 0, documentos: 0, backup: 0/.test(fonte) && !/\d{8,}:[\w-]{30,}/.test(fonte), 'número do grupo e token nunca vão para o repositório');
const props = { TOKEN: '123:SEGREDO' }, zap = []; let conta = 200, resp = () => [200, { ok: true, result: { message_id: zap.length } }], quebra = false;
const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
const G = { Logger: { log() {} }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty(k, v) { props[k] = v; }, deleteProperty(k) { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) },
  Utilities: { base64DecodeWebSafe: s => { assert(s.length % 4 === 0); return Buffer.from(s, 'base64url'); }, base64Decode: s => Buffer.from(s, 'base64'), newBlob: (b, m, n) => ({ b, m, n, getDataAsString: () => Buffer.from(b).toString() }) },
  UrlFetchApp: { fetch(u, o) { if (/firestore/.test(u)) return R(conta, '{}'); if (quebra) throw Error('falhou ' + u); const q = { m: u.split('/').pop(), p: o.payload }; zap.push(q); const [c, j] = resp(q); return R(c, JSON.stringify(j)); } } };
const mod = { exports: {} }; new Function('module', ...Object.keys(G), fonte.replace("GRUPO = ''", "GRUPO = '-100777'").replace('escala: 0, relatorios: 0, manifestos: 0, documentos: 0, backup: 0', 'escala: 3, relatorios: 2, manifestos: 5, documentos: 6, backup: 1'))(mod, ...Object.values(G));
const tk = c => 'a.' + Buffer.from(JSON.stringify(Object.assign({ email: 'frostyvex@gmail.com', email_verified: true, user_id: 'abcdefghijkl' }, c))).toString('base64url') + '.c';
const manda = (o, c) => mod.exports.doPost({ postData: { contents: JSON.stringify(Object.assign({ t: tk(c) }, o)) } });
const E = { id: 'escala-2026-12-30', topico: 'escala', h: 'h1', texto: '*Ciri*\na < b & *c' };
assert.strictEqual(manda(E, { email: 'jinx@zaun.test' }).err, 'conta'); assert.strictEqual(manda(E, { email_verified: false }).err, 'conta'); conta = 401; assert.strictEqual(manda(E).err, 'conta', 'login falso'); conta = 403; assert.strictEqual(manda(E).err, 'conta'); conta = 200; assert.strictEqual(zap.length, 0);
assert.deepStrictEqual(manda(E), { ok: true, como: 'novo' }); assert.deepStrictEqual(zap[0], { m: 'sendMessage', p: { chat_id: '-100777', message_thread_id: '3', text: '<b>Ciri</b>\na &lt; b &amp; *c', parse_mode: 'HTML' } });
assert.strictEqual(manda(E).como, 'igual'); assert.strictEqual(zap.length, 1, 'repetir não duplica');
assert.strictEqual(manda(Object.assign({}, E, { h: 'h2' })).como, 'editado'); assert(zap[1].m === 'editMessageText' && zap[1].p.message_id === '1');
resp = q => q.m === 'editMessageText' ? [400, { ok: false, error_code: 400, description: 'Bad Request: message to edit not found' }] : [200, { ok: true, result: { message_id: 9 } }];
assert.strictEqual(manda(Object.assign({}, E, { h: 'h3' })).como, 'novo', 'apagada no grupo: manda de novo');
const arq = { id: 'backup-2026-12-30', topico: 'backup', h: 'h1', arq: { nome: 'a/b.json', mime: 'application/json', b64: 'e30=' } }; assert(manda(arq).ok); const ult = zap[zap.length - 1]; assert(ult.m === 'sendDocument' && !('message_thread_id' in ult.p) && ult.p.document.n === 'a_b.json');
resp = () => [400, { ok: false, error_code: 400, description: 'Bad Request: message thread not found' }]; const f = Object.assign({}, E, { id: 'escala-2026-12-31' }); assert.strictEqual(manda(f).err, 'topico'); assert(!props['m_escala-2026-12-31'], 'falha não conta como enviado');
quebra = true; const q = manda(f); assert.strictEqual(q.err, 'rede'); assert(!/SEGREDO/.test(JSON.stringify(q)), 'token não vaza no erro'); quebra = false;
assert.strictEqual(manda(Object.assign({}, E, { topico: 'constructor' })).err, 'pedido'); assert.strictEqual(manda(Object.assign({}, E, { topico: 'toString' })).err, 'pedido');
resp = () => [200, { ok: true, result: { message_id: 1 } }]; assert.strictEqual(manda({ acao: 'teste' }).r.length, 5); assert(!/SEGREDO/.test(JSON.stringify(mod.exports.doGet())));
console.log('ponto-4_111_0: tudo certo');
