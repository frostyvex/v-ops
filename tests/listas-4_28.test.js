/* Teste 4.28.0: listas compartilhadas (empresas e destinos) editadas pelo administrador.
   Uso: node tests/listas-4_28.test.js (rodar dentro da pasta v-ops-site). Sem dependências. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const rd=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const h=rd('index.html'),cloud=rd('vops-cloud.js'),rules=rd('firestore.rules');
const pega=(src,re,n)=>{const m=src.match(re);assert(m,'não achei: '+n);return m[0]};
const fnShared=pega(h,/function listasShared\(\)\{[^\n]*\}\n/,'listasShared');
const fnNz=pega(h,/const nz=[^\n]*/,'nz');
const fnDests=pega(h,/const DESTS=\[[^\n]*\];/,'DESTS');
const fnOkE=pega(h,/const cleanE=[^\n]*;/,'cleanE/okE');
const fnLimpa=pega(cloud,/function limpaLista\(a\)\s*\{[^\n]*\}\n/,'limpaLista');

/* Monta um "app" mínimo com as peças REAIS do index.html e um localStorage falso. */
function app(cl){
  const store={};if(cl!==undefined)store['loc6_cl']=cl;
  const f=new Function('localStorage',fnNz+fnDests+fnOkE+
    ';const EMPRESAS=["Petrobras","Aerojac"],COMP=["Petrobras","Aerojac"];let ren=0;const rebuildEN=()=>{ren++};const AERONAVES_INICIAIS=[{prefix:"PR-CGO",modelo:"AW139",cia:"Omni"}];const aplicarAeronavesCompartilhadas=()=>{};'+
    fnShared+';return {EMPRESAS,COMP,DESTS,listasShared,ren:()=>ren}');
  return f({getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v)}});
}
const limpa=new Function(fnLimpa+';return limpaLista')();
let ok=0;const t=(n,fn)=>{fn();ok++;console.log('ok -',n)};

t('(a) sem loc6_cl nada muda',()=>{const a=app(),e=a.EMPRESAS.length,c=a.COMP.length,d=a.DESTS.length;a.listasShared();
  assert.strictEqual(a.EMPRESAS.length,e);assert.strictEqual(a.COMP.length,c);assert.strictEqual(a.DESTS.length,d)});
t('(b) empresas e destinos novos entram uma única vez (2 chamadas)',()=>{
  const a=app(JSON.stringify({upd:1,empresas:['Empresa Nova SA'],destinos:['Porto de Teste']})),e=a.EMPRESAS.length,d=a.DESTS.length;
  a.listasShared();a.listasShared();
  assert.strictEqual(a.EMPRESAS.length,e+1);assert.strictEqual(a.COMP.length,e+1);assert.strictEqual(a.DESTS.length,d+1);
  assert.strictEqual(a.EMPRESAS.filter(x=>x==='Empresa Nova SA').length,1);assert.strictEqual(a.DESTS.filter(x=>x==='Porto de Teste').length,1)});
t('(b) destinos novos ficam no FIM; DESTS[6] e DESTS[7] intactos',()=>{
  const a=app(JSON.stringify({destinos:['Porto A','Porto B']}));a.listasShared();
  assert.strictEqual(a.DESTS[6],'Aeroporto Galeão - GIG');assert.strictEqual(a.DESTS[7],'Aeroporto Santos Dumont - SDU');
  assert.strictEqual(a.DESTS[a.DESTS.length-2],'Porto A');assert.strictEqual(a.DESTS[a.DESTS.length-1],'Porto B')});
t('(c) duplicado com outro acento/maiúscula é ignorado',()=>{
  const a=app(JSON.stringify({empresas:['PETROBRAS','aerojác'],destinos:['AEROPORTO GALEAO - gig','rodoviaria novo rio']})),e=a.EMPRESAS.length,d=a.DESTS.length;a.listasShared();
  assert.strictEqual(a.EMPRESAS.length,e);assert.strictEqual(a.DESTS.length,d)});
