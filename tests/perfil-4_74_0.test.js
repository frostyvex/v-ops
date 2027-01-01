/* V-OPS 4.74.0 · foto de outra pessoa só entra na tela se for imagem de verdade; nome do preposto na lista de contas. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const P = require('../vops-perfil.js'), C = require('../vops-contas.js');
let n = 0; const t = (nome, f) => { f(); n++; console.log('OK   ' + nome); };
const jpg = 'data:image/jpeg;base64,/9j/4AAQ', go = 'https://lh3.googleusercontent.com/a/abc-1_2=s96-c';
t('aceita só JPEG em base64 e foto do Google', () => {
  assert.strictEqual(P.fotoOk(jpg), jpg); assert.strictEqual(P.googleOk(go), go);
  ['data:image/svg+xml;base64,PHN2', 'javascript:alert(1)', jpg + '" onerror="x', 'https://evil.test/a.jpg', null, {}, 'data:image/jpeg;base64,' + 'A'.repeat(60000)].forEach(x => assert.strictEqual(P.fotoOk(x), ''));
  ['https://evil.test/a', 'https://googleusercontent.com.evil.test/a', 'https://evil.test/.googleusercontent.com/a', go + '"x', 'http://lh3.googleusercontent.com/a', null].forEach(x => assert.strictEqual(P.googleOk(x), ''));
});
t('foto escolhida vale mais que a do e-mail; sem nenhuma, a inicial', () => {
  assert.strictEqual(P.foto({ foto: jpg, google: go }), jpg); assert.strictEqual(P.foto({ foto: '', google: go }), go.replace('s96', 's256'));
  const a = P.avatar('<b>jinx', { foto: 'x"><script>' }); assert(!/<img|<script|<b>/.test(a)); assert(P.avatar('jinx', null).includes('>J<'));
  assert(!P.banner({ nome: '<i>', email: '<i>', tags: ['<i>'], d: { capa: '"><i>' } }).includes('<i>'));
});
t('capa: desenho do app, imagem própria ou o padrão; nunca endereço de fora', () => {
  const p = P.capa(null); assert(p.startsWith('data:image/svg+xml,')); assert.notStrictEqual(P.capa({ capa: 'noite' }), p); assert.strictEqual(P.capa({ capa: jpg }), jpg);
  ['https://evil.test/a', 'constructor', '"><i>', {}].forEach(x => assert.strictEqual(P.capa({ capa: x }), p));
  assert.deepStrictEqual([null, 0, 1, 3].map(P.voosTxt), ['', 'Nenhum voo hoje', 'Atendendo 1 voo hoje', 'Atendendo 3 voos hoje']);
});
t('a lista de contas leva foto e cargo', () => {
  const L = C.montar({ contas: { vi: { email: 'vi@zaun.test', nome: 'Vi de Zaun', visto: 1 } }, perfis: { vi: { foto: jpg, cargo: 'Preposto' } } }, { agora: 2, eu: 'x', principal: () => false });
  assert.strictEqual(L[0].cargo, 'Preposto'); assert.strictEqual(L[0].perfil.foto, jpg); assert.strictEqual(L[0].nome, 'Vi de Zaun');
});
t('funciona sem internet e a versão das regras bate', () => {
  const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), r = R('firestore.rules');
  assert(R('sw.js').includes("'./vops-perfil.js'")); assert(R('index.html').includes('vops-perfil.js'));
  assert.strictEqual(r.match(/REGRAS (\S+)/)[1], r.match(/versao == '([^']+)'/)[1]);
});
console.log(n + ' grupos');
