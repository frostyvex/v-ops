/* V-OPS 4.74.0 · Perfil: capa, foto, nome, cargo e empresa num cartão só ("Sua conta" e perfil aberto pelo administrador em Contas).
   Foto (256 x 256) e capa (900 x 260, ou o nome de um dos desenhos daqui) ficam em /perfis/{conta} no Firestore, com o cargo e o endereço da foto do e-mail.
   Foto de outra pessoa é dado de fora: só entra na tela se passar por fotoOk. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSPerfil = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, LADO = 256, MAX = 60000, CAPA_L = 900, CAPA_A = 260, CAPA_MAX = 90000, K = 'vops_perfil_foto';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fotoOk(s, max) { return typeof s === 'string' && s.length <= (max || MAX) && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s) ? s : ''; }
  function googleOk(s) { return typeof s === 'string' && s.length <= 500 && /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[A-Za-z0-9_\-=/.%~]+$/.test(s) ? s : ''; }
  /* Vale a foto que a pessoa escolheu; sem ela, a do e-mail; sem nenhuma, a inicial do nome. */
  function foto(d) { return d ? fotoOk(d.foto) || googleOk(d.google).replace(/=s\d+-c$/, '=s256-c') : ''; }
  /* ── capas desenhadas: mar, plataforma e helicóptero. Nenhuma imagem baixada. ── */
  function cena(ceu, mar, astro, silh, extra) {
    var heli = '<g fill="' + silh + '" transform="translate(560 62)"><path d="M0 14c0-12 14-20 34-20 18 0 30 8 36 18l58 5 8-14h8l-3 22-64 5c-8 7-22 9-38 9C16 39 0 30 0 14z"/><path d="M-34-15h140v4h-140z"/><path d="M34-13h5v9h-5zM10 45h58v4H10zM22 37h4v9h-4zM50 37h4v9h-4z"/></g>',
      plat = '<g fill="' + silh + '"><path d="M700 158h170v12H700zM716 128h60v30h-60zM790 138h50v20h-50zM846 100h6v58h-6zM852 100l26 22-3 4-26-20zM724 92h8v36h-8zM754 104h8v24h-8zM690 150h60v5h-60z"/><path d="M712 170h10v40h-10zM780 170h10v40h-10zM848 170h10v40h-10z"/><path d="M716 172l68 34M784 172l68 34" stroke="' + silh + '" stroke-width="4"/></g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 260" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="c" x2="0" y2="1">' + ceu.map(function (c, i) { return '<stop offset="' + i / (ceu.length - 1) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient><linearGradient id="m" x2="0" y2="1"><stop stop-color="' + mar[0] + '"/><stop offset="1" stop-color="' + mar[1] + '"/></linearGradient></defs><path fill="url(#c)" d="M0 0h900v200H0z"/>' + astro + (extra || '') + '<path fill="url(#m)" d="M0 196h900v64H0z"/>' + plat + heli + '</svg>';
  }
  function pontos(L, c) { return '<g fill="' + c + '">' + L.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g>'; }
  function nuvem(x, y, e, c) { return '<path fill="' + c + '" transform="translate(' + x + ' ' + y + ') scale(' + e + ')" d="M0 30c-14 0-14-20 2-20C6-6 34-8 42 6c14-8 32 0 30 12 16 0 16 12 2 12z"/>'; }
  var CAPAS = {
    poente: ['Pôr do sol', cena(['#3B1785', '#B03A8C', '#FF8A5C', '#FFD08A'], ['#A8487F', '#2C1257'], '<circle cx="330" cy="178" r="46" fill="#FFE9B0"/><circle cx="330" cy="178" r="74" fill="#FFE9B0" opacity=".25"/>', '#260D4D', nuvem(90, 70, 1.5, 'rgba(255,255,255,.16)') + nuvem(420, 46, 1.1, 'rgba(255,255,255,.14)') + '<path d="M250 206h160M276 220h108M300 234h60" stroke="#FFE0A0" stroke-width="4" stroke-linecap="round" opacity=".55"/>')],
    noite: ['Noite', cena(['#0B0A2A', '#231860', '#4A2F9E'], ['#1B1450', '#0A0826'], '<circle cx="330" cy="70" r="30" fill="#F3EDFF"/><circle cx="342" cy="62" r="27" fill="#1B134C"/>', '#06051A', pontos([[60, 40, 2], [120, 90, 1.5], [180, 30, 2.2], [240, 110, 1.4], [420, 36, 1.8], [470, 120, 1.5], [520, 28, 2], [700, 40, 1.6], [780, 60, 2], [860, 34, 1.5], [30, 130, 1.4], [400, 90, 1.3]], '#fff')) .replace('</svg>', pontos([[728, 90, 4], [849, 98, 4], [694, 84, 3]], '#FF5C7A') + pontos([[730, 142, 3], [750, 142, 3], [804, 148, 3], [826, 148, 3]], '#FFD76A') + '</svg>')],
    manha: ['Manhã', cena(['#3E8DE0', '#9AD0F5', '#EAF7FF'], ['#2F8FB8', '#125A86'], '<circle cx="330" cy="80" r="34" fill="#FFF3C4"/>', '#1B2F55', nuvem(80, 60, 1.7, 'rgba(255,255,255,.85)') + nuvem(400, 90, 1.2, 'rgba(255,255,255,.75)') + nuvem(760, 30, 1, 'rgba(255,255,255,.7)'))],
    vops: ['Roxo V-Ops', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 260" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="c" x2="1" y2="1"><stop stop-color="#2A0F66"/><stop offset=".55" stop-color="#6A3BE0"/><stop offset="1" stop-color="#C49BFF"/></linearGradient></defs><path fill="url(#c)" d="M0 0h900v260H0z"/><g fill="none" stroke="#fff" stroke-width="2" opacity=".28"><circle cx="640" cy="130" r="50"/><circle cx="640" cy="130" r="105"/><circle cx="640" cy="130" r="165"/><circle cx="640" cy="130" r="230"/><path d="M640-100v460M410 130h460"/></g><path d="M640 130L760 10a170 170 0 0 1 50 120z" fill="#8CFFD2" opacity=".22"/><g fill="#8CFFD2"><circle cx="712" cy="78" r="6"/><circle cx="560" cy="170" r="5"/><circle cx="770" cy="176" r="5"/></g></svg>']
  }, PADRAO = 'poente';
  function desenho(k) { return 'data:image/svg+xml,' + encodeURIComponent(CAPAS[k][1]); }
  function capa(d) { var c = d && d.capa; return fotoOk(c, CAPA_MAX) || desenho(Object.prototype.hasOwnProperty.call(CAPAS, c) ? c : PADRAO); }
  /* n = voos de hoje; null quando ainda não se sabe. */
  function voosTxt(n) { return n == null ? '' : n ? 'Atendendo ' + n + (n === 1 ? ' voo hoje' : ' voos hoje') : 'Nenhum voo hoje'; }
  function avatar(nome, d, classe) {
    var f = foto(d);
    return '<span class="pf-av' + (classe ? ' ' + classe : '') + '" aria-hidden="true">' + esc((String(nome || '').trim() || '?').slice(0, 1).toUpperCase()) +
      (f ? '<img src="' + esc(f) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>';
  }
  /* adm = administrador de verdade (lista do Firebase), nunca algo que a pessoa digita: põe a badge e a assinatura.
     p = { nome, email, adm, tags: [cargo, empresa, equipe], d (foto e capa), voos, sobre (botão no lugar do avatar), canto (botão ao lado do nome), extra } */
  function banner(p) {
    var v = voosTxt(p.voos), tags = (p.tags || []).filter(Boolean);
    return '<div class="pf"><div class="pf-capa"><img src="' + esc(capa(p.d)) + '" alt=""></div><div class="pf-c"><div class="pf-l">' + (p.sobre || avatar(p.nome, p.d, 'g')) + (v ? '<span class="pf-v' + (p.voos ? ' on' : '') + '">' + v + '</span>' : '') + '</div><div class="pf-h"><div><div class="pf-n">' + esc(p.nome) + (p.adm ? ' <span class="pf-adm" title="Administrador do V-OPS"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="currentColor"/><path d="M8.3 12l2.7 2.7 4.9-5" fill="none" stroke="#5B2BA8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>ADM</span>' : '') + '</div><div class="sm">' + esc(p.email) + '</div></div>' + (p.canto || '') + '</div>' +
      (tags.length ? '<div class="pf-g">' + tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') + (p.extra || '') + (p.adm ? '<div class="pf-dev">Desenvolvido pela <a href="https://www.instagram.com/frostyvex/" target="_blank" rel="noopener noreferrer">@frostyvex</a></div>' : '') + '</div></div>';
  }
  var puro = { fotoOk: fotoOk, googleOk: googleOk, foto: foto, avatar: avatar, banner: banner, capa: capa, CAPAS: CAPAS, voosTxt: voosTxt };
  if (!root || !DOC) return puro;

  var CSS = '.pf-av{position:relative;flex:none;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;overflow:hidden;background:#5B2BA8;color:#fff;font-weight:700;font-size:18px;line-height:1}.pf-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.pf-av.p{width:28px;height:28px;font-size:14px}.pf-av.g{width:100px;height:100px;font-size:40px;border:4px solid var(--cd)}' +
    '.cd.pf-m{padding:0}.pf-m>h3{display:none}.pf-m .pf-i{padding:0 18px 18px}.pf-m #ct-perfil+button{margin:10px 18px 18px!important;width:calc(100% - 36px)!important}' +
    '.pf-capa{position:relative;aspect-ratio:900/260;background:#3B1785}.pf-capa>img{display:block;width:100%;height:100%;object-fit:cover}.pf-c{padding:0 18px 14px;overflow-wrap:anywhere}.pf-l{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:-50px;position:relative}.pf-n{font-size:24px;font-weight:800;line-height:1.2;letter-spacing:-.3px}' +
    '.pf-v{display:inline-flex;align-items:center;gap:8px;padding:6px 13px;border-radius:999px;font-size:14px;font-weight:700;background:var(--sf);border:1px solid var(--bd)}.pf-v.on::before{content:"";width:9px;height:9px;border-radius:50%;background:#1fae7a;box-shadow:0 0 0 3px rgba(31,174,122,.25)}' +
    '.pf-adm{display:inline-flex;align-items:center;gap:5px;vertical-align:3px;padding:4px 11px 4px 7px;border-radius:999px;background:linear-gradient(120deg,#4A1F98,#7C4DFF);color:#fff;font-size:14px;font-weight:800;letter-spacing:.5px;line-height:1.2;white-space:nowrap}.pf-adm svg{width:17px;height:17px}.pf-dev{margin-top:10px;font-size:14px;font-weight:600;color:var(--mu)}.pf-dev a{display:inline-block;padding:3px 0;font-weight:800;color:var(--p2)}[data-t=d] .pf-dev a{color:var(--li)}' +
    '.pf-g{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.pf-g span{padding:4px 12px;border-radius:999px;font-size:14px;font-weight:700;background:rgba(124,77,255,.14)}' +
    'button.pf-f{position:relative;flex:none;display:block;width:100px;height:100px;min-height:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none}.pf-f i{position:absolute;right:0;bottom:0;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--p2);color:#fff;border:3px solid var(--cd)}.pf-f i svg{width:16px;height:16px}' +
    '.pf-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px}.pf-h>div{min-width:0}button.pf-k{flex:none;min-height:42px;padding:6px 16px;border-radius:999px;font-size:15px;box-shadow:none}.pf-k svg.i{width:16px;height:16px}' +
    '@media(max-width:640px){.pf-av.g,button.pf-f{width:84px;height:84px}.pf-l{margin-top:-42px}}' +
    '.pf-b{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.pf-b button{flex:1 1 40%;min-height:44px;padding:6px 12px;font-size:15px;box-shadow:none}' +
    '.pf-q{position:relative;width:100%;overflow:hidden;border-radius:14px;background:#1b1236;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.pf-q:active{cursor:grabbing}.pf-q.r{max-width:min(320px,48vh);margin:0 auto}.pf-q img{position:absolute;max-width:none;pointer-events:none}.pf-q.r::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 999px rgba(15,8,35,.6),inset 0 0 0 2px #fff;pointer-events:none}.pf-z{display:flex;align-items:center;gap:12px;margin-top:12px}.pf-z input{flex:1;min-width:0;min-height:40px;margin:0;padding:0;border:0;background:none;accent-color:var(--p2)}' +
    '.pf-s{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:6px 0}.pf-s button{display:block;padding:0;height:54px;min-height:0;border-radius:12px;overflow:hidden;box-shadow:none;border:2px solid transparent}.pf-s img{display:block;width:100%;height:100%;object-fit:cover;object-position:68% 50%}.pf-s .on{outline:3px solid var(--p2);outline-offset:1px}[data-t=d] .pf-s .on{outline-color:var(--li)}.pf-e{padding-top:16px}.pf-e b{display:block;margin-top:12px}';
  function estilo() { if (!DOC.getElementById('pf-css')) { var s = DOC.createElement('style'); s.id = 'pf-css'; s.textContent = CSS; DOC.head.appendChild(s); } }

  /* ───────── a própria conta ───────── */
  var doc = null, lido = false, seq = 0, enviando = false, editando = false;
  function N() { return root.VOPSCloud; }
  function P() { return root.VOPSPreposto; }
  function u() { var s = N() && N().state && N().state(); return s && s.uid && s.user ? s.user : null; }
  function toast(t) { if (root.toast) root.toast(t); }
  function guardada() { try { var g = JSON.parse(root.localStorage.getItem(K) || 'null'), x = u(); return g && x && g.uid === x.uid ? fotoOk(g.foto) : ''; } catch (e) { return ''; } }
  function guarda(f) { try { var x = u(); if (f && x) root.localStorage.setItem(K, JSON.stringify({ uid: x.uid, foto: f })); else root.localStorage.removeItem(K); } catch (e) { /* sem espaço: só demora um pouco mais para aparecer */ } }
  function meu() { var x = u(); return { foto: lido ? fotoOk(doc && doc.foto) : guardada(), capa: String((doc && doc.capa) || ''), google: googleOk(x && x.photoURL) }; }
  function nome() { var x = u(); return (P() && P().daConta && P().daConta()) || (x && (x.displayName || String(x.email || '').split('@')[0])) || ''; }
  function cargo() { return P() && P().daConta && P().daConta() ? P().perfil().funcao : ''; }

  function entrou() {
    var eu = ++seq, n = N(); doc = null; lido = false; enviando = false; editando = false; estilo();
    if (!n || !n.perfil) return;
    var perfil = P() && P().syncCloud ? P().syncCloud() : Promise.resolve(), primeira = true;
    n.perfil.observar(function (d) {
      if (eu !== seq) return;
      doc = d; lido = true; guarda(fotoOk(d && d.foto)); pinta();
      /* Só na entrada: comparar a cada aviso faria dois aparelhos ficarem trocando o cargo um do outro. */
      if (primeira) { primeira = false; perfil.then(function () { if (eu === seq) atualiza(); }); }
    }, function () { /* regra da 4.74.0 ainda não publicada: segue com a foto do e-mail */ });
  }
  function saiu() { seq++; doc = null; lido = false; }
  /* Cargo e foto do e-mail acompanham a conta, para o administrador ver o perfil completo. */
  function atualiza() {
    if (!lido || !u() || enviando) return;
    var m = meu(), c = cargo();
    if (!doc || (doc.google || '') !== m.google || (doc.cargo || '') !== c) grava({}).catch(function () { /* tenta na próxima entrada */ });
  }
  function grava(o) { var m = meu(); return N().perfil.gravar(Object.assign({ foto: m.foto, capa: m.capa, google: m.google, cargo: cargo() }, o)); }
  /* Nome ou cargo mudou neste aparelho ou chegou de outro. */
  function mudou() { pinta(); atualiza(); }

  function abreImagem(file) {
    return new Promise(function (ok, erro) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); erro(new Error('imagem')); };
      im.onload = function () { if (im.naturalWidth && im.naturalHeight) ok(im); else im.onerror(); };
      im.src = url;
    });
  }
  /* A pessoa arrasta e dá zoom até ficar bom. Devolve o pedaço escolhido, em pixels da imagem, ou null se cancelar. */
  function ajusta(im, L, A, redonda) {
    return new Promise(function (ok) {
      var W = im.naturalWidth, H = im.naturalHeight, z = 1, cx = W / 2, cy = H / 2, dedos = {}, o = DOC.createElement('div');
      o.id = 'pf-corte'; o.className = 'vops-ov';
      o.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="Ajustar a imagem"><h3 style="margin:0">' + (redonda ? 'Ajustar a foto' : 'Ajustar a capa') + '</h3><p class="sm" style="margin:4px 0 10px">Arraste para mover. Para o zoom, use a barra ou dois dedos.</p><div class="pf-q' + (redonda ? ' r' : '') + '" tabindex="0" role="group" aria-label="Imagem: use as setas para mover" style="aspect-ratio:' + L + '/' + A + '"></div>' +
        '<label class="pf-z"><span class="sm">Zoom</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label><div class="pf-b"><button class="p" type="button">Usar assim</button><button type="button">Cancelar</button></div></div>';
      var q = o.querySelector('.pf-q'), barra = o.querySelector('input'), b = o.querySelectorAll('.pf-b button');
      im.alt = ''; im.draggable = false; q.appendChild(im); DOC.body.appendChild(o);
      function esc1() { return Math.max(q.clientWidth / W, q.clientHeight / H) * z; }   /* pixels da tela por pixel da imagem */
      function pinta1() {
        var s = esc1(), mw = q.clientWidth / 2 / s, mh = q.clientHeight / 2 / s;
        cx = Math.min(Math.max(cx, mw), W - mw); cy = Math.min(Math.max(cy, mh), H - mh);   /* nunca sobra borda vazia */
        im.style.width = W * s + 'px'; im.style.height = H * s + 'px'; im.style.left = (mw - cx) * s + 'px'; im.style.top = (mh - cy) * s + 'px';
      }
      function zoom(n) { z = Math.min(4, Math.max(1, n)); barra.value = z; pinta1(); }
      function lupa() { return q.getBoundingClientRect().width / q.offsetWidth || 1; }   /* letra maior do V-OPS muda a escala da tela */
      function dist() { var k = Object.keys(dedos); return k.length < 2 ? 0 : Math.hypot(dedos[k[0]].x - dedos[k[1]].x, dedos[k[0]].y - dedos[k[1]].y); }
      q.addEventListener('pointerdown', function (e) { dedos[e.pointerId] = { x: e.clientX, y: e.clientY }; try { q.setPointerCapture(e.pointerId); } catch (x) { /* segue sem captura */ } });
      q.addEventListener('pointermove', function (e) {
        var d = dedos[e.pointerId]; if (!d) return;
        var n = Object.keys(dedos).length, s = esc1() * lupa() * n, antes = dist();
        cx -= (e.clientX - d.x) / s; cy -= (e.clientY - d.y) / s; d.x = e.clientX; d.y = e.clientY;
        if (n > 1 && antes) zoom(z * dist() / antes); else pinta1();
      });
      ['pointerup', 'pointercancel'].forEach(function (t) { q.addEventListener(t, function (e) { delete dedos[e.pointerId]; }); });
      q.addEventListener('wheel', function (e) { e.preventDefault(); zoom(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
      q.addEventListener('keydown', function (e) { var v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!v) return; e.preventDefault(); cx += v[0] * 12 / esc1(); cy += v[1] * 12 / esc1(); pinta1(); });
      barra.addEventListener('input', function () { zoom(+barra.value); });
      root.addEventListener('resize', pinta1);
      function fim(r) { root.removeEventListener('resize', pinta1); o.remove(); ok(r); }
      b[0].addEventListener('click', function () { var s = esc1(), w = q.clientWidth / s, h = q.clientHeight / s; fim({ x: cx - w / 2, y: cy - h / 2, w: w, h: h }); });
      b[1].addEventListener('click', function () { fim(null); });
      pinta1(); q.focus({ preventScroll: true });
    });
  }
  /* Grava o pedaço escolhido e diminui a qualidade até caber. */
  function recorta(im, c, L, A, max) {
    var t = DOC.createElement('canvas'), x = t.getContext('2d'), q = 0.86, s;
    t.width = L; t.height = A; x.fillStyle = '#fff'; x.fillRect(0, 0, L, A); x.imageSmoothingQuality = 'high';
    x.drawImage(im, c.x, c.y, c.w, c.h, 0, 0, L, A);
    do { s = t.toDataURL('image/jpeg', q); q -= 0.12; } while (s.length > max && q > 0.1);
    if (!fotoOk(s, max)) throw new Error('imagem');
    return s;
  }
  function prepara(file, L, A, max) {
    return abreImagem(file).then(function (im) {
      return ajusta(im, L, A, L === A).then(function (c) { try { return c ? recorta(im, c, L, A, max) : null; } finally { URL.revokeObjectURL(im.src); } });
    });
  }
  /* o = { foto } ou { capa } */
  function envia(o, aviso) {
    if (root.navigator.onLine === false) { toast('Sem internet. Tente de novo quando ela voltar.'); return Promise.resolve(false); }
    var eu = seq, lento = new Promise(function (r, n) { setTimeout(function () { n(new Error('demora')); }, 15000); });
    enviando = true; pinta(true);
    return Promise.race([grava(o), lento]).then(function () { if (eu !== seq) return false; doc = Object.assign({}, doc, o); lido = true; if ('foto' in o) guarda(o.foto); toast(aviso); return true; }, function (e) {
      toast(e && e.message === 'demora' ? 'A internet está lenta. Confira daqui a pouco se a imagem mudou.' : e && e.code === 'permission-denied' ? 'A troca de foto e capa ainda não foi liberada pelo administrador.' : 'Não consegui salvar a imagem. Tente de novo.'); return false;
    }).then(function (r) { if (eu === seq) { enviando = false; pinta(true); } return r; });
  }
  function arquivo(fn) {
    if (enviando) return;
    var i = DOC.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.addEventListener('change', function () { var f = i.files && i.files[0]; if (f) fn(f); });
    i.click();
  }
  function ruim() { toast('Não consegui abrir essa imagem. Escolha outra, em JPG ou PNG.'); return false; }
  function escolher() { arquivo(function (f) { prepara(f, LADO, LADO, MAX).then(function (s) { return s && envia({ foto: s }, 'Foto salva.'); }, ruim); }); }
  function escolherCapa() { arquivo(function (f) { prepara(f, CAPA_L, CAPA_A, CAPA_MAX).then(function (s) { return s && envia({ capa: s }, 'Capa salva.'); }, ruim); }); }
  function tirar() { if (!enviando) return envia({ foto: '' }, meu().google ? 'Voltou a foto do e-mail.' : 'Foto retirada.'); }
  function usarCapa(k) { if (!enviando && CAPAS[k]) return envia({ capa: k }, 'Capa salva.'); }
  function hoje() { try { return root.VOPSDashboard.usoHoje().length; } catch (e) { return null; } }

  function miolo() {
    var x = u(); if (!x) return '';
    var m = meu(), p = P() ? P().perfil() : {}, E = root.VOPSEmpresas, v = E && E.vinculo(), eq = v ? E.nomes(v) : [], nm = nome(), off = enviando ? ' disabled' : '', lapis = '<svg class="i" aria-hidden="true"><use href="#i-pencil"/></svg>';
    var topo = banner({ nome: nm, email: x.email || '', adm: !!(N().isAdmin && N().isAdmin()), tags: [cargo(), (v && v.nome) || p.empresa].concat(eq), d: m, voos: hoje(),
      canto: editando ? '' : '<button class="pf-k" onclick="VOPSPerfil.editar(true)">' + lapis + 'Editar perfil</button>',
      sobre: '<button class="pf-f" aria-label="Trocar a foto" title="Trocar a foto" onclick="VOPSPerfil.escolher()"' + off + '>' + avatar(nm, m, 'g') + '<i aria-hidden="true">' + lapis + '</i></button>' });
    if (!editando) return topo;
    var propria = fotoOk(m.capa, CAPA_MAX), atual = propria ? '' : CAPAS[m.capa] ? m.capa : PADRAO;
    return topo + '<div class="pf-i"><div class="sm" role="status">' + (enviando ? 'Salvando a imagem…' : 'Foto e capa salvam na hora. Tamanho indicado: capa ' + CAPA_L + ' x ' + CAPA_A + ' pixels (deitada), foto 512 x 512 (quadrada). Se for diferente, você ajusta antes de salvar.') + '</div><div class="pf-b"><button onclick="VOPSPerfil.escolher()"' + off + '>Trocar foto</button>' + (m.foto ? '<button onclick="VOPSPerfil.tirar()"' + off + '>' + (m.google ? 'Usar a foto do e-mail' : 'Tirar foto') + '</button>' : '') + '<button onclick="VOPSPerfil.escolherCapa()"' + off + '>Capa com imagem minha</button></div>' +
      '<div class="pf-s" role="group" aria-label="Capas prontas">' + Object.keys(CAPAS).map(function (k) { return '<button title="' + CAPAS[k][0] + '" aria-label="Capa ' + CAPAS[k][0] + '" aria-pressed="' + (k === atual) + '"' + (k === atual ? ' class="on"' : '') + off + ' onclick="VOPSPerfil.usarCapa(\'' + k + '\')"><img src="' + esc(desenho(k)) + '" alt=""></button>'; }).join('') + '</div>' +
      '<label class="sm" for="pf-nome">Nome e sobrenome (vai para o formulário do Teams e as planilhas)</label><input id="pf-nome" maxlength="80" autocomplete="name" autocapitalize="words" value="' + esc(nm) + '"><label class="sm" for="pf-cargo">Cargo</label><input id="pf-cargo" maxlength="40" placeholder="Ex.: Preposto" value="' + esc(p.funcao) + '"><p id="pf-erro" class="sm" role="alert"></p><div class="pf-b"><button class="p" onclick="VOPSPerfil.salvar()">Salvar</button><button onclick="VOPSPerfil.voltar()">Voltar</button></div></div>';
  }
  function cartao() { estilo(); editando = false; return '<div id="pf-meu">' + miolo() + '</div>'; }
  /* Com o formulário aberto, só redesenha quando a própria pessoa troca foto ou capa, e devolve o que ela já digitou. */
  function pinta(eu) {
    var e = DOC.getElementById('pf-meu'), campos = ['pf-nome', 'pf-cargo'], val = editando && campos.map(function (i) { var c = DOC.getElementById(i); return c ? c.value : null; });
    if (e && (!val || val[0] == null || eu === true)) { e.innerHTML = miolo(); if (val && val[0] != null) campos.forEach(function (i, k) { DOC.getElementById(i).value = val[k]; }); }
    try { if (N() && N().pintaChip) N().pintaChip(); } catch (x) { /* topo ainda não montado */ }
  }
  function editar(sim) { editando = !!sim; var e = DOC.getElementById('pf-meu'); if (e) e.innerHTML = miolo(); var i = DOC.getElementById('pf-nome'); if (i) i.focus(); }
  function salvar() {
    var p = P(), r = p.set(DOC.getElementById('pf-nome').value, Object.assign(p.perfil(), { funcao: DOC.getElementById('pf-cargo').value }));
    if (!r.ok) { DOC.getElementById('pf-erro').textContent = r.error; return false; }
    editar(false); mudou(); toast('Perfil salvo.'); return true;
  }
  estilo();
  return Object.assign(puro, { entrou: entrou, saiu: saiu, mudou: mudou, pinta: pinta, meu: meu, nome: nome, cartao: cartao, escolher: escolher, escolherCapa: escolherCapa, usarCapa: usarCapa, tirar: tirar, editar: editar, voltar: function () { editar(false); }, salvar: salvar, estilo: estilo });
});
