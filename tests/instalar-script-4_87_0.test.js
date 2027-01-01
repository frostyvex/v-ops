/* V-OPS 4.87.0 · atualizar ou instalar um script vai à tela do Tampermonkey e nunca à página do código. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), le = f => fs.readFileSync(path.join(raiz, f), 'utf8'), I = require('../vops-instalar.js');
const O = 'https://frostyvex.github.io', U = O + '/v-ops/assistant/vops-assistant.user.js';
const FF = 'Mozilla/5.0 (Android 15; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0', CR = 'Mozilla/5.0 (Windows NT 10.0) Chrome/148.0 Safari/537.36';
assert(I.direto(FF, U, O) && I.direto(FF, U + '?x=1', O));
assert(!I.direto(CR, U, O), 'nos outros navegadores o link normal funciona');
assert(!I.direto(FF, U, 'https://outro.site') && !I.direto(FF, O + '/v-ops/', O) && !I.direto(FF, U + '.txt', O));

function monta(ua, app) {
  const ouve = {}, trocas = [], abertas = [], espera = [], avisos = [];
  const no = () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() {}, close() {}, showModal() { avisos.push(this.innerHTML); } });
  const doc = { hidden: false, baseURI: O + '/v-ops/', addEventListener: (n, f) => { ouve[n] = f; }, removeEventListener() {}, getElementById: () => null, createElement: no, body: { appendChild() {} } };
  const w = { document: doc, navigator: { userAgent: ua }, location: { href: O + '/v-ops/#a', origin: O }, matchMedia: q => ({ matches: app && q.includes('standalone') }), open: u => abertas.push(u) };
  w.history = { state: 7, replaceState(s, _, u) { assert.strictEqual(s, 7); trocas.push(u); w.location.href = u; } };
  const m = { exports: {} }; new Function('window', 'module', 'setTimeout', 'URL', le('vops-instalar.js'))(w, m, (f, t) => espera.push([t, f]), URL);
  return { w, doc, ouve, trocas, abertas, avisos, anda: () => espera.splice(0).sort((a, b) => a[0] - b[0]).forEach(x => x[1]()) };
}
const clique = (x, href) => { let parou = false; x.ouve.click({ target: { closest: () => ({ href }) }, preventDefault() { parou = true; } }); return parou; };
let x = monta(FF, false); assert(clique(x, U), 'o link não abre a página'); x.doc.hidden = true; x.ouve.visibilitychange(); x.anda();
assert.deepStrictEqual(x.trocas, [U, O + '/v-ops/#a'], 'o endereço volta ao que era'); assert(!x.abertas.length && !x.avisos.length, 'a tela abriu: nenhum aviso');
x = monta(FF, false); x.w.VOPSInstalar.abrir('assistant/vops-assistant.user.js'); x.anda(); assert(/não abriu\?/.test(x.avisos[0]), 'sem resposta, explica');
x = monta(FF, true); x.w.VOPSInstalar.abrir(U); x.doc.hidden = true; x.ouve.visibilitychange(); x.anda(); assert(/pelo ícone dele/.test(x.avisos[0]), 'pelo ícone da tela inicial, diz onde está a tela');
x = monta(CR, false); assert(!clique(x, U)); x.w.VOPSInstalar.abrir(U); assert.deepStrictEqual(x.abertas, [U]); assert(!x.trocas.length);
assert(!clique(monta(FF, false), O + '/v-ops/'), 'outros links seguem normais');

/* Nenhuma tela pode voltar a abrir o script por conta própria. */
const idx = le('index.html'), sw = le('sw.js'); assert(/src="vops-instalar\.js\?v=/.test(idx) && sw.includes("'./vops-instalar.js'"));
fs.readdirSync(raiz).filter(f => f === 'index.html' || /^(vops-|v-drops|preposto).*\.js$/.test(f) && !/\.user\.js$/.test(f) && f !== 'vops-instalar.js').forEach(f => {
  assert(!/(?:\bopen\(|location(?:\.href)?\s*=\s*|location\.(?:assign|replace)\()[^;\n]{0,80}(?:SCRIPT_URL|\.user\.js|\bAST\b|\bPTB\b|p\.ir\b)/.test(le(f)), f + ' abre o script sem passar por VOPSInstalar.abrir');
});
console.log('ok - instalar e atualizar scripts vai direto ao Tampermonkey');
