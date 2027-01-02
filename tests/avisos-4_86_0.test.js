/* V-OPS 4.86.0 · avisos no celular: cifra, assinatura, agenda e envio do script do Google, com o Google simulado. Dados fictícios. */
const assert = require('assert'), C = require('crypto'), fs = require('fs'), path = require('path');
let agora = Date.UTC(2027, 0, 4, 15, 0, 0);
const props = {}, cache = {}, enviados = []; let resposta = () => 201, conta = () => 200, chamadasConta = 0;
const RD = class extends Date { constructor(...a) { a.length ? super(...a) : super(agora); } static now() { return agora; } };
const u8 = b => Buffer.from(b.map(x => x & 255)), sig = b => [...b].map(x => (x > 127 ? x - 256 : x));
const resp = (c, t) => ({ getResponseCode: () => c, getContentText: () => t || '' });
const G = {
  Date: RD, Logger: { log() {} }, LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, hasLock: () => false, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty(k, v) { assert(Buffer.byteLength(v) <= 9216, 'valor grande demais: ' + k); props[k] = v; }, deleteProperty(k) { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put(k, v) { cache[k] = v; } }) },
  ScriptApp: { getProjectTriggers: () => [{ getHandlerFunction: () => 'avisar' }] },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) },
  Utilities: {
    DigestAlgorithm: { SHA_256: 1 }, sleep() {}, getUuid: () => C.randomUUID(), formatDate: (d, f, m) => new Date(+d - 108e5).toISOString().slice(0, 10),
    newBlob: s => ({ getBytes: () => sig(Buffer.from(s)), getDataAsString: () => u8(s).toString() }),
    computeDigest: (a, b) => sig(C.createHash('sha256').update(u8(b)).digest()), computeHmacSha256Signature: (v, k) => sig(C.createHmac('sha256', u8(k)).update(u8(v)).digest()),
    base64EncodeWebSafe: b => u8(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    base64DecodeWebSafe: s => { assert(s.length % 4 === 0, 'base64 sem preenchimento'); return sig(Buffer.from(s, 'base64url')); }
  },
  UrlFetchApp: {
    fetch(u, o) { assert(u.startsWith('https://firestore.googleapis.com/v1/projects/v-ops-8aa9f/') && /^Bearer /.test(o.headers.Authorization)); chamadasConta++; return resp(conta()); },
    fetchAll(Q) { return Q.map(q => { assert(q.payload.every(x => Number.isInteger(x) && x >= -128 && x <= 127)); enviados.push(q); return resp(resposta(q)); }); }
  }
};
/* O editor do Google não salva números "1n" (erro real de 2027-01-01) nem sintaxe muito nova. */
assert(!/(^|[^\w.'"])(0x[0-9a-f]+|\d+)n\b/m.test(fs.readFileSync(path.join(__dirname, '..', 'apps-script-offvoos.gs'), 'utf8').replace(/"1n"/g, '')), 'número 1n no script do Google');
const mod = { exports: {} }; new Function('module', ...Object.keys(G), fs.readFileSync(path.join(__dirname, '..', 'apps-script-offvoos.gs'), 'utf8'))(mod, ...Object.values(G));
const S = mod.exports, b64 = b => Buffer.from(b).toString('base64url');

/* 1. Cifra: exemplo oficial da RFC 8291 (apêndice A), byte a byte. */
const d8 = s => [...Buffer.from(s, 'base64url')];
const rfc = S.cifra(d8(b64('When I grow up, I want to be a watermelon')), d8('BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4'), d8('BTBZMqHH6r4Tts7J_aSIgg'), { d: BigInt('0x' + Buffer.from('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', 'base64url').toString('hex')), sal: d8('DGv6ra1nlYgDCS1FRnbzlw') });
assert.strictEqual(b64(rfc), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');

/* 2. Abre como o navegador abriria, com a criptografia do Node. */
const celular = () => { const e = C.createECDH('prime256v1'); e.generateKeys(); const a = C.randomBytes(16); return { e, a, p: b64(e.getPublicKey()), as: b64(a) }; };
function abre(q, c) {
  const b = u8(q.payload), sal = b.subarray(0, 16), ap = b.subarray(21, 86), H = (k, v) => C.createHmac('sha256', k).update(v).digest();
  const ikm = H(H(c.a, c.e.computeSecret(ap)), Buffer.concat([Buffer.from('WebPush: info\0'), c.e.getPublicKey(), ap, Buffer.from([1])])), prk = H(sal, ikm);
  const de = C.createDecipheriv('aes-128-gcm', H(prk, 'Content-Encoding: aes128gcm\0\x01').subarray(0, 16), H(prk, 'Content-Encoding: nonce\0\x01').subarray(0, 12)); de.setAuthTag(b.subarray(-16));
  const t = Buffer.concat([de.update(b.subarray(86, -16)), de.final()]); assert.strictEqual(t[t.length - 1], 2); return JSON.parse(t.subarray(0, -1));
}
/* 3. Assinatura (VAPID) válida, para o serviço certo. */
const K = S.chaves(); assert.strictEqual(S.chaves().pub, K.pub, 'a chave não muda');
for (let i = 0; i < 20; i++) {
  const [h, p, s] = S.jwt('https://web.push.apple.com', K).split('.'), P = Buffer.from(K.pub, 'base64url');
  const pk = C.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(P.subarray(1, 33)), y: b64(P.subarray(33)) } });
  assert(C.verify('sha256', Buffer.from(h + '.' + p), { key: pk, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  const c = JSON.parse(Buffer.from(p, 'base64url')); assert(c.aud === 'https://web.push.apple.com' && c.exp > agora / 1000 && c.exp <= agora / 1000 + 86400 && /^https:/.test(c.sub));
}
/* 4. Conta, aparelho e agenda. */
const tok = u => 'aaa.' + b64(JSON.stringify({ user_id: u })) + '.sss', post = o => S.doPost({ postData: { contents: JSON.stringify(o) } });
const W = [{ n: '900001', d: '2027-01-04', v: 'v1', x: 'MV30 Carioca 14:25' }], g1 = { i: 'v1::checkin_inicio::30', v: 'v1', t: agora + 30 * 60000, h: 'Check-in às 13:00', x: 'MV30 Carioca 14:25 · PR-AOT', a: 'st' };
conta = () => 403; assert.deepStrictEqual(post({ t: tok('levihackerman1'), g: [g1] }), { ok: false, err: 'conta' }); assert.strictEqual(post({ t: 'x' }).err, 'conta');
conta = () => 200; const A = celular(), B = celular(), sub = (c, n, h) => ({ e: 'https://' + (h || 'fcm.googleapis.com') + '/fcm/send/' + n, p: c.p, a: c.as }), L = tok('levihackerman1');
assert.deepStrictEqual(post({ t: L, dev: 'pc', g: [g1] }), { ok: true, n: 0 }); assert(!('g_levihackerman1' in props), 'sem aparelho ligado, nada é guardado');
assert.strictEqual(post({ t: L, dev: 'mal', sub: sub(A, 'x', 'servidor-do-mal.com') }).err, 'aparelho');
assert.deepStrictEqual(post({ t: L, dev: 'cel', sub: sub(A, 'A'), g: [g1], w: W }), { ok: true, n: 1 });
assert.strictEqual(post({ t: L, dev: 'tab', sub: sub(B, 'B', 'updates.push.services.mozilla.com') }).n, 2); assert(JSON.parse(props.g_levihackerman1).length === 1, 'ligar outro aparelho não apaga a agenda'); assert(chamadasConta <= 3, 'login conferido uma vez e guardado');
/* 5. Hora certa: nem antes, nem repetido. Serviço fora do ar tenta de novo. */
S.avisar(); assert.strictEqual(enviados.length, 0);
agora += 30 * 60000; resposta = () => 503; S.avisar(); assert.strictEqual(enviados.length, 2); enviados.length = 0;
agora += 5 * 60000; resposta = q => (/mozilla/.test(q.url) ? 410 : 201); S.avisar(); assert.strictEqual(enviados.length, 2);
assert.deepStrictEqual(abre(enviados[0], A), { i: g1.i, v: 'v1', h: g1.h, x: g1.x, a: 'st' }); assert.strictEqual(abre(enviados[1], B).h, g1.h); assert(/^vapid t=.+, k=/.test(enviados[0].headers.Authorization) && enviados[0].headers.TTL === '1800');
assert.strictEqual(JSON.parse(props.d_levihackerman1).length, 1, 'aparelho que saiu é esquecido'); enviados.length = 0; post({ t: L, dev: 'cel', g: [g1], w: W }); S.avisar(); assert.strictEqual(enviados.length, 0, 'não repete');
/* 6. Mudança no Offvoos: só de quem tem o voo, e só o que importa. */
const v = (o) => Object.assign({ n: '900001', dia: '2027-01-04', h: '14:25', ac: 'PR-AOT', st: 'Previsto' }, o), fora = v({ n: '900002' });
S.mudou([v(), fora], [v({ h: '14:40', st: 'Check-in Aberto' }), v({ n: '900002', st: 'Cancelado' })]); S.avisar();
assert.deepStrictEqual(enviados.map(q => abre(q, A).h), ['Horário mudou: 14:25 → 14:40']); enviados.length = 0; S.avisar(); assert.strictEqual(enviados.length, 0);
assert.deepStrictEqual(S.mudancas([v()], [v({ ac: 'PR-JJK', st: 'Transferido' })]).map(x => x.h), ['Aeronave mudou: PR-AOT → PR-JJK', 'Voo transferido para outro dia']);
assert.deepStrictEqual(S.mudancas([v({ st: 'Cancelado' })], [v({ st: 'Cancelado' })]), []); assert.deepStrictEqual(S.mudancas(null, [v()]), []);
/* 7. Teste, limite de tamanho, desligar. */
assert.strictEqual(post({ t: L, dev: 'cel', teste: 1 }).ok, true); assert.strictEqual(abre(enviados[0], A).i, 'teste'); resposta = () => 403; assert.strictEqual(post({ t: L, dev: 'cel', teste: 1 }).cod, 403);
post({ t: L, dev: 'cel', g: Array.from({ length: 60 }, (_, i) => ({ i: 'v' + i + 'ç'.repeat(200), v: 'ç'.repeat(99), t: agora + i, h: 'ç'.repeat(99), x: 'ç'.repeat(199) })) });
assert.deepStrictEqual(post({ t: L, dev: 'cel', tira: 'x' }), { ok: true, n: 0 }); assert(!Object.keys(props).some(k => /_levi/.test(k)), 'desligar apaga tudo da pessoa');
assert.deepStrictEqual(S.doGet({ parameter: { avisos: '1' } }), { ok: true, avisos: { pub: K.pub, radar: false, gat: true } }); assert(!JSON.stringify(S.doGet({ parameter: {} })).includes(K.d));
const t0 = process.hrtime.bigint(); for (let i = 0; i < 10; i++) S.cifra([1, 2], d8(A.p), d8(A.as)); console.log('ok - avisos no celular · ' + Number(process.hrtime.bigint() - t0) / 1e7 + ' ms por aviso');
