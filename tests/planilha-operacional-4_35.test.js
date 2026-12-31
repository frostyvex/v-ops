/* V-OPS 4.35.1 · testes do gerador TSV, edição manual e cópia dos voos do dia. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const API = require('../planilha-operacional.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const version = fs.readFileSync(path.join(root, 'versao.js'), 'utf8');

const AC = {
  'PR-OFK': ['H175', 'Omni'],
  'PR-OOV': ['AW139', 'Omni'],
  'PR-BGM': ['S92-A', 'Líder']
};
const UN = { BAC: ['BAC', 'Bacalhau', '2:40'], MV27: ['MV27', 'Caraguatatuba', '2:30'] };
const cases = [
  ['OMNI_171126-3','17/11/2026','BAC','PR-OFK','H175','Omni','09x11','14:30','12:45','14:37',false,false],
  ['502 - 19NOV2026','19/11/2026','MV27','PR-OOV','AW139','Omni','08x06','12:30','10:50','12:38',false,false],
  ['LIDER_191126-3','19/11/2026','BAC','PR-BGM','S92-A','Líder','06x03','13:30','11:55','13:36',false,false],
  ['OMNI_201126-3','20/11/2026','BAC','PR-OFK','H175','Omni','08x06','12:30','10:56','12:34',false,false],
  ['602 - 20NOV2026','20/11/2026','MV27','PR-OOV','AW139','Omni','09x09','12:30','10:55','13:26',false,false],
  ['201 - 23NOV2026','23/11/2026','MV27','PR-OOV','AW139','Omni','08x10','07:30','06:00','07:47',false,true],
  ['OMNI_231126-2','23/11/2026','BAC','PR-OFK','H175','Omni','11x12','07:15','05:56','07:17',false,false],
  ['202 - 23NOV2026','23/11/2026','MV27','PR-OOV','AW139','Omni','05x02','12:30','10:52','12:33',false,true]
];
function record(c) {
  return {
    m: { atend:c[0], date:c[1], unit:c[2], prefix:c[3], nmod:c[4], cia:c[5], etd:c[7] },
    man: { troca:c[6], ci:c[8], ns:{on:c[10],sel:[],tx:''}, rt:{on:c[11],tx:''}, ml:{on:false,tx:''} },
    op21: { depReal:c[9] }, opPlanilhaObs:''
  };
}
let count = 0;
function test(name, fn) { fn(); count++; console.log('ok - ' + name); }

const built = cases.map(c => API.buildRecord(record(c), { aircraftCatalog: AC, unitCatalog: UN, preposto: 'Geralt de Rívia' }));
test('ordem oficial das 14 colunas é fixa', () => assert.deepStrictEqual(API.columns, [
  'ATENDIMENTO','DATA','UNIDADE','AERONAVE','MODELO','CIA. AÉREA','TROCA','HORÁRIO DO VOO','CHECK-IN','DECOLAGEM','NO SHOW','MATERIAL','PREPOSTO','OBSERVAÇÃO'
]));
test('gera os oito exemplos com os 14 valores nas colunas corretas', () => {
  assert.strictEqual(built.length, 8);
  built.forEach((row,i) => {
    const c=cases[i],v=row.values;
    assert.strictEqual(v.length,14);
    assert.deepStrictEqual(v.slice(0,12), [c[0],c[1],c[2]==='BAC'?'Bacalhau':'MV27',c[3],c[4],c[5],c[6],c[7],c[8],c[9],c[10]?'Sim':'Não',c[11]?'Sim':'Não']);
    assert.strictEqual(v[12],'Geralt de Rívia'); assert.strictEqual(v[13],'');
  });
});
test('Bacalhau é exibido pelo nome da unidade; outras unidades preservam o código', () => {
  assert.strictEqual(built[0].values[2],'Bacalhau');
  assert.strictEqual(built[1].values[2],'MV27');
});
test('companhia extensa segue o formato compacto do StatusDeVoo (primeira palavra)', () => {
  const d=record(cases[0]);d.m.cia='Omni Táxi Aéreo';
  assert.strictEqual(API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'}).values[5],'Omni');
});
test('Troca normaliza dígitos para NNxNN sem inventar conteúdo inválido', () => {
  assert.strictEqual(API.trocaNNxNN('9 x 11'),'09x11');
  assert.strictEqual(API.trocaNNxNN('09x11'),'09x11');
  assert.strictEqual(API.trocaNNxNN('avião substituído'),'');
});
test('datas aceitam DD/MM/AAAA e ISO válido; rejeitam datas impossíveis', () => {
  assert.strictEqual(API.dateBR('17/11/2026'),'17/11/2026');
  assert.strictEqual(API.dateBR('2026-11-17'),'17/11/2026');
  assert.strictEqual(API.dateBR('31/02/2026'),'');
});
test('horários são normalizados para HH:MM de 24 horas e valores inválidos ficam vazios', () => {
  assert.strictEqual(API.time24('7:05'),'07:05');
  assert.strictEqual(API.time24('23:59'),'23:59');
  assert.strictEqual(API.time24('24:00'),'');
  assert.strictEqual(API.time24('12H45'),'12:45');
  assert.strictEqual(API.time24('7h05'),'07:05');
  assert.strictEqual(API.time24('2:30 PM'),'14:30');
});
test('cada registro exportado tem exatamente 13 TABs e 14 campos, inclusive OBSERVAÇÃO vazia', () => {
  const tsv=API.toTSV([built[0]]),v=API.validateTSV(tsv,1);
  assert(v.ok); assert.strictEqual(v.perLine[0].tabs,13); assert.strictEqual(v.perLine[0].fields,14);
  assert(tsv.endsWith('\t'), 'a última célula vazia deve continuar representada pelo TAB final');
});
test('validador rejeita placeholder, horário inválido, campo ausente e linha vazia', () => {
  const tsv=API.toTSV([built[0]]);
  assert.strictEqual(API.validateTSV(tsv.replace('Geralt de Rívia','undefined'),1).ok,false);
  assert.strictEqual(API.validateTSV(tsv.replace('14:30','24:30'),1).ok,false);
  assert.strictEqual(API.validateTSV(tsv.replace(/\t[^\t]*$/, ''),1).ok,false);
  assert.strictEqual(API.validateTSV(tsv+'\n',1).ok,false);
});
test('múltiplos registros ficam em linhas independentes, cada um com 13 TABs', () => {
  const tsv=API.toTSV(built),v=API.validateTSV(tsv,8);
  assert(v.ok); assert.strictEqual(tsv.split('\n').length,8);
  assert(v.perLine.every(x=>x.tabs===13&&x.fields===14));
});
test('observação opcional é exportada como 14ª coluna sem quebrar linha/coluna', () => {
  const d=record(cases[0]);d.opPlanilhaObs='Conferir\tmaterial\nno hangar';
  const row=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.strictEqual(row.values[13],'Conferir material no hangar');
  assert.strictEqual(API.validateTSV(API.toTSV([row]),1).ok,true);
});
test('dados ausentes não são inventados e geram avisos', () => {
  const d=record(cases[0]);d.m.prefix='PR-XXX';d.m.nmod='';d.m.cia='';d.m.date='';d.man.troca='texto livre';d.op21.depReal='';
  const row=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:''});
  assert.strictEqual(row.values[3],'PR-XXX'); assert.strictEqual(row.values[4],''); assert.strictEqual(row.values[5],'');
  assert.strictEqual(row.values[1],''); assert.strictEqual(row.values[6],''); assert.strictEqual(row.values[9],'');
  assert(row.warnings.some(x=>x.includes('TROCA fora do padrão')));
});
test("marcadores de ausência '-' não são exportados como informação real", () => {
  const d=record(cases[0]);d.m.atend='-';d.m.unit='-';d.m.prefix='-';d.m.nmod='-';d.m.cia='-';d.opPlanilhaPreposto='-';d.opPlanilhaObs='-';
  const v=API.buildRecord(d,{aircraftCatalog:{},unitCatalog:{},preposto:''}).values;
  assert.deepStrictEqual([v[0],v[2],v[3],v[4],v[5],v[12],v[13]],['','','','','','','']);
});
test('No Show e Material RT usam Sim/Não conforme seus campos reais', () => {
  const d=record(cases[5]);const row=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.strictEqual(row.values[10],'Não');assert.strictEqual(row.values[11],'Sim');
});
test('No Show e Material sem confirmação ficam vazios; não são inferidos como Não', () => {
  const d=record(cases[0]);d.man.ns.on=null;d.man.rt.on=undefined;
  const row=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.strictEqual(row.values[10],'');assert.strictEqual(row.values[11],'');
  assert(row.warnings.some(x=>x.includes('NO SHOW sem confirmação')));
  assert(row.warnings.some(x=>x.includes('MATERIAL sem confirmação')));
});
test('preposto salvo no atendimento prevalece sobre o perfil atual do aparelho', () => {
  const d=record(cases[0]);d.opPlanilhaPreposto='Ana da Silva';
  const row=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.strictEqual(row.values[12],'Ana da Silva');
});
test('index adiciona a exportação no final da aba Status, após a área de status/desembarque e transferência', () => {
  const st=html.slice(html.indexOf('function st(){'),html.indexOf('/* ══ SEÇÃO 17'));
  assert(st.includes('${opPlanilhaCard()}'));
  assert(st.indexOf("<div id=\"trout\">") < st.indexOf('${opPlanilhaCard()}'));
  assert(html.includes('id="op-planilha-card"'));
});
test('lista de voos oferece botão quadrado para copiar TSV antes de abrir o atendimento', () => {
  assert(html.includes('class=\"op-planilha-quick\"'));
  assert(html.includes('onclick=\"opPlanilhaCopyById(\'${x.id}\')\"'));
  assert(html.includes('title=\"Copiar linha para a planilha\"'));
  assert(html.includes('function opPlanilhaCopyById(id)'));
});
test('relatório rápido também contém botão quadrado exclusivo de cópia TSV', () => {
  assert(html.includes('id=\"op-planilha-copy-report\"'));
  assert(html.includes("const q=ov.querySelector('#op-planilha-copy-report');if(q)q.onclick=()=>opPlanilhaCopyById(id)"));
});
test('função do botão quadrado copia um único registro válido diretamente como TSV', () => {
  const start=html.indexOf('function opPlanilhaCopyById(id){');
  const end=html.indexOf('\nfunction opPlanilhaRows()',start);
  assert(start>=0 && end>start,'função de cópia independente não encontrada');
  let copied='',notices=[];
  const sample=record(cases[0]); sample.opPlanilhaPreposto='Geralt de Rívia';
  const context={
    window:{VOPSPlanilhaOperacional:API},
    opPlanilhaRecord:id=>id==='flight-1'?sample:null,
    opPlanilhaOptions:()=>({aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'}),
    cpy:value=>{copied=String(value)},
    toast:value=>notices.push(String(value)),
    setTimeout:fn=>fn()
  };
  vm.runInNewContext(html.slice(start,end),context);
  context.opPlanilhaCopyById('flight-1');
  const checked=API.validateTSV(copied,1);
  assert(checked.ok && checked.perLine[0].tabs===13 && copied.split('\t').length===14);
  assert.strictEqual(copied.split('\t')[12],'Geralt de Rívia');
  assert.strictEqual(notices.length,0);
});
test('botão quadrado permanece 44px fixo na linha de ações do cartão do voo', () => {
  assert(html.includes('.vrow button.op-planilha-quick{flex:0 0 44px;width:44px;min-width:44px;max-width:44px;min-height:44px;height:44px'));
});
test('interface informa 14 colunas, 13 TABs, preview, observação e seleção de vários atendimentos', () => {
  for (const text of ['14 colunas por registro','13 TABs por linha','Conferência dos dados','op-planilha-observations','Incluir outros atendimentos salvos','Copiar linha deste atendimento','registros em sequência','opPlanilhaEditCell','opPlanilhaObservationToggle']) assert(html.includes(text));
  assert(!html.includes('— vazio —'));
  assert(html.includes('aria-label=\"Prévia editável das 14 colunas'));
  assert(html.includes('data-label=\"${E(api.columns[i])}\"'));
  assert(html.includes('function opPlanilhaReportCard(id)'));
  assert(html.includes('Sem confirmação'));
});
test('módulo entra no HTML e no cache offline do service worker', () => {
  assert(html.includes('<script src="planilha-operacional.js"></script>'));
  assert(sw.includes("'./planilha-operacional.js'"));
});
test('lista inicial contém a ação para copiar todos os voos de hoje', () => {
  assert(html.includes('function opPlanilhaTodayRecords()'));
  assert(html.includes('function opPlanilhaCopyToday()'));
  assert(html.includes('Copiar todos os voos do dia'));
  assert(html.includes('opPlanilhaCopyToday()'));
});
test('prévia deixa campos editáveis e mantém observação com controle Sim/Não por voo', () => {
  assert(html.includes('function opPlanilhaEditCell(id,index,value)'));
  assert(html.includes('function opPlanilhaObservationToggle(id,on)'));
  assert(html.includes('function opPlanilhaObservationText(id,value)'));
  assert(html.includes('opPlanilhaObservationEditorsHTML(items)'));
  assert(!html.includes('— vazio —'));
});
test('edições manuais não reescrevem os campos originais do voo', () => {
  const d=record(cases[0]); d.opPlanilhaOverrides={'0':'ATENDIMENTO EDITADO','7':'15:10','12':'Ana da Silva'};
  const row=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.deepStrictEqual([row.values[0],row.values[7],row.values[12]],[ 'ATENDIMENTO EDITADO','15:10','Ana da Silva']);
  assert.strictEqual(d.m.atend,cases[0][0]);
});
test('observação desligada fica vazia; ligada aparece na coluna 14', () => {
  const d=record(cases[0]); d.opPlanilhaObs='Conferido na operação'; d.opPlanilhaObsOn=false;
  assert.strictEqual(API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'}).values[13],'');
  d.opPlanilhaObsOn=true;
  assert.strictEqual(API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'}).values[13],'Conferido na operação');
});

test('cópia diária seleciona somente voos operacionais da data local e gera TSV válido', () => {
  const start=html.indexOf('function opPlanilhaTodayKey()');
  const end=html.indexOf('\n/* ══ ETAPA 2 · STATUS DO VOO',start);
  assert(start>=0&&end>start,'funções de cópia diária não encontradas');
  const now=new Date(),iso=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'),br=String(now.getDate()).padStart(2,'0')+'/'+String(now.getMonth()+1).padStart(2,'0')+'/'+now.getFullYear();
  const a=record(cases[0]),b=record(cases[1]),old=record(cases[2]);a.m.date=br;b.m.date=br;old.m.date='01/01/2020';
  const db={a,b,old};let copied='',notices=[];
  const context={
    Date:Date, ID:'', S:{},
    isoOf:d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),
    ixFull:()=>[{id:'a',d:iso,f:0},{id:'b',d:iso,f:0},{id:'old',d:'2020-01-01',f:0}],
    opPlanilhaRecord:id=>db[id]||null,
    dkey:(d)=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d.m.date||'');return m?m[3]+'-'+m[2]+'-'+m[1]:''},
    window:{VOPSPlanilhaOperacional:API},
    opPlanilhaOptions:()=>({aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'}),
    cpy:v=>{copied=String(v)}, toast:v=>notices.push(String(v)), setTimeout:fn=>fn()
  };
  vm.runInNewContext(html.slice(start,end),context);
  const selected=context.opPlanilhaTodayRecords();
  assert.deepStrictEqual(Array.from(selected,x=>x.id),['b','a']);
  context.opPlanilhaCopyToday();
  const valid=API.validateTSV(copied,2);
  assert(valid.ok&&valid.perLine.every(x=>x.tabs===13&&x.fields===14));
  assert.strictEqual(copied.split('\n').length,2);
});
test('cópia diária inclui voo sem horário depois dos horários válidos, mantém ordem estável e elimina duplicados', () => {
  const start=html.indexOf('function opPlanilhaTodayKey()'),end=html.indexOf('\n/* ══ ETAPA 2 · STATUS DO VOO',start);
  const now=new Date(),iso=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'),br=String(now.getDate()).padStart(2,'0')+'/'+String(now.getMonth()+1).padStart(2,'0')+'/'+now.getFullYear();
  const a=record(cases[0]),b=record(cases[1]),c=record(cases[2]);a.m.date=b.m.date=c.m.date=br;a.m.etd='11:00';b.m.etd='';c.m.etd='';
  const db={a,b,c};const context={Date,ID:'',S:{},isoOf:d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),ixFull:()=>[{id:'a',d:iso,f:0},{id:'b',d:iso,f:0},{id:'c',d:iso,f:0},{id:'a',d:iso,f:0}],opPlanilhaRecord:id=>db[id]||null,dkey:d=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d.m.date||'');return m?m[3]+'-'+m[2]+'-'+m[1]:''},window:{VOPSPlanilhaOperacional:API}};
  vm.runInNewContext(html.slice(start,end),context);
  assert.deepStrictEqual(Array.from(context.opPlanilhaTodayRecords(),x=>x.id),['a','b','c']);
  context.ixFull=()=>[];assert.strictEqual(context.opPlanilhaTodayRecords().length,0);
  context.ixFull=()=>[{id:'b',d:iso,f:0}];assert.deepStrictEqual(Array.from(context.opPlanilhaTodayRecords(),x=>x.id),['b']);
});
test('edição manual da interface normaliza data, troca e horários antes de salvar', () => {
  const start=html.indexOf('function opPlanilhaEditCell(id,index,value)');
  const end=html.indexOf('\nfunction opPlanilhaObservationToggle',start);
  assert(start>=0&&end>start);
  const d=record(cases[0]);let refresh=0,notices=[];
  const context={window:{VOPSPlanilhaOperacional:API},opPlanilhaPersistRecord:(id,fn)=>{fn(d);return true},opPlanilhaRefreshPreview:()=>refresh++,toast:x=>notices.push(x)};
  vm.runInNewContext(html.slice(start,end),context);
  context.opPlanilhaEditCell('a',1,'2026-12-30');
  context.opPlanilhaEditCell('a',6,'9 x 11');
  context.opPlanilhaEditCell('a',7,'12h45');
  context.opPlanilhaEditCell('a',10,'Sim');
  assert.strictEqual(JSON.stringify(d.opPlanilhaOverrides),JSON.stringify({'1':'30/12/2026','6':'09x11','7':'12:45','10':'Sim'}));
  context.opPlanilhaEditCell('a',7,'29:70');
  assert.strictEqual(d.opPlanilhaOverrides['7'],'12:45');
  assert(notices.length>0&&refresh>=4);
});
test('controle de observação salva Sim/Não e mantém o texto para reativação', () => {
  const start=html.indexOf('function opPlanilhaObservationToggle(id,on)');
  const end=html.indexOf('\nfunction opPlanilhaRefreshPreview',start);
  assert(start>=0&&end>start);
  const d=record(cases[0]);
  const context={opPlanilhaPersistRecord:(id,fn)=>{fn(d);return true},opPlanilhaRefreshPreview:()=>{}};
  vm.runInNewContext(html.slice(start,end),context);
  context.opPlanilhaObservationToggle('a',true);
  context.opPlanilhaObservationText('a','Conferido no Aerojac');
  context.opPlanilhaObservationToggle('a',false);
  assert.strictEqual(d.opPlanilhaObsOn,false);
  assert.strictEqual(d.opPlanilhaObs,'Conferido no Aerojac');
  const off=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.strictEqual(off.values[13],'');
  d.opPlanilhaObsOn=true;
  const on=API.buildRecord(d,{aircraftCatalog:AC,unitCatalog:UN,preposto:'Geralt de Rívia'});
  assert.strictEqual(on.values[13],'Conferido no Aerojac');
});
test('versao.js informa a versão no formato X.Y.Z', () => assert(/^self\.VOPS_VERSAO='\d+\.\d+\.\d+';/m.test(version)));
console.log('\n'+count+' testes de exportação tabulada passaram.');




