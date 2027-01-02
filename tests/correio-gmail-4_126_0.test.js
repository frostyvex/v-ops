/* 4.126.0 · apps-script-manifestos.gs com o Google simulado: o que guarda, o que apaga e o que entrega. Nomes fictícios. */
const assert = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const G = (semApi) => {
  const P = {}, box = [], log = [], apagados = [], lixo = [], gat = [];
  const blob = b => ({ b: Buffer.isBuffer(b) ? b : typeof b === 'string' ? Buffer.from(b) : Buffer.from(b), getBytes() { return this.b; }, getDataAsString() { return this.b.toString('utf8'); } });
  const env = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in P ? P[k] : null, setProperty: (k, v) => { assert(String(v).length < 9217); P[k] = String(v); }, deleteProperty: k => { delete P[k]; }, getKeys: () => Object.keys(P), getProperties: () => Object.assign({}, P) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ScriptApp: { getProjectTriggers: () => gat.slice(), deleteTrigger: t => gat.splice(gat.indexOf(t), 1), newTrigger: f => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => gat.push({ getHandlerFunction: () => f }) }) }) }) },
    Logger: { log: s => log.push(s) },
    Utilities: { getUuid: () => 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', formatDate: d => new Date(d - 3 * 36e5).toISOString().slice(0, 10).replace(/-/g, ''), newBlob: blob, gzip: b => blob(zlib.gzipSync(b.b)), ungzip: b => blob(zlib.gunzipSync(b.b)), base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: s => Buffer.from(s, 'base64') },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) },
    GmailApp: { search: () => { if (env.cai) throw new Error('fora do ar'); return box.filter(m => !m.fora).map(m => ({ getMessages: () => [m] })); }, getMessageById: id => box.find(m => m.id === id) },
    Gmail: semApi ? undefined : { Users: { Messages: { remove: (q, id) => { apagados.push(id); box.find(m => m.id === id).fora = 1; } } } }
  };
  const k = Object.keys(env), f = new Function(...k, fs.readFileSync(path.join(__dirname, '../apps-script-manifestos.gs'), 'utf8') + ';return{instalar,desligar,ler,doGet}');
  const poe = (id, xml, o) => box.push(Object.assign({ id, getId: () => id, isInTrash: () => lixo.includes(id), moveToTrash() { lixo.push(id); this.fora = 1; }, getSubject: () => 'Transporte Aéreo - Manifesto do Voo 1', getFrom: () => 'SITAER <SITAER@petrobras.com.br>', getAttachments: () => [{ getName: () => 'Voo 1.pdf', getBytes: () => [...Buffer.from(o && o.html ? '<!DOCTYPE html>' + 'x'.repeat(900) : '%PDF-1.5' + 'x'.repeat(900) + '%%EOF')].map(x => x > 127 ? x - 256 : x) }, { getName: () => 'Voo 1.xml', getDataAsString: () => xml }] }, o));
  const S = f(...k.map(x => env[x])); return { P, log, apagados, lixo, gat, poe, env, S, pede: p => JSON.parse(S.doGet({ parameter: p })) };
};
const dia = n => new Date(Date.now() - 3 * 36e5 + n * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/');
const xml = (n, d, imp, nomes) => '\uFEFF<?xml version="1.0"?><Relatorios_VooDTO xmlns:x="y"><Voo>1</Voo><IdVooSap>000' + n + '</IdVooSap><Data>' + d + '</Data><Hora>14:35:00</Hora><Equipamento>PR-ZZZ</Equipamento><Empresa>OMNI</Empresa><Roteiro>SBJR -&gt; FPSP</Roteiro><DataImpressao>' + imp + '</DataImpressao><Rotas>' + nomes.map((x, i) => '<RotasDTO><Origem>SBJR</Origem><Destino>FPSP</Destino><Passageiro>' + x + '</Passageiro><Documento>1234567890' + i + '</Documento><Empresa>TITA &amp; CIA</Empresa><Peso>80</Peso></RotasDTO>').join('') + '</Rotas></Relatorios_VooDTO>';
const g = G(); const H = dia(0);
g.poe('a', xml('599999999', H, '01/01/2027 22:10:00', ['JINX ZAUN', 'EREN YEAGER'])); g.poe('b', xml('599999999', H, '01/01/2027 22:05:00', ['JINX ZAUN']));
g.poe('c', xml('599999998', dia(-3), '01/01/2027 22:00:00', ['VI'])); g.poe('d', xml('599999997', H, '01/01/2027 22:00:00', ['GOJO']), { getFrom: () => 'Golpe <x@petrobras.com.br.golpe.test>' });
g.poe('e', '', { getSubject: () => 'Confirme o encaminhamento' }); g.poe('f', '<quebrado>');
g.S.instalar();
assert.strictEqual(g.gat.length, 1); assert(g.P.CHAVE.length >= 32); assert(/Agora faça/.test(g.log.join()));
assert.deepStrictEqual(Object.keys(g.P).filter(k => /^v_/.test(k)).length, 1, 'só voo de ontem em diante e de remetente certo');
assert.deepStrictEqual(g.apagados, ['b'], 'só a versão mais antiga sai; outro e-mail, remetente estranho e XML quebrado ficam'); assert.strictEqual(g.lixo.length, 0);
g.poe('a2', xml('599999999', H, '01/01/2027 23:00:00', ['JINX ZAUN', 'EREN YEAGER']), { html: 1 }); g.S.ler(); assert.deepStrictEqual(g.apagados, ['b'], 'PDF da nova veio quebrado: guarda também a última boa');
g.poe('a3', xml('599999999', H, '01/01/2027 23:10:00', ['JINX ZAUN', 'EREN YEAGER']), { html: 1 }); g.S.ler(); assert.deepStrictEqual(g.apagados, ['b', 'a2']);
g.poe('a4', '<Relatorios_VooDTO>cortado'); g.S.ler(); assert.deepStrictEqual(g.apagados, ['b', 'a2'], 'XML quebrado não substitui'); 
g.poe('a5', xml('599999999', H, '01/01/2027 23:20:00', ['JINX ZAUN', 'EREN YEAGER'])); g.S.ler(); g.S.ler(); assert.deepStrictEqual(g.apagados, ['b', 'a2', 'a3', 'a']);
assert.strictEqual(g.pede({ k: g.P.CHAVE }).ruins, 2);
assert.deepStrictEqual(g.pede({ k: 'errada', v: '599999999' }), { ok: false, err: 'link' }); assert.strictEqual(g.pede({ k: g.P.CHAVE }).L.length, 0, 'sem número, não entrega lista');
const r = g.pede({ k: g.P.CHAVE, v: '599999999,abc' }); assert.strictEqual(r.L.length, 1); assert(r.lido > 0 && r.n === 1);
assert(/EREN YEAGER/.test(r.L[0]) && /<Documento>78901<\/Documento>/.test(r.L[0]) && !/\d{9,}1<|Peso/.test(r.L[0].replace(/<IdVooSap>\d+/, '')), r.L[0]); assert(/TITA &amp; CIA/.test(r.L[0]));
g.S.instalar(); assert.strictEqual(g.gat.length, 1, 'instalar de novo não duplica'); g.env.cai = 1; g.S.ler(); assert(/fora do ar/.test(g.pede({ k: g.P.CHAVE }).erro)); g.env.cai = 0; g.S.ler(); assert.strictEqual(g.pede({ k: g.P.CHAVE }).erro, '');
g.S.desligar(); assert(!g.gat.length && !Object.keys(g.P).some(k => /^v_/.test(k)));
const s = G(true); s.poe('a', xml('599999999', H, '01/01/2027 22:10:00', ['JINX'])); s.poe('b', xml('599999999', H, '01/01/2027 22:20:00', ['JINX'])); s.S.instalar(); assert.deepStrictEqual(s.lixo, ['a']); assert(/ATENÇÃO/.test(s.log.join()));
const big = G(); big.poe('a', xml('599999999', H, '01/01/2027 22:10:00', Array.from({ length: 40 }, (x, i) => 'PASSAGEIRO DE NOME COMPRIDO ' + i * 7919))); big.S.instalar(); assert.strictEqual(big.pede({ k: big.P.CHAVE, v: '599999999' }).L.length, 1, 'voo cheio cabe');
console.log('ok - script do e-mail do V-OPS');
