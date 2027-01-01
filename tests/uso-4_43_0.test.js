/* V-OPS 4.43.0 · uso, erros e empresas. Nomes fictícios. */
const path = require('path'), assert = require('assert'), fs = require('fs');
const R = f => path.join(__dirname, '..', f), U = require(R('vops-uso.js')), V = require(R('vops-contas.js'));
let n = 0; const t = (nome, f) => { try { f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
t('limpa: nomes, documentos, telefone, e-mail, link e aspas saem; o técnico fica', () => {
  const s = ['Unexpected token \'J\', "JINX DE ZAUN 123-45" is not valid JSON', 'Falha ao abrir GERALT DE RIVIA', 'Falha ao abrir Astarion Ancunin da empresa', 'fone 21 99999-0000 doc 123.456.789-09 final 789-09', 'veja https://script.google.com/macros/s/AKfycbSEGREDO123/exec?k=abc de yen@vengerberg.test'].map(U.limpa).join(' | ');
  ['JINX', 'ZAUN', 'GERALT', 'RIVIA', 'Astarion', 'Ancunin', '99999', '789', '123', 'AKfy', 'SEGREDO', 'yen'].forEach(x => assert(!s.includes(x), x + ' em ' + s));
  assert(s.includes('is not valid JSON') && s.includes('[script.google.com]'));
  assert.strictEqual(U.limpa("Cannot read properties of null (reading 'innerHTML')"), "Cannot read properties of null (reading 'innerHTML')");
  assert.strictEqual(U.limpa('Uncaught SyntaxError: Unexpected end of JSON input'), 'SyntaxError: Unexpected end of JSON input');
  assert.strictEqual(U.limpa('Requisição retornou HTTP 404.'), 'Requisição retornou HTTP 404.');
});
t('detalhe: só arquivo, linha e código; caminho com código secreto é cortado', () => {
  assert.strictEqual(U.detalhe(JSON.stringify({ file: '/v-ops/index.html', line: 12, column: 3, message: 'JINX DE ZAUN' })), '/v-ops/index.html:12:3');
  assert.strictEqual(U.detalhe({ path: '/macros/s/AKfycbx12/exec', status: 500 }), '/macros/s/…/exec · HTTP 500');
});
t('aparelho e navegador', () => {
  const a = U.aparelho('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', { modelo: 'SM-S918B', so: '15', app: true });
  assert.deepStrictEqual(a, { nav: 'Chrome 140', so: 'Android 15', apar: 'celular SM-S918B, app instalado' });
  assert.strictEqual(U.aparelho('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0', { so: '15' }).so, 'Windows 11');
  const i = U.aparelho('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'); assert(i.nav === 'Safari 18' && i.apar === 'iPhone' && i.so === 'iOS 18');
});
t('erro repetido vira uma linha com contagem e horário; guarda no máximo 40', () => {
  const L = []; [5, 3, 9].forEach(x => U.soma(L, { a: 'A', m: 'x', d: '', t: x, tela: 'dash', v: '1' })); assert(L.length === 1 && L[0].n === 3 && L[0].de === 3 && L[0].ate === 9);
  for (let i = 0; i < 90; i++) U.soma(L, { a: 'A', m: 'y' + i, d: '', t: 100 + i }); assert.strictEqual(L.length, 40); assert(L.some(x => x.m === 'y89'));
});
const h = new Date(2026, 11, 31, 8, 1).getTime(), doc = (uid, x) => Object.assign({ uid, dev: 'd1', dia: '2026-12-31', versao: '4.43.0', nav: 'Chrome 140', so: 'Windows 11', apar: 'computador', ast: '0.3.5', telas: { dash: 3 }, voos: [], erros: [{ a: 'JAVASCRIPT', m: 'boom', d: '', n: 2, de: h, ate: h + 6e5, tela: 'dash', v: '4.43.0' }], ult: h }, x);
t('grupos juntam o mesmo erro de várias pessoas; dado torto não quebra', () => {
  const G = U.grupos([doc('j'), doc('v'), doc('z', { erros: 'x', telas: null }), doc('k', { erros: [null, 3] })], { j: { nome: 'Jinx', empresa: 'MMS' } }); assert(G.length === 1 && G[0].n === 4 && G[0].pessoas === 2); assert(U.telasUsadas([doc('z', { telas: null }), doc('j')])[0].n === 3);
});
t('TXT diz quem, quando, aparelho e versões', () => {
  const s = U.relatorio([doc('j')], { j: { nome: 'Jinx', empresa: 'MMS' } }, { periodo: 'x', agora: h, app: '4.43.0', ast: '0.3.7' });
  ['Jinx (MMS): 2 vezes, 31/12/2026 08:01 a 08:11', 'tela: Dashboard', 'Windows 11', 'Script do V-Drops 0.3.5 (desatualizado, o certo é 0.3.7)', 'TELAS MAIS ABERTAS'].forEach(x => assert(s.includes(x), x + '\n' + s));
});
t('empresa: mesma etiqueta com grafias diferentes, e mensalidade paga por ela', () => {
  const o = { contas: { a: { email: 'jinx@zaun.test' }, b: { email: 'vi@zaun.test' }, c: { email: 'yen@v.test' } }, etiquetas: { a: { empresa: 'ASA Brasil', paga: 'empresa' }, b: { empresa: 'Asa  brasil', paga: 'pessoa' } }, mensalidade: { 'emp-asa-brasil': { tipo: 'pago', ate: '2026-12-09' }, b: { tipo: 'pago', ate: '2027-01-09' } } };
  const L = V.montar(o, { agora: h, eu: '', principal: () => false }), g = u => L.find(x => x.uid === u), E = V.empresas(L, o.mensalidade, h);
  assert(g('a').porEmp && g('a').et.k === 'ruim' && g('b').et.k === 'ok' && !g('c').empresa); assert(E.length === 1 && E[0].n === 2 && E[0].pagas === 1 && E[0].et.k === 'ruim');
});
t('o app avisa a pessoa e guarda o arquivo para uso sem internet', () => { assert(fs.readFileSync(R('vops-cloud.js'), 'utf8').includes('O V-OPS registra nome, foto, uso, voos assumidos e erros para melhorar, sem nomes de passageiros.')); assert(!fs.readFileSync(R('vops-cloud.js'), 'utf8').includes('ninguém vê os dados')); assert(fs.readFileSync(R('sw.js'), 'utf8').includes("'./vops-uso.js'")); });
console.log(n + ' verificações');
