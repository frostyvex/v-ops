/* Arte de desembarque v3: o que o Caio pediu, medido. Substitui os testes de vetores 4.34.2 e legibilidade 4.34.3, que fixavam o desenho antigo. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const API = require('../desembarque-imagem.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let n = 0; function test(name, fn) { fn(); n++; console.log('ok - ' + name); }
const g = (d, ...nomes) => nomes.map(name => ({ name, destination: d }));
const make = x => API.createSVG(API.fromVehicles({ prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Geralt de Rívia', vehicles: [{ number: '146', passengers: [...g('Rodoviária Novo Rio', 'Garen Demacia Franco', 'Johnny Silverhand Neto', 'Jaskier Dandelion Bardo'), ...g('Shopping Estrada Campos', 'Evelynn De Runeterra')] }], ...x }));
const textos = svg => [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="([\d.]+)"[^>]*text-anchor="(\w+)">([^<]*)</g)].map(m => { const w = API.textWidth(m[5], +m[3]), x = +m[1] - (m[4] === 'middle' ? w / 2 : 0); return { t: m[5], x, r: x + w, y: +m[2], s: +m[3] }; });
test('textos antigos saíram; a linha abaixo do título só aparece se vier', () => {
  const s = make({}).svg;
  assert(!/RETORNO DE OPERA|DEPARTAMENTO/.test(s));
  assert(make({ subtitle: 'MV32 · Almirante Barroso' }).svg.includes('>MV32 · ALMIRANTE BARROSO<'));
});
test('aviso do pouso em uma linha e atendimento centralizado', () => {
  const t = textos(make({ serviceLine: 'Atendimento nº 501 • 30/12/2026' }).svg);
  assert(t.some(x => x.t === 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aproximadamente às 12:45' && x.x >= 32 && x.r <= 1168));
  const a = t.find(x => x.t.startsWith('ATENDIMENTO Nº 501')); assert(Math.abs((a.x + a.r) / 2 - 600) < 1);
});
test('destino nunca sai da caixa, nem nome invade o destino', () => {
  ['Aeroporto Galeão - GIG', 'SDU / Hotel Royal Regency Palace Fla', 'Aeroporto Internacional do Galeão Terminal de Desembarque', 'Pindamonhangabaiacuzinho', ''].forEach(d => {
    const nome = 'Colaborador Com Nome Composto Muito Extenso Para Testar Quebra', m = make({ vehicles: [{ number: '150', passengers: g(d, nome) }] });
    const box = m.svg.match(/<rect x="(\d+)" y="([\d.]+)" width="292" height="([\d.]+)"/), x0 = +box[1], y0 = +box[2], h = +box[3];
    const t = textos(m.svg), dest = t.filter(q => q.x === x0 + 64);
    assert(dest.length); dest.forEach(q => assert(q.r <= x0 + 292 - 8 && q.y <= y0 + h - 6 && q.y - q.s * .716 >= y0 + 6, d + ': ' + q.t));
    t.filter(q => nome.includes(q.t)).forEach(q => assert(q.r < x0));
  });
});
test('carro com dois destinos: cartão cresce e tem uma divisória', () => {
  const m = make({}), r = m.layout.rows[0];
  assert.strictEqual(r.groups.length, 2); assert(r.groups[0].height >= 3 * 54 && r.height === r.groups[0].height + r.groups[1].height);
});
test('faixa de OS não identificada e total com quem está sem OS', () => {
  const s = make({ pendingPassengers: ['Levi Ackerman', 'Satoru Gojo'] }).svg;
  assert(s.includes('OS não identificada para os seguintes PAX:') && s.includes('>Levi Ackerman<') && s.includes('TOTAL: 6 COLABORADORES (2 SEM OS)'));
  const sem = make({}).svg; assert(!sem.includes('OS não identificada') && sem.includes('>TOTAL: 4 COLABORADORES<'));
});
test('texto colado: lê o aviso de sem OS', () => {
  const r = API.parseManual('Aeronave PR-JBQ às 12:45\nCarro 115\n🚹 Jinx De Zaun\n📍 Galeão\n⚠️ Sem OS identificada: Levi Ackerman, Eren Jaeger e Satoru Gojo', {});
  assert.deepStrictEqual(r.data.pendingPassengers, ['Levi Ackerman', 'Eren Jaeger', 'Satoru Gojo']); assert.strictEqual(r.data.vehicles[0].groups[0].passengers.length, 1);
});
test('sem rede, com a marca embutida, e editor com as duas linhas novas', () => {
  const s = make({}).svg; assert(s.includes('<image href="data:image/png;base64,') && !/href="https?:/.test(s));
  ['subtitle', 'serviceLine'].forEach(k => assert(html.includes('data-vops-visual="' + k + '"')));
  ['Conferir e editar dados do modelo', 'baixarImagemDesembarque()', 'baixarPdfDesembarque()'].forEach(k => assert(html.includes(k)));
});
console.log('\n' + n + ' testes da arte passaram.');
