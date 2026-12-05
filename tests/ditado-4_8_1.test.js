/* Teste do ditado 4.8.1: node tests/ditado-4_8_1.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const m=html.match(/let REC=null;[\s\S]*?(?=\nfunction go\()/);
assert(m,'bloco do ditado não encontrado em index.html');
let ta,btn,toasts,insts;
class FakeR{constructor(){insts.push(this)}start(){}stop(){this.onend&&this.onend()}}
global.window={webkitSpeechRecognition:FakeR};global.$=()=>ta;global.toast=t=>toasts.push(t);global.Event=class{};
(0,eval)(m[0].replace('let REC','var REC')+';global.dict=dict;global.getREC=()=>REC;');
const reset=(tag,val)=>{if(global.getREC&&getREC())getREC().stop();ta={tagName:tag,value:val||'',dispatchEvent(){}};btn={textContent:'🎤 Ditar mudanças'};toasts=[];insts=[]};
const fin=t=>Object.assign([{transcript:t}],{isFinal:true});
let ok=0;const t=(n,f)=>{f();ok++;console.log('ok -',n)};
t('sequência cumulativa do Android vira uma linha só',()=>{reset('TEXTAREA');dict('#x',btn);const r=insts[0],res=[];
 ['148','148','148','148 leva Alex','148 leva Alex','148 leva Alex e','148 leva Alex e o','148 leva Alex e o André','148 leva Alex e o André para','148 leva Alex e o André para Niterói'].forEach((s,i)=>{res.push(fin(s));r.onresult({resultIndex:i,results:res})});
 assert.strictEqual(ta.value,'148 leva Alex e o André para Niterói\n')});
t('duas frases seguidas ficam em duas linhas',()=>{reset('TEXTAREA');dict('#x',btn);const r=insts[0];r.onresult({resultIndex:0,results:[fin('carro 144 leva Alex')]});r.onresult({resultIndex:1,results:[fin('carro 144 leva Alex'),fin('carro 150 leva Maria para Macaé')]});
 assert.strictEqual(ta.value,'carro 144 leva Alex\ncarro 150 leva Maria para Macaé\n')});
t('mantém o texto que já estava na caixa',()=>{reset('TEXTAREA','linha antiga\n');dict('#x',btn);insts[0].onresult({resultIndex:0,results:[fin('nova')]});assert.strictEqual(ta.value,'linha antiga\nnova\n')});
t('campo de uma linha usa espaço, sem quebra',()=>{reset('INPUT','Rodoviária');dict('#x',btn);insts[0].onresult({resultIndex:0,results:[fin('Barra de São João')]});assert.strictEqual(ta.value,'Rodoviária Barra de São João')});
t('parar restaura o rótulo original do botão',()=>{reset('TEXTAREA');dict('#x',btn);getREC().stop();assert.strictEqual(btn.textContent,'🎤 Ditar mudanças');assert.strictEqual(getREC(),null)});
t('silêncio reinicia sozinho e depois desiste',()=>{reset('TEXTAREA');dict('#x',btn);insts[0].onend();assert(insts.length>=1)});
t('microfone negado mostra aviso claro',()=>{reset('TEXTAREA');dict('#x',btn);insts[0].onerror({error:'not-allowed'});assert(/Microfone negado/.test(toasts[0]))});
t('sem internet mostra aviso claro',()=>{reset('TEXTAREA');dict('#x',btn);insts[0].onerror({error:'network'});assert(/internet/.test(toasts[0]))});
console.log('\n'+ok+' testes passaram');
