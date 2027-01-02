/* V-OPS · Folha de ponto do RH: a folha individual preenchida com o que está em Minha folha, para mandar pelo Compartilhar (WhatsApp).
   Período do RH: do dia 16 ao dia 15 do mês seguinte. Tudo é desenhado aqui no aparelho (canvas); o PDF leva essa imagem.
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
  var puro = { limpa: limpa, periodo: periodo, linha: linha, dataCurta: dataCurta, pdf: pdf, CAB: CAB };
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
      g.fillStyle = '#000'; var t = o.t || 23, m = w - 14, L = [s]; fonte(t, o.n); g.textAlign = o.esq ? 'left' : 'center';
      while (t > 17 && g.measureText(s).width > m) fonte(--t, o.n);
      if (g.measureText(s).width > m && o.esq) { var p = s.split(' '), a = ''; while (p.length && g.measureText(a + ' ' + p[0]).width <= m) a = (a + ' ' + p.shift()).trim(); if (a && p.length) L = [a, p.join(' ')]; }
      L.forEach(function (q, i) { g.fillText(q, o.esq ? x + 8 : x + w / 2, y + h / 2 + 1 + (i - (L.length - 1) / 2) * (t - 1), m); });
    }
    var y = 36, h = 80, C = { n: 1, cinza: 1 }; cel(0, y, 2313, h); cel(2313, y, 14130, h, 'FOLHA DE PONTO INDIVIDUAL DE TRABALHO', { n: 1, t: 40 });
    if (logo) { var e = Math.min((2313 * K - 16) / logo.width, (h - 10) / logo.height); g.drawImage(logo, X0 + (2313 * K - logo.width * e) / 2, y + (h - logo.height * e) / 2, logo.width * e, logo.height * e); }
    function fila(hh, L) { var x = 0; L.forEach(function (q) { cel(x, y, q[0], hh, q[1], q[2]); x += q[0]; }); y += hh; }
    y += h; fila(42, [[3715, 'EMPREGADOR/NOME DA EMPRESA', C], [7931, cab.emp], [1522, 'CEI/CNPJ', C], [3275, cab.cnpj]]);
    fila(42, [[3715, 'ENDEREÇO/LOGRADOURO', C], [3432, cab.rua], [858, 'N.', C], [763, cab.num], [1526, 'BAIRRO', C], [2288, cab.bairro], [1430, 'CIDADE/UF', C], [2431, cab.cid]]);
    fila(42, [[2571, 'EMPREGADO(A)', C], [7723, cab.nome, { esq: 1 }], [1287, 'CARGO', C], [4862, cab.cargo, { esq: 1 }]]);
    var c = [1427, 1144, 1144, 1144, 1144, 1144, 1145, 6445, 1706], x = c.map(function (_, i) { return c.slice(0, i).reduce(function (a, b) { return a + b; }, 0); }), m = 33;
    [[0, 'DATA'], [1, 'ENTRADA'], [4, 'SAÍDA'], [7, 'JUSTIFICATIVA/OBSERVAÇÃO'], [8, 'ASSINATURA']].forEach(function (q) { cel(x[q[0]], y, c[q[0]], m * 2, q[1], C); });
    [[2, 'INTERVALO'], [5, 'HORÁRIOS EXTRAORD.']].forEach(function (q) { cel(x[q[0]], y, c[q[0]] + c[q[0] + 1], m, q[1], C); cel(x[q[0]], y + m, c[q[0]], m, 'INÍCIO', C); cel(x[q[0] + 1], y + m, c[q[0] + 1], m, 'FIM', C); }); y += m * 2;
    var r = Math.floor((H - y - 62) / 31); per.dias.forEach(function (d) { var v = linha(dia(d)); fila(r, [[c[0], dataCurta(d)]].concat(v.map(function (s, i) { return [c[i + 1], s, i === 6 ? { esq: 1 } : null]; }), [[c[8], '']])); });
    if (cab.rod) { var tt = 19; g.fillStyle = '#000'; g.textAlign = 'left'; fonte(tt); while (tt > 11 && g.measureText(cab.rod).width > T) fonte(--tt); g.fillText(cab.rod, X0, y + 20, T); }
    return cv;
  }
  function img(s) { return new Promise(function (ok) { if (!s) return ok(null); var i = new root.Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = s; }); }
  function blob(cv) { return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('imagem')); }, 'image/jpeg', .92); }); }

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
    return root.VOPSPonto.garante([p.de, p.ate]).then(function () { return img(c.logo); }).then(function (l) { return blob(desenha(c, p, root.VOPSPonto.dia, l)); }).then(function (b) {
      return b.arrayBuffer().then(function (a) {
        if (eu !== vez) return; var n = p.ate.slice(0, 7) + ' - Folha de Ponto - ' + p.nome;
        arq = { pdf: new File([pdf(new Uint8Array(a), W, H)], n + '.pdf', { type: 'application/pdf' }), foto: new File([b], n + '.jpg', { type: 'image/jpeg' }) }; var q = pode(arq.pdf), V = root.VOPSPonto.falta(p.dias, d);
        o.firstChild.innerHTML = '<b>Folha de ' + p.nome + '</b><img alt="Folha de ponto preenchida" style="width:100%;height:auto;margin-top:10px;border:1px solid var(--ln,#ccc);border-radius:6px;background:#fff">'
          + (V.length ? '<div class="pt-av"><b>Confira antes de enviar</b>' + V.map(function (x) { return '<p class="sm pt-r">' + esc(x) + '</p>'; }).join('') + '</div>' : '')
          + '<p class="sm">' + (q ? 'Toque em enviar, escolha o WhatsApp e a conversa do RH.' : 'Este navegador não manda arquivo direto. Baixe e anexe no WhatsApp.') + '</p>'
          + '<button class="p" style="width:100%;margin-top:10px" onclick="VOPSFolha.manda(\'pdf\')">' + (q ? 'Enviar em PDF' : 'Baixar em PDF') + '</button><button style="width:100%;margin-top:10px" onclick="VOPSFolha.manda(\'foto\')">' + (q ? 'Enviar como foto' : 'Baixar como foto') + '</button><button style="width:100%;margin-top:10px" onclick="VOPSFolha.fecha()">Fechar</button>';
        var im = o.querySelector('img'), u = URL.createObjectURL(b); im.onload = function () { URL.revokeObjectURL(u); }; im.src = u;
      });
    }).catch(function () { if (eu === vez) o.querySelector('[role=status]').textContent = 'Não consegui montar a folha. Feche e tente de novo.'; });
  }
  function manda(k) {
    var f = arq && arq[k]; if (!f) return;
    if (!pode(f)) { root.vopsDownload(f, f.name); return root.toast('Folha baixada. Anexe no WhatsApp do RH.'); }
    return root.navigator.share({ files: [f] }).then(function () { fecha(); }, function (e) { if (e && e.name === 'AbortError') return; root.vopsDownload(f, f.name); root.toast('Não abriu o compartilhar. A folha foi baixada.'); });
  }
  DOC.addEventListener('change', function (e) { if (e.target.id === 'fl-logo' && e.target.files[0]) logoNovo(e.target.files[0]); });
  return Object.assign(puro, { cartao: cartao, abre: abre, fecha: fecha, salva: salva, manda: manda, desenha: desenha });
});
