const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const source = fs.readFileSync(path.join(__dirname, '..', 'vops-dashboard.js'), 'utf8');
const today = new Date();
const iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
const storage = new Map([
  ['loc6i', JSON.stringify([{ id: 'flight1', d: iso, h: '07:30' }])],
  ['loc6_flight1', JSON.stringify({ m: { unit: 'MV27', prefix: 'PR-ABC', etd: '07:30', date: iso }, ida: [], ret: [] })],
  ['loc6_pv', JSON.stringify([
    { id: 'plan1', voo: 'PR-ABC', cia: 'MODEC', dest: 'FPSO Bacalhau', etd: '08:15', op: iso, sit: 'previsto' },
    { id: 'plan2', voo: 'PR-DEF', cia: 'SBM', dest: 'FPSO Sepetiba', etd: '09:20', op: iso, sit: 'previsto' }
  ])]
]);
const nodes = new Map();
const element = id => {
  if (!nodes.has(id)) nodes.set(id, { id, innerHTML: '', textContent: '', value: '', style: {}, setAttribute() {}, select() {}, remove() {} });
  return nodes.get(id);
};
let copied = '';
const window = {
  localStorage: { getItem: k => storage.has(k) ? storage.get(k) : null, setItem: (k, v) => storage.set(k, String(v)) },
  VOPSCloud: { state: () => ({ uid: 'test-user', user: { email: 'test@example.com' }, status: 'ok' }), flushNow: async () => {} },
  navigator: { clipboard: { writeText: async value => { copied = value; } } },
  toast: () => {}
};
const document = { head: { appendChild: el => { nodes.set(el.id, el); } }, body: { appendChild() {} }, createElement: () => ({ style: {}, setAttribute() {}, select() {}, remove() {} }), getElementById: element, execCommand: () => true };
vm.runInNewContext(source, { window, document, Date, String, Object, Array, JSON, Math, Promise });
(async function () {
window.VOPSDashboard.open();
assert(nodes.get('app').innerHTML.includes('PR-ABC'), 'saved operational flight renders');
assert(nodes.get('app').innerHTML.includes('MODEC') && nodes.get('app').innerHTML.includes('SBM'), 'schedule is grouped by MODEC and SBM');
assert(nodes.get('app').innerHTML.includes('Alertas demonstrativos'), 'sample alerts are clearly identified');
window.VOPSDashboard.pick('flight1', true);
window.VOPSDashboard.tab('mine');
assert(nodes.get('app').innerHTML.includes('Voos selecionados</small><strong>1'), 'selected flight appears in My Flights');
await window.VOPSDashboard.copy('confirm');
assert(copied.includes('PR-ABC') && copied.includes('07:30'), 'copy text uses selected flight details');
assert(nodes.get('vops-dashboard-style').textContent.includes('@media(max-width:560px)'), 'mobile breakpoint is defined');
assert(nodes.get('vops-dashboard-style').textContent.includes('@media(max-width:850px)'), 'tablet breakpoint is defined');
console.log('ok - dashboard reads operational and planned flights, groups operators, selects My Flights, copies a contextual message and defines responsive layouts');
})().catch(function (error) { console.error(error); process.exitCode = 1; });
