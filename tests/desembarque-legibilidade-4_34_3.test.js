/* V-OPS 4.35.0 · regressão de legibilidade e fidelidade à referência aprovada */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const API = require('../desembarque-imagem.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const ver = fs.readFileSync(path.join(__dirname, '..', 'versao.js'), 'utf8');
const sample = API.fromVehicles({ company:'MODEC', prefix:'PR-JBQ', arrivalTime:'12:45', preposto:'Geralt de Rívia', vehicles:[
  {number:'115', passengers:[{name:'Luz Morena De Orion Da Silva',destination:'Aeroporto Galeão - GIG'},{name:'Baby Dinossauro Da Silva Sauro',destination:'Aeroporto Galeão - GIG'}]},
  {number:'146', passengers:[{name:'Garen Demacia Franco',destination:'Rodoviária Novo Rio'},{name:'Johnny Silverhand Neto',destination:'Rodoviária Novo Rio'},{name:'Jaskier Dandelion Bardo',destination:'Rodoviária Novo Rio'},{name:'Evelyn De Runeterra Sadomaso',destination:'Shopping Estrada Campos'}]},
  {number:'152', passengers:[{name:'Astarion Ancunin Vampiro',destination:'Aeroporto Galeão - GIG'},{name:'Ulfric Stormcloak De Skyrim',destination:'Aeroporto Galeão - GIG'}]},
  {number:'144', passengers:[{name:'Jinx Psiquiatra De Zaun',destination:'SDU / Hotel Royal Regency Palace Fla'}]}
]});
const svg = API.createSVG(sample).svg;
let n=0; function test(name, fn){fn();n++;console.log('ok - '+name)}
test('recupera a composição horizontal do bloco azul do veículo',()=>{
  assert(svg.includes('width="108" height="100" viewBox="0 0 24 24"'));
  assert(svg.includes('font-size="30" font-weight="800" fill="#FFFFFF"'));
  assert(svg.includes('font-size="60" font-weight="800" fill="#FFFFFF"'));
  assert(svg.includes('width="300" height="130" rx="17"'));
});
test('restaura o divisor vermelho entre identificação do carro e passageiros',()=>{
  assert(svg.includes('x="336"'));
  assert(svg.includes('width="8"'));
});
test('usa tipografia maior e mais forte para nomes e destinos',()=>{
  assert(svg.includes('font-size="30" font-weight="800"'));
  assert(svg.includes('font-size="24" font-weight="800"'));
});
test('quebra destinos conhecidos em linhas naturais sem cortar o nome',()=>{
  assert(svg.includes('>Aeroporto</tspan>'));
  assert(svg.includes('>Galeão - GIG</tspan>'));
  assert(svg.includes('>Rodoviária</tspan>'));
  assert(svg.includes('>Novo Rio</tspan>'));
  assert(svg.includes('>Shopping</tspan>'));
  assert(svg.includes('>Estrada Campos</tspan>'));
  assert(svg.includes('>SDU / Hotel Royal</tspan>'));
  assert(svg.includes('>Regency Palace Fla</tspan>'));
});
test('mantém o horário junto à expressão aproximada, sem deixar apenas 12:45 isolado',()=>{
  assert(svg.includes('aprox às 12:45'));
  assert(!svg.includes('>12:45</tspan>'));
});
test('não usa os fundos quadrados dos vetores de pessoa/grupo',()=>{
  assert(svg.includes('viewBox="9 12 38 36"'));
  assert(svg.includes('viewBox="9 25 38 28"'));
});
test('versão atualizada e editor de prévia preservado',()=>{
  assert(/^self\.VOPS_VERSAO='\d+\.\d+\.\d+';/m.test(ver));
  assert(html.includes('Conferir e editar dados do modelo'));
  assert(html.includes('baixarImagemDesembarque()'));
  assert(html.includes('baixarPdfDesembarque()'));
});
console.log('\n'+n+' testes de legibilidade passaram.');
