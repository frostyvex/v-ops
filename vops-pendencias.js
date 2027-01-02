/* V-OPS 4.80.0 · Pendências no sininho: o que a pessoa precisa arrumar antes de trabalhar (script desatualizado, versão nova, nuvem, senha),
   cada uma com um botão que leva ao lugar certo. A regra (montar) é pura; quem desenha o sininho é o AG21, no index.html. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSPendencias = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, K_FORA = 'vops_pend_fora', K_VISTO = 'vops_pend_visto', K_DITO = 'vops_pend_dito';
  var AST = 'assistant/vops-assistant.user.js', PTB = 'assistant/vops-painel-petrobras.user.js';

  function novo(a, b) {
    var x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
    for (var i = 0; i < 3; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
    return false;
  }
  /* e = o que se sabe agora. Campo vazio quer dizer "não sei", e o que não se sabe nunca vira aviso. */
  function montar(e) {
    var L = [], add = function (id, t, x, b, ir) { L.push({ id: id, t: t, x: x, b: b, ir: ir }); };
    var depois = e.iphone ? ' Na página que abrir, toque no ícone de extensões do Safari, em Userscripts, e confirme.' : '';
    if (e.app && e.appPub && novo(e.appPub, e.app)) add('app-' + e.appPub, 'Tem versão nova do V-OPS', 'Você está na ' + e.app + '. A ' + e.appPub + ' já saiu.', 'Atualizar', 'recarregar');
    if (e.vdrops) {
      if (e.ast && e.astPub && novo(e.astPub, e.ast)) add('ast-' + e.astPub, 'Script do V-Drops desatualizado', 'O seu é o ' + e.ast + ', já saiu o ' + e.astPub + '. Sem ele em dia, o V-Drops não preenche o formulário do Teams. É só desta vez: depois ele se atualiza sozinho.' + depois, 'Atualizar', AST);
      else if (!e.ast && e.pronto && e.astVisto) add('ast-parou', 'Script do V-Drops parou de responder', 'Ele já funcionou neste navegador, mas agora não está ativo.', 'Ver como arrumar', '#ast-st');
      else if (!e.ast && e.pronto && e.aceita) add('ast-falta', 'Script do V-Drops não instalado', 'É ele que preenche o formulário do Teams para você neste navegador.', 'Instalar', '#ast-st');
    }
    if (e.ptb && e.ptbPub && novo(e.ptbPub, e.ptb)) add('ptb-' + e.ptbPub, 'Script da Petrobras desatualizado', 'O seu é o ' + e.ptb + ', já saiu o ' + e.ptbPub + '.' + depois, 'Atualizar', PTB);
    else if (!e.ptb && e.pronto && e.ptbVisto) add('ptb-parou', 'Script da Petrobras parou de responder', 'O script do painel já funcionou neste navegador, mas agora não está ativo.', 'Ver como arrumar', 'petro');
    if (e.correio) add('correio', 'Manifestos do e-mail parados', 'O webmail da empresa pediu para entrar de novo. Entre na conta, neste navegador, para voltar a receber.', 'Ver', '#eml-st');
    if (e.cota) add('cota', 'Nuvem em pausa até o limite grátis voltar', e.cota, 'Abrir a conta', '#vops-cfg');
    else if (e.nuvem) add('nuvem', 'Seus dados não estão subindo para a nuvem', 'Continuam salvos neste aparelho. ' + e.nuvem, 'Abrir a conta', '#vops-cfg');
    if (e.chave) add('chave', 'Senha da planilha da equipe incorreta', 'O cadastro da equipe não está atualizando neste aparelho.', 'Trocar a senha', '#sy');
    if (e.adm && e.regras) add('regras-' + e.regras, 'Falta publicar as regras do Firebase', 'A ' + e.regras + ' ainda não está no ar.', 'Ver como publicar', '#vops-regras-cfg');
    if (e.adm && e.avisos) add('avisos-' + e.avisos, 'Falta atualizar o script do Google', e.avisos === 'instalar' ? 'O script novo está lá, mas falta executar a função "instalar".' : 'Sem a versão nova, os avisos não chegam com o V-OPS fechado.', 'Ver como fazer', '#ofv-sit');
    if (e.adm && e.offvoos) add('offvoos', 'Offvoos automático falhando', e.offvoos, 'Conferir o link', '#ofv-sit');
    if (e.adm && e.erros && e.erros.length) add('erros-' + e.erros.slice().sort().join('_'), e.erros.length === 1 ? 'Erro novo no V-OPS' : e.erros.length + ' erros novos no V-OPS', 'Aconteceu hoje com alguém que usa o app. A tela diz onde, por quê e o que veio antes.', 'Ver', 'erros');
    return L;
  }
  /* X esconde até amanhã. "Não instalado" é opcional para a pessoa: some de vez. */
  function visiveis(L, fora, dia) { return L.filter(function (p) { var f = fora[p.id]; return !(f && (f === dia || p.id === 'ast-falta')); }); }
  var puro = { novo: novo, montar: montar, visiveis: visiveis };
  if (!root || !DOC) return puro;

  function jget(k) { try { var v = JSON.parse(root.localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function jset(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function tenta(f) { try { return f(); } catch (e) { return ''; } }
  var pub = {}, em = 0, lendo = null, inicio = Date.now(), errNuvem = 0, lista = [], clicou = {};

  function ver(u, re) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 8000);
    return root.fetch(u, { cache: 'no-cache', signal: c.signal }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (x) { return (x.match(re) || [])[1] || ''; }, function () { return ''; }).then(function (v) { clearTimeout(t); return v; });
  }
  /* Três leituras pequenas do próprio site: ao abrir, ao voltar para o app e de tempos em tempos. Nunca mais de uma vez a cada 10 minutos. */
  function publicadas() {
    if (lendo || Date.now() - em < 6e5 || root.navigator.onLine === false) return lendo || Promise.resolve();
    em = Date.now(); var US = /@version\s+([\d.]+)/;
    lendo = Promise.all([ver('versao.js?confere=1', /VOPS_VERSAO='([\d.]+)'/), ver(AST, US), ver(PTB, US)]).then(function (v) {
      if (v[0]) pub.app = v[0]; if (v[1]) pub.ast = v[1]; if (v[2]) pub.ptb = v[2]; if (!v[0]) em = Date.now() - 54e4; lendo = null;
      /* Script com casca se atualiza aqui mesmo, sem aviso; só vira pendência se não conseguir. */
      var I = root.VOPSInstalar, e = estado(), L = [];
      if (e.ast && e.astPub && novo(e.astPub, e.ast)) L.push(I.renova('vdrops', e.astPub));
      if (e.ptb && e.ptbPub && novo(e.ptbPub, e.ptb)) L.push(I.renova('petrobras', e.ptbPub));
      return Promise.all(L);
    });
    return lendo;
  }
  function estado() {
    var ua = root.navigator.userAgent, ip = /iPhone|iPad|iPod/i.test(ua) || /Macintosh/i.test(ua) && root.navigator.maxTouchPoints > 1, an = /Android/i.test(ua), ff = /Firefox\//i.test(ua);
    var solto = ip && root.navigator.standalone === true;   /* ícone da tela de início do iPhone: o Safari não roda scripts ali */
    var ast = tenta(function () { return JSON.parse(DOC.getElementById('vops-assistant-bridge-v1').getAttribute('data-vops-userscript-ready')).version; }) || '';
    var ptb = tenta(function () { return DOC.getElementById('vops-painel-ptbr').getAttribute('data-script'); }) || '', vi = jget(K_VISTO);
    if (ast && !vi.ast || ptb && !vi.ptb) { if (ast) vi.ast = 1; if (ptb) vi.ptb = 1; jset(K_VISTO, vi); }
    ast = root.VOPSInstalar.versao('vdrops', ast); ptb = root.VOPSInstalar.versao('petrobras', ptb);
    var C = root.VOPSCloud, s = tenta(function () { return C.state(); }) || {}, adm = tenta(function () { return C.isAdmin(); }) === true;
    /* Falha rápida se resolve sozinha: só avisa depois de 1 minuto seguido. */
    if (s.uid && s.status === 'err' && root.navigator.onLine !== false) errNuvem = errNuvem || Date.now(); else if (s.status !== 'sync') errNuvem = 0;
    return {
      app: String(root.VOPS_VERSAO || ''), appPub: pub.app, ast: ast, astPub: pub.ast, ptb: ptb, ptbPub: pub.ptb, iphone: ip,
      pronto: !solto && Date.now() - inicio > 8000, aceita: !ip && (!an || ff), astVisto: vi.ast, ptbVisto: vi.ptb,
      vdrops: tenta(function () { return root.VOPSEmpresas.usaVDrops(); }) !== false,
      correio: tenta(function () { return root.VOPSCorreio.fora(); }) === true,
      cota: s.uid && tenta(function () { return C.cotaMsg(); }) || '',
      nuvem: errNuvem && Date.now() - errNuvem > 6e4 ? String(s.msg || 'Falha na sincronização.') : '',
      chave: tenta(function () { return /incorreta/.test(syncTxt); }) === true, /* eslint-disable-line no-undef */
      adm: adm, regras: adm && tenta(function () { return root.VOPSContas.regrasVelhas(); }), avisos: adm && tenta(function () { return root.VOPSAvisos.scriptVelho(); }), erros: adm && tenta(function () { return root.VOPSContas.errosNovos(); }) || [], offvoos: adm && tenta(function () { return root.VOPSDashboard.offvoosRuim(); })
    };
  }
  /* Recalcula; se mudou, atualiza o número do sininho e avisa uma vez por dia o que é novo. */
  function confere() {
    var antes = JSON.stringify(lista); lista = visiveis(montar(estado()), jget(K_FORA), hoje());
    if (JSON.stringify(lista) === antes) { fala(); return lista; }
    if (root.VOPSSininho) root.VOPSSininho();
    fala(); return lista;
  }
  /* Esta mensagem é a menos urgente: se outra estiver na tela, espera ela sair. */
  var vez = 0;
  function fala() {
    clearTimeout(vez);
    var d = jget(K_DITO), h = hoje(), n = lista.filter(function (p) { return d[p.id] !== h; }), t = DOC.getElementById('toast');
    if (!n.length || !root.toast || DOC.hidden || DOC.documentElement.hasAttribute('data-vops-gate')) return;
    if (t && +t.style.opacity) { vez = setTimeout(fala, 1000); return; }
    var nd = {}; lista.forEach(function (p) { nd[p.id] = h; }); jset(K_DITO, nd);
    root.toast(n.length === 1 ? n[0].t + '. Toque no sininho.' : 'Há ' + n.length + ' coisas para arrumar. Toque no sininho.');
  }
  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function html() {
    if (!lista.length) return '';
    return '<h3 class="pd-t">Para arrumar</h3>' + lista.map(function (p) {
      var us = /\.user\.js$/.test(p.ir), i = "'" + esc(p.id) + "'", ja = us && clicou[p.id];
      return '<div class="cd pd" style="margin:8px 0"><div><b>' + esc(p.t) + '</b><div class="sm">' + esc(p.x) + '</div></div><div class="ag-row">' +
        (ja ? '<button class="p ag-go" onclick="VOPSPendencias.ir(' + i + ',1)">Já atualizei</button>' : '<button class="p ag-go" onclick="VOPSPendencias.ir(' + i + ')">' + esc(p.b) + '</button>') +
        '<button class="ag-x" aria-label="Esconder: ' + esc(p.t) + '" title="Esconder" onclick="VOPSPendencias.esconder(' + i + ')"><svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button></div></div>';
    }).join('');
  }
  function recarregar() { if (typeof root.vopsRecarregar === 'function') root.vopsRecarregar(); else root.location.reload(); }
  function ir(id, ja) {
    var p = lista.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    if (ja || p.ir === 'recarregar') return recarregar();
    if (/\.user\.js$/.test(p.ir)) { root.VOPSInstalar.abrir(p.ir); clicou[id] = 1; if (root.VOPSSininho) root.VOPSSininho(); return; }
    root.closeSheet();
    if (p.ir === 'petro') return root.VOPSDashboard.instalarPainel();
    if (p.ir === 'erros') return root.VOPSContas.abrirErros();
    root.nav('cfg');
    setTimeout(function () {
      var e = DOC.querySelector(p.ir), s = e && e.closest('details.cfg-s'); if (!e) return;
      if (s) s.open = true; (e.closest('.cd') || e).scrollIntoView({ block: 'center' });
    }, 150);
  }
  function esconder(id) {
    var f = jget(K_FORA), h = hoje(); Object.keys(f).forEach(function (k) { if (f[k] !== h && k !== 'ast-falta') delete f[k]; });
    f[id] = h; jset(K_FORA, f); confere();
    if (root.toast) root.toast(id === 'ast-falta' ? 'Escondido. Para instalar depois, vá em Configurações, Conexões.' : 'Escondido até amanhã.');
  }
  /* Versão nova no ar: atualiza sozinho quando ninguém está usando (3 min sem mexer, ou 1 min fora da tela) e sem janela aberta.
     Uma tentativa por versão a cada 30 min, para nunca ficar recarregando sem parar. */
  var mexeu = Date.now(), saiu = 0, K_AUTO = 'vops_auto';
  function ocupado() {
    return [].some.call(DOC.querySelectorAll('#vsheet:not([hidden]),[data-fora],#v-drops-modal,#v-drops-paste-modal,.vod-ov,#vops-diag-panel,#vops-cf,#vops-mig,#vops-imp-prev,html[data-vops-gate] body'), function (e) { return e.getClientRects().length > 0; });
  }
  function podeJa(t) { return DOC.hidden ? saiu && t - saiu > 6e4 : t - mexeu > 18e4; }
  function autoAtualiza() {
    var v = pub.app, t = Date.now(), ja = {};
    if (!v || !novo(v, String(root.VOPS_VERSAO || '')) || root.navigator.onLine === false || !podeJa(t) || ocupado()) return false;
    try { ja = JSON.parse(root.sessionStorage.getItem(K_AUTO)) || {}; } catch (e) {}
    if (ja.v === v && t - ja.t < 18e5) return false;
    try { root.sessionStorage.setItem(K_AUTO, JSON.stringify({ v: v, t: t })); } catch (e) { return false; }
    recarregar(); return true;
  }
  function volta() { if (!DOC.hidden) publicadas().then(confere); }
  function liga() {
    publicadas().then(confere);
    setTimeout(confere, 9000);                         /* os scripts do navegador já tiveram tempo de responder */
    ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach(function (n) { DOC.addEventListener(n, function () { mexeu = Date.now(); }, { capture: true, passive: true }); });
    DOC.addEventListener('visibilitychange', function () { saiu = DOC.hidden ? Date.now() : 0; });
    if (DOC.hidden) saiu = Date.now();
    setInterval(function () { publicadas().then(autoAtualiza); if (DOC.hidden) return; volta(); tenta(function () { root.VOPSContas.confereRegras(); }); tenta(function () { root.VOPSContas.confereErros(); }); }, 30000);
    DOC.addEventListener('visibilitychange', volta);
  }
  if (DOC.readyState === 'complete') liga(); else root.addEventListener('load', liga);
  puro.confere = confere; puro.html = html; puro.ir = ir; puro.esconder = esconder; puro.lista = function () { return lista.slice(); };
  return puro;
});
