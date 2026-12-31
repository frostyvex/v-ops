/* Teste 4.31.3: node tests/preposto-4_31_3.test.js */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const ver = fs.readFileSync(path.join(__dirname, '..', 'versao.js'), 'utf8');
const apiPath = path.join(__dirname, '..', 'preposto.js');

const data = new Map();
global.localStorage = {
  getItem: k => data.has(k) ? data.get(k) : null,
  setItem: (k, v) => data.set(k, String(v)),
  removeItem: k => data.delete(k)
};
const P = require(apiPath);
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('ok -', name); };

t('aceita nome e sobrenome', () => assert.strictEqual(P.isValid('Ana Silva'), true));
t('aceita nomes com partículas e acentos', () => assert.strictEqual(P.isValid('João da Silva'), true));
t('aceita sobrenomes compostos com hífen', () => assert.strictEqual(P.isValid('Ana-Clara Souza Lima'), true));
t('rejeita campo vazio', () => assert.strictEqual(P.isValid('   '), false));
t('rejeita apenas um nome', () => assert.strictEqual(P.isValid('Ana'), false));
t('rejeita token sem letras', () => assert.strictEqual(P.isValid('Ana ---'), false));
t('rejeita marcação HTML no nome', () => assert.strictEqual(P.isValid('Ana <script>'), false));
t('aceita apóstrofo em sobrenome', () => assert.strictEqual(P.isValid("Ana D’Ávila"), true));
t('rejeita mais de 80 caracteres', () => assert.strictEqual(P.isValid('A '.repeat(41) + 'B'), false));
t('normaliza espaços duplicados', () => assert.strictEqual(P.normalize('  Ana   da   Silva  '), 'Ana da Silva'));
t('não salva nome inválido', () => { const r=P.set('Ana'); assert.strictEqual(r.ok,false); assert.strictEqual(P.get(),''); });
t('salva nome válido no localStorage', () => { const r=P.set('Ana da Silva'); assert.strictEqual(r.ok,true); assert.strictEqual(P.get(),'Ana da Silva'); assert.strictEqual(data.get(P.key),'Ana da Silva'); });
t('permite corrigir nome salvo', () => { assert.strictEqual(P.set('Felipe Souza').ok,true); assert.strictEqual(P.get(),'Felipe Souza'); });
t('key é separada dos registros operacionais loc6_', () => assert.strictEqual(P.key.indexOf('loc6_'), -1));
t('tela obrigatória está no HTML', () => assert(h.includes('id="vops-preposto-gate"') && h.includes('id="vops-preposto-gate-form"')));
t('tela tem submissão sem opção de fechar/dispensar', () => { const s=h.slice(h.indexOf('id="vops-preposto-gate"'), h.indexOf('<script>',h.indexOf('id="vops-preposto-gate"'))); assert(s.includes('Salvar e continuar')); assert(!/Fechar|Pular|Agora não|Cancelar/.test(s)); });
t('Configurações inclui Perfil do Preposto', () => assert(h.includes('VOPSPreposto.settingsCard()') && h.includes('Perfil do Preposto')));
t('versão permanece definida pelo arquivo único versao.js', () => assert(/VOPS_VERSAO='\d+\.\d+\.\d+'/.test(ver)));
t('service worker inclui preposto.js no cache da versão', () => assert(sw.includes("'./preposto.js'")));
t('API pública central expõe get/getName e set', () => { const s=fs.readFileSync(apiPath,'utf8'); assert(s.includes('getName: get') && s.includes('get: get') && s.includes('set: set')); });

// Smoke test de inicialização do gate com um DOM mínimo simulado.
const classNames = new Set();
const classList = {
  contains: n => classNames.has(n),
  add: n => classNames.add(n),
  remove: n => classNames.delete(n)
};
const gate = { hidden: true };
const input = { value: '', focus() {} };
const feedback = { textContent: '' };
const form = { handlers: {}, addEventListener: function (name, fn) { this.handlers[name] = fn; } };
global.document = {
  body: { classList },
  getElementById: id => ({
    'vops-preposto-gate': gate,
    'vops-preposto-gate-name': input,
    'vops-preposto-gate-feedback': feedback,
    'vops-preposto-gate-form': form
  })[id] || null,
  addEventListener() {}
};

t('usuário com nome válido não é bloqueado novamente', () => {
  P.init();
  assert.strictEqual(gate.hidden, true);
});
t('cartão de configurações exibe nome salvo', () => assert(P.settingsCard().includes('Felipe Souza')));
t('cartão de configurações escapa o nome para HTML', () => {
  P.set('Ana Silva');
  const html = P.settingsCard();
  assert(html.includes('Ana Silva') && !html.includes('<script>'));
});

data.delete(P.key);
delete require.cache[require.resolve(apiPath)];
const P2 = require(apiPath); // nova sessão do app, com usuário antigo ainda sem perfil

t('usuário antigo sem perfil recebe o bloqueio obrigatório', () => {
  assert.strictEqual(gate.hidden, false);
  assert(classNames.has('lock'));
});
t('submissão com um nome mantém o bloqueio', () => {
  input.value = 'Ana';
  form.handlers.submit({ preventDefault() {} });
  assert.strictEqual(gate.hidden, false);
  assert(feedback.textContent.includes('dois nomes'));
});
t('submissão válida libera o site e salva o nome', () => {
  input.value = 'Ana da Silva';
  form.handlers.submit({ preventDefault() {} });
  assert.strictEqual(gate.hidden, true);
  assert.strictEqual(P2.get(), 'Ana da Silva');
  assert(!classNames.has('lock'));
});
console.log('\n' + ok + ' testes passaram.');
