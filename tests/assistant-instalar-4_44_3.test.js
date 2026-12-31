/* V-OPS 4.44.3 · o link do Assistant tem de chegar ao Tampermonkey: o service worker não pode responder a abertura do .user.js. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..'), on = {};
const self = { addEventListener: (n, f) => { on[n] = f; }, VOPS_VERSAO: 'x', location: { origin: 'https://frostyvex.github.io' } };
vm.runInNewContext(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), { self, location: self.location, importScripts() {}, URL, fetch: () => Promise.reject(Error('sem rede')), caches: { match: () => Promise.resolve('cópia'), open: () => Promise.resolve({ put() {} }) } });
const responde = (url, mode) => { let r = false; on.fetch({ request: { url, mode, method: 'GET' }, respondWith(p) { r = true; Promise.resolve(p).catch(() => {}); } }); return r; };
const base = 'https://frostyvex.github.io/v-ops/';
assert.strictEqual(responde(base + 'assistant/vops-assistant.user.js', 'navigate'), false);
assert.strictEqual(responde(base + 'assistant/vops-assistant.user.js?x=1', 'navigate'), false);
assert.strictEqual(responde(base + 'assistant/vops-assistant.user.js', 'cors'), true, 'a leitura da versão continua com cópia offline');
assert.strictEqual(responde(base, 'navigate'), true, 'o app continua abrindo sem internet');
console.log('ok - link do Assistant passa direto para o Tampermonkey e o app segue offline');
