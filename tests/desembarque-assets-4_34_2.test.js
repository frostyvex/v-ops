/* V-OPS 4.35.0 · vetores fornecidos pelo usuário e marca MODEC correta */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const API = require('../desembarque-imagem.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'desembarque-imagem.js'), 'utf8');
const version = fs.readFileSync(path.join(__dirname, '..', 'versao.js'), 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok - ' + name); }
const data = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Geralt de Rívia', vehicles: [
  { number: '115', passengers: [{ name: 'Luz Morena De Orion Da Silva', destination: 'Aeroporto Galeão - GIG' }, { name: 'Baby Dinossauro Da Silva Sauro', destination: 'Aeroporto Galeão - GIG' }] },
  { number: '146', passengers: [{ name: 'Garen Demacia Franco', destination: 'Rodoviária Novo Rio' }, { name: 'Johnny Silverhand Neto', destination: 'Rodoviária Novo Rio' }, { name: 'Jaskier Dandelion Bardo', destination: 'Rodoviária Novo Rio' }, { name: 'Evelyn De Runeterra Sadomaso', destination: 'Shopping Estrada Campos' }] },
  { number: '152', passengers: [{ name: 'Astarion Ancunin Vampiro', destination: 'Aeroporto Galeão - GIG' }, { name: 'Ulfric Stormcloak De Skyrim', destination: 'Aeroporto Galeão - GIG' }] },
  { number: '144', passengers: [{ name: 'Jinx Psiquiatra De Zaun', destination: 'SDU / Hotel Royal Regency Palace Fla' }] }
] });
const svg = API.createSVG(data).svg;
test('incorpora o símbolo MODEC enviado em PNG embutido', () => {
  assert(src.includes('data:image/png;base64,'));
  assert(svg.includes('<image href="data:image/png;base64,'));
});
test('incorpora os quatro vetores enviados sem depender de arquivos externos', () => {
  ['peoplePath','personPath','carPath','helicopterPath'].forEach(k => assert(src.includes(k)));
  assert(svg.includes('<svg x="126" y="100" width="160" height="160" viewBox="0 0 512 512"'));
  assert(svg.includes('viewBox="0 0 24 24"'));
  assert(svg.includes('viewBox="9 12 38 36"'));
  assert(svg.includes('viewBox="9 25 38 28"'));
});
test('usa o vetor de duas pessoas na tarja e o vetor individual junto aos passageiros', () => {
  assert(svg.includes('x="86" y="400" width="68" height="52" viewBox="9 25 38 28"'));
  assert(svg.includes('x="365" y="'));
});
test('usa o símbolo MODEC real e mantém wordmark afastado', () => {
  assert(/<image href="data:image\/png;base64,[^"]+" x="\d+" y="8" width="76" height="76"/.test(svg));
  assert(svg.includes('font-size="55" font-weight="800" fill="#FFFFFF"'));
});
test('remove a barra vermelha vertical ao lado do helicóptero', () => {
  assert(!svg.includes('x="360" y="113" width="10" height="135"'));
  assert(svg.includes('x="390" y="193"'));
  assert(svg.includes('width="8"'));
});
test('carro, passageiros e helicóptero usam as áreas reservadas com folga', () => {
  assert((svg.match(/width="300" height="130" rx="17"/g) || []).length === 4);
  assert(svg.includes('x="42" y="') && svg.includes('width="108" height="100" viewBox="0 0 24 24"'));
  assert(svg.includes('x="365" y="') && svg.includes('width="31" height="31" viewBox="9 12 38 36"'));
  assert(svg.includes('x="126" y="100" width="160" height="160"'));
});
test('exportação permanece sem referências externas de rede', () => {
  assert(!/href="https?:\/\//.test(svg));
  assert(svg.includes('xmlns="http://www.w3.org/2000/svg"')); 
  assert(svg.includes('Desembarque realizado pelo preposto Geralt de Rívia.'));
});
test('versao.js no formato X.Y.Z', () => {
  assert(/^self\.VOPS_VERSAO='\d+\.\d+\.\d+';/m.test(version));
});
console.log('\n' + passed + ' testes de vetores e marca passaram.');
