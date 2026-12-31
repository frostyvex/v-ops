/* V-OPS 4.40.0 · script do Offvoos com os seis aeroportos: lê todos e para na primeira recusa. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'apps-script-offvoos.gs'), 'utf8');
const linha = n => '<tr class="flight-row" data-scheduled-iso="2026-12-31T10:00:00-03:00"><td class="col-flight">#' + n + '</td><div class="time-main">10:00</div></tr>';
function roda(resp) {
  const cache = {}, props = {}, urls = [];
  const m = {}, f = new Function('module', 'CacheService', 'PropertiesService', 'UrlFetchApp', 'Utilities', src + '\n;return {ler:lerAgora_,PAGINAS,MINUTOS}');
  const o = f({ exports: m }, { getScriptCache: () => ({ put: (k, v) => { cache[k] = v; } }) }, { getScriptProperties: () => ({ setProperty: (k, v) => { props[k] = v; } }) },
    { fetch: u => { urls.push(u); const c = resp(u); return { getResponseCode: () => c, getContentText: () => linha(900000001) }; } }, { sleep: () => {} });
  o.ler(); return { cache, props, urls, o };
}
const aero = fs.readFileSync(path.join(__dirname, '..', 'vops-aero.js'), 'utf8').match(/off: '([a-z-]+)'/g).map(x => x.slice(6, -1));
let r = roda(() => 200);
assert.deepStrictEqual([...r.o.PAGINAS].sort(), aero.sort()); assert.strictEqual(r.urls.length, 6); assert.strictEqual(r.o.MINUTOS, 10);
aero.forEach(p => { assert(r.cache['v_' + p]); assert.strictEqual(r.cache['e_' + p], '-'); });
r = roda(u => /marica/.test(u) ? 429 : 200); assert.strictEqual(r.urls.length, 2); assert(r.props.PAUSA); assert.strictEqual(r.cache.e_vitoria, 'O Offvoos respondeu 429.');
r = roda(u => /marica/.test(u) ? 500 : 200); assert.strictEqual(r.urls.length, 6); assert(!r.props.PAUSA);
console.log('OK · seis aeroportos, pausa e erro isolado');
