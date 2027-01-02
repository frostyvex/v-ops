/* V-Drops 0.1.13 · integração aditiva V-OPS → V-OPS Assistant.
   Somente leitura do atendimento ativo. Não salva no SharePoint nem altera S.
*/
(function(root){'use strict';
 const KEY='vops-assistant-live-payload-v1', BRIDGE='vops-assistant-bridge-v1';
 const TARGETS={
  BAC:{listId:'B9786853-2C4A-402F-9BF6-A4EA74403B36',site:'/teams/TT-Jacarepagu-BACALHAU',modernPath:'/teams/TT-Jacarepagu-BACALHAU/Lists/Status de Voos/NewForm.aspx'},
  MV15:{listId:'AE2DEB22-8D27-48EB-BD4C-E2D2177C31CE',site:'/teams/TT-FaroldeSoTom-MV15MV18MV33'},
  MV18:{listId:'E544208F-4AFC-4089-99AD-A5F4E722122B',site:'/teams/TT-FaroldeSoTom-MV18'},
  MV20:{listId:'6C09042E-7B86-4881-B97D-CAE2C26B7557',site:'/teams/TT-Jacarepagu-MV20',modernPath:'/teams/TT-Jacarepagu-MV20/Lists/Status de Voos/NewForm.aspx'},
  MV22:{listId:'',site:'/teams/TT-Jacarepagu-MV22',modernPath:'/teams/TT-Jacarepagu-MV22/Lists/Status de Voos/NewForm.aspx'},
  MV23:{listId:'7DF668AF-10ED-41F0-B197-60DA80BCE846',site:'/teams/TT-Jacarepagu-MV23',modernPath:'/teams/TT-Jacarepagu-MV23/Lists/Status de Voos/NewForm.aspx'},
  MV24:{listId:'B916B26E-62EE-4110-92C5-01B30476DFE1',site:'/teams/TT-Jacarepagu-MV24',modernPath:'/teams/TT-Jacarepagu-MV24/Lists/Status de Voos/NewForm.aspx'},
  MV26:{listId:'8C866DEF-12FF-47F3-B4B2-46B587C1F789',site:'/teams/TT-Jacarepagu-MV26',modernPath:'/teams/TT-Jacarepagu-MV26/Lists/Status de Voos/NewForm.aspx'},
  MV27:{listId:'C597CD08-13CC-4C46-B4B7-C37E5F855EAE',site:'/teams/TT-Jacarepagu-MV27',modernPath:'/teams/TT-Jacarepagu-MV27/Lists/Status de Voos/NewForm.aspx'},
  MV29:{listId:'D427FB76-D8E3-4D96-B08C-633C95832749',site:'/teams/TT-Maca-MV29'},
  MV30:{listId:'47B2A38D-3F3F-4400-86D5-3BCCF93A0D36',site:'/teams/TT-Jacarepagu-MV30',modernPath:'/teams/TT-Jacarepagu-MV30/Lists/Status de Voos/NewForm.aspx'},
  MV31:{listId:'FB3C4305-EADB-4333-8E62-54A49889D897',site:'/teams/TT-CaboFrio-MV31'},
  MV32:{listId:'E11050F8-93F7-44D9-8E19-F07C827DF3F8',site:'/teams/TT-Maric-MV32'},
  MV33:{listId:'B8ED4674-DBCD-4E56-8A72-4C99E63EE3E6',site:'/teams/TT-FaroldeSoTom-MV33'},
  TEMIS:{listId:'DD36107B-3018-4374-805C-9372059B9D6D',site:'/teams/TT-Jacarepagu-TEMIS'}
 };
 // Endereço do formulário Novo item. Pela página da lista onde o caminho é conhecido (igual à MV23, que já funcionou no tablet); as demais, pelo código da lista.
 function formUrl(unit){const t=TARGETS[norm(unit).toUpperCase()];if(!t)return '';const base='https://modec.sharepoint.com';return t.modernPath?base+encodeURI(t.modernPath):base+t.site+'/_layouts/15/listform.aspx?PageType=8&ListId=%7B'+t.listId+'%7D'}
 const TYPES=['Regular','Fretado','Vip','Humanitário','Aproveitamento'];
 const norm=v=>String(v==null?'':v).replace(/\s+/g,' ').trim();
 const diag=(level,area,message,details)=>{try{if(root.VOPSDiagnostics&&root.VOPSDiagnostics.log)root.VOPSDiagnostics.log(level,area,message,details)}catch(_){}};
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function snapshot(){if(!root.vopsBridge||typeof root.vopsBridge.snapshot!=='function')throw Error('O atendimento ativo não está disponível. Abra um voo salvo primeiro.');const s=root.vopsBridge.snapshot();if(!s||!s.m)throw Error('O atendimento não contém os dados principais.');return s}
 function inferType(m){const u=norm(m.unit).toUpperCase();if(u==='BAC'||u==='BACALHAU'||u==='MV27'||u==='TEMIS')return 'Fretado';return 'Regular'}
 // O V-OPS guarda DD/MM/AAAA; o contrato do Assistant usa AAAA-MM-DD. Data inválida vira vazio e bloqueia o envio.
 function isoDate(v){const t=norm(v);let m=t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/),y,mo,d;if(m){d=m[1];mo=m[2];y=m[3]}else if((m=t.match(/^(\d{4})-(\d{2})-(\d{2})$/))){y=m[1];mo=m[2];d=m[3]}else return '';const x=new Date(Date.UTC(+y,+mo-1,+d));return x.getUTCMonth()===+mo-1&&x.getUTCDate()===+d?`${y}-${mo}-${d}`:''}
 const showValue=v=>{const m=String(v==null?'':v).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?$/);return m?`${m[3]}/${m[2]}/${m[1]}${m[4]?' '+m[4]:''}`:v};
 /* Como terminou o voo para a MODEC: 'transferido', 'sim' (teve desembarque), 'nao' (não precisou) ou '' (não dá para saber).
    A resposta fica no voo em S.desModec; vopsDesembarque também reconhece voo antigo que já tem carro ou relatório. */
 function situacao(s){let v='';try{if(typeof root.vopsDesembarque==='function')v=root.vopsDesembarque(s)||''}catch(_){}return v||(s.tr?'transferido':s.desModec==='nao'||s.desModec==='sim'?s.desModec:'')}
 /* Usou a transferência: Sim. Teve (ou dispensou) desembarque: Não. Os dois sinais juntos, ou nenhum: vazio, para a pessoa responder. */
 function transferidoDoVoo(s){const m=situacao(s),t=s.tr===true||s.tr===1||s.tr==='1',resp=s.desModec==='sim'||s.desModec==='nao';if(t)return resp?'':'Sim';return m==='sim'||m==='nao'||s.tr===0||s.tr===false?'Não':''}
 const TEXTO={desembarque:'Desembarque. Informações completas no anexo.',hotel:'As informações do retorno ao hotel dos colaboradores MODEC estão no anexo.',nao:'Não houve necessidade de desembarque logístico para colaboradores MODEC.'};
 function destino(s,rs,opts){const t=rs.transferido||transferidoDoVoo(s);return (opts&&opts.destinoDesembarque)||rs.destino||(t==='Sim'?'hotel':situacao(s)==='nao'?'nao':'desembarque')}
 function getFields(s,opts){const m=s.m||{},man=s.man||{},unit=norm(m.unit),prefix=norm(m.prefix),pre=root.VOPSPreposto&&root.VOPSPreposto.get?root.VOPSPreposto.get():'';
  const aircraft=(root.VOPSCloud&&root.VOPSCloud.listas?root.VOPSCloud.listas().aeronaves||[]:[]).find(x=>norm(x.prefix).toUpperCase()===prefix.toUpperCase());
  const model=norm(m.nmod||(aircraft&&aircraft.modelo)||''); const company=norm(m.cia||(aircraft&&aircraft.cia)||'');
  const dt=isoDate(m.date),etd=norm(m.etd),dep=norm(s.op21&&s.op21.depReal)||etd;
  const troca=norm(man.troca).replace(/x/i,' x ');
  const yesNo=v=>v===true||v===1||v==='1'||/^(sim|yes|true)$/i.test(norm(v))?'Sim':v===false||v===0||v==='0'||/^(não|nao|no|false)$/i.test(norm(v))?'Não':'';
  const type=opts.tipoVoo||inferType(m);
  /* Cada ocorrência: a resposta dada no V-Drops vale mais que a do voo. Sem resposta fica vazio, nunca vira Não sozinho. */
  const rs=opts.respostas||s.vd||{},dest=destino(s,rs,opts),obs=norm(s.opPlanilhaObs||''),naoSe='Não se aplica.',sn=(k,v)=>rs[k]||yesNo(v),lista=v=>String(v==null?'':v).split('\n').map(norm).filter(Boolean).join('; ');
  const oc=(k,d,on,tx)=>{const r=sn(k,on);return {[k]:r,[d]:r==='Não'?naoSe:norm(rs[d]!=null?rs[d]:lista(tx))}};
  const ns=man.ns||{},faltou=(Array.isArray(ns.sel)?ns.sel:[]).map(i=>s.ida&&s.ida[i]&&s.ida[i].n).filter(Boolean).concat(ns.tx||'').join('\n');
  return {atendimento:norm(m.atend),dataVoo:dt&&etd?`${dt}T${etd}`:dt,tipoVoo:type,unidade:unit,aeronave:prefix,companhia:company,modelo:model,troca:troca||'0 x 0',...oc('malote','descMalote',man.ml&&man.ml.on,man.ml&&man.ml.tx),...oc('noShow','descNoShow',ns.on,faltou),...oc('material','descMaterial',man.rt&&man.rt.on,man.rt&&man.rt.tx),decolagem:dt&&dep?`${dt}T${dep}`:dep,pouso:dt&&norm(s.pouso)?`${dt}T${norm(s.pouso)}`:norm(s.pouso),preposto:pre,observacoes:norm(rs.observacoes!=null?rs.observacoes:dest==='desembarque'?obs:TEXTO[dest]+(obs?' '+obs:''))||naoSe,transferido:rs.transferido||transferidoDoVoo(s),desembarque:TEXTO[dest]||TEXTO.desembarque};
 }
 /* Nome de cada campo como a pessoa lê na tela (os nomes técnicos seguem iguais no envio). */
 const ROTULO={atendimento:'Atendimento',dataVoo:'Data e hora do voo',tipoVoo:'Tipo do voo',unidade:'Unidade',aeronave:'Aeronave',companhia:'Companhia',modelo:'Modelo',troca:'Troca',malote:'Malote',descMalote:'Descrição do malote',noShow:'No-show',descNoShow:'Descrição do no-show',material:'Material',descMaterial:'Descrição do material',decolagem:'Decolagem',pouso:'Pouso',preposto:'Preposto',observacoes:'Observações',transferido:'Voo transferido',desembarque:'Texto do desembarque'};
 function validate(f){const required=['atendimento','dataVoo','tipoVoo','aeronave','companhia','modelo','preposto','decolagem','pouso','malote','descMalote','noShow','descNoShow','material','descMaterial','transferido'];return required.filter(k=>!norm(f[k])&&!(DESCRICAO[k]&&!f[DESCRICAO[k]]))}
 /* Campos que dá para responder ali mesmo, dentro do atendimento. */
 const SIMNAO=['malote','noShow','material','transferido'],DESCRICAO={descMalote:'malote',descNoShow:'noShow',descMaterial:'material'},IMAGENS={};
 const vooId=()=>String(root.vopsBridge&&root.vopsBridge.id?root.vopsBridge.id():'');
 const CAMPO='max-width:100%;min-height:40px;margin:2px 0 0;padding:4px 8px;border:1px solid var(--bi);border-radius:10px;background:var(--cd);color:var(--tx);font:600 15px system-ui';
 function typeSelect(v){return `<select id="vd-type" aria-label="Tipo do voo" style="width:auto;cursor:pointer;${CAMPO}">${TYPES.map(t=>`<option ${t===v?'selected':''}>${t}</option>`).join('')}</select>`}
 function fieldHTML(k,v,f){
  if(k==='tipoVoo')return typeSelect(v);
  if(SIMNAO.includes(k))return `<select data-vd="${k}" aria-label="${ROTULO[k]}" style="width:auto;cursor:pointer;${CAMPO}${v?'':';border:2px solid var(--rd)'}">${v?'':'<option value="" selected>Escolha</option>'}${['Sim','Não'].map(t=>`<option ${t===v?'selected':''}>${t}</option>`).join('')}</select>`;
  if(k==='observacoes'||(DESCRICAO[k]&&f[DESCRICAO[k]]==='Sim'))return `<input data-vd="${k}" aria-label="${ROTULO[k]}" value="${esc(v)}" autocomplete="off" style="width:100%;${CAMPO}${v?'':';border:2px solid var(--rd)'}">`;
  return '<b>'+esc(showValue(v)||'—')+'</b>';
 }
 function gridHTML(f){return Object.entries(f).map(([k,v])=>`<div style="min-width:0;overflow-wrap:anywhere"><span style="color:var(--mu);font-size:14px">${esc(ROTULO[k]||k)}</span><br>${fieldHTML(k,v,f)}</div>`).join('')}
 function bindFields(s,modal){
  const rs=Object.assign({},s.vd||{}),grid=modal.querySelector('#vd-grid'),sel=modal.querySelector('#vd-dest');
  /* As respostas ficam guardadas no voo, para não perguntar de novo. */
  const guarda=()=>{try{if(root.vopsBridge&&root.vopsBridge.vdrops)root.vopsBridge.vdrops(rs)}catch(e){diag('WARN','V-DROPS','Não foi possível guardar as respostas no voo.',{error:e.message})}};
  const aviso=()=>{const el=modal.querySelector('#vd-img'),d=sel.value,im=IMAGENS[vooId()],tem=!!im&&(!!im.anexada||im.exp>Date.now());el.textContent=d==='nao'?'Sem desembarque MODEC: a imagem não vai para o formulário.':d==='hotel'&&!tem?'Atenção: o texto diz que há um anexo, mas a imagem do retorno ao hotel ainda não foi enviada. Envie pela aba Desembarque ou cole abaixo.':'';el.style.color=d==='hotel'?'var(--rd)':'var(--mu)';el.style.display=el.textContent?'':'none';const cx=modal.querySelector('#vd-imgbox');cx.style.display=d==='nao'?'none':'';modal.querySelector('#vd-img-resumo').textContent=imagemResumo(im);modal.querySelector('#vd-img-ver').innerHTML=imagemHTML(im)};
  const now=()=>getFields(s,{tipoVoo:modal.querySelector('#vd-type').value,respostas:rs});
  const status=f=>{const missing=validate(f),st=modal.querySelector('#vd-status');st.style.color=missing.length?'var(--rd)':'var(--gr)';st.textContent=missing.length?'Falta preencher: '+missing.map(k=>ROTULO[k]||k).join(', '):'Tudo preenchido. Confira antes de enviar.'};
  grid.addEventListener('input',e=>{const k=e.target.getAttribute('data-vd');if(k&&e.target.tagName==='INPUT'){rs[k]=e.target.value;status(now())}});
  grid.addEventListener('change',e=>{const k=e.target.getAttribute('data-vd');if(e.target.tagName!=='SELECT'){if(k)guarda();return}if(k){rs[k]=e.target.value;if(k==='transferido'){delete rs.destino;sel.value=destino(s,rs);aviso()}guarda()}const f=now();grid.innerHTML=gridHTML(f);status(f);const again=grid.querySelector(k?`[data-vd="${k}"]`:'#vd-type');if(again)again.focus()});
  sel.value=destino(s,rs);aviso();modal.vdAviso=aviso;
  sel.addEventListener('change',()=>{rs.destino=sel.value;guarda();const f=now();grid.innerHTML=gridHTML(f);status(f);aviso()});
  return now;
 }
 /* Imagem recebida: mostra a que está guardada no Assistant, não a que a pessoa acha que mandou. */
 const hora=ts=>{const d=new Date(ts);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
 const vale=im=>!!im&&im.exp>Date.now();
 function imagemResumo(im){return im&&im.anexada?'✓ anexada às '+hora(im.anexada):vale(im)?'✓ recebida às '+hora(im.em):im&&im.conferindo?'conferindo…':'nenhuma'}
 function imagemHTML(im){
  const ver=im&&im.url&&(im.anexada||vale(im)),foto=ver?`<button type="button" data-vd-zoom aria-label="Ampliar a imagem do desembarque" style="flex:0 1 190px;min-width:140px;padding:0;border:1px solid var(--bi);border-radius:10px;background:#F2F4F7;overflow:hidden;cursor:zoom-in;line-height:0"><img src="${im.url}" alt="Imagem recebida pelo V-Drops" style="display:block;width:100%;height:auto;max-height:260px;object-fit:contain"></button>`:'';
  const tx=im&&im.anexada?`<b style="color:var(--gr)">✓ Anexada ao formulário às ${hora(im.anexada)}.</b><br>Confira lá e salve.`:vale(im)?`<b style="color:var(--gr)">✓ Esta é a imagem que o V-Drops recebeu.</b><br>Enviada às ${hora(im.em)}. Anexe no formulário até ${hora(im.exp)}.`:im&&im.conferindo?'Conferindo a imagem…':'Nenhuma imagem deste voo está guardada agora. Envie pela aba Desembarque ou cole aqui. Ela fica guardada por 15 minutos.';
  return foto+`<div style="flex:1 1 130px;min-width:0;font-size:14px">${tx}${ver?'<br><span style="color:var(--mu)">Toque na imagem para ampliar.</span>':''}</div>`;
 }
 function ampliar(url){
  const old=document.getElementById('v-drops-zoom');if(old)old.remove();
  const o=document.createElement('div');o.id='v-drops-zoom';o.setAttribute('data-fora','');o.setAttribute('role','dialog');o.setAttribute('aria-label','Imagem do desembarque ampliada');o.style.cssText='position:fixed;inset:0;z-index:100001;background:#100b1dee;display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px;font:16px system-ui';
  o.innerHTML='<div style="flex:none;display:flex;gap:10px"><button type="button" data-z="tam">Tamanho real</button><button type="button" data-z="fim">Fechar</button></div><div style="min-height:0;max-width:100%;overflow:auto;border-radius:10px;background:#F2F4F7;line-height:0"><img alt="Imagem do desembarque ampliada"></div>';
  const img=o.querySelector('img'),tam=o.querySelector('[data-z="tam"]');let real=false;
  const pinta=()=>{img.style.cssText=real?'display:block;max-width:none;cursor:zoom-out':'display:block;max-width:100%;max-height:calc(100vh - 90px);max-height:calc(100dvh - 90px);cursor:zoom-in';tam.textContent=real?'Caber na tela':'Tamanho real'};
  img.src=url;img.onclick=tam.onclick=()=>{real=!real;pinta()};o.querySelector('[data-z="fim"]').onclick=()=>o.remove();pinta();document.body.appendChild(o);o.querySelector('[data-z="fim"]').focus();
 }
 const avisaAberto=()=>{const m=document.getElementById('v-drops-modal');if(m&&m.vdAviso)m.vdAviso()};
 /* Pergunta ao Assistant qual imagem deste voo está guardada com ele. Sem resposta, vale o que esta tela já sabe. */
 function conferirImagem(){
  const id=vooId(),node=bridgeNode();if(!id||!assistantInfo())return Promise.resolve();
  if(!IMAGENS[id])IMAGENS[id]={exp:0,conferindo:true};avisaAberto();
  return new Promise(ok=>{let t=0;
   const fim=()=>{ob.disconnect();clearTimeout(t);if(IMAGENS[id]&&IMAGENS[id].conferindo)delete IMAGENS[id];avisaAberto();ok()};
   const ob=new MutationObserver(()=>{let r;try{r=JSON.parse(node.getAttribute('data-vops-response')||'{}')}catch(_){return}const d=r.detail||{};if(r.name!=='vops-assistant-image-current'||d.atendimentoId!==id)return;
    const antes=IMAGENS[id]||{};
    if(d.ok&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(String(d.dataUrl||'')))IMAGENS[id]={url:d.dataUrl,em:Number(d.createdAt)||Date.now(),exp:Number(d.expiresAt)||0};
    else if(Number(d.attachedAt)>0)IMAGENS[id]={url:antes.url,em:antes.em,exp:0,anexada:Number(d.attachedAt)};
    else delete IMAGENS[id];
    fim()});
   ob.observe(node,{attributes:true,attributeFilter:['data-vops-response']});t=setTimeout(fim,4000);
   node.setAttribute('data-vops-request',JSON.stringify({id:'ver-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),name:'vops-assistant-get-image',detail:{atendimentoId:id}}));
  });
 }
 /* Formulários que a pessoa confirmou ter salvo lá no Teams: marca o dia e a hora no voo e avisa o script que já marcou. */
 let salvosOb=null;
 function conferirSalvos(){
  const node=document.getElementById(BRIDGE);if(!node||!node.getAttribute('data-vops-userscript-ready')||!root.vopsBridge||typeof root.vopsBridge.formSalvo!=='function')return;
  const pede=d=>node.setAttribute('data-vops-request',JSON.stringify({id:'salvos-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),name:'vops-assistant-get-saved',detail:d||{}}));
  if(!salvosOb){salvosOb=new MutationObserver(()=>{let r;try{r=JSON.parse(node.getAttribute('data-vops-response')||'{}')}catch(_){return}if(r.name!=='vops-assistant-saved-list'||!r.detail||!Array.isArray(r.detail.list))return;
    const marked=r.detail.list.filter(x=>x&&x.id&&Number(x.at)>0&&root.vopsBridge.formSalvo(String(x.id),Number(x.at)));
    if(marked.length){diag('SUCCESS','V-DROPS','Formulário do Teams marcado como salvo no voo.',{voos:marked.length});if(typeof root.toast==='function')root.toast('Formulário do Teams marcado como salvo.');pede({marked:marked})}});
   salvosOb.observe(node,{attributes:true,attributeFilter:['data-vops-response']})}
  pede();
 }
 function close(){const x=document.getElementById('v-drops-modal');if(x)x.remove()}
 function open(){let s,f;try{s=snapshot();f=getFields(s,{tipoVoo:inferType(s.m)});diag('INFO','V-DROPS','Tela de preparação aberta.',{version:'0.1.13',unit:norm(s.m.unit)})}catch(e){diag('WARN','V-DROPS',e.message);if(typeof root.toast==='function')root.toast(e.message);else console.warn('V-Drops:',e.message);return}
  const missing=validate(f);const modal=document.createElement('div');modal.id='v-drops-modal';modal.style.cssText='position:fixed;inset:0;z-index:99999;background:#100b1dcc;display:flex;align-items:center;justify-content:center;padding:14px;font:16px/1.45 system-ui;color:var(--tx)';
  modal.innerHTML=`<section style="background:var(--cd);border:1px solid var(--bd);border-radius:18px;width:min(680px,100%);max-height:92vh;overflow:auto;padding:20px"><header style="display:flex;justify-content:space-between;gap:12px;align-items:center"><div><small style="color:var(--lk);font-weight:700;font-size:14px">Formulário do Teams</small><h2 style="margin:3px 0 0">V-Drops</h2></div><button id="vd-close" type="button">Fechar</button></header><p>Confira os dados antes de enviar. Quem salva o formulário é você.</p><div id="vd-salvo"></div><div id="vd-ast" role="status" style="font-size:14px"></div><label style="display:block;margin:12px 0">Texto do campo Desembarque<select id="vd-dest" style="width:100%;padding:12px;font:inherit"><option value="desembarque">Desembarque</option><option value="hotel">Voo transferido: retorno ao hotel</option><option value="nao">Não precisou de desembarque</option></select></label><p id="vd-img" role="status" style="margin:0 0 12px;font-size:14px"></p><details id="vd-imgbox" open style="margin:0 0 12px;background:var(--sf);border-radius:12px;padding:12px"><summary style="cursor:pointer"><b>Imagem do desembarque</b> <span id="vd-img-resumo" role="status" style="font-size:14px;color:var(--mu)"></span></summary><div id="vd-img-ver" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:10px"></div><button id="vd-paste-open" type="button" style="width:100%;margin-top:10px;background:var(--cd);color:var(--tx);border:1px solid var(--bi);border-radius:12px;padding:10px;font:600 15px system-ui">Colar imagem da área de transferência</button></details><div style="background:var(--sf);border-radius:12px;padding:12px"><b>Atendimento ${esc(f.atendimento||'—')} · ${esc(f.unidade||'unidade não identificada')}</b><div id="vd-grid" style="font-size:15px;margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px 14px">${gridHTML(f)}</div></div><p id="vd-status" role="status" style="color:${missing.length?'var(--rd)':'var(--gr)'}">${missing.length?'Falta preencher: '+missing.map(k=>ROTULO[k]||k).join(', '):'Tudo preenchido. Confira antes de enviar.'}</p><button id="vd-send" type="button" style="width:100%;background:#5426A8;color:white;border:0;border-radius:12px;padding:14px;font:600 16px system-ui">Transferir dados para o script do V-Drops</button><p style="font-size:14px;color:var(--mu)">A imagem pode ser enviada diretamente pelo gerador ou colada aqui como alternativa. No retorno ao hotel o texto muda, mas a imagem é a mesma.</p></section>`;
  document.body.appendChild(modal);jaSalvo(s,modal.querySelector('#vd-salvo'));assistantCard(modal.querySelector('#vd-ast'));modal.querySelector('#vd-close').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});const now=bindFields(s,modal);modal.querySelector('#vd-send').onclick=()=>send(now(),modal);modal.querySelector('#vd-paste-open').onclick=()=>pasteImage();modal.querySelector('#vd-img-ver').addEventListener('click',e=>{const im=IMAGENS[vooId()];if(im&&im.url&&e.target.closest('[data-vd-zoom]'))ampliar(im.url)});conferirImagem();
 }
 /* Já foi salvo: avisa antes de a pessoa preencher de novo. Quem tocou em "sim" por engano desmarca aqui. */
 function jaSalvo(s,el){
  const at=s.vdS&&Number(s.vdS.at);if(!at)return;
  el.innerHTML=`<div role="status" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border:1px solid var(--gr);border-radius:12px;padding:10px 12px;margin:0 0 10px"><span style="flex:1 1 220px"><b style="color:var(--gr)">✓ Formulário salvo em ${esc(quando(at))}.</b><br>Não precisa preencher de novo.</span><button type="button" id="vd-nao-salvo">Não foi salvo</button></div>`;
  el.querySelector('#vd-nao-salvo').onclick=()=>{root.vopsBridge.formSalvo(vooId(),0);el.innerHTML=''};
 }
 const quando=ts=>{const d=new Date(ts),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+' às '+hora(ts)};
 async function send(fields,modal){const dest=modal.querySelector('#vd-dest').value,missing=validate(fields),unit=norm(fields.unidade).toUpperCase(),target=TARGETS[unit];if(!target){modal.querySelector('#vd-status').textContent='A integração MODEC ainda não tem destino configurado para '+(fields.unidade||'a unidade detectada')+'. Nenhum dado foi transferido.';return}if(missing.length){modal.querySelector('#vd-status').textContent='Falta preencher: '+missing.map(k=>ROTULO[k]||k).join(', ');return}
  const payload={schema:'vops-assistant-live/1',mode:'LIVE',createdAt:Date.now(),expiresAt:Date.now()+15*60*1000,target:{company:'MODEC',unit,listId:target.listId},fields,meta:{source:'V-OPS',sourceVersion:root.VOPS_VERSAO||'unknown',atendimentoId:String(root.vopsBridge.id()),disembarkKind:dest,janelaComX:!!(INST()&&INST().mesmaJanela&&INST().mesmaJanela()),attachmentExpected:dest!=='nao'}};
  try{const sendButton=modal.querySelector('#vd-send');sendButton.disabled=true;sendButton.textContent='Conferindo o script do V-Drops…';const node=bridgeNode();const assistant=await assertAssistantReady(node);diag('INFO','V-DROPS','Enviando pacote LIVE ao script do V-Drops.',{manager:assistant.manager,version:assistant.version,unit:fields.unidade});const status=modal.querySelector('#vd-status'),button=modal.querySelector('#vd-send');button.disabled=true;button.textContent='Enviando…';let finished=false;const observer=new MutationObserver(()=>{let r;try{r=JSON.parse(node.getAttribute('data-vops-response')||'{}')}catch(e){return}if(!r.name||!r.name.startsWith('vops-assistant-live-saved'))return;finished=true;observer.disconnect();if(r.detail&&r.detail.ok){status.textContent='Dados recebidos pelo script do V-Drops. Abra o formulário de '+unit+' pelo botão abaixo para continuar.';button.textContent='Dados enviados';showFormLink(modal,unit);diag('SUCCESS','V-DROPS','Pacote LIVE confirmado pelo script do V-Drops.',{version:assistant.version,unit:fields.unidade,fieldCount:Object.keys(fields).length});}else{const why=(r.detail&&r.detail.error)||'motivo não informado';status.textContent='O script do V-Drops recusou os dados: '+why+'. Verifique se o userscript está ativo.';diag('ERROR','V-DROPS','Script do V-Drops recusou o pacote LIVE.',{error:why});button.disabled=false;button.textContent='Tentar novamente';}});observer.observe(node,{attributes:true,attributeFilter:['data-vops-response']});node.setAttribute('data-vops-request',JSON.stringify({id:String(Date.now()),name:'vops-assistant-send-live',detail:payload}));setTimeout(()=>{if(!finished){observer.disconnect();status.textContent='Não recebi confirmação do script do V-Drops. Confira se o userscript está ativo neste navegador e tente novamente.';button.disabled=false;button.textContent='Tentar novamente'}},10000);
  }catch(e){modal.querySelector('#vd-status').textContent='Falha na transferência: '+e.message;diag('ERROR','V-DROPS','Falha ao transferir dados ao script do V-Drops.',{error:e.message});modal.querySelector('#vd-send').disabled=false;modal.querySelector('#vd-send').textContent='Tentar novamente'}}
 function showFormLink(modal,unit){const url=formUrl(unit),old=modal.querySelector('#vd-form-link');if(old)old.remove();if(!url)return;const a=document.createElement('a');a.id='vd-form-link';a.href=url;a.target='_blank';/* sempre à parte: na mesma janela, o Salvar do Teams caía em about:blank (4.96.0) */a.rel='noopener noreferrer';a.textContent='Abrir formulário do Teams · '+unit;a.style.cssText='display:block;box-sizing:border-box;width:100%;margin-top:8px;background:#26734d;color:#fff;text-align:center;text-decoration:none;border-radius:12px;padding:14px;font:600 16px system-ui';modal.querySelector('#vd-send').insertAdjacentElement('afterend',a)}
 /* Assistant: mostra só o próximo passo (instalar o Tampermonkey, instalar, atualizar) ou confirma que está na última versão. Confere a versão publicada toda vez. */
 const SCRIPT_URL='https://frostyvex.github.io/v-ops/assistant/vops-assistant.user.js';
 function assistantInfo(){try{const o=JSON.parse(document.getElementById(BRIDGE).getAttribute('data-vops-userscript-ready')||'null');if(!o||!o.version)return null;o.version=emUso('vdrops',o.version);return o}catch(_){return null}}
 const INST=()=>typeof window!=='undefined'&&window.VOPSInstalar||null;
 function emUso(nome,v){const I=INST();return I&&I.versao?I.versao(nome,v):v}
 async function renova(nome,pub){const I=INST();return !!(I&&I.renova&&await I.renova(nome,pub))}
 function newer(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false}
 function extensionLink(ua){ua=String(ua||'');if(/iPhone|iPad|iPod/i.test(ua)||/Macintosh/i.test(ua)&&typeof navigator!=='undefined'&&navigator.maxTouchPoints>1)return ['Userscripts','https://apps.apple.com/br/app/userscripts/id1463298887'];if(/Firefox\//i.test(ua))return ['Tampermonkey','https://addons.mozilla.org/pt-BR/firefox/addon/tampermonkey/'];if(/Edg\//i.test(ua))return ['Tampermonkey','https://microsoftedge.microsoft.com/addons/detail/iikmkjmpaadaobahmlepeloendndfphd'];if(/OPR\//i.test(ua))return ['Tampermonkey','https://addons.opera.com/en/extensions/details/tampermonkey/'];return ['Tampermonkey','https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo']}
 async function publishedVersion(file){const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch('assistant/'+(file||'vops-assistant.user.js'),{cache:'no-cache',signal:c.signal});return r.ok?((await r.text()).match(/@version\s+([\d.]+)/)||[])[1]||'':''}catch(_){return ''}finally{clearTimeout(t)}}
 function petroInfo(){try{const v=document.getElementById('vops-painel-ptbr').getAttribute('data-script');return v?{version:emUso('petrobras',v)}:null}catch(_){return null}}
 const assistantCard=el=>scriptCard(el,{id:'vdrops',nome:'script do V-Drops',url:SCRIPT_URL,info:assistantInfo,para:'transferir os dados',ext:true});
 /* Se o V-Drops aparece logo acima, o passo do Tampermonkey já está lá: aqui fica só um link curto. */
 const petroCard=el=>scriptCard(el,{id:'petrobras',nome:'script da Petrobras',file:'vops-painel-petrobras.user.js',url:SCRIPT_URL.replace('vops-assistant','vops-painel-petrobras'),info:petroInfo,para:'enviar os voos do painel',ext:document.documentElement.hasAttribute('data-sem-vdrops')});
 const emailInfo=()=>{const C=window.VOPSCorreio,v=C&&C.versao();return v?{version:window.VOPSInstalar.versao('manifestos',v)}:null};
 const emailCard=el=>scriptCard(el,{id:'manifestos',nome:'script do e-mail',file:'vops-email-manifestos.user.js',url:SCRIPT_URL.replace('vops-assistant','vops-email-manifestos'),info:emailInfo,para:'receber os manifestos',ext:false});
 async function scriptCard(el,o){
  const Nome=o.nome[0].toUpperCase()+o.nome.slice(1);
  el.textContent='Conferindo a versão do '+o.nome+'…';
  const pub=await publishedVersion(o.file);let info=o.info();
  if(info&&pub&&newer(pub,info.version)&&await renova(o.id,pub))info=o.info();
  if(!el.isConnected)return;
  const old=info&&pub&&newer(pub,info.version),btn=(href,label,main)=>`<a data-ast="${main?'script':'ext'}" href="${href}" target="_blank" rel="noopener noreferrer" style="display:block;box-sizing:border-box;margin-top:8px;padding:13px;border-radius:12px;text-align:center;text-decoration:none;font:600 15px system-ui;${main?'background:#5426A8;color:#fff':'background:var(--sf);color:var(--tx);border:1px solid var(--bi)'}">${label}</a>`;
  if(info&&!old){el.innerHTML=pub?`<span style="color:var(--gr);font-weight:600">✓ ${Nome} ${esc(info.version)} ativo, na última versão. Ele se atualiza sozinho.</span>`:`${Nome} ${esc(info.version)} ativo. Sem internet, não consegui conferir se é a última versão.`;return}
  const ext=extensionLink(navigator.userAgent),ios=ext[0]==='Userscripts';
  /* Ícone da tela de início do iPhone: o sistema não roda scripts ali, então instalar não adiantaria. */
  if(ios&&navigator.standalone===true){el.innerHTML='<b>Abra o V-OPS pelo Safari.</b><br>O ícone da tela de início do iPhone não roda scripts. Se já instalou, está tudo certo: é só usar o V-OPS por lá.<div style="margin-top:10px">'+window.VOPSInstalar.safari()+'</div>';return}
  const guia=ios?`<ol data-ast-ios style="margin:10px 0 0;padding-left:20px;line-height:1.5">${old?'':'<li>Em Ajustes, na parte do Safari, abra <b>Extensões</b>, ligue o <b>Userscripts</b> e permita em todos os sites.</li>'}<li>Toque no botão do script. Abre uma página de código: é normal no iPhone.</li><li>Toque no ícone ao lado do endereço, em <b>Userscripts</b>, e confirme a instalação.</li><li>Volte aqui e toque em <b>Já confirmei</b>.</li></ol>`:'';
  el.innerHTML=old?`<b>Tem versão nova do ${o.nome}: ${esc(pub)}</b> (a sua é ${esc(info.version)}). Atualize para poder ${o.para}: ${ios?'siga os passos abaixo':'clique abaixo e confirme em Atualizar'}. É só desta vez: depois ele se atualiza sozinho.`+guia+btn(o.url,'Atualizar '+o.nome,true)
   :`<b>O ${o.nome} não está ativo neste navegador.</b><br>`+(o.ext?`Primeira vez? Faça os dois passos. Já tem o ${ext[0]}? Vá direto ao 2.`+btn(ext[1],'1. Instalar o '+ext[0],false)+(o.ext?guia:'')+btn(o.url,'2. Instalar o '+o.nome,true)+(ext[0]==='Tampermonkey'?`<small style="display:block;margin-top:8px;font-size:14px">Instalou e ainda aparece este aviso? No Chrome ou Edge, clique com o botão direito no ícone do Tampermonkey, abra Gerenciar extensão e ligue Permitir scripts do usuário.</small>`:'')
   :(assistantInfo()?'Toque abaixo e confirme a instalação.':`Antes, <a href="${ext[1]}" target="_blank" rel="noopener noreferrer">instale o ${ext[0]}</a>, se ainda não tiver.`)+btn(o.url,'Instalar '+o.nome,true));
  el.querySelector('[data-ast="script"]').addEventListener('click',()=>{if(el.querySelector('[data-ast-reload]'))return;const b=document.createElement('button');b.type='button';b.setAttribute('data-ast-reload','');b.textContent='Já confirmei · recarregar o V-Ops';b.style.cssText='display:block;width:100%;margin-top:8px;padding:13px;border:0;border-radius:12px;background:#26734d;color:#fff;font:600 15px system-ui';b.onclick=()=>location.reload();el.appendChild(b)});
 }
 function bridgeNode(){
  let node=document.getElementById(BRIDGE);
  if(!node){node=document.createElement('div');node.id=BRIDGE;node.hidden=true;node.setAttribute('aria-hidden','true');(document.documentElement||document.body).appendChild(node)}
  return node;
 }
 async function assertAssistantReady(node){
  const raw=node.getAttribute('data-vops-userscript-ready');
 if(!raw)throw Error('Script do V-Drops não está ativo nesta página. Instale ou atualize o script do V-Drops para a versão 0.3.6 ou superior e habilite-o também no endereço do V-OPS.');
  let info={};try{info=JSON.parse(raw)}catch(_){}
  const version=emUso('vdrops',String(info.version||'0'));
  const nums=version.split('.').map(x=>parseInt(x,10)||0),need=[0,3,6];
  for(let i=0;i<3;i++){if((nums[i]||0)>need[i])break;if((nums[i]||0)<need[i])throw Error('Script do V-Drops '+version+' detectado. Atualize o userscript para 0.3.6 ou superior e recarregue o V-OPS.')}
  const pub=await publishedVersion();
  if(pub&&newer(pub,version)&&!await renova('vdrops',pub))throw Error('O seu script do V-Drops é o '+version+' e já existe o '+pub+'. Abra o V-Drops, clique em Atualizar script do V-Drops, confirme no Tampermonkey e recarregue o V-Ops.');
  return info;
 }
 function blobToDataUrl(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>reject(Error('Não foi possível preparar a imagem.'));r.readAsDataURL(blob)})}
 async function normalizePng(blob){
  if(!(blob instanceof Blob)||!/^image\//i.test(blob.type))throw Error('O conteúdo da área de transferência não é uma imagem.');
  if(blob.type==='image/png')return blob;
  let bitmap=null,url=null,img=null;
  try{
   if(typeof createImageBitmap==='function'){
    bitmap=await createImageBitmap(blob);const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;c.getContext('2d').drawImage(bitmap,0,0);return await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Não foi possível converter a imagem para PNG.')),'image/png'));
   }
   url=URL.createObjectURL(blob);img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Não foi possível ler a imagem colada.'));img.src=url});
   const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);
   return await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Não foi possível converter a imagem para PNG.')),'image/png'));
  } finally {if(bitmap)bitmap.close();if(url)URL.revokeObjectURL(url)}
 }
 async function sendImage(blob,fileName,meta){
  diag('INFO','IMAGEM','Preparando imagem para transferência ao script do V-Drops.',{fileName:String(fileName||'relatorio-desembarque.png')});
  const png=await normalizePng(blob);
  if(png.size>8*1024*1024)throw Error('A imagem excede 8 MB. Reduza o tamanho ou use Salvar imagem (PNG) como alternativa.');
  const dataUrl=await blobToDataUrl(png),node=bridgeNode();await assertAssistantReady(node);
  const snap=(()=>{try{return snapshot()}catch(_){return null}})();
  const atendimentoId=String(root.vopsBridge&&root.vopsBridge.id?root.vopsBridge.id():'');
  const unit=String(snap&&snap.m&&snap.m.unit||'').trim();
  if(!atendimentoId||!unit)throw Error('Não foi possível confirmar o atendimento e a unidade da imagem. Abra o atendimento correto e tente novamente.');
  const imageMeta=Object.assign({},meta||{},{source:'V-OPS',atendimentoId,unit});
  const payload={schema:'vops-assistant-image/1',mode:'IMAGE',createdAt:Date.now(),expiresAt:Date.now()+15*60*1000,fileName:String(fileName||'relatorio-desembarque.png'),dataUrl,meta:imageMeta};
  return await new Promise((resolve,reject)=>{
   let done=false;
   const observer=new MutationObserver(()=>{let response;try{response=JSON.parse(node.getAttribute('data-vops-response')||'{}')}catch(_){return}
    if(response.name!=='vops-assistant-image-saved')return;
    done=true;observer.disconnect();clearTimeout(timer);
    if(response.detail&&response.detail.ok){IMAGENS[atendimentoId]={url:dataUrl,em:payload.createdAt,exp:payload.expiresAt};avisaAberto();diag('SUCCESS','IMAGEM','Imagem recebida pelo script do V-Drops.',{fileName:payload.fileName,sizeKB:Math.round(png.size/1024),source:(meta&&meta.source)||'gerador'});resolve(response.detail)}else{const why=response.detail&&response.detail.error||'O script do V-Drops recusou a imagem.';diag('ERROR','IMAGEM','Script do V-Drops recusou a imagem.',{error:why});reject(Error(why))}
   });
   observer.observe(node,{attributes:true,attributeFilter:['data-vops-response']});
   const requestId='img-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
   node.setAttribute('data-vops-request',JSON.stringify({id:requestId,name:'vops-assistant-send-image',detail:payload}));
   const timer=setTimeout(()=>{if(!done){observer.disconnect();diag('ERROR','IMAGEM','Tempo esgotado aguardando confirmação do script do V-Drops.',{fileName:payload.fileName});reject(Error('Sem confirmação do script do V-Drops. Confira se o userscript está ativo nesta página e recarregue o V-OPS.'))}},15000);
  });
 }
 async function clipboardReadImage(){
  diag('INFO','CLIPBOARD','Usuário solicitou leitura da imagem da área de transferência.');
  if(!navigator.clipboard||typeof navigator.clipboard.read!=='function')throw Error('Este navegador não permite ler imagens da área de transferência automaticamente. Use a área “Cole a imagem aqui” e pressione Ctrl+V ou escolha Colar no menu do aparelho.');
  const items=await navigator.clipboard.read();
  for(const item of items){
   const type=(item.types||[]).find(t=>/^image\//i.test(t));
   if(type){const blob=await item.getType(type);diag('SUCCESS','CLIPBOARD','Imagem encontrada na área de transferência.',{sizeKB:Math.round(blob.size/1024)});return blob}
  }
  throw Error('A área de transferência não contém uma imagem. Primeiro use “Copiar imagem para o Teams” no relatório.');
 }
 function pasteImage(){
  const existing=document.getElementById('v-drops-paste-modal');if(existing)existing.remove();
  const modal=document.createElement('div');modal.id='v-drops-paste-modal';modal.style.cssText='position:fixed;inset:0;z-index:100000;background:#100b1dcc;display:flex;align-items:center;justify-content:center;padding:14px;font:16px system-ui;color:var(--tx)';
  modal.innerHTML=`<section style="background:var(--cd);border:1px solid var(--bd);border-radius:18px;width:min(520px,100%);max-height:90vh;overflow:auto;padding:20px"><header style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3 style="margin:0">Colar imagem no V-Drops</h3><button type="button" id="vd-paste-close">Fechar</button></header><p>Use a imagem que você copiou para o Teams. Ela será enviada ao script do V-Drops sem ser salva na galeria.</p><button type="button" id="vd-paste-read" style="width:100%;padding:13px;border:0;border-radius:11px;background:#5426A8;color:white;font:600 15px system-ui">Ler imagem da área de transferência</button><div id="vd-paste-zone" tabindex="0" contenteditable="true" role="textbox" aria-label="Área para colar imagem" style="margin-top:12px;min-height:110px;border:2px dashed #A78BFA;border-radius:12px;padding:18px;text-align:center;background:var(--sf);outline:none">Ou toque/clique aqui e cole a imagem<br><small>Computador: Ctrl+V · Celular: toque e escolha Colar, se disponível</small></div><p id="vd-paste-status" role="status" style="font-size:15px;color:var(--mu)">Nenhuma imagem recebida ainda.</p></section>`;
  document.body.appendChild(modal);
  const status=modal.querySelector('#vd-paste-status'),zone=modal.querySelector('#vd-paste-zone'),read=modal.querySelector('#vd-paste-read');
  modal.querySelector('#vd-paste-close').onclick=()=>modal.remove();modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});
  async function accept(blob){
   read.disabled=true;status.textContent='Preparando e transferindo imagem…';diag('INFO','CLIPBOARD','Imagem colada na área de transferência do V-Drops.',{sizeKB:Math.round((blob&&blob.size||0)/1024)});
   try{const png=await normalizePng(blob);const result=await sendImage(png,'relatorio-desembarque.png',{source:'clipboard'});status.textContent='Imagem recebida pelo script do V-Drops. Abra o formulário do Teams da unidade deste atendimento e toque em “Preencher campos e anexar imagem”.';status.style.color='var(--gr)';read.textContent='Imagem transferida ✓';const im=IMAGENS[vooId()];if(im&&im.url){zone.contentEditable='false';zone.removeAttribute('role');zone.setAttribute('aria-label','Imagem recebida');zone.style.padding='8px';zone.innerHTML=`<img src="${im.url}" alt="Imagem recebida pelo V-Drops" style="display:block;max-width:100%;max-height:45vh;margin:0 auto;border-radius:8px;cursor:zoom-in">`;zone.querySelector('img').onclick=()=>ampliar(im.url)}}
   catch(error){status.textContent=error.message||String(error);status.style.color='var(--rd)';diag('ERROR','CLIPBOARD','Falha ao colar/transferir imagem.',{error:error.message||String(error)});read.disabled=false;}
  }
  read.onclick=async()=>{read.disabled=true;try{const blob=await clipboardReadImage();await accept(blob)}catch(error){status.textContent=error.message||String(error);status.style.color='var(--rd)';read.disabled=false;}};
  zone.addEventListener('paste',event=>{const items=Array.from(event.clipboardData&&event.clipboardData.items||[]);const item=items.find(x=>x.kind==='file'&&/^image\//i.test(x.type));if(!item){status.textContent='Não encontrei uma imagem colada. Copie novamente a imagem PNG.';return}event.preventDefault();const file=item.getAsFile();if(file)accept(file)});
  zone.focus();
 }
 // Public API is exposed before UI initialization so other modules can call it safely.
 root.VDrops={version:'0.1.13',open:open,snapshot:snapshot,getFields:getFields,inferType:inferType,sendImage:sendImage,pasteImage:pasteImage,readClipboardImage:clipboardReadImage,targets:TARGETS,formUrl:formUrl,assistantCard:assistantCard,petroCard:petroCard,emailCard:emailCard,conferirSalvos:conferirSalvos};
 if(typeof root.vopsPintaSalvo==='function')root.vopsPintaSalvo();
 if(typeof document!=='undefined'&&document.addEventListener&&root.addEventListener){const ver=()=>{if(!document.hidden)conferirSalvos()};document.addEventListener('visibilitychange',ver);root.addEventListener('focus',ver);root.addEventListener('pageshow',ver);let n=0;const t=setInterval(()=>{const pronto=document.getElementById(BRIDGE);if(pronto&&pronto.getAttribute('data-vops-userscript-ready')){clearInterval(t);conferirSalvos()}else if(++n>20)clearInterval(t)},500)}
 diag('SUCCESS','V-DROPS','Módulo V-Drops carregado.',{version:'0.1.13',modecTargets:Object.keys(TARGETS).length});
})(window);

