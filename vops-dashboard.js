/* V-OPS 4.37.0 · Dashboard operacional.
   A lista é a programação do aeroporto. A pessoa escolhe um voo e assume; depois completa o MESMO voo com manifesto ou à mão.
   Voo criado por manifesto já é da pessoa e aparece em "Meus voos". Nenhum dado de exemplo é mostrado aqui. */
(function (root, doc) {
  'use strict';
  if (!root || !doc || root.VOPSDashboard) return;
  var P = root.VOPSProgramacao, A = root.VOPSAero;
  var st = { dia: '', aba: 'prog', filtro: 'all', busca: '', max: 30, sel: '', fechado: {}, dlg: '' };
  var css = `
main:has(#vod){max-width:1560px;padding-top:20px}
#vod{--va:#5426A8;--v1:var(--cd);--v2:var(--sf);--vb:var(--bd);--vg:#0A6650;--vgb:rgba(16,150,115,.12);--vy:#8A5A00;--vyb:rgba(217,155,38,.16);--vr:var(--rd);color:var(--tx);font-size:15px;line-height:1.35}
[data-t=d] #vod{--va:#C9B6FF;--v1:#1B1430;--v2:#2A1C4C;--vb:#46367A;--vg:#65E6B4;--vgb:rgba(52,211,153,.14);--vy:#FFD479;--vyb:rgba(217,155,38,.16)}
[data-t=d] body:has(#vod){--bg:#120C22;--bgfx:radial-gradient(900px 420px at 90% -8%,rgba(112,65,198,.32),transparent 62%)}
#vod button,.vod-ov button{font-size:14px;min-height:42px}
#vod svg.i{width:1.25em;height:1.25em;flex:none}
#vod .vt{display:flex;flex-wrap:wrap;gap:12px;align-items:stretch;margin-bottom:18px}
#vod .vbox{display:flex;align-items:center;gap:10px;background:var(--v1);border:1px solid var(--vb);border-radius:14px;padding:8px 12px;min-height:58px}
#vod .vbox b{display:block;font-size:16px}#vod .vbox small,#vod .mut{color:var(--mu);font-size:13px}
#vod .vbase{position:relative;min-width:250px}#vod .vbase select{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;opacity:0;cursor:pointer}
#vod .vbase:focus-within{outline:3px solid var(--fc);outline-offset:2px}#vod .vbase svg:last-of-type{margin-left:auto;transform:rotate(90deg)}
#vod .vbox>button{border:0;background:transparent;box-shadow:none;padding:6px;min-width:40px;justify-content:center}
#vod .tpo{flex:1 1 380px;max-width:560px}#vod .tpo>button.lk{margin-left:auto}#vod .tpo>span{min-width:0}#vod .tpo small{display:block}#vod .tpo a{color:inherit}#vod .tpo>button.lk{color:var(--va);font-size:14px;text-decoration:underline;white-space:normal;max-width:110px}
#vod .vhead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
#vod h2{margin:0;font-size:clamp(23px,2.4vw,30px)}#vod .vhead p{margin:3px 0 0;color:var(--mu)}
#vod .vsrc{display:flex;gap:8px;align-items:center}
#vod .pill{display:flex;align-items:center;gap:10px;border:1px solid var(--vb);border-radius:14px;padding:7px 14px;background:var(--v1)}#vod .pill b,#vod .pill small{display:block}
@media(max-width:600px){#vod .vsrc{flex-wrap:wrap}#vod .vsrc .pill:has(.ja){flex:1 1 100%}}#vod .pill .ja{margin-left:auto;min-height:40px;width:42px;flex:none;padding:0;display:grid;place-items:center;background:var(--v1);color:var(--tx)}#vod .ja[aria-busy] svg{animation:vodgira 1s linear infinite}@keyframes vodgira{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#vod .ja[aria-busy] svg{animation:none}}
#vod .pill.ok{border-color:var(--vg);background:var(--vgb)}#vod .pill.ok b{color:var(--vg)}#vod .pill.old b{color:var(--vy)}
#vod .stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:18px}
#vod .stat{display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,var(--v2),var(--v1));border:1px solid var(--vb);border-radius:14px;padding:12px}
#vod .stat i{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--p2);color:#fff;flex:none}
#vod .stat.g i{background:#17876A}#vod .stat b{display:block;font-size:23px;line-height:1.1}#vod .stat small{color:var(--mu);font-size:13px}
#vod .lay{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,372px);gap:18px;align-items:start}
#vod .vrec{padding:2px 16px}#vod .vrec[open]{padding-bottom:16px}#vod .card{background:var(--v1);border:1px solid var(--vb);border-radius:16px;overflow:hidden;min-width:0}#vod .pad{padding:16px}
#vod aside{display:grid;gap:14px;min-width:0}#vod h3{margin:0 0 10px;font-size:16px}
#vod .tabs{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:8px 8px 0;border-bottom:1px solid var(--vb)}
#vod .tabs button{border:0;background:transparent;box-shadow:none;border-radius:10px 10px 0 0;padding:10px 11px;color:var(--tx)}
#vod .tabs button.on{background:var(--p2);color:#fff;font-weight:700}#vod .tabs .f{border-radius:10px;padding:8px 12px;margin-bottom:6px}#vod .tabs .f.on{background:var(--v2);color:var(--tx);outline:1px solid var(--li)}
#vod .tabs label{display:flex;align-items:center;gap:8px;flex:1 1 170px;margin:0 0 8px auto;max-width:300px;border:1px solid var(--vb);border-radius:10px;padding:0 10px;background:var(--v1)}
#vod .tabs input{border:0;background:transparent;margin:0;min-height:40px;padding:0;font-size:14px;width:100%;color:var(--tx)}
#vod .ln{display:grid;grid-template-columns:26px 58px minmax(120px,1.5fr) minmax(94px,1fr) minmax(64px,.7fr) minmax(138px,1.15fr) minmax(88px,.9fr);gap:10px;align-items:center;width:100%;text-align:left}
#vod .hd{padding:10px 16px;color:var(--mu);font-size:13px}
#vod .grp{display:flex;width:100%;align-items:center;gap:10px;border:0;border-top:1px solid var(--vb);border-radius:0;box-shadow:none;background:linear-gradient(90deg,var(--v2),var(--v1));padding:10px 16px;color:var(--tx);justify-content:flex-start}
#vod .grp b{font-size:16px}#vod .grp svg{margin-left:auto;transform:rotate(90deg);transition:transform .15s}#vod .grp[aria-expanded=true] svg{transform:rotate(-90deg)}
#vod .fl{border:2px solid transparent;border-top:1px solid var(--vb);border-radius:0;box-shadow:none;background:transparent;padding:9px 14px;color:var(--tx);font-weight:400;min-height:58px;white-space:normal}
#vod .fl:hover{background:var(--v2)}#vod .fl.on{border:2px solid #7DD3FC;border-radius:12px;background:var(--v2)}
#vod .fl b{display:block;font-size:15px}#vod .fl small{display:block;color:var(--mu);font-size:12.5px;overflow:hidden;text-overflow:ellipsis}#vod .fl .hr{font-size:17px;font-variant-numeric:tabular-nums}
#vod .fl small.ap{color:var(--va);font-weight:700}
#vod .fl.off{opacity:.62}
#vod .flw{display:flex;align-items:stretch;border-top:1px solid var(--vb)}#vod .flw .fl{flex:1;min-width:0;width:auto;border-top-color:transparent}#vod .flw .fl.on{border-top-color:#7DD3FC}#vod .flw .vab{align-self:center;flex:none;width:72px;margin:0 12px 0 4px;padding:6px 4px;justify-content:center;background:var(--v2);border:1px solid var(--vb);color:var(--tx)}#vod .ln.hd{padding-right:104px}
#vod .ach{flex:1;min-width:0;padding:10px 4px 10px 16px}#vod .ach b{display:block;font-size:15px;overflow-wrap:anywhere}#vod .ach small{display:block;color:var(--mu);font-size:14px;overflow-wrap:anywhere}#vod .ach small.ap{color:var(--va);font-weight:700}#vod :is(.fl,.ach) small.bpx{display:flex;align-items:flex-start;gap:6px;color:var(--vg);font-weight:700;margin-top:3px;white-space:normal}#vod .no.cur{padding:12px 16px;text-align:left}#vod .grp.out{min-height:44px}#vod .ach .ch{padding:2px 9px}
#vod-ver{display:grid;gap:12px}#vod-ver .nm{list-style:none;margin:0;padding:0;columns:2 150px;column-gap:16px}#vod-ver .nm li{padding:5px 0;break-inside:avoid}#vod-ver .act{grid-template-columns:repeat(auto-fit,minmax(120px,1fr));position:sticky;bottom:-20px;margin:0 -20px -20px;padding:12px 20px 20px;background:var(--cd)}#vod-ver .act>button[data-vod]{justify-content:center;min-height:48px;padding-left:8px;padding-right:8px}
#vod .bx{width:21px;height:21px;border:2px solid var(--mu);border-radius:6px;display:grid;place-items:center;color:#fff}#vod .on .bx{background:var(--p2);border-color:var(--li)}#vod .bx svg{width:15px;height:15px}
#vod .ch{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--vb);border-radius:99px;padding:4px 11px;background:var(--v2);font-size:13px;white-space:nowrap}
#vod .ch.g{color:var(--vg);border-color:var(--vg);background:var(--vgb)}#vod .ch.y{color:var(--vy);border-color:var(--vy);background:var(--vyb)}#vod .ch.r{color:var(--vr);border-color:var(--vr)}
#vod .tag{display:inline-block;border-radius:7px;padding:2px 8px;font-size:12px;font-weight:800;background:#DCC8FF;color:#2B1458}#vod .tag.sbm{background:#FFE0C7;color:#6A2A00}#vod .tag.pt{background:#CFEBD9;color:#0B3D22}#vod .tag.me{background:#65DCC0;color:#10261F}
#vod .sel{background:linear-gradient(160deg,var(--v2),var(--v1))}#vod .sel .tt{display:flex;justify-content:space-between;gap:8px;align-items:center}
#vod .sel .un{font-size:19px;font-weight:800;margin:8px 0}#vod .rw{display:flex;align-items:center;gap:9px;margin-top:6px}#vod .rw.sp{justify-content:space-between;border-top:1px solid var(--vb);margin-top:14px;padding-top:12px}
#vod .tl{display:grid;grid-template-columns:repeat(4,1fr);margin:16px 0 0;padding:0;list-style:none}#vod .tl li{position:relative;text-align:center;font-size:12.5px;color:var(--mu);padding-top:28px}
#vod .tl li:before{content:"";position:absolute;top:10px;left:-50%;width:100%;height:2px;background:var(--vb)}#vod .tl li:first-child:before{display:none}
#vod .tl li:after{content:"";position:absolute;top:2px;left:calc(50% - 9px);width:18px;height:18px;border:2px solid var(--mu);border-radius:50%;background:var(--v1);z-index:1}
#vod .tl .d{color:var(--vg);font-weight:700}#vod .tl .d:after{background:var(--vg);border-color:var(--vg)}#vod .tl .d:before{background:var(--vg)}
#vod .act{display:grid;gap:9px}#vod .act button{width:100%;justify-content:flex-start;gap:12px}#vod .act .p{justify-content:center;font-size:16px;min-height:48px}
#vod .avs{border-top:1px solid var(--vb);padding:10px 0}#vod .avs:first-of-type{border-top:0}
#vod .no{padding:30px 20px;text-align:center}#vod .no p{color:var(--mu);max-width:520px;margin:6px auto 14px}#vod .no .row{justify-content:center}
#vod details summary{cursor:pointer;padding:8px 0;font-weight:700}#vod code{display:block;white-space:pre-wrap;word-break:break-word;font-size:12.5px;background:var(--v2);border-radius:10px;padding:10px;margin-top:6px}
#vod .foot{padding:12px 16px;border-top:1px solid var(--vb)}
.vod-ov{position:fixed;inset:0;z-index:120;background:rgba(10,6,20,.66);display:grid;place-items:center;padding:14px}
.vod-ov .bxx{background:var(--cd);color:var(--tx);border:1px solid var(--bd);border-radius:18px;padding:20px;width:min(560px,100%);max-height:92vh;overflow:auto}.vod-ov h3{margin:0 0 8px}.vod-ov textarea{min-height:130px}
#vod .tabs>button{font-size:16px;padding:10px 16px}#vod .fil{display:flex;flex-wrap:wrap;align-items:center;gap:4px;flex:1 0 100%;margin:0 -8px;padding:8px 8px 0;border-top:1px solid var(--vb)}
#vod .tabs{gap:4px 4px;padding-top:6px}#vod .vbox small,#vod .mut,#vod .hd,#vod .stat small,#vod .ch,#vod .fl small,#vod .tl li{font-size:14px}
#vod .vbox>button:last-of-type{margin-left:auto}#vod .pill small{font-size:14px;color:var(--mu)}
@media(min-width:901px){#vod .ln .ch{white-space:normal;line-height:1.2;max-width:100%}}
@media(min-width:901px) and (max-width:1500px){#vod .ln{gap:8px;grid-template-columns:24px 50px minmax(90px,1.4fr) minmax(80px,1fr) minmax(50px,.6fr) minmax(126px,1.1fr) minmax(70px,.8fr)}#vod .fl{padding:9px 12px}#vod .ch{padding:4px 8px}}
@media(min-width:1341px) and (max-width:1500px){#vod .lay{grid-template-columns:minmax(0,1fr) 300px;gap:14px}#vod .flw .vab{width:60px;margin:0 8px 0 0}#vod .ln.hd{padding-right:84px}}
@media(max-width:1340px){#vod .lay{grid-template-columns:1fr}#vod aside{order:-1}#vod aside:not(.has){order:0}}
@media(max-width:900px){#vod .stats{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#vod .hd{display:none}#vod .ln{grid-template-columns:54px minmax(0,1fr) auto;gap:4px 10px}#vod .ln>.bx{display:none}#vod .ln>:nth-child(4){grid-column:2;grid-row:2}#vod .ln>:nth-child(5){display:none}#vod .ln>:nth-child(6){grid-column:3;grid-row:1}#vod .ln>:nth-child(7){grid-column:3;grid-row:2;text-align:right}}
@media(max-width:600px){#vod .stats{grid-template-columns:repeat(6,minmax(0,1fr))}#vod .stat{grid-column:span 2;justify-content:center;text-align:center;padding:9px 6px}#vod .stat:nth-child(n+4){grid-column:span 3}#vod .stat i{display:none}#vod .stat small{line-height:1.2}#vod .vbox{min-height:52px}#vod .vbox>button:first-of-type~span{text-align:center;flex:1}#vod .vt{gap:8px;margin-bottom:14px}#vod .tabs>button{flex:1 1 0}#vod .tabs .f{flex:1 1 0}#vod .vsrc .pill{flex:1;width:auto}#vod .vbox{flex:1 1 100%}#vod .vsrc{width:100%;flex-wrap:wrap}#vod .tabs label{max-width:none;margin-left:0;flex-basis:100%}#vod .tabs button{padding:9px 10px}#vod .fl{padding:9px 10px}#vod .ch{padding:3px 8px}#vod .flw .fl{padding-right:4px}#vod .ln>:nth-child(3){grid-column:2/4}#vod .ln>:nth-child(4){grid-row:2/4}#vod .ln>:nth-child(6){grid-row:2;text-align:right}#vod .ln>:nth-child(7){grid-row:3}#vod .flw .vab{width:60px;margin-right:8px}}
`;
  var style = doc.createElement('style'); style.id = 'vops-dashboard-style'; style.textContent = css.replace(/#vod(?![\w-])/g, ':is(#vod,#vod-ver)'); /* a janela "Abrir" usa o mesmo visual */ doc.head.appendChild(style);

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function ic(n) { return '<svg class="i" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; }
  function readJson(k, d) { try { var v = JSON.parse(root.localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function say(t) { if (root.toast) root.toast(t); }
  function hoje() { return P.iso(new Date()); }
  function agoraMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function hm(ts) { return A.hl(ts); }
  function dur(m) { m = Math.abs(Math.round(m)); return m < 60 ? m + 'min' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') + 'min' : ''); }
  function btn(ac, txt, icon, cls, off, arg) { return '<button type="button" data-vod="' + ac + '"' + (arg != null ? ' data-arg="' + esc(arg) + '"' : '') + (cls ? ' class="' + cls + '"' : '') + (off ? ' disabled' : '') + '>' + (icon ? ic(icon) : '') + '<span>' + txt + '</span></button>'; }

  /* ---------- dados ---------- */
  function meus(dia) {
    var ix = readJson('loc6i', []), t = Date.now();
    return (Array.isArray(ix) ? ix : []).map(function (x) {
      if (x && x.id && !x.f) { try { var s = vooLido(x.id); if (!s || !s.m || P.brIso(s.m.date) !== dia) return null; } catch (e) {} } /* com o ano inteiro salvo, abrir todos a cada letra da busca travava */ /* eslint-disable-line no-undef */
      var f = x && x.id && !x.f ? readJson('loc6_' + x.id, null) : null;
      if (!f || !f.m || f.free || f.fl || P.brIso(f.m.date) !== dia) return null;
      var fase = null; if (dia === hoje()) { try { fase = DIA.fase({ k: 'op', id: x.id, m: f.m, f: f }, t); } catch (e) {} } /* eslint-disable-line no-undef */
      return { id: String(x.id), f: f, m: f.m, fase: fase };
    }).filter(Boolean);
  }
  function unTela(u) { try { return unNome(u); } catch (e) { return u || ''; } } /* eslint-disable-line no-undef */
  /* Cartão que recolhe, igual aos do resto do app (bloco, no index.html). */
  function rec(k, t, res, h) { try { return bloco('@vod-' + k, t, function () { return res; }, h, 1, { cls: 'card vrec' }).replace('class="cd blk', 'class="blk'); } catch (e) { return '<section class="card pad"><h3>' + t + '</h3>' + h + '</section>'; } } /* eslint-disable-line no-undef */
  function nomeUn(u) { try { var x = UN[u]; return x ? x[1] : ''; } catch (e) { return ''; } } /* eslint-disable-line no-undef */
  function lead(m) { try { return VOPS21.detectRule({ m: m }).checkinLead; } catch (e) { return null; } } /* eslint-disable-line no-undef */
  function modelo(m, f) { try { return (AC[m.prefix] || [])[0] || m.nmod || ''; } catch (e) { return m.nmod || ''; } } /* eslint-disable-line no-undef */
  /* Opção "Todos os aeroportos": só muda a tela. O aeroporto escolhido antes continua guardado. */
  var K_TODOS = 'vops_dash_todos';
  function emTodos() { try { return root.localStorage.getItem(K_TODOS) === '1'; } catch (e) { return false; } }
  function porTodos(sim) { try { root.localStorage.setItem(K_TODOS, sim ? '1' : ''); } catch (e) {} }
  function icaos() { return emTodos() ? A.bases().map(function (b) { return b.icao; }) : A.atual().icao; }
  function dados() {
    var own = meus(st.dia), pego = {}, td = emTodos(), ds = (td ? A.bases() : [A.atual()]).map(function (b) { return dadosDe(b, own, pego, td ? b.icao + '-' : ''); });
    var prog = ds.reduce(function (a, x) { return a.concat(x.prog); }, []);
    var mine = own.map(function (o) {
      var r = prog.filter(function (x) { return x.own === o; })[0]; if (r) return r;
      var u = P.unidade(o.m.unit, '') || '';
      return linha({ num: '', etd: o.m.etd || '', dep: o.f.op21 && o.f.op21.depReal || '', prefix: o.m.prefix || '', model: modelo(o.m), cia: o.m.cia || '', dests: [{ c: o.m.unit || '—', n: nomeUn(o.m.unit) }], sit: 'previsto', pouso: '', pousoPrev: '', unit: u, soMeu: 1 }, o, 'o' + o.id, td ? [] : ds[0].vs);
    });
    var ord = function (a, b) { return String(a.v.etd || '99').localeCompare(String(b.v.etd || '99')); }, d = td ? soma(ds) : ds[0];
    d.prog = prog.sort(ord); d.mine = mine.sort(ord); return d;
  }
  /* Junta os aeroportos. A hora mostrada é a da leitura mais antiga, para não parecer mais novo do que é. */
  function soma(ds) {
    var j = function (k) { var l = ds.map(function (x) { return x[k]; }).filter(Boolean); if (!l.length) return null; var o = { ts: Math.min.apply(null, l.map(function (x) { return x.ts; })), ignorados: 0, n: l.length }, f = l.map(function (x) { return x.src; }); l.forEach(function (x) { o.ignorados += x.ignorados || 0; }); o.src = f.every(function (x) { return x === f[0]; }) ? f[0] : 'varios'; return o; };
    return { todos: ds, base: { icao: '', nome: 'todos os aeroportos', off: 'voos' }, g: j('g'), pt: j('pt'), faltam: ds.filter(function (x) { return x.base.off && !x.g; }).map(function (x) { return x.base.nome; }) };
  }
  function dadosDe(base, own, pego, pre) {
    var g = P.ler(base.icao, st.dia), vs = g ? g.flights : [];
    var prog = vs.map(function (v, i) {
      var o = own.filter(function (x) { return !pego[x.id] && P.mesmo(v, st.dia, x.m, x.f.orig); })[0]; if (o) pego[o.id] = 1;
      return linha(v, o, 'p' + i, vs);
    });
    /* Painel da Petrobras: confere o que é do Offvoos e acrescenta só o voo que ele não tem. */
    var pt = P.lerPt(base.icao, st.dia), usado = [];
    if (pt) {
      prog.forEach(function (r) { r.pt = P.parPt(r.v, pt.flights); if (r.pt) { usado.push(r.pt); r.dif = P.difPt(r.v, r.pt); } });
      pt.flights.forEach(function (p) {
        if (usado.indexOf(p) >= 0) return;
        var v = Object.assign({}, p, { soPt: 1 }), o = own.filter(function (x) { return !pego[x.id] && P.mesmo(v, st.dia, x.m, x.f.orig); })[0]; if (o) pego[o.id] = 1;
        prog.push(linha(v, o, 't' + p.num, vs));
      });
    }
    readJson('loc6_pv', []).forEach(function (p) { /* planejados no V-OPS e ainda não abertos */
      if (!p || p.op !== st.dia || base.icao !== 'SBJR' || own.some(function (x) { return x.id === p.opId; })) return;
      if (vs.some(function (v) { return v.prefix && v.prefix === p.ac && v.etd === p.etd; })) return;
      var u = P.unidade(p.voo, p.dest);
      prog.push(linha({ num: '', etd: p.etd || '', dep: '', prefix: p.ac || '', model: modelo({ prefix: p.ac }), cia: p.cia || '', dests: [{ c: u || p.voo || '—', n: p.dest || '' }], sit: { decolou: 'voando', pousou: 'pousou', concluido: 'pousou', transferido: 'transferido', atrasado: 'atrasado', checkin: 'checkin' }[p.sit] || 'previsto', pouso: '', pousoPrev: '', unit: u, pv: p.id }, null, 'v' + p.id, vs));
    });
    prog.forEach(function (r) { r.key = pre + r.key; r.base = base; r.fg = g; r.fp = pt; });
    return { pt: pt, base: base, g: g, vs: vs, prog: prog };
  }
  function linha(v, o, key, vs) {
    var r = { v: v, own: o || null, key: key, grupo: P.grupo(v.unit) }, eh = st.dia === hoje(), n = agoraMin(), t = P.min(v.etd), k = o && o.fase ? o.fase.k : '';
    if (o && P.min(o.m.etd) != null && v.sit === 'previsto') t = P.min(o.m.etd);
    r.aer = P.aeronave(v, vs, eh ? n : null);
    var s = v.sit, off = P.FORA.indexOf(s) >= 0;
    if (o && o.f.tr) { s = 'transferido'; off = true; }
    if (!off && s !== 'pousou') { if (k === 'desemb' || k === 'fim' && s === 'voando') s = 'voando'; if (k === 'fim' && s !== 'voando') s = 'fim'; }
    if (s === 'previsto' && k === 'ci-and') s = 'checkin';
    if (s === 'previsto' && k === 'aguarda') s = 'aguarda';
    r.s = s; r.off = off;
    r.txt = s === 'fim' ? 'Concluído' : s === 'aguarda' ? 'Aguardando decolagem' : P.SITTXT[s] || 'Previsto';
    r.cor = s === 'checkin' || s === 'embarque' || s === 'acionamento' ? 'g' : off || s === 'interrompido' ? 'r' : s === 'atrasado' || s === 'aguarda' ? 'y' : '';
    r.ico = s === 'checkin' ? 'user' : s === 'voando' ? 'heli' : s === 'pousou' || s === 'fim' ? 'check' : off ? 'x' : 'clock';
    var dep = v.dep || (o && o.f.op21 && o.f.op21.depReal) || '';
    r.dep = dep; r.tempo = '—'; r.tc = '';
    if (s === 'pousou') r.tempo = v.pouso || v.pousoPrev ? 'voltou ' + (v.pouso ? '' : '~') + (v.pouso || v.pousoPrev) : 'voltou';
    else if (s === 'voando') r.tempo = dep ? 'saiu ' + dep : 'no ar';
    else if (!off && s !== 'fim' && t != null && eh) { r.tempo = t >= n ? dur(t - n) : 'passou ' + dur(n - t); r.tc = t < n ? 'y' : t - n <= 60 ? 'g' : ''; }
    r.risco = !off && ['voando', 'pousou', 'fim'].indexOf(s) < 0 && (r.aer.k === 'risco' || r.aer.k === 'apertado');
    r.etd = o && o.m.etd || v.etd;
    return r;
  }
  function nomeDest(v) { return v.dests.map(function (d) { return d.c; }).join(' + '); }
  function subDest(v) { var u = v.unit && v.dests.every(function (d) { return d.c !== v.unit; }) ? v.unit : ''; return [u, v.dests.map(function (d) { return d.n; }).filter(Boolean).join(' + ')].filter(Boolean).join(' · '); }
  /* Na tela: "MV27 Caraguatatuba". O código da fonte (FPCA) continua na linha de baixo e na busca. */
  function umaUn(v) { var n = unTela(v.unit); return v.unit && v.dests.length === 1 && n !== v.unit ? n : ''; }
  function titDest(v) { return umaUn(v) || v.dests.map(function (d) { return unTela(d.c); }).join(' + '); }
  function infDest(v) { var t = umaUn(v), d = v.dests[0]; return t ? [d.c !== v.unit ? d.c : '', d.n && t.toLowerCase().indexOf(String(d.n).toLowerCase()) < 0 ? d.n : ''].filter(Boolean).join(' · ') : subDest(v); }
  function achar(d) { return d.prog.concat(d.mine).filter(function (r) { return r.key === st.sel; })[0] || null; }

  /* ---------- telas ---------- */
  /* Sem METAR válido, mostra a previsão geral (vops-tempo.js), sempre dizendo que não é METAR. */
  function tempoGeral(m) {
    var T = root.VOPSTempo, b = A.atual(), p = T && T.ponto(b), x = p && T.agora(p, Date.now()), av = m ? 'METAR vencido, de ' + hm(m.ts) : emTodos() ? '' : 'Sem METAR carregado', reg = T && T.regiao();
    var bt = T ? btn(reg ? 'temposair' : 'tempoperto', reg ? 'Usar o aeroporto' : 'Usar minha região', '', 'lk') : '';
    if (!x) return '<div class="vbox tpo" id="vod-tempo"><span><b>Tempo</b><small>' + (av || 'Sem previsão agora') + '</small></span>' + bt + '</div>';
    return '<div class="vbox tpo" id="vod-tempo"><b style="font-size:21px">' + x.c + '°C</b><span><b style="font-size:14px">' + esc([x.s, p.nome].filter(Boolean).join(' · ')) + '</b><small>' + [x.v != null ? 'Vento ' + x.v + ' km/h' : '', x.u != null ? 'Umidade ' + x.u + '%' : ''].filter(Boolean).join(' · ') + '</small><small>Previsão geral, não é METAR' + (m ? ' (' + av.charAt(0) + av.slice(1) + ')' : '') + ' · <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></small></span>' + bt + '</div>';
  }
  function pintaTempo() {
    var e = doc.getElementById('vod-tempo'), a = A.dados(A.atual().icao), m = !emTodos() && a.metar ? A.metar(a.metar) : null;
    if (e && !e.contains(doc.activeElement)) e.outerHTML = tempoGeral(m);
  }
  function climaGeral() {
    if (!root.VOPSTempo || !doc.getElementById('vod-tempo')) return Promise.resolve();
    return root.VOPSTempo.atualizar(A.atual()).then(function () { pintaTempo(); });
  }
  function topo(d) {
    var x = new Date(st.dia + 'T12:00:00'), eh = st.dia === hoje(), td = !!d.todos, a = td ? {} : A.dados(d.base.icao), m = a.metar ? A.metar(a.metar) : null;
    var sem = x.toLocaleDateString('pt-BR', { weekday: 'long' });
    var w = m && !A.velho(m) ? '<div class="vbox"><b style="font-size:21px">' + (m.temp != null ? m.temp + '°C' : '—') + '</b><span class="mut">' + (m.vento ? 'Vento ' + A.kmh(m.vento.kt) + ' km/h' : 'Vento —') + '<br>' + (m.umid != null ? 'Umidade ' + m.umid + '%' : '') + '</span><small>METAR ' + hm(m.ts) + (a.metSrc === 'colado' ? '<br>colado' : '') + '</small></div>'
      : '<div class="vbox"><span><b>Tempo</b><small>' + (m ? 'METAR vencido, de ' + hm(m.ts) : 'Sem METAR carregado') + '</small></span></div>';
    if (td || !m || A.velho(m)) w = tempoGeral(td ? null : m);
    return '<div class="vt"><div class="vbox vbase">' + ic('home') + '<span><b>' + (td ? 'Todos os aeroportos' : esc(d.base.nome) + ' · ' + esc(d.base.icao)) + '</b><small>' + (td ? d.todos.length + ' aeroportos juntos' : esc(d.base.full)) + '</small></span>' + ic('chev') + '<select id="vod-base" aria-label="Escolher aeroporto"><option value="*"' + (td ? ' selected' : '') + '>Todos os aeroportos</option>' + A.bases().map(function (b) { return '<option value="' + b.icao + '"' + (b.icao === d.base.icao ? ' selected' : '') + '>' + esc(b.nome + ' · ' + b.icao) + '</option>'; }).join('') + '<option value="+">Outro aeroporto…</option></select></div>'
      + '<div class="vbox"><button type="button" data-vod="dia" data-arg="-1" aria-label="Dia anterior">' + ic('back') + '</button><span><b>' + (eh ? 'Hoje, ' : '') + P.br(st.dia) + '</b><small>' + sem.charAt(0).toUpperCase() + sem.slice(1) + '</small></span><button type="button" data-vod="dia" data-arg="1" aria-label="Próximo dia">' + ic('chev') + '</button>' + (eh ? '' : btn('dia', 'Hoje', '', '', false, '0')) + '</div>' + w + '</div>';
  }
  function cab(d) {
    var h = new Date().getHours(), n = '', pf = {}; try { n = root.VOPSPreposto.get().split(' ')[0]; pf = root.VOPSPreposto.perfil(); } catch (e) {}
    var g = d.g, idade = g ? (Date.now() - g.ts) / 60000 : 0, velho = g && st.dia === hoje() && idade > 30;
    var ja = link() && st.dia === hoje() && (d.todos || d.base.off) ? '<button type="button" class="ja" data-vod="ofvja"' + (auto.ja ? ' disabled aria-busy="true"' : '') + ' title="Atualizar o Offvoos agora" aria-label="' + (auto.ja ? 'Lendo o Offvoos' : 'Atualizar o Offvoos agora') + '">' + ic('refresh') + '</button>' : '';
    var pill = g ? '<span class="pill ' + (velho ? 'old' : 'ok') + '">' + ic(velho ? 'clock' : 'check') + '<span><b>Offvoos · ' + (g.src === 'offvoos-servidor' ? 'automático' : g.src === 'offvoos-equipe' ? 'equipe' : g.src === 'varios' ? 'várias leituras' : 'colado') + '</b><small>' + (d.todos ? g.n + ' de ' + d.todos.length + ' aeroportos · ' + (g.n > 1 ? 'mais antiga ' : '') : '') + (P.iso(new Date(g.ts)) === hoje() ? 'às ' + hm(g.ts) : 'em ' + P.br(P.iso(new Date(g.ts)))) + (velho ? ' · há ' + dur(idade) : '') + '</small></span>' + ja + '</span>' : '<span class="pill">' + ic('alert') + '<span><b>Programação não carregada</b><small>' + (ja ? 'Toque na seta ao lado ou cole a página' : 'Cole a página do Offvoos') + '</small></span>' + ja + '</span>';
    if (auto.erro && link()) pill += '<span class="pill old">' + ic('alert') + '<span><b>Leitura automática parada</b><small>' + esc(auto.erro) + '</small></span></span>';
    var pj = st.dia === hoje() ? '<button type="button" class="ja" data-vod="ptabre" title="Abrir o painel da Petrobras" aria-label="Atualizar pelo painel da Petrobras">' + ic('refresh') + '</button>' : '';
    if (!d.pt && pj) pill += '<span class="pill">' + ic('alert') + '<span><b>Petrobras</b><small>Toque na seta para conferir</small></span>' + pj + '</span>';
    if (d.pt) { var df = d.prog.filter(function (r) { return r.dif && r.dif.length; }).length, cf = d.prog.filter(function (r) { return r.dif && !r.dif.length; }).length, so = d.prog.filter(function (r) { return r.v.soPt; }).length;
      pill += '<span class="pill' + (df ? ' old' : '') + '">' + ic(df ? 'alert' : 'check') + '<span><b>Petrobras · ' + (g ? df ? df + (df === 1 ? ' diferença' : ' diferenças') : cf ? 'confere' : 'lida' : 'lida') + '</b><small>' + [(P.iso(new Date(d.pt.ts)) === hoje() ? 'das ' : 'de ' + P.br(P.iso(new Date(d.pt.ts))) + ' ') + hm(d.pt.ts), g && cf ? cf + (cf === 1 ? ' igual' : ' iguais') : '', so ? so + ' só nele' : ''].filter(Boolean).join(' · ') + '</small></span>' + pj + '</span>'; }
    return '<div class="vhead"><div><h2>' + (h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + (n ? ', ' + esc(n) : '') + '</h2><p>' + esc([pf.funcao, pf.empresa].filter(Boolean).join(' · ')) + (pf.funcao || pf.empresa ? ' · ' : '') + 'Visão operacional de ' + esc(d.base.nome) + '</p></div><div class="vsrc">' + pill + btn('colar', g ? 'Colar' : 'Colar programação', 'copy', g ? '' : 'p') + '</div></div>';
  }
  function stats(d) {
    var a = d.prog, c = function (f) { return a.filter(f).length; };
    return '<div class="stats">' + [['heli', c(function (r) { return !r.off; }), 'Voos programados'], ['check', a.concat(d.mine.filter(function (r) { return r.v.soMeu; })).filter(function (r) { return r.s === 'checkin'; }).length, 'Check-in aberto', 'g'], ['user', d.mine.filter(function (r) { return !r.off && r.s !== 'fim' && r.s !== 'pousou'; }).length, 'Em atendimento'], ['check', c(function (r) { return r.s === 'pousou' || r.s === 'fim'; }), 'Concluídos'], ['clock', c(function (r) { return r.s === 'voando'; }), 'Aguardando retorno']].map(function (x) { return '<div class="stat ' + (x[3] || '') + '"><i>' + ic(x[0]) + '</i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></div>'; }).join('') + '</div>';
  }
  function item(r) {
    var v = r.v, on = r.key === st.sel;
    return '<div class="flw"><button type="button" class="ln fl' + (on ? ' on' : '') + (r.off ? ' off' : '') + '" data-vod="sel" data-arg="' + esc(r.key) + '" aria-pressed="' + on + '"><span class="bx">' + (on ? ic('check') : '') + '</span><b class="hr">' + esc(r.etd || '—') + '</b><span><b>' + esc(titDest(v)) + (r.own ? ' <span class="tag me">Seu</span>' : '') + (v.soPt ? ' <span class="tag pt">Petrobras</span>' : '') + '</b><small>' + esc(infDest(v)) + '</small>' + (r.base && emTodos() ? '<small class="ap">' + esc(r.base.nome) + '</small>' : '') + paxTxt(r.px) + '</span><span><b>' + esc(v.prefix || '—') + '</b><small>' + esc(v.model) + '</small></span><span>' + esc(v.cia || '—') + '</span><span><span class="ch ' + r.cor + '">' + ic(r.ico) + esc(r.txt) + '</span></span><span' + (r.tc ? ' style="color:var(--v' + r.tc + ')"' : '') + '>' + esc(r.tempo) + (r.risco ? '<small style="color:var(--vy)">aeronave: risco</small>' : '') + (r.dif && r.dif.length ? '<small style="color:var(--vy)">Petrobras difere</small>' : '') + '</span></button><button type="button" class="vab" data-vod="ver" data-arg="' + esc(r.key + '|' + (v.num || '')) + '" aria-label="Abrir o voo ' + esc([titDest(v), r.etd].filter(Boolean).join(', ')) + '">Abrir</button></div>';
  }
  function visiveis(d) {
    var B = root.VOPSBusca, Q = B ? B.palavras(st.busca) : [];
    return (st.aba === 'meus' ? d.mine : d.prog).filter(function (r) {
      if (st.filtro !== 'all' && r.grupo !== st.filtro) return false;
      r.px = []; if (!Q.length) return true; var v = r.v, txt = B.norm([r.base && emTodos() ? [r.base.nome, r.base.cid, r.base.icao].join(' ') : '', v.num, v.prefix, v.model, v.cia, v.unit, titDest(v), nomeDest(v), subDest(v), r.txt, r.etd, String(v.prefix || '').replace(/-/g, ''), P.br(st.dia)].join(' '));
      if (r.own && B.norm(st.busca).length > 2) { r.px = B.doVoo(st.busca, r.own.id).pax; if (r.px.length) return true; }
      return Q.every(function (t) { return txt.indexOf(t) >= 0; });
    });
  }
  /* Passageiros achados pela busca, só nos voos da própria pessoa. */
  function paxTxt(L) { return L && L.length ? L.slice(0, 4).map(function (p) { return '<small class="bpx">' + ic('user') + '<span>' + esc(p.n) + ' · ' + p.v + (p.e ? ' · ' + esc(p.e) : '') + '</span></small>'; }).join('') + (L.length > 4 ? '<small class="bpx"><span>e mais ' + (L.length - 4) + '</span></small>' : '') : ''; }
  function outrosDias(d) {
    var B = root.VOPSBusca; if (!B) return [];
    var tela = (d.todos || [d]).map(function (x) { return x.base.icao; });
    return B.procura(st.busca, { dia: st.dia, grupo: st.filtro, soMeus: st.aba === 'meus', tem: function (b, k) { return k === st.dia && tela.indexOf(b) >= 0; } });
  }
  function achado(x) {
    return '<div class="flw"><div class="ach"><b>' + esc([P.br(x.dia), x.h].filter(Boolean).join(' · ')) + (x.id ? ' <span class="tag me">Seu</span>' : '') + (x.sit ? ' <span class="ch">' + esc(x.sit) + '</span>' : '') + '</b><b>' + esc(x.tit) + '</b><small>' + esc(x.sub) + '</small>' + (x.nome ? '<small class="ap">' + esc(x.nome) + '</small>' : '') + paxTxt(x.pax) + '</div>'
      + '<button type="button" class="vab" data-vod="achado" data-arg="' + esc(x.id ? 'm|' + x.id + (x.livre ? '|l' : '') : 'p|' + x.ref) + '" aria-label="Abrir o voo ' + esc([x.tit, P.br(x.dia), x.h].filter(Boolean).join(', ')) + '">Abrir</button></div>';
  }
  /* Na primeira busca, completa neste aparelho as listas de passageiros dos voos antigos. */
  var li = { on: 0, em: 0, falhou: 0 };
  function listasAntigas() {
    var L = root.VOPSListas; if (!L || !L.completa || li.on || Date.now() - li.em < 60000) return;
    li.on = 1; li.em = Date.now();
    L.completa().catch(function () { return { leu: 0, falhou: 1 }; }).then(function (r) { li.on = 0; li.falhou = r.falhou; pintaBusca(); });
  }
  function pintaBusca() { var e = doc.getElementById('vod-res'); if (e) e.innerHTML = corpo(dados()); }
  function lista(d) {
    var f = [['all', 'Todos'], ['MODEC', 'MODEC'], ['SBM', 'SBM'], ['Outros', 'Outros']].map(function (x) { return btn('filtro', x[1], '', 'f' + (st.filtro === x[0] ? ' on' : ''), false, x[0]); }).join('');
    return '<section class="card"><div class="tabs">' + btn('aba', 'Programação', '', st.aba === 'prog' ? 'on' : '', false, 'prog') + btn('aba', 'Meus voos (' + d.mine.length + ')', '', st.aba === 'meus' ? 'on' : '', false, 'meus') + '<div class="fil">' + f + '<label>' + ic('search') + '<input id="vod-search" type="search" autocomplete="off" placeholder="Voo ou passageiro, qualquer dia" aria-label="Buscar voo ou passageiro em qualquer dia" value="' + esc(st.busca) + '"></label></div></div><div id="vod-res">' + corpo(d) + '</div></section>';
  }
  function corpo(d) {
    var l = visiveis(d), tot = st.aba === 'meus' ? d.mine : d.prog, h = '';
    ['MODEC', 'SBM', 'Outros'].forEach(function (g) {
      var a = l.filter(function (r) { return r.grupo === g; }); if (!a.length) return;
      var ab = st.busca || st.filtro !== 'all' || !st.fechado[g];
      h += '<button type="button" class="grp" data-vod="grupo" data-arg="' + g + '" aria-expanded="' + !!ab + '"><b>' + g + '</b><span class="mut">(' + a.length + (a.length === 1 ? ' voo' : ' voos') + ')</span>' + ic('chev') + '</button>' + (ab ? a.map(item).join('') : '');
    });
    var q = st.busca.trim(), longa = root.VOPSBusca && root.VOPSBusca.norm(q).length > 2, out = longa ? outrosDias(d) : [], res = '';
    if (longa) {
      var vis = out.slice(0, st.max);
      res = (out.length ? '<div class="grp out"><b>' + (out.some(function (x) { return x.dia === st.dia; }) ? 'Mais resultados' : 'Outros dias') + '</b><span class="mut">(' + out.length + (out.length === 1 ? ' voo' : ' voos') + ')</span></div>' + vis.map(achado).join('') + (out.length > vis.length ? '<div class="foot">' + btn('maisbusca', 'Mostrar mais (' + (out.length - vis.length) + ')', 'down') + '</div>' : '') : '')
        + '<div class="foot mut" role="status">' + (li.on ? 'Lendo as listas de passageiros dos voos antigos… ' : li.falhou ? 'Algumas listas antigas de passageiros não puderam ser lidas agora. ' : '') + 'Passageiros: só os dos seus voos.</div>';
    }
    if (!h && q) h = '<div class="no' + (out.length ? ' cur' : '') + '"><b>' + (out.length ? 'Nada na lista de ' + P.br(st.dia) + ', mas achei ' + (out.length === 1 ? 'este' : 'estes') : li.on ? 'Procurando…' : 'Nenhum voo' + (longa ? ' ou passageiro' : '') + ' encontrado') + '</b>' + (out.length || li.on ? '' : '<p>' + (longa ? st.filtro !== 'all' || st.aba === 'meus' ? 'A busca está olhando só ' + [st.aba === 'meus' ? 'os seus voos' : '', st.filtro !== 'all' ? 'o filtro ' + st.filtro : ''].filter(Boolean).join(' e ') + '.' : 'Confira se está escrito certo.' : 'Escreva 3 letras ou mais para procurar nos outros dias.') + '</p>') + '</div>';
    if (!h) {
      if (tot.length) h = '<div class="no"><b>Nenhum voo com esse filtro</b></div>';
      else if (st.aba === 'meus') h = '<div class="no"><b>Você ainda não tem voos neste dia</b><p>Assuma um voo da programação ou comece por um manifesto.</p><div class="row">' + btn('novo', 'Novo voo pelo manifesto', 'plus') + '</div></div>';
      else h = '<div class="no"><b>A programação deste dia ainda não foi carregada</b><p>' + (d.base.off ? (d.todos ? 'Abra a página de todos os voos' : 'Abra a página de ' + esc(d.base.nome)) + ' no Offvoos, copie tudo e cole aqui. O V-OPS monta a lista.' : 'O Offvoos não tem página para este aeroporto. Você ainda pode começar pelo manifesto.') + '</p><div class="row">' + (d.base.off ? btn('colar', 'Colar programação', 'copy', 'p') : '') + btn('novo', 'Novo voo pelo manifesto', 'plus') + '</div></div>';
    }
    return (l.length ? '<div class="ln hd"><span></span><span>Hora</span><span>Unidade / Destino</span><span>Aeronave</span><span>Empresa</span><span>Status</span><span>Tempo</span></div>' : '') + h + res
      + (d.g && st.aba === 'prog' ? '<div class="foot mut">' + (d.faltam && d.faltam.length ? '<b>Sem programação carregada neste dia: ' + esc(d.faltam.join(', ')) + '.</b> ' : '') + (d.g.ignorados ? '<b>' + d.g.ignorados + ' voo(s) não puderam ser lidos.</b> ' : '') + (d.pt ? 'O painel da Petrobras, colado por você, só confere e completa. ' : '') + 'Fonte: Offvoos' + (d.g.src === 'offvoos-servidor' ? ', leitura automática da sua conta' : d.g.src === 'offvoos-equipe' ? ', recebido da equipe' : d.g.src === 'varios' ? ', por leituras diferentes' : ', colado por você') + '. É informativo: confirme com a companhia antes de agir.</div>' : '');
  }
  /* Voo saindo de aeroporto fora do costume da unidade. */
  function avSai(r, o) {
    var C = root.VOPSCadastro, d = r.v.dests[0], b = o && o.m.sai || r.base && r.base.icao, c = ''; if (!C || !b || r.v.dests.length !== 1) return '';
    try { c = C.incomum(r.v.unit || d.c, b, st.dia); } catch (e) {} if (!c || (o && (o.m.tv || o.m.saiOk))) return '';
    return '<div class="rw" style="color:var(--vy);align-items:flex-start">' + ic('alert') + '<span>Sai de ' + esc(C.nomeAero(b)) + ', mas esta unidade normalmente sai de ' + esc(c) + '. Confira o tempo de voo.</span></div>';
  }
  function painel(r, d) {
    if (!r) return '<section class="card pad"><h3>Voo selecionado</h3><div class="mut">Toque em Abrir para ver um voo, ou no próprio voo para deixar os detalhes aqui.</div></section>';
    var v = r.v, o = r.own, h = detalhe(r, d, 'Voo selecionado');
    var no = !o, lim = o && !o.f.fin && o.f.orig && o.f.orig.src === 'programacao' && !(o.f.ida || []).length && !(o.f.ret || []).length && !(o.f.man && o.f.man.ci) && !(o.f.cars || []).length;
    h += '<section class="card pad"><h3>Ações do voo</h3><div class="act">' + (no ? btn('assumir', 'Assumir este voo', 'plus', 'p', r.off) : btn('ir', 'Abrir este voo', 'arrow', 'p', false, 'checkin') + btn('ir', 'Status do Voo', 'pulse', '', false, 'status'))
      + btn('ir', 'Importar manifesto (PDF/Texto)', 'file', '', no, 'manifesto') + btn('ir', 'Adicionar passageiros manualmente', 'user', '', no, 'manual') + btn('ir', 'Gerar desembarque', 'down', '', no, 'desemb')
      + (r.grupo === 'MODEC' ? btn('ir', 'Abrir V-Drops (formulário do Teams)', 'share', '', no, 'vdrops') : '') + (lim ? btn('largar', 'Deixar este voo', 'undo') : '') + '</div>'
      + (no ? '<div class="mut" style="margin-top:10px">' + (r.off ? 'Este voo foi ' + r.txt.toLowerCase() + ' na programação.' : 'Assuma o voo para liberar as outras ações.') + '</div>' : '') + '</section>';
    return h;
  }
  /* Só leitura: o que se sabe do voo. Serve ao painel do lado e à janela do botão "Abrir". */
  function detalhe(r, d, tit) {
    var v = r.v, o = r.own, m = o ? o.m : { unit: v.unit, cia: v.cia, atend: v.num, tipo: v.num ? 'PE' : '' }, etd = P.min(r.etd), ld = lead(m), ci = o && o.f.man && o.f.man.ci || '';
    var k = o && o.fase ? o.fase.k : '', dec = !!r.dep || r.s === 'voando' || r.s === 'pousou', pou = r.s === 'pousou', fim = dec || ['ckfim', 'embarque', 'acionamento'].indexOf(r.s) >= 0 || (o && o.f.gen), abre = fim || r.s === 'checkin' || !!ci || k === 'ci-and';
    var h = '<section class="card pad sel"><div class="tt"><h3 style="margin:0">' + tit + '</h3><span><span class="tag ' + (r.grupo === 'SBM' ? 'sbm' : '') + '">' + r.grupo + '</span>' + (o ? ' <span class="tag me">Seu</span>' : '') + '</span></div><div class="un">' + esc([titDest(v), infDest(v)].filter(Boolean).join(' · ')) + '</div>'
      + (d.todos && r.base ? '<div class="rw mut">' + ic('home') + '<span>Sai de <b>' + esc(r.base.nome) + '</b> · ' + esc(r.base.icao) + '</span></div>' : '') + '<div class="rw mut">' + ic('clock') + '<span>' + P.br(st.dia) + ' · Saída <b>' + esc(r.etd || '—') + '</b>' + (ci ? ' · Check-in <b>' + esc(ci) + '</b>' : etd != null && ld ? ' · Check-in previsto <b>' + P.hm(etd - ld) + ' às ' + P.hm(etd - 40) + '</b>' : '') + '</span></div>' + (v.num ? '<div class="rw mut">' + ic('file') + '<span>Atendimento ' + esc(v.num) + '</span></div>' : '')
      + avSai(r, o)
      + (v.soPt ? '<div class="rw mut">' + ic('alert') + '<span>Este voo está só no painel da Petrobras' + (r.fg ? ', não no Offvoos' : '') + '. ' + (v.sitPt ? 'Situação lá: ' + esc(v.sitPt) + '. ' : '') + 'O painel copiado não informa o prefixo da aeronave.</span></div>' : '')
      + (r.dif ? r.dif.length ? '<div class="rw" style="color:var(--vy);align-items:flex-start">' + ic('alert') + '<span>O painel da Petrobras das ' + hm(r.fp.ts) + ' mostra ' + esc(r.dif.join('; ')) + '. Confirme com a companhia.</span></div>' : '<div class="rw" style="color:var(--vg)">' + ic('check') + '<span>Confere com o painel da Petrobras das ' + hm(r.fp.ts) + '.</span></div>' : '')
      + (o && v.etd && !v.soMeu && o.m.etd !== v.etd ? '<div class="rw" style="color:var(--vy)">' + ic('alert') + '<span>' + (v.soPt ? 'Na Petrobras' : 'No Offvoos') + ' a saída está às ' + esc(v.etd) + '; no seu voo, ' + esc(o.m.etd || 'sem horário') + '.</span></div>' : '')
      + (o && v.prefix && !v.soMeu && o.m.prefix && o.m.prefix !== v.prefix ? '<div class="rw" style="color:var(--vy)">' + ic('alert') + '<span>No Offvoos a aeronave é ' + esc(v.prefix) + '; no seu voo, ' + esc(o.m.prefix) + '.</span></div>' : '')
      + '<div class="rw sp"><span><b>' + esc(v.prefix || 'Aeronave —') + '</b><br><span class="mut">' + esc(v.model) + '</span></span><b>' + esc(v.cia || '—') + '</b></div>' + P.radar(v.prefix, r.etd, st.dia, minutos(o ? o.m : m, o ? o.f.orig : { base: r.base && r.base.icao || '' }), o && !r.off ? o.id : '')
      + (r.off ? '<div class="rw" style="color:var(--vr)">' + ic('x') + '<b>' + esc(r.txt) + '</b></div>' : '<ol class="tl">' + [['Check-in aberto', abre], ['Check-in concluído', fim], ['Decolagem', dec, r.dep], ['Pouso', pou, v.pouso || (v.pousoPrev ? '~' + v.pousoPrev : '')]].map(function (x) { return '<li class="' + (x[1] ? 'd' : '') + '">' + x[0] + (x[2] ? '<br>' + esc(x[2]) : '') + '</li>'; }).join('') + '</ol>') + '</section>';
    var a = r.aer;
    if (v.prefix && !v.soMeu && !v.pv) {
      h += '<section class="card pad"><h3>Aeronave ' + esc(v.prefix) + '</h3>' + (a.voo ? '<div class="rw"><span>' + ic('undo') + '</span><span><b>Voo anterior</b><br><span class="mut">' + esc(a.ant) + '</span></span></div>' : '')
        + '<div class="rw"><span style="color:var(--v' + (a.k === 'voltou' || a.k === 'apertado' || a.voo && a.voo.sit === 'pousou' ? 'g' : 'y') + ')">' + ic(a.voo && a.voo.sit === 'pousou' ? 'check' : a.k === 'livre' ? 'heli' : 'clock') + '</span><span>' + esc(a.txt) + (a.pronta ? '<br><span class="mut">Com 30 a 40 min em solo, fica pronta entre ' + a.pronta.replace(' a ', ' e ') + '.</span>' : '') + '</span></div>'
        + (r.risco ? '<div class="rw" style="color:var(--vy)">' + ic('alert') + '<b>' + (a.k === 'apertado' ? 'Tempo apertado para a saída das ' + esc(r.etd) + '.' : 'Risco de atraso' + (a.atraso ? ': cerca de ' + dur(a.atraso) + ' ou mais.' : '.')) + '</b></div>' : '') + '</section>';
    }
    return h + cadastro(v);
  }
  function minutos(m, orig) { try { return P.min(String(tvoo(m, UN[m.unit], orig)).replace(/^(\d):/, '0$1:')) || 0; } catch (e) { return 0; } } /* eslint-disable-line no-undef */
  function cadastro(v) { try { return root.VOPSCadastro ? root.VOPSCadastro.painel(v.unit, st.dia, v.dests.map(function (d) { return d.n; }).concat(v.dests.map(function (d) { return d.c; }))) : ''; } catch (e) { return ''; } }
  function msgText(k, f) {
    var m = f && f.m || {}, p = m.prefix || 'aeronave a confirmar', e = m.etd || 'horário a confirmar', u = m.unit || 'unidade', h = new Date().getHours(), s = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    if (k === 'confirm') return s + '! Favor confirmar a equipe e o horário de apresentação do voo ' + p + ' (' + u + '), ETD ' + e + '.';
    if (k === 'update') return 'Atenção: confirme a programação do voo ' + p + ' (' + u + '). ETD atual: ' + e + '.';
    return 'Equipe do voo ' + p + ' (' + u + '), favor confirmar o transporte e o ponto de encontro para ETD ' + e + '.';
  }
  function mensagens(o) { return rec('com', 'Comunicação rápida', ['', ''], [['confirm', 'Confirmação de equipe'], ['update', 'Atualização de programação'], ['transport', 'Confirmação de transporte']].map(function (x) { return '<div class="avs"><div class="rw" style="justify-content:space-between;margin:0"><b>' + x[1] + '</b>' + btn('copiar', 'Copiar', 'copy', '', false, x[0]) + '</div><div class="mut" style="margin-top:6px">' + esc(msgText(x[0], o)) + '</div></div>'; }).join('')); }
  function alertas(d) {
    var a = [], eh = st.dia === hoje(), nv = [];
    if (eh) d.mine.forEach(function (r) { avisos(r.own.id).forEach(function (x) { nv.push([hm(x.ts) + ' · ' + [unTela(r.own.m.unit), r.v.prefix].filter(Boolean).join(' · '), x.t, 'sel', r.key, x.n, x.ts]); }); });
    nv.sort(function (x, y) { return y[5] - x[5]; });
    if (eh) { try { AG21.lista().slice(0, 4).forEach(function (t) { a.push([t.voo, t.texto, 'tarefa', t.id, t.severidade === 'agora' || t.severidade === 'urgente' ? 'y' : '']); }); } catch (e) {} } /* eslint-disable-line no-undef */
    d.mine.forEach(function (r) {
      var n = [r.v.prefix, titDest(r.v)].filter(Boolean).join(' · ');
      if (r.off && !r.own.f.tr && !r.own.f.fin) a.unshift([n, (r.v.soPt ? 'O painel da Petrobras' : 'O Offvoos') + ' mostra este voo como ' + r.txt.toLowerCase() + '. Confirme com a companhia.', 'sel', r.key, 'r']);
      else if (r.risco && r.s !== 'fim') a.unshift([n, 'Aeronave: ' + r.aer.txt.charAt(0).toLowerCase() + r.aer.txt.slice(1) + ' ' + (r.aer.k === 'apertado' ? 'Tempo apertado.' : 'Risco de atraso.'), 'sel', r.key, 'y']);
    });
    var nA = Math.min(a.length, 5) + Math.min(nv.length, 6), gr = a.slice(0, 5).concat(nv.slice(0, 6)).some(function (x) { return x[4] === 'y' || x[4] === 'r'; });
    return rec('ale', 'Alertas dos seus voos', [nA ? nA + (nA === 1 ? ' alerta' : ' alertas') : 'Nenhum', gr ? 'ruim' : ''], (a.concat(nv).length ? a.slice(0, 5).concat(nv.slice(0, 6)).map(function (x) { return '<div class="avs"><div class="rw" style="margin:0;align-items:flex-start"><span style="color:var(--v' + (x[4] || 'g') + ')">' + ic(x[4] === 'y' || x[4] === 'r' ? 'alert' : 'bell') + '</span><span style="flex:1"><b>' + esc(x[0]) + '</b><br><span class="mut">' + esc(x[1]) + '</span></span>' + btn(x[2], 'Ver', '', '', false, x[3]) + '</div></div>'; }).join('') : '<div class="mut">Nada pendente nos seus voos agora.</div>'));
  }
  function aeroportos(d) {
    return rec('aps', 'Aeroportos', [String(d.todos.length), ''], d.todos.map(function (x) {
      var a = A.dados(x.base.icao), m = a.metar ? A.metar(a.metar) : null, n = x.prog.filter(function (r) { return !r.off; }).length;
      return '<div class="avs"><div class="rw" style="margin:0;justify-content:space-between"><span><b>' + esc(x.base.nome) + '</b> <span class="mut">' + x.base.icao + '</span><br><span class="mut">' + (x.prog.length ? n + (n === 1 ? ' voo' : ' voos') + (x.g ? ' · Offvoos ' + (P.iso(new Date(x.g.ts)) === hoje() ? 'das ' + hm(x.g.ts) : 'de ' + P.br(P.iso(new Date(x.g.ts)))) : ' · sem Offvoos') : x.g ? 'Nenhum voo na leitura das ' + hm(x.g.ts) : 'Programação não carregada') + (m ? '<br>' + esc(m.tipo) + ' ' + hm(m.ts) + (A.velho(m) ? ' (vencido)' : ': ' + esc(A.resumo(m))) : '') + '</span></span>' + btn('soeste', 'Ver', '', '', false, x.base.icao) + '</div></div>';
    }).join('') + '<div class="mut" style="margin-top:8px">Toque em Ver para abrir só aquele aeroporto, com METAR, TAF e NOTAM.</div>');
  }
  function aeroporto(d) {
    if (d.todos) return aeroportos(d);
    var i = d.base.icao, a = A.dados(i), k = A.chaves(), m = a.metar ? A.metar(a.metar) : null, t = a.taf ? A.taf(a.taf) : null, ns = a.notams, e = A.estado(ns || [], i), vig = (ns || []).filter(function (n) { return n.loc === i && A.vigente(n, Date.now()); });
    var dh = function (x) { return x ? String(new Date(x).getDate()).padStart(2, '0') + '/' + String(new Date(x).getMonth() + 1).padStart(2, '0') + ' ' + hm(x) : '—'; };
    return rec('con', 'Condição do aeroporto', [e.txt, e.k === 'fech' || e.k === 'restr' ? 'ruim' : ''], '<span class="ch ' + (e.k === 'fech' ? 'r' : e.k === 'restr' ? 'y' : '') + '">' + esc(e.txt) + '</span><div style="margin-top:8px" class="mut">' + esc(e.motivo) + '</div>'
      + '<div style="margin-top:12px">' + (m ? '<b>' + esc(m.tipo) + ' ' + i + ' · ' + dh(m.ts) + '</b>' + (A.velho(m) ? ' <span class="ch y">vencido</span>' : '') + '<div>' + esc(A.resumo(m)) + '</div><code>' + esc(m.raw) + '</code><div class="mut" style="margin-top:4px">Fonte: ' + (a.metSrc === 'colado' ? 'colado por você' : 'REDEMET') + '</div>' : '<span class="mut">Sem METAR. ' + (k.redemet ? '' : 'Falta a chave da REDEMET em Configurações, ou cole a mensagem.') + '</span>') + (a.metErr ? '<div style="color:var(--vy)">' + esc(a.metErr) + '</div>' : '') + '</div>'
      + (t ? '<details><summary>TAF · ' + dh(t.de) + ' até ' + dh(t.ate) + (t.ate < Date.now() ? ' (vencido)' : '') + '</summary>' + t.partes.map(function (p) { return '<div style="margin-bottom:6px"><b>' + esc(p.titulo) + '</b> <span class="mut">' + dh(p.de) + (p.ate ? ' a ' + dh(p.ate) : '') + '</span><br>' + esc(A.resumo(p)) + '</div>'; }).join('') + '<code>' + esc(t.raw) + '</code></details>' : '')
      + (ns ? '<details><summary>NOTAM em vigor (' + vig.length + ')</summary>' + (vig.map(function (n) { return '<div style="margin-bottom:8px"><b>' + esc(n.n) + '</b> <span class="mut">até ' + (n.ate >= 4102444800000 ? 'permanente' : dh(n.ate) + (n.est ? ' (estimado)' : '')) + '</span><code>' + esc(n.e) + '</code></div>'; }).join('') || '<div class="mut">Nenhum em vigor na última consulta. Isso não confirma aeroporto aberto.</div>') + '</details>' : '<div class="mut" style="margin-top:8px">NOTAM: ' + (k.aisKey ? 'ainda não consultado.' : 'falta a chave do AISWEB em Configurações.') + '</div>') + (a.notErr ? '<div style="color:var(--vy)">' + esc(a.notErr) + '</div>' : '')
      + '<div class="row" style="margin-top:12px">' + btn('metar', 'Colar METAR/TAF', 'copy') + (k.redemet || k.aisKey ? btn('tempo', 'Atualizar', 'refresh') : btn('cfg', 'Configurar chaves', 'sliders')) + '</div>');
  }
  function render() {
    var host = doc.getElementById('app'); if (!host) return;
    if (!P || !A) { host.innerHTML = '<section id="vod"><div class="card pad">O Dashboard não carregou por completo. Atualize a página.</div></section>'; return; }
    if (!st.dia) st.dia = hoje();
    var d = dados(), r = achar(d); if (!r) st.sel = '';
    host.innerHTML = '<section id="vod">' + topo(d) + cab(d) + stats(d) + '<div class="lay"><div style="min-width:0">' + lista(d) + '</div><aside class="' + (r ? 'has' : '') + '">' + painel(r, d) + alertas(d) + (r && r.own ? mensagens(r.own) : '') + aeroporto(d) + '</aside></div></section>';
  }

  /* ---------- janelas ---------- */
  function fechar() { var x = doc.getElementById('vod-ov'); if (x) x.remove(); st.dlg = ''; }
  function janela(k, html) { fechar(); var x = doc.createElement('div'); x.id = 'vod-ov'; x.className = 'vod-ov'; x.innerHTML = '<div class="bxx" role="dialog" aria-modal="true">' + html + '</div>'; doc.body.appendChild(x); st.dlg = k; var f = x.querySelector('textarea,input'); if (f) f.focus(); }
  var PT = 'https://transporteaereo.petrobras.com.br/A18040_App/Generic?PageUrl=paineldevoos&MenuName=Painel%20de%20voos';
  function dlgColar() {
    var b = A.atual();
    janela('colar', '<h3>Colar a programação</h3><b>Offvoos</b> <span class="mut">(principal)</span><ol style="padding-left:20px;margin:8px 0"><li>Abra a ' + (emTodos() ? 'página de ' : '<a href="https://offvoos.com.br/' + esc(b.off || '') + '" target="_blank" rel="noopener noreferrer">página de ' + esc(b.cid || b.nome) + '</a> ou a de ') + '<a href="https://offvoos.com.br/voos" target="_blank" rel="noopener noreferrer">todos os voos</a>. O V-OPS separa cada voo no aeroporto certo.</li><li>No computador: Ctrl+A e Ctrl+C. No celular: segure o dedo no texto, "Selecionar tudo", "Copiar".</li><li>Volte aqui e cole.</li></ol><b>Painel da Petrobras</b> <span class="mut">(complemento)</span>' + dicaPainel() + '<p style="margin:4px 0 10px">Ou, no computador: abra o <a href="' + esc(PT) + '" target="_blank" rel="noopener noreferrer">Painel de voos</a>, espere a lista aparecer na aba <b>Partidas</b>, copie tudo e cole aqui também. Ele confere o Offvoos e acrescenta o que faltar, sem trocar nada.</p><textarea id="vod-tx" placeholder="Cole aqui a página inteira. O V-OPS reconhece de qual site veio." aria-label="Texto da página copiada"></textarea><div id="vod-er" role="alert" style="margin-top:6px"></div><div class="row" style="margin-top:12px">' + btn('lerprog', 'Montar a lista', 'check', 'p') + btn('fechar', 'Cancelar', 'x') + '</div>');
  }
  function aviso(t) { var e = doc.getElementById('vod-er'); if (e) e.innerHTML = '<div class="w">' + esc(t) + '</div>'; else say(t); }
  function lerProg(t, de) {
    if (!String(t).trim()) return aviso('Cole o texto da página primeiro.');
    var r = P.parseOffvoos(t); if (!r.flights.length) { var q = P.parsePetrobras(t); if (q.total) return lerPetro(q); }
    if (!r.flights.length) return aviso('Não achei voos nesse texto. Copie a página inteira do aeroporto e tente de novo.');
    if (r.base) { if (!A.base(r.base)) A.incluir(r.base); r.base = (A.base(r.base) || { icao: r.base }).icao; }
    if (de) r.base = r.base || de;
    var sep = P.porBase(r), dia = r.date || st.dia, icaos = Object.keys(sep.bases), fora = Object.keys(sep.outros).reduce(function (n, k) { return n + sep.outros[k]; }, 0);
    if (sep.semBase.length) return perguntaBase(sep.semBase.length);   /* nunca supõe Jacarepaguá */
    var meus6 = icaos.filter(function (i) { return A.base(i); }); icaos.forEach(function (i) { if (!A.base(i)) fora += sep.bases[i].length; });
    if (!meus6.length) return aviso('Estes voos são de aeroportos que não estão no seu V-OPS. Para usar, escolha "Outro aeroporto…" na lista de aeroportos.');
    var ts = Date.now(), total = 0;
    for (var i = 0; i < meus6.length; i++) { if (!guardar(meus6[i], dia, { src: 'offvoos-colado', ts: ts, ignorados: meus6.length === 1 ? r.ignorados : 0, flights: sep.bases[meus6[i]] })) return aviso('Não foi possível salvar neste aparelho.'); total += sep.bases[meus6[i]].length; }
    var eu = A.atual().icao, vai = meus6.indexOf(eu) >= 0 ? eu : r.base && meus6.indexOf(r.base) >= 0 ? r.base : meus6[0];
    if (!emTodos() && (meus6.length === 1 || vai !== eu)) A.escolher(vai);
    st.dia = dia; st.aba = 'prog'; st.sel = '';
    meus6.reduce(function (p, k) { return p.then(function () { return manda(k, dia); }).catch(function () {}); }, Promise.resolve());
    fechar(); render();
    say((meus6.length === 1 ? total + ' voos de ' + A.base(vai).nome : total + ' voos separados em ' + meus6.length + ' aeroportos') + ' em ' + P.br(dia) + (fora ? ' · ' + fora + ' de outros aeroportos, fora da lista' : '') + (r.ignorados ? ' · ' + r.ignorados + ' não lidos' : ''));
  }
  function perguntaBase(n) {
    var e = doc.getElementById('vod-er'); if (!e) return;
    e.innerHTML = '<div class="w" style="display:block"><b>De qual aeroporto é esta lista?</b><p style="margin:4px 0 8px">O texto colado não diz o aeroporto de ' + n + (n === 1 ? ' voo' : ' voos') + '. Escolha para eu não pôr no lugar errado.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">' + A.bases().map(function (b) { return btn('progde', esc(b.nome), '', '', false, b.icao); }).join('') + '</div></div>';
    e.scrollIntoView({ block: 'nearest' });
  }

  /* Confere e guarda a lista do painel da Petrobras. Serve para o texto colado e para o botão do navegador. */
  function guardaPetro(q) {
    var nao = function (m) { return { ok: false, msg: m }; };
    if (!q.lidos) return nao(q.fora ? 'Este painel não tem voos dos aeroportos do V-OPS agora.' : 'Reconheci o painel da Petrobras, mas não consegui ler os voos. No celular, a página não mostra o aeroporto: use a seta da Petrobras no Dashboard. No computador, espere a lista carregar e tente de novo.');
    if (P.pareceChegadas(q)) return nao('Os horários parecem ser da aba Chegadas. No painel da Petrobras, toque em Partidas e tente de novo.');
    if (!P.gravarPt(q)) return nao('Não foi possível salvar neste aparelho.');
    var b = A.atual(), td = emTodos(), D = {}, n = 0; (td ? A.bases() : [b]).forEach(function (x) { var y = q.bases[x.icao] || {}; Object.keys(y).forEach(function (k) { D[k] = (D[k] || []).concat(y[k]); }); }); var dias = Object.keys(D).sort(); dias.forEach(function (k) { n += D[k].length; });
    return { ok: true, dias: dias, msg: 'Painel da Petrobras: ' + q.lidos + ' voos lidos, ' + n + ' de ' + (td ? 'todos os aeroportos' : b.nome) + (q.ignorados ? ' · ' + q.ignorados + ' não lidos' : '') };
  }
  function lerPetro(q) {
    var r = guardaPetro(q); if (!r.ok) return aviso(r.msg);
    if (r.dias.length && r.dias.indexOf(st.dia) < 0) st.dia = r.dias[0]; st.aba = 'prog';
    fechar(); render(); say(r.msg);
  }
  /* Botão "Enviar ao V-OPS" no painel da Petrobras (assistant/vops-painel-petrobras.user.js). Conversa por atributos deste elemento.
     Quem está no meio de outra coisa não é interrompido: a lista é guardada e a tela só muda se estiver livre. */
  var ponte = null;
  function recebePainel(v) {
    var q = P && A && typeof v.texto === 'string' && v.texto.length < 400000 ? P.parsePetrobras(v.texto) : null;
    var r = q && q.total ? guardaPetro(q) : { ok: false, msg: 'O V-OPS não reconheceu a lista. Espere ela carregar e tente de novo.' };
    if (r.ok) { if (st.dlg === 'colar') fechar(); if (livre()) render(); say(r.msg); }
    return r;
  }
  function ligaPonte() {
    if (!doc.documentElement || !root.MutationObserver) return;
    ponte = doc.createElement('div'); ponte.id = 'vops-painel-ptbr'; ponte.hidden = true; doc.documentElement.appendChild(ponte);
    new root.MutationObserver(function () {
      var v; try { v = JSON.parse(ponte.getAttribute('data-envio')); } catch (e) { return; }
      if (!v || !v.id) return;
      var r = recebePainel(v); ponte.setAttribute('data-resposta', JSON.stringify({ id: v.id, ok: r.ok, msg: r.msg }));
    }).observe(ponte, { attributes: true, attributeFilter: ['data-envio'] });
  }
  function temBotao() { return !!(ponte && ponte.getAttribute('data-script')); }
  function dicaPainel() { return '<div style="margin:8px 0">' + btn('ptabre', temBotao() ? 'Abrir o painel e enviar' : 'Enviar com um toque', 'refresh') + '</div>'; }
  /* Pelo ícone do Firefox: abre nesta janela. Só sai depois que o script confirma que sabe disso, senão o "Voltar" dele fecharia o V-OPS. */
  function painelAqui() {
    var ate = Date.now() + 2000; ponte.removeAttribute('data-aqui'); ponte.setAttribute('data-abriu', 'aqui ' + Date.now());
    (function olha() {
      if (!ponte.getAttribute('data-aqui')) { if (Date.now() < ate) return setTimeout(olha, 50); ponte.setAttribute('data-abriu', String(Date.now())); root.open(PT, '_blank', 'noopener'); return; }
      try { root.sessionStorage.setItem(K_VOLTA, String(Date.now())); } catch (e) {}
      root.location.href = PT;
    })();
  }
  /* Na volta do painel, a página abre do zero: mostra de novo o Dashboard, de onde a pessoa saiu. */
  function volta() {
    var t = 0; try { t = Number(root.sessionStorage.getItem(K_VOLTA)); root.sessionStorage.removeItem(K_VOLTA); } catch (e) {}
    if (t && Date.now() - t < 36e5 && !root.location.hash) root.nav('dash');
  }
  /* Seta da Petrobras: com o script instalado, abre o painel; sem ele, mostra como instalar neste aparelho. */
  function abrePainel() {
    if (temBotao()) { if (st.dlg === 'colar') fechar(); if (root.VOPSInstalar.mesmaJanela()) return painelAqui(); ponte.setAttribute('data-abriu', String(Date.now())); root.open(PT, '_blank', 'noopener'); return; }
    var ua = root.navigator.userAgent, ip = /iPhone|iPad|iPod/i.test(ua) || /Macintosh/i.test(ua) && root.navigator.maxTouchPoints > 1, an = /Android/i.test(ua), ff = /Firefox\//i.test(ua), app = root.navigator.standalone === true || !!(root.matchMedia && root.matchMedia('(display-mode: standalone)').matches);
    var A1 = function (u, t) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + t + '</a>'; }, ext = ip ? 'Userscripts' : 'Tampermonkey';
    /* Ícone da tela de início do iPhone: scripts não rodam ali, então nada de passos de instalação. */
    if (ip && app) {
      janela('petro', '<h3>O painel da Petrobras abre pelo Safari</h3><p style="margin:0 0 12px">O ícone da tela de início do iPhone não roda scripts. Não precisa instalar nada de novo: abra o V-OPS no Safari e toque na Petrobras por lá.</p><div class="row">'
        + root.VOPSInstalar.safari() + btn('fechar', 'Fechar', 'x') + '</div><p style="margin:12px 0 0">Se o Safari não abrir, abra por fora: ' + esc(root.location.host + root.location.pathname.replace(/index\.html$/, '')) + '</p>');
      return;
    }
    var on = an && !ff ? 'No Android, abra o V-OPS pelo Firefox, o mesmo navegador do script do V-Drops.' : '';
    janela('petro', '<h3>Painel da Petrobras com um toque</h3><p style="margin:0 0 8px">Instale uma vez neste aparelho. Depois, a seta da Petrobras abre o painel e lá é só tocar em <b>Enviar ao V-OPS</b>.</p>' + (on ? '<div class="w">' + on + '</div>' : '')
      + '<ol style="padding-left:20px;margin:8px 0"><li>' + A1(ip ? 'https://apps.apple.com/br/app/userscripts/id1463298887' : ff ? 'https://addons.mozilla.org/pt-BR/firefox/addon/tampermonkey/' : 'https://www.tampermonkey.net/', 'Instale o ' + ext) + '. Se já usa o script do V-Drops, pule este passo.</li><li>' + A1('assistant/vops-painel-petrobras.user.js', 'Instale o botão do painel')
      + (ip ? '. Na página que abrir, toque no ícone de extensões do Safari, em Userscripts, e confirme a instalação.' : ' e confirme em Instalar.') + '</li><li>Volte aqui e toque em Já instalei.</li></ol><div class="row" style="margin-top:12px">' + btn('recarrega', 'Já instalei', 'refresh', 'p') + btn('fechar', 'Fechar', 'x') + '</div>');
  }

  /* ---------- leitura automática e avisos ---------- */
  var K_VOLTA = 'vops_volta_dash', K_LINK = 'vops_offvoos_link', K_AV = 'vops_avisos_v1', auto = { ts: 0, erro: '', on: false };
  function link() { try { var u = root.localStorage.getItem(K_LINK) || ''; return linkOk(u) ? u : ''; } catch (e) { return ''; } }
  function linkOk(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?k=\w{16,}$/.test(u || ''); }
  function avisos(id) { var a = readJson(K_AV, {})[id]; return Array.isArray(a) ? a : []; }
  /* Grava a programação e compara com a leitura anterior. Só os voos que são da pessoa geram aviso. */
  function guardar(icao, dia, novo) {
    var velho = P.ler(icao, dia); if (!P.gravar(icao, dia, novo)) return false;
    if (!velho || dia !== hoje()) return true;
    var A0 = readJson(K_AV, {}), lim = Date.now() - 2 * 864e5, chegou = [];
    Object.keys(A0).forEach(function (k) { A0[k] = (Array.isArray(A0[k]) ? A0[k] : []).filter(function (x) { return x.ts > lim; }); if (!A0[k].length) delete A0[k]; });
    meus(dia).forEach(function (o) {
      if (o.f.fin) return;
      var b = novo.flights.filter(function (v) { return P.mesmo(v, dia, o.m, o.f.orig); })[0], a = b && velho.flights.filter(function (v) { return v.num === b.num; })[0];
      P.mudancas(a, b, velho.flights, novo.flights).forEach(function (x) { x.ts = novo.ts; (A0[o.id] = A0[o.id] || []).push(x); chegou.push([[unTela(o.m.unit), o.m.prefix].filter(Boolean).join(' · '), x.t]); });
    });
    try { root.localStorage.setItem(K_AV, JSON.stringify(A0)); } catch (e) {}
    chegou.forEach(function (x) { avisar(x[0], x[1], root.VOPSAvisos && root.VOPSAvisos.ativo() && /^(Horário|Aeronave mudou|Voo )/.test(x[1])); });
    return true;
  }
  function avisar(t, c, soTela) {   /* soTela: o celular já recebe este aviso pelo script */
    say(t + ': ' + c); if (soTela) return;
    try { if (root.Notification && root.Notification.permission === 'granted') root.navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.showNotification('V-OPS · ' + t, { body: c, icon: 'icon-192-v2.png', tag: 'offvoos-' + t + c }); }).catch(function () {}); } catch (e) {}
  }
  /* ---------- equipe: quem carrega grava na nuvem, os outros recebem ---------- */
  function nuvem() { var C = root.VOPSCloud; return C && C.offvoos || null; }
  function manda(icao, dia) {
    var N = nuvem(), g = N && dia === hoje() && P.ler(icao, dia);
    return g && g.src !== 'offvoos-equipe' ? N.enviar(icao, dia, g.ts, g.flights) : Promise.resolve(false);
  }
  function recebe(icao, d) {
    if (d.dia !== hoje() || d.ts > Date.now() + 6e5) return false;
    var g = P.ler(icao, d.dia), L = P.daEquipe(d.txt); if (!L.length || g && g.ts >= d.ts) return false;
    guardar(icao, d.dia, { src: 'offvoos-equipe', ts: d.ts, ignorados: 0, flights: L }); if (livre()) render(); return true;
  }
  /* Com a equipe ligada, o aparelho que tem o link também atualiza os outros aeroportos, no máximo a cada 10 min. */
  var vez = {};
  function outros() {
    var N = nuvem(), u = link(), eu = A.atual().icao; if (!u || !emTodos() && (!N || !N.estado().ligado)) return Promise.resolve();
    return A.bases().filter(function (b) { return b.off && b.icao !== eu && Date.now() - (vez[b.icao] || 0) > 6e5; }).reduce(function (p, b) {
      vez[b.icao] = Date.now(); return p.then(function () { return busca(u, b); }).catch(function () {});
    }, Promise.resolve());
  }
  function busca(u, b, ja) {
    return root.fetch(u + '&b=' + b.off + (ja ? '&agora=1' : ''), { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      if (!j.ok || !j.dados) return j;
      var ds = P.doServidor(j.dados.voos); Object.keys(ds).forEach(function (d) { var g = P.ler(b.icao, d); if (!g || g.ts < j.dados.ts) guardar(b.icao, d, { src: 'offvoos-servidor', ts: j.dados.ts, ignorados: 0, flights: ds[d] }); });
      manda(b.icao, hoje()); return j;
    });
  }
  function pintaEquipe() {
    var N = nuvem(), e = doc.getElementById('ofv-eq'); if (e) e.innerHTML = equipeHTML();
    if (N && N.estado().ligado && A && P) { N.observar(icaos()); manda(A.atual().icao, hoje()); outros(); }
  }
  function equipeHTML() {
    var C = root.VOPSCloud, N = nuvem(), adm = false; try { adm = C.isAdmin(); } catch (x) {} if (!adm || !N) return '';
    var e = N.estado();
    return '<hr style="margin:14px 0"><b>Mostrar para toda a equipe: ' + (e.ligado ? 'ligado' : 'desligado') + '</b><p class="sm" style="margin-top:6px">Quando alguém carrega um aeroporto, pelo script ou colando a página, a equipe inteira recebe. Seu link e sua chave não vão para ninguém. A leitura do script só chega aos outros enquanto o V-OPS estiver aberto em um aparelho com o link.</p>'
      + '<p class="sm"><b>Antes de ligar:</b> os termos do Offvoos aceitam uso pessoal ou de pesquisa, com moderação. Para uso em produção, eles pedem contato antes. <a href="https://offvoos.com.br/termos" target="_blank" rel="noopener noreferrer">Ler os termos</a></p>'
      + (e.semRegra ? '<p class="sm"><b>Falta publicar as regras novas no Firebase.</b> Até lá este botão não funciona.</p>' : '')
      + '<button' + (e.ligado ? '' : ' class="p"') + ' onclick="VOPSDashboard.ligarEquipe(' + !e.ligado + ')">' + (e.ligado ? 'Desligar para a equipe' : 'Ligar para a equipe') + '</button><div id="ofv-eqst" class="sm" role="status"></div>';
  }
  function ligarEquipe(sim) {
    var s = function (t) { var e = doc.getElementById('ofv-eqst'); if (e) e.textContent = t; }; s('Salvando…');
    return nuvem().ligar(sim).then(function () { s(''); say(sim ? 'Offvoos ligado para a equipe.' : 'Offvoos desligado para a equipe.'); return true; }, function () { s('Não salvei. Confira a internet e se as regras novas estão publicadas no Firebase.'); return false; });
  }
  function puxar(forcar) {
    var u = link(), b = A.atual(), t = Date.now(); if (nuvem()) nuvem().observar(icaos());
    if (!u || auto.on || !b.off || (!forcar && t - auto.ts < 3 * 60000) || root.navigator.onLine === false) return Promise.resolve(false);
    auto.on = true; auto.ts = t;
    return busca(u, b).then(function (j) {
      var a = P.situacaoOffvoos([{ nome: b.nome, j: j }], Date.now()); auto.erro = a.s === 'ok' ? '' : a.t;
      if (!j.ok || !j.dados) return;
      outros().then(function () { if (emTodos() && livre()) render(); });
    }).catch(function () { auto.erro = 'Sem resposta do script da sua conta Google.'; }).then(function () { auto.on = false; if (livre()) render(); return !auto.erro; });
  }
  /* Botão "Atualizar" do quadrinho do Offvoos: pede ao script para ler agora. O script decide se já passou tempo suficiente. */
  function atualizarJa() {
    var u = link(), bs = (emTodos() ? A.bases() : [A.atual()]).filter(function (b) { return b.off; }); if (!u || auto.ja || !bs.length) return Promise.resolve(false);
    if (root.navigator.onLine === false) { say('Sem internet agora.'); return Promise.resolve(false); }
    var antes = {}, L = []; bs.forEach(function (b) { var g = P.ler(b.icao, hoje()); antes[b.icao] = g ? g.ts : 0; });
    auto.ja = true; render();
    return bs.reduce(function (p, b) {
      return p.then(function () { return busca(u, b, true); }).catch(function () { return null; }).then(function (j) { vez[b.icao] = Date.now(); L.push({ b: b, j: j && j.ok ? j : null }); });
    }, Promise.resolve()).then(function () {
      auto.ja = false; if (doc.getElementById('vod')) render();
      var ts = L.map(function (x) { return x.j && x.j.dados ? +x.j.dados.ts : 0; }).filter(Boolean), nov = L.filter(function (x) { return x.j && x.j.dados && +x.j.dados.ts > antes[x.b.icao]; }).length;
      var ruim = L.filter(function (x) { return !x.j || x.j.erro; }), h = ts.length ? hm(Math.min.apply(null, ts)) : '', velho = L.some(function (x) { return x.j && !x.j.naHora; });
      if (!ts.length) say('Não consegui atualizar o Offvoos agora.' + (ruim[0] && ruim[0].j ? ' ' + ruim[0].j.erro : ''));
      else if (ruim.length) say('Não consegui atualizar: ' + ruim.map(function (x) { return x.b.nome; }).join(', ') + '. Fica a última leitura.');
      else if (velho) say('Última leitura do script: ' + h + '. Para ler na hora, troque o script no Google pela versão nova.');
      else say(nov ? 'Offvoos atualizado às ' + h + '.' : 'Já estava atualizado. Última leitura às ' + h + '.');
      return !ruim.length;
    });
  }
  function livre() { var v = doc.getElementById('vod'); return v && !st.dlg && !v.contains(doc.activeElement) && !v.querySelector('details[open]:not(.blk)'); }   /* os blocos de recolher (.blk) ficam abertos o tempo todo: não podem travar a atualização */
  /* ---------- o link está certo? Confere os aeroportos do script sem abrir o Offvoos: só lê o que o script já guardou ---------- */
  var sit = { s: '', t: '', itens: [], at: 0, on: false, seguidas: 0 }, K_SIT = 'vops_ofv_aviso';
  function soAdm() { try { return !!root.VOPSCloud.isAdmin(); } catch (e) { return false; } }
  function confere() {
    var u = link(); if (sit.on) return Promise.resolve(sit);
    if (!u) { sit.s = 'sem'; sit.itens = []; pintaSit(); return Promise.resolve(sit); }
    if (root.navigator.onLine === false) { sit.s = 'rede'; sit.itens = []; pintaSit(); return Promise.resolve(sit); }
    sit.on = true; sit.at = Date.now(); pintaSit();
    return Promise.all(A.bases().filter(function (b) { return b.off; }).map(function (b) { vez[b.icao] = Date.now(); return busca(u, b).catch(function () { return null; }).then(function (j) { return { nome: b.nome, j: j }; }); })).then(function (L) {
      sit.on = false; if (link() !== u) return confere();   /* trocou o link no meio */
      var r = P.situacaoOffvoos(L, Date.now()); sit.s = r.s; sit.t = r.t; sit.itens = r.itens; sit.seguidas = r.s === 'ruim' ? sit.seguidas + 1 : 0;
      pintaSit(); return sit;
    });
  }
  function pintaSit() { var e = doc.getElementById('ofv-sit'); if (e) e.innerHTML = sitHTML(); }
  function sitHTML() {
    var q = function (h, ruim) { return '<div class="' + (ruim ? 'w' : 'sm') + '" style="margin:10px 0"><div style="width:100%">' + h + '</div></div>'; }, b = '<div style="margin-top:8px"><button onclick="VOPSDashboard.confereLink()">Conferir de novo</button></div>';
    if (sit.on) return q('Conferindo o link…');
    if (!link() || sit.s === 'sem') return q('<b>Sem link nesta conta.</b> A leitura automática está desligada. Cole o link abaixo para ligar.', 1);
    if (sit.s === 'rede') return q('Sem internet para conferir o link agora.' + b);
    if (!sit.s) return '';
    var it = sit.itens.length ? '<ul style="margin:6px 0 0;padding-left:20px">' + sit.itens.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
    return sit.s === 'ok' ? q('<b style="font-size:16px">Link certo ✓</b><br>' + esc(sit.t) + it) : q('<b>' + (sit.s === 'ruim' ? 'Offvoos automático falhando' : 'Link certo, mas com falhas') + '</b><br>' + esc(sit.t) + it + b, 1);
  }
  /* Com o app aberto: confere a cada 10 minutos e avisa o administrador na segunda falha seguida, uma vez por dia para cada motivo. */
  function vigia() {
    if (sit.on || !link() || !soAdm() || Date.now() - sit.at < 6e5) return Promise.resolve(false);
    return confere().then(function () {
      var c = hoje() + sit.t; if (sit.s !== 'ruim' || sit.seguidas < 2 || readJson(K_SIT, '') === c) return false;
      try { root.localStorage.setItem(K_SIT, JSON.stringify(c)); } catch (e) {}
      avisar('Offvoos automático falhando', sit.t); return true;
    });
  }
  /* Cartão de Configurações: só para o administrador. A equipe só recebe se ele ligar. */
  function cartaoAuto() {
    var adm = false; try { adm = !!root.VOPSCloud.isAdmin(); } catch (e) {} if (!adm && !link()) return '';
    return '<div class="cd"><b>Offvoos automático</b><p class="sm" style="margin-top:6px">Um script na sua conta Google lê o Offvoos a cada 10 minutos e o V-OPS recebe sozinho. Este link é só seu: não passe para ninguém.</p><div id="ofv-sit" role="status">' + sitHTML() + '</div><label class="sm" for="ofv-link">URL do App da Web</label><input id="ofv-link" type="text" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(link().split('?k=')[0]) + '"><label class="sm" for="ofv-chave">Chave do script</label><input id="ofv-chave" type="password" autocomplete="off" placeholder="Aparece no Google ao executar instalar" value="' + esc(link().split('?k=')[1] || '') + '"><div class="row" style="margin-top:8px"><button class="p" onclick="VOPSDashboard.salvarLink()">Salvar e testar</button><a href="https://github.com/frostyvex/v-ops/blob/site/apps-script-offvoos.gs" target="_blank" rel="noopener noreferrer">Ver o script e o passo a passo</a></div><div id="ofv-st" class="sm" role="status"></div><div id="ofv-eq">' + equipeHTML() + '</div></div>';
  }
  function salvarLink() {
    var u = doc.getElementById('ofv-link').value.trim(), e = doc.getElementById('ofv-st');
    /* O URL vem da tela Implantar e a chave vem do script. O link inteiro, com ?k=, também serve no primeiro campo. */
    var c = doc.getElementById('ofv-chave'), p = u.split('?k='), k = p[1] || (c ? c.value.trim().replace(/^.*k=/, '') : ''), nao = function (t) { e.textContent = t; return Promise.resolve(false); };
    if (/\/dev$/.test(p[0])) return nao('Esse é o URL de teste. Use o que termina em /exec, em Implantar e Gerenciar implantações.');
    if (u && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(p[0])) return nao('Esse não é o URL do App da Web. Ele começa com https://script.google.com/macros/s/ e termina em /exec.');
    if (u && !/^\w{16,}$/.test(k)) return nao('Falta a chave do script. No Google, execute "instalar" ou "minhaChave" e copie a chave que aparece embaixo.');
    if (u) { u = p[0] + '?k=' + k; doc.getElementById('ofv-link').value = p[0]; if (c) c.value = k; }
    try { if (u) root.localStorage.setItem(K_LINK, u); else root.localStorage.setItem(K_LINK, ''); } catch (x) { e.textContent = 'Não foi possível salvar neste aparelho.'; return Promise.resolve(false); }
    auto.erro = ''; sit.s = ''; sit.seguidas = 0; if (!u) { e.textContent = ''; confere(); return Promise.resolve(true); }
    e.textContent = 'Salvo.'; return confere().then(function () { puxar(true); return sit.s === 'ok'; });
  }

  /* ---------- ações ---------- */
  function activeId() { try { return String(root.vopsBridge.id() || ''); } catch (e) { return ''; } }
  /* abrirVoo só troca o # da URL; o voo muda no evento hashchange. A área só abre depois de confirmar o voo pedido. */
  function openFlight(id, area) {
    id = String(id);
    function fail() { say('Não foi possível abrir esse voo.'); }
    if (typeof root.abrirVoo !== 'function') { fail(); return; }
    if (activeId() === id) { openArea(area); return; }
    var timer = 0;
    function done() { root.removeEventListener('hashchange', done); clearTimeout(timer); if (activeId() === id) openArea(area); else fail(); }
    root.addEventListener('hashchange', done); timer = setTimeout(done, 2000);
    try { root.abrirVoo(id); } catch (e) { root.removeEventListener('hashchange', done); clearTimeout(timer); fail(); }
  }
  function openArea(area) {
    if (area === 'vdrops') { if (typeof root.abrirVDrops === 'function') root.abrirVDrops(); else say('V-Drops não está disponível.'); return; }
    if (area === 'manifesto') { root.mgAbrir(); return; }
    if (typeof root.nav === 'function') root.nav(area === 'manual' ? 'checkin' : area || 'voos');
    if (area === 'manual') { var n = doc.getElementById('mnida'), x = n && n.closest('details'); if (x) { x.open = true; n.scrollIntoView({ block: 'center' }); n.focus(); } }
  }
  function newFlight() { try { if (typeof root.clr === 'function') root.clr(); if (typeof root.novo === 'function') root.novo(); } catch (e) { say('Não foi possível abrir um novo voo.'); } }
  function copy(k) {
    var r = achar(dados()), f = r && r.own; if (!f) return Promise.resolve(false);
    var t = msgText(k, f), done = function (ok) { say(ok ? 'Mensagem copiada' : 'Não foi possível copiar a mensagem'); return ok; }, c = root.navigator && root.navigator.clipboard;
    return c && c.writeText ? c.writeText(t).then(function () { return done(true); }, function () { return done(legacyCopy(t)); }) : Promise.resolve(done(legacyCopy(t)));
  }
  function legacyCopy(t) { try { var a = doc.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; doc.body.appendChild(a); a.select(); var ok = doc.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; } }
  function assumir(x) {
    var r = x && x.v ? x : achar(dados()); if (!r || r.own || r.off) return;
    if (r.v.pv) { root.pvOpenOp(r.v.pv); return; }
    var id = ''; try { id = root.progAssumir(r.v, st.dia, r.base && r.base.icao); } catch (e) {}
    if (!id) { say('Não foi possível salvar o voo neste aparelho.'); return; }
    var n = dados(), y = n.prog.concat(n.mine).filter(function (q) { return q.own && q.own.id === String(id); })[0]; if (y) st.sel = y.key;
    render(); mostraPainel(); say('Voo assumido. Agora é só colocar os passageiros.');
  }
  function mostraPainel() { if (st.sel && root.innerWidth <= 1340) { var x = doc.querySelector('#vod aside'); if (x) x.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }   /* 1340: largura em que o painel deixa de ficar do lado */
  /* Botão "Abrir" da lista. Voo da pessoa: vai direto para ele. Dos outros: mostra os detalhes por cima da lista, sem assumir nem salvar nada.
     A programação pode mudar com a lista na tela, e a chave é a posição: o número do atendimento garante que é o mesmo voo. */
  var visto = null;
  function verVoo(a) {
    var i = a.lastIndexOf('|'), k = a.slice(0, i), num = a.slice(i + 1), d = dados(), l = d.prog.concat(d.mine);
    if (num) l = l.filter(function (x) { return String(x.v.num) === num; });
    var r = l.filter(function (x) { return x.key === k; })[0] || (num ? l[0] : null);
    if (!r) { render(); say('A programação mudou e este voo saiu da lista.'); return; }
    if (r.own) { openFlight(r.own.id, 'checkin'); return; }
    visto = r;
    janela('ver', '<div id="vod-ver">' + detalhe(r, d, 'Detalhes do voo') + '<div class="mut">' + (r.off ? 'Este voo foi ' + r.txt.toLowerCase() + ' na programação.' : 'Você está só vendo. O voo só entra nos seus se você assumir.') + '</div><div class="act">' + (r.off ? '' : btn('assumirver', 'Assumir este voo', 'plus', 'p')) + btn('fechar', 'Fechar', 'x') + '</div></div>');
    var x = doc.querySelector('#vod-ver [data-vod=fechar]'); if (x) x.focus({ preventScroll: true });
    if (root.VOPSNomes) root.VOPSNomes.poe(doc.querySelector('#vod-ver .card.sel'), r.v.num, st.dia);
  }
  function clima(f) { climaGeral(); Promise.all([].concat(icaos()).map(function (i) { return A.atualizar(i, f); })).then(function (v) { if (v.some(Boolean) && doc.getElementById('vod')) render(); }); }
  function trocar(i) { porTodos(i === '*'); if (i !== '*') A.escolher(i); st.sel = ''; auto.erro = ''; render(); clima(); puxar(true); }
  var acoes = {
    sel: function (a) { st.sel = st.sel === a ? '' : a; render(); mostraPainel(); },
    maisbusca: function () { st.max += 60; pintaBusca(); },
    achado: function (a) {
      var q = a.split('|'); if (q[0] === 'm') { if (q[2]) root.abrirVoo(q[1]); else openFlight(q[1], 'checkin'); return; }
      st.dia = q[2]; st.sel = ''; if (!emTodos() && A.atual().icao !== q[1]) trocar(q[1]); else render();
      var d = dados(), r = d.prog.filter(function (x) { return x.base && x.base.icao === q[1] && (q[3] ? String(x.v.num) === q[3] : x.v.etd === q[4] && (x.v.prefix || '') === q[5]); })[0];
      if (r) verVoo(r.key + '|' + (r.v.num || '')); else say('A programação mudou e este voo saiu da lista.');
    },
    ver: verVoo, assumirver: function () { var r = visto; fechar(); assumir(r); },
    aba: function (a) { st.aba = a; render(); }, filtro: function (a) { st.filtro = a; render(); },
    grupo: function (a) { st.fechado[a] = !st.fechado[a]; render(); },
    dia: function (a) { if (a === '0') st.dia = hoje(); else { var x = new Date(st.dia + 'T12:00:00'); x.setDate(x.getDate() + +a); st.dia = P.iso(x); } st.sel = ''; render(); },
    soeste: function (a) { trocar(a); },
    ofvja: atualizarJa, ptabre: abrePainel, recarrega: function () { root.location.reload(); }, colar: dlgColar, fechar: fechar, novo: newFlight, assumir: function () { assumir(); }, copiar: copy,
    progde: function (a) { var t = doc.getElementById('vod-tx'); if (t && A.base(a)) lerProg(t.value, a); },
    lerprog: function () { lerProg(doc.getElementById('vod-tx').value); },
    metar: function () { var b = A.atual(); janela('metar', '<h3>Colar METAR ou TAF de ' + esc(b.icao) + '</h3><p class="sm">Cole a mensagem como ela vem na REDEMET. Só aceito a do próprio aeroporto.</p><textarea id="vod-tx" placeholder="METAR ' + esc(b.icao) + ' ..."></textarea><div id="vod-er" role="alert"></div><div class="row" style="margin-top:12px">' + btn('lermetar', 'Usar', 'check', 'p') + btn('fechar', 'Cancelar', 'x') + '</div>'); },
    lermetar: function () { var r = A.colar(A.atual().icao, doc.getElementById('vod-tx').value); if (!r.ok) return aviso(r.erro); fechar(); render(); },
    novabase: function () { var r = A.incluir(doc.getElementById('vod-icao').value, doc.getElementById('vod-nome').value); if (!r.ok) return aviso(r.erro); porTodos(false); A.escolher(r.icao); st.sel = ''; fechar(); render(); clima(); },
    tempo: function () { clima(true); },
    tempoperto: function () { janela('tempo', '<h3>Tempo da sua região</h3><p>O navegador vai pedir sua localização. O V-OPS arredonda para uma área de cerca de 11 km, guarda só neste aparelho e manda só esse ponto para o serviço de meteorologia MET Norway. A posição exata não sai daqui.</p><div id="vod-er" role="alert"></div><div class="row" style="margin-top:12px">' + btn('tempook', 'Continuar', 'check', 'p') + btn('fechar', 'Cancelar', 'x') + '</div>'); },
    tempook: function () {
      aviso('Procurando sua região…');
      root.VOPSTempo.usarRegiao().then(function () { fechar(); render(); climaGeral(); }, function (e) { aviso(e && e.code === 1 ? 'A localização não foi permitida. Continuo usando o lugar do aeroporto.' : 'Não deu para achar sua região agora. Continuo usando o lugar do aeroporto.'); });
    },
    temposair: function () { root.VOPSTempo.esquecer(); render(); climaGeral(); }, cfg: function () { root.nav('cfg'); },
    tarefa: function (a) { try { AG21.openById(a); } catch (e) {} }, /* eslint-disable-line no-undef */
    ir: function (a) { var r = achar(dados()); if (r && r.own) openFlight(r.own.id, a); },
    largar: function () { var r = achar(dados()); if (!r || !r.own) return; if (activeId() === r.own.id && root.clr) root.clr(); root.del(r.own.id); render(); }
  };
  if (doc.addEventListener) {
    ligaPonte(); root.addEventListener('load', volta);
    doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-vod]'); if (!b) { if (e.target.id === 'vod-ov') fechar(); return; } if (acoes[b.dataset.vod]) acoes[b.dataset.vod](b.dataset.arg); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && st.dlg) fechar(); });
    doc.addEventListener('input', function (e) { if (e.target.id !== 'vod-search') return; st.busca = e.target.value; st.max = 30; if (root.VOPSBusca && root.VOPSBusca.norm(st.busca).length > 2) listasAntigas(); pintaBusca(); });   /* só a lista muda: o campo fica, e o teclado do celular não perde a palavra */
    doc.addEventListener('paste', function (e) { if (e.target.id === 'vod-tx' && st.dlg === 'colar') setTimeout(function () { var t = doc.getElementById('vod-tx'); if (t && (P.parseOffvoos(t.value).flights.length || P.parsePetrobras(t.value).lidos)) lerProg(t.value); }, 0); });
    doc.addEventListener('change', function (e) {
      if (e.target.id !== 'vod-base') return;
      if (e.target.value === '+') { e.target.value = emTodos() ? '*' : A.atual().icao; janela('base', '<h3>Outro aeroporto</h3><label class="sm">Código ICAO</label><input id="vod-icao" maxlength="4" placeholder="SBSV"><label class="sm">Nome</label><input id="vod-nome" maxlength="40" placeholder="Salvador"><div id="vod-er" role="alert"></div><div class="row" style="margin-top:12px">' + btn('novabase', 'Adicionar', 'check', 'p') + btn('fechar', 'Cancelar', 'x') + '</div>'); return; }
      trocar(e.target.value);
    });
    setInterval(function () { var v = doc.getElementById('vod'); if (doc.hidden || !P || !A) return; puxar(); vigia(); if (!v || !livre()) return; render(); clima(); }, 60000);
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden && P && A) puxar(); });
    setTimeout(function () { if (P && A) puxar(); }, 4000);
  }
  function open() { st.dia = hoje(); render(); if (P && A) { clima(); puxar(); } }
  /* Resumo dos voos assumidos de hoje para o administrador: nenhum nome, telefone ou documento. */
  function usoHoje() {
    var d = st.dia; st.dia = hoje();
    try { return dados().mine.map(function (r) { var m = r.own.m, f = r.own.f; return { id: r.own.id, num: String(r.v.num || (/^[\w\-]{1,20}$/.test(m.atend || '') ? m.atend : '')).slice(0, 20), un: nomeDest(r.v).slice(0, 40), ac: String(r.v.prefix || '').slice(0, 20), cia: String(r.v.cia || '').slice(0, 40), etd: String(r.etd || '').slice(0, 5), sit: r.txt, ida: (f.ida || []).length, ret: (f.ret || []).length }; }); } finally { st.dia = d; }
  }
  root.VOPSDashboard = { usoHoje: usoHoje, open: open, render: render, refresh: render, openFlight: openFlight, newFlight: newFlight, copy: copy, assumir: assumir, colar: lerProg, confereLink: confere, vigia: vigia, cartaoAuto: cartaoAuto, offvoosRuim: function () { return link() && sit.s === 'ruim' && sit.seguidas > 1 ? sit.t : ''; }, instalarPainel: abrePainel, salvarLink: salvarLink, puxar: puxar, recebe: recebe, pintaEquipe: pintaEquipe, ligarEquipe: ligarEquipe, avisos: avisos, selecionar: function (k) { st.sel = k; render(); }, dados: function () { return dados(); }, estado: st };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
