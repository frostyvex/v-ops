/* V-OPS 4.38.0 · leitura automática do Offvoos: extração da página, normalização e avisos. Dados fictícios. */
const assert = require('assert'), P = require('../vops-programacao.js'), fs = require('fs'), path = require('path');
const mod = { exports: {} }; new Function('module', fs.readFileSync(path.join(__dirname, '..', 'apps-script-offvoos.gs'), 'utf8'))(mod);
const row = (n, h, dep, ac, ds, cl, st, t) => `<tr class="flight-row" data-flight-id="x" data-status="${cl}" data-scheduled-iso="2026-12-31T${h}:00-03:00"><td class="col-time"><div class="time-main">${h}</div>${dep ? `<div class="time-actual">✓ ${dep}</div>` : ''}<div class="time-sub mobile-only">#${n}</div></td><td class="col-flight">#${n}</td><td><div class="reg">${ac}</div>\n<div class="model">AW139</div><div class="company">L&#39;Omni &amp; Cia</div></td><td>${ds.map(d => `<span class="unit-pill"><span class="code-row"><span class="code">${d[0]}</span><a>svg</a></span><span class="alias">· ${d[1]}</span></span>`).join('')}</td><td><span class="status-pill is-${cl}">${st}</span>${t ? `<div class="status-time is-${cl}" title="x">${t}</div>` : ''}</td></tr>`;
const ler = l => P.doServidor(mod.exports.extrair('<table>' + l.join('') + '</table>'))['2026-12-31'];
const A = ler([row('900001', '10:15', '10:20', 'PR-AOT', [['FPSP', 'FPSO Cidade de São Paulo']], 'airborne', 'Decolagem'), row('900002', '14:25', '', 'PR-AOT', [['FPCR', 'FPSO Carioca'], ['NS33', 'Norbe IX']], 'scheduled', 'Check-in Aberto')]);
assert.deepStrictEqual([A.length, A[0].sit, A[0].dep, A[1].sit, A[1].unit, A[1].dests.length, A[1].cia], [2, 'voando', '10:20', 'checkin', 'MV30', 2, "L'Omni & Cia"]);
const B = ler([row('900001', '10:15', '10:20', 'PR-AOT', [['FPSP', 'x']], 'landed', 'Pouso', '~14:00'), row('900002', '14:40', '', 'PR-AOT', [['FPCR', 'x']], 'scheduled', 'Check-in Concluído')]);
assert.deepStrictEqual([B[0].pousoPrev, B[0].pouso], ['14:00', '']);
const t = P.mudancas(A[1], B[1], A, B).map(x => x.t).join('|'); assert(/14:25 → 14:40/.test(t) && /Check-in concluído/.test(t) && /voltou do voo anterior às ~14:00/.test(t) && /14:30 e 14:40/.test(t), t);
assert.strictEqual(P.mudancas(B[1], B[1], B, B).length, 0, 'sem mudança, sem aviso'); assert.strictEqual(P.mudancas(null, B[1], [], B).length, 0, 'primeira leitura não avisa');
['Esperando Embarque', 'Em Briefing', 'Embarcando', 'Anexado', 'Acionamento', 'Atrasado', 'Interrompido', 'Cancelado', 'Transferido'].forEach(s => assert.notStrictEqual(ler([row('900003', '15:00', '', 'PR-JJK', [['FPIB', 'x']], 'scheduled', s)])[0].sit, 'previsto', s));
assert.strictEqual(P.mudancas(A[1], Object.assign({}, A[1], { sit: 'transferido' }), A, A)[0].n, 'r');
assert.deepStrictEqual(P.doServidor([{ n: '<b>', dia: 'x' }, null, 3]), {});
console.log('ok - leitura automática do Offvoos e avisos');
