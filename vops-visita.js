/* V-OPS · Visita: o V-OPS de verdade com voos inventados, para ver antes de entrar com a conta Google.
   Abre com ?visita, ou sozinho no aparelho que nunca usou o V-OPS (vops-cloud.js, onSignedOut). ?entrar leva à tela de entrada.
   Carrega antes de todos os módulos e troca o localStorage por uma cópia só na memória: nada do aparelho é lido nem mudado, e nada vai à nuvem.
   A pessoa passeia por todas as telas; copiar, criar, importar e salvar convidam a entrar (ver pode()). Nunca colocar aqui voo, pessoa ou aeronave de verdade. */
(function (root, doc) {
  'use strict';
  if (!root || !doc || !/^\?visita(?:[=&]|$)/.test(root.location.search)) return;

  var M = new Map(), mem = {
    getItem: function (k) { k = String(k); return M.has(k) ? M.get(k) : null; }, setItem: function (k, v) { M.set(String(k), String(v)); },
    removeItem: function (k) { M.delete(String(k)); }, clear: function () { M.clear(); }, key: function (i) { return Array.from(M.keys())[i] || null; }
  };
  Object.defineProperty(mem, 'length', { get: function () { return M.size; } });
  try { Object.defineProperty(root, 'localStorage', { configurable: true, value: mem }); } catch (e) {}
  /* Sem a troca, a visita gravaria por cima do que é da pessoa: desiste e mostra a entrada. */
  if (root.localStorage !== mem) { root.location.replace('./?entrar'); return; }
  root.VOPS_VISITA = true;
  if (root.location.hash) root.history.replaceState(null, '', root.location.pathname + root.location.search);

  /* Só o próprio site e a previsão do tempo (MET Norway, a mesma do app). */
  var _fetch = root.fetch;
  root.fetch = function (u, o) {
    var h; try { h = new URL(u && u.url || u, root.location.href); } catch (e) { h = {}; }
    return h.origin === root.location.origin || h.hostname === 'api.met.no' ? _fetch.call(root, u, o) : Promise.reject(new TypeError('visita'));
  };

  /* ───────── voos inventados, sempre em volta da hora de agora ───────── */
  var UN = { MV27: ['FPCA', 'FPSO Cidade de Caraguatatuba'], MV23: ['FPSP', 'FPSO Cidade de São Paulo'], MV26: ['FPIT', 'FPSO Cidade de Itaguaí'], MV30: ['FPCR', 'FPSO Carioca'], MV24: ['FPMA', 'FPSO Cidade de Mangaratiba'], FPIB: ['FPIB', 'FPSO Cidade de Ilhabela'], FPPA: ['FPPA', 'FPSO Cidade de Paraty'], FPMR: ['FPMR', 'FPSO Cidade de Maricá'] };
  /* minutos a partir de agora, unidade, aeronave, situação. PX- não existe no Brasil: o prefixo nunca é o de uma aeronave real. */
  var HOJE = [[-200, 'MV23', 'PX-JNX', 'pousou'], [-165, 'FPIB', 'PX-CRI', 'voando'], [-80, 'MV26', 'PX-GOJ', 'voando'], [-10, 'FPPA', 'PX-EXO', 'atrasado'], [25, 'MV30', 'PX-NCT', 'embarque'], [50, 'MV27', 'PX-MAO', 'checkin', 1], [85, 'FPMR', 'PX-VIX', 'checkin'], [130, 'MV24', 'PX-JNX', 'previsto', 1], [180, 'FPIB', 'PX-GRT', 'transferido'], [215, 'MV23', 'PX-CRI', 'previsto'], [270, 'MV26', 'PX-GOJ', 'previsto']];
  var AC = { 'PX-JNX': ['S-92A', 'Piltover Air'], 'PX-VIX': ['AW139', 'Piltover Air'], 'PX-CRI': ['S-92A', 'Kaer Morhen'], 'PX-GRT': ['AW189', 'Kaer Morhen'], 'PX-GOJ': ['AW189', 'Jujutsu Air'], 'PX-MAO': ['S-92A', 'Jujutsu Air'], 'PX-EXO': ['H175', 'Night City'], 'PX-NCT': ['AW139', 'Night City'] };
  function p2(n) { return String(n).padStart(2, '0'); }
  function hm(m) { return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  function dia(k) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function voos(k, pula) {
    var d = new Date(), n = d.getHours() * 60 + d.getMinutes(), antes = Math.min(1, n / 205), depois = Math.min(1, (1435 - n) / 275);
    return HOJE.filter(function (x, i) { return !pula || i % 3 === pula % 3; }).map(function (x, i) {
      var t = k ? 420 + i * 55 : Math.max(0, n + Math.round(x[0] * (x[0] < 0 ? antes : depois))); if (k || t >= 5 && t !== n) t = Math.floor(t / 5) * 5;
      var s = k < 0 ? 'pousou' : k > 0 ? 'previsto' : x[3], u = UN[x[1]], saiu = s === 'voando' || s === 'pousou';
      return { num: String(900000000 + (k + 3) * 1000 + pula * 100 + i), etd: hm(t), dep: saiu ? hm(Math.min(1439, k ? t + 5 : Math.min(n, t + 5))) : '', prefix: x[2], model: AC[x[2]][0], cia: AC[x[2]][1], dests: [{ c: u[0], n: u[1] }], sit: s,
        pouso: s === 'pousou' ? hm(k ? t + 170 : Math.max(t, n - 15)) : '', pousoPrev: '', unit: x[1] };
    });
  }
  function semeia() {
    var o = {};
    [-1, 0, 1].forEach(function (k) { ['SBJR', 'SBMI', 'SBCB', 'SBME', 'SBFS', 'SBVT'].forEach(function (b, i) { o[b + '|' + dia(k)] = { ts: Date.now() - 2 * 60000, src: 'visita', ignorados: 0, flights: voos(k, i) }; }); });
    mem.setItem('vops_prog_v1', JSON.stringify(o));
    mem.setItem('loc6_cl', JSON.stringify({ upd: 0, aeronaves: Object.keys(AC).map(function (p) { return { prefix: p, modelo: AC[p][0].replace('S-92A', 'S92-A'), cia: AC[p][1] }; }) }));
    mem.setItem('vops_preposto_nome', 'Visitante do Painel');
    mem.setItem('vops_vinculo_v1', JSON.stringify({ emp: '-', nome: '', equipes: [], em: 0 }));
  }
  semeia();
  /* Trocar de tela tira o ?visita do endereço, e recarregar sairia da visita. */
  var _troca = root.history.replaceState;
  root.history.replaceState = function (s, t, u) { u = String(u == null ? root.location.href : u); return _troca.call(root.history, s, t, /\?/.test(u) ? u : u.replace(/(#.*)?$/, '?visita$1')); };

  var IDA = [['Jinx De Zaun', 'MODEC', 'Soldador'], ['Satoru Gojo', 'Jujutsu Tech', 'Técnico De Campo'], ['Geralt De Rívia', 'Kaer Morhen', 'Fiscal'], ['Mikasa Ackerman', 'MODEC', 'Escalador'], ['Maomao De Li', 'MODEC', 'Técnico'], ['Judy Alvarez', 'Night City', 'Instrument Technician'], ['Tanjiro Kamado', 'Hextech', 'Montador De Andaime']];
  var VOLTA = [['Vi De Piltover', 'MODEC', 'Mechanic'], ['Levi Ackerman', 'MODEC', 'Supervisor De Acesso Por Cordas'], ['Yennefer De Vengerberg', 'MODEC', 'Fiscal'], ['Izuku Midoriya', 'Hextech', 'Soldador'], ['Karlach Cliffgate', 'Night City', 'Production Operator']];
  /* Só nomes de empresa inventados: quem contrata, atende e transporta é relação de verdade entre empresas. */
  var DONO = ['Hextech', 'Kaer Morhen Óleo', 'Arasaka'], EQUIPE = [['Ahri De Ionia', 'Shadowheart Da Noite', 'RADIO'], ['Nobara Kugisaki', 'Triss Merigold', ''], ['Ekko De Zaun', 'Panam Palmer', '']];
  function gente(l, k) { return l.map(function (p, i) { return { n: p[0], e: p[1], c: p[2], k: i < k ? 1 : 0 }; }).sort(function (a, b) { return a.n.localeCompare(b.n); }); }
  function mais(h, m) { h = String(h).split(':'); m = Math.max(0, Math.min(1439, +h[0] * 60 + +h[1] + m)); return hm(m); }
  /* Troca os cadastros do app que têm pessoas e empresas de verdade. EQ e AC são do index.html. */
  function inventaCadastros() {
    Object.keys(EQ).forEach(function (u, i) { EQ[u] = EQUIPE[i % EQUIPE.length].slice(); });
    aplicarAeronavesCompartilhadas(JSON.parse(mem.getItem('loc6_cl')).aeronaves);
    if (root.VOPSCadastro) root.VOPSCadastro.INICIAIS.forEach(function (r, i) {
      if (r.contratante) r.contratante = DONO[i % 3]; if (r.operadora && !/^(?:MODEC|SBM)$/.test(r.operadora)) r.operadora = DONO[i % 3];
      if (r.prepostos) r.prepostos = 'Jujutsu Apoio'; if (r.logistica) r.logistica = 'Carpeado Transportes'; if (r.logistica2) r.logistica2 = 'Poro Express'; r.obs = '';
    });
  }
  function voo(v, k, f) {
    var id = root.progAssumir(v, dia(k), 'SBJR'), o = id && JSON.parse(mem.getItem('loc6_' + id)); if (!o) return;
    f(o); mem.setItem('loc6_' + id, JSON.stringify(o));
    if (o.fin) { var l = JSON.parse(mem.getItem('loc6i')); l.forEach(function (x) { if (x.id === id) { x.f = 0; x.z = 1; } }); mem.setItem('loc6i', JSON.stringify(l)); }
  }
  function meusVoos() {
    var h = voos(0, 0), m = HOJE.map(function (x) { return x[4]; }), n = 0;
    h.forEach(function (v, i) { if (m[i]) { var q = n++; voo(v, 0, function (o) { o.ida = gente(IDA, q ? 0 : 4); o.ret = gente(VOLTA, 0); o.man.troca = '07x05'; if (!q) o.man.ci = mais(v.etd, -85); }); } });
    voos(-1, 0).slice(0, 2).forEach(function (v, i) { voo(v, -1, function (o) {
      o.ida = gente(IDA, 9); o.ret = gente(VOLTA, 0); o.man.troca = '07x05'; o.man.ci = mais(v.etd, -88); o.gen = 1; o.op21 = { depReal: v.dep }; o.pouso = v.pouso; o.desModec = 1;
      o.cars = [{ n: '12', p: [{ n: 'Levi Ackerman', d: 'Recreio', s: 1 }, { n: 'Vi De Piltover', d: 'Barra', s: 1 }] }, { n: '27', p: [{ n: 'Yennefer De Vengerberg', d: 'Santos Dumont', s: 2 }] }]; o.fin = 1; o.finAt = Date.now() - 864e5;
    }); });
    mem.setItem('loc6_pv', JSON.stringify([['MV23', 'São Paulo', '08:30', 'PX-GOJ'], ['FPIB', 'Ilhabela', '11:15', 'PX-VIX'], ['MV30', 'Carioca', '14:00', 'PX-CRI']].map(function (x, i) { return { id: 'visita' + i, voo: x[0], cia: AC[x[3]][1], dest: x[1], etd: x[2], ac: x[3], esc: dia(0), op: dia(1), sit: 'previsto', ts: Date.now() }; })));
  }

  /* ───────── o que dá para tocar ─────────
     Ver, abrir, recolher, marcar e gerar funcionam, só na memória. Copiar, mandar, criar, importar, salvar e sair do site pedem a entrada.
     Botão que não está aqui pede a entrada: na dúvida, fecha. */
  var LIVRE = ['sel', 'ver', 'ir', 'grupo', 'filtro', 'aba', 'dia', 'achado', 'maisbusca', 'soeste', 'fechar'];
  var LIVRE_ON = /^(?:(?:tab|rst|prox|cfg|manualAtend|manualProc|abrirVoo|DIA\.abrir|grpTap|blkTap|tipSv|curtaT|theme|zoomBy|zoomSet|abrirMais|closeSheet|rel|ag|sn|adj|desModec|desLoc|VOPSDashboard\.open|COMM22\.toggle(?:Cat|Msg|Name)|COMM22\.setMotivo|VOPSCadastro\.fechar)\([^()]*\)|S\.ck2='(?:ida|ret)';ck\(\)|(?:clr\(\);)?novo\(\)|S\.pouso=nowHM\(\);save\(\);refresh\(\)|decApply\(nowHM\(\),true\)|(?:\[[^\]]*\]\.forEach\(k=>blkPoe\(k,1\)\);)?pv\(1\)|blkPoe\([^;]*\);.*|setTimeout\(\(\)=>blkPoe\([^;]*\),0\)|(?:this\.closest\([^)]*\)|document\.getElementById\('[\w-]+'\))\.remove\(\))$/;
  var CONVITE = { assumir: 'Para assumir este voo', assumirver: 'Para assumir este voo', largar: 'Para assumir voos', novo: 'Para criar um voo', colar: 'Para carregar a programação de verdade', copiar: 'Para copiar a mensagem' };
  /* O primeiro que combinar com o botão vira o título do convite. */
  var MOTIVO = [[/cpy|\bc[pr]\(|copy|copiar/i, 'Para copiar'], [/wa\(|share|whats|wa\.me|compartilh/i, 'Para enviar'], [/vdrops|formul[aá]rio do teams/i, 'Para usar o V-Drops'], [/dict\(|\bditar/i, 'Para ditar'], [/pdf|importar|mgAbrir|\bgo\(|ler /i, 'Para importar'],
    [/finalizar|reabrir/i, 'Para finalizar o voo'], [/del|apagar|descartar|tirar/i, 'Para apagar'], [/pvOpen|programado/i, 'Para planejar um voo'], [/salv|save|\bed\(|editar|manAdd|adicionar/i, 'Para salvar mudanças'], [/free/, 'Para montar um desembarque'], [/^https?:|tel:/, 'Para abrir este link']];
  function para(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function foraDoAlcance(passo) { var S = root.VOPSDashboard && root.VOPSDashboard.estado, d = S && new Date(S.dia + 'T12:00:00'); if (!d || passo === '0') return false; d.setDate(d.getDate() + +passo); d = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); return d < dia(-1) || d > dia(1); }
  function pode(b) {
    if (/^(?:th|zm|zp|xb|vbell)$/.test(b.id) || b.tagName === 'SUMMARY' || b.tagName === 'LABEL') return true;
    if (/^(?:INPUT|SELECT|TEXTAREA)$/.test(b.tagName)) return b.type !== 'file';
    var a = b.dataset.vod, n = b.dataset.n, on = (b.getAttribute('onclick') || '').trim();
    if (n) return n !== 'vdrops';
    if (a) return LIVRE.indexOf(a) >= 0 && !(a === 'dia' && foraDoAlcance(b.dataset.arg)) && !(a === 'ir' && !/^(?:checkin|status|desemb)$/.test(b.dataset.arg));
    var v = /^nav\('(\w+)'\)$/.exec(on); return v ? v[1] !== 'vdrops' : LIVRE_ON.test(on);
  }
  root.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || t.closest('#vv-barra,#vv-ov,#ud')) return;
    var b = t.closest('button,a[href],summary,select,input,textarea,label,[onclick]'); if (!b || pode(b)) return;
    para(e); if (b.closest('#vops-splash')) return;
    var a = b.dataset.vod, tx = (b.getAttribute('onclick') || b.getAttribute('href') || '') + ' ' + b.textContent, m = MOTIVO.filter(function (x) { return x[0].test(tx); })[0];
    convida(a === 'dia' ? 'Para ver outros dias' : CONVITE[a] || (m ? m[1] : 'Para usar o V-OPS'));
  }, true);
  root.addEventListener('change', function (e) {
    if (e.target.id !== 'vod-base' || e.target.value !== '+') return;
    para(e); root.VOPSDashboard.render(); convida('Para adicionar um aeroporto');
  }, true);
  ['paste', 'drop', 'dragover', 'submit'].forEach(function (k) { root.addEventListener(k, function (e) { if (k !== 'paste' || e.target.id !== 'vod-search') para(e); }, true); });

  /* ───────── tela ───────── */
  /* Some o que só serve a quem trabalha: fontes da programação, chaves do METAR e diagnóstico. */
  var css = '#vod .vsrc,#vod [data-b="@vod-con"],#vops-diag-open,#vrec{display:none!important}' +
    '#vv-barra{position:fixed;z-index:29;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;width:max-content;max-width:calc(100% - 24px);padding:10px 10px 10px 18px;border-radius:18px;background:#2A1C4C;color:#fff;border:1px solid #65DCC0;box-shadow:0 12px 34px rgba(20,10,45,.38);font-size:15px;line-height:1.3}' +
    '#vv-barra b,#vv-barra small{display:block}#vv-barra small{font-size:14px;color:#D9CEF5}#vv-barra button,#vv-ov .vv-e{background:#65DCC0;color:#10261F;border:0;font-weight:800;min-height:44px;white-space:nowrap}' +
    'body{padding-bottom:110px!important}@media(max-width:1023px){#vv-barra{bottom:calc(var(--vv-nav,70px) + 10px)}body{padding-bottom:190px!important}}@media(max-width:600px){#vv-barra{width:calc(100% - 24px);justify-content:space-between;padding:9px 9px 9px 14px;gap:10px}}' +
    '#vv-ov h3{margin:0 0 8px;font-size:20px}#vv-ov .vv-e,#vv-ov .vv-s{width:100%;margin-top:12px;justify-content:center}#vv-ov .vops-modal{max-width:420px}';
  function entrar() { root.location.href = './?entrar'; }
  function fecha() { var o = doc.getElementById('vv-ov'); if (o) o.remove(); if (volta && volta.isConnected) volta.focus(); volta = null; }
  var volta = null;
  function convida(t) {
    fecha(); volta = doc.activeElement;
    var o = doc.createElement('div'); o.id = 'vv-ov'; o.className = 'vops-ov';
    o.innerHTML = '<div class="cd vops-modal" role="dialog" aria-modal="true" aria-labelledby="vv-t"><h3 id="vv-t"></h3><p>Entre com a sua conta Google. É rápido e não cria senha nova.</p><button type="button" class="vv-e">Entrar no V-OPS</button><button type="button" class="vv-s">Fechar e continuar olhando</button></div>';
    o.querySelector('h3').textContent = t + ', entre no V-OPS';
    o.querySelector('.vv-e').onclick = entrar; o.querySelector('.vv-s').onclick = fecha;
    doc.body.appendChild(o); o.querySelector('.vv-e').focus();
  }
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
  function monta() {
    var s = doc.createElement('style'); s.textContent = css; doc.head.appendChild(s);
    var b = doc.createElement('div'); b.id = 'vv-barra'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Visita');
    b.innerHTML = '<span><b>Você está só olhando</b><small>Os dados são inventados</small></span><button type="button">Entrar</button>'; b.querySelector('button').onclick = entrar; doc.body.appendChild(b);
    var nav = doc.getElementById('vbn'), mede = function () { doc.documentElement.style.setProperty('--vv-nav', (nav ? nav.offsetHeight : 0) + 'px'); }; mede(); root.addEventListener('resize', mede);
    try { inventaCadastros(); } catch (e) { root.location.replace('./?entrar'); return; }   /* melhor não mostrar do que mostrar nome de verdade */
    try { meusVoos(); } catch (e) { console.error(e); }
    root.nav('dash');
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', monta); else monta();
  root.VOPSVisita = { convida: convida, fecha: fecha };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
