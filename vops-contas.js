/* V-OPS 4.42.0 · Contas (só administradores): quem já entrou, quem está online, castigo, banimento e etiqueta de mensalidade.
   Aqui fica só a tela. Quem barra a conta são as regras do Firestore; a sessão fica em vops-cloud.js. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSContas = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, ONLINE_MS = 300000, DIA_VENC = 10, AVISO_DIAS = 3;
  var d0 = null, fim = null, dono = '', semRegra = false, relogio = null;

  function p2(n) { return String(n).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function data(s) { var a = String(s).split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function curta(s, ano) { var a = String(s).split('-'); return a[2] + '/' + a[1] + (ano ? '/' + a[0] : ''); }
  function hora(ms) { var d = new Date(ms); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' às ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }

  /* Paga vale até a véspera do vencimento (dia 9). Renovar antes de vencer soma um mês; depois, vai para o mês seguinte. */
  function proximo(m, agora) {
    var hoje = iso(agora), base = m && m.tipo === 'pago' && m.ate >= hoje ? data(m.ate) : agora;
    return iso(new Date(base.getFullYear(), base.getMonth() + 1, DIA_VENC - 1));
  }
  function etiqueta(m, agora) {
    if (!m) return { k: 'nada', t: 'Sem etiqueta' };
    if (m.tipo === 'isento') return { k: 'ok', t: 'Isento' };
    if (m.tipo !== 'pago' || !/^\d{4}-\d{2}-\d{2}$/.test(m.ate || '')) return { k: 'ruim', t: 'Não paga' };
    var hoje = iso(agora), dias = Math.round((data(m.ate) - data(hoje)) / 86400000);
    if (dias < 0) return { k: 'ruim', t: 'Vencida desde ' + curta(m.ate) };
    return dias <= AVISO_DIAS ? { k: 'perto', t: dias ? 'Vence logo: paga até ' + curta(m.ate) : 'Paga só até hoje' } : { k: 'ok', t: 'Paga até ' + curta(m.ate) };
  }
  function visto(ms, agora) {
    if (!ms) return 'nunca';
    var m = Math.floor((agora - ms) / 60000);
    return m < 60 ? 'há ' + Math.max(m, 1) + ' min' : m < 1440 ? 'há ' + Math.floor(m / 60) + ' h' : 'em ' + hora(ms);
  }
  /* Junta as coleções em uma lista pronta para a tela: online primeiro, depois quem foi visto por último. */
  function montar(o, ctx) {
    var c = o.contas || {}, agora = ctx.agora;
    return Object.keys(c).map(function (uid) {
      var x = c[uid] || {}, a = (o.acesso || {})[uid], email = String(x.email || ''), adm = !!ctx.principal(email) || Object.prototype.hasOwnProperty.call(o.admins || {}, email.toLowerCase());
      var bl = adm ? '' : a && a.estado === 'banido' ? 'banido' : a && a.estado === 'castigo' && a.ate > agora ? 'castigo' : !a && o.aprovar ? 'espera' : '';
      return { uid: uid, email: email, equipe: Object.prototype.hasOwnProperty.call(o.equipe || {}, email), nome: String(x.nome || '') || email.split('@')[0], adm: adm, eu: uid === ctx.eu, bloqueio: bl, ate: bl === 'castigo' ? a.ate : 0,
        online: !bl && x.on !== false && agora - (x.visto || 0) < ONLINE_MS, visto: x.visto || 0, criado: x.criado || 0, mens: (o.mensalidade || {})[uid] || null, et: adm ? null : etiqueta((o.mensalidade || {})[uid], new Date(agora)) };
    }).sort(function (a, b) { return (b.online - a.online) || (b.visto - a.visto); });
  }
  if (!root || !DOC) return { proximo: proximo, etiqueta: etiqueta, montar: montar, visto: visto, liga: function () {}, pinta: function () {} };

  /* ───────── dados ───────── */
  function C() { return root.VOPSCloud && root.VOPSCloud.contas; }
  function admin() { return !!(C() && root.VOPSCloud.isAdmin()); }
  function liga() {
    var eu = admin() ? C().eu() : '';
    if (eu === dono) return;
    if (fim) fim();
    clearInterval(relogio); fim = null; d0 = null; semRegra = false; dono = eu;
    if (eu) {
      fim = C().observar(function (o) { d0 = o; semRegra = false; pinta(); }, function () { semRegra = true; pinta(); });
      relogio = setInterval(function () { if (DOC.visibilityState !== 'hidden') pinta(); }, 30000);
    }
    pinta();
  }
  function lista() { return d0 && d0.contas ? montar(d0, { agora: Date.now(), eu: C().eu(), principal: C().principal }) : []; }
  function acha(uid) { return lista().filter(function (x) { return x.uid === uid; })[0]; }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function resumo(L) {
    var on = L.filter(function (x) { return x.online; }).length, v = L.filter(function (x) { return x.et && x.et.k === 'ruim' && !x.bloqueio; }).length, e = L.filter(function (x) { return x.bloqueio === 'espera'; }).length;
    return { on: on, venc: v, espera: e, t: [on + ' online', v ? pl(v, 'mensalidade vencida', 'mensalidades vencidas') : '', e ? e + ' esperando você' : ''].filter(Boolean).join(' · ') };
  }

  /* ───────── desenho ───────── */
  var CSS = '.ct-side{margin-top:10px;padding-top:12px;border-top:1px solid var(--bd)}.ct-side .ni{min-height:48px}.ct-side .ni small{display:block;font-size:13px;font-weight:600;opacity:.85}.ct-side .ni span{text-align:left}' +
    '.ct-mini{display:flex;align-items:center;gap:9px;padding:4px 16px;font-size:15px;min-width:0}.ct-mini span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-mini.off{color:var(--mu)}' +
    '.ct-d{width:10px;height:10px;border-radius:50%;flex:none;background:var(--mu);opacity:.55}.ct-d.on{background:#1fae7a;opacity:1;box-shadow:0 0 0 3px rgba(31,174,122,.22)}' +
    '.ct{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 16px;align-items:center}.ct h3{margin:0;font-size:18px;display:flex;align-items:center;gap:9px;min-width:0}.ct h3 span{overflow:hidden;text-overflow:ellipsis}.ct .sm{overflow-wrap:anywhere}' +
    '.ct-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ct-t{font-size:14px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--sf)}.ct-t.ok{border-color:#1fae7a}.ct-t.perto{border-color:#d98a00;background:rgba(245,158,11,.16)}.ct-t.ruim{border-color:#d43a4a;background:rgba(212,58,74,.14)}' +
    '.ct-b{display:flex;max-width:430px;gap:8px;flex-wrap:wrap;justify-content:flex-end}.ct-perigo{background:#b3263a!important;color:#fff!important;border-color:transparent!important}@media(max-width:640px){.ct{grid-template-columns:minmax(0,1fr)}.ct-b{justify-content:stretch}.ct-b button{flex:1 1 130px}}';
  function estilo() { if (!DOC.getElementById('ct-css')) { var s = DOC.createElement('style'); s.id = 'ct-css'; s.textContent = CSS; DOC.head.appendChild(s); } }
  function put(id, h) { var e = DOC.getElementById(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
  function ponto(x) { return '<i class="ct-d' + (x.online ? ' on' : '') + '" aria-hidden="true"></i>'; }
  function botaoMenu(r) { return '<button class="ni" data-n="contas" onclick="nav(\'contas\')"><svg class="i" aria-hidden="true" focusable="false"><use href="#i-user"/></svg><span>Contas<small>' + esc(r.t) + '</small></span></button>'; }
  function pinta() {
    if (!DOC.body) return;
    estilo();
    var ok = admin(), L = ok ? lista() : [], r = resumo(L);
    put('vsn-contas', ok ? '<div class="ct-side">' + botaoMenu(r) + L.filter(function (x) { return !x.bloqueio; }).slice(0, 6).map(function (x) {
      return '<div class="ct-mini' + (x.online ? '' : ' off') + '" title="' + esc(x.email) + '">' + ponto(x) + '<span>' + esc(x.nome) + (x.online ? '' : ' · ' + esc(visto(x.visto, Date.now()))) + '</span></div>';
    }).join('') + '</div>' : '');
    put('vsh-contas', ok ? botaoMenu(r) : '');
    put('vops-contas-cfg', cartao());
    if (DOC.getElementById('ct-tela')) put('ct-tela', ok ? tela(L, r) : '<div class="cd">Só o administrador vê esta tela.</div>');
  }
  function cartao() { return admin() ? '<div class="cd"><b>Contas</b><p class="sm" style="margin-top:6px">Quem já entrou, quem está online, bloqueio e mensalidade. Agora: ' + esc(resumo(lista()).t) + '.</p><button class="p" onclick="nav(\'contas\')">Abrir contas</button></div>' : ''; }
  function linha(x) {
    var tags = [], b = '';
    if (x.eu) tags.push(['', 'Você']);
    if (x.adm) tags.push(['', 'Administrador']);
    if (x.equipe) tags.push(['', 'Equipe']);
    if (x.bloqueio === 'banido') tags.push(['ruim', 'Banida']);
    if (x.bloqueio === 'castigo') tags.push(['ruim', 'Castigo até ' + hora(x.ate)]);
    if (x.bloqueio === 'espera') tags.push(['perto', 'Esperando você liberar']);
    if (x.et) tags.push([x.et.k, (x.et.k === 'nada' || x.et.t === 'Isento' ? 'Mensalidade: ' : '') + x.et.t]);
    var u = "'" + esc(x.uid) + "'";
    b = '<button onclick="VOPSContas.equipe(' + u + ')">' + (x.equipe ? 'Tirar da equipe' : 'Pôr na equipe') + '</button>';
    if (!x.adm) {
      b += '<button onclick="VOPSContas.mensalidade(' + u + ')">Mensalidade</button>' +
        (x.bloqueio ? '<button class="p" onclick="VOPSContas.liberar(' + u + ')">' + (x.bloqueio === 'espera' ? 'Liberar' : 'Desbloquear') + '</button>' : '') +
        (x.bloqueio === 'banido' ? '' : '<button' + (x.et.k === 'ruim' && !x.bloqueio ? ' class="ct-perigo"' : '') + ' onclick="VOPSContas.bloquear(' + u + ')">' + (x.bloqueio === 'castigo' ? 'Mudar castigo' : 'Bloquear') + '</button>');
    }
    return '<div class="cd ct"><div><h3>' + ponto(x) + '<span>' + esc(x.nome) + '</span></h3><div class="sm">' + esc(x.email) + '</div><div class="sm">' + (x.online ? '<b>Online agora</b>' : 'Visto ' + esc(visto(x.visto, Date.now()))) + (x.criado ? ' · na lista desde ' + esc(hora(x.criado).slice(0, 5)) : '') + '</div><div class="ct-tags">' + tags.map(function (t) { return '<span class="ct-t ' + t[0] + '">' + esc(t[1]) + '</span>'; }).join('') + '</div></div><div class="ct-b">' + b + '</div></div>';
  }
  function tela(L, r) {
    if (semRegra) return '<div class="cd w">Falta publicar as regras novas no console do Firebase. Até lá, esta lista fica vazia e nada é bloqueado.</div>';
    if (!d0 || !d0.contas) return '<div class="cd">Carregando contas…</div>';
    return '<p class="sm">' + esc(pl(L.length, 'conta', 'contas') + ' · ' + r.t) + '</p>' + L.map(linha).join('') +
      '<div class="cd"><b>Conta nova só entra se você liberar</b><p class="sm" style="margin-top:6px">' + (d0.aprovar ? '<b>Ligado.</b> Quem entrar pela primeira vez espera nesta lista até você liberar.' : '<b>Desligado.</b> Qualquer pessoa com o link entra, e você bloqueia depois.') +
      ' Uma conta aparece aqui quando abre o V-OPS 4.42.0 ou mais novo.</p><button class="p" onclick="VOPSContas.aprovar(' + !d0.aprovar + ')">' + (d0.aprovar ? 'Desligar' : 'Ligar') + '</button></div>';
  }
  function abrir() { root.scr('contas', '<h2>Contas</h2><div id="ct-tela"></div>'); pinta(); }

  /* ───────── ações ───────── */
  function toast(t) { if (root.toast) root.toast(t); }
  function fecha() { var e = DOC.getElementById('ct-modal'); if (e) e.remove(); }
  function modal(titulo, h) {
    fecha(); var o = DOC.createElement('div'); o.id = 'ct-modal'; o.className = 'vops-ov';
    o.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="' + esc(titulo) + '"><h3 style="margin-top:0">' + esc(titulo) + '</h3>' + h + '<button style="width:100%;margin-top:14px" onclick="VOPSContas.fecha()">Cancelar</button></div>';
    o.addEventListener('click', function (e) { if (e.target === o) fecha(); }); DOC.body.appendChild(o);
  }
  function faz(pr, t) { return pr.then(function () { fecha(); toast(t); }, function () { toast('Não salvei. Confira a internet e se as regras do Firebase estão publicadas.'); }); }
  function bloquear(uid) {
    var x = acha(uid); if (!x || x.adm || x.eu) return;
    var u = "'" + esc(uid) + "'";
    modal('Bloquear ' + x.nome, '<p class="sm">' + esc(x.email) + '</p><b>Castigo</b><p class="sm">Volta sozinho quando o tempo acabar.</p><label class="sm" for="ct-h">Quantas horas (de 1 a 720)</label><input id="ct-h" type="number" inputmode="numeric" min="1" max="720" step="1" value="24"><div class="row" style="margin-top:8px;flex-wrap:wrap">' +
      [[1, '1 h'], [6, '6 h'], [24, '1 dia'], [72, '3 dias'], [168, '7 dias']].map(function (h) { return '<button onclick="document.getElementById(\'ct-h\').value=' + h[0] + '">' + h[1] + '</button>'; }).join('') +
      '</div><button class="p" style="width:100%;margin-top:10px" onclick="VOPSContas.castigar(' + u + ')">Dar castigo</button><div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--bd)"><b>Banir</b><p class="sm">Fica de fora até você desbloquear.</p><button class="ct-perigo" style="width:100%" onclick="VOPSContas.banir(' + u + ')">Banir conta</button></div>');
  }
  function castigar(uid) {
    var h = Number(DOC.getElementById('ct-h').value);
    if (!(h >= 1 && h <= 720) || h % 1) { toast('Escreva um número de 1 a 720 horas.'); return; }
    return faz(C().castigar(uid, h), 'Castigo de ' + pl(h, 'hora', 'horas') + ' aplicado.');
  }
  function mensalidade(uid) {
    var x = acha(uid); if (!x) return;
    var u = "'" + esc(uid) + "'", ate = proximo(x.mens, new Date());
    modal('Mensalidade de ' + x.nome, '<p class="sm">Agora: <b>' + esc(x.et.t) + '</b>. O vencimento é todo dia ' + DIA_VENC + '. A etiqueta só avisa: quem bloqueia é você.</p>' +
      '<button class="p" style="width:100%" onclick="VOPSContas.marcar(' + u + ',\'pago\',\'' + ate + '\')">Pagou: vale até ' + curta(ate, 1) + '</button>' +
      '<button style="width:100%;margin-top:8px" onclick="VOPSContas.marcar(' + u + ',\'isento\')">Isento, não paga mensalidade</button>' +
      '<button style="width:100%;margin-top:8px" onclick="VOPSContas.marcar(' + u + ',\'aberto\')">Não pagou</button>');
  }
  function equipe(uid) {
    var x = acha(uid); if (!x) return;
    modal((x.equipe ? 'Tirar da equipe: ' : 'Pôr na equipe: ') + x.nome, '<p class="sm">' + esc(x.email) + '</p><p class="sm">' + (x.equipe ? 'A pessoa continua entrando no V-OPS, mas deixa de receber o que é compartilhado. O que já está salvo no aparelho dela não some.' : 'Quem é da equipe vê e edita o <b>cadastro compartilhado de passageiros</b> (nome, empresa, cargo, telefone e final do documento) e recebe as listas e a programação do Offvoos, se estiver ligada.') + '</p><button class="' + (x.equipe ? 'ct-perigo' : 'p') + '" style="width:100%" onclick="VOPSContas.poeEquipe(\'' + esc(uid) + '\',' + !x.equipe + ')">' + (x.equipe ? 'Tirar da equipe' : 'Pôr na equipe') + '</button>');
  }
  function poeEquipe(uid, sim) { var x = acha(uid); if (x) return faz(C().equipe(x.email, sim), sim ? 'Agora é da equipe.' : 'Saiu da equipe.'); }
  function aprovar(sim) {
    var falta = sim ? Object.keys(d0.contas).filter(function (u) { return !d0.acesso[u]; }) : [];   /* quem já está na lista continua entrando */
    return faz(Promise.all(falta.map(function (u) { return C().liberar(u); })).then(function () { return C().aprovar(sim); }), sim ? 'Ligado. Quem já estava na lista continua entrando.' : 'Desligado. Contas novas entram direto.');
  }
  return { proximo: proximo, etiqueta: etiqueta, montar: montar, visto: visto, liga: liga, pinta: pinta, abrir: abrir, cartao: cartao, fecha: fecha, bloquear: bloquear, castigar: castigar, mensalidade: mensalidade, aprovar: aprovar, equipe: equipe, poeEquipe: poeEquipe,
    banir: function (u) { return faz(C().banir(u), 'Conta banida.'); }, liberar: function (u) { return faz(C().liberar(u), 'Conta liberada.'); },
    marcar: function (u, t, ate) { return faz(C().mensalidade(u, t, ate), t === 'pago' ? 'Paga até ' + curta(ate, 1) + '.' : 'Etiqueta salva.'); } };
});
