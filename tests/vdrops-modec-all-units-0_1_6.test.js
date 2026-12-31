const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const root = path.join(__dirname, '..');
const drops = fs.readFileSync(path.join(root, 'v-drops.js'), 'utf8');
const assistant = fs.readFileSync(path.join(root, 'assistant', 'vops-assistant.user.js'), 'utf8');
const original = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'original-status', 'StatusDeVoo', 'config', 'unidades.json'), 'utf8'));
const window = {};
const document = { readyState: 'loading', addEventListener() {} };
vm.runInNewContext(drops, { window, document, Date, Math, Promise, setTimeout, clearTimeout });
const expected = ['BAC','MV15','MV18','MV20','MV22','MV23','MV24','MV26','MV27','MV29','MV30','MV31','MV32','MV33','TEMIS'];
assert.deepStrictEqual(Object.keys(window.VDrops.targets).sort(), expected.slice().sort(), 'V-Drops destination allowlist must cover every unit in the original MODEC configuration');
assert.strictEqual(Object.keys(original).length, expected.length, 'reference program unit count changed');
for (const unit of expected) {
  const target = window.VDrops.targets[unit];
  assert(target, `missing V-Drops target ${unit}`);
  assert(assistant.includes(`${unit}: { listId:`), `Assistant target missing ${unit}`);
  assert(assistant.includes(target.listId || "modernPath:'/teams/TT-Jacarepagu-MV22/Lists/Status de Voos/NewForm.aspx'"), `Assistant does not share V-Drops destination for ${unit}`);
  if (unit !== 'MV22') assert(/^[0-9A-F-]{36}$/.test(target.listId), `${unit} must have an explicit configured list ID`);
}
assert(assistant.includes("const VERSION = '0.3.6'"));
assert(assistant.includes('function detectModecTarget()'));
assert(assistant.includes("String(payload.target?.unit || '').trim().toUpperCase() === activeModecTarget.unit"));
assert(assistant.includes("String(payload.fields?.unidade || '').trim().toUpperCase() !== String(payload.target?.unit || '').trim().toUpperCase()"), 'package unit must agree with the actual flight field');
assert(assistant.includes("target:{company:'MODEC',unit:String(payload.target.unit).trim().toUpperCase(),listId:normalizeListId(expectedTarget.listId)}"));
console.log('ok - V-Drops and Assistant allow all 15 MODEC units and validate each destination');
