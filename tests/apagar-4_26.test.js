/* Teste 4.26.0: node tests/apagar-4_26.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pick=(re,n)=>{const m=h.match(re);assert(m,'não achei no index.html: '+n);return m[0]};
const code=['dupla','delCar','delPaxCar','delPpRow'].map(n=>pick(new RegExp('function '+n+'\\([^\\n]*\\}(?=\\n)'),n)).join('\n');
let ok=0;const t=(n,f)=>{f();ok++;console.log('ok -',n)};
const timers=[];const mkBtn=()=>({dataset:{},classList:{s:new Set(),add(x){this.s.add(x)},remove(x){this.s.delete(x)}}});
function ambiente(){const A={S:{cars:[{n:'1',p:[{n:'A',s:1},{n:'B',s:0}]},{n:'2',p:[{n:'C',s:1}]}],pp:{rows:[{n:'X'},{n:'Y'}]}},undo:null,noauto:0};
 Object.assign(A,new Function('A','timers',`let S=A.S;const save=()=>{},md=()=>{},undoBar=(m,f)=>{A.undo=f},noAutoFin=()=>{A.noauto++},setTimeout=(f)=>{timers.push(f);return timers.length},clearTimeout=()=>{};${code}
 return {dupla,delCar,delPaxCar,delPpRow}`)(A,timers));return A}
t('1º toque só pede confirmação; 2º toque executa uma vez',()=>{const A=ambiente(),b=mkBtn();let n=0;A.dupla(b,()=>n++);assert.strictEqual(n,0);assert(b.classList.s.has('cf'));A.dupla(b,()=>n++);assert.strictEqual(n,1);assert(!b.classList.s.has('cf'))});
t('a confirmação expira sozinha em 4 s e exige novo toque',()=>{const A=ambiente(),b=mkBtn();let n=0;A.dupla(b,()=>n++);timers.pop()();assert(!b.classList.s.has('cf'));A.dupla(b,()=>n++);assert.strictEqual(n,0)});
t('apagar carro: remove, não deixa finalizar o voo sozinho e o Desfazer devolve na mesma posição',()=>{const A=ambiente();A.delCar(0);assert.strictEqual(A.S.cars.length,1);assert.strictEqual(A.noauto,1);A.undo();assert.deepStrictEqual(A.S.cars.map(c=>c.n),['1','2'])});
t('apagar passageiro do carro tem Desfazer',()=>{const A=ambiente();A.delPaxCar(0,1);assert.strictEqual(A.S.cars[0].p.length,1);A.undo();assert.deepStrictEqual(A.S.cars[0].p.map(p=>p.n),['A','B'])});
t('apagar linha da prévia tem Desfazer',()=>{const A=ambiente();A.delPpRow(0);assert.strictEqual(A.S.pp.rows.length,1);A.undo();assert.deepStrictEqual(A.S.pp.rows.map(r=>r.n),['X','Y'])});
t('índice inexistente não faz nada',()=>{const A=ambiente();A.delCar(9);A.delPaxCar(9,9);A.delPpRow(9);assert.strictEqual(A.S.cars.length,2);assert.strictEqual(A.noauto,0)});
t('nenhum botão de apagar ficou sem segunda confirmação',()=>{
  ['onclick="S.cars.splice(${ci},1)','.p.splice(${pi},1);save();md()">✕','onclick="S.pp.rows.splice(${i},1)','onclick="rdDel()"','onclick="trOff()">Desfazer','onclick="S.ida.forEach(p=>p.k=0);save();ck()">Limpar',"onclick='COMM22.restoreMotivos()'","onclick='AG21.dispensarTodas()'"]
   .forEach(x=>assert(!h.includes(x),'ainda sem confirmação: '+x));
  assert(h.includes('onclick="COMM22.delMotivo(')===false||/dupla\(this,\(\)=>COMM22\.delMotivo/.test(h),'delMotivo');
  assert((h.match(/dupla\(this,/g)||[]).length>=9,'esperado ao menos 9 usos de dupla(this,...)');
  assert(/\.cf::after\{content:'Confirma\?'/.test(h),'CSS .cf::after');
});
console.log('\n'+ok+' testes passaram');
