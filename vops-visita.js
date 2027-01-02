/* V-OPS · Visita: o Dashboard de verdade com voos inventados, para ver antes de entrar com a conta Google.
   Abre com ?visita, ou sozinho no aparelho que nunca usou o V-OPS (vops-cloud.js, onSignedOut). ?entrar leva à tela de entrada.
   Carrega antes de todos os módulos e troca o localStorage por uma cópia só na memória: nada do aparelho é lido nem mudado, e nada vai à nuvem.
   Só o que está em LIVRE funciona; qualquer outro toque convida a entrar. Nunca colocar aqui voo, pessoa ou aeronave de verdade. */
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
    mem.setItem('vops_preposto_nome', 'Visitante do Painel');
    mem.setItem('vops_vinculo_v1', JSON.stringify({ emp: '-', nome: '', equipes: [], em: 0 }));
  }
  semeia();

  /* ───────── o que dá para tocar ───────── */
  var LIVRE = ['sel', 'ver', 'grupo', 'filtro', 'aba', 'dia', 'maisbusca', 'soeste', 'fechar'];
  var CONVITE = { assumir: 'Para assumir este voo', assumirver: 'Para assumir este voo', largar: 'Para assumir voos', novo: 'Para criar um voo', colar: 'Para carregar a programação de verdade', ofvja: 'Para ver a programação de verdade', ptabre: 'Para conferir com a Petrobras', ir: 'Para abrir o voo', ver: 'Para abrir o voo', achado: 'Para abrir o voo' };
  var TELA = { inicio: 'Para abrir o Início', voos: 'Para guardar seus voos', prox: 'Para planejar seus próximos voos', checkin: 'Para fazer o check-in', status: 'Para gerar o Status do Voo', desemb: 'Para montar o desembarque', comm: 'Para gerar as mensagens', novo: 'Para criar um voo', vdrops: 'Para usar o V-Drops', manual: 'Para abrir o manual', unid: 'Para ver as unidades', cfg: 'Para mudar as configurações', mais: 'Para ver as outras telas' };
  function para(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function foraDoAlcance(passo) { var S = root.VOPSDashboard && root.VOPSDashboard.estado, d = S && new Date(S.dia + 'T12:00:00'); if (!d || passo === '0') return false; d.setDate(d.getDate() + +passo); d = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); return d < dia(-1) || d > dia(1); }
  /* "Abrir" num voo já assumido sairia do Dashboard para a tela do voo. */
  function meu(arg) { try { var k = String(arg).split('|')[0], d = root.VOPSDashboard.dados(); return d.prog.concat(d.mine).some(function (r) { return r.key === k && r.own; }); } catch (e) { return true; } }
  root.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || t.closest('#vv-barra,#vv-ov')) return;
    var b = t.closest('button,a[href],summary,select,input,label,[onclick]'); if (!b || /^(?:th|zm|zp)$/.test(b.id) || b.tagName === 'SUMMARY') return;
    if (b.matches('#vod-base,#vod-search') || b.tagName === 'LABEL' && b.querySelector('#vod-search')) return;
    var a = b.dataset.vod, n = b.dataset.n;
    if (n === 'dash') return;
    if (LIVRE.indexOf(a) >= 0 && !(a === 'dia' && foraDoAlcance(b.dataset.arg)) && !(a === 'ver' && meu(b.dataset.arg))) return;
    para(e); if (b.closest('#vops-splash')) return;
    convida(a === 'dia' ? 'Para ver outros dias' : CONVITE[a] || TELA[n] || 'Para usar o V-OPS');
  }, true);
  root.addEventListener('change', function (e) {
    if (e.target.id !== 'vod-base' || e.target.value !== '+') return;
    para(e); root.VOPSDashboard.render(); convida('Para adicionar um aeroporto');
  }, true);
  ['paste', 'drop', 'dragover', 'submit'].forEach(function (k) { root.addEventListener(k, function (e) { if (e.target.id !== 'vod-search') para(e); }, true); });

  /* ───────── tela ───────── */
  /* Some o que só serve a quem trabalha: fontes da programação, chaves do METAR, diagnóstico e quem atende cada unidade (relação entre empresas). */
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
    b.innerHTML = '<span><b>Você está só olhando</b><small>Os voos são inventados</small></span><button type="button">Entrar</button>'; b.querySelector('button').onclick = entrar; doc.body.appendChild(b);
    var nav = doc.getElementById('vbn'), mede = function () { doc.documentElement.style.setProperty('--vv-nav', (nav ? nav.offsetHeight : 0) + 'px'); }; mede(); root.addEventListener('resize', mede);
    /* Dois voos já assumidos, pelo mesmo caminho do botão Assumir. */
    try { var m = HOJE.map(function (x) { return x[4]; }); voos(0, 0).forEach(function (v, i) { if (m[i]) root.progAssumir(v, dia(0), 'SBJR'); }); } catch (e) {}
    if (root.VOPSCadastro) root.VOPSCadastro.painel = function () { return ''; };
    root.nav('dash');
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', monta); else monta();
  root.VOPSVisita = { convida: convida, fecha: fecha };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
