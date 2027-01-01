const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const root = path.join(__dirname, '..');
const drops = fs.readFileSync(path.join(root, 'v-drops.js'), 'utf8');
const assistant = fs.readFileSync(path.join(root, 'assistant', 'vops-assistant.user.js'), 'utf8');
const window = {};
const document = { readyState: 'loading', addEventListener() {} };
vm.runInNewContext(drops, { window, document, Date, Math, Promise, setTimeout, clearTimeout });
const V = window.VDrops;

// Endereços do programa Python antigo (config/unidades.json), sem parâmetros sobrando.
// Exceção: lá a MV23 apontava para o formulário da MV22; aqui fica o endereço certo da MV23.
const form = (site, id) => `https://modec.sharepoint.com/teams/${site}/_layouts/15/listform.aspx?PageType=8&ListId=%7B${id}%7D`;
const page = site => `https://modec.sharepoint.com/teams/${site}/Lists/Status%20de%20Voos/NewForm.aspx`;
const expected = {
  BAC: form('TT-Jacarepagu-BACALHAU', 'B9786853-2C4A-402F-9BF6-A4EA74403B36'),
  MV15: form('TT-FaroldeSoTom-MV15MV18MV33', 'AE2DEB22-8D27-48EB-BD4C-E2D2177C31CE'),
  MV18: form('TT-FaroldeSoTom-MV18', 'E544208F-4AFC-4089-99AD-A5F4E722122B'),
  MV20: form('TT-Jacarepagu-MV20', '6C09042E-7B86-4881-B97D-CAE2C26B7557'),
  MV22: page('TT-Jacarepagu-MV22'),
  MV23: page('TT-Jacarepagu-MV23'),
  MV24: form('TT-Jacarepagu-MV24', 'B916B26E-62EE-4110-92C5-01B30476DFE1'),
  MV26: form('TT-Jacarepagu-MV26', '8C866DEF-12FF-47F3-B4B2-46B587C1F789'),
  MV27: form('TT-Jacarepagu-MV27', 'C597CD08-13CC-4C46-B4B7-C37E5F855EAE'),
  MV29: form('TT-Maca-MV29', 'D427FB76-D8E3-4D96-B08C-633C95832749'),
  MV30: form('TT-Jacarepagu-MV30', '47B2A38D-3F3F-4400-86D5-3BCCF93A0D36'),
  MV31: form('TT-CaboFrio-MV31', 'FB3C4305-EADB-4333-8E62-54A49889D897'),
  MV32: form('TT-Maric-MV32', 'E11050F8-93F7-44D9-8E19-F07C827DF3F8'),
  MV33: form('TT-FaroldeSoTom-MV33', 'B8ED4674-DBCD-4E56-8A72-4C99E63EE3E6'),
  TEMIS: form('TT-Jacarepagu-TEMIS', 'DD36107B-3018-4374-805C-9372059B9D6D')
};
assert.deepStrictEqual(Object.keys(V.targets).sort(), Object.keys(expected).sort(), 'V-Drops must cover every MODEC unit');
assert.strictEqual(new Set(Object.values(expected)).size, 15, 'two units must never share a form');
assert.strictEqual(V.formUrl('FPIB'), '');

// Tipo sugerido: só BAC, MV27 e TEMIS são Fretado; o resto começa Regular e a pessoa troca se precisar.
for (const unit of [...Object.keys(expected), 'FPIB', 'FPMR', 'FPPA', 'FPSA', ''])
  assert.strictEqual(V.inferType({ unit }), ['BAC', 'MV27', 'TEMIS'].includes(unit) ? 'Fretado' : 'Regular', `${unit} default type`);

// Roda a detecção real do Assistant sobre cada endereço que o V-Drops abre.
const slice = (from, to) => { const a = assistant.indexOf(from), b = assistant.indexOf(to, a); assert(a >= 0 && b > a, from); return assistant.slice(a, b); };
const detectSource = slice('const MV23_LIST_ID', 'const MAX_AGE_MS') + slice('function normalizeListId', '\n  }\n') + '\n}\n' + slice('function safeDecode', '  if (BETA_PAGE || VOPS_PAGE) {');
const detect = url => {
  const u = new URL(url);
  return Function('SHAREPOINT_HOST', 'location', 'URL', detectSource + '\nreturn detectModecTarget();')(true, { pathname: u.pathname, href: u.href }, URL);
};
for (const [unit, url] of Object.entries(expected)) {
  assert.strictEqual(V.formUrl(unit), url, `${unit} form address`);
  const found = detect(url);
  assert(found, `Assistant must recognize ${unit}`);
  assert.strictEqual(found.unit, unit);
  assert.strictEqual(found.listId, V.targets[unit].listId, `${unit} list ID shared by V-Drops and Assistant`);
}
// A MV23 também abre pelo endereço com código da lista; antes isso derrubava o Assistant.
assert.strictEqual(detect(form('TT-Jacarepagu-MV23', '7DF668AF-10ED-41F0-B197-60DA80BCE846')).unit, 'MV23');
assert.strictEqual(detect(page('TT-Jacarepagu-MV22') + '?ListId=%7B00000000-0000-4000-8000-000000000001%7D').unit, 'MV22');
// 0.3.10: o formulário da MV27 pode chegar pela página da lista, sem o código.
assert.strictEqual(detect(page('TT-Jacarepagu-MV27')).listId, V.targets.MV27.listId);
assert(assistant.includes('detectModecTarget() || await waitForModecForm()'), 'Assistant must keep looking and never stay silent');
// Site de uma unidade com a lista de outra continua recusado.
assert.strictEqual(detect(form('TT-Jacarepagu-MV24', '8C866DEF-12FF-47F3-B4B2-46B587C1F789')), null);
assert.strictEqual(detect(page('TT-Jacarepagu-MV23') + '?ListId=%7B8C866DEF-12FF-47F3-B4B2-46B587C1F789%7D'), null);

assert(assistant.includes("const VERSION = '0.3.10'"));
assert(assistant.includes("String(payload.target?.unit || '').trim().toUpperCase() === activeModecTarget.unit"));
assert(assistant.includes("String(payload.fields?.unidade || '').trim().toUpperCase() !== String(payload.target?.unit || '').trim().toUpperCase()"), 'package unit must agree with the actual flight field');
assert(assistant.includes("target:{company:'MODEC',unit:String(payload.target.unit).trim().toUpperCase(),listId:normalizeListId(expectedTarget.listId)}"));
console.log('ok - V-Drops opens the right form for all 15 MODEC units and the Assistant recognizes each one');
