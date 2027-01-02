/* V-OPS 4.124.0 · folha de ponto do RH: período, colunas e PDF. Dados fictícios. Uso: node tests/folha-rh-4_124_0.test.js */
const assert = require('assert'), F = require('../vops-folha.js'), P = require('../vops-ponto.js');
const a = F.periodo('2027-01-02'), b = F.periodo('2027-01-16'), c = F.periodo('2026-12-16');
assert.deepStrictEqual([a.de, a.ate, a.dias.length, a.nome], ['2026-12-16', '2027-01-15', 31, 'Janeiro 2027']); assert.deepStrictEqual([b.de, b.ate, b.nome], ['2027-01-16', '2027-02-15', 'Fevereiro 2027']); assert.strictEqual(c.de, '2026-12-16');
assert.deepStrictEqual([F.periodo('2027-03-01').dias.length, F.periodo('2027-03-15').de, F.periodo('2028-02-20').dias.length], [28, '2027-02-16', 29]);
assert.strictEqual(F.dataCurta('2027-01-02'), 'Sáb – 02/01/2027');
const l = d => F.linha(P.limpa(d));
assert.deepStrictEqual(l({ e: '10:25', s: '18:38', p: [['15:20', '16:20'], ['12:10', '12:38']], o: 'Baile da Yennefer' }), ['10:25', '12:10', '12:38', '18:38', '15:20', '16:20', 'Baile da Yennefer'], '2º intervalo vai nas colunas extras, em ordem');
assert.deepStrictEqual(l({ e: '05:00', s: '18:00', p: [['07:00', '07:10'], ['12:00', '13:00'], ['15:00', '']] })[6], '3º intervalo: 15:00 às ?'); assert.deepStrictEqual(l({}), ['', '', '', '', '', '', '']);
assert.deepStrictEqual([l({ f: 1 })[0], l({ f: 1, o: 'Folga' })[6], l({ f: 1, o: 'Férias' })[6], l({ f: 1, o: 'Folga de Natal' })[6]], ['~ Folga ~', '', 'Férias', 'Folga de Natal']);
assert.strictEqual(F.limpa({}), null); assert.strictEqual(F.limpa({ emp: 'Kaer Morhen', logo: 'javascript:1' }).logo, ''); assert.strictEqual(F.limpa({ nome: 'x'.repeat(200) }).nome.length, 80);
const j = new Uint8Array([255, 216, 1, 2, 255, 217]), p = Buffer.from(F.pdf(j, 10, 7)), t = p.toString('latin1'), x = +/startxref\n(\d+)/.exec(t)[1];
assert(t.startsWith('%PDF-1.4') && t.slice(x, x + 4) === 'xref' && p.includes(Buffer.from(j))); t.slice(x).match(/\d{10} 00000 n/g).forEach((q, i) => assert(t.slice(+q.slice(0, 10)).startsWith(i + 1 + ' 0 obj')));
console.log('folha-rh-4_124_0: tudo certo');
