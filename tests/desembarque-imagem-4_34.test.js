/* V-OPS 4.35.0 · modelo mestre SVG e exportação PNG/PDF */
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
function sample() {
  return API.fromVehicles({ company: 'MODEC', prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Geralt de Rívia', vehicles: [
    { number: '115', passengers: [{ name: 'Luz Morena De Orion Da Silva', destination: 'Aeroporto Galeão - GIG' }, { name: 'Baby Dinossauro Da Silva Sauro', destination: 'Aeroporto Galeão - GIG' }] },
    { number: '146', passengers: [{ name: 'Garen Demacia Franco', destination: 'Rodoviária Novo Rio' }, { name: 'Johnny Silverhand Neto', destination: 'Rodoviária Novo Rio' }, { name: 'Jaskier Dandelion Bardo', destination: 'Rodoviária Novo Rio' }, { name: 'Evelyn De Runeterra Sadomaso', destination: 'Shopping Estrada Campos' }] },
    { number: '152', passengers: [{ name: 'Astarion Ancunin Vampiro', destination: 'Aeroporto Galeão - GIG' }, { name: 'Ulfric Stormcloak De Skyrim', destination: 'Aeroporto Galeão - GIG' }] },
    { number: '144', passengers: [{ name: 'Jinx Psiquiatra De Zaun', destination: 'SDU / Hotel Royal Regency Palace Fla' }] }
  ] });
}

