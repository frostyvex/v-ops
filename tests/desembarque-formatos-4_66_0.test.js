/* Desembarque pronto, nos formatos que a equipe usa. Nomes fictícios. Usa as funções reais do index.html (T, fd, DESTS, rpDest).
   Uso: node tests/desembarque-formatos-4_66_0.test.js */
const assert = require('assert'), fs = require('fs'), path = require('path');
const API = require('../desembarque-imagem.js'), h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pega = re => { const m = h.match(re); assert(m, 'não achei: ' + re); return m[0]; };
const F = new Function([/const T=n=>[^\n]*/, /const nz=[^\n]*/, /const DESTS=\[[^\n]*\];/, /const PR=\[[^\n]*DM=\{[^\n]*\};/, /function fd\(x\)\{[^\n]*/, /const rpDestK=[^\n]*/, /function rpDest\(x\)[^\n]*/].map(pega).join('\n') + ';return {T,rpDest,rpDestK,DESTS}')();
const ctx = { prefix: 'PR-JBQ', arrivalTime: '12:45', preposto: 'Geralt de Rívia', formatName: n => n === n.toUpperCase() ? F.T(n) : n, formatDestination: F.rpDest, isDestination: x => F.DESTS.some(v => F.rpDestK(v) === F.rpDestK(x)) };
const le = (t, c) => API.parseManual(t, { ...ctx, ...c });
/* "115: Nome, Nome > Destino" por grupo */
const res = r => r.data.vehicles.flatMap(v => v.groups.map(g => v.number + ': ' + g.passengers.map(p => p.name + (p.status ? '*' : '')).join(', ') + ' > ' + g.destination));
let n = 0; const test = (nome, fn) => { fn(); n++; console.log('ok - ' + nome); };
const conf = (t, esperado, c) => { const r = le(t, c); assert.deepStrictEqual(res(r), esperado); assert.deepStrictEqual(r.unread, []); assert(r.ok, r.errors.join()); API.createSVG(r.data); return r; };
const GIG = 'Aeroporto Galeão - GIG', SDU = 'Aeroporto Santos Dumont - SDU', NR = 'Rodoviária Novo Rio';

test('traço no nome, destino depois, vários destinos no carro, pouso com h', () => {
  const r = conf(`RELAÇÃO DE DESEMBARQUE – BACALHAU\n\nInformo pouso no SBJR às 08h57\n\n🚗 CARRO 126\n\n- Jaskier Dandelion Bardo\n- Triss Merigold de Maribor\nDestino: Aeroporto Galeão – GIG\n\n🚗 CARRO 114\n\n- Johnny Silverhand\nDestino: Rodoviária Novo Rio\n- Levi Ackerman\nDestino: Aeroporto Santos Dumont - SDU\n\nFinalizo o atendimento e agradeço o apoio!`,
    ['126: Jaskier Dandelion Bardo, Triss Merigold de Maribor > ' + GIG, '114: Johnny Silverhand > ' + NR, '114: Levi Ackerman > ' + SDU]);
  assert.strictEqual(r.data.arrivalTime, '08:57'); assert.strictEqual(r.data.prefix, 'PR-JBQ');
});
test('ponto no fim do destino, GIG entre parênteses e frase de introdução', () => {
  conf(`RELAÇÃO DE DESEMBARQUE - CARAGUATATUBA.\n\nInformo pouso às: 10h16\n\nOs colaboradores seguiram para seus respectivos destinos:\n\n🚗 CARRO 139\n\n- Satoru Gojo\nDestino: Shopping Estrada Campos.\n\n🚗 CARRO 128\n\n- Jinx de Zaun\n- Vi de Piltover\nDestino: Aeroporto Galeão (GIG).\n\nFinalizo o atendimento e agradeço o apoio de todos.`,
    ['139: Satoru Gojo > Shopping Estrada Campos', '128: Jinx de Zaun, Vi de Piltover > ' + GIG]);
});
test('sem carro: fica sem número, e a aeronave do texto vale', () => {
  const r = conf(`Informo pouso da Aeronave PR-OOV no SBJR às 08h59\n\nOs colaboradores seguiram para seus respectivos destinos:\n\n- Astarion Ancunin\nDestino: Aeroporto Santos Dumont - SDU\n\n- Gale Dekarios\nDestino: Hotel Royal Regency Palace Fla\n\nFinalizo o atendimento e agradeço o apoio.`,
    ['SEM NÚMERO: Astarion Ancunin > ' + SDU, 'SEM NÚMERO: Gale Dekarios > Hotel Royal Regency Palace Fla']);
  assert.strictEqual(r.data.prefix, 'PR-OOV'); assert.strictEqual(r.foundPrefix, 'PR-OOV'); assert.strictEqual(r.data.arrivalTime, '08:59');
});
test('destino após o traço na linha do nome, com GIG, SDU e NR', () => {
  conf(`Desembarque finalizado com sucesso!!!\n\n🟢CARRO 115\nMikasa Ackerman - GIG\nEren Jaeger - SDU\n\n🔵CARRO 137\nTanjiro Kamado - NR\nNezuko Kamado - Campos\nZenitsu Agatsuma - Campos\nInosuke Hashibira - Rio das ostras`,
    ['115: Mikasa Ackerman > ' + GIG, '115: Eren Jaeger > ' + SDU, '137: Tanjiro Kamado > ' + NR, '137: Nezuko Kamado, Zenitsu Agatsuma > Campos', '137: Inosuke Hashibira > Rio das ostras']);
});
test('destino entre parênteses, nomes sem marcador, carro com dois-pontos', () => {
  conf(`Desembarque realizado conforme solicitado pela logística.\n\nCarro: 116 🚙\nIzuku Midoriya\nKatsuki Bakugo\n(Destino: Rodoviária Novo Rio)\nCarro: 105 🚙\n\nShoto Todoroki\n(Destino: Aeroporto Galeão - GIG)\nOchaco Uraraka\n(Destino: Rodoviária de Rio das Ostras e Macaé)\nObrigado pelo suporte.`,
    ['116: Izuku Midoriya, Katsuki Bakugo > ' + NR, '105: Shoto Todoroki > ' + GIG, '105: Ochaco Uraraka > Rodoviária de Rio das Ostras e Macaé']);
});
test('destino antes dos nomes, com e sem dois-pontos, Dispensou e Uber', () => {
  const r = conf(`Carro 161\nDestino Ribalta\n\n• GAREN DEMACIA FRANCO Dispensou\n• EZREAL LOIRO\n\nCarro: Uber Corporativo\nDestino: Novo Rio\n\n• YASUO VENTANIA Dispensou\n• TEEMO ESCOTEIRO\n\nCarro 139\nDestino: GIG\n\n• ULFRIC STORMCLOAK\n\nCarro 124\nDestino Sao Pedro x Itaborai\n\n• Lydia de Whiterun`,
    ['161: Garen Demacia Franco*, Ezreal Loiro > Ribalta', 'Uber Corporativo: Yasuo Ventania*, Teemo Escoteiro > ' + NR, '139: Ulfric Stormcloak > ' + GIG, '124: Lydia de Whiterun > Sao Pedro x Itaborai']);
  const s = API.createSVG(r.data).svg; assert(s.includes('>UBER<') && s.includes('>CORPORATIVO<') && s.includes('Dispensou o carro'));
});
test('Uber sem destino: a pessoa aparece sem destino, sem herdar o do carro anterior', () => {
  conf(`Carro 140\nDestino H. São Lucas\n\n• GERALT DE RIVIA\n• VESEMIR LOBO\n\nUber Corporativo\n\nYENNEFER DE VENGERBERG\n\n✅ Atendimento Finalizado`,
    ['140: Geralt De Rivia, Vesemir Lobo > H. São Lucas', 'Uber Corporativo: Yennefer De Vengerberg > ']);
});
test('alfinete na linha do carro e unidade depois do número', () => {
  conf(`Atendimento finalizado e o colaborador foi designado ao seu respectivo destino:\n\n📌 CARRO 137 - TEMIS\n- JUDY ALVAREZ\nDESTINO: RESIDÊNCIA MACAÉ`, ['137: Judy Alvarez > Residência Macaé']);
});
test('formato do Caio, com a frase da unidade', () => {
  const r = conf(`Voo MV20 Santos Aeronave PR-OOV completou a missão e pousou no Aerojac aprox às 12:52\n\nInformações de desembarque Modec:\n\n🚘 Carro 99\n🚹 Panam Palmer\n📍 Hotel Royal Regency Palace Fla\n\nAtendimento finalizado ✅`, ['99: Panam Palmer > Hotel Royal Regency Palace Fla']);
  assert.strictEqual(r.data.arrivalTime, '12:52'); assert.strictEqual(r.data.prefix, 'PR-OOV');
});
test('texto do próprio V-OPS: Dispensou não vira destino', () => {
  conf('🚘 Carro 99\n🚹 Panam Palmer — Dispensou o carro\n🚹 Judy Alvarez\n📍 Aeroporto Galeão - GIG', ['99: Panam Palmer*, Judy Alvarez > ' + GIG]);
});
test('qualquer emoji no carro, no nome e no destino', () => {
  conf('🛻 Carro 99\n👨🏽‍✈️ Panam Palmer\n👨🏽‍✈️ Judy Alvarez\n🏁 Petit Trianon\n\n➡️ Carro 100\nKerry Eurodyne\n🏖️ Búzios\n\nAtendimento finalizado 🎉', ['99: Panam Palmer, Judy Alvarez > Petit Trianon', '100: Kerry Eurodyne > Búzios']);
});
test('avisos de que não houve logística valem como Não', () => {
  ['Desembarque finalizado com sucesso e sem colaboradores modec com logística de transporte.', 'Pouso 17:00\nAtendimento finalizado\nSem necessidade logística.', 'Atendimento finalizado!!!!\nDevido não haver colaborador MODEC, não houve logística.', 'Não houve necessidade de desembarque logístico para colaboradores MODEC.'].forEach(t => {
    const r = le(t); assert(r.ok && r.data.noDisembark && !r.data.vehicles.length, t); assert(API.createSVG(r.data).svg.includes('necessidade de'));
  });
  ['Carro 99\nPanam Palmer - GIG\nSem necessidade logística para os demais.', 'Desembarque sem intercorrências com os colaboradores.', 'Sem OS identificada: Levi Ackerman'].forEach(t => assert.strictEqual(le(t).data.noDisembark, false, t));
});
test('retorno ao hotel: lê os carros, mas não gera a arte que fala em pouso', () => {
  const r = le('Relatório de retorno dos colaboradores ao Hotel — São Paulo\n\n🚘 Carro 148\n\nRyomen Sukuna\nNobara Kugisaki\n📍 Hotel Quality Rio Olympic Park\n\nAtendimento finalizado ✅');
  assert.deepStrictEqual(res(r), ['148: Ryomen Sukuna, Nobara Kugisaki > Hotel Quality Rio Olympic Park']); assert(!r.ok && /retorno ao hotel/.test(r.errors[0]));
});
test('o que não foi entendido é avisado, e assinatura não vira passageiro', () => {
  const r = le('Carro 99\nPanam Palmer - GIG\nxyz 123 ???\n\nAtendimento finalizado\nGeralt de Rívia');
  assert.deepStrictEqual(res(r), ['99: Panam Palmer > ' + GIG]); assert.deepStrictEqual(r.unread, ['xyz 123 ???', 'Geralt de Rívia']);
  assert.deepStrictEqual(le('Carro 99\nCarro 100\nPanam Palmer - GIG').emptyVehicles, ['99']);
});
test('destino com duas paradas não perde nenhuma', () => {
  assert.strictEqual(F.rpDest('SDU / Hotel Royal Regency Palace Fla'), 'SDU / Hotel Royal Regency Palace Fla');
  assert.strictEqual(F.rpDest('Rodoviária Rio das Ostras e Macaé'), 'Rodoviária Rio das Ostras e Macaé');
  conf('Carro 99\n🚹 Panam Palmer\nDestino: SDU\nDestino: Petit Hotel', ['99: Panam Palmer > ' + SDU + ' / Petit Hotel']);
});
test('imagens já geradas não mudam de assinatura, e sem lookbehind (Safari antigo)', () => {
  assert(!('hotelReturn' in le('Carro 99\nPanam Palmer - GIG').data)); assert(!/\(\?<[!=]/.test(fs.readFileSync(path.join(__dirname, '..', 'desembarque-imagem.js'), 'utf8')));
});
console.log('\n' + n + ' testes de formatos passaram.');
