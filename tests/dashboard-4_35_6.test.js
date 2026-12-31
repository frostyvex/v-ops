const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const source = ['vops-programacao.js', 'vops-aero.js', 'vops-dashboard.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
const today = new Date();
const iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
const storage = new Map([
  ['loc6i', JSON.stringify([{ id: 'flight1', d: iso, h: '07:30' }])],
  ['loc6_flight1', JSON.stringify({ m: { unit: 'MV27', prefix: 'PR-ABC', etd: '07:30', date: iso.split('-').reverse().join('/') }, ida: [], ret: [] })],
  ['loc6_pv', JSON.stringify([
    { id: 'plan1', voo: 'BAC', cia: 'Líder', dest: 'FPSO Bacalhau', etd: '08:15', op: iso, sit: 'previsto' },
    { id: 'plan2', voo: 'FPIB', cia: 'Omni', dest: 'FPIB', etd: '09:20', op: iso, sit: 'previsto' }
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
const html = () => nodes.get('app').innerHTML;
const D = window.VOPSDashboard;
assert(html().includes('Bacalhau') && html().includes('<b>MODEC</b>') && html().includes('<b>SBM</b>'), 'planned flights are grouped');
assert(!/PR-ABC/.test(html()) && html().includes('Meus voos (1)'), 'a flight already saved is not listed in the airport programme');
assert(!/demonstrativ|Offvoos conectado/i.test(html()), 'no sample or fake live data');
assert(html().includes('Indeterminado'), 'airport status is never assumed open');
D.estado.aba = 'meus'; D.selecionar('oflight1');
assert(html().includes('PR-ABC') && html().includes('Abrir este voo') && !html().includes('Assumir este voo'), 'own flight needs no assuming');
await D.copy('confirm');
assert(copied.includes('PR-ABC') && copied.includes('07:30'), 'copy text uses selected flight details');
assert(nodes.get('vops-dashboard-style').textContent.includes('@media(max-width:600px)'), 'mobile breakpoint is defined');
assert(nodes.get('vops-dashboard-style').textContent.includes('@media(max-width:900px)'), 'tablet breakpoint is defined');
console.log('ok - dashboard separa programação e voos próprios, sem dados de exemplo');
})().catch(function (error) { console.error(error); process.exitCode = 1; });
