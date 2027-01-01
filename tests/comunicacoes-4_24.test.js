/* Testes da versão 4.24.0 (Node, sem dependências): (a) o texto de trTxt (relatório de voo transferido do Status) continua IDÊNTICO ao da 4.20/4.23;
   (b) trParts alimenta também as mensagens de Comunicações; (c) setDecolagem grava a decolagem real e recalcula o pouso.
   Uso: node tests/comunicacoes-4_24.test.js   (extrai trParts, trTxt e setDecolagem do ../index.html por texto, com stubs do resto) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let f=0,n=0;const t=(nome,fn)=>{n++;try{fn();console.log('OK   '+nome)}catch(e){f++;console.log('FALHA '+nome+' · '+e.message.split('\n')[0])}};

/* ── referência: a trTxt ANTIGA, copiada letra por letra da versão 4.23.0 ── */
function trTxtAntigo(){const m=S.m,M=S.man,u=UN[m.unit]||[m.unit,'',''],mo=(fixAC(),AC[m.prefix]),t=S.te||['','',''];
 return `📢 Anunciado transferência do voo: ${u[0]} de ${m.etd}\n\nDetalhes do voo ${u[0]}${u[1]?' - '+u[1]:''}\n\nVoo de: ${voo(Object.assign({},m,{etd:'00:00'}))}\nAtendimento: ${m.atend}\nCia aérea: ${m.cia}\nAeronave: ${m.prefix}\nModelo: ${mo?mo[0]:'S92-A / AW189 / AW139 / H175'}\nCheck-in: ${M.ci||'-'}\nTroca: ${M.troca}\n\n`+['Radio',t[0]||'Analista não identificado',t[1]||'Planner não identificado'].join('\n')}

/* ── extração do código novo ── */
const a=h.indexOf('function trParts('),b=h.indexOf('\nfunction teSet(');
const srcTr=h.slice(a,b);
const c0=h.indexOf('function setDecolagem('),c1=h.indexOf('\nfunction decCopy(');
const srcDec=h.slice(c0,c1);
t('as 3 funções foram encontradas no index.html',()=>{assert(a>0&&b>a&&c0>0&&c1>c0);assert(srcTr.includes('function trTxt(){')&&srcTr.includes('function trParts('))});

/* ── stubs ── */
const UN={MV22:['MV22','Angra dos Reis','2:30'],MV30:['MV30','Carioca','1:10'],MV99:['MV99','Sem tempo','']};
const mkAC=()=>({'PR-OON':['AW139','Omni']});
const pad=x=>String(x).padStart(2,'0');
const hm=s=>{const [p,q]=s.split(':').map(Number);return p*60+q};
const hmOkV=v=>/^\d{1,2}:\d{2}$/.test(String(v||'').trim());
const hmNorm=v=>{const [p,q]=String(v).trim().split(':').map(Number);return pad(p)+':'+pad(q)};
const voo=m=>'VOO '+(m.date||'?')+' '+(m.etd||'?');
const team=c=>['Analista Padrão','Planner Padrão',''];
const mkTr=(S,AC)=>{const fixAC=()=>{const m=S.m;if(m&&m.nmod&&!AC[m.prefix])AC[m.prefix]=[m.nmod,m.ncia||'']};
  return new Function('S','UN','AC','fixAC','voo',srcTr+';return {trParts,trTxt}')(S,UN,AC,fixAC,voo)};
/* a referência antiga é compilada junto com os stubs, por texto */
const antigoSrc=trTxtAntigo.toString();
const mkRef=(S,AC)=>{const fixAC=()=>{const m=S.m;if(m&&m.nmod&&!AC[m.prefix])AC[m.prefix]=[m.nmod,m.ncia||'']};
  return new Function('S','UN','AC','fixAC','voo','return ('+antigoSrc+')')(S,UN,AC,fixAC,voo)};

const casos={
 'voo com equipe editada, check-in 07:00 e troca':{S:{m:{unit:'MV22',etd:'08:20',date:'03/12/2026',atend:'501',cia:'Omni',prefix:'PR-OON'},man:{ci:'07:00',troca:'PR-OOW por PR-OON'},te:['Ana Lima','Beto Souza','Rádio 3']}},
 'voo sem equipe (te vazio) e sem check-in':{S:{m:{unit:'MV30',etd:'06:45',date:'03/12/2026',atend:'502',cia:'Omni',prefix:'PR-OON'},man:{ci:'',troca:''}}},
 'aeronave fora do cadastro, com modelo informado (nmod)':{S:{m:{unit:'MV22',etd:'10:00',date:'03/12/2026',atend:'503',cia:'Omni',prefix:'PR-XYZ',nmod:'AW189',ncia:'Omni'},man:{ci:'08:30',troca:''},te:['Ana Lima','','']}},
 'aeronave fora do cadastro e sem modelo (texto padrão)':{S:{m:{unit:'MV30',etd:'11:15',date:'03/12/2026',atend:'504',cia:'Omni',prefix:'PR-ZZZ'},man:{ci:'-',troca:'x'},te:['','','']}},
 'unidade desconhecida':{S:{m:{unit:'MV00',etd:'12:00',date:'03/12/2026',atend:'505',cia:'Omni',prefix:'PR-OON'},man:{ci:'',troca:''}}}
};
for(const [nome,c] of Object.entries(casos)){
  t('(a) trTxt idêntico, letra por letra, ao original · '+nome,()=>{
    const s1=JSON.parse(JSON.stringify(c.S)),s2=JSON.parse(JSON.stringify(c.S));
    const novo=mkTr(s1,mkAC()).trTxt(),velho=mkRef(s2,mkAC())();
    assert.strictEqual(novo,velho,'\nNOVO:\n'+novo+'\nVELHO:\n'+velho)})}
