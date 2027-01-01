const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..');
const drops = fs.readFileSync(path.join(root, 'v-drops.js'), 'utf8');
const assistant = fs.readFileSync(path.join(root, 'assistant', 'vops-assistant.user.js'), 'utf8');
const window = { VOPSPreposto: { get: () => 'Pessoa Teste' }, VOPSCloud: { listas: () => ({ aeronaves: [] }) } };
const document = { readyState: 'loading', addEventListener() {} };
vm.runInNewContext(drops, { window, document, Date, Math, Promise, setTimeout, clearTimeout });

function fields(man, transferido) {
  return window.VDrops.getFields({
    m: { unit: 'MV23', prefix: 'PR-TESTE', date: '2026-12-30', etd: '08:00', nmod: 'AW139', cia: 'MODEC', atend: 'TESTE-1' },
    man,
    tr: transferido,
    op21: { depReal: '08:05' },
    pouso: '08:40'
  }, {});
}

const missing = fields({}, undefined);
assert.strictEqual(missing.malote, '', 'missing malote stays unknown');
assert.strictEqual(missing.noShow, '', 'missing no-show stays unknown');
assert.strictEqual(missing.material, '', 'missing material stays unknown');
assert.strictEqual(missing.transferido, '', 'missing transfer status stays unknown');
const explicit = fields({ ml: { on: false }, ns: { on: true }, rt: { on: false } }, false);
assert.strictEqual(explicit.malote, 'Não');
assert.strictEqual(explicit.noShow, 'Sim');
assert.strictEqual(explicit.material, 'Não');
assert.strictEqual(explicit.transferido, 'Não');
assert.strictEqual(missing.descMalote, '', 'unknown answer never gets a ready-made description');
assert.strictEqual(explicit.descMalote, 'Não se aplica.');
assert.strictEqual(explicit.descNoShow, '', 'Sim without description must be asked');
assert.strictEqual(explicit.observacoes, 'Não se aplica.');
const base = { m: { unit: 'MV23', date: '2026-12-30' }, op21: {}, ida: [{ n: 'Geralt de Rivia' }, { n: 'Jinx de Zaun' }], man: { ns: { on: true, sel: [1], tx: 'Vi de Piltover' }, ml: { on: false, tx: 'sobra' } } };
const named = window.VDrops.getFields(base, {});
assert.strictEqual(named.descNoShow, 'Jinx de Zaun; Vi de Piltover', 'selected and typed no-show names are both sent');
assert.strictEqual(named.descMalote, 'Não se aplica.', 'Não ignores leftover text');
const answered = window.VDrops.getFields(base, { respostas: { transferido: 'Não', malote: 'Sim', descMalote: 'Caixa', observacoes: 'Ok' } });
assert.deepStrictEqual([answered.transferido, answered.malote, answered.descMalote, answered.observacoes], ['Não', 'Sim', 'Caixa', 'Ok']);
assert.strictEqual(window.VDrops.version, '0.1.13');
assert(drops.includes("Object.assign({},meta||{},{source:'V-OPS',atendimentoId,unit})"), 'image identity must override optional metadata');
assert(drops.includes("if(!atendimentoId||!unit)throw Error("), 'image transfer requires a confirmed operation identity');

assert(/\/\/ @version      \d+\.\d+\.\d+/.test(assistant));
assert(assistant.includes("const VERSION = '" + /@version\s+([\d.]+)/.exec(assistant)[1] + "'"));
assert(assistant.includes('confirmando o nome pela entrada e saída do campo'), 'unmatched preposto still goes through the focus/blur confirmation');
assert(assistant.includes('await commitTextField(mapping.label, control, value)'), 'text fields are entered and left so the form keeps the value');
assert(assistant.includes("await commitTextField('Desembarque', desembarqueControl"), 'Desembarque is confirmed again after the image');
assert(assistant.includes('imageUnit !== targetUnit || imageUnit !== fieldUnit'), 'image must match both package unit values');
assert(assistant.includes('await gmDelete(IMAGE_STORE_KEY);'), 'expired image payload is cleared');

console.log('ok - unknown boolean values stay blank, explicit values map correctly, and Assistant guards the people-picker and image association');

