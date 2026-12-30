/* Testes do gerador visual de desembarque V-OPS 4.32.0 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const API = require('../desembarque-imagem.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const ver = fs.readFileSync(path.join(root, 'versao.js'), 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok - ' + name); }

test('formata horário com dois-pontos a partir de HH:MM', () => assert.strictEqual(API.formatTime('12:45'), '12:45'));
test('normaliza horário digitado com H para HH:MM na imagem', () => assert.strictEqual(API.formatTime('12H45'), '12:45'));
test('rejeita horário fora do padrão válido', () => assert.strictEqual(API.formatTime('27:85'), ''));
test('monta a frase operacional oficial do V-OPS', () => assert.strictEqual(API.aircraftLine('PR-JBQ', '12:45'), 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12:45'));
test('agrupa passageiros com mesmo destino sem repetir destino', () => {
  const groups = API.destinationGroups([
    { name: 'Flavia Paes', destination: 'Aeroporto Galeão - GIG' },
    { name: 'Francisco Nicolau', destination: 'Aeroporto Galeão - GIG' },
    { name: 'Ewellin Gomes', destination: 'Shopping Estrada Campos' }
  ]);
  assert.strictEqual(groups.length, 2);
  assert.deepStrictEqual(groups[0].passengers.map(x => x.name), ['Flavia Paes', 'Francisco Nicolau']);
  assert.strictEqual(groups[0].destination, 'Aeroporto Galeão - GIG');
});
test('agrupa destinos ignorando diferença de caixa e acentuação', () => {
  const groups = API.destinationGroups([
    { name: 'Pessoa Um', destination: 'Rodoviária Novo Rio' },
    { name: 'Pessoa Dois', destination: 'RODOVIARIA NOVO RIO' }
  ]);
  assert.strictEqual(groups.length, 1);
  assert.strictEqual(groups[0].passengers.length, 2);
});
test('mantém destinos diferentes separados dentro do mesmo carro', () => {
  const data = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '146', passengers: [
    { name: 'Guilherme Souza', destination: 'Rodoviária Novo Rio' },
    { name: 'Ewellin Gomes', destination: 'Shopping Estrada Campos' }
  ] }] });
  assert.strictEqual(data.vehicles.length, 1);
  assert.strictEqual(data.vehicles[0].groups.length, 2);
});
test('mantém o mesmo veículo com identificação fixa na estrutura de dados', () => {
  const data = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [
    { number: '115', passengers: [{ name: 'Ana Silva', destination: 'Galeão' }] },
    { number: '146', passengers: [{ name: 'João Souza', destination: 'Novo Rio' }, { name: 'Maria Souza', destination: 'Campos' }] }
  ] });
  assert.deepStrictEqual(data.vehicles.map(x => x.number), ['115', '146']);
});
test('aplica rodapé com preposto quando informado', () => {
  const d = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Ana da Silva', vehicles: [{ number: '115', passengers: [{ name: 'Pessoa Um', destination: 'Galeão' }] }] });
  assert.strictEqual(d.footer, 'Desembarque realizado pelo preposto Ana da Silva.');
});
test('usa rodapé padrão quando não há preposto', () => {
  const d = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '115', passengers: [{ name: 'Pessoa Um', destination: 'Galeão' }] }] });
  assert.strictEqual(d.footer, 'Desembarque realizado corretamente.');
});
test('converte relatório manual em colunas passageiro/destino', () => {
  const report = [
    'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12H45',
    'Informações de desembarque Modec:',
    'Carro 146',
    '🚹 Guilherme Souza Franco',
    '🚹 Jonatha Selva Carvalho',
    '🚹 Jaroslaw Jan Bartczak',
    '📍 Rodoviária Novo Rio',
    '🚹 Ewellin de Gusmão Gomes',
    '📍 Shopping Estrada Campos'
  ].join('\n');
  const result = API.parseManual(report, { preposto: 'Felipe Souza' });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.data.aircraftLine, 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12:45');
  assert.strictEqual(result.data.vehicles[0].groups.length, 2);
  assert.deepStrictEqual(result.data.vehicles[0].groups[0].passengers.map(x => x.name), ['Guilherme Souza Franco', 'Jonatha Selva Carvalho', 'Jaroslaw Jan Bartczak']);
  assert.strictEqual(result.data.vehicles[0].groups[1].destination, 'Shopping Estrada Campos');
  assert.strictEqual(result.data.footer, 'Desembarque realizado pelo preposto Felipe Souza.');
});
test('manual aceita linha passageiro | destino', () => {
  const result = API.parseManual('Aeronave PR-JBQ chegou às 12:45\nCarro 115\nFlavia Paes | Aeroporto Galeão - GIG', {});
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.data.vehicles[0].groups[0].passengers[0].name, 'Flavia Paes');
});
test('não inventa veículo ou passageiro quando relatório manual não pode ser interpretado', () => {
  const result = API.parseManual('Aeronave PR-JBQ chegou às 12:45\nTexto sem lista de carros', {});
  assert.strictEqual(result.ok, false);
  assert(result.errors.some(x => x.includes('Nenhum veículo')));
});
test('valida prefixo, horário e veículos antes de exportar', () => {
  const errors = API.validationErrors(API.fromVehicles({ vehicles: [] }));
  assert.strictEqual(errors.length, 3);
});
test('index carrega o renderer e mantém controles de imagem/download', () => {
  assert(html.includes('<script src="desembarque-imagem.js"></script>'));
  assert(html.includes('gerarImagemDesembarque()'));
  assert(html.includes('baixarImagemDesembarque()'));
  assert(html.includes('VOPSPreposto.get()'));
});
test('versão e cache offline incluem o módulo novo', () => {
  assert(ver.includes("self.VOPS_VERSAO='4.32.0'"));
  assert(sw.includes("'./desembarque-imagem.js'"));
});
test('bloco azul de veículo possui largura e altura fixas no renderer', () => {
  const source = fs.readFileSync(path.join(root, 'desembarque-imagem.js'), 'utf8');
  assert(source.includes('var tile = 144'));
  assert(source.includes('layout.tile, layout.tile'));
});
test('renderizador utiliza canvas determinístico e exportação PNG', () => {
  const source = fs.readFileSync(path.join(root, 'desembarque-imagem.js'), 'utf8');
  assert(source.includes("createElement('canvas')"));
  assert(source.includes("'image/png'"));
  assert(source.includes('canvas.toBlob'));
});

test('permite identidade de outra empresa por configuração de marca', () => {
  const d = API.fromVehicles({ company: 'SBM Offshore', branding: { companyName: 'SBM Offshore', logoText: 'SBM', primary: '#123456' }, prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '115', passengers: [{ name: 'Ana Silva', destination: 'Galeão' }] }] });
  const theme = API.resolveBranding(d);
  assert.strictEqual(theme.companyName, 'SBM Offshore');
  assert.strictEqual(theme.logoText, 'SBM');
  assert.strictEqual(theme.primary, '#123456');
});



test('canvas de saída mantém proporção quadrada para demonstração padrão', () => {
  const noop = () => {};
  const ctx = {
    measureText: value => ({ width: String(value).length * 12 }),
    beginPath: noop, moveTo: noop, arcTo: noop, closePath: noop, fill: noop, stroke: noop, save: noop, restore: noop,
    fillRect: noop, fillText: noop, quadraticCurveTo: noop, lineTo: noop, arc: noop
  };
  global.document = { createElement: tag => tag === 'canvas' ? { width: 0, height: 0, getContext: () => ctx } : {} };
  const sample = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [
    { number: '115', passengers: [{ name: 'Flavia Paes', destination: 'Galeão' }] },
    { number: '146', passengers: [{ name: 'Guilherme Souza', destination: 'Novo Rio' }, { name: 'Ewellin Gomes', destination: 'Shopping Estrada Campos' }] }
  ] });
  const canvas = API.createCanvas(sample);
  assert.strictEqual(canvas.width, canvas.height);
  assert(canvas.width >= 1600);
  delete global.document;
});


test('layout com seis veículos e nomes longos permanece quadrado e aumenta de tamanho', () => {
  const noop = () => {};
  const ctx = {
    measureText: value => ({ width: String(value).length * 12 }),
    beginPath: noop, moveTo: noop, arcTo: noop, closePath: noop, fill: noop, stroke: noop, save: noop, restore: noop,
    fillRect: noop, fillText: noop, quadraticCurveTo: noop, lineTo: noop, arc: noop
  };
  global.document = { createElement: tag => tag === 'canvas' ? { width: 0, height: 0, getContext: () => ctx } : {} };
  const vehicles = Array.from({ length: 6 }, (_, i) => ({ number: String(110 + i), passengers: [
    { name: 'Colaborador com nome completo de exemplo ' + i, destination: 'Aeroporto Internacional do Galeão - Terminal de desembarque de passageiros' },
    { name: 'Segundo colaborador ' + i, destination: 'Aeroporto Internacional do Galeão - Terminal de desembarque de passageiros' }
  ] }));
  const canvas = API.createCanvas(API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles }));
  assert.strictEqual(canvas.width, canvas.height);
  assert(canvas.width > 1600);
  delete global.document;
});

console.log('\n' + passed + ' testes passaram.');
