/* V-OPS 4.90.0 · os scripts do Tampermonkey se atualizam sozinhos: casca igual nos dois, miolo que roda separado e pedido de renovação na página. */
const assert = require('assert'), fs = require('fs'), path = require('path'), le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const A = ['vops-assistant.user.js', 'vops-painel-petrobras.user.js', 'vops-email-manifestos.user.js'], CASCA = /const NOME = '([\w-]+)', ARQUIVO = '([^']+)', MINHA = '([^']+)', CASCA = (\d+);/;
const cascas = A.map(f => {
  const t = le('assistant/' + f), a = t.indexOf('/*NUCLEO>*/'), b = t.lastIndexOf('/*<NUCLEO*/'), m = CASCA.exec(t), v = /@version\s+([\d.]+)/.exec(t)[1];
  assert(m && a > 0 && b > a, f + ': casca e marcas'); assert.strictEqual(m[2], f); assert.strictEqual(m[3], v, f + ': MINHA tem de ser igual ao @version');
  const miolo = t.slice(a + 11, b); assert(miolo.includes("'" + v + "'"), f + ': o miolo diz a mesma versão');
  new Function('GM', 'window', miolo);
  miolo.replace(/\bGM_[A-Za-z]+/g, g => assert(t.slice(b).includes("'" + g + "'"), f + ': ' + g + ' não é entregue ao miolo'));
  return (t.slice(t.indexOf('/* ═══ CASCA'), a) + t.slice(b)).replace(CASCA, 'CASCA ' + m[4]);
});
assert(cascas.every(c => c === cascas[0]), 'a casca tem de ser igual em todos os scripts');

(async () => {
  const at = {}, H = { getAttribute: k => at[k] || null, setAttribute(k, v) { at[k] = v; if (k === 'data-nucleo-pede' && at.nova) at['data-nucleo-vdrops'] = at.nova; } };
  const w = { document: { documentElement: H, addEventListener() {} }, navigator: { userAgent: '' }, location: {} }, m = { exports: {} };
  new Function('window', 'module', le('vops-instalar.js'))(w, m); const I = w.VOPSInstalar;
  assert.strictEqual(I.versao('vdrops', '0.3.15'), '0.3.15'); assert.strictEqual(await I.renova('vdrops', '0.3.16'), false, 'script antigo, sem casca, ainda precisa da última instalação');
  at['data-nucleo-vdrops'] = '0.3.16'; assert.strictEqual(I.versao('vdrops', ''), '', 'guardada não quer dizer ativa');
  assert.strictEqual(await I.renova('vdrops', '0.3.16'), true); assert(!at['data-nucleo-pede'], 'em dia: não pede nada');
  at.nova = '0.3.17'; assert.strictEqual(await I.renova('vdrops', '0.3.17'), true); assert.strictEqual(I.versao('vdrops', '0.3.16'), '0.3.17');
  console.log('ok - scripts com casca se atualizam sozinhos');
})().catch(e => { console.error(e); process.exit(1); });
