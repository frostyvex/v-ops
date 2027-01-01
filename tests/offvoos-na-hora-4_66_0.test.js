/* V-OPS 4.66.0 · script do Offvoos lendo na hora: respeita 3 minutos, pausa e chave. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'apps-script-offvoos.gs'), 'utf8');
const linha = '<tr class="flight-row" data-scheduled-iso="2027-01-01T10:00:00-03:00"><td class="col-flight">#900000001</td><div class="time-main">10:00</div></tr>';
let agora = 1e12, st = 200; const cache = {}, props = { CHAVE: 'c' }, urls = [];
class Data extends Date { static now() { return agora; } }
const doGet = new Function('module', 'CacheService', 'PropertiesService', 'UrlFetchApp', 'Utilities', 'LockService', 'ContentService', 'Date', src + '\n;return doGet')({},
  { getScriptCache: () => ({ put: (k, v) => { cache[k] = v; }, get: k => cache[k] || null }) }, { getScriptProperties: () => ({ setProperty: (k, v) => { props[k] = v; }, getProperty: k => props[k] || null }) },
  { fetch: u => { urls.push(u); return { getResponseCode: () => st, getContentText: () => linha }; } }, { sleep() {} }, { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  { createTextOutput: t => ({ setMimeType: () => t }), MimeType: {} }, Data);
const pede = (b, x) => JSON.parse(doGet({ parameter: Object.assign({ k: 'c', b }, x) }));
let r = pede('marica'); assert(r.ok && r.naHora && !r.dados && !urls.length, 'sem pedir, não abre o site');
r = pede('marica', { agora: '1' }); assert.strictEqual(r.dados.ts, agora); assert.deepStrictEqual(urls, ['https://offvoos.com.br/marica']);
agora += 179000; r = pede('marica', { agora: '1' }); assert.strictEqual(urls.length, 1); assert.strictEqual(r.dados.ts, 1e12);
pede('macae', { agora: '1' }); assert.strictEqual(urls.length, 2, 'cada aeroporto tem a própria espera');
agora += 2000; st = 500; r = pede('marica', { agora: '1' }); assert.strictEqual(urls.length, 3); assert(r.erro && r.dados, 'falhou: fica a leitura anterior');
pede('marica', { agora: '1' }); assert.strictEqual(urls.length, 3, 'tentativa que falhou também conta na espera');
agora += 200000; st = 429; pede('marica', { agora: '1' }); assert(Number(props.PAUSA) > agora); agora += 600000; st = 200; pede('marica', { agora: '1' }); assert.strictEqual(urls.length, 4, 'pausado, não insiste');
assert.strictEqual(pede('marica', { k: 'x', agora: '1' }).err, 'link'); assert.strictEqual(pede('sbxx', { agora: '1' }).err, 'base'); assert.strictEqual(urls.length, 4);
console.log('OK · leitura na hora com espera e pausa');
