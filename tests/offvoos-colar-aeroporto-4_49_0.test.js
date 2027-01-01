/* V-OPS 4.49.0 · colar o Offvoos: cada voo no aeroporto escrito nele. Voos fictícios. */
const assert = require('assert'), P = require('../vops-programacao.js');
const V = (h, n, de, c, x) => [h, '✓ ' + h, '#' + n + (x || '') + '\t', 'PR-JJK', 'S-92A', 'Omni', '✈ 1º/1 desta aeronave hoje\t', de + '→ ', c, '· Nave', 'POUSO', '12:00'].join('\n');
const D = '31/12/2026', um = (t) => P.porBase(P.parseOffvoos(t));
const T = um(['HUBS POR ORIGEM', 'MARICÁ', D, V('06:30', '900000001', 'Maricá ', 'UMPT'), V('06:40', '900000002', 'Jacarepaguá ', 'FPMA'), V('06:50', '900000003', 'São Tomé ', 'P-48'), V('07:00', '900000004', 'Maricá ', 'P-79', ' 🆕'), V('07:10', '900000005', 'Aracaju ', 'PCM-9'), V('07:20', '900000006', 'Lugar Novo ', 'X-1')].join('\n'));
assert.deepStrictEqual(Object.keys(T.bases).sort(), ['SBAR', 'SBFS', 'SBJR', 'SBMI']); assert.deepStrictEqual(T.bases.SBMI.map(v => v.num), ['900000001', '900000004'], 'voo com selo de novo não se perde');
assert.deepStrictEqual(T.outros, { 'Lugar Novo': 1 }); assert.strictEqual(T.semBase.length, 0); assert(!('de' in T.bases.SBMI[0]));
const S = um([D, V('06:30', '900000001', '', 'UMPT')].join('\n')); assert(S.semBase.length === 1 && !Object.keys(S.bases).length, 'sem origem, não supõe Jacarepaguá');
const H = um(['· PARTINDO DE SBMI', D, V('06:30', '900000001', '', 'UMPT')].join('\n')); assert.strictEqual(H.bases.SBMI.length, 1);
const M = P.parseOffvoos(['· PARTINDO DE SBME', D, '06:30', '#900000009\t', 'PR-EXO', 'AW139', 'CHC', 'Macaé → Maricá Mudança de base', 'POUSO', '07:54', V('06:40', '900000010', 'Macaé ', 'SS92')].join('\n')); assert.deepStrictEqual([M.flights.length, M.translados, M.ignorados], [1, 1, 0]);
console.log('ok - Offvoos colado: separa por aeroporto, lê voo novo e mudança de base, e pergunta quando não sabe');
