/* V-Drops: transferido e "sem desembarque" saem do que já está no voo. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'v-drops.js'), 'utf8');
function campos(extra, opts, funcao) {
  const window = { vopsDesembarque: funcao }, document = { readyState: 'loading', addEventListener() {} };
  vm.runInNewContext(src, { window, document, Date, Math, Promise, setTimeout, clearTimeout });
  return window.VDrops.getFields(Object.assign({ m: { unit: 'MV27', date: '31/12/2099' }, man: {} }, extra), opts || {});
}
const SEM = 'Não houve necessidade de desembarque logístico para colaboradores MODEC.';
const HOTEL = 'As informações do retorno ao hotel dos colaboradores MODEC estão no anexo.';
let f = campos({ tr: 1 });
assert.deepStrictEqual([f.transferido, f.observacoes, f.desembarque], ['Sim', HOTEL, HOTEL]);
f = campos({ desModec: 'sim' });
assert.deepStrictEqual([f.transferido, f.observacoes, f.desembarque], ['Não', 'Não se aplica.', 'Desembarque. Informações completas no anexo.']);
f = campos({ desModec: 'nao' });
assert.deepStrictEqual([f.transferido, f.observacoes, f.desembarque], ['Não', SEM, SEM]);
assert.strictEqual(campos({}).transferido, '', 'sem sinal nenhum, pergunta');
assert.strictEqual(campos({ tr: 1, desModec: 'sim' }).transferido, '', 'sinais dos dois, pergunta');
assert.strictEqual(campos({ tr: 0 }).transferido, 'Não', 'transferência desfeita');
assert.strictEqual(campos({}, {}, () => 'sim').transferido, 'Não', 'voo antigo com desembarque montado');
assert.strictEqual(campos({ tr: 1, vd: { transferido: 'Não' } }).desembarque, 'Desembarque. Informações completas no anexo.', 'a resposta da pessoa vale mais');
assert.strictEqual(campos({ desModec: 'nao', opPlanilhaObs: 'Chuva forte.' }).observacoes, SEM + ' Chuva forte.', 'não perde a observação da pessoa');
console.log('ok - transferido e sem desembarque detectados pelo voo');