t('(d) JSON inválido não gera erro nem muda nada',()=>{
  ['{quebrado','null','"texto"','123','[1,2]'].forEach(raw=>{const a=app(raw),e=a.EMPRESAS.length,d=a.DESTS.length;assert.doesNotThrow(()=>a.listasShared());
    assert.strictEqual(a.EMPRESAS.length,e);assert.strictEqual(a.DESTS.length,d)});
  const a=app(JSON.stringify({empresas:[null,5,{},'',' '],destinos:[null,{},'ab',' ']}));assert.doesNotThrow(()=>a.listasShared())});
t('(e) limpaLista tira vazios, duplicados e itens com mais de 60 letras',()=>{
  const r=limpa(['  Alfa  ','','   ','a','alfa','ALFÁ','Beta',null,undefined,'x'.repeat(61),'y'.repeat(60),'Beta']);
  assert.deepStrictEqual(r,['Alfa','Beta','y'.repeat(60)]);assert.deepStrictEqual(limpa('não é lista'),[]);assert.deepStrictEqual(limpa(undefined),[]);
  assert.strictEqual(limpa(Array.from({length:700},(_,i)=>'Item '+i)).length,500)});
t('app mantém cache compartilhado separado das listas aprendidas pelo usuário',()=>{
  assert(!/loc6_ce|loc6_cd/.test(fnShared));assert(fnShared.includes("localStorage.setItem('loc6_cl'"));assert(fnShared.includes('aplicarAeronavesCompartilhadas(o.aeronaves)'))});

/* firestore.rules (por texto) */
t('rules: função admin() e e-mail do administrador',()=>{assert(rules.includes('function admin()'));assert(rules.includes("'frostyvex@gmail.com'"));assert(rules.includes('email_verified == true'))});
t('rules: match /config/{docId} só admin grava, equipe lê',()=>{const b=pega(rules,/match \/config\/\{docId\} \{[\s\S]*?\n    \}/,'bloco config');
  assert(b.includes('allow read: if admin() || equipe();'));assert(b.includes('allow write: if admin()'));assert(b.includes('schema == 1'))});
t('rules: admin() vem depois de equipe() e antes do comentário "Nada fora"',()=>{const i=rules.indexOf('function equipe()'),j=rules.indexOf('function admin()'),k=rules.indexOf('/* Nada fora da árvore /users');assert(i>0&&i<j&&j<k)});
t('rules: /equipe só administrador altera; demais intactas ( /pax, /users, bloqueio geral)',()=>{
  [ "match /{document=**} {\n      allow read, write: if false;","match /equipe/{email} {\n      allow get: if autenticado() && (request.auth.token.email == email || admin());\n      allow list, delete: if admin();\n      allow create, update: if admin()",
    'match /pax/{paxId} {\n      allow read: if equipeDe(\'locatrans\');','allow create, update: if equipeDe(\'locatrans\')','allow delete: if false;','match /users/{uid} {','match /voos/{vooId} {','match /meta/{docId} {',
    'allow delete: if dono(uid);','function dono(uid)','function equipe()','function autenticado()'].forEach(x=>assert(rules.includes(x),'falta: '+x))});

/* vops-cloud.js (por texto) */
t('cloud: loc6_cl protegido (KEEP) e apagado no wipeLocal; admin e listas expostos na api',()=>{
  assert(/var KEEP = \{[^}]*loc6_cl: 1/.test(cloud));assert(cloud.includes('store.del(K_CL);'));
  assert(cloud.includes('isAdmin: isAdmin, listas: listasLocal, saveListas: saveListas, loadListas: loadListas,'));
  assert((cloud.match(/loadListas\(\);/g)||[]).length===2)});
t('versao.js tem uma versão 4.x.y (não prende a um número)',()=>assert(/VOPS_VERSAO='4\.\d+\.\d+'/.test(rd('versao.js'))));
console.log('\n'+ok+' testes passaram');
