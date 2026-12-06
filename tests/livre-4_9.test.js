/* Teste 4.9.0 (digitação livre): node tests/livre-4_9.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pega=(re,n)=>{const m=h.match(re);assert(m,'não achei: '+n);return m[0]};
const src=[pega(/(?:const nz=|function nz\()[^\n]*/,'nz'),pega(/const LSO=\{[^\n]*\};/,'LSO'),pega(/const LS=k=>[^\n]*/,'LS'),
 pega(/const DESTS=\[[^\n]*\];/,'DESTS'),pega(/const PR=\[[^\n]*DM=\{[^\n]*\};/,'DM'),pega(/function fd\(x\)\{[^\n]*\}/,'fd'),pega(/function fdest\(x\)\{[^\n]*\}/,'fdest'),
 pega(/function learnDest\(v\)\{[^\n]*\}/,'learnDest'),pega(/function loadDests\(\)\{[^\n]*\}/,'loadDests')].join('\n');
/* localStorage falso: guarda tudo em memória e deixa recarregar o "app" com o mesmo armazenamento */
const mkStore=()=>{const d={};return {getItem:k=>(k in d?d[k]:null),setItem:(k,v)=>{d[k]=String(v)},removeItem:k=>{delete d[k]},_d:d}};
const boot=(store,quebra)=>{global.localStorage=quebra?{getItem(){throw new Error('x')},setItem(){throw new Error('x')}}:store;return new Function(src+';loadDests();return {DESTS,learnDest,loadDests,fd,fdest}')()};/* loadDests() na linha acima imita a chamada de inicialização do index.html (conferida mais abaixo) */
let ok=0;const t=(n,fn)=>{fn();ok++;console.log('ok -',n)};
const st=mkStore(),A=boot(st),n0=A.DESTS.length;
t('aceita destino novo e coloca no FIM de DESTS',()=>{A.learnDest('Hotel Teste Praia');assert.strictEqual(A.DESTS.length,n0+1);assert.strictEqual(A.DESTS[A.DESTS.length-1],'Hotel Teste Praia')});
t('persiste em loc6_cd como lista JSON',()=>assert.deepStrictEqual(JSON.parse(st.getItem('loc6_cd')),['Hotel Teste Praia']));
t('ignora duplicado (mesmo com acento/maiúsculas diferentes)',()=>{A.learnDest('Hotel Teste Praia');A.learnDest('HOTEL TESTE PRAIA');A.learnDest('Rodoviária Novo Rio');A.learnDest('rodoviaria novo rio');assert.strictEqual(A.DESTS.length,n0+1);assert.strictEqual(JSON.parse(st.getItem('loc6_cd')).length,1)});
t('ignora vazio, nulo e só espaços',()=>{['',' ','   ',null,undefined].forEach(v=>A.learnDest(v));assert.strictEqual(A.DESTS.length,n0+1)});
t('ignora só números (com ou sem separadores)',()=>{['12345','123 456','12.5','1-2-3'].forEach(v=>A.learnDest(v));assert.strictEqual(A.DESTS.length,n0+1)});
t('ignora muito curto (menos de 3) e muito longo (mais de 60)',()=>{A.learnDest('ab');A.learnDest('x'.repeat(61));assert.strictEqual(A.DESTS.length,n0+1)});
t('aceita exatamente 3 e exatamente 60 caracteres',()=>{A.learnDest('Zzz');A.learnDest('y'.repeat(60));assert.strictEqual(A.DESTS.length,n0+3)});
t('destinos novos ficam sempre no fim, na ordem em que chegaram',()=>{assert.deepStrictEqual(A.DESTS.slice(n0),['Hotel Teste Praia','Zzz','y'.repeat(60)])});
t('DESTS[6] continua Galeão e DESTS[7] Santos Dumont',()=>{assert.strictEqual(A.DESTS[6],'Aeroporto Galeão - GIG');assert.strictEqual(A.DESTS[7],'Aeroporto Santos Dumont - SDU')});
t('recarregar o app (mesmo armazenamento) traz os destinos de volta, sem duplicar',()=>{const B=boot(st);assert.strictEqual(B.DESTS.length,n0+3);assert.deepStrictEqual(B.DESTS.slice(n0),['Hotel Teste Praia','Zzz','y'.repeat(60)]);B.loadDests();assert.strictEqual(B.DESTS.length,n0+3);assert.strictEqual(B.DESTS[6],'Aeroporto Galeão - GIG');assert.strictEqual(B.DESTS[7],'Aeroporto Santos Dumont - SDU')});
t('lista corrompida em loc6_cd não derruba a carga',()=>{const s2=mkStore();s2.setItem('loc6_cd','{isto não é json');const C=boot(s2);assert.strictEqual(C.DESTS.length,n0);C.learnDest('Hotel Depois Do Erro');assert.strictEqual(C.DESTS.length,n0+1)});
t('armazenamento que falha não gera erro (try/catch)',()=>{const D=boot(null,true);D.learnDest('Hotel Sem Storage');D.loadDests()});
t('destino digitado passa por fdest/fd antes de aprender (acento e caixa)',()=>{const s3=mkStore(),F=boot(s3),v='hotel das palmeiras';F.learnDest(F.fdest(v)||F.fd(v));assert.strictEqual(F.DESTS[F.DESTS.length-1],'Hotel das Palmeiras');const g=F.fdest('galeao')||F.fd('galeao');F.learnDest(g);assert.strictEqual(F.DESTS.length,n0+1)});
/* ---- parte de tela: verifica o texto do index.html ---- */
const secao=(a,b)=>{const i=h.indexOf(a);assert(i>=0,'não achei '+a);return h.slice(i,h.indexOf(b,i))};
t('inicialização chama loadDests() logo depois de DESTS existir',()=>{const i=h.indexOf('const DESTS='),j=h.indexOf('\nloadDests();');assert(i>=0&&j>i)});
t('formulário Novo voo: sem pvCiaOut/pvDestOut em lugar nenhum',()=>{assert(!/pvCiaOut|pvDestOut/.test(h))});
t('formulário Novo voo: ids pvCiaSel/pvDestSel são <input> com list e datalist',()=>{assert(/<input id="pvCiaSel" list="dl-pvcia"/.test(h));assert(/<input id="pvDestSel" list="dl-pvdest"/.test(h));assert(/<datalist id="dl-pvcia">/.test(h));assert(/<datalist id="dl-pvdest">/.test(h));assert(!/<select id="pvCiaSel"|<select id="pvDestSel"/.test(h))});
t('list="dl-pvcia", list="dl-pvdest", list="dl-p" e list="dl-d" existem',()=>['dl-pvcia','dl-pvdest','dl-p','dl-d'].forEach(l=>assert(h.includes('list="'+l+'"'),l)));
t('datalists dl-p, dl-d e dl-c continuam sendo gerados',()=>['dl-p','dl-d','dl-c'].forEach(l=>assert(h.includes('<datalist id="'+l+'">'),l)));
t('cadastro manual: um input me${k} com list="dl-c", sem select ms${k}',()=>{const m=secao('const manForm=','const xBtn');assert(m.includes('<input id="me${k}" list="dl-c"'));assert(!m.includes('id="ms${k}"'))});
t('cartões: sem <select> de passageiro/destino e sem oo(/od( em uso',()=>{const c=secao('function cards()','/* ══ ETAPA 3');assert(!/<select/.test(c));assert(!/\boo\(PN|\bod\(/.test(c));assert(c.includes('list="dl-p"')&&c.includes('list="dl-d"'));assert(c.includes('learnDest('))});
t('cartões: ids únicos cn${ci}_${pi} e cd${ci}_${pi} e botões de microfone',()=>{const c=secao('function cards()','/* ══ ETAPA 3');assert(c.includes('id="cn${ci}_${pi}"')&&c.includes('id="cd${ci}_${pi}"'));assert(c.includes("dict('#cn${ci}_${pi}',this)")&&c.includes("dict('#cd${ci}_${pi}',this)"));assert(!c.includes('<b>${E(p.n)}</b>')&&!c.includes('📍'));/* 4.20.1: sem resumo repetido */assert(['Chegou','Dispensou','✕'].every(x=>c.includes(x)))});
t('microfone nos campos do formulário e do cadastro manual',()=>{["dict('#pvCiaSel',this)","dict('#pvDestSel',this)","dict('#me${k}',this)"].forEach(x=>assert(h.includes(x),x))});
t('prévia das OS (ppUI) aprende o destino digitado',()=>assert(h.includes('S.pp.rows[${i}].d=fdest(this.value)||fd(this.value);learnDest(S.pp.rows[${i}].d);save()')));
t('funções antigas continuam no código (sem uso): oo, od, sp, msPick, pvSelSwap',()=>['const oo=','const od=','function sp(','function msPick(','function pvSelSwap('].forEach(x=>assert(h.includes(x),x)));
t('Check-in (list="dl-c" no lápis) e "Cia aérea" da tela Conferir não mudaram',()=>{assert(h.includes('id="ee${k}${i}" list="dl-c"'));assert(h.includes("['Cia aérea','cia']"))});
t('sw.js tem VERSAO v-ops-4.x e o rótulo "Sobre" não é mais o da 4.8.2 (4.11.0: não prende mais ao número 4.9.0)',()=>{const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');assert(/const VERSAO = 'v-ops-' \+ self\.VOPS_VERSAO;/.test(sw)&&/VOPS_VERSAO='4\.\d+\.\d+'/.test(fs.readFileSync(path.join(__dirname,'..','versao.js'),'utf8')));/* 4.20: o número vive em versao.js */assert(/Versão \$\{window\.VOPS_VERSAO/.test(h));assert(!h.includes('Versão 4.8.2'))});
console.log('\n'+ok+' testes passaram');