test('formata horário com dois-pontos e normaliza entrada antiga com H', () => {
  assert.strictEqual(API.formatTime('12:45'), '12:45');
  assert.strictEqual(API.formatTime('12H45'), '12:45');
  assert.strictEqual(API.formatTime('27:85'), '');
});
test('mantém exatamente a frase operacional atual do V-OPS', () => {
  assert.strictEqual(API.aircraftLine('PR-JBQ', '12:45'), 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12:45');
});
test('agrupa passageiros do mesmo destino sem repetir o destino', () => {
  const groups = API.destinationGroups([{ name: 'Ana Silva', destination: 'Aeroporto Galeão - GIG' }, { name: 'Bia Souza', destination: 'Aeroporto Galeão - GIG' }, { name: 'Caio Lima', destination: 'Shopping Estrada Campos' }]);
  assert.strictEqual(groups.length, 2);
  assert.strictEqual(groups[0].passengers.length, 2);
});
test('agrupa destinos ignorando caixa e acentuação', () => {
  const groups = API.destinationGroups([{ name: 'Pessoa Um', destination: 'Rodoviária Novo Rio' }, { name: 'Pessoa Dois', destination: 'RODOVIARIA NOVO RIO' }]);
  assert.strictEqual(groups.length, 1);
});
test('mantém destinos diferentes em grupos distintos no mesmo veículo', () => {
  const d = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '146', passengers: [{ name: 'Garen Demacia', destination: 'Rodoviária Novo Rio' }, { name: 'Evelyn Sadomaso', destination: 'Shopping Estrada Campos' }] }] });
  assert.strictEqual(d.vehicles[0].groups.length, 2);
});
test('aplica rodapé dinâmico com preposto e fallback sem nome', () => {
  assert.strictEqual(sample().footer, 'Desembarque realizado pelo preposto Geralt de Rívia.');
  const d = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '115', passengers: [{ name: 'Pessoa Um', destination: 'Galeão' }] }] });
  assert.strictEqual(d.footer, 'Desembarque realizado corretamente.');
});
test('interpreta o texto manual já organizado e conserva passageiros por destino', () => {
  const report = ['Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12H45', 'Informações de desembarque Modec:', 'Carro 146', '🚹 Garen Demacia Franco', '🚹 Johnny Silverhand Neto', '🚹 Jaskier Dandelion Bardo', '📍 Rodoviária Novo Rio', '🚹 Evelyn de Runeterra Sadomaso', '📍 Shopping Estrada Campos'].join('\n');
  const r = API.parseManual(report, { preposto: 'Felipe Souza' });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.data.aircraftLine, 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12:45');
  assert.strictEqual(r.data.vehicles[0].groups.length, 2);
  assert.deepStrictEqual(r.data.vehicles[0].groups[0].passengers.map(p => p.name), ['Garen Demacia Franco', 'Johnny Silverhand Neto', 'Jaskier Dandelion Bardo']);
  assert.strictEqual(r.data.footer, 'Desembarque realizado pelo preposto Felipe Souza.');
});
test('manual aceita formato Nome | Destino', () => {
  const r = API.parseManual('Aeronave PR-JBQ chegou às 12:45\nCarro 115\nLuz Morena | Aeroporto Galeão - GIG', {});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.data.vehicles[0].groups[0].passengers[0].name, 'Luz Morena');
});
test('rejeita dados sem aeronave, horário ou veículo', () => {
  assert.strictEqual(API.validationErrors(API.fromVehicles({ vehicles: [] })).length, 3);
});
test('modelo mestre é SVG quadrado e inclui cabeçalho, faixa de voo e rodapé', () => {
  const d = sample(), m = API.createSVG(d);
  assert.strictEqual(m.width, m.height);
  assert(m.svg.startsWith('<svg'));
  assert(m.svg.includes('DESEMBARQUE'));
  assert(m.svg.includes('INFORMAÇÕES DE DESEMBARQUE'));
  assert(m.svg.includes('Aeronave PR-JBQ completou a missão e pousou no Aerojac'));
  assert(m.svg.includes('aprox às 12:45'));
  assert(m.svg.includes('Desembarque realizado pelo preposto Geralt de Rívia.'));
});
test('cada veículo recebe bloco azul fixo de 300 por 130, inclusive o carro com mais passageiros', () => {
  const svg = API.createSVG(sample()).svg;
  const tiles = svg.match(/width="300" height="130" rx="17"/g) || [];
  assert.strictEqual(tiles.length, 4);
});
test('o carro 146 cresce na área branca sem aumentar o bloco azul', () => {
  const m = API.createSVG(sample());
  assert(m.layout.rows[1].layout.height > 132);
  assert.strictEqual(m.layout.rows[0].layout.height, 132);
  assert.strictEqual(m.layout.rows[1].layout.height >= 132, true);
  assert.strictEqual((m.svg.match(/width="300" height="130" rx="17"/g) || []).length, 4);
});
test('destino compartilhado é impresso uma única vez por veículo', () => {
  const svg = API.createSVG(sample()).svg;
  const firstCar = svg.slice(svg.indexOf('115'), svg.indexOf('CARRO', svg.indexOf('115') + 4) > -1 ? svg.indexOf('CARRO', svg.indexOf('115') + 4) : svg.length);
  assert((svg.match(/>Galeão - GIG<\/tspan>/g) || []).length === 2); // carros 115 e 152; uma ocorrência em cada cartão
});
test('modelo mantém nome longo e destino longo sem reduzir fonte', () => {
  const d = API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '150', passengers: [{ name: 'Colaborador Com Nome Composto Muito Extenso Para Testar A Quebra De Linha', destination: 'Aeroporto Internacional do Galeão Terminal de Desembarque' }] }] });
  const svg = API.createSVG(d).svg;
  assert(svg.includes('Colaborador Com Nome Composto'));
  assert(svg.includes('>Aeroporto</tspan>'));
  assert(svg.includes('>Internacional</tspan>'));
  assert(svg.includes('font-size="30"'));
  assert(svg.includes('font-size="24"'));
});
test('seis veículos e nomes longos continuam quadrados e ampliam a prancha sem comprimir cartões', () => {
  const vehicles = Array.from({ length: 6 }, (_, i) => ({ number: String(110 + i), passengers: [
    { name: 'Colaborador com nome completo de exemplo ' + i, destination: 'Aeroporto Internacional do Galeão - Terminal de desembarque de passageiros' },
    { name: 'Segundo colaborador ' + i, destination: 'Aeroporto Internacional do Galeão - Terminal de desembarque de passageiros' }
  ] }));
  const m = API.createSVG(API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles }));
  assert.strictEqual(m.width, m.height);
  assert(m.width > 1254);
  assert.strictEqual((m.svg.match(/width="300" height="130" rx="17"/g) || []).length, 6);
});
test('identidade de outra empresa continua configurável', () => {
  const d = API.fromVehicles({ company: 'SBM Offshore', branding: { companyName: 'SBM Offshore', logoText: 'SBM', primary: '#123456' }, prefix: 'PR-JBQ', arrivalTime: '12:45', vehicles: [{ number: '115', passengers: [{ name: 'Ana Silva', destination: 'Galeão' }] }] });
  const theme = API.resolveBranding(d);
  assert.strictEqual(theme.companyName, 'SBM Offshore');
  assert.strictEqual(theme.logoText, 'SBM');
  assert.strictEqual(theme.primary, '#123456');
});
test('exportação PDF produz Blob application/pdf com imagem incorporada e página quadrada', () => {
  const jpeg = new Uint8Array([0xFF,0xD8,0xFF,0xD9]);
  const blob = API.makePdf(jpeg, 1254, 1254);
  assert.strictEqual(blob.type, 'application/pdf');
  assert(blob.size > 200);
  const source = fs.readFileSync(path.join(root, 'desembarque-imagem.js'), 'utf8');
  assert(source.includes('%PDF-1.4'));
  assert(source.includes('/MediaBox [0 0 ' + "' + page + ' ' + page"));
  assert(source.includes('/Subtype /Image'));
});
test('interface mantém o editor e oferece Teams + V-Drops sem botão PDF', () => {
  assert(html.includes('Conferir e editar dados do modelo'));
  assert(html.includes('vopsVisualEditorInput(this)'));
  assert(html.includes('baixarImagemDesembarque()'));
  assert(html.includes('copiarImagemDesembarqueTeams()'));
  assert(html.includes('enviarImagemDesembarqueVDrops()'));
  assert(html.includes('Copiar imagem para o Teams'));
  assert(html.includes('Enviar imagem ao V-Drops'));
  assert(!html.includes('⬇ Baixar PDF'));
  assert(html.includes('VOPSPreposto.get()'));
});
test('versão e cache offline incluem o módulo SVG sem remover os outros recursos', () => {
  assert(/^self\.VOPS_VERSAO='\d+\.\d+\.\d+';/m.test(ver));
  assert(sw.includes("'./desembarque-imagem.js'"));
  assert(sw.includes("'./vops-cloud.js'"));
  assert(sw.includes("'./preposto.js'"));
});
console.log('\n' + passed + ' testes passaram.');
