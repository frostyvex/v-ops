/* V-OPS 4.36.1 · Dashboard operacional aditivo.
   Lê somente os dados locais já hidratados pelo VOPSCloud; não grava nem sincroniza voos.
   Preferências "Meus Voos" ficam separadas por conta neste aparelho. */
(function (root, doc) {
  'use strict';
  if (!root || !doc || root.VOPSDashboard) return;
  var KEY = 'vops_dashboard_meus_voos_v1';
  var view = 'all';
  var selected = {};
  var css = ` 
#vod{max-width:none;min-height:calc(100vh - 92px);margin:0 auto;padding:4px 0 28px;color:var(--tx)}
#vod .vod-top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:14px;margin:0 0 18px}
#vod .vod-location{display:flex;align-items:center;gap:10px;min-width:0}
#vod .vod-location-icon{display:grid;place-items:center;width:42px;height:42px;border:1px solid var(--bd);border-radius:14px;background:var(--sf);font-size:21px}
#vod .vod-location strong{display:block;font-size:17px}
#vod .vod-location small{display:block;margin-top:2px;color:var(--mu)}
#vod .vod-date{font-weight:700;color:var(--mu);white-space:nowrap}
#vod .vod-greeting{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 14px}
#vod .vod-greeting h2{margin:0;font-size:clamp(22px,3vw,30px)}
#vod .vod-greeting p{margin:4px 0 0;color:var(--mu)}
#vod .vod-source{display:inline-flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid var(--bd);border-radius:12px;background:var(--cd);font-size:12px;font-weight:700}
#vod .vod-source-dot{width:9px;height:9px;border-radius:50%;background:#D99B26}
#vod .vod-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0 16px}
#vod .vod-stat{display:flex;align-items:center;gap:11px;min-height:68px;background:var(--cd);border:1px solid var(--bd);border-radius:15px;padding:12px;box-shadow:var(--sh2)}
#vod .vod-stat-icon{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:12px;background:var(--sf);font-size:18px}
#vod .vod-stat small{display:block;color:var(--mu);font-size:12px}
#vod .vod-stat strong{display:block;font-size:21px;margin-top:2px}
#vod .vod-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(285px,340px);gap:14px;align-items:start}
#vod .vod-col{display:grid;gap:12px;min-width:0}
#vod .vod-card{background:var(--cd);border:1px solid var(--bd);border-radius:17px;padding:15px;box-shadow:var(--sh2);min-width:0}
#vod .vod-cardhead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:11px}
#vod .vod-cardhead h3{margin:0;font-size:17px}
#vod .vod-cardhead .sm{display:block;margin-top:3px}
#vod .vod-segment{display:flex;gap:4px;background:var(--sf);border:1px solid var(--bd);padding:3px;border-radius:12px}
#vod .vod-segment button{min-height:35px;padding:6px 10px;border:0;box-shadow:none;background:transparent;font-size:13px}
#vod .vod-segment button.on{background:var(--pr);color:#fff}
#vod .vod-list{display:grid;gap:7px}
#vod .vod-flight{display:grid;grid-template-columns:25px minmax(0,1fr) auto;align-items:center;gap:9px;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:9px}
#vod .vod-flight input{width:21px;height:21px;min-height:0;margin:0;accent-color:var(--ac)}
#vod .vod-title{font-weight:750}
#vod .vod-detail{display:block;margin-top:3px;font-size:12px;color:var(--mu)}
#vod .vod-time{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
#vod .vod-tag{display:inline-flex;border-radius:99px;padding:3px 8px;background:var(--sf);color:var(--tx);font-size:11px;font-weight:750;white-space:nowrap}
#vod .vod-modec{background:#eee5ff;color:#4b2b8b}
#vod .vod-sbm{background:#dff8f1;color:#165c4e}
#vod .vod-group{display:flex;align-items:center;gap:8px;margin:12px 0 5px;padding:8px 10px;border-radius:10px;background:var(--sf);font-weight:800}
#vod .vod-sched-head,#vod .vod-sched{display:grid;grid-template-columns:58px minmax(95px,1.1fr) minmax(85px,.9fr) minmax(80px,.8fr) auto;align-items:center;gap:8px}
#vod .vod-sched-head{padding:8px 9px;color:var(--mu);font-size:11px;font-weight:750;text-transform:uppercase}
#vod .vod-sched{padding:9px;border-bottom:1px solid var(--bd);font-size:13px}
#vod .vod-sched:last-child{border-bottom:0}
#vod .vod-sched-main b,#vod .vod-sched-main small{display:block}
#vod .vod-sched-main small{margin-top:3px;color:var(--mu);font-size:11px}
#vod .vod-alert{display:flex;gap:9px;padding:10px;background:var(--wb);color:var(--wt);border:1px solid var(--wbd);border-radius:12px;margin-top:8px}
#vod .vod-alert b{font-size:13px}
#vod .vod-alert small{display:block;margin-top:3px}
#vod .vod-msg{border:1px solid var(--bd);border-radius:12px;padding:10px;background:var(--bg);margin-top:8px}
#vod .vod-msghead{display:flex;justify-content:space-between;align-items:center;gap:8px}
#vod .vod-msg p{margin:7px 0 0;font-size:13px;line-height:1.4}
#vod .vod-copy{min-height:34px;padding:5px 10px;font-size:12px;color:var(--ac)}
#vod .vod-empty{padding:14px;border:1px dashed var(--bd);border-radius:11px;color:var(--mu)}
#vod .vod-airport{background:var(--sf);border-color:var(--bd)}
#vod .vod-airport b{display:block;margin-bottom:5px}
#vod .vod-action-grid{display:grid;gap:7px}
#vod .vod-action-grid button{width:100%;justify-content:flex-start;min-height:40px}
#vod .vod-foot{font-size:11px;color:var(--mu);margin:12px 2px}
@media(max-width:1120px){#vod .vod-layout{grid-template-columns:minmax(0,1fr) minmax(260px,300px)}#vod .vod-sched-head,#vod .vod-sched{grid-template-columns:48px minmax(90px,1fr) minmax(70px,.8fr) auto}#vod .vod-sched-head span:nth-child(4),#vod .vod-sched span:nth-child(4){display:none}}
@media(max-width:850px){#vod .vod-layout{grid-template-columns:1fr}#vod .vod-aside{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}#vod .vod-stats{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:600px){#vod{padding-top:0}#vod .vod-top{align-items:flex-start;grid-template-columns:1fr}#vod .vod-date{font-size:12px}#vod .vod-greeting{align-items:flex-start;flex-direction:column}#vod .vod-source{width:100%;box-sizing:border-box}#vod .vod-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}#vod .vod-stat{min-height:59px;padding:9px;gap:7px}#vod .vod-stat-icon{width:32px;height:32px;font-size:15px}#vod .vod-stat strong{font-size:18px}#vod .vod-card{padding:11px;border-radius:14px}#vod .vod-cardhead{align-items:flex-start;flex-direction:column}#vod .vod-cardhead .vod-segment{width:100%;box-sizing:border-box}#vod .vod-segment button{flex:1;min-width:0;padding:6px 4px;font-size:12px}#vod .vod-aside{grid-template-columns:1fr}#vod .vod-sched-head,#vod .vod-sched{grid-template-columns:44px minmax(0,1fr) auto;gap:6px}#vod .vod-sched-head span:nth-child(3),#vod .vod-sched span:nth-child(3),#vod .vod-sched-head span:nth-child(4),#vod .vod-sched span:nth-child(4){display:none}#vod .vod-sched{padding:8px 4px;font-size:12px}#vod .vod-detail{font-size:11px}}
`;
  var style = doc.createElement('style');
  style.id = 'vops-dashboard-style';
  style.textContent = css;
  doc.head.appendChild(style);

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  function readJson(key, fallback) { try { var v = JSON.parse(root.localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function cloudState() { try { return root.VOPSCloud && root.VOPSCloud.state ? root.VOPSCloud.state() : {}; } catch (e) { return {}; } }
  function accountKey() { var s = cloudState(); return KEY + ':' + (s.uid || 'local'); }
  function loadSelected() { var v = readJson(accountKey(), []); selected = {}; (Array.isArray(v) ? v : []).forEach(function (id) { selected[String(id)] = true; }); }
  function saveSelected() { try { root.localStorage.setItem(accountKey(), JSON.stringify(Object.keys(selected).filter(function (id) { return selected[id]; }))); } catch (e) {} }
  function flights() {
    var ix = readJson('loc6i', []);
    if (!Array.isArray(ix)) return [];
    return ix.map(function (entry) {
      if (!entry || !entry.id) return null;
      var data = readJson('loc6_' + entry.id, null);
      if (!data || !data.m) return null;
      return { id:String(entry.id), index:entry, data:data, m:data.m };
    }).filter(Boolean).sort(function (a,b) { return String(a.index.d || '').localeCompare(String(b.index.d || '')) || String(a.index.h || '').localeCompare(String(b.index.h || '')); });
  }
  function plans() { var v = readJson('loc6_pv', []); return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  var MODEC = {BAC:1,MV15:1,MV18:1,MV20:1,MV22:1,MV23:1,MV24:1,MV26:1,MV27:1,MV29:1,MV30:1,MV31:1,MV32:1,MV33:1,TEMIS:1};
  var SBM = {FPIB:1,FPMR:1,FPPA:1,FPSA:1};
  function operator(record) {
    var m = record && (record.m || record) || {};
    var blob = [m.unit,m.prefix,m.dest,record && record.dest,record && record.voo,record && record.cia].join(' ').toUpperCase();
    if (/\bMODEC\b/.test(blob)) return 'MODEC';
    if (/\bSBM\b/.test(blob)) return 'SBM';
    var units = blob.match(/\b(?:BAC|MV15|MV18|MV20|MV22|MV23|MV24|MV26|MV27|MV29|MV30|MV31|MV32|MV33|TEMIS|FPIB|FPMR|FPPA|FPSA)\b/);
    if (units && MODEC[units[0]]) return 'MODEC';
    if (units && SBM[units[0]]) return 'SBM';
    return 'Outras unidades';
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
  function prettyDate(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3]+'/'+m[2]+'/'+m[1] : (iso || 'Data não informada'); }
  function label(f) { var m=f.m||{}, unit=m.unit||'', prefix=m.prefix||'Voo sem prefixo'; return [prefix,unit, m.etd && 'ETD '+m.etd, m.date].filter(Boolean).join(' · '); }
  function cloudLabel() {
    var s=cloudState(), status=String(s.status||'').toLowerCase();
    if (!s.user) return 'Dados locais deste aparelho';
    if (status==='ok') return 'Conta conectada · dados sincronizados';
    if (status==='off') return 'Conta conectada · sem conexão';
    if (status==='sync') return 'Conta conectada · sincronizando';
    if (status==='err') return 'Conta conectada · verifique o estado da nuvem';
    return 'Conta conectada · '+(s.statusLabel||'sincronização ativa');
  }
  function msgText(kind, f) {
    var m=f&&f.m||{}, prefix=m.prefix||'voo selecionado', etd=m.etd||'horário a confirmar', unit=m.unit||'unidade';
    if (kind==='confirm') return 'Bom dia! Favor confirmar a equipe e o horário de apresentação do voo '+prefix+' ('+unit+'), ETD '+etd+'.';
    if (kind==='update') return 'Atenção: confirme a programação do voo '+prefix+' ('+unit+'). ETD atual: '+etd+'.';
    return 'Equipe do voo '+prefix+' ('+unit+'), favor confirmar o transporte e o ponto de encontro para ETD '+etd+'.';
  }
  function chosenFlight() { var a=flights().filter(function (f) { return selected[f.id]; }); return a[0] || null; }
  var scheduleFilter='all', scheduleSearch='';
  function render() {
    var host=doc.getElementById('app'); if(!host) return;
    var all=flights(), list=all.filter(function(f){return view==='all'||!!selected[f.id];});
    var ps=plans().filter(function(p){return !p.op||p.op>=today();}).sort(function(a,b){return String(a.op||'').localeCompare(String(b.op||''))||String(a.etd||'').localeCompare(String(b.etd||''));});
    var groups={'MODEC':[],'SBM':[],'Outras unidades':[]};
    ps.forEach(function(p){groups[operator(p)].push(p);});
    var filterNames={all:'Todos',MODEC:'MODEC',SBM:'SBM',other:'Outros'};
    var visiblePlans=ps.filter(function(p){var g=operator(p),text=[p.voo,p.dest,p.cia,p.ac,p.unit].join(' ').toLowerCase();return (scheduleFilter==='all'||(scheduleFilter==='other'?g==='Outras unidades':g===scheduleFilter))&&(!scheduleSearch||text.indexOf(scheduleSearch.toLowerCase())>=0);});
    var visibleGroups={'MODEC':[],'SBM':[],'Outras unidades':[]};visiblePlans.forEach(function(p){visibleGroups[operator(p)].push(p);});
    var selectedFlights=all.filter(function(f){return selected[f.id];});
    var st=cloudState(), selectedCount=selectedFlights.length, next=visiblePlans[0];
    var dateLabel=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).format(new Date());
    var cards=list.map(function(f){
      var m=f.m, op=operator(f), checked=selected[f.id]?' checked':'';
      return '<label class="vod-flight"><input type="checkbox"'+checked+' aria-label="Assumir '+esc(m.prefix||'voo')+'" onchange="VOPSDashboard.pick(\''+esc(f.id)+'\',this.checked)"><span><span class="vod-title">'+esc(m.prefix||'Voo sem prefixo')+' <span class="vod-tag '+(op==='MODEC'?'vod-modec':op==='SBM'?'vod-sbm':'')+'">'+esc(op)+'</span></span><span class="vod-detail">'+esc([m.unit,m.date,m.etd&&'ETD '+m.etd,f.data.fin?'Finalizado':'Em operação'].filter(Boolean).join(' · '))+'</span></span><span class="vod-time">'+esc(m.etd||'—')+'</span></label>';
    }).join('')||'<div class="vod-empty">'+(view==='mine'?'Você ainda não assumiu voos. Use “Todos” para escolher voos.':'Nenhum voo salvo para acompanhar neste aparelho.')+'</div>';
    var schedule='';
    ['MODEC','SBM','Outras unidades'].forEach(function(g){
      var arr=visibleGroups[g];if(!arr.length)return;
      schedule+='<div class="vod-group">'+esc(g)+' <span class="vod-tag">'+arr.length+' voo'+(arr.length===1?'':'s')+'</span></div>';
      schedule+=arr.map(function(p){
        var status=({previsto:'Previsto',checkin:'Check-in aberto',nohorario:'No horário',atrasado:'Atrasado',decolou:'Decolou',pousou:'Pousou',concluido:'Concluído',transferido:'Transferido'})[String(p.sit||'').toLowerCase()]||'Programado';
        return '<div class="vod-sched"><b class="vod-time">'+esc(p.etd||'—')+'</b><span class="vod-sched-main"><b>'+esc(p.voo||p.unit||'Voo programado')+'</b><small>'+esc([p.unit,p.dest].filter(Boolean).join(' · ')||'Destino não informado')+'</small></span><span class="vod-sched-main"><b>'+esc(p.ac||'Aeronave —')+'</b><small>'+esc(p.cia||'Empresa não informada')+'</small></span><span class="vod-sched-main"><b>'+esc(status)+'</b><small>'+esc(prettyDate(p.op))+'</small></span><span class="vod-tag '+(operator(p)==='MODEC'?'vod-modec':operator(p)==='SBM'?'vod-sbm':'')+'">'+esc(operator(p))+'</span></div>';
      }).join('');
    });
    if(!visiblePlans.length)schedule='<div class="vod-empty">'+(ps.length?'Nenhum voo corresponde aos filtros.':'Não há voos programados nos dados do V-OPS.')+'</div>';
    var f=chosenFlight(), selectedLabel=f?(f.m.prefix||f.m.unit||'Voo selecionado'):'Nenhum voo assumido';
    var messages=f?['confirm','update','transport'].map(function(k){
      var title=k==='confirm'?'Confirmação de equipe':k==='update'?'Atualização de programação':'Confirmação de transporte';
      return '<div class="vod-msg"><div class="vod-msghead"><b>'+title+'</b><button class="vod-copy" onclick="VOPSDashboard.copy(\''+k+'\')">Copiar</button></div><p>'+esc(msgText(k,f))+'</p></div>';
    }).join(''):'<div class="vod-empty">Assuma um voo para preparar uma mensagem revisável.</div>';
    var stats='<div class="vod-stat"><span class="vod-stat-icon">◷</span><span><small>Voos programados</small><strong>'+ps.length+'</strong></span></div><div class="vod-stat"><span class="vod-stat-icon">✓</span><span><small>Meus voos</small><strong>'+selectedCount+'</strong></span></div><div class="vod-stat"><span class="vod-stat-icon">▣</span><span><small>Voos salvos</small><strong>'+all.length+'</strong></span></div><div class="vod-stat"><span class="vod-stat-icon">◷</span><span><small>Próximo ETD</small><strong>'+esc(next&&next.etd||'—')+'</strong></span></div>';
    var filterButtons=['all','MODEC','SBM','other'].map(function(k){return '<button class="'+(scheduleFilter===k?'on':'')+'" onclick="VOPSDashboard.group(\''+k+'\')">'+filterNames[k]+'</button>';}).join('');
    var airport='<section class="vod-card vod-airport"><div class="vod-cardhead"><div><h3>Condição do aeroporto</h3><span class="sm">Aerojac · SBJR</span></div><span class="vod-tag">SEM FONTE AO VIVO</span></div><b>Dados meteorológicos e NOTAM não conectados</b><div class="vod-detail">Status operacional não confirmado. Consulte os canais oficiais antes da operação.</div></section>';
    var actions=f?'<button class="p" onclick="VOPSDashboard.openFlight(\''+esc(f.id)+'\',\'checkin\')">Abrir este voo no V-OPS</button><button onclick="VOPSDashboard.openFlight(\''+esc(f.id)+'\',\'vdrops\')">Abrir V-Drops</button><button onclick="VOPSDashboard.openFlight(\''+esc(f.id)+'\',\'desemb\')">Gerar desembarque</button>':'<button class="p" onclick="rst()">Escolher voo salvo</button><button onclick="VOPSDashboard.newFlight()">Importar manifesto (PDF/Texto)</button>';
    host.innerHTML='<section id="vod"><div class="vod-top"><div class="vod-location"><span class="vod-location-icon">⌖</span><span><strong>Aerojac · SBJR</strong><small>V-OPS · Flight &amp; Ground Operations</small></span></div><span class="vod-date">'+esc(dateLabel)+'</span></div><div class="vod-greeting"><div><h2>Central de Operações</h2><p>Programação do V-OPS e voos assumidos neste aparelho.</p></div><span class="vod-source"><i class="vod-source-dot"></i>'+esc(cloudLabel())+'</span></div><div class="vod-stats">'+stats+'</div><div class="vod-layout"><div class="vod-col"><section class="vod-card"><div class="vod-cardhead"><div><h3>Programação — Aerojac (SBJR)</h3><span class="sm">Voos programados cadastrados no V-OPS</span></div><div class="vod-segment">'+filterButtons+'</div></div><input id="vod-search" type="search" placeholder="Buscar voo, aeronave, unidade..." value="'+esc(scheduleSearch)+'" oninput="VOPSDashboard.search(this.value)" aria-label="Buscar programação"><div class="vod-sched-head"><span>Hora</span><span>Unidade / destino</span><span>Aeronave</span><span>Empresa / situação</span><span>Grupo</span></div><div>'+schedule+'</div><div class="vod-foot">A programação vem dos dados cadastrados no V-OPS. Confira os horários e alterações antes de agir.</div></section><section class="vod-card"><div class="vod-cardhead"><div><h3>Meus Voos</h3><span class="sm">Selecione os voos que quer acompanhar.</span></div><div class="vod-segment"><button class="'+(view==='all'?'on':'')+'" onclick="VOPSDashboard.tab(\'all\')">Todos</button><button class="'+(view==='mine'?'on':'')+'" onclick="VOPSDashboard.tab(\'mine\')">Meus Voos</button></div></div><div class="vod-list">'+cards+'</div><button style="margin-top:10px" onclick="rst()">Abrir lista completa de voos</button></section></div><aside class="vod-col vod-aside">'+airport+'<section class="vod-card"><div class="vod-cardhead"><div><h3>Voo selecionado</h3><span class="sm">'+esc(selectedLabel)+'</span></div>'+(f?'<span class="vod-tag '+(operator(f)==='MODEC'?'vod-modec':operator(f)==='SBM'?'vod-sbm':'')+'">'+esc(operator(f))+'</span>':'')+'</div>'+(f?'<div class="vod-detail">'+esc([f.m.unit,f.m.date&&prettyDate(f.m.date),f.m.etd&&'ETD '+f.m.etd].filter(Boolean).join(' · '))+'</div>':'<div class="vod-empty">Nenhum voo assumido ainda.</div>')+'<div class="vod-cardhead" style="margin-top:14px"><h3>Ações do voo</h3></div><div class="vod-action-grid">'+actions+'</div></section><section class="vod-card"><div class="vod-cardhead"><div><h3>Alertas operacionais</h3><span class="sm">Exemplos demonstrativos</span></div><span class="vod-tag">DEMO</span></div><div class="vod-alert"><div><b>Confirmar equipe de embarque</b><small>Exemplo · confira os dados antes de compartilhar.</small></div></div><div class="vod-alert"><div><b>Revisar programação</b><small>Exemplo · confirme a última atualização.</small></div></div></section><section class="vod-card"><div class="vod-cardhead"><div><h3>Comunicação rápida</h3><span class="sm">Revise antes de copiar</span></div></div>'+messages+'</section></aside></div><div class="vod-foot">Seleções “Meus Voos” ficam neste aparelho/conta. Alertas e condição externa não são dados ao vivo.</div></section>';
    var input=doc.getElementById('vod-search'); if(input){input.value=scheduleSearch;}
  }
  function activeId() { try { return String(root.vopsBridge.id()||''); } catch(e) { return ''; } }
  /* abrirVoo só troca o # da URL; o voo muda no evento hashchange. A área só abre depois de confirmar o voo pedido. */
  function openFlight(id,area) {
    id=String(id);
    function fail() { if(root.toast)root.toast('Não foi possível abrir esse voo.'); }
    if(typeof root.abrirVoo!=='function') { fail(); return; }
    if(activeId()===id) { openArea(area); return; }
    var timer=0;
    function done() {
      root.removeEventListener('hashchange',done); clearTimeout(timer);
      if(activeId()===id) openArea(area); else fail();
    }
    root.addEventListener('hashchange',done); timer=setTimeout(done,2000);
    try { root.abrirVoo(id); } catch(e) { root.removeEventListener('hashchange',done); clearTimeout(timer); fail(); }
  }
  function openArea(area) {
    if(area==='vdrops'){if(typeof root.abrirVDrops==='function')root.abrirVDrops();else if(root.toast)root.toast('V-Drops não está disponível.');return;}
    if(typeof root.nav==='function')root.nav(area||'voos');
  }
  function newFlight() { try { if(typeof root.clr==='function')root.clr(); if(typeof root.novo==='function')root.novo(); } catch(e) { if(root.toast)root.toast('Não foi possível abrir um novo voo.'); } }
function open() { loadSelected(); view='all'; render(); }
  function pick(id,on) { if(on)selected[id]=true; else delete selected[id]; saveSelected(); render(); }
  function tab(v) { view=v==='mine'?'mine':'all'; render(); }
  function group(v) { scheduleFilter=['MODEC','SBM','other'].indexOf(v)>=0?v:'all'; render(); }
  function search(v) { scheduleSearch=String(v||''); var q=doc.getElementById('vod-search'),pos=q?q.selectionStart:scheduleSearch.length; render(); q=doc.getElementById('vod-search'); if(q){q.focus();try{q.setSelectionRange(pos,pos);}catch(e){}} }
  function copy(kind) {
    var f=chosenFlight(); if(!f) return;
    var text=msgText(kind,f);
    function done(ok) { if(root.toast) root.toast(ok?'Mensagem copiada':'Não foi possível copiar a mensagem'); }
    if(root.navigator&&root.navigator.clipboard&&root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(text).then(function(){done(true);},function(){done(legacyCopy(text));});
    else done(legacyCopy(text));
  }
  function legacyCopy(text) { try { var area=doc.createElement('textarea'); area.value=text; area.setAttribute('readonly',''); area.style.cssText='position:fixed;left:-9999px;top:0'; doc.body.appendChild(area); area.select(); var ok=doc.execCommand('copy'); area.remove(); return ok; } catch(e) { return false; } }
  function refresh() {
    var c=root.VOPSCloud;
    if(c&&c.flushNow) Promise.resolve(c.flushNow()).then(function(){render();},function(){render();});
    else render();
  }
  var api={open:open,pick:pick,tab:tab,group:group,search:search,openFlight:openFlight,newFlight:newFlight,copy:copy,refresh:refresh,render:render};
  root.VOPSDashboard=api;
})(typeof window!=='undefined'?window:null,typeof document!=='undefined'?document:null);
