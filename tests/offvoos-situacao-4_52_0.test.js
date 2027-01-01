/* V-OPS 4.52.0 · situação do link do Offvoos: node tests/offvoos-situacao-4_52_0.test.js */
const assert = require('assert'), P = require('../vops-programacao.js');
const dia = Date.parse('2027-01-04T10:00:00-03:00'), noite = Date.parse('2027-01-04T21:50:00-03:00'), cedo = Date.parse('2027-01-04T05:10:00-03:00'), mi = 60000;
const r = (ts, erro) => ({ ok: true, dados: ts ? { ts, voos: [] } : null, erro: erro || '' }), S = (js, t) => P.situacaoOffvoos(js.map((j, i) => ({ nome: ['Aerojac', 'Macaé'][i], j })), t || dia);
let n = 0; const t = (nome, x, s, rx) => { assert.equal(x.s, s, nome + ' ' + JSON.stringify(x)); if (rx) assert.match(x.t + x.itens.join(), rx, nome); n++; console.log('ok -', nome); };
t('tudo lido há pouco', S([r(dia - 5 * mi), r(dia - 9 * mi)]), 'ok', /às 09:55/);
t('chave errada', S([{ ok: false, err: 'link' }, { ok: false, err: 'link' }]), 'ruim', /recusou o link/);
t('script não responde', S([null, null]), 'ruim', /não respondeu/);
t('leitura parada há 40 min nos dois', S([r(dia - 40 * mi), r(dia - 40 * mi)]), 'ruim', /última às 09:20/);
t('uma falha rápida com leitura recente não alarma', S([r(dia - 12 * mi, 'O Offvoos respondeu 500.'), r(dia - mi)]), 'ok');
t('Offvoos recusou e a leitura envelheceu', S([r(dia - 60 * mi, 'O Offvoos respondeu 403.'), r(dia - mi)]), 'parcial', /Aerojac: O Offvoos respondeu 403 \(última às 09:00\)/);
t('script antigo sem um aeroporto', S([r(dia - mi), { ok: false, err: 'base' }]), 'parcial', /Macaé: não está no seu script/);
t('aeroporto sem voos no dia é normal', S([r(dia - mi), r(0, 'A página abriu, mas não achei voos.')]), 'ok');
t('todos sem voos pede atenção', S([r(0, 'A página abriu, mas não achei voos.'), r(0, 'A página abriu, mas não achei voos.')]), 'parcial', /página deles mudou/);
t('à noite, sem leitura é normal', S([r(0), r(0)], noite), 'ok', /descansa/); t('às 5h10 ainda espera a primeira leitura', S([r(0), r(0)], cedo), 'ok');
t('à noite, link errado continua sendo erro', S([{ ok: false, err: 'link' }], noite), 'ruim'); t('um aeroporto só', S([r(0)]), 'ruim', /^Nenhuma leitura ainda\.$/);
console.log(n + ' testes');
