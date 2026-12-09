/* Testes da versão 4.22.0 (Node, sem dependências): rótulo do voo "UNIDADE HH:MM" e botões dos lembretes em uma linha.
   Uso: node tests/lembretes-4_22.test.js   (lê ../index.html e ../versao.js) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let f=0,n=0;const t=(nome,fn)=>{n++;try{fn();console.log('OK   '+nome)}catch(e){f++;console.log('FALHA '+nome+' · '+e.message.split('\n')[0])}};
const m=h.match(/const flightIdent=[^\n]*;/);
t('(a) a função flightIdent é encontrada no index.html',()=>assert(m));
const mk=FP=>new Function('FP',m[0]+';return flightIdent')(FP);
const fi=m?mk({FPCR:'MV30'}):null;
t('(a) unidade MV30 + etd 08:15 → "FPCR 08:15"',()=>assert.strictEqual(fi('v1',{m:{unit:'MV30',etd:'08:15',atend:'501'}}),'FPCR 08:15'));
t('(a) unidade MV22 + etd 08:20 → "MV22 08:20" (sem FP para essa unidade, usa a própria unidade)',()=>assert.strictEqual(fi('v2',{m:{unit:'MV22',etd:'08:20'}}),'MV22 08:20'));
t('(a) sem unidade e sem etd, com atendimento "EQ_123" → "EQ_123"',()=>assert.strictEqual(fi('v3',{m:{atend:'EQ_123'}}),'EQ_123'));
t('(a) sem nada, id "abc" → "abc"',()=>assert.strictEqual(fi('abc',{}),'abc'));
t('(a) sem voo e sem id → "VOO"',()=>assert.strictEqual(fi(undefined,undefined),'VOO'));
t('(a) sem unidade mas com atendimento e horário → "501 08:15"',()=>assert.strictEqual(fi('v4',{m:{atend:'501',etd:'08:15'}}),'501 08:15'));
t('(a) se FP não existir no navegador, cai para a unidade ("MV30 08:15")',()=>assert.strictEqual(new Function(m[0]+';return flightIdent')()('v5',{m:{unit:'MV30',etd:'08:15'}}),'MV30 08:15'));
const fpm=h.match(/const FP=\{[^}]*\}/);
t('(a) com a tabela FP real do app: MV30 → "FPCR 08:15" e MV22 → "FPAR 08:20"',()=>{const FP=new Function(fpm[0]+';return FP')();const g=mk(FP);assert.strictEqual(g('a',{m:{unit:'MV30',etd:'08:15'}}),'FPCR 08:15');assert.strictEqual(g('b',{m:{unit:'MV22',etd:'08:20'}}),'FPAR 08:20')});
t('(b) o horário não é mais repetido no texto da decolagem',()=>{assert(!h.includes('${ident} ${m.etd||fmtHM(etdTs)}'));assert(h.includes('Verificar se a aeronave ${pref} do voo ${ident} já decolou'))});
t('(b) os textos de check-in e desembarque continuam como estavam',()=>assert(h.includes('Check-in do voo ${ident} começa em ${min} min.')&&h.includes('Já organizou o desembarque do voo ${ident}?')));
t('(c) exatamente 3 class=\'ag-row\' (cartão, sininho e atividade principal)',()=>assert.strictEqual((h.match(/class='ag-row'/g)||[]).length,3));
t('(c) os 3 têm Abrir voo, Adiar e X na ordem',()=>{const r=[...h.matchAll(/class='ag-row'>(.*?)<\/div>/g)].map(x=>x[1]);assert.strictEqual(r.length,3);r.forEach(x=>{const a=x.indexOf("class='p ag-go'"),b=x.indexOf("class='ag-sn'"),c=x.indexOf("class='ag-x'");assert(a>=0&&b>a&&c>b,x.slice(0,120))})});
t('(d) não existe mais "Abrir atividade principal"',()=>assert(!h.includes('Abrir atividade principal')));
t('(d) não sobrou "Adiar 5 min" como texto de botão (agora "Adiar", com title)',()=>{assert(!h.includes('>Adiar 5 min</button>'));assert.strictEqual((h.match(/class='ag-sn' title='Adiar 5 minutos'/g)||[]).length,3)});
t('(d) comportamento: Abrir→openById, Adiar→adiar, X→limpar continuam ligados',()=>{assert.strictEqual((h.match(/AG21\.openById\(\$\{JSON\.stringify\((?:t|top)\.id\)\}\)'>Abrir voo</g)||[]).length,3);assert.strictEqual((h.match(/AG21\.adiar\(\$\{JSON\.stringify\((?:t|top)\.id\)\}\)'>Adiar</g)||[]).length,3);assert.strictEqual((h.match(/class='ag-x' aria-label='Limpar este aviso'/g)||[]).length,3)});
t('(e) existem as regras .ag-row, .ag-row .ag-go, .ag-sn e .ag-x',()=>{['.ag-row{display:flex;flex-wrap:nowrap','.ag-row .ag-go{flex:2 1 0}','.ag-row .ag-sn{flex:1.2 1 0}','.ag-row .ag-x{flex:0 0 38px'].forEach(x=>assert(h.includes(x),x))});
t('(e) o X é vermelho e a regra vem DEPOIS de .ag-x svg',()=>{assert(h.indexOf('.ag-row .ag-x{')>h.indexOf('.ag-x svg{width:18px;height:18px}'));assert(/\.ag-row \.ag-x\{[^}]*#dc2626/.test(h))});
t('versao.js tem uma versão 4.x.y (não prende a um número) e o sw.js não tem número escrito',()=>{assert(/VOPS_VERSAO='4\.\d+\.\d+'/.test(fs.readFileSync(path.join(__dirname,'..','versao.js'),'utf8')));assert(!/v-ops-\d/.test(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8')))});
console.log(`\nAprovados: ${n-f} · Falhas: ${f}`);process.exit(f?1:0);
