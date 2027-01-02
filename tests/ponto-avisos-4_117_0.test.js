/* V-OPS 4.117.0 · avisos de intervalo e descanso em Minha folha. Uso: node tests/ponto-avisos-4_117_0.test.js */
const assert = require('assert'), P = require('../vops-ponto.js');
const D = (e, s, ...p) => ({ e, s, p }), n = (d, v) => P.avisos(d, v).length, tem = (d, v, r) => { const L = P.avisos(d, v); assert(L.length === 1 && r.test(L[0]), JSON.stringify(L)); };
/* Intervalo, com os limites exatos */
assert.strictEqual(n(D('08:00', '12:00')), 0, '4h sem intervalo pode');
tem(D('08:00', '12:01'), {}, /Não há intervalo.*15 min/); assert.strictEqual(n(D('08:00', '12:30', ['10:00', '10:15'])), 0); tem(D('08:00', '12:30', ['10:00', '10:14']), {}, /14 min.*15 min/);
assert.strictEqual(n(D('08:00', '14:15', ['10:00', '10:15'])), 0, '6h de trabalho: 15 min bastam'); tem(D('08:00', '14:16', ['10:00', '10:15']), {}, /15 min.*1h seguida/);
assert.strictEqual(n(D('08:00', '17:00', ['12:00', '13:00'])), 0); tem(D('08:00', '17:00', ['12:00', '12:59']), {}, /59 min/); tem(D('08:00', '17:00'), {}, /Não há intervalo.*1h/);
assert.strictEqual(n(D('08:00', '18:00', ['10:00', '10:20'], ['12:00', '13:00'])), 0, 'basta um intervalo de 1h'); tem(D('08:00', '18:00', ['10:00', '10:30'], ['12:00', '12:30']), {}, /30 min.*1h seguida/);
assert.strictEqual(n(D('08:00', '18:00', ['12:00', '14:00'])), 0); tem(D('08:00', '18:00', ['12:00', '14:01']), {}, /2h01.*máximo é 2h/); tem(D('08:00', '', ['12:00', '14:01']), {}, /2h01/);
/* Descanso de 11h, dos dois lados */
const ok = ['12:00', '13:00'];
assert.strictEqual(n(D('08:00', '17:00', ok), { ant: D('10:00', '21:00') }), 0); tem(D('08:00', '17:00', ok), { ant: D('10:00', '21:01') }, /10h59.*anterior \(21:01\)/); tem(D('05:00', ''), { ant: D('10:00', '20:00') }, /9h00/);
tem(D('12:00', '22:00', ['15:00', '16:00']), { seg: D('06:00', '') }, /8h00.*seguinte \(06:00\)/); assert.strictEqual(n(D('08:00', '17:00', ok), { ant: { f: 1, s: '23:00' }, seg: { f: 1, e: '01:00' } }), 0);
/* Folga, vazio, dia incompleto e horário impossível */
assert.strictEqual(n({ f: 1, e: '05:00' }, { ant: D('10:00', '23:00'), passou: 1 }), 0); assert.strictEqual(n({}, { passou: 1 }), 0); assert.strictEqual(n(), 0);
assert.strictEqual(n(D('08:00', '')), 0, 'dia em andamento'); tem(D('08:00', ''), { passou: 1 }, /Falta a saída/); assert.strictEqual(n(D('17:00', '08:00')), 0, 'isso é erro, não aviso');
assert.deepStrictEqual(P.conta(D('08:00', '17:00')), { total: 540, pausa: 0, liquido: 540 }, 'aviso não muda a conta');
/* 4.120.2: na nuvem o intervalo vira texto (o Firestore recusa lista dentro de lista) e volta igual */
const c = P.limpa({ e: '08:00', s: '18:00', p: [['12:00', '13:00'], ['15:00', '']], ant: [{ e: '07:00', p: [['', '10:00']], em: 5 }] }), w = P.praNuvem(c);
assert.deepStrictEqual([w.p, w.ant[0].p], [['12:00-13:00', '15:00-'], ['-10:00']]); assert.deepStrictEqual(P.limpa(JSON.parse(JSON.stringify(w))), c); assert.deepStrictEqual(c.p[0], ['12:00', '13:00'], 'não mexe no original');
assert.deepStrictEqual(P.limpa({ p: ['lixo', null, '12:00'] }).p, [['', ''], ['', ''], ['12:00', '']]);
console.log('ponto-avisos-4_117_0: tudo certo');
