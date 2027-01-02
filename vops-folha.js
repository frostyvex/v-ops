/* V-OPS · Folha de ponto do RH: a folha individual preenchida com o que está em Minha folha, para mandar pelo Compartilhar (WhatsApp).
   Período do RH: do dia 16 ao dia 15 do mês seguinte. Sai em Word (o próprio modelo do RH, folha-modelo.json, só com o texto trocado) e em PDF ou foto, desenhados aqui no aparelho com as medidas do Word.
   Os dados do cabeçalho (empresa, nome, logo) ficam na conta da pessoa (ponto-cfg, campo folha), nunca no código. */
(function (root, f) {
  var api = f(root); if (typeof module === 'object' && module.exports) module.exports = api; if (root) root.VOPSFolha = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  /* Campos do cabeçalho: [chave, rótulo na tela, tamanho máximo] */
  var CAB = [['emp', 'Empresa', 90], ['cnpj', 'CNPJ', 20], ['rua', 'Endereço', 80], ['num', 'Número', 10], ['bairro', 'Bairro', 40], ['cid', 'Cidade/UF', 40], ['nome', 'Nome', 80], ['cargo', 'Cargo', 60], ['rod', 'Linha de baixo da folha', 320]];
  var LOGO = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, W = 2339, H = 1654, arq = null, vez = 0;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(a, m, d) { return new Date(Date.UTC(a, m, d)).toISOString().slice(0, 10); }
  function br(d) { return d.split('-').reverse().join('/'); }
  function limpa(c) {
    if (!c || typeof c !== 'object') return null; var o = {}, tem = false;
    CAB.forEach(function (x) { o[x[0]] = String(c[x[0]] == null ? '' : c[x[0]]).replace(/\s+/g, ' ').trim().slice(0, x[2]); if (o[x[0]]) tem = true; });
    o.logo = typeof c.logo === 'string' && c.logo.length <= 60000 && LOGO.test(c.logo) ? c.logo : ''; return tem || o.logo ? o : null;
  }
  /* Dia 16 em diante já é a folha do mês seguinte. */
  function periodo(d) {
    var a = +d.slice(0, 4), m = +d.slice(5, 7) - 1, i = +d.slice(8) >= 16 ? m : m - 1, de = iso(a, i, 16), ate = iso(a, i + 1, 15), L = [];
    for (var k = 0; k < 31; k++) { var x = iso(a, i, 16 + k); if (x > ate) break; L.push(x); }
    return { de: de, ate: ate, dias: L, nome: MESES[+ate.slice(5, 7) - 1] + ' ' + ate.slice(0, 4) };
  }
  /* d = dia já limpo de Minha folha. Devolve as 8 colunas depois da data. */
  function linha(d) {
    if (d.f) return ['~ Folga ~', '~ Folga ~', '~ Folga ~', '~ Folga ~', '', '', /^folga[.!]?$/i.test(d.o || '') ? '' : d.o || ''];
    var P = (d.p || []).filter(function (x) { return x[0] || x[1]; }).sort(function (a, b) { return (a[0] || a[1]) < (b[0] || b[1]) ? -1 : 1; }), a = P[0] || ['', ''], b = P[1] || ['', ''];
    var o = P.slice(2).map(function (x, i) { return (i + 3) + 'º intervalo: ' + (x[0] || '?') + ' às ' + (x[1] || '?'); }); if (d.o) o.push(d.o);
    return [d.e || '', a[0], a[1], d.s || '', b[0], b[1], o.join('. ')];
  }
  function dataCurta(x) { return SEM[new Date(x + 'T12:00:00Z').getUTCDay()] + ' – ' + br(x); }

  /* PDF de uma página A4 deitada com um JPEG dentro. */
  function pdf(jpg, w, h) {
    var enc = new TextEncoder(), P = [], n = 0, pos = [], t = function (s) { var b = enc.encode(s); P.push(b); n += b.length; }, obj = function (i, s) { pos[i] = n; t(i + ' 0 obj\n' + s + '\nendobj\n'); };
    t('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>');
    var c = 'q 841.89 0 0 595.28 0 0 cm /I Do Q'; obj(4, '<</Length ' + c.length + '>>\nstream\n' + c + '\nendstream');
    pos[5] = n; t('5 0 obj\n<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>\nstream\n'); P.push(jpg); n += jpg.length; t('\nendstream\nendobj\n');
    var x = n; t('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(function (i) { return ('000000000' + pos[i]).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n');
    var o = new Uint8Array(n), q = 0; P.forEach(function (b) { o.set(b, q); q += b.length; }); return o;
  }

  /* Word: troca os {{campos}} do modelo e fecha o zip (sem compressão, que o Word aceita). logo = { b: bytes, ext: 'jpeg' ou 'png' } */
  function xml(t) { return String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function troca(t, v) { return t.replace(/\{\{(\w+)\}\}/g, function (q, k) { return v[k] == null ? '' : v[k]; }); }
  var ELO = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|www\.[\w-]+(?:\.[\w-]+)+)/;
  function crc(b) { var c = -1; for (var i = 0; i < b.length; i++) { c ^= b[i]; for (var k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xEDB88320 : 0); } return (c ^ -1) >>> 0; }
  function zip(A) {
    var enc = new TextEncoder(), P = [], D = [], n = 0, nd = 0;
    function num(L) { var o = []; L.forEach(function (x) { for (var i = 0; i < x[1]; i++) o.push((x[0] >>> (8 * i)) & 255); }); return new Uint8Array(o); }
    A.forEach(function (a) {
      var nm = enc.encode(a[0]), b = typeof a[1] === 'string' ? enc.encode(a[1]) : a[1], m = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [nm.length, 2], [0, 2]];
      var h = num([[0x04034b50, 4]].concat(m)), d = num([[0x02014b50, 4], [20, 2]].concat(m, [[0, 2], [0, 2], [0, 2], [0, 4], [n, 4]])); P.push(h, nm, b); D.push(d, nm); n += h.length + nm.length + b.length; nd += d.length + nm.length;
    });
    var T = P.concat(D, [num([[0x06054b50, 4], [0, 2], [0, 2], [A.length, 2], [A.length, 2], [nd, 4], [n, 4], [0, 2]])]), o = new Uint8Array(T.reduce(function (t, b) { return t + b.length; }, 0)), q = 0; T.forEach(function (b) { o.set(b, q); q += b.length; }); return o;
  }
  function docx(mod, cab, per, dia, logo, agora) {
    var v = { cx: 1445260, cy: 324465, ext: logo ? logo.ext : 'jpeg', agora: agora || new Date().toISOString().slice(0, 19) + 'Z' }, elos = '';
    CAB.forEach(function (c) { v[c[0]] = xml(cab[c[0]]); });
    v.rod = String(cab.rod || '').split(ELO).map(function (t, i) {
      if (!t) return ''; var a = '<w:r><w:rPr>' + (i % 2 ? '<w:color w:val="045FC1"/>' : '') + '<w:spacing w:val="-4"/>' + (i % 2 ? '<w:u w:val="single" w:color="045FC1"/>' : '') + '</w:rPr><w:t xml:space="preserve">' + xml(t) + '</w:t></w:r>'; if (!(i % 2)) return a;
      elos += '<Relationship Id="elo' + i + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + xml((t.indexOf('@') > 0 ? 'mailto:' : 'https://') + t) + '" TargetMode="External"/>'; return '<w:hyperlink r:id="elo' + i + '">' + a + '</w:hyperlink>';
    }).join('');
    v.linhas = per.dias.map(function (d, i) { var c = { h: mod.alturas[i], 0: dataCurta(d), 8: '' }; linha(dia(d)).forEach(function (t, k) { c[k + 1] = xml(t); }); return troca(mod.linha, c); }).join('');
    var A = Object.keys(mod.partes).map(function (k) {
      var t = mod.partes[k]; if (!logo && k === 'word/document.xml') t = t.replace(/<w:r><w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr><w:drawing>.*?<\/w:drawing><\/w:r>/, ''); if (!logo && k === 'word/_rels/document.xml.rels') t = t.replace(/<Relationship Id="rId7"[^>]*\/>/, '');
      t = troca(t, v); return [k, k === 'word/_rels/document.xml.rels' ? t.replace('</Relationships>', elos + '</Relationships>') : t];
    });
    if (logo) A.push(['word/media/image1.' + logo.ext, logo.b]); return zip(A);
  }
  var puro = { docx: docx, limpa: limpa, periodo: periodo, linha: linha, dataCurta: dataCurta, pdf: pdf, CAB: CAB };
  if (!root || !root.document) return puro;

  /* ── desenho ── */
  var DOC = root.document;
  function $(i) { return DOC.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function desenha(cab, per, dia, logo) {
    var cv = DOC.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'), X0 = 36, T = W - 72, K = T / 16443;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.lineWidth = 2; g.strokeStyle = '#000';
    function fonte(t, n) { g.font = (n ? 'bold ' : '') + t + 'px Arial, Helvetica, "Liberation Sans", sans-serif'; }
    function cel(x, y, w, h, s, o) {
      o = o || {}; x = X0 + x * K; w = w * K; if (o.cinza) { g.fillStyle = '#d9d9d9'; g.fillRect(x, y, w, h); } g.strokeRect(x, y, w, h); s = String(s || ''); if (!s) return;
      g.fillStyle = '#000'; var t = o.t || 23, m = w - 7 - (o.esq ? (+o.esq || 8) : 7), L = [s]; fonte(t, o.n); var E = o.esq ? (+o.esq || 8) : 0; g.textAlign = E ? 'left' : 'center';
      while (t > 17 && g.measureText(s).width > m) fonte(--t, o.n);
      if (g.measureText(s).width > m && o.esq) { var p = s.split(' '), a = ''; while (p.length && g.measureText(a + ' ' + p[0]).width <= m) a = (a + ' ' + p.shift()).trim(); if (a && p.length) L = [a, p.join(' ')]; }
      L.forEach(function (q, i) { g.fillText(q, E ? x + E : x + w / 2, y + h / 2 + 1 + (i - (L.length - 1) / 2) * (t - 1), m); });
    }
    var y = 35, h = 77, C = { n: 1, cinza: 1 }, R = { esq: 40 };   /* R: recuo de 227/1440 pol. */ cel(0, y, 2313, h); cel(2313, y, 14130, h, 'FOLHA DE PONTO INDIVIDUAL DE TRABALHO', { n: 1, t: 39 });
    if (logo) g.drawImage(logo, X0 + 4, y + 5, 2276 * K, 70);   /* mesmo quadro do Word */
    function fila(hh, L) { var x = 0; L.forEach(function (q) { cel(x, y, q[0], hh, q[1], q[2]); x += q[0]; }); y += hh; }
    y += h; fila(43, [[3715, 'EMPREGADOR/NOME DA EMPRESA', C], [7931, cab.emp], [1522, 'CEI/CNPJ', C], [3275, cab.cnpj]]);
    fila(42, [[3715, 'ENDEREÇO/LOGRADOURO', C], [3432, cab.rua, { esq: 11 }], [858, 'N.', C], [763, cab.num], [1526, 'BAIRRO', C], [2288, cab.bairro, { esq: 17 }], [1430, 'CIDADE/UF', C], [2431, cab.cid]]);
    fila(45, [[2571, 'EMPREGADO(A)', C], [7723, cab.nome, R], [1287, 'CARGO', C], [4862, cab.cargo, R]]);
    var c = [1427, 1144, 1144, 1144, 1144, 1144, 1145, 6445, 1706], x = c.map(function (_, i) { return c.slice(0, i).reduce(function (a, b) { return a + b; }, 0); }), m = 33;
    [[0, 'DATA'], [1, 'ENTRADA'], [4, 'SAÍDA'], [7, 'JUSTIFICATIVA/OBSERVAÇÃO'], [8, 'ASSINATURA']].forEach(function (q) { cel(x[q[0]], y, c[q[0]], m * 2, q[1], C); });
    [[2, 'INTERVALO'], [5, 'HORÁRIOS EXTRAORD.']].forEach(function (q) { cel(x[q[0]], y, c[q[0]] + c[q[0] + 1], m, q[1], C); cel(x[q[0]], y + m, c[q[0]], m, 'INÍCIO', C); cel(x[q[0] + 1], y + m, c[q[0] + 1], m, 'FIM', C); }); y += m * 2;
    var r = 38; per.dias.forEach(function (d) { var v = linha(dia(d)); fila(r, [[c[0], dataCurta(d)]].concat(v.map(function (s, i) { return [c[i + 1], s, i === 6 ? R : null]; }), [[c[8], '']])); });
    if (cab.rod) {
      var tt = 17, fx = X0 + 2; g.textAlign = 'left'; fonte(tt); while (tt > 11 && g.measureText(cab.rod).width > T) fonte(--tt);
      cab.rod.split(ELO).forEach(function (q, i) { var w = g.measureText(q).width; g.fillStyle = i % 2 ? '#045fc1' : '#000'; g.fillText(q, fx, y + 16); if (i % 2) g.fillRect(fx, y + 16 + tt / 2, w, 1.5); fx += w; });
    }
    return cv;
  }
  function img(s) { return new Promise(function (ok) { if (!s) return ok(null); var i = new root.Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = s; }); }
  function blob(cv, t) { return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('imagem')); }, t || 'image/jpeg', .92); }); }

  /* O modelo do Word só é lido quando alguém abre a folha. */
  var modP = null;
  function modelo() { return modP = modP || root.fetch('./folha-modelo.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('modelo'); return r.json(); }).catch(function () { modP = null; return null; }); }
  function bytes(u) { var q = /^data:image\/(png|jpeg);base64,(.+)$/.exec(u || ''); if (!q) return null; var s = root.atob(q[2]), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return { b: b, ext: q[1] }; }

  /* ── tela ── */
  function cfg() { return limpa(root.VOPSPonto.folhaCfg()); }
  function cartao(d) {
    var p = periodo(d), c = cfg();
    return '<b>Folha para o RH</b><p class="sm" style="margin-top:6px">Folha de ' + p.nome + ', de ' + br(p.de) + ' a ' + br(p.ate) + ', preenchida com o que está aqui.</p>'
      + (c ? '<div class="row" style="margin-top:12px"><button class="p" onclick="VOPSFolha.abre()">Ver e enviar ao RH</button></div>' : '')
      + '<details' + (c ? '' : ' open') + ' style="margin-top:12px"><summary class="sm">Cabeçalho da folha</summary>' + CAB.map(function (x) { return '<label class="sm" for="fl-' + x[0] + '">' + x[1] + '</label><input id="fl-' + x[0] + '" maxlength="' + x[2] + '" value="' + esc(c && c[x[0]]) + '">'; }).join('')
      + '<button style="margin-top:12px" onclick="document.getElementById(\'fl-logo\').click()">' + (c && c.logo ? 'Trocar o logo' : 'Escolher o logo') + '</button><input type="file" id="fl-logo" accept="image/png,image/jpeg" hidden><div class="row" style="margin-top:12px"><button class="p" onclick="VOPSFolha.salva()">Salvar o cabeçalho</button></div></details>';
  }
  function campos() { var c = cfg() || {}, o = { logo: c.logo || '' }; CAB.forEach(function (x) { o[x[0]] = $('fl-' + x[0]).value; }); return o; }
  function salva() { var c = limpa(campos()); if (!c) return root.toast('Preencha o cabeçalho.'); if (root.VOPSPonto.folhaCfg(c)) root.toast('Cabeçalho salvo.'); }
  /* O logo é reduzido aqui para caber na conta. */
  function logoNovo(f) {
    var u = URL.createObjectURL(f); return img(u).then(function (i) {
      URL.revokeObjectURL(u); if (!i) return root.toast('Não consegui abrir essa imagem.'); var e = Math.min(1, 480 / i.width, 160 / i.height), cv = DOC.createElement('canvas'); cv.width = Math.max(1, Math.round(i.width * e)); cv.height = Math.max(1, Math.round(i.height * e));
      var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(i, 0, 0, cv.width, cv.height); var o = campos(); o.logo = cv.toDataURL('image/jpeg', .9); if (root.VOPSPonto.folhaCfg(limpa(o))) root.toast('Logo salvo.');
    });
  }
  function pode(f) { try { return !!(root.navigator.canShare && root.navigator.canShare({ files: [f] })); } catch (e) { return false; } }
  function fecha() { var o = $('fl-ov'); if (o) o.remove(); arq = null; vez++; }
  function abre() {
    var c = cfg(), d = root.VOPSPonto.aberto(), p = periodo(d), eu; if (!c) return root.toast('Preencha o cabeçalho da folha.'); fecha(); eu = vez;
    var o = DOC.createElement('div'); o.id = 'fl-ov'; o.className = 'vops-ov'; o.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Folha para o RH" style="width:100%;max-width:900px"><b>Folha de ' + p.nome + '</b><p class="sm" role="status">Montando a folha…</p></div>'; DOC.body.appendChild(o);
    /* O período pega dois meses: garante os dois antes de desenhar. Sem internet, usa o que está no aparelho. */
    return root.VOPSPonto.garante([p.de, p.ate]).then(function () { return Promise.all([img(c.logo), modelo()]); }).then(function (l) { var cv = desenha(c, p, root.VOPSPonto.dia, l[0]); return Promise.all([blob(cv), l[1] && docx(l[1], c, p, root.VOPSPonto.dia, bytes(c.logo)), copiavel() ? blob(cv, 'image/png') : null]); }).then(function (q) {
      var b = q[0], W0 = q[1], G0 = q[2]; return b.arrayBuffer().then(function (a) {
        if (eu !== vez) return; var n = 'Folha de Ponto - ' + p.nome;
        arq = { pdf: new File([pdf(new Uint8Array(a), W, H)], n + '.pdf', { type: 'application/pdf' }), foto: new File([b], n + '.jpg', { type: 'image/jpeg' }) }; arq.png = G0; if (W0) arq.word = new File([W0], n + '.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }); var q = pode(arq.pdf), V = root.VOPSPonto.falta(p.dias, d);
        o.firstChild.innerHTML = '<b>Folha de ' + p.nome + '</b><img alt="Folha de ponto preenchida" style="width:100%;height:auto;margin-top:10px;border:1px solid var(--ln,#ccc);border-radius:6px;background:#fff">'
          + (V.length ? '<div class="pt-av"><b>Confira antes de enviar</b>' + V.map(function (x) { return '<p class="sm pt-r">' + esc(x) + '</p>'; }).join('') + '</div>' : '')
          + '<p class="sm">' + (q ? 'Toque em enviar, escolha o WhatsApp e a conversa do RH.' : 'Este navegador não manda arquivo direto. ' + (arq.png ? 'Copie e cole na conversa do RH, ou baixe e anexe.' : 'Baixe e anexe no WhatsApp.')) + '</p>'
          + (W0 ? '<button class="p" style="width:100%;margin-top:10px" onclick="VOPSFolha.manda(\'word\')">' + (pode(arq.word) ? 'Enviar em Word' : 'Baixar em Word') + '</button>' : '<p class="sm">O Word não carregou. Conecte à internet e abra de novo, ou use o PDF.</p>') + '<button style="width:100%;margin-top:10px" onclick="VOPSFolha.manda(\'pdf\')">' + (q ? 'Enviar em PDF' : 'Baixar em PDF') + '</button><button style="width:100%;margin-top:10px" onclick="VOPSFolha.manda(\'foto\')">' + (q ? 'Enviar como foto' : 'Baixar como foto') + '</button>' + (arq.png ? '<button style="width:100%;margin-top:10px" onclick="VOPSFolha.copia()">Copiar como imagem</button>' : '') + '<button style="width:100%;margin-top:10px" onclick="VOPSFolha.fecha()">Fechar</button>';
        var im = o.querySelector('img'), u = URL.createObjectURL(b); im.onload = function () { URL.revokeObjectURL(u); }; im.src = u;
      });
    }).catch(function () { if (eu === vez) o.querySelector('[role=status]').textContent = 'Não consegui montar a folha. Feche e tente de novo.'; });
  }
  /* A área de transferência dos navegadores aceita imagem PNG, não Word nem PDF. */
  function copiavel() { return !!(root.ClipboardItem && root.navigator.clipboard && root.navigator.clipboard.write); }
  function copia() {
    if (!arq || !arq.png) return; var n = 'Não consegui copiar. Use um dos outros botões.';
    try { return root.navigator.clipboard.write([new root.ClipboardItem({ 'image/png': arq.png })]).then(function () { root.toast('Folha copiada. Cole na conversa do RH.'); }, function () { root.toast(n); }); } catch (e) { root.toast(n); }
  }
  function manda(k) {
    var f = arq && arq[k]; if (!f) return;
    if (!pode(f)) { root.vopsDownload(f, f.name); return root.toast('Folha baixada. Anexe no WhatsApp do RH.'); }
    return root.navigator.share({ files: [f] }).then(function () { fecha(); }, function (e) { if (e && e.name === 'AbortError') return; root.vopsDownload(f, f.name); root.toast(k === 'word' ? 'Este navegador não manda Word direto. Ele foi baixado: no WhatsApp, anexe como documento.' : 'Não abriu o compartilhar. A folha foi baixada.'); });
  }
  DOC.addEventListener('change', function (e) { if (e.target.id === 'fl-logo' && e.target.files[0]) logoNovo(e.target.files[0]); });
  return Object.assign(puro, { cartao: cartao, abre: abre, fecha: fecha, salva: salva, copia: copia, manda: manda, desenha: desenha });
});
