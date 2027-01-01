/* V-OPS 4.92.0 · Unidades por dono do poço e segunda opção de transporte terrestre. */
const assert = require('assert'), C = require('../vops-cadastro.js'), P = require('../vops-programacao.js');
const D = '2027-01-01', fixas = C.limpar(C.INICIAIS), at = [...new Set(fixas.map(r => r.ativo))].filter(x => !['TEMIS', 'VICTORY'].includes(x));
const proprias = at.filter(k => /^P-/.test(k)).join(' ');
const g = k => P.grupo(k), arv = l => C.porDono(at, l, D, g).map(d => [d.nome, d.subs.map(s => [s.nome, s.un.join(' ')])]);
assert.deepStrictEqual(arv(fixas), [
  ['Petrobras', [['MODEC', 'MV15 MV18 MV20 MV22 MV23 MV24 MV26 MV29 MV30 MV31 MV32 MV33'], ['SBM', 'FPIB FPMR FPPA FPSA'], ['Petrobras', proprias]]],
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
// 4.99.0: unidades do Offvoos
assert.strictEqual(proprias.split(' ').length, 34); assert(C.OFF.NS47 === 'West Tellus' && 'SKBU' in C.OFF && !v(fixas, 'NS47') && !v(fixas, 'SKBU'));
assert(!Object.keys(C.OFF).some(k => P.unidade(k, C.OFF[k])), 'nenhuma MODEC ou SBM repetida');
assert.deepStrictEqual(C.porDono(['NS47', 'SKBU'], fixas, D, g).map(d => [d.k, d.n]), [['OUTROS', 2]]);
// fretado: pelo dono, ou o que foi registrado
assert.deepStrictEqual(['MV20', 'BAC', 'MV27', 'WEST SATURN', 'P-51'].map(u => C.tipoVoo(v(fixas, u))), ['Regular', 'Fretado', 'Fretado', 'Fretado', 'Regular']);
assert.strictEqual(C.tipoVoo(C.limpar([{ ativo: 'NS47', contratante: 'Petrobras', voo: 'Fretado' }])[0]), 'Fretado');
// aeroporto de costume: do Offvoos, ou o que o administrador registrou; sem informação, vazio
assert.deepStrictEqual(['MV20', 'P-51', 'NS47', 'SATO', 'MV18'].map(k => C.saiDe(k)), ['Jacarepaguá', 'São Tomé', 'Jacarepaguá', 'Macaé ou Cabo Frio', 'São Tomé']);
assert.deepStrictEqual(Object.keys(C.OFF).filter(k => !C.saiDe(k)), []);
assert.strictEqual(C.saiDe('P-51', C.limpar([{ ativo: 'P-51', base: 'Macaé' }])[0]), 'Macaé');
// tempo aproximado do Offvoos; o registrado vale mais; sem dado, nada; unidade com tempo no V-OPS não entra
assert.deepStrictEqual(C.tempoDe('NS47'), { t: '2:25', aprox: true }); assert.deepStrictEqual(C.tempoDe('NS47', { tempo: '2:10' }), { t: '2:10', aprox: false });
assert.deepStrictEqual(['ATLA', 'NS41', 'WEST SATURN', 'MV20', 'FPIB'].map(k => C.tempoDe(k)), [null, null, null, null, null]);
assert(!C.limpar([{ ativo: 'NS47', tempo: '12H45' }])[0].tempo); assert(v(C.completa(C.limpar(velho)), 'VICTORY'));
// corrigir no mesmo dia troca o registro em vez de recusar
let c = C.trocar(fixas, { ativo: 'NS47', contratante: 'Petrobras', prepostos: 'Bruxos SA', de: D }).lista; c = C.trocar(c, { ativo: 'NS47', contratante: 'Petrobras', prepostos: 'MMS', de: D });
assert(c.ok); assert.strictEqual(c.lista.filter(r => r.ativo === 'NS47').length, 1); assert.strictEqual(v(c.lista, 'NS47').prepostos, 'MMS');
// cadastro já salvo ganha as plataformas próprias; P-51 registrada pelo administrador fica como está
const salvo = C.completa(C.limpar([{ ativo: 'P-51', contratante: 'Petrobras', operadora: 'Kaer Morhen', de: D }]));
assert.strictEqual(salvo.length, 35); assert.strictEqual(v(salvo, 'P-51').operadora, 'Kaer Morhen');
console.log('ok - unidades por dono do poço');
