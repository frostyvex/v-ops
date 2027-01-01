/* Compatibilidade do nome de teste legado: o renderer Canvas 4.32 foi substituído pelo modelo mestre SVG 4.34. */
const assert = require('assert');
const API = require('../desembarque-imagem.js');
const sample = API.fromVehicles({
  prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Geralt de Rívia',
  vehicles: [{ number: '115', passengers: [
    { name: 'Luz Morena De Orion Da Silva', destination: 'Aeroporto Galeão - GIG' }
  ] }]
});
const model = API.createSVG(sample);
assert(model.width === 1200 && model.height > 600);
assert(model.svg.includes('DESEMBARQUE'));
assert(model.svg.includes('CARRO'));
assert(sample.footer.includes('Geralt de Rívia'));
assert.strictEqual(API.aircraftLine('PR-JBQ', '12H45'), 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12:45');
console.log('6 verificações de compatibilidade passaram.');