t('(a) o texto contém as marcas do relatório (📢, Detalhes do voo, Radio) — a referência não está vazia',()=>{const r=mkRef(JSON.parse(JSON.stringify(casos['voo com equipe editada, check-in 07:00 e troca'].S)),mkAC())();assert(r.includes('📢 Anunciado transferência do voo: MV22 de 08:20')&&r.includes('Check-in: 07:00')&&r.includes('Radio\nAna Lima\nBeto Souza'))});
t('(a) caso extra: com Troca indefinida o texto antigo mostrava "undefined"; agora fica vazio (única diferença possível, e só quando falta o campo)',()=>{
  const S={m:{unit:'MV22',etd:'08:20',date:'03/12/2026',atend:'1',cia:'Omni',prefix:'PR-OON'},man:{ci:''}};
  const novo=mkTr(JSON.parse(JSON.stringify(S)),mkAC()).trTxt(),velho=mkRef(JSON.parse(JSON.stringify(S)),mkAC())();
  assert(velho.includes('Troca: undefined'),'o texto antigo mostrava undefined');assert(!novo.includes('undefined')&&novo.includes('Troca: \n'),'o novo deixa vazio');
  assert.strictEqual(novo.replace('Troca: \n','Troca: undefined\n'),velho,'fora essa linha, os dois textos são idênticos')});

/* ── (b) trParts ── */
t('(b) trParts().detalhes de um voo com man.ci="07:00" contém "Check-in: 07:00"',()=>{const S={m:{unit:'MV22',etd:'08:20',date:'03/12/2026',atend:'1',cia:'Omni',prefix:'PR-OON'},man:{ci:'07:00',troca:''}};const p=mkTr(S,mkAC()).trParts(S.m,S.man,S.te);assert(p.detalhes.includes('Check-in: 07:00'))});
t('(b) sem check-in a linha vira "Check-in: -"',()=>{const S={m:{unit:'MV22',etd:'08:20',date:'03/12/2026',atend:'1',cia:'Omni',prefix:'PR-OON'},man:{ci:'',troca:''}};assert(mkTr(S,mkAC()).trParts(S.m,S.man,S.te).detalhes.includes('Check-in: -'))});
t('(b) trParts usa o horário 00:00 na linha "Voo de:" (igual ao Status) e traz Modelo e cidade',()=>{const S={m:{unit:'MV22',etd:'08:20',date:'03/12/2026',atend:'1',cia:'Omni',prefix:'PR-OON'},man:{ci:'',troca:''}};const d=mkTr(S,mkAC()).trParts(S.m,S.man,S.te).detalhes;assert(d.startsWith('Detalhes do voo MV22 - Angra dos Reis')&&d.includes('Voo de: VOO 03/12/2026 00:00')&&d.includes('Modelo: AW139'))});
t('(b) trParts funciona para OUTRO voo (dados salvos, sem S): usa o modelo informado (nmod) sem depender de fixAC',()=>{const S={m:{unit:'MV99'}},m={unit:'MV22',etd:'09:00',date:'03/12/2026',atend:'7',cia:'Omni',prefix:'PR-NOVO',nmod:'H175'};const p=mkTr(S,mkAC()).trParts(m,{ci:'06:00',troca:''},['A','B','C']);assert(p.detalhes.includes('Modelo: H175')&&p.detalhes.includes('Check-in: 06:00')&&p.equipe==='Radio\nA\nB')});
t('(b) o flightBlocks de Comunicações usa trParts e mantém modec e equipe como estavam',()=>{const i=h.indexOf('const flightBlocks=f=>{'),j=h.indexOf('const autoVals=',i),s=h.slice(i,j);assert(s.includes('trParts(m,Mn,Array.isArray(d.te)?d.te:team(m.unit)).detalhes'));assert(s.includes("RadioOps ${radio||'CDC'}")&&s.includes('— Modec'))});

/* ── (c) setDecolagem ── */
const mkDec=(S,ID,store,deps)=>{const localStorage={getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v)}};
  return new Function('S','ID','UN','hm','hmOkV','hmNorm','pad','localStorage','window','decApply','tvoo',srcDec+';return setDecolagem')(S,ID,UN,hm,hmOkV,hmNorm,pad,localStorage,deps.window,deps.decApply,(m,u)=>u&&u[2]||'')};
