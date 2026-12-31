/* V-OPS 4.37.0 · programação, junção do manifesto, METAR/NOTAM e cadastro. Dados fictícios. */
const assert = require('assert'), P = require('../vops-programacao.js'), A = require('../vops-aero.js'), C = require('../vops-cadastro.js');
const V = (h, dep, n, p, d, s, t) => [h, dep && '✓ ' + dep, '#' + n + '\t', p, 'S-92A', 'Líder', '✈ 1º/2 desta aeronave hoje\t', 'Jacarepaguá → ', ...d.flatMap(x => x), s, t].filter(Boolean).join('\n');
const TX = ['· PARTINDO DE SBJR', '31/12/2026', V('10:15', '10:20', '900000001', 'PR-AOT', ['FPSP', '· FPSO Cidade de São Paulo'], 'POUSO', '13:09'), 'PATROCINADO', 'ANUNCIO',
  V('14:25', '', '900000002', 'PR-AOT', ['FPCR', '· FPSO Carioca'], 'PREVISTO'), V('11:30', '11:40', '900000003', 'PR-JJK', ['NS33', '· Norbe IX', 'FPIT', '· FPSO Cidade de Itaguaí'], 'DECOLAGEM'),
  V('14:30', '', '900000004', 'PR-JJK', ['FPIB', '· FPSO Cidade de Ilhabela'], 'TRANSFERIDO')].join('\n');
