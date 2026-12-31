/* V-OPS 4.35.0 — catálogo compartilhado de aeronaves, modelos e companhias.
   Uso: node tests/aeronaves-4_33.test.js */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html');
const cloud = read('vops-cloud.js');
const version = read('versao.js');
const rules = read('firestore.rules');
let ok = 0;
function test(name, fn) { fn(); ok++; console.log('ok - ' + name); }

function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert(start >= 0, 'função ausente: ' + name);
  let brace = source.indexOf('{', start), depth = 0, quote = '', esc = false, template = false;
  for (let i = brace; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (quote) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (template) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '`') template = false;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '`') { template = true; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('não consegui extrair ' + name);
}

const cleaner = extractFunction(cloud, 'limpaAeronaves');
const limpaAeronaves = new Function(cleaner + '; return limpaAeronaves;')();

test('normaliza prefixo para maiúsculas e preserva os três campos', () => {
  assert.deepStrictEqual(limpaAeronaves([{ prefix: 'pr-cgo', modelo: 'AW139', cia: 'Omni' }]),
    [{ prefix: 'PR-CGO', modelo: 'AW139', cia: 'Omni' }]);
});
test('rejeita prefixo/modelo/companhia incompletos', () => {
  assert.deepStrictEqual(limpaAeronaves([
    { prefix: 'PR-CG', modelo: 'AW139', cia: 'Omni' },
    { prefix: 'PR-AAA', modelo: 'A', cia: 'Omni' },
    { prefix: 'PR-BBB', modelo: 'AW139', cia: 'X' }
  ]), []);
});
test('deduplica prefixo e mantém o primeiro registro válido', () => {
  assert.deepStrictEqual(limpaAeronaves([
    { prefix: 'PR-CGO', modelo: 'AW139', cia: 'Omni' },
    { prefix: 'pr-cgo', modelo: 'AW189', cia: 'Outra' }
  ]), [{ prefix: 'PR-CGO', modelo: 'AW139', cia: 'Omni' }]);
});
test('migração inclui PR-CGO | AW139 | Omni como registro inicial', () => {
  assert(html.includes("{prefix:'PR-CGO',modelo:'AW139',cia:'Omni'}"));
  assert(cloud.includes("{ prefix: 'PR-CGO', modelo: 'AW139', cia: 'Omni' }"));
});
test('catálogo inicial contém aeronaves legadas que agora podem ser editadas e removidas', () => {
  assert(html.includes('const AC_LEGADA='));
  assert(html.includes('Object.entries(AC_LEGADA).map(([prefix,v])=>({prefix,modelo:v[0],cia:v[1]}))'));
  assert(html.includes('const AC={}'));
});
test('catálogo compartilhado substitui o mapa de aeronaves em uso', () => {
  assert(html.includes('function aplicarAeronavesCompartilhadas(lista)'));
  assert(html.includes('aplicarAeronavesCompartilhadas(o.aeronaves)'));
  assert(html.includes('function listasShared()'));
});
test('mudança de companhia/modelo atualiza o mapa e exclusão remove o prefixo', () => {
  const legacyMatch = html.match(/const AC_LEGADA=(\{[^\n]+\});\nconst AC=\{\};/);
  assert(legacyMatch, 'AC_LEGADA não encontrado');
  const seedMatch = html.match(/const AERONAVES_INICIAIS=([^;]+);/);
  assert(seedMatch, 'AERONAVES_INICIAIS não encontrado');
  const apply = extractFunction(html, 'aplicarAeronavesCompartilhadas');
  const factory = new Function('const AC_LEGADA=' + legacyMatch[1] + '; const AC={}; const AERONAVES_INICIAIS=' + seedMatch[1] + '; ' + apply + '; return {AC, AERONAVES_INICIAIS, aplicarAeronavesCompartilhadas};');
  const catalog = factory();
  catalog.aplicarAeronavesCompartilhadas(catalog.AERONAVES_INICIAIS);
  assert.deepStrictEqual(catalog.AC['PR-CGO'], ['AW139', 'Omni']);
  catalog.aplicarAeronavesCompartilhadas([{ prefix: 'PR-CGO', modelo: 'AW189', cia: 'Outra Companhia' }]);
  assert.deepStrictEqual(catalog.AC['PR-CGO'], ['AW189', 'Outra Companhia']);
  catalog.aplicarAeronavesCompartilhadas([]);
  assert.strictEqual(catalog.AC['PR-CGO'], undefined);
});
test('admin card usa a verificação de conta administrativa existente', () => {
  const admin = html.slice(html.indexOf('function adminCard(){'), html.indexOf('let ADM_AERONAVE_IDX=', html.indexOf('function adminCard(){')));
  assert(admin.includes('C.isAdmin&&C.isAdmin()'));
  assert(cloud.includes("var ADMIN_EMAILS = ['frostyvex@gmail.com']"));
  assert(rules.includes("request.auth.token.email == 'frostyvex@gmail.com'"));
  assert(rules.includes('request.auth.token.email_verified == true'));
});
test('popup exige prefixo, modelo e companhia aérea', () => {
  assert(html.includes('function admAeronaveAbrir(i)'));
  assert(html.includes('id="vops-aer-prefix"'));
  assert(html.includes('id="vops-aer-modelo"'));
  assert(html.includes('id="vops-aer-cia"'));
  assert(html.includes('OK · Salvar'));
});
test('prefixo duplicado é recusado e edição atualiza registro existente', () => {
  const save = html.slice(html.indexOf('function admAeronaveSalvar(){'), html.indexOf('function admAeronaveExcluir(', html.indexOf('function admAeronaveSalvar(){')));
  assert(save.includes('duplicate>=0'));
  assert(save.includes('a[ADM_AERONAVE_IDX]=record'));
  assert(save.includes('C.isAdmin&&C.isAdmin()'));
});
test('exclusão exige confirmação e permissão administrativa', () => {
  const del = html.slice(html.indexOf('function admAeronaveExcluir('), html.indexOf('function novo(', html.indexOf('function admAeronaveExcluir(')));
  assert(del.includes('C.isAdmin&&C.isAdmin()'));
  assert(del.includes('confirm('));
  assert(del.includes('a.splice(i,1)'));
});
test('catálogo é armazenado no mesmo documento compartilhado da equipe', () => {
  assert(cloud.includes("var LISTAS_KEYS = ['empresas', 'destinos']"));
  assert(cloud.includes("d.aeronaves = limpaAeronaves("));
  assert(cloud.includes('o.aeronaves = d.aeronaves'));
  assert(cloud.includes("getDoc(doc(db, 'config', 'listas'))"));
});
test('migração de documento antigo não sobrescreve lista inicial local', () => {
  assert(cloud.includes("Object.prototype.hasOwnProperty.call(d, 'aeronaves') ? limpaAeronaves(d.aeronaves) : listasLocal().aeronaves"));
});
test('versao.js no formato X.Y.Z e estrutura de cache offline preservada', () => {
  assert(/^self\.VOPS_VERSAO='\d+\.\d+\.\d+';/m.test(version));
  assert(read('sw.js').includes("'./vops-cloud.js'"));
  assert(read('sw.js').includes("'./index.html'"));
});
test('listas existentes de empresas e destinos continuam no painel administrativo', () => {
  assert(html.includes("const ADM_BLOCOS=[['empresas','Empresas','Nova empresa'],['destinos','Destinos do desembarque','Novo destino']]"));
  assert(html.includes("${ADM_BLOCOS.map(bloco).join('')}${adminAeronavesHTML(o.aeronaves)}"));
});
console.log('\n' + ok + ' testes passaram.');
