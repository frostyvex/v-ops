/* Teste 4.25.0: node tests/reabrir-4_25.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pick=(re,n)=>{const m=h.match(re);assert(m,'não achei no index.html: '+n);return m[0]};
const fin=pick(/function finalizar\(\)\{[^\n]*\}/,'finalizar'),reab=pick(/function reabrir\(\)\{[^\n]*\}/,'reabrir'),
      auto=pick(/const autoFinalize=[^\n]*\};/,'autoFinalize'),noauto=pick(/function noAutoFin\(\)\{[^\n]*\}/,'noAutoFin');
assert(/function toggleFinById\(id\)\{[^\n]*else S\.reab=1;now=!!S\.fin;save\(\)/.test(h),'toggleFinById precisa marcar S.reab=1 ao reabrir');
const paxDone=f=>{if(!f||!Array.isArray(f.cars))return false;const a=f.cars.flatMap(c=>Array.isArray(c&&c.p)?c.p:[]).filter(p=>p&&p.n);if(!a.length)return false;return a.every(p=>p.s===1||p.s===2)};
function novo(){
  const env={S:{m:{},fin:0,cars:[{n:'144',p:[{n:'Alex',s:1},{n:'André',s:2}]}]},ID:'x',finalLock:0,undo:null,timers:[]};
  const body=`let S=env.S,ID=env.ID,finalLock=0;const VOPS21={paxDone},app=()=>{},toast=()=>{},undoBar=(m,f)=>{env.undo=f},setTimeout=(f)=>{env.timers.push(f)};
   const save=()=>{autoFinalize()};${auto}\n${fin}\n${reab}\n${noauto}\n
   return {finalizar,reabrir,noAutoFin,save,auto:autoFinalize,get S(){return S},unlock(){finalLock=0}};`;
  return Object.assign(env,new Function('env','paxDone',body)(env,paxDone));
}
let ok=0;const t=(n,f)=>{f();ok++;console.log('ok -',n)};
t('reabrir um voo todo concluído NÃO finaliza de novo',()=>{const a=novo();a.finalizar();assert.strictEqual(a.S.fin,1);a.unlock();a.reabrir();assert.strictEqual(a.S.fin,0);a.save();a.save();assert.strictEqual(a.S.fin,0)});
t('Desfazer da finalização funciona',()=>{const a=novo();a.finalizar();a.unlock();a.undo();assert.strictEqual(a.S.fin,0);a.save();assert.strictEqual(a.S.fin,0)});
t('voo concluído continua finalizando sozinho (sem ter sido reaberto)',()=>{const a=novo();a.save();assert.strictEqual(a.S.fin,1)});
t('depois de reaberto, ao surgir passageiro pendente volta a valer a finalização automática',()=>{const a=novo();a.finalizar();a.unlock();a.reabrir();a.S.cars[0].p.push({n:'Nova',s:0});a.save();assert.strictEqual(a.S.reab,0);assert.strictEqual(a.S.fin,0);a.S.cars[0].p[2].s=1;a.save();assert.strictEqual(a.S.fin,1)});
t('noAutoFin() impede a finalização automática após apagar algo',()=>{const a=novo();a.noAutoFin();a.save();assert.strictEqual(a.S.fin,0)});
console.log('\n'+ok+' testes passaram');
