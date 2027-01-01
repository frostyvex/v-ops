/* Teste 4.27.0: node tests/radio-4_27.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pick=(re,n)=>{const m=h.match(re);assert(m,'não achei no index.html: '+n);return m[0]};
const rc=pick(/const radioCard=[^\n]*\};/,'radioCard'),ar=pick(/function abrirRadio\(\)\{[^\n]*\}/,'abrirRadio');
let ok=0;const t=(n,f)=>{f();ok++;console.log('ok -',n)};
const store={},calls={tab:null,save:0,found:0,timers:[]};
const env=new Function('store','calls',`let S={};const localStorage={setItem:(k,v)=>{store[k]=v}},tipK=t=>'vops_tip_'+String(t).replace(/<[^>]*>/g,'').trim(),save=()=>{calls.save++},tab=n=>{calls.tab=n},document={getElementById:id=>id==='rd'?{scrollIntoView(){calls.found++},focus(){calls.found++}}:null},setTimeout=f=>{calls.timers.push(f)};
 ${rc}\n${ar}\n return {radioCard,abrirRadio,set:o=>{S=o},get S(){return S}}`)(store,calls);
t('sem lista aplicada: avisa e oferece "Colar lista"',()=>{env.set({radio:null});const x=env.radioCard();assert(x.includes('Ainda não aplicada')&&x.includes('Colar lista')&&x.includes('abrirRadio()'))});
t('com lista aplicada: mostra quantos Modec e "Ver / trocar"',()=>{env.set({radio:['A','B']});const x=env.radioCard();assert(x.includes('Aplicada: 2 Modec')&&x.includes('Ver / trocar'))});
t('não aparece em voo transferido nem no modo livre',()=>{env.set({tr:1});assert.strictEqual(env.radioCard(),'');env.set({free:1});assert.strictEqual(env.radioCard(),'')});
t('abrirRadio abre Check-in > Retorno, desdobra a caixa e rola até o campo',()=>{env.set({ck2:'ida'});env.abrirRadio();calls.timers.pop()();assert.strictEqual(env.S.ck2,'ret');assert.strictEqual(calls.tab,'ck');assert.strictEqual(store['vops_tip_Lista de desembarque do rádio (opcional)'],'1');assert.strictEqual(calls.found,2)});
t('no Retorno a lista do rádio vem ANTES da lista de passageiros',()=>assert(h.includes("rdUI()+ret+manForm('ret')+rdBox()")&&!h.includes("ret+manForm('ret')+rdBox()+rdUI()")));
t('o cartão está no Desembarque Modec, antes de "Local de busca no Aerojac"',()=>assert(/\+radioCard\(\)\n\+.*`<div class="cd"><label class="sm">Local de busca no Aerojac<\/label>/.test(h)));
console.log('\n'+ok+' testes passaram');
