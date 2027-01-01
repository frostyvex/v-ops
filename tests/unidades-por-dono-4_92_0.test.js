/* V-OPS 4.92.0 · Unidades por dono do poço e segunda opção de transporte terrestre. */
const assert = require('assert'), C = require('../vops-cadastro.js'), P = require('../vops-programacao.js');
const D = '2027-01-01', fixas = C.limpar(C.INICIAIS), at = [...new Set(fixas.map(r => r.ativo))].filter(x => x !== 'TEMIS');
const g = k => P.grupo(k), arv = l => C.porDono(at, l, D, g).map(d => [d.nome, d.subs.map(s => [s.nome, s.un.join(' ')])]);
assert.deepStrictEqual(arv(fixas), [
  ['Petrobras', [['MODEC', 'MV15 MV18 MV20 MV22 MV23 MV24 MV26 MV29 MV30 MV31 MV32 MV33'], ['SBM', 'FPIB FPMR FPPA FPSA']]],
  ['Equinor', [['MODEC', 'BAC'], ['ASA Brasil', 'WEST SATURN']]],
  ['TotalEnergies', [['MODEC', 'MV27'], ['MMS', 'NORTH OCEAN']]]]);
// carro: 3Marc é o padrão e Locatrans a segunda opção na MODEC; SBM não muda
const v = (l, u) => C.vigente(l, u, D);
assert.deepStrictEqual([v(fixas, 'MV20').logistica, v(fixas, 'MV20').logistica2, v(fixas, 'FPMR').logistica, v(fixas, 'FPMR').logistica2], ['3Marc', 'Locatrans', 'Oliveira Transportes', '']);
// cadastro salvo antes da 4.92.0 ganha o que falta e chega à mesma árvore
const velho = C.INICIAIS.map(r => { const x = { ...r }; delete x.logistica2; if (x.ativo === 'NORTH OCEAN') x.prepostos = ''; return x; });
assert.deepStrictEqual(C.completa(C.limpar(velho)), fixas);
// o que o administrador registrou não é trocado, nem a segunda opção que ele apagou
const adm = C.completa(C.limpar([{ ativo: 'NORTH OCEAN', contratante: 'TotalEnergies', de: '2027-01-01', certeza: 'confirmado' }, { ativo: 'MV20', operadora: 'MODEC', logistica: '3Marc', logistica2: '' }]));
assert.strictEqual(adm[0].prepostos, ''); assert.strictEqual(adm[1].logistica2, '');
// dono novo entra sozinho, sem dono vai para o fim
const novo = C.trocar(fixas, { ativo: 'KAER MORHEN', contratante: 'Novigrad Óleo', prepostos: 'Bruxos SA', de: '2027-01-01' }).lista;
assert.deepStrictEqual(C.porDono(at.concat('KAER MORHEN', 'SEM DONO'), novo, D, g).map(d => d.nome), ['Petrobras', 'Equinor', 'TotalEnergies', 'Novigrad Óleo', 'Outros']);
console.log('ok - unidades por dono do poço');
