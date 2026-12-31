const fs = require('fs');
const path = require('path');
const assert = require('assert');
const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const match = source.match(/const UN=(\{[^\n]+\});/);
assert(match, 'main unit table must remain available');
const units = Function('return (' + match[1] + ')')();
const expected = {
  BAC: ['Bacalhau', '2:40'], MV15: ['Macaé', '1:10'], MV18: ['Niterói', '0:40'],
  MV20: ['Santos', '1:33'], MV22: ['Angra dos Reis', '2:38'], MV23: ['São Paulo', '2:40'],
  MV24: ['Mangaratiba', '2:13'], MV26: ['Itaguaí', '2:10'], MV27: ['Caraguatatuba', '2:30'],
  MV29: ['Campos dos Goytacazes', '1:20'], MV30: ['Carioca', '2:30'], MV31: ['Guanabara', '2:10'],
  MV32: ['Almirante Barroso', '2:10'], MV33: ['Anita Garibaldi', '2:50'], TEMIS: ['Temis', '2:40']
};
for (const [code, [name, duration]] of Object.entries(expected)) {
  assert.deepStrictEqual(units[code], [code, name, duration], `${code} unit name and duration`);
}
assert(source.includes('MV(15|18|20|22|23|24|26|27|29|30|31|32|33)'), 'flight parser must recognize all configured MV codes');
assert(source.includes("if(/\\bTEMIS\\b/i.test(t))m.unit='TEMIS'"), 'flight parser must recognize TEMIS');
assert.strictEqual(Object.keys(expected).length, 15);
console.log('ok - V-OPS recognizes all 15 MODEC units with the original unit names and durations');