t('(c) voo aberto: chama decApply uma vez e ignora valor repetido e valor inválido',()=>{
  const S={op21:{}},calls=[];const decApply=(v,full)=>{calls.push([v,full]);S.op21.depReal=hmNorm(v)};
  const set=mkDec(S,'a',{},{window:{},decApply});
  assert.strictEqual(set('a','08:05'),true);assert.strictEqual(calls.length,1);assert.deepStrictEqual(calls[0],['08:05',false]);
  assert.strictEqual(set('a','08:05'),false);assert.strictEqual(set('a','8:05'),false);assert.strictEqual(calls.length,1,'valor repetido (mesmo normalizado) não chama de novo');
  ['','abc','08:5','25:00x','08:055'].forEach(v=>assert.strictEqual(set('a',v),false,'inválido: '+v));assert.strictEqual(calls.length,1);
  assert.strictEqual(set('a','08:06'),true);assert.strictEqual(calls.length,2)});
t('(c) outro voo: grava depReal e recalcula o pouso (21:30 + 2:30 = 00:00), chama VOPSCloud.core.touch e devolve false para voo inexistente',()=>{
  const store={loc6_b:JSON.stringify({m:{unit:'MV22'},op21:{},pouso:'09:00'})},touched=[];
  const set=mkDec({op21:{}},'a',store,{window:{VOPSCloud:{core:{touch:id=>touched.push(id)}}},decApply:()=>{throw new Error('não deveria usar decApply de outro voo')}});
  assert.strictEqual(set('b','21:30'),true);const d=JSON.parse(store.loc6_b);
  assert.strictEqual(d.op21.depReal,'21:30');assert.strictEqual(d.pouso,'00:00');assert.deepStrictEqual(touched,['b']);
  assert.strictEqual(set('b','21:30'),false);assert.deepStrictEqual(touched,['b'],'repetido não toca de novo');
  assert.strictEqual(set('zz','08:00'),false);assert.deepStrictEqual(touched,['b']);
  assert.strictEqual(set('b','23:50'),true);assert.strictEqual(JSON.parse(store.loc6_b).pouso,'02:20','virada de dia')});
t('(c) outro voo: unidade sem tempo de voo mantém o pouso; sem VOPSCloud ainda grava; dados corrompidos devolvem false',()=>{
  const store={loc6_c:JSON.stringify({m:{unit:'MV99'},op21:{},pouso:'09:00'}),loc6_d:'{{nao-json',loc6_e:JSON.stringify({sem:'m'})};
  const set=mkDec({op21:{}},'a',store,{window:{},decApply(){}});
  assert.strictEqual(set('c','08:00'),true);const d=JSON.parse(store.loc6_c);assert.strictEqual(d.op21.depReal,'08:00');assert.strictEqual(d.pouso,'09:00');
  assert.strictEqual(set('d','08:00'),false);assert.strictEqual(set('e','08:00'),false)});
t('(c) setField de Comunicações chama setDecolagem só para o campo horaDecolagem e avisa no toast',()=>{const i=h.indexOf('const setField=(mid,k,v)=>{'),s=h.slice(i,h.indexOf('\n',i));assert(s.includes("if(k==='horaDecolagem'&&state.fid&&setDecolagem(state.fid,v))toast('Decolagem registrada no Desembarque.');"))});
t('(c) setDecolagem está logo depois da decApply',()=>assert(h.indexOf('function setDecolagem(')>h.indexOf('function decApply(')&&h.indexOf('function setDecolagem(')<h.indexOf('function decCopy(')));

/* ── botão e aviso de Transferência ── */
t('(b) cardHTML: aviso e botão "Refazer com os dados do Status" só para cat c2 (visível também com o texto editado, para poder refazer); resetAuto exportado',()=>{assert(h.includes("${mod.cat!=='c2'?'':`<div class='sm' style='margin:6px 0'>Preenchido com os mesmos dados do relatório de voo transferido do Status. Você pode editar tudo.</div><button type='button' class='cm22-reset' onclick=\"COMM22.resetAuto(${J(mid)})\">↺ Refazer com os dados do Status</button>`}"));assert(h.includes('return {mount,toggleCat,toggleMsg,resetAuto,setField,'));assert(h.includes('.cm22-reset{margin:4px 0 8px;min-height:38px;padding:4px 12px;font-size:14px}'))});
t('versão: versao.js é 4.x.y (4.24.0 nesta entrega) e o sw.js não tem número escrito',()=>{const v=fs.readFileSync(path.join(__dirname,'..','versao.js'),'utf8');assert(/VOPS_VERSAO='4\.\d+\.\d+'/.test(v));assert(!/v-ops-\d/.test(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8')))});
console.log(`\nAprovados: ${n-f} · Falhas: ${f}`);process.exit(f?1:0);
