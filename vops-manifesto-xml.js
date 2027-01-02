/* V-OPS · Manifesto da Petrobras em XML (o arquivo "Voo 000000000.xml" que o SITAER manda por e-mail junto com o PDF).
   Cada dado vem com nome próprio, então nada é deduzido pela posição. Do documento fica só o final (5 caracteres).
   ler(txt) devolve { m, ida, ret, al, mx } para o parse() do index.html, ou { erro } quando não é o manifesto de passageiros.
   mx = hora da impressão (aaaammddhhmmss): é por ela que o V-OPS sabe qual versão é a mais nova. Só leitura, nada é gravado aqui. */
(function () {
  'use strict';
  function eh(t) { return /^\s*(?:<\?xml[^>]*>\s*)?<[A-Za-z_]\w*[\s>]/.test(String(t || '').replace(/^\uFEFF/, '')) && /<\/?[A-Za-z_]\w*VooDTO\b|<(?:IdVooSap|ManifestoCarga)/i.test(t); }
  function final5(v) { return String(v || '').replace(/[^0-9A-Za-z]/g, '').slice(-5).toUpperCase(); }
  /* Tira o documento completo do texto antes de ele aparecer na tela. */
  function semDoc(t) { return String(t || '').replace(/(<Documento\b[^>]*>)([^<]*)(<\/Documento>)/gi, function (x, a, b, c) { return a + final5(b) + c; }); }
  function filho(e, nome) { for (var i = 0; i < e.children.length; i++) if (e.children[i].localName === nome) return e.children[i].textContent.replace(/\s+/g, ' ').trim(); return ''; }
  function carimbo(s) { var q = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?/.exec(s || ''); return q ? q[3] + q[2] + q[1] + q[4] + q[5] + (q[6] || '00') : ''; }
  function quando(mx) { var q = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(mx || ''); return q ? q[3] + '/' + q[2] + ' às ' + q[4] + ':' + q[5] : ''; }

  /* FP = código da plataforma → unidade · CIAS = [regex, nome] · T = nome em maiúsculas e minúsculas */
  function ler(txt, FP, CIAS, T, unidade) {
    var d = new DOMParser().parseFromString(String(txt).replace(/^\uFEFF/, '').trim(), 'text/xml'), r = d.documentElement;
    if (d.getElementsByTagName('parsererror').length) return { erro: 'O arquivo XML veio incompleto. Baixe de novo ou use o PDF.' };
    if (!r || !filho(r, 'IdVooSap') || !d.getElementsByTagName('RotasDTO').length && !filho(r, 'Roteiro')) return { erro: 'Este XML não é o manifesto de passageiros. Use o arquivo que começa com "Voo" (o "ManifestoCarga" é só da carga).' };
    var al = [], rot = filho(r, 'Roteiro'), pts = rot.match(/[A-Z0-9][A-Z0-9-]{2,}/g) || [], mar = pts.filter(function (x, i) { return !/^SB/.test(x) && pts.indexOf(x) === i; }), nossas = mar.filter(function (x) { return FP[x]; });
    if (unidade) nossas.sort(function (x, y) { return (FP[y] === unidade) - (FP[x] === unidade); });   /* o voo já diz qual parada é a nossa */
    var m = { cia: '', ciaSrc: '', prefix: filho(r, 'Equipamento').toUpperCase(), unit: nossas.length ? FP[nossas[0]] : '', date: (filho(r, 'Data').match(/\d{2}\/\d{2}\/\d{4}/) || [''])[0], etd: (filho(r, 'Hora').match(/^\d{2}:\d{2}/) || [''])[0], eta: '', atend: filho(r, 'IdVooSap').replace(/^0+/, ''), tipo: 'PE' };
    if (!/^P[A-Z]-[A-Z]{3}$/.test(m.prefix)) { m.prefix = ''; al.push('Prefixo não identificado'); }
    var emp = filho(r, 'Empresa'), c = CIAS.filter(function (x) { return new RegExp('\\b(?:' + x[0] + ')\\b', 'i').test(emp); })[0]; if (c) { m.cia = c[1]; m.ciaSrc = 'manifesto'; }
    if (nossas.length > 1) al.push('Este voo passa por ' + nossas.map(function (x) { return FP[x]; }).join(' e ') + '. Li só os passageiros da ' + m.unit + '.');
    var ida = [], ret = [], fora = 0, canc = [], sem = 0;
    [].forEach.call(d.getElementsByTagName('RotasDTO'), function (p) {
      var n = filho(p, 'Passageiro'), a = filho(p, 'Origem').toUpperCase(), b = filho(p, 'Destino').toUpperCase(); if (!n) { sem++; return; }
      if (/^(true|1|sim|s)$/i.test(filho(p, 'Cancelado'))) { canc.push(T(n)); return; }
      var x = { n: T(n), e: filho(p, 'Empresa') || 'Empresa não informada', c: '' }, k = final5(filho(p, 'Documento')); if (k) x.d = k;
      if (nossas.length && mar.length > 1 && a !== nossas[0] && b !== nossas[0]) { fora++; return; }
      if (nossas.length ? b === nossas[0] : /^SB/.test(a)) ida.push(x); else ret.push(x);
    });
    if (fora) al.push(fora + (fora === 1 ? ' passageiro é de outra parada' : ' passageiros são de outras paradas') + ' e não entr' + (fora === 1 ? 'ou' : 'aram') + ' na lista. Rota: ' + rot + '.');
    if (canc.length) al.push('Cancelado no manifesto, fora da lista: ' + canc.join(', ') + '.');
    if (sem) al.push(sem + ' linha(s) do manifesto sem nome. Confira no PDF.');
    return { m: m, ida: ida, ret: ret, al: al, mx: carimbo(filho(r, 'DataImpressao')), rota: rot };
  }
  /* Bytes do arquivo → texto. O SITAER manda UTF-8; o resto é garantia. */
  function texto(u8) {
    if (u8[0] === 255 && u8[1] === 254) return new TextDecoder('utf-16le').decode(u8);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { return new TextDecoder('windows-1252').decode(u8); }
  }
  /* ── Vários manifestos de uma vez ──
     separa(txt): um arquivo pode trazer um manifesto ou muitos juntos.
     junta(L, voos): L = textos; voos = [{ id, s }] (s = voo salvo). Casa pelo número do atendimento e, quando o número se repete
     (voo transferido guarda o número), pela data. De cada voo fica só o manifesto impresso por último. */
  function separa(txt) { return String(txt || '').match(/<Relatorios_VooDTO[\s>][\s\S]*?<\/Relatorios_VooDTO>/g) || []; }
  function num(v) { return String(v || '').trim().replace(/^0+/, ''); }
  function campo(t, k) { var q = new RegExp('<' + k + '>([^<]*)</' + k + '>').exec(t); return q ? q[1].trim() : ''; }
  function junta(L, voos) {
    var por = {}, total = 0, velhos = 0, ruins = 0, usados = {}, qtd = {}, pares = [], tem = [];
    L.forEach(function (t) {
      var n = num(campo(t, 'IdVooSap')), d = (campo(t, 'Data').match(/\d{2}\/\d{2}\/\d{4}/) || [''])[0], q = carimbo(campo(t, 'DataImpressao')); if (!n || !d) { ruins++; return; }
      total++; var g = por[n] = por[n] || {}; if (!g[d]) g[d] = { t: t, mx: q }; else { velhos++; if (q >= g[d].mx) g[d] = { t: t, mx: q }; }
    });
    voos.forEach(function (v) { var n = num(v.s.m && v.s.m.atend); if (por[n]) qtd[n] = (qtd[n] || 0) + 1; });
    voos.forEach(function (v) {
      var n = num(v.s.m && v.s.m.atend), g = por[n], x; if (!g || !/^\d{6,}$/.test(n)) return;
      var d = v.s.m.date; x = g[d]; if (!x && qtd[n] === 1) { d = Object.keys(g).sort(function (a, b) { return g[a].mx < g[b].mx ? 1 : -1; })[0]; x = g[d]; }
      if (!x) return; usados[n] = 1;
      if (v.s.fin && ((v.s.ida || []).length || (v.s.ret || []).length) || v.s.mx && x.mx <= v.s.mx) { tem.push(v.id); return; }
      pares.push({ id: v.id, t: x.t });
    });
    return { total: total, velhos: velhos, ruins: ruins, pares: pares, tem: tem, semVoo: Object.keys(por).filter(function (n) { return !usados[n]; }) };
  }
  /* Voo finalizado: o que já está escrito nele não muda, só entram os passageiros e o que estava vazio. Voo aberto: mesma regra do manifesto novo. */
  function completa(s, x, juntar) {
    if (!s.fin) return juntar(s, { m: x.m, ida: x.ida, ret: x.ret, al: x.al, mx: x.mx, man: { ci: '', troca: '', ns: { on: false, sel: [], tx: '' } } });
    var r = JSON.parse(JSON.stringify(s)); r.ida = x.ida; r.ret = x.ret; if (x.mx) r.mx = x.mx;
    ['prefix', 'unit', 'date', 'etd', 'cia'].forEach(function (k) { if (!r.m[k] && x.m[k]) { r.m[k] = x.m[k]; if (k === 'cia') r.m.ciaSrc = x.m.ciaSrc; } });
    if (r.man && !r.man.troca) r.man.troca = ('0' + x.ida.length).slice(-2) + 'x' + ('0' + x.ret.length).slice(-2);
    return r;
  }
  window.VOPSManifestoXml = { separa: separa, junta: junta, completa: completa, eh: eh, ler: ler, semDoc: semDoc, texto: texto, quando: quando };
})();
