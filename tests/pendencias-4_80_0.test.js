/* V-OPS 4.80.0 · regra das pendências do sininho. */
const assert = require('assert'), fs = require('fs'), path = require('path'), P = require('../vops-pendencias.js');
const ids = e => P.montar(e).map(p => p.id), base = { app: '4.80.0', appPub: '4.80.0', vdrops: true, ast: '0.3.14', astPub: '0.3.14', ptb: '1.1.0', ptbPub: '1.1.0', pronto: true, aceita: true, astVisto: 1, ptbVisto: 1 };
const com = o => ids(Object.assign({}, base, o));
assert.deepStrictEqual(com({}), [], 'tudo em dia: nenhum aviso');
assert.deepStrictEqual(com({ appPub: '4.80.0', astPub: '0.3.15', ptbPub: '1.2.0' }), ['app-4.80.0', 'ast-0.3.15', 'ptb-1.2.0']);
assert.deepStrictEqual(com({ appPub: '', astPub: '', ptbPub: '' }), [], 'sem internet não acusa nada');
assert.deepStrictEqual(com({ appPub: '4.75.0', astPub: '0.3.9' }), [], 'publicada mais antiga não é aviso');
assert.deepStrictEqual(com({ ast: '', ptb: '' }), ['ast-parou', 'ptb-parou']);
assert.deepStrictEqual(com({ ast: '', ptb: '', pronto: false }), [], 'espera os scripts responderem');
assert.deepStrictEqual(com({ ast: '', ptb: '', astVisto: 0, ptbVisto: 0 }), ['ast-falta'], 'o botão da Petrobras é opcional: nunca cobra');
assert.deepStrictEqual(com({ ast: '', astVisto: 0, aceita: false }), [], 'navegador que não aceita scripts não é cobrado');
assert.deepStrictEqual(com({ vdrops: false, astPub: '0.4.0' }), [], 'quem não usa o V-Drops não recebe aviso do Assistant');
assert.deepStrictEqual(com({ regras: '4.80.0', offvoos: 'x' }), [], 'só o administrador vê regras e Offvoos');
assert.deepStrictEqual(com({ adm: true, regras: '4.80.0', offvoos: 'x', nuvem: 'y', chave: true }), ['nuvem', 'chave', 'regras-4.80.0', 'offvoos']);
const L = P.montar(Object.assign({}, base, { ast: '', astVisto: 0, ptbPub: '1.2.0' }));
assert.deepStrictEqual(P.visiveis(L, { 'ptb-1.2.0': 'hoje', 'ast-falta': 'ontem' }, 'hoje').length, 0);
assert.deepStrictEqual(P.visiveis(L, { 'ptb-1.2.0': 'ontem' }, 'hoje').length, 2, 'volta no dia seguinte');
/* A versão que o script da Petrobras diz na página tem de ser a do cabeçalho, senão o aviso nunca some. */
const us = fs.readFileSync(path.join(__dirname, '../assistant/vops-painel-petrobras.user.js'), 'utf8');
assert.strictEqual(us.match(/@version\s+([\d.]+)/)[1], us.match(/VERSAO = '([\d.]+)'/)[1]);
console.log('ok - pendências do sininho');
