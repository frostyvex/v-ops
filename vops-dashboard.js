/* V-OPS 4.35.6 · Dashboard operacional aditivo.
   Lê somente os dados locais já hidratados pelo VOPSCloud; não grava nem sincroniza voos.
   Preferências "Meus Voos" ficam separadas por conta neste aparelho. */
(function (root, doc) {
  'use strict';
  if (!root || !doc || root.VOPSDashboard) return;
  var KEY = 'vops_dashboard_meus_voos_v1';
  var view = 'all';
  var selected = {};
  var css = `
#vod{max-width:1180px;margin:0 auto;padding:8px 0 24px}
#vod .vod-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px}
#vod .vod-head p{margin:4px 0 0}
#vod .vod-beta{display:inline-flex;padding:5px 9px;border-radius:999px;background:var(--wb);color:var(--wt);border:1px solid var(--wbd);font-size:12px;font-weight:750}
#vod .vod-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0}
#vod .vod-stat{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:13px}
#vod .vod-stat small{display:block;color:var(--mu)}
#vod .vod-stat strong{display:block;font-size:23px;margin-top:4px}
#vod .vod-layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,.85fr);gap:14px;align-items:start}
#vod .vod-col{display:grid;gap:12px;min-width:0}
#vod .vod-card{background:var(--cd);border:1px solid var(--bd);border-radius:18px;padding:16px;box-shadow:var(--sh2)}
#vod .vod-cardhead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
#vod .vod-cardhead h3{margin:0;font-size:18px}
#vod .vod-segment{display:flex;gap:5px;background:var(--sf);border:1px solid var(--bd);padding:3px;border-radius:12px}
#vod .vod-segment button{min-height:36px;padding:7px 11px;border:0;box-shadow:none;background:transparent;font-size:14px}
#vod .vod-segment button.on{background:var(--pr);color:#fff}
#vod .vod-list{display:grid;gap:8px}
#vod .vod-flight{display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:10px;background:var(--bg);border:1px solid var(--bd);border-radius:13px;padding:10px}
#vod .vod-flight input{width:23px;height:23px;min-height:0;margin:0;accent-color:var(--ac)}
#vod .vod-title{font-weight:750}
#vod .vod-detail{display:block;margin-top:3px;font-size:13px;color:var(--mu)}
#vod .vod-time{font-weight:800;font-variant-numeric:tabular-nums}
#vod .vod-tag{display:inline-flex;border-radius:99px;padding:3px 8px;background:var(--sf);color:var(--tx);font-size:11px;font-weight:750}
#vod .vod-modec{background:#eee5ff;color:#4b2b8b}
#vod .vod-sbm{background:#dff8f1;color:#165c4e}
#vod .vod-group{margin:12px 0 4px;padding-bottom:6px;border-bottom:1px solid var(--bd);font-weight:800;font-size:12px;letter-spacing:.09em}
#vod .vod-sched{display:grid;grid-template-columns:55px minmax(0,1fr) auto;align-items:center;gap:9px;padding:9px 0;border-bottom:1px solid var(--bd)}
#vod .vod-sched:last-child{border-bottom:0}
#vod .vod-alert{display:flex;gap:9px;padding:10px;background:var(--wb);color:var(--wt);border:1px solid var(--wbd);border-radius:12px;margin-top:8px}
#vod .vod-alert:first-of-type{margin-top:0}
#vod .vod-alert b{font-size:13px}
#vod .vod-alert small{display:block;margin-top:3px}
#vod .vod-msg{border:1px solid var(--bd);border-radius:13px;padding:11px;background:var(--bg);margin-top:8px}
#vod .vod-msghead{display:flex;justify-content:space-between;align-items:center;gap:8px}
#vod .vod-msg p{margin:7px 0 0;font-size:14px}
#vod .vod-copy{min-height:36px;padding:6px 10px;font-size:13px;color:var(--ac)}
#vod .vod-empty{padding:15px;border:1px dashed var(--bd);border-radius:12px;color:var(--mu)}
#vod .vod-foot{font-size:12px;color:var(--mu);margin:12px 2px}
@media(max-width:850px){#vod .vod-layout{grid-template-columns:1fr}}
@media(max-width:560px){#vod .vod-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}#vod .vod-stat{padding:10px}#vod .vod-stat strong{font-size:20px}#vod .vod-card{padding:12px}#vod .vod-cardhead{align-items:flex-start;flex-direction:column}#vod .vod-head{align-items:flex-start}#vod .vod-head .row{justify-content:flex-end}#vod .vod-flight{grid-template-columns:25px minmax(0,1fr) auto;gap:7px;padding:8px}#vod .vod-detail{font-size:12px}#vod .vod-sched{grid-template-columns:43px minmax(0,1fr);gap:7px}#vod .vod-sched .vod-tag{grid-column:2;justify-self:start}}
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
  var MODEC = {BAC:1,MV20:1,MV22:1,MV23:1,MV24:1,MV26:1,MV27:1,MV30:1,MV31:1,MV32:1,MV33:1};
  var SBM = {FPIB:1,FPMR:1,FPPA:1,FPSA:1};
  function operator(record) {
    var m = record && (record.m || record) || {};
    var blob = [m.unit,m.prefix,m.dest,record && record.dest,record && record.voo,record && record.cia].join(' ').toUpperCase();
    if (/\bMODEC\b/.test(blob)) return 'MODEC';
    if (/\bSBM\b/.test(blob)) return 'SBM';
    var units = blob.match(/\b(?:BAC|MV20|MV22|MV23|MV24|MV26|MV27|MV30|MV31|MV32|MV33|FPIB|FPMR|FPPA|FPSA)\b/);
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
  function chosenFlight() { var a=flights().filter(function (f) { return selected[f.id]; }); return a[0] || flights()[0] || null; }
  function render() {
    var host=doc.getElementById('app'); if(!host) return;
    var all=flights(), list=all.filter(function(f){return view==='all'||!!selected[f.id];});
    var ps=plans().filter(function(p){return !p.op||p.op>=today();}).sort(function(a,b){return String(a.op||'').localeCompare(String(b.op||''))||String(a.etd||'').localeCompare(String(b.etd||''));});
    var groups={'MODEC':[],'SBM':[],'Outras unidades':[]};
    ps.forEach(function(p){groups[operator(p)].push(p);});
    var st=cloudState(), selectedCount=Object.keys(selected).filter(function(id){return selected[id];}).length;
    var next=ps[0], nextLabel=next?(next.etd||'—'):'—';
    var cards=list.map(function(f){
      var m=f.m, op=operator(f), checked=selected[f.id]?' checked':'';
      return '<label class="vod-flight"><input type="checkbox"'+checked+' aria-label="Selecionar '+esc(m.prefix||'voo')+'" onchange="VOPSDashboard.pick(\''+esc(f.id)+'\',this.checked)"><span><span class="vod-title">'+esc(m.prefix||'Voo sem prefixo')+' <span class="vod-tag '+(op==='MODEC'?'vod-modec':op==='SBM'?'vod-sbm':'')+'">'+esc(op)+'</span></span><span class="vod-detail">'+esc([m.unit,m.date,m.etd&&'ETD '+m.etd,f.data.fin?'Finalizado':'Em operação'].filter(Boolean).join(' · '))+'</span></span><span class="vod-time">'+esc(m.etd||'—')+'</span></label>';
    }).join('') || '<div class="vod-empty">'+(view==='mine'?'Você ainda não selecionou voos. Abra “Todos” e marque os que quer acompanhar.':'Não há voos salvos neste aparelho/conta.')+'</div>';
    var schedule='';
    ['MODEC','SBM','Outras unidades'].forEach(function(g){
      if(!groups[g].length && g==='Outras unidades') return;
      schedule += '<div class="vod-group">'+g+'</div>';
      schedule += groups[g].map(function(p){
        return '<div class="vod-sched"><b class="vod-time">'+esc(p.etd||'—')+'</b><span><b>'+esc(p.voo||'Voo programado')+'</b><span class="vod-detail">'+esc([prettyDate(p.op),p.dest,p.cia,p.ac].filter(Boolean).join(' · '))+'</span></span><span class="vod-tag">'+esc(({previsto:'Previsto',checkin:'Em check-in',nohorario:'No horário',atrasado:'Atrasado',decolou:'Decolou',pousou:'Pousou',concluido:'Concluído',transferido:'Transferido'})[p.sit]||'Programado')+'</span></div>';
      }).join('') || '<div class="vod-empty">Nenhum voo programado para '+esc(g)+'.</div>';
    });
    if(!ps.length) schedule='<div class="vod-empty">Nenhum voo futuro cadastrado. Use “Próximos voos” para incluir a programação.</div>';
    var f=chosenFlight();
    var messages=f?['confirm','update','transport'].map(function(k){
      var title=k==='confirm'?'Confirmação de equipe':k==='update'?'Confirmação da programação':'Confirmação de transporte';
      return '<div class="vod-msg"><div class="vod-msghead"><b>'+title+'</b><button class="vod-copy" onclick="VOPSDashboard.copy(\''+k+'\')">Copiar</button></div><p id="vod-msg-'+k+'">'+esc(msgText(k,f))+'</p></div>';
    }).join(''):'<div class="vod-empty">Selecione ou salve um voo para preparar mensagens.</div>';
    host.innerHTML='<section id="vod"><div class="vod-head"><div><h2>Dashboard operacional</h2><p class="sm">'+esc(cloudLabel())+'</p></div><div class="row"><button onclick="inicio()">← Início</button><button class="p" onclick="VOPSDashboard.refresh()">↻ Atualizar</button></div></div><span class="vod-beta">CONTEÚDO DEMONSTRATIVO · CONFIRA OS DADOS ANTES DE USAR</span><div class="vod-stats"><div class="vod-stat"><small>Voos selecionados</small><strong>'+selectedCount+'</strong></div><div class="vod-stat"><small>Voos salvos</small><strong>'+all.length+'</strong></div><div class="vod-stat"><small>Programados</small><strong>'+ps.length+'</strong></div><div class="vod-stat"><small>Próximo horário</small><strong>'+esc(nextLabel)+'</strong></div></div><div class="vod-layout"><div class="vod-col"><section class="vod-card"><div class="vod-cardhead"><div><h3>Meus Voos</h3><span class="sm">Selecione os voos que quer acompanhar.</span></div><div class="vod-segment"><button class="'+(view==='all'?'on':'')+'" onclick="VOPSDashboard.tab(\'all\')">Todos</button><button class="'+(view==='mine'?'on':'')+'" onclick="VOPSDashboard.tab(\'mine\')">Meus Voos</button></div></div><div class="vod-list">'+cards+'</div><button style="margin-top:10px" onclick="rst()">Abrir lista completa de voos</button></section><section class="vod-card"><div class="vod-cardhead"><h3>Programação por operador</h3><span class="sm">MODEC · SBM · dados do app</span></div>'+schedule+'<button style="margin-top:10px" onclick="prox()">Gerenciar próximos voos</button></section></div><aside class="vod-col"><section class="vod-card"><div class="vod-cardhead"><h3>Alertas demonstrativos</h3><span class="vod-tag">EXEMPLOS</span></div><div class="vod-alert"><div><b>Confirmar equipe de embarque</b><small>Exemplo de lembrete · verificar horário e lista do voo.</small></div></div><div class="vod-alert"><div><b>Revisar alteração de programação</b><small>Exemplo de alerta · confirmar a última atualização.</small></div></div><div class="vod-alert"><div><b>Confirmar transporte</b><small>Exemplo de alerta · combinar ponto de encontro.</small></div></div></section><section class="vod-card"><div class="vod-cardhead"><h3>Comunicação rápida</h3><span class="sm">'+(f?'Baseada em '+esc(f.m.prefix||'voo selecionado'):'Selecione um voo')+'</span></div>'+messages+'</section></aside></div><div class="vod-foot">Os voos e a programação vêm dos dados já sincronizados pelo V-OPS. Alertas e textos são exemplos; revise cada mensagem antes de compartilhar.</div></section>';
  }
  function open() { loadSelected(); view='all'; render(); }
  function pick(id,on) { if(on)selected[id]=true; else delete selected[id]; saveSelected(); render(); }
  function tab(v) { view=v==='mine'?'mine':'all'; render(); }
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
  var api={open:open,pick:pick,tab:tab,copy:copy,refresh:refresh,render:render};
  root.VOPSDashboard=api;
})(typeof window!=='undefined'?window:null,typeof document!=='undefined'?document:null);
