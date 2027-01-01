"""Teste browser da exportação TSV, edição manual e cópia de todos os voos do dia."""
import sys, subprocess, time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício

ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8935'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1.2)
SEED="""()=>{
 localStorage.setItem('vops_preposto_nome','Geralt de Rívia');
 const now=new Date(),todayISO=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'),todayBR=String(now.getDate()).padStart(2,'0')+'/'+String(now.getMonth()+1).padStart(2,'0')+'/'+now.getFullYear();
 const base=(atend,date,unit,prefix,model,cia,etd,ci,dep,troca,ns,rt)=>({
  m:{atend,date,unit,prefix,nmod:model,cia,etd},ida:[{n:'Passageiro Teste',e:'MODEC',c:''}],ret:[],
  man:{ci,troca,ns:{on:ns,sel:[],tx:''},rt:{on:rt,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
  op21:{depReal:dep},cars:[],fin:0,ok:true,tab:'st'
 });
 localStorage.setItem('loc6_a',JSON.stringify(base('OMNI_171126-3',todayBR,'BAC','PR-OFK','H175','Omni','14:30','12:45','14:37','09x11',false,false)));
 localStorage.setItem('loc6_b',JSON.stringify(base('502 - 19NOV2026',todayBR,'MV27','PR-OOV','AW139','Omni','12:30','10:50','12:38','08x06',false,false)));
 localStorage.setItem('loc6i',JSON.stringify([
  {id:'a',t:'OMNI_171126-3',d:todayISO,a:'OMNI_171126-3',h:'14:30',f:0,z:0},
  {id:'b',t:'502 - 19NOV2026',d:todayISO,a:'502 - 19NOV2026',h:'12:30',f:0,z:0}
 ]));
}"""
GATE="()=>{const x=document.getElementById('vops-gate');if(x)x.remove();document.documentElement.removeAttribute('data-vops-gate');const p=document.getElementById('vops-preposto-gate');if(p)p.remove();}"
results=[]; errors=[]
def ok(name, cond, detail=''):
 results.append(bool(cond)); print(('OK   ' if cond else 'FALHA'),name,detail)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  context=browser.new_context(viewport={'width':390,'height':900})
  page=context.new_page(); page.on('pageerror',lambda e:errors.append(str(e))); page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
  page.goto(f'http://127.0.0.1:{PORT}/index.html'); page.wait_for_timeout(350); page.evaluate(SEED); page.reload(); page.wait_for_timeout(700); page.evaluate(GATE)
  page.evaluate("window.cpy=function(s){window.__copiedPayload=String(s)}")
  page.evaluate("lista()"); page.wait_for_timeout(200)  # a tela inicial deixou de ser a lista
  daily_button=page.get_by_role('button',name='Copiar todos os voos do dia (2)')
  ok('botão no início da lista informa os dois voos de hoje',daily_button.count()==1)
  daily_button.click(); page.wait_for_timeout(100)
  daily_payload=page.evaluate('window.__copiedPayload || ""')
  daily_lines=daily_payload.split('\n') if daily_payload else []
  ok('cópia diária gera dois registros em linhas independentes',len(daily_lines)==2)
  ok('cada voo do dia mantém 14 campos e 13 TABs',len(daily_lines)==2 and all(line.count('\t')==13 and len(line.split('\t'))==14 for line in daily_lines))
  ok('lista mantém os atalhos de cópia individual',page.locator('#lv .op-planilha-quick').count()==2)
  page.locator("#lv .op-planilha-quick[onclick=\"opPlanilhaCopyById('a')\"]").click(); page.wait_for_timeout(80)
  direct=page.evaluate('window.__copiedPayload || ""')
  ok('atalho individual copia uma linha TSV com 14 campos',direct.count('\t')==13 and len(direct.split('\t'))==14)
  page.locator('#lv button').filter(has_text='Relatório').first.click(); page.wait_for_timeout(100)
  ok('relatório rápido tem botão exclusivo para copiar planilha',page.locator('#op-planilha-copy-report').count()==1)
  page.locator('#op-planilha-copy-report').click(); page.wait_for_timeout(80)
  report_payload=page.evaluate('window.__copiedPayload || ""')
  ok('botão do relatório copia linha TSV sem abrir o atendimento',report_payload.count('\t')==13 and len(report_payload.split('\t'))==14)
  page.locator('#xb').click()
  page.evaluate("abrirVoo('a')"); page.wait_for_timeout(500); page.evaluate(GATE); page.evaluate("tab('st')"); page.wait_for_timeout(250)
  ok('cartão da planilha aparece na aba Status',page.locator('#op-planilha-card').count()==1)
  ok('cartão da planilha fica depois do bloco de status e desembarque',page.evaluate("document.querySelector('#op-planilha-card')===document.querySelector('#v').lastElementChild"))
  page.locator('#op-planilha-card>summary').click(); page.wait_for_timeout(80)  # 4.57: o bloco começa recolhido
  ok('prévia mostra exatamente 14 colunas',page.locator('#op-planilha-table-wrap thead th').count()==14)
  ok('observação sem informação fica visualmente em branco',page.locator('#op-planilha-table-wrap tbody tr').count()==1 and page.locator('#op-planilha-table-wrap tbody tr td').nth(13).inner_text().strip()=='')
  current=page.evaluate("VOPSPlanilhaOperacional.buildRecord(S,{aircraftCatalog:{},unitCatalog:{BAC:['BAC','Bacalhau','2:40']},preposto:VOPSPreposto.get()}).values")
  ok('campos automáticos preservam ETD, check-in, decolagem real e preposto',current[2]=='Bacalhau' and current[7:10]==['14:30','12:45','14:37'] and current[12]=='Geralt de Rívia',str(current))
  page.locator('input.op-planilha-cell[aria-label="ATENDIMENTO"]').first.fill('OMNI_EDITADO')
  page.locator('input.op-planilha-cell[aria-label="ATENDIMENTO"]').first.blur(); page.wait_for_timeout(100)
  ok('campo ATENDIMENTO é editável na prévia',page.locator('#op-planilha-table-wrap tbody tr').first.locator('td').first.locator('input').input_value()=='OMNI_EDITADO')
  ok('edição manual não altera o atendimento original',page.evaluate("S.m.atend==='OMNI_171126-3'"))
  page.locator('#op-planilha-observations .op-planilha-observation-item .seg2 button').first.click(); page.wait_for_timeout(80)
  page.locator('#op-planilha-observations textarea').fill('Conferido no Aerojac'); page.locator('#op-planilha-observations textarea').blur(); page.wait_for_timeout(100)
  ok('observação ligada em Sim aparece na coluna 14 da prévia',page.locator('#op-planilha-table-wrap tbody tr').first.locator('td').nth(13).inner_text()=='Conferido no Aerojac')
  page.locator('#op-planilha-card .blk-c summary').click(); page.wait_for_timeout(80)
  page.locator('.op-planilha-source input[value="b"]').check(); page.wait_for_timeout(120)
  ok('selecionar segundo atendimento adiciona outra linha',page.locator('#op-planilha-table-wrap tbody tr').count()==2)
  ok('botão em lote informa dois registros',page.get_by_role('button',name='Copiar 2 registros em sequência').count()==1)
  page.get_by_role('button',name='Copiar 2 registros em sequência').click(); page.wait_for_timeout(80)
  payload=page.evaluate('window.__copiedPayload || ""'); lines=payload.split('\n') if payload else []
  ok('cópia em lote mantém dois registros independentes',len(lines)==2)
  ok('cada linha copiada mantém 13 TABs e 14 campos',len(lines)==2 and all(x.count('\t')==13 and len(x.split('\t'))==14 for x in lines))
  ok('edição manual de atendimento vai para a primeira coluna',len(lines)==2 and lines[0].split('\t')[0]=='OMNI_EDITADO')
  ok('observação fica na 14ª coluna',len(lines)==2 and lines[0].split('\t')[13]=='Conferido no Aerojac')
  ok('observação desligada preserva célula vazia na segunda linha',len(lines)==2 and lines[1].endswith('\t') and lines[1].split('\t')[-1]=='')
  ok('conteúdo TSV não usa Markdown',len(lines)==2 and '|' not in payload and not payload.lstrip().startswith('|'))
  ok('rolagem horizontal fica contida na prévia e não na página',page.evaluate("document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector('#op-planilha-table-wrap').scrollWidth>=document.querySelector('#op-planilha-table-wrap').clientWidth"))
  ok('nenhum erro de console ou JavaScript',not errors,str(errors))
  browser.close()
finally:
 srv.terminate(); srv.wait(timeout=3)
failed=results.count(False); print(f'\nAprovados: {len(results)-failed} · Falhas: {failed}')
sys.exit(1 if failed else 0)