const r = P.parseOffvoos(TX), f = r.flights, by = n => f.find(v => v.num === n);
assert.deepStrictEqual([r.base, r.date, f.length, r.ignorados], ['SBJR', '2026-12-31', 4, 0]);
assert.deepStrictEqual([by('900000001').dep, by('900000001').pouso, by('900000001').unit], ['10:20', '13:09', 'MV23']);
assert.strictEqual(by('900000003').unit, 'MV26'); assert.strictEqual(by('900000004').sit, 'transferido');
['FPIB', 'FPMR', 'FPPA', 'FPSA'].forEach(u => assert.strictEqual(P.grupo(P.unidade(u)), 'SBM'));
assert.strictEqual(P.parseOffvoos('qualquer coisa').flights.length, 0);
// aeronave: 30 a 40 min em solo
let a = P.aeronave(by('900000002'), f, 13 * 60 + 57); assert.deepStrictEqual([a.k, a.pronta], ['voltou', '13:39 a 13:49']);
by('900000001').pouso = '13:50'; assert.strictEqual(P.aeronave(by('900000002'), f, 840).k, 'apertado');
by('900000001').pouso = '14:10'; a = P.aeronave(by('900000002'), f, 851); assert.deepStrictEqual([a.k, a.atraso], ['risco', 25]);
by('900000001').sit = 'voando'; assert.strictEqual(P.aeronave(by('900000002'), f, 11 * 60).k, 'emvoo'); assert.strictEqual(P.aeronave(by('900000002'), f, 14 * 60).k, 'risco');
// mesmo voo
const m = { atend: '000900000002', date: '31/12/2026', prefix: 'PR-ZZZ', etd: '15:00' };
assert(P.mesmo(by('900000002'), '2026-12-31', m)); assert(!P.mesmo(by('900000002'), '2027-01-01', m)); assert(!P.mesmo(by('900000001'), '2026-12-31', m));
assert(P.mesmo(by('900000002'), '2026-12-31', { atend: 'LIDER_311226-4', date: '31/12/2026' }, { num: '900000002' }), 'voo assumido continua casado após o manifesto');
// juntar
const man = (ns, t) => ({ ci: '', troca: t, ns: { on: false, sel: ns || [], tx: '' } });
const o = { ok: true, m: { atend: '900000002', prefix: 'PR-AOT', unit: 'MV30', date: '31/12/2026', etd: '14:25', cia: 'Líder' }, ida: [{ n: 'Ciri Fiona', e: '', man: 1 }, { n: 'Satoru Gojo', e: 'Jujutsu Tech', k: 1, man: 1 }], ret: [], man: Object.assign(man([1], '02x00'), { ci: '12:40' }), cars: [{ p: [{ n: 'Eren' }] }] };
const n = { m: { atend: '900000002', prefix: 'PR-JJK', unit: 'MV30', date: '31/12/2026', etd: '14:40', cia: 'Omni', ciaSrc: 'aeronave (sugerida)' }, ida: [{ n: 'Eren Yeager', e: 'MODEC', d: '11111' }, { n: 'SATORU  GOJO', e: 'SSE', d: '22222' }], ret: [{ n: 'Maomao', e: 'X' }], man: man([], '02x01'), al: ['Companhia aérea não identificada'] };
const antes = JSON.stringify(o), j = P.juntar(o, n);
assert.strictEqual(JSON.stringify(o), antes); assert.deepStrictEqual(j.ida.map(x => x.n), ['Eren Yeager', 'SATORU  GOJO', 'Ciri Fiona']);
assert.strictEqual(j.ida[1].k, 1); assert.strictEqual(j.ida[1].e, 'Jujutsu Tech'); assert.deepStrictEqual(j.man.ns.sel, [1]); assert.strictEqual(j.man.ci, '12:40'); assert.strictEqual(j.man.troca, '03x01');
assert.strictEqual(j.m.cia, 'Líder'); assert.strictEqual(j.m.etd, '14:40'); assert.strictEqual(j.cars.length, 1); assert(j.al.some(x => /Aeronave mudou/.test(x)) && j.al.some(x => /Ciri Fiona/.test(x)) && !j.al.some(x => /Companhia/.test(x)));
const homon = P.juntar({ m: {}, ida: [{ n: 'Ana Lima', d: '1' }], ret: [], man: man() }, { m: {}, ida: [{ n: 'Ana Lima', d: '2' }], ret: [], man: man(), al: [] }); assert.strictEqual(homon.ida.length, 2, 'homônimos com documentos diferentes não se misturam');
const vazio = P.juntar(o, { m: {}, ida: [], ret: [], man: man(), al: ['Nenhum passageiro lido.'] }); assert.strictEqual(vazio.ida.length, 2);
// METAR / TAF / NOTAM
const ref = Date.UTC(2026, 11, 31, 18, 30), x = A.metar('SPECI SBJR 311815Z VRB12G25KT 3000 +TSRA BKN012CB M01/M03 Q1010=', ref);
assert.deepStrictEqual([x.icao, x.temp, x.teto, x.vento.raj, x.ts], ['SBJR', -1, 1200, 25, Date.UTC(2026, 11, 31, 18, 15)]); assert(A.velho(x, ref + 2 * 36e5)); assert.strictEqual(A.metar('oi'), null);
assert.strictEqual(new Date(A.metar('METAR SBJR 312300Z 00000KT CAVOK 20/10 Q1010=', Date.UTC(2027, 0, 1, 0, 30)).ts).getUTCFullYear(), 2026, 'virada do ano');
assert.strictEqual(A.taf('TAF SBJR 311500Z 3118/0106 14010KT 9999 SCT030 BECMG 3122/3124 20012KT PROB30 TEMPO 0100/0104 4000 TSRA=', ref).partes.length, 3);
const N = (e, extra) => A.notams('<aisweb><notam total="1"><item id="1"><n>F1/26</n><loc>SBJR</loc><tp>N</tp><b>2612310000</b><c>2701012359</c>' + (extra || '') + '<e><![CDATA[' + e + ']]></e></item></notam></aisweb>');
assert.strictEqual(A.estado(N('AD FECHADO'), 'SBJR', ref).k, 'fech'); assert.strictEqual(A.estado(N('AD FECHADO', '<d>0200-0800</d>'), 'SBJR', ref).k, 'restr'); assert.strictEqual(A.estado(N('AD FECHADO'), 'SBMI', ref).k, 'indet');
assert.strictEqual(A.estado([], 'SBJR', ref).k, 'indet', 'sem NOTAM não vira aberto'); assert.strictEqual(A.estado(N('AD FECHADO'), 'SBJR', ref + 9 * 864e5).k, 'indet');
// cadastro
const L = C.limpar(C.INICIAIS); assert.strictEqual(C.vigente(L, 'north ocean', '2026-12-31').certeza, 'pendente');
assert.strictEqual(C.vigente(L, 'MV27', '2026-12-31').logistica, '3Marc'); assert.strictEqual(C.vigente(L, 'FPIB', '2026-12-31').logistica, 'Oliveira Transportes');
assert(/não tem preposto da unidade/.test(C.painel('', '2026-12-31', ['P-68']))); assert.strictEqual(C.painel('', '2026-12-31', ['PR-ABC']), '');
const t = C.trocar(L, { ativo: 'BAC', prepostos: 'Empresa Nova', certeza: 'confirmado', de: '2027-02-01' }); assert(t.ok);
assert.strictEqual(C.vigente(t.lista, 'BAC', '2027-01-31').prepostos, 'Locatrans'); assert.strictEqual(C.vigente(t.lista, 'BAC', '2027-02-01').prepostos, 'Empresa Nova'); assert(!C.trocar(t.lista, { ativo: 'BAC', prepostos: 'X', de: '2027-01-01' }).ok);
console.log('ok - programação, aeronave, junção de manifesto, METAR/TAF/NOTAM e cadastro');
