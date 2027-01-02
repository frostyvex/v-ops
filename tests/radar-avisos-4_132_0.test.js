/* V-OPS · radar das aeronaves (adsb.lol) no script do Google: trajeto inventado de uma aeronave fictícia, com o Google e o adsb.lol simulados. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const z = h => Date.parse('2027-01-04T' + h + ':00-03:00'), CASA = [-22.987, -43.37];
let agora = z('06:00'), st = 200; const cache = {}, props = { CHAVE: 'c' }, urls = [];
class RD extends Date { constructor(...a) { a.length ? super(...a) : super(agora); } static now() { return agora; } }
/* Sai às h0, anda para o sul a 120 nós até "mi" milhas, some depois de 35 e volta; ida = minutos até virar. */
const pontos = [];
function voo(h0, vira) {
  const t0 = z(h0); pontos.push({ t: t0 - 6e4, d: 0, c: 1, v: 5, r: 180 });
  for (let s = 0; s <= vira * 2 * 60; s += 20) { const d = (s <= vira * 60 ? s : vira * 120 - s) / 30, volta = s > vira * 60; if (d <= 35) pontos.push({ t: t0 + s * 1000, d, v: 120, r: volta ? 0 : 180, alt: d < 1 ? 300 : 2500 }); }
  pontos.push({ t: t0 + vira * 12e4 + 2e4, d: 0, c: 1, v: 5, r: 0 });
}
voo('06:40', 7); voo('10:00', 70);
const ate = () => pontos.filter(p => p.t <= agora), lat = p => CASA[0] - p.d / 60;
const G = {
  Date: RD, Logger: { log() {} }, Utilities: { formatDate: d => new Date(+d - 108e5).toISOString().slice(11, 16) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put(k, v) { assert(v.length < 1e5); cache[k] = v; } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
  UrlFetchApp: { fetch(u, o) {
    urls.push(u); assert(u.startsWith('https://api.adsb.lol/') && o.headers['x-api-key'] === 'segredo');
    const L = ate(), p = L.filter(x => x.t > agora - 6e4).pop();
    return { getResponseCode: () => st, getContentText: () => JSON.stringify(/point/.test(u) ? { ac: p ? [{ hex: 'e4aaaa', r: 'PR-JJK', category: 'A7', lat: lat(p), lon: CASA[1], alt_baro: p.c ? 'ground' : p.alt, gs: p.v, track: p.r, seen_pos: 1 }] : [] } : { timestamp: z('00:00') / 1000, trace: L.map(x => [(x.t - z('00:00')) / 1000, lat(x), CASA[1], x.c ? 'ground' : x.alt, x.v, x.r]) }) };
  } }
};
const mod = { exports: {} }; new Function('module', ...Object.keys(G), fs.readFileSync(path.join(__dirname, '..', 'apps-script-offvoos.gs'), 'utf8'))(mod, ...Object.values(G));
const S = mod.exports, hh = t => new Date(t - 108e5).toISOString().slice(11, 16), perto = (t, h, n) => assert(Math.abs(t - z(h)) <= n * 6e4, hh(t) + ' longe de ' + h);

assert.strictEqual(S.radar(['PR-JJK']).erro, 'sem'); assert.strictEqual(urls.length, 0, 'sem a chave, não consulta nada');
props.ADSB = 'segredo';
S.radar([]); S.radar(['<b>', 'N123']); assert.strictEqual(urls.length, 0, 'sem aeronave acompanhada, não gasta consulta');

/* Dia inteiro, de 5 em 5 minutos. A saída das 06:40 volta logo (deu errado); a das 10:00 faz a viagem normal. */
const W = [{ n: '1', v: 'v1', p: 'PR-JJK', e: z('06:30'), m: 150, x: 'MV27' }, { n: '2', v: 'v2', p: 'PR-JJK', e: z('10:00'), m: 140, x: 'MV32' }, { n: '3', v: 'v3', p: 'PR-JJK', e: z('12:30'), m: 140, x: 'MV23' }], saiu = {}, L = [];
for (agora = z('06:00'); agora < z('13:30'); agora += 3e5) { const R = S.radar(['PR-JJK']); W.forEach(w => S.radarAvisos(w, R.A['PR-JJK'], agora).forEach(x => { if (!saiu[x.i]) { saiu[x.i] = agora; L.push(x); } })); }
const a = JSON.parse(cache.radar).A['PR-JJK'];
assert.deepStrictEqual(a.ev.map(x => x.k).join(''), 'DPDP'); perto(a.ev[0].t, '06:40', 1); perto(a.ev[1].t, '06:54', 1); perto(a.ev[2].t, '10:00', 1); perto(a.ev[3].t, '12:20', 1);
const c1 = S.caso(a, W[0].e, 150, agora), c2 = S.caso(a, W[1].e, 140, agora);
assert.strictEqual(c1.cedo, 1, 'voltou 14 minutos depois: cedo demais'); assert(!c2.cedo && c2.dec && c2.pou, 'viagem normal não avisa'); assert(!S.caso(a, W[0].e, 0, agora).cedo, 'sem tempo da unidade, não acusa nada');
const t = L.map(x => x.i + ' ' + x.h); assert(t.some(x => /^rad-1-cedo PR-JJK (voltou às|está voltando).*antes do previsto/.test(x)), t.join()); assert(!t.some(x => /^rad-2-cedo/.test(x))); assert(t.some(x => /^rad-2-volta/.test(x)));
const av = L.filter(x => x.i === 'rad-3-antes')[0]; assert(av && /pode atrasar/.test(av.x), 'quem espera a aeronave fica sabendo'); assert(saiu['rad-3-antes'] < z('12:15') && saiu['rad-3-antes'] >= z('12:00'));
assert(urls.length < 120, 'consultas demais: ' + urls.length); assert(!cache.radar.includes('segredo'), 'a chave não vai para a memória nem para a resposta');

/* Limite do serviço: para por 1 hora e não insiste. */
agora += 6e5; st = 429; let n = urls.length; S.radar(['PR-JJK']); assert.strictEqual(urls.length, n + 1); agora += 3e5; assert.strictEqual(S.radar(['PR-JJK']).erro, 'limite'); assert.strictEqual(urls.length, n + 1);

/* Em palavras, no V-OPS. */
const T = require('../vops-avisos.js').radarTexto;
let r = T({ dec: z('06:40'), pou: z('06:54'), cedo: 1, prev: z('09:10') }, { ts: z('07:00'), voo: true, dep: '' }); assert(r.cedo && /Voltou antes do previsto/.test(r.h) && /data-rad-dec="\d\d:\d\d"/.test(r.h) && /adsb\.lol/.test(r.h) && /ODbL 1\.0/.test(r.h));
assert(!/data-rad-dec/.test(T({ dec: z('06:40') }, { ts: agora, voo: false }).h)); assert(/Sem sinal/.test(T({}, { ts: agora }).h)); assert(/pode atrasar/.test(T({ aeta: agora, de: agora, ate: agora, risco: 2 }, { ts: agora }).h));
console.log('OK · radar: decolagem, pouso, volta, volta cedo demais e limite. Consultas no dia simulado: ' + n);
