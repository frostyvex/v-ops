/* V-OPS 4.43.0 · Contas (só administradores): quem já entrou, quem está online, castigo, banimento e etiqueta de mensalidade, empresa, uso e erros.
   Aqui fica só a tela. Quem barra a conta são as regras do Firestore; a sessão fica em vops-cloud.js. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOPSContas = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var DOC = root && root.document, ONLINE_MS = 720000, DIA_VENC = 10, AVISO_DIAS = 3;
  var U = root && root.VOPSUso, SUGESTOES = ['ASA Brasil', 'MMS', 'Locatrans'];
  var aba = 'contas', filtro = '', pessoa = '', periodo = 'hoje', uso = null, semUso = false, fimUso = null, desdeUso = 6, astPub = '';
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
  /* Empresa vira um código sem acento nem maiúscula: "Asa Brasil" e "ASA BRASIL" são a mesma. A mensalidade dela fica em emp-{código}. */
  function slug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  function empresas(L, mens, agora) {
    var E = {};
    L.forEach(function (x) { if (!x.empresa) return; var s = slug(x.empresa), e = E[s] || (E[s] = { slug: s, nome: x.empresa, n: 0, on: 0, pagas: 0, mens: (mens || {})['emp-' + s] || null }); e.n++; if (x.online) e.on++; if (x.porEmp) e.pagas++; });
    return Object.keys(E).map(function (k) { E[k].et = E[k].pagas ? etiqueta(E[k].mens, new Date(agora)) : null; return E[k]; }).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
  }
  /* Junta as coleções em uma lista pronta para a tela: online primeiro, depois quem foi visto por último. */
  function montar(o, ctx) {
    var c = o.contas || {}, agora = ctx.agora;
    return Object.keys(c).map(function (uid) {
      var x = c[uid] || {}, pf = (o.perfis || {})[uid] || null, a = (o.acesso || {})[uid], email = String(x.email || ''), adm = !!ctx.principal(email) || Object.prototype.hasOwnProperty.call(o.admins || {}, email.toLowerCase());
      var bl = adm ? '' : a && a.estado === 'banido' ? 'banido' : a && a.estado === 'castigo' && a.ate > agora ? 'castigo' : !a && o.aprovar ? 'espera' : '';
      var q = (o.etiquetas || {})[uid] || {}, vi = (o.vinculos || {})[uid] || null, emp = String(q.empresa || (vi && vi.nome) || ''), eqd = (o.equipe || {})[email], porEmp = !adm && q.paga === 'empresa' && !!slug(emp), mens = (o.mensalidade || {})[porEmp ? 'emp-' + slug(emp) : uid] || null;
      return { uid: uid, perfil: pf, cargo: String((pf && pf.cargo) || ''), vinc: vi, escolheu: vi && q.empresa && slug(vi.nome) !== slug(q.empresa) ? String(vi.nome || '') : '', equipeEmp: eqd ? String(eqd.emp || 'locatrans') : '', empresa: slug(emp) ? emp : '', porEmp: porEmp, email: email, equipe: Object.prototype.hasOwnProperty.call(o.equipe || {}, email), nome: String(x.nome || '') || email.split('@')[0], adm: adm, eu: uid === ctx.eu, bloqueio: bl, ate: bl === 'castigo' ? a.ate : 0,
        online: !bl && x.on !== false && agora - (x.visto || 0) < ONLINE_MS, visto: x.visto || 0, criado: x.criado || 0, mens: mens, et: adm ? null : etiqueta(mens, new Date(agora)) };
    }).sort(function (a, b) { return (b.online - a.online) || (b.visto - a.visto); });
  }
  if (!root || !DOC) return { proximo: proximo, etiqueta: etiqueta, montar: montar, slug: slug, empresas: empresas, visto: visto, liga: function () {}, pinta: function () {} };

  /* ───────── dados ───────── */
  function C() { return root.VOPSCloud && root.VOPSCloud.contas; }
  function admin() { return !!(C() && root.VOPSCloud.isAdmin()); }
  function liga() {
    var eu = admin() ? C().eu() : '';
    if (eu === dono) return;
    if (fim) fim();
    if (fimUso) fimUso();
    clearInterval(relogio); fimUso = null; uso = null; semUso = false; fim = null; d0 = null; semRegra = false; dono = eu;
    if (eu) {
      fim = C().observar(function (o) { d0 = o; semRegra = false; pinta(); }, function () { semRegra = true; pinta(); });
      relogio = setInterval(function () { if (DOC.visibilityState !== 'hidden') pinta(); }, 30000);
    }
    pinta();
  }
  function lista() { return d0 && d0.contas ? montar(d0, { agora: Date.now(), eu: C().eu(), principal: C().principal }) : []; }
  function acha(uid) { return lista().filter(function (x) { return x.uid === uid; })[0]; }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function emps(L) { return empresas(L, d0 && d0.mensalidade, Date.now()); }
  function resumo(L) {
    var on = L.filter(function (x) { return x.online; }).length, v = L.filter(function (x) { return x.et && x.et.k === 'ruim' && !x.bloqueio && !x.porEmp; }).length + emps(L).filter(function (x) { return x.et && x.et.k === 'ruim'; }).length, e = L.filter(function (x) { return x.bloqueio === 'espera'; }).length;
    return { on: on, venc: v, espera: e, t: [on + ' online', v ? pl(v, 'mensalidade vencida', 'mensalidades vencidas') : '', e ? e + ' esperando você' : ''].filter(Boolean).join(' · ') };
  }

  /* ───────── desenho ───────── */
  var CSS = '.ct-side{margin-top:10px;padding-top:12px;border-top:1px solid var(--bd)}.ct-side .ni{min-height:48px}.ct-side .ni small{display:block;font-size:13px;font-weight:600;opacity:.85}.ct-side .ni span{text-align:left}' +
    'button.ct-mini{display:flex;width:100%;justify-content:flex-start;text-align:left;min-height:40px;border:0;background:none;box-shadow:none;font-weight:500;align-items:center;gap:9px;padding:4px 14px;font-size:15px;min-width:0}.ct-av{position:relative;flex:none;display:inline-flex}.ct h3 .ct-av{overflow:visible}.ct-av .ct-d{position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border:2px solid var(--cd);opacity:1;box-shadow:none}button.ct-abre{justify-content:flex-start;text-align:left;width:100%;min-height:44px;padding:0;border:0;background:none;box-shadow:none;gap:12px;font-size:18px;font-weight:700}.ct-abre>span:last-child{overflow:hidden;text-overflow:ellipsis;text-decoration:underline;text-decoration-color:var(--bd);text-underline-offset:4px}.ct-lin{display:grid;grid-template-columns:118px minmax(0,1fr);gap:4px 10px;align-items:center;padding:7px 0;border-top:1px solid var(--bd)}.ct-lin:first-child{border-top:0}.ct-lin>div{display:flex;flex-wrap:wrap;gap:6px}button.ct-t{min-height:40px;padding:5px 14px;box-shadow:none;gap:8px;font-size:15px;text-align:left}button.ct-t svg.i{width:15px;height:15px;opacity:.75}.ct-mini span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-mini.off{color:var(--mu)}' +
    '.ct-d{width:10px;height:10px;border-radius:50%;flex:none;background:var(--mu);opacity:.55}.ct-d.on{background:#1fae7a;opacity:1;box-shadow:0 0 0 3px rgba(31,174,122,.22)}' +
    '.ct{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 16px;align-items:center}.ct h3{margin:0;font-size:18px;display:flex;align-items:center;gap:9px;min-width:0}.ct h3 span{overflow:hidden;text-overflow:ellipsis}.ct .sm{overflow-wrap:anywhere}' +
    '.ct-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ct-t{font-size:14px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--sf)}.ct-t.ok{border-color:#1fae7a}.ct-t.perto{border-color:#d98a00;background:rgba(245,158,11,.16)}.ct-t.ruim{border-color:#d43a4a;background:rgba(212,58,74,.14)}' +
    '.ct-t.emp{border-color:#7c4dff;background:rgba(124,77,255,.16)}.ct-abas{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.ct-abas button{flex:1 1 90px;max-width:200px}.ct-emp{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:10px 0;border-top:1px solid var(--bd)}.ct-emp:first-of-type{border-top:0}.ct-emp>div:first-child{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}' +
    '.ct-h{margin:0;font-size:18px;display:flex;align-items:center;gap:9px}.ct-bar{display:grid;grid-template-columns:minmax(96px,170px) minmax(40px,1fr) auto;gap:10px;align-items:center;margin-top:8px}.ct-bar i{height:12px;border-radius:6px;background:var(--bd);overflow:hidden}.ct-bar i b{display:block;height:100%;background:#7c4dff;border-radius:6px}.ct-voos{margin:10px 0}.ct-voo{display:flex;flex-wrap:wrap;gap:4px 12px;padding:7px 0;border-top:1px solid var(--bd)}.ct-msg{overflow-wrap:anywhere}.ct-quem{padding:8px 0;border-top:1px solid var(--bd);overflow-wrap:anywhere}.ct details{margin-top:8px}summary{cursor:pointer}' +
    'details.cd>.ct-erro{padding:12px 0;border-top:1px solid var(--bd)}.ct-erro>.sm{margin-top:4px;overflow-wrap:anywhere}.ct-erro>details{margin-top:8px}.ct-b{display:flex;max-width:430px;gap:8px;flex-wrap:wrap;justify-content:flex-end}.ct-perigo{background:#b3263a!important;color:#fff!important;border-color:transparent!important}@media(max-width:640px){.ct{grid-template-columns:minmax(0,1fr)}.ct-b{justify-content:stretch}.ct-b button{flex:1 1 130px}}';
  function estilo() { if (!DOC.getElementById('ct-css')) { var s = DOC.createElement('style'); s.id = 'ct-css'; s.textContent = CSS; DOC.head.appendChild(s); } }
  function put(id, h) { var e = DOC.getElementById(id); if (!e || e._h === h) return;
    var ch = function (d) { if (/\bcd\b/.test(d.className)) return d.querySelector('summary').textContent.replace(/\s*\(\d+\)$/, ''); var m = d.parentNode.querySelector('.ct-msg'); return m ? m.textContent : ''; }, ab = [].map.call(e.querySelectorAll('details[open]'), ch);   /* o que estava aberto continua aberto */
    e._h = h; e.innerHTML = h; [].forEach.call(e.querySelectorAll('details'), function (d) { if (ab.indexOf(ch(d)) >= 0) d.open = true; });
  }
  function ponto(x) { return '<i class="ct-d' + (x.online ? ' on' : '') + '" aria-hidden="true"></i>'; }
  function rosto(x, t) { return '<span class="ct-av">' + (root.VOPSPerfil ? root.VOPSPerfil.avatar(x.nome, x.perfil, t) : '') + ponto(x) + '</span>'; }
  function botaoMenu(r) { return '<button class="ni" data-n="contas" onclick="nav(\'contas\')"><svg class="i" aria-hidden="true" focusable="false"><use href="#i-user"/></svg><span>Contas<small>' + esc(r.t) + '</small></span></button>'; }
  function pinta() {
    if (!DOC.body) return;
    estilo();
    var ok = admin(), L = ok ? lista() : [], r = resumo(L);
    put('vsn-contas', ok ? '<div class="ct-side">' + botaoMenu(r) + L.filter(function (x) { return !x.bloqueio; }).slice(0, 6).map(function (x) {
      return '<button class="ct-mini' + (x.online ? '' : ' off') + '" title="' + esc(x.email) + '" onclick="VOPSContas.perfil(\'' + esc(x.uid) + '\')">' + rosto(x, 'p') + '<span>' + esc(x.nome) + (x.online ? '' : ' · ' + esc(visto(x.visto, Date.now()))) + '</span></button>';
    }).join('') + '</div>' : '');
    put('vsh-contas', ok ? botaoMenu(r) : '');
    put('vops-contas-cfg', cartao());
    put('vops-regras-cfg', ok ? cartaoRegras() : '');
    if (voltar && DOC.getElementById('ct-perfil')) put('ct-perfil', perfilHTML(L.filter(function (x) { return x.uid === voltar; })[0]));
    if (DOC.getElementById('ct-tela')) put('ct-tela', ok ? tela(L, r) : '<div class="cd">Só o administrador vê esta tela.</div>');
  }
  function cartao() { return admin() ? '<div class="cd"><b>Contas</b><p class="sm" style="margin-top:6px">Quem já entrou, quem está online, bloqueio, mensalidade, empresa, uso e erros. Agora: ' + esc(resumo(lista()).t) + '.</p><button class="p" onclick="nav(\'contas\')">Abrir contas</button></div>' : ''; }
  /* Código da empresa na lista do primeiro acesso; fora da lista, o do próprio nome. */
  function naLista(n) { return root.VOPSEmpresas ? root.VOPSEmpresas.lista().filter(function (e) { return slug(e.nome) === slug(n) || e.id === slug(n); })[0] : null; }
  function idEmp(n) { var e = naLista(n); return e ? e.id : slug(n); }
  function nomeEmp(id) { var e = root.VOPSEmpresas && root.VOPSEmpresas.acha(id); return e ? e.nome : id; }
  function linha(x) {
    var tags = [], b = '';
    if (x.eu) tags.push(['', 'Você']);
    if (x.adm) tags.push(['', 'Administrador']);
    if (x.empresa) tags.push(['emp', x.empresa]);
    var EM = root.VOPSEmpresas, idE = idEmp(x.empresa);
    if (EM && x.vinc && !x.escolheu) EM.nomes(x.vinc).forEach(function (n) { tags.push(['', 'Atende ' + n]); });
    if (x.escolheu) tags.push(['perto', 'Escolheu: ' + x.escolheu]);
    if (x.equipe) tags.push(x.empresa && idE !== x.equipeEmp ? ['ruim', 'Vê o cadastro da ' + nomeEmp(x.equipeEmp)] : ['', 'Equipe']);
    if (x.bloqueio === 'banido') tags.push(['ruim', 'Banida']);
    if (x.bloqueio === 'castigo') tags.push(['ruim', 'Castigo até ' + hora(x.ate)]);
    if (x.bloqueio === 'espera') tags.push(['perto', 'Esperando você liberar']);
    if (x.et) tags.push([x.et.k, (x.et.k === 'nada' || x.et.t === 'Isento' ? 'Mensalidade: ' : '') + x.et.t + (x.porEmp ? ' (a empresa paga)' : '')]);
    var u = "'" + esc(x.uid) + "'";
    b = '<button onclick="VOPSContas.equipe(' + u + ')">' + (x.equipe ? 'Tirar da equipe' : 'Pôr na equipe') + '</button><button onclick="VOPSContas.empresa(' + u + ')">Empresa</button><button onclick="VOPSContas.verUso(' + u + ')">Ver uso</button>';
    if (!x.adm) {
      b += '<button onclick="VOPSContas.mensalidade(' + u + ')">Mensalidade</button>' +
        (x.bloqueio ? '<button class="p" onclick="VOPSContas.liberar(' + u + ')">' + (x.bloqueio === 'espera' ? 'Liberar' : 'Desbloquear') + '</button>' : '') +
        (x.bloqueio === 'banido' ? '' : '<button' + (x.et.k === 'ruim' && !x.bloqueio ? ' class="ct-perigo"' : '') + ' onclick="VOPSContas.bloquear(' + u + ')">' + (x.bloqueio === 'castigo' ? 'Mudar castigo' : 'Bloquear') + '</button>');
    }
    return '<div class="cd ct"><div><h3><button class="ct-abre" title="Abrir o perfil" onclick="VOPSContas.perfil(' + u + ')">' + rosto(x, '') + '<span>' + esc(x.nome) + '</span></button></h3><div class="sm">' + esc((x.cargo ? x.cargo + ' · ' : '') + x.email) + '</div><div class="sm">' + (x.online ? '<b>Online agora</b>' : 'Visto ' + esc(visto(x.visto, Date.now()))) + (x.criado ? ' · na lista desde ' + esc(hora(x.criado).slice(0, 5)) : '') + '</div><div class="ct-tags">' + tags.map(function (t) { return '<span class="ct-t ' + t[0] + '">' + esc(t[1]) + '</span>'; }).join('') + '</div></div><div class="ct-b">' + b + '</div></div>';
  }
  function tela(L, r) {
    if (semRegra) return '<div class="cd w">Falta publicar as regras novas no console do Firebase. Até lá, esta lista fica vazia e nada é bloqueado.</div>';
    if (!d0 || !d0.contas) return '<div class="cd">Carregando contas…</div>';
    var ab = '<div class="ct-abas" role="group" aria-label="Partes da tela">' + [['contas', 'Contas'], ['empresas', 'Empresas'], ['uso', 'Uso'], ['erros', 'Erros']].map(function (a) { return '<button' + (aba === a[0] ? ' class="p" aria-pressed="true"' : ' aria-pressed="false"') + ' onclick="VOPSContas.aba(\'' + a[0] + '\')">' + a[1] + '</button>'; }).join('') + '</div>';
    if (aba === 'empresas') return ab + (root.VOPSEmpresas ? root.VOPSEmpresas.telaAdmin() : '');
    if (aba === 'uso') return ab + telaUso(L);
    if (aba === 'erros') return ab + telaErros(L);
    var E = emps(L); if (filtro && !E.some(function (e) { return e.slug === filtro; })) filtro = '';
    var V = filtro ? L.filter(function (x) { return slug(x.empresa) === filtro; }) : L;
    return ab + (d0.semEtiquetas ? '<div class="cd w">Para usar as etiquetas de empresa, falta publicar as regras da 4.43.0 no console do Firebase.</div>' : '') +
      (E.length ? '<div class="cd"><b>Empresas</b>' + E.map(function (e) {
        return '<div class="ct-emp"><div><b>' + esc(e.nome) + '</b><div class="sm">' + esc(pl(e.n, 'pessoa', 'pessoas') + ' · ' + e.on + ' online' + (e.pagas ? ' · paga por ' + e.pagas : ' · cada pessoa paga a sua')) + '</div></div>' + (e.et ? '<span class="ct-t ' + e.et.k + '">' + esc((e.et.k === 'nada' || e.et.t === 'Isento' ? 'Mensalidade: ' : '') + e.et.t) + '</span>' : '') +
          '<div class="ct-b"><button onclick="VOPSContas.filtrar(\'' + (filtro === e.slug ? '' : e.slug) + '\')">' + (filtro === e.slug ? 'Ver todas' : 'Ver só esta') + '</button>' + (e.pagas ? '<button onclick="VOPSContas.mensEmpresa(\'' + e.slug + '\')">Mensalidade</button>' : '') + '</div></div>';
      }).join('') + '</div>' : '') +
      '<p class="sm">' + esc(filtro ? pl(V.length, 'conta', 'contas') + ' de ' + V[0].empresa : pl(L.length, 'conta', 'contas') + ' · ' + r.t) + '</p>' + V.map(linha).join('') +
      '<div class="cd"><b>Conta nova só entra se você liberar</b><p class="sm" style="margin-top:6px">' + (d0.aprovar ? '<b>Ligado.</b> Quem entrar pela primeira vez espera nesta lista até você liberar.' : '<b>Desligado.</b> Qualquer pessoa com o link entra, e você bloqueia depois.') +
      ' Uma conta aparece aqui quando abre o V-OPS 4.42.0 ou mais novo.</p><button class="p" onclick="VOPSContas.aprovar(' + !d0.aprovar + ')">' + (d0.aprovar ? 'Desligar' : 'Ligar') + '</button></div>';
  }
  /* ── uso e erros (dados de vops-uso.js) ── */
  function diaMenos(n) { var d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n)); }
  function ligaUso() {
    if (periodo === 'mes' && desdeUso < 29) { desdeUso = 29; if (fimUso) { fimUso(); fimUso = null; uso = null; } }   /* só lê o mês inteiro quando alguém pede */
    if (fimUso || !admin() || !C().observarUso) return;
    semUso = false;
    fimUso = C().observarUso(diaMenos(desdeUso), function (v) { uso = v; semUso = false; pinta(); }, function () { semUso = true; if (fimUso) { var f = fimUso; fimUso = null; try { f(); } catch (e) { /* já encerrado */ } } pinta(); });
    C().limparUso(diaMenos(30)).catch(function () { /* tenta na próxima vez */ });
    if (!astPub) root.fetch('assistant/vops-assistant.user.js', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { astPub = (t.match(/@version\s+([\d.]+)/) || [])[1] || ''; pinta(); }, function () { /* sem a versão publicada, mostra só a instalada */ });
  }
  function docs(uid) {
    var de = periodo === 'mes' ? diaMenos(29) : periodo === 'semana' ? diaMenos(6) : periodo === 'ontem' ? diaMenos(1) : diaMenos(0), ate = periodo === 'ontem' ? de : diaMenos(0);
    return Object.keys(uso || {}).map(function (k) { return uso[k]; }).filter(function (x) { return x && x.uid && x.dia >= de && x.dia <= ate && (!uid || x.uid === uid); });
  }
  function longo() { return periodo === 'semana' || periodo === 'mes'; }
  function gente(L) { var g = {}; L.forEach(function (x) { g[x.uid] = { nome: x.nome, empresa: x.empresa }; }); return g; }
  function semDados() {
    if (semUso) return '<div class="cd w">Falta publicar as regras da 4.43.0 no console do Firebase. Até lá, nada é enviado nem aparece aqui.</div>';
    return uso ? '' : '<div class="cd">Carregando…</div>';
  }
  function barraPeriodo() { return '<div class="ct-abas" role="group" aria-label="Período">' + [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['semana', '7 dias'], ['mes', '30 dias']].map(function (a) { return '<button' + (periodo === a[0] ? ' class="p" aria-pressed="true"' : ' aria-pressed="false"') + ' onclick="VOPSContas.periodo(\'' + a[0] + '\')">' + a[1] + '</button>'; }).join('') + '</div>'; }
  function barras(T) { var m = T.length ? T[0].n : 1; return T.map(function (t) { return '<div class="ct-bar"><span>' + esc(t.t) + '</span><i aria-hidden="true"><b style="width:' + Math.max(3, Math.round(t.n / m * 100)) + '%"></b></i><span class="sm">' + esc(pl(t.n, 'vez', 'vezes') + (pessoa ? '' : ' · ' + pl(t.pessoas, 'pessoa', 'pessoas'))) + '</span></div>'; }).join(''); }
  /* Total e média por aparelho em cada dia de uso, para comparar iPhone, Android e computador. */
  function cartaoSync(D) {
    var Y = U.sincronia(D);
    return '<div class="cd" id="ct-sync"><b>Salvar e sincronizar</b>' + (Y.length ? Y.map(function (y) {
      return '<details' + (y.ruim ? ' open' : '') + '><summary>' + esc(y.tipo) + ' · ' + esc(pl(y.aparelhos, 'aparelho', 'aparelhos')) + ' · ' + esc(y.ruim ? pl(y.ruim, 'possível perda', 'possíveis perdas') : 'nenhuma perda registrada') + '</summary>' + y.linhas.map(function (l) { return '<div class="sm" style="margin-top:4px">' + esc(l.t) + ': <b>' + l.n + '</b> (média ' + esc(l.media) + ' por dia)</div>'; }).join('') + '</details>';
    }).join('') : '<p class="sm">Nada neste período.</p>') + '</div>';
  }
  function telaUso(L) {
    var s = semDados(); if (s) return s;
    var D = docs(pessoa), alvo = pessoa ? L.filter(function (x) { return x.uid === pessoa; }) : L, T = U.telasUsadas(D);
    return (pessoa ? '<div class="row"><button onclick="VOPSContas.verUso(\'\')">← Todas as pessoas</button></div>' : '') + barraPeriodo() +
      '<div class="cd"><b>Telas mais abertas</b>' + (T.length ? barras(T) : '<p class="sm">Nada neste período.</p>') + '</div>' + cartaoSync(D) + alvo.map(function (x) {
        var d = D.filter(function (y) { return y.uid === x.uid; }).sort(function (a, b) { return (b.ult || 0) - (a.ult || 0); }), n = d.reduce(function (t, y) { return t + (Array.isArray(y.erros) ? y.erros : []).reduce(function (q, e) { return q + (Number(e && e.n) || 0); }, 0); }, 0), dias = {}, ap = {};
        if (!d.length) return pessoa ? '<div class="cd"><b>' + esc(x.nome) + '</b><p class="sm">Nada neste período. A pessoa precisa abrir o V-OPS 4.43.0 ou mais novo.</p></div>' : '';
        d.forEach(function (y) { (dias[y.dia] = dias[y.dia] || []).push(y); ap[y.dev] = ap[y.dev] || y; });
        return '<div class="cd"><h3 class="ct-h">' + ponto(x) + '<span>' + esc(x.nome) + '</span></h3><div class="sm">' + esc([x.empresa || (d[0].emp ? 'no perfil: ' + d[0].emp : 'sem empresa'), d[0].base ? 'vendo ' + d[0].base : '', d[0].ult ? 'mexeu por último às ' + U.hm(d[0].ult) + (longo() ? ' de ' + curta(d[0].dia) : '') : '', n ? pl(n, 'erro', 'erros') : 'sem erros'].filter(Boolean).join(' · ')) + '</div>' +
          Object.keys(dias).sort().reverse().map(function (k) {
            var v = U.voosDe(dias[k]); if (!v.length) return longo() ? '' : '<p class="sm">Nenhum voo assumido.</p>';
            return '<div class="ct-voos"><b>' + (longo() ? 'Voos de ' + curta(k) : 'Voos assumidos') + '</b>' + v.map(function (f) { return '<div class="ct-voo"><b>' + esc(f.etd || '--:--') + '</b><span>' + esc([f.un, f.ac, f.num].filter(Boolean).join(' · ')) + '</span><span class="sm">' + esc(f.sit + (f.ida || f.ret ? ' · ' + f.ida + ' ida, ' + f.ret + ' retorno' : ' · sem manifesto')) + '</span></div>'; }).join('') + '</div>';
          }).join('') +
          (pessoa ? '' : '<p class="sm">Usou: ' + esc(U.telasUsadas(d).slice(0, 5).map(function (t) { return t.t + ' (' + t.n + ')'; }).join(', ') || 'só abriu o app') + '</p>') +
          Object.keys(ap).map(function (k) { var y = ap[k]; return '<div class="sm">' + esc([y.apar, y.so, y.nav, U.appTxt(y.versao, root.VOPS_VERSAO), U.astTxt(y.ast, astPub)].join(' · ')) + '</div>'; }).join('') + '</div>';
      }).join('');
  }
  function telaErros(L) {
    var s = semDados(); if (s) return s;
    var G = U.grupos(docs(), gente(L)), tot = G.reduce(function (n, g) { return n + g.n; }, 0);
    vistos(G);
    var ab = G.filter(function (g) { return !g.parou; }), ruins = ab.filter(function (g) { return !/^(internet|normal)$/.test(g.k); }), calmos = ab.filter(function (g) { return /^(internet|normal)$/.test(g.k); }), velhos = G.filter(function (g) { return g.parou; });
    var bloco = function (t, x, l) { return l.length ? '<details class="cd"><summary><b>' + esc(t) + ' (' + l.length + ')</b></summary><p class="sm" style="margin-top:6px">' + esc(x) + '</p>' + l.slice(0, 60).map(function (g) { return umErro(g); }).join('') + '</details>' : ''; };
    return barraPeriodo() + '<div class="cd"><b>' + esc(!G.length ? 'Nenhum erro neste período' : ruins.length ? pl(ruins.length, 'erro para ver', 'erros para ver') : 'Nada para consertar neste período') + '</b><p class="sm" style="margin-top:6px">' + (G.length ? 'No total, ' + pl(G.length, 'registro diferente', 'registros diferentes') + ', ' + pl(tot, 'vez', 'vezes') + '. ' : '') + 'Chegam sozinhos a cada 15 minutos, enquanto a pessoa usa o app. O TXT leva tudo, com o nome da conta e sem dados de passageiros.</p><div class="row"><button class="p" onclick="VOPSContas.baixarErros()">Baixar TXT</button><button onclick="VOPSContas.copiarErros()">Copiar</button></div></div>' +
      ruins.slice(0, 60).map(function (g) { return umErro(g, true); }).join('') +
      bloco('Internet e reconexão', 'Conexão que caiu e voltou. Só importa se vier de muita gente na mesma hora.', calmos) +
      bloco('Não voltaram depois da atualização', 'O aparelho já usou uma versão mais nova e o erro não apareceu de novo.', velhos);
  }
  function umErro(g, solto) {
    return '<div class="' + (solto ? 'cd ct-erro' : 'ct-erro') + '"><b class="ct-msg">' + esc(g.m || g.a) + '</b><div class="sm">' + esc([g.cod, g.a, g.d].filter(Boolean).join(' · ')) + '</div><div class="sm"><b>Por quê:</b> ' + esc(g.porque) + '</div><div class="sm"><b>O que fazer:</b> ' + esc(g.fazer) + '</div><div class="ct-tags"><span class="ct-t' + (g.k === 'defeito' ? ' ruim' : '') + '">' + esc(g.tipo) + '</span><span class="ct-t">' + esc(pl(g.n, 'vez', 'vezes')) + '</span><span class="ct-t">' + esc(pl(g.pessoas, 'pessoa', 'pessoas')) + '</span></div><details><summary>Quem, quando, aparelho e passos antes do erro</summary>' + g.quem.slice(0, 40).map(function (q) {
      return '<div class="ct-quem"><b>' + esc(q.nome + (q.empresa ? ' (' + q.empresa + ')' : '')) + '</b><div class="sm">' + esc([pl(q.n, 'vez', 'vezes'), curta(q.dia) + (q.de ? ' ' + U.hm(q.de) + (U.hm(q.ate) !== U.hm(q.de) ? ' a ' + U.hm(q.ate) : '') : ''), q.tela].join(' · ')) + '</div><div class="sm">' + esc([q.apar, q.so, q.nav, U.appTxt(q.versao, root.VOPS_VERSAO), U.astTxt(q.ast, astPub)].join(' · ')) + '</div>' + U.linhasDe(q).map(function (l) { return '<div class="sm" style="overflow-wrap:anywhere">' + esc(l) + '</div>'; }).join('') + '</div>';
    }).join('') + '</details></div>';
  }
  /* Erro novo no sininho do administrador: uma leitura dos resumos de hoje por hora, no máximo, e nunca com o limite do Firebase estourado. */
  var K_ERR = 'vops_err_adm', lendoErr = false;
  function jErr() { try { var v = JSON.parse(root.localStorage.getItem(K_ERR)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function gErr(v) { try { root.localStorage.setItem(K_ERR, JSON.stringify(v)); } catch (e) { /* sem espaço: avisa de novo depois */ } }
  function graves(G) { return G.filter(function (g) { return g.k === 'defeito' && !g.parou; }).map(function (g) { return g.cod; }); }
  function vistos(G) { var v = jErr(), a = graves(G); v.visto = a.concat((v.visto || []).filter(function (c) { return a.indexOf(c) < 0; })).slice(0, 200); v.novos = (v.novos || []).filter(function (c) { return v.visto.indexOf(c) < 0; }); gErr(v); }
  function confereErros() {
    var v = jErr(), t = Date.now(), fim = null, ja = false; if (!U || lendoErr || !admin() || !C().observarUso || t - (v.at || 0) < 3600000 || root.VOPSCloud.cotaMsg && root.VOPSCloud.cotaMsg()) return;
    lendoErr = true; v.at = t; gErr(v);
    var sai = function () { ja = true; lendoErr = false; if (fim) { try { fim(); } catch (e) { /* já encerrado */ } fim = null; } };
    fim = C().observarUso(diaMenos(0), function (o) {
      if (ja) return; var w = jErr(), G = U.grupos(Object.keys(o || {}).map(function (k) { return o[k]; }).filter(function (x) { return x && x.uid && x.dia === diaMenos(0); }), {});
      w.novos = graves(G).filter(function (c) { return (w.visto || []).indexOf(c) < 0; }).slice(0, 20); gErr(w); sai();
    }, sai);
    if (ja && fim) { try { fim(); } catch (e) { /* já encerrado */ } fim = null; }
  }
  function errosNovos() { return admin() ? (jErr().novos || []) : []; }
  function abrirErros() { periodo = 'hoje'; aba = 'erros'; pessoa = ''; root.nav('contas'); }
  function textoErros() { return U.relatorio(docs(), gente(lista()), { periodo: longo() ? 'de ' + curta(diaMenos(periodo === 'mes' ? 29 : 6), 1) + ' a ' + curta(diaMenos(0), 1) : curta(diaMenos(periodo === 'ontem' ? 1 : 0), 1), agora: Date.now(), app: String(root.VOPS_VERSAO || ''), ast: astPub }); }
  function baixarErros() {
    if (!uso) return; var a = DOC.createElement('a'), url = URL.createObjectURL(new Blob(['\ufeff' + textoErros().replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' }));
    a.href = url; a.download = 'v-ops-erros-' + diaMenos(periodo === 'ontem' ? 1 : 0) + (periodo === 'mes' ? '-30-dias' : longo() ? '-7-dias' : '') + '.txt'; DOC.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 5000); toast('TXT baixado.');
  }
  function copiarErros() { if (uso) return root.navigator.clipboard.writeText(textoErros()).then(function () { toast('Copiado.'); }, function () { toast('O navegador não deixou copiar. Use Baixar TXT.'); }); }
  function mudaAba(a) { aba = a; pessoa = ''; if (a === 'uso' || a === 'erros') ligaUso(); pinta(); }
  function verUso(uid) { aba = 'uso'; pessoa = uid || ''; ligaUso(); pinta(); root.scrollTo(0, 0); }

  function abrir() { if (aba === 'uso' || aba === 'erros') ligaUso(); root.scr('contas', '<h2>Contas</h2><div id="ct-tela"></div>'); pinta(); }

  /* ── versão das regras do Firebase ──
     As regras publicadas só deixam ler /regras/{a própria versão}: 404 = é esta que está no ar; 403 = é outra. Não precisa de conta. */
  var rg = { s: '', nova: '', texto: '', at: 0 };
  var K_RG = 'vops_regras_ok';   /* { v: versão que estava em dia, em: quando }: abrir o app de novo não gasta outra leitura */
  function pausa() { try { return root.VOPSCloud.cota(); } catch (e) { return null; } }
  function confereRegras(forca) {
    if (!forca && admin() && pausa()) { if (!rg.s || rg.s === 'erro') { rg.s = 'pausa'; rg.at = 0; pinta(); } return Promise.resolve(); }   /* limite do Firebase acabou: a resposta seria só mais uma recusa */
    if (!admin() || rg.s === 'vendo' || (!forca && Date.now() - rg.at < (rg.s === 'ok' ? 21600000 : rg.s === 'erro' ? 1800000 : 600000))) return Promise.resolve();
    rg.at = Date.now(); rg.s = 'vendo'; pinta();
    var fb = root.VOPS_FIREBASE || {};
    return root.fetch('firestore.rules', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      rg.texto = t; rg.nova = (t.split('\n')[0].match(/REGRAS (\d+\.\d+\.\d+)/) || [])[1] || '';
      if (!rg.nova || !fb.projectId) return 'erro';
      var ja = null; try { ja = JSON.parse(root.localStorage.getItem(K_RG)); } catch (e) { /* confere */ }
      if (!forca && ja && ja.v === rg.nova && Date.now() - ja.em >= 0 && Date.now() - ja.em < 21600000) { rg.at = ja.em; return 'ok'; }
      return root.fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(fb.projectId) + '/databases/(default)/documents/regras/' + rg.nova, { cache: 'no-store' }).then(function (r) {
        var s = r.status === 404 || r.ok ? 'ok' : r.status === 403 ? 'velha' : 'erro';
        if (r.status === 429 && root.VOPSCloud.limiteBateu) { root.VOPSCloud.limiteBateu(); return 'pausa'; }
        try { if (s === 'ok') root.localStorage.setItem(K_RG, JSON.stringify({ v: rg.nova, em: rg.at })); else if (s === 'velha') root.localStorage.removeItem(K_RG); } catch (e) { /* sem espaço: confere na próxima */ }
        return s;
      });
    }).catch(function () { return 'erro'; }).then(function (s) { rg.s = s; pinta(); });   /* sem resposta ou limite do Firebase: espera 30 min; antes insistia a cada 30 s */
  }
  function cartaoRegras() {
    var b = '<button onclick="VOPSContas.confereRegras(true)">Conferir de novo</button>';
    if (rg.s === 'ok') return '<div class="cd"><b>Regras do Firebase: ' + esc(rg.nova) + ' ✓</b><div class="sm">A versão publicada está em dia.</div></div>';
    if (rg.s === 'velha') return '<div class="cd w"><div style="width:100%"><b>Regras do Firebase: falta publicar a ' + esc(rg.nova) + '</b><p class="sm" style="margin-top:6px">A publicada é mais antiga. Copie, abra o Firebase, apague tudo lá, cole e clique em Publicar. Depois espere 1 minuto e confira de novo.</p><div class="row" style="flex-wrap:wrap"><button class="p" onclick="VOPSContas.copiarRegras()">Copiar regras ' + esc(rg.nova) + '</button><button onclick="VOPSContas.abrirFirebase()">Abrir o Firebase</button>' + b + '</div></div></div>';
    if (rg.s === 'pausa') return '<div class="cd"><b>Regras do Firebase</b><p class="sm" style="margin-top:6px">Confiro quando o limite grátis do Firebase voltar.</p>' + b + '</div>';
    if (rg.s === 'erro') return '<div class="cd"><b>Regras do Firebase</b><p class="sm" style="margin-top:6px">Não consegui conferir a versão publicada agora.</p>' + b + '</div>';
    return '<div class="cd"><b>Regras do Firebase</b><div class="sm">Conferindo a versão publicada…</div></div>';
  }
  function copiarRegras() { return root.navigator.clipboard.writeText(rg.texto).then(function () { toast('Regras ' + rg.nova + ' copiadas.'); }, function () { toast('O navegador não deixou copiar. Tente de novo.'); }); }
  function abrirFirebase() { root.open('https://console.firebase.google.com/project/' + encodeURIComponent((root.VOPS_FIREBASE || {}).projectId || '') + '/firestore/rules', '_blank', 'noopener'); }

  /* ───────── ações ───────── */
  function toast(t) { if (root.toast) root.toast(t); }
  var voltar = '';   /* perfil aberto: as janelas abertas a partir dele voltam para ele */
  function tira() { var e = DOC.getElementById('ct-modal'); if (e) e.remove(); }
  function fecha() { var p = DOC.getElementById('ct-perfil'); tira(); if (voltar && !p) perfil(voltar); else voltar = ''; }
  function modal(titulo, h, sai) {
    tira(); var o = DOC.createElement('div'); o.id = 'ct-modal'; o.className = 'vops-ov';
    o.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-label="' + esc(titulo) + '"><h3 style="margin-top:0">' + esc(titulo) + '</h3>' + h + '<button style="width:100%;margin-top:14px" onclick="VOPSContas.fecha()">' + (sai || 'Cancelar') + '</button></div>';
    o.addEventListener('click', function (e) { if (e.target === o) fecha(); }); DOC.body.appendChild(o);
  }
  function faz(pr, t) { return pr.then(function () { fecha(); toast(t); }, function () { toast('Não salvei. Confira a internet e se as regras do Firebase estão publicadas.'); }); }
  /* ── perfil de uma pessoa: cada etiqueta abre a edição dela e depois volta para cá ── */
  function perfil(uid) {
    var x = acha(uid); if (!x) { voltar = ''; return; }
    voltar = uid; modal('Perfil', '<div id="ct-perfil"></div>', 'Fechar'); DOC.querySelector('#ct-modal .cd').classList.add('pf-m'); ligaUso();   /* voos de hoje vêm do resumo de uso */
    if (root.closeSheet) root.closeSheet();
    put('ct-perfil', perfilHTML(x));
  }
  function perfilHTML(x) {
    if (!x) return '<p>Esta conta saiu da lista.</p>';
    var u = "'" + esc(x.uid) + "'", EM = root.VOPSEmpresas, L = naLista(x.empresa), eq = EM && x.vinc && !x.escolheu ? EM.nomes(x.vinc) : [];
    function et(k, t, f) { return '<button class="ct-t ' + k + '" onclick="VOPSContas.' + f + '(' + u + ')">' + esc(t) + '<svg class="i" aria-hidden="true"><use href="#i-pencil"/></svg></button>'; }
    function lin(t, h) { return '<div class="ct-lin"><span class="sm">' + t + '</span><div>' + h + '</div></div>'; }
    var mens = x.et && (x.et.k === 'nada' ? 'Marcar pagamento' : x.et.t + (x.porEmp ? ' (a empresa paga)' : ''));
    var ac = x.bloqueio === 'banido' ? ['ruim', 'Banida'] : x.bloqueio === 'castigo' ? ['ruim', 'Castigo até ' + hora(x.ate)] : x.bloqueio === 'espera' ? ['perto', 'Esperando você liberar'] : ['ok', 'Liberado'];
    var outra = x.equipe && x.empresa && idEmp(x.empresa) !== x.equipeEmp;
    var hj = diaMenos(0), voos = uso ? U.voosDe(Object.keys(uso).map(function (k) { return uso[k]; }).filter(function (y) { return y && y.uid === x.uid && y.dia === hj; })).length : null;
    return root.VOPSPerfil.banner({ nome: x.nome, email: x.email, adm: x.adm, tags: [x.cargo], d: x.perfil, voos: voos,
      extra: '<div class="sm" style="display:flex;align-items:center;gap:8px;margin-top:4px">' + ponto(x) + '<span>' + (x.online ? '<b>Online agora</b>' : 'Visto ' + esc(visto(x.visto, Date.now()))) + (x.eu ? ' · Você' : '') + '</span></div>' }) +
      '<div class="pf-i" style="padding-bottom:0"><div>' + lin('Empresa', et(x.empresa ? 'emp' : '', x.empresa || 'Adicionar empresa', 'empresa') + (x.escolheu ? '<span class="ct-t perto">Escolheu: ' + esc(x.escolheu) + '</span>' : '')) +
      (L && L.equipes.length ? lin('Equipe', eq.length ? eq.map(function (n) { return et('', n, 'empresa'); }).join('') : et('', 'Adicionar equipe', 'empresa')) : '') +
      (x.et ? lin('Mensalidade', et(x.et.k, mens, 'mensalidade')) + lin('Acesso', et(ac[0], ac[1], 'acesso')) : lin('Mensalidade', '<span class="sm">Administrador não paga</span>')) +
      lin('Cadastro de passageiros', et(outra ? 'ruim' : x.equipe ? 'ok' : '', x.equipe ? 'Vê o da ' + nomeEmp(x.equipeEmp) : 'Não vê', 'equipe')) + '</div>' +
      '<button style="width:100%;margin-top:10px" onclick="VOPSContas.irUso(' + u + ')">Ver uso e voos</button></div>';
  }
  function acesso(uid) {
    var x = acha(uid); if (!x || x.adm || x.eu) return;
    if (!x.bloqueio) return bloquear(uid);
    var u = "'" + esc(uid) + "'";
    modal('Acesso de ' + x.nome, '<button class="p" style="width:100%" onclick="VOPSContas.liberar(' + u + ')">Liberar o acesso</button>' + (x.bloqueio === 'banido' ? '' : '<button style="width:100%;margin-top:8px" onclick="VOPSContas.bloquear(' + u + ')">' + (x.bloqueio === 'castigo' ? 'Mudar castigo ou banir' : 'Bloquear') + '</button>'));
  }
  function irUso(uid) { tira(); voltar = ''; root.nav('contas'); verUso(uid); }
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
  function empresa(uid) {
    var x = acha(uid); if (!x) return;
    var nomes = {}, decl = x.escolheu; SUGESTOES.concat((root.VOPSEmpresas ? root.VOPSEmpresas.lista() : []).map(function (e) { return e.nome; }), emps(lista()).map(function (e) { return e.nome; })).forEach(function (n) { if (!nomes[slug(n)]) nomes[slug(n)] = n; });
    Object.keys(uso || {}).forEach(function (k) { if (!x.vinc && uso[k].uid === uid && uso[k].emp) decl = String(uso[k].emp); });
    modal('Empresa de ' + x.nome, '<p class="sm">' + esc(x.email) + (decl ? '. No perfil, a pessoa escreveu: <b>' + esc(decl) + '</b>' : '') + '</p><label class="sm" for="ct-emp">Empresa</label><input id="ct-emp" maxlength="60" value="' + esc(x.empresa) + '" placeholder="Escreva ou escolha abaixo" oninput="VOPSContas.eqEmpresa()"><div class="row" style="margin-top:8px;flex-wrap:wrap">' +
      Object.keys(nomes).map(function (k) { return '<button onclick="document.getElementById(\'ct-emp\').value=this.textContent;VOPSContas.eqEmpresa()">' + esc(nomes[k]) + '</button>'; }).join('') + '</div><div id="ct-eq"></div>' +
      (x.adm ? '' : '<label class="sm" for="ct-paga" style="display:block;margin-top:12px">Quem paga a mensalidade</label><select id="ct-paga"><option value="pessoa">A própria pessoa</option><option value="empresa"' + (x.porEmp ? ' selected' : '') + '>A empresa</option></select>') +
      '<button class="p" style="width:100%;margin-top:14px" onclick="VOPSContas.salvarEmpresa(\'' + esc(uid) + '\')">Salvar</button><p class="sm">Só administradores veem esta etiqueta. Para tirar, apague o nome e salve.</p>');
    eqDe = x; eqEmpresa();
  }
  /* Empresa que está na lista: o administrador também marca as equipes que a pessoa atende. Vale no aparelho dela na hora. */
  var eqDe = null;
  function eqEmpresa() {
    var e = naLista(DOC.getElementById('ct-emp').value), h = DOC.getElementById('ct-eq'), v = eqDe && eqDe.vinc;
    if ((h.dataset.e || '') === (e ? e.id : '')) return;
    h.dataset.e = e ? e.id : '';
    h.innerHTML = !e || !e.equipes.length ? '' : '<fieldset class="emp-eq"><legend class="sm">Equipes que a pessoa atende. Sem marcar, ela mesma escolhe.</legend>' + e.equipes.map(function (q) { return '<label><input type="checkbox" value="' + q.id + '"' + (v && v.emp === e.id && (v.equipes || []).indexOf(q.id) >= 0 ? ' checked' : '') + '><span>' + esc(q.nome) + '</span></label>'; }).join('') + '</fieldset>';
  }
  function salvarEmpresa(uid) {
    var n = DOC.getElementById('ct-emp').value.replace(/\s+/g, ' ').trim().slice(0, 60), s = DOC.getElementById('ct-paga'), p = s ? s.value : 'pessoa', ja = emps(lista()).filter(function (e) { return e.slug === slug(n); })[0];
    if (n && !slug(n)) { toast('Escreva o nome com letras ou números.'); return; }
    if (!n && p === 'empresa') { toast('Escreva a empresa que vai pagar.'); return; }
    var x = acha(uid), L = naLista(n), eq = [].map.call(DOC.querySelectorAll('#ct-eq input:checked'), function (i) { return i.value; }), v = x && x.vinc;
    var mudou = L && root.VOPSCloud.vinculo && (eq.length || !L.equipes.length) && !(v && v.emp === L.id && (v.equipes || []).slice().sort().join() === eq.slice().sort().join());
    return faz(C().empresa(uid, ja ? ja.nome : n, p).then(function () { return mudou ? root.VOPSCloud.vinculo.gravarDe(uid, { emp: L.id, nome: L.nome, equipes: eq, em: Math.max(Date.now(), (Number(v && v.em) || 0) + 1) }) : null; })
      .then(function () { return n && x && x.equipe && x.equipeEmp !== idEmp(n) ? C().equipe(x.email, true, idEmp(n)) : null; }), n ? 'Empresa salva.' : 'Etiqueta de empresa retirada.');
  }
  function mensEmpresa(s, libera) {
    var e = emps(lista()).filter(function (x) { return x.slug === s; })[0]; if (!e || !e.et) return;
    modalMens('emp-' + s, e.nome, e, 'Vale para ' + pl(e.pagas, 'pessoa', 'pessoas') + ' desta empresa.', libera);
  }
  function mensalidade(uid) {
    var x = acha(uid); if (!x) return;
    if (x.porEmp) return mensEmpresa(slug(x.empresa), x);
    modalMens(uid, x.nome, x, '', x);
  }
  function modalMens(uid, nome, x, nota, pessoa) {
    var u = "'" + esc(uid) + "'", ate = proximo(x.mens, new Date()), lib = pessoa && pessoa.bloqueio ? pessoa : null;   /* conta bloqueada: pagar e liberar num toque só */
    modal('Mensalidade de ' + nome, '<p class="sm">' + (nota ? esc(nota) + ' ' : '') + 'Agora: <b>' + esc(x.et.t) + '</b>. O vencimento é todo dia ' + DIA_VENC + '. A etiqueta só avisa: quem bloqueia é você.</p>' +
      (lib ? '<button class="p" style="width:100%;margin-bottom:8px" onclick="VOPSContas.marcar(' + u + ',\'pago\',\'' + ate + '\',\'' + esc(lib.uid) + '\')">Pagou, e liberar o acesso' + (nota ? ' de ' + esc(lib.nome) : '') + '</button>' : '') +
      '<button' + (lib ? '' : ' class="p"') + ' style="width:100%" onclick="VOPSContas.marcar(' + u + ',\'pago\',\'' + ate + '\')">Pagou: vale até ' + curta(ate, 1) + (lib ? ', sem liberar' : '') + '</button>' +
      '<button style="width:100%;margin-top:8px" onclick="VOPSContas.marcar(' + u + ',\'isento\')">Isento, não paga mensalidade</button>' +
      '<button style="width:100%;margin-top:8px" onclick="VOPSContas.marcar(' + u + ',\'aberto\')">Não pagou</button>');
  }
  function equipe(uid) {
    var x = acha(uid); if (!x) return;
    if (!x.equipe && !x.empresa) { toast('Diga primeiro a empresa desta pessoa, no botão Empresa.'); return; }
    modal((x.equipe ? 'Tirar da equipe: ' : 'Pôr na equipe: ') + x.nome, '<p class="sm">' + esc(x.email) + '</p><p class="sm">' + (x.equipe ? 'A pessoa continua entrando no V-OPS, mas deixa de receber o que é compartilhado. O que já está salvo no aparelho dela não some.' : 'Quem é da equipe vê e edita o <b>cadastro compartilhado de passageiros</b> da ' + esc(x.empresa) + ' (nome, empresa, cargo, telefone e final do documento) e recebe as listas e a programação do Offvoos, se estiver ligada.') + '</p><button class="' + (x.equipe ? 'ct-perigo' : 'p') + '" style="width:100%" onclick="VOPSContas.poeEquipe(\'' + esc(uid) + '\',' + !x.equipe + ')">' + (x.equipe ? 'Tirar da equipe' : 'Pôr na equipe') + '</button>');
  }
  function poeEquipe(uid, sim) { var x = acha(uid); if (x) return faz(C().equipe(x.email, sim, idEmp(x.empresa)), sim ? 'Agora é da equipe.' : 'Saiu da equipe.'); }
  function aprovar(sim) {
    var falta = sim ? Object.keys(d0.contas).filter(function (u) { return !d0.acesso[u]; }) : [];   /* quem já está na lista continua entrando */
    return faz(Promise.all(falta.map(function (u) { return C().liberar(u); })).then(function () { return C().aprovar(sim); }), sim ? 'Ligado. Quem já estava na lista continua entrando.' : 'Desligado. Contas novas entram direto.');
  }
  return { textoErros: textoErros, confereErros: confereErros, errosNovos: errosNovos, abrirErros: abrirErros, slug: slug, empresas: empresas, aba: mudaAba, verUso: verUso, filtrar: function (s) { filtro = s; pinta(); }, periodo: function (p) { periodo = p; ligaUso(); pinta(); }, confereRegras: confereRegras, regrasVelhas: function () { return rg.s === 'velha' ? rg.nova : ''; }, copiarRegras: copiarRegras, abrirFirebase: abrirFirebase, modal: modal, faz: faz, eqEmpresa: eqEmpresa, empresa: empresa, salvarEmpresa: salvarEmpresa, mensEmpresa: mensEmpresa, baixarErros: baixarErros, copiarErros: copiarErros, textoErros: textoErros,
    proximo: proximo, etiqueta: etiqueta, montar: montar, visto: visto, liga: liga, pinta: pinta, abrir: abrir, cartao: cartao, fecha: fecha, bloquear: bloquear, castigar: castigar, mensalidade: mensalidade, aprovar: aprovar, equipe: equipe, poeEquipe: poeEquipe,
    banir: function (u) { return faz(C().banir(u), 'Conta banida.'); }, liberar: function (u) { return faz(C().liberar(u), 'Conta liberada.'); },
    marcar: function (u, t, ate, lib) { return faz(C().mensalidade(u, t, ate).then(function () { return lib ? C().liberar(lib) : null; }), t === 'pago' ? 'Paga até ' + curta(ate, 1) + (lib ? ' e acesso liberado.' : '.') : 'Etiqueta salva.'); },
    perfil: perfil, acesso: acesso, irUso: irUso };
});
