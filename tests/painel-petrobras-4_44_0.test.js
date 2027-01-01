/* V-OPS 4.44.0 · Painel de voos da Petrobras colado: leitura e conferência. Números fictícios. */
const assert = require('assert'), mem = {};
global.window = { localStorage: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); } } };
const P = require('../vops-programacao.js');
let n = 0; const t = (nome, f) => { try { f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
const L = (dia, h, a, d, num, cia, mod, s) => [dia + ' ' + h + ':00\t', a, d + '\t', num, cia, mod, s].join('\n'), D = '01/01/2099';
const TX = ['Transporte Aéreo', 'Partidas', 'Chegadas', 'Select...', 'Horário\tAeroporto\tDestino\tVoo\tCia Aérea\tMod. Aeronave\tStatus\tObs.',
  L(D, '06:30', 'JACAREPAGUÁ - AGUP', 'FPAR', '900000001', 'LIDER', 'S-92A', 'Previsto'), L(D, '07:10', 'JACAREPAGUÁ - AGUP', 'FPMR / FPIB', '900000002', 'OMNI', 'AW189', 'Transferido'),
  L(D, '08:00', 'JACAREPAGUÁ', 'NS47', '900000003', '', 'AW139', 'Previsto'), L(D, '08:10', 'SÃO TOMÉ - RONCADOR', 'P-52', '900000004', 'CHC', 'S-92A', 'Aguardando teto'), L(D, '09:00', 'SALVADOR', 'PMNT1', '900000005', 'OMNI', 'H145', 'Previsto'),
  '5 Registros / Última informação de voos recebidos em: 31/12/2098 23:10:18'].join('\n');
const r = P.parsePetrobras(TX), J = r.bases.SBJR['2099-01-01'];
t('lê voos, separa aeroportos e ignora os que o V-OPS não usa', () => { assert.deepStrictEqual([r.total, r.lidos, r.fora, r.ignorados, J.length], [5, 4, 1, 0, 3]); assert.strictEqual(J[0].unit, 'MV22'); assert.deepStrictEqual(J[1].dests.map(d => d.c), ['FPMR', 'FPIB']); assert.strictEqual(J[1].sit, 'transferido'); assert(J[2].cia === '' && J[2].model === 'AW139'); assert.strictEqual(new Date(r.ts).getHours(), 23); });
t('situação desconhecida é mostrada como veio', () => assert.strictEqual(r.bases.SBFS['2099-01-01'][0].sitPt, 'Aguardando teto'));
t('não confunde as duas fontes', () => { assert.strictEqual(P.parseOffvoos(TX).flights.length, 0); assert.strictEqual(P.parsePetrobras('· PARTINDO DE SBJR\n31/12/2026\n10:15\n#900000001').total, 0); });
const O = (num, etd, c, x) => Object.assign({ num, etd, prefix: 'PR-JJK', model: 'S-92', cia: 'Líder', dests: [{ c, n: '' }], unit: P.unidade(c), sit: 'previsto' }, x);
t('confere, e aponta horário e situação diferentes', () => {
  assert.deepStrictEqual(P.difPt(O('900000001', '06:30', 'FPAR', { model: 'S-92A' }), J[0]), []); const d = P.difPt(O('900000002', '07:00', 'FPMR', { cia: 'Omni Táxi Aéreo', model: 'AW-189' }), J[1]).join('|');
  assert(d.includes('07:10') && d.includes('transferido') && !d.includes('companhia') && !d.includes('modelo') && !d.includes('destino'), d);
});
t('mesmo voo só pelo número quando os dois têm número', () => { assert(P.parPt(O('0900000001', '05:00', 'X'), J)); assert(!P.parPt(O('911111111', '06:30', 'FPAR'), J)); assert(P.parPt(O('', '06:30', 'FPAR'), J)); });
t('colar o painel não toca no Offvoos salvo', () => { P.gravar('SBJR', '2099-01-01', { src: 'x', ts: 1, flights: [O('900000001', '06:30', 'FPAR')] }); const a = mem[P.KEY]; assert(P.gravarPt(r)); assert.strictEqual(mem[P.KEY], a); assert.strictEqual(P.lerPt('SBJR', '2099-01-01').flights.length, 3); });
t('reconhece a aba Chegadas pelos horários', () => { assert(!P.pareceChegadas(r)); assert(P.pareceChegadas(P.parsePetrobras(TX.replace(/01\/01\/2099/g, '31/12/2098')))); assert(P.pareceChegadas(P.parsePetrobras(TX.replace(/ 0(\d):/g, ' 1$1:')))); });
t('voo transferido para amanhã com o mesmo número não é Chegadas', () => { const am = P.parsePetrobras(TX.replace(/01\/01\/2099/g, '02/01/2099')); assert.strictEqual(am.lidos, 4); assert(!P.pareceChegadas(am)); });
console.log(n + ' verificações');
