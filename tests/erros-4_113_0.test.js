/* V-OPS 4.113.0 · registro de erros completo: causa, onde, passos, e o que é defeito ou ruído. Nomes fictícios. */
const path = require('path'), assert = require('assert'), R = f => path.join(__dirname, '..', f), U = require(R('vops-uso.js')), P = require(R('vops-pendencias.js'));
let n = 0; const t = (nome, f) => { try { f(); n++; console.log('OK   ' + nome); } catch (e) { process.exitCode = 1; console.log('FALHA ' + nome + ' — ' + e.message); } };
const k = (a, m, d) => U.explica({ a, m, d: d || '' }).k, FS = '/google.firestore.v1.Firestore/';
t('ruído não vira defeito', () => {
  ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.'].forEach(m => { assert.strictEqual(k('REDE', m, FS + 'Listen/channel'), 'normal'); assert.strictEqual(k('REDE', m, '/macros/s/…/exec'), 'internet'); });
  assert.strictEqual(k('REDE', 'Requisição retornou HTTP 404.', '/v1/x/regras/4.74.0 · HTTP 404'), 'normal');
  assert.strictEqual(k('REDE', 'Requisição retornou HTTP 400.', FS + 'Write/channel · HTTP 400'), 'normal');
});
t('limite, permissão, espaço, script e código são separados', () => {
  assert.strictEqual(k('REDE', 'Requisição retornou HTTP 429.', '/v1/x/regras/4.74.0 · HTTP 429'), 'limite');
  assert.strictEqual(k('CONSOLE', '@firebase/firestore: [code=resource-exhausted]: Quota exceeded.'), 'limite');
  assert.strictEqual(k('CONSOLE', "QuotaExceededError: Failed to execute 'setItem' on 'Storage': exceeded the quota."), 'defeito');
  assert.strictEqual(k('CONSOLE', 'FirebaseError: Missing or insufficient permissions.'), 'defeito');
  assert.strictEqual(k('V-DROPS', 'Falha ao enviar imagem ao V-Drops.', 'O seu script do V-Drops é o 0.3.18 e já existe o 0.3.20.'), 'script');
  assert.strictEqual(k('JAVASCRIPT', "Cannot read properties of null (reading 'innerHTML')", '/v-ops/index.html:1:2'), 'defeito');
  assert.strictEqual(k('JAVASCRIPT', 'Script error.'), 'aviso'); assert.strictEqual(k('TELA', 'Não consegui abrir'), 'aviso');
});
t('versão fica legível; documento e nome continuam saindo', () => {
  assert.strictEqual(U.limpa('O seu script é o 0.3.18 e já existe o 0.3.21. Clique em Atualizar Assistant'), 'O seu script é o 0.3.18 e já existe o 0.3.21. Clique em Atualizar Assistant');
  const s = U.limpa('doc 12.345.678-9, 12.345.678, 123.456.789-09, 21.99999.0000 de GERALT DE RIVIA e Jinx Zaun'); assert(!/345|456|99999|RIVIA|Zaun/.test(s), s);
});
const d = (dev, versao, v, x) => ({ uid: 'j', dev, dia: '2027-01-01', versao, telas: {}, voos: [], erros: [Object.assign({ a: 'JAVASCRIPT', m: 'boom', d: '', n: 1, de: 1, ate: 2, tela: 'dash', v }, x)] });
t('"não voltou" só quando todo aparelho já usou versão mais nova', () => {
  assert.strictEqual(U.grupos([d('a', '4.111.0', '4.109.0')], {})[0].parou, true);
  assert.strictEqual(U.grupos([d('a', '4.111.0', '4.109.0'), d('b', '4.110.0', '4.110.0')], {})[0].parou, false);
});
t('repetição guarda o contexto mais novo e a primeira versão', () => {
  const L = []; U.soma(L, { a: 'A', m: 'x', d: '', t: 1, v: '1.0.0', pil: ['velho'], pas: [], est: 'e' }); U.soma(L, { a: 'A', m: 'x', d: '', t: 2, v: '2.0.0', pil: ['novo'], pas: ['p'], est: 'e' });
  assert(L.length === 1 && L[0].v0 === '1.0.0' && L[0].v === '2.0.0' && L[0].pil[0] === 'novo');
});
t('TXT traz código, causa, onde, passos e estado', () => {
  const s = U.relatorio([d('a', '4.113.0', '4.113.0', { v0: '4.111.0', pil: ['abrir index.html:10:2'], pas: ['3 s antes: abriu Voos'], est: 'com internet' })], { j: { nome: 'Jinx' } }, { periodo: 'x', agora: 1, app: '4.113.0' });
  [/E-\w{5} · Precisa de conserto/, /Por quê: /, /O que fazer: /, /Onde: abrir index\.html:10:2/, /Antes do erro: 3 s antes: abriu Voos/, /Estado: com internet/, /Primeira vez na 4\.111\.0/, /Ainda acontecem: Precisa de conserto 1/].forEach(r => assert(r.test(s), r + '\n' + s));
  assert(U.grupos([d('a', '1.0.0', '1.0.0', { pil: 'x', pas: [null, {}], est: 5 })], {}).length === 1);
});
t('sininho avisa erro novo só ao administrador', () => { assert(P.montar({ adm: true, erros: ['E-1', 'E-2'] }).some(p => p.ir === 'erros' && /^2 erros/.test(p.t))); assert(!P.montar({ adm: false, erros: ['E-1'] }).length); });
console.log(n + ' verificações');
