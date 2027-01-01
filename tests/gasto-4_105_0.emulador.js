/* V-OPS 4.105.0 · quantas leituras o Firestore de mentira recebe ao abrir, conferir e mexer. Fora da suíte: firebase emulators:exec --only firestore --project demo-vops "node gasto-4_105_0.emulador.js" (FB = pasta do pacote firebase 10.12.5). */
const {chromium}=require('playwright'),fs=require('fs'),V=require('path').join(__dirname,'..')+'/',FB=process.env.FB||'/tmp/emu/node_modules/firebase/';
require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<p>x')}).listen(9999,'127.0.0.1');
(async()=>{const b=await chromium.launch(),cx=await b.newContext();let alvos=[],commits=[];
await cx.route('https://www.gstatic.com/firebasejs/10.12.5/*',r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(FB+r.request().url().split('/').pop())}));
cx.on('request',q=>{const d=new URLSearchParams(q.postData()||'');for(const [k,v] of d)if(/___data__/.test(k)){try{const o=JSON.parse(v).addTarget;if(!o)continue;if(o.query&&/voos/.test(JSON.stringify(o.query)))alvos.push((/fieldFilter/.test(v)?'parcial':'tudo')+(o.resumeToken||o.readTime?' (retomada)':''));if(o.documents&&/voos/.test(v))alvos.push('um voo')}catch(e){}}if(/documents:commit/.test(q.url()))commits.push(((q.postData()||'').match(/documents\/([^"]+)/)||[])[1])});
const abre=async()=>{const p=await cx.newPage();p.on('pageerror',e=>console.log('ERRO',e.message));p.on('console',m=>m.type()=='error'&&console.log('c',m.text().slice(0,200)));await p.goto('http://127.0.0.1:9999/');await p.addScriptTag({path:V+'vops-cloud.js'});
await p.evaluate(async()=>{const S='https://www.gstatic.com/firebasejs/10.12.5/',A=await import(S+'firebase-app.js'),F=await import(S+'firebase-firestore.js');
const db=window.db=F.initializeFirestore(A.initializeApp({projectId:'demo-vops',apiKey:'x'}),{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});F.connectFirestoreEmulator(db,'127.0.0.1',8085,{mockUserToken:{sub:'jinx',email:'jinx@zaun.test'}});window.F=F;
VOPSCloud._adapter(VOPSCloud.core.adaptador(db,F));});return p};
const t=async(n,p)=>{console.log(n,JSON.stringify({alvos,commits,v:await p.evaluate(()=>({n:Object.keys(localStorage).filter(k=>/^loc6_v/.test(k)).length,visto:!!localStorage.loc6u_jinx_v,st:VOPSCloud.state().status,gasto:VOPSCloud.gastoHoje()}))}));alvos=[];commits=[]};
let p=await abre();
await p.evaluate(async()=>{for(let i=0;i<30;i++)await F.setDoc(F.doc(db,'users','jinx','voos','v'+i),{id:'v'+i,upd:Date.now()-9e6,dev:'outro',rev:1,schema:1,data:{m:{unit:'MV27',date:'01/01/2027',etd:'07:30'},ida:[{n:'Vi de Zaun',k:0}],ret:[]}})});
await p.waitForTimeout(300);alvos=[];commits=[];
await p.evaluate(()=>VOPSCloud.core.onSignedIn({uid:'jinx',email:'jinx@zaun.test'}));
await p.waitForTimeout(3500);await t('1a abertura',p);
await p.evaluate(async()=>{for(let i=0;i<5;i++)await VOPSCloud.reconcile()});await p.waitForTimeout(500);await t('5 conferencias',p);
await p.evaluate(async()=>{for(let i=0;i<8;i++){const d=JSON.parse(localStorage.loc6_v3);d.ida[0].k=i+1;localStorage.setItem('loc6_v3',JSON.stringify(d));VOPSCloud.core.touch('v3');await new Promise(r=>setTimeout(r,300))}});await p.waitForTimeout(6500);await t('8 toques seguidos',p);
await p.close();p=await abre();alvos=[];commits=[];
await p.evaluate(()=>VOPSCloud.core.onSignedIn({uid:'jinx',email:'jinx@zaun.test'}));await p.waitForTimeout(3500);await t('2a abertura',p);
const I=n=>({integerValue:String(n)}),T=x=>({stringValue:x}),put=(id,f)=>fetch('http://127.0.0.1:8085/v1/projects/demo-vops/databases/(default)/documents/users/jinx/voos/'+id,{method:'PATCH',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields:f})}).then(r=>r.status);
console.log(await put('v9',{id:T('v9'),del:I(1),upd:I(Date.now()),dev:T('outro'),schema:I(1)}),await put('v40',{id:T('v40'),upd:I(Date.now()),dev:T('outro'),rev:I(1),schema:I(1),data:{mapValue:{fields:{m:{mapValue:{fields:{unit:T('BAC')}}},ida:{arrayValue:{}},ret:{arrayValue:{}}}}}}));
await p.waitForTimeout(1200);
console.log('outro aparelho apagou v9 e criou v40',await p.evaluate(()=>[localStorage.loc6_v9==null,!!localStorage.loc6_v40]));await t('fim',p);
await p.close();await put('v41',{id:T('v41'),upd:I(Date.now()),dev:T('outro'),rev:I(1),schema:I(1),data:{mapValue:{fields:{m:{mapValue:{fields:{unit:T('BAC')}}}}}}});await put('v8',{id:T('v8'),del:I(1),upd:I(Date.now()),dev:T('outro'),schema:I(1)});
p=await abre();await p.evaluate(()=>{delete localStorage.loc6_v2;VOPSCloud.core.onSignedIn({uid:'jinx',email:'jinx@zaun.test'})});await p.waitForTimeout(3500);console.log('mudou com o app fechado: v41 chegou, v8 saiu, v2 voltou',await p.evaluate(()=>[!!localStorage.loc6_v41,localStorage.loc6_v8==null,!!localStorage.loc6_v2]));await t('3a abertura',p);
await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})
