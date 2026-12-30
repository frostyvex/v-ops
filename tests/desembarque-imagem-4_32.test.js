/* Compatibilidade do nome de teste legado: o renderer Canvas 4.32 foi substituído pelo modelo mestre SVG 4.34. */
const assert = require('assert');
const API = require('../desembarque-imagem.js');
const sample = API.fromVehicles({
  prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Badera Mohamed',
  vehicles: [{ number: '115', passengers: [
    { name: 'Flavia Paes Manhaes Da Motta', destination: 'Aeroporto Galeão - GIG' }
  ] }]
});
const model = API.createSVG(sample);
assert.strictEqual(model.width, model.height);
assert(model.svg.includes('DESEMBARQUE'));
assert(model.svg.includes('CARRO'));
assert(sample.footer.includes('Badera Mohamed'));
assert.strictEqual(API.aircraftLine('PR-JBQ', '12H45'), 'Aeronave PR-JBQ completou a missão e pousou no Aerojac aprox às 12:45');
console.log('6 verificações de compatibilidade passaram.');
