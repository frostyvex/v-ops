"""Testes da versão 4.24.0 no navegador: (a) a hora da decolagem digitada em Comunicações vira a decolagem real do Desembarque e recalcula o pouso;
(b) as mensagens de Transferência usam os mesmos dados do relatório de voo transferido do Status e podem ser editadas e refeitas.
Uso: python3 tests/comunicacoes-4_24.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)
Capturas de tela em /tmp/com424_*.png."""
import sys,subprocess,time,re
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8924'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 const v=(at,unit,etd,ci)=>JSON.stringify({m:{date:hoje,etd,unit,atend:at,cia:'Omni',prefix:'PR-OON'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],ret:[],
  man:{ci,troca:'PR-OOW por PR-OON',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'});
 localStorage.setItem('loc6_a',v('501','MV22','07:30','07:00'));localStorage.setItem('loc6_b',v('502','MV22','09:00','08:00'));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV22',d:'',a:'501',h:'07:30',f:0,z:0},{id:'b',t:'MV22',d:'',a:'502',h:'09:00',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def bloco(txt):
    m=re.search(r'Detalhes do voo[\s\S]*?Troca:[^\n]*',txt or ''); return m.group(0) if m else None
def hm(s): a,b=s.split(':'); return int(a)*60+int(b)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900},device_scale_factor=2).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G); pg.evaluate(SPLASH); errs.clear()
    tempo=pg.evaluate("UN['MV22'][2]")  # tempo de voo da unidade (h:mm)
    # ---------- PARTE A · decolagem de Comunicações → Desembarque
    antes=pg.evaluate("({dep:(S.op21&&S.op21.depReal)||'',pouso:S.pouso||''})")
    pg.evaluate("tab('cm')"); pg.wait_for_timeout(300); pg.evaluate("COMM22.toggleCat('c13')"); pg.wait_for_timeout(200)
    pg.click("button.cm22-hd:has-text('Decolagem da aeronave')"); pg.wait_for_timeout(250)
    campo=pg.locator("input[type='time'][oninput*='horaDecolagem']")
    ok('A · o campo "Hora da decolagem" está no cartão "Decolagem da aeronave"',campo.count()==1)
    pg.evaluate("window.__toasts=[];const ot=window.toast;window.toast=function(m){window.__toasts.push(String(m));return ot.apply(this,arguments)}")
    campo.fill('08:05'); pg.wait_for_timeout(300)
    d=pg.evaluate("({dep:S.op21&&S.op21.depReal,pouso:S.pouso})")
    ok('A · digitar 08:05 grava a decolagem real do voo (S.op21.depReal)',d['dep']=='08:05',str(d))
    esperado=(hm('08:05')+hm(tempo))%1440; esperado=f'{esperado//60:02d}:{esperado%60:02d}'
    ok(f'A · o pouso é recalculado (08:05 + {tempo} = {esperado}) e mudou',d['pouso']==esperado and d['pouso']!=antes['pouso'],f"antes={antes['pouso']!r} depois={d['pouso']!r}")
    ok('A · aparece o aviso "Decolagem registrada no Desembarque."',pg.evaluate("window.__toasts.some(t=>t.includes('Decolagem registrada no Desembarque.'))"),str(pg.evaluate("window.__toasts")))
    n1=pg.evaluate("window.__toasts.filter(t=>t.includes('Decolagem registrada')).length")
    campo.fill('08:05'); pg.wait_for_timeout(200)
    ok('A · repetir o mesmo valor não avisa de novo',pg.evaluate("window.__toasts.filter(t=>t.includes('Decolagem registrada')).length")==n1==1,str(n1))
    ok('A · a mensagem de Comunicações continua usando o valor digitado ("Às: 08:05")',pg.evaluate("document.querySelector('.cm22-preview').textContent.includes('Às: 08:05')"))
    ok('A · salvo no armazenamento do voo (loc6_a)',pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('loc6_a'));return d.op21&&d.op21.depReal==='08:05'&&d.pouso==='%s'})()"%esperado))
    ok('A · o outro voo (b) não foi alterado',pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('loc6_b'));return !(d.op21&&d.op21.depReal)})()"))
    pg.evaluate("tab('md')"); pg.wait_for_timeout(400)
    ok('A · em Desembarque a decolagem real mostra 08:05',pg.evaluate("document.getElementById('dreal')&&document.getElementById('dreal').value")=='08:05')
    ok('A · em Desembarque a mensagem de decolagem e o pouso estão atualizados',pg.evaluate("document.getElementById('dmsg').textContent.includes('Às: 08:05')&&document.getElementById('dhint').textContent.includes('%s')"%esperado),pg.evaluate("document.getElementById('dhint').textContent"))
    pg.evaluate(SPLASH); pg.evaluate("document.getElementById('dreal').closest('.cd').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/com424_desembarque.png')
    # ---------- PARTE B · Transferência cruzando com o Status
    pg.evaluate("tr1()"); pg.wait_for_timeout(400)
    st=pg.evaluate("document.getElementById('trp')?document.getElementById('trp').textContent:''")
    bst=bloco(st)
    ok('B · o relatório de voo transferido do Status existe e tem "Detalhes do voo"',bool(bst),st[:80].replace('\n',' | '))
    ok('B · o relatório do Status mostra "Check-in: 07:00" e a troca',bool(bst) and 'Check-in: 07:00' in bst and 'Troca: PR-OOW por PR-OON' in bst)
    pg.evaluate("tab('cm')"); pg.wait_for_timeout(300); pg.evaluate("COMM22.toggleCat('c2')"); pg.wait_for_timeout(200)
    pg.click("button.cm22-hd:has-text('Transferência sem check-in')"); pg.wait_for_timeout(300)
    pv=pg.evaluate("document.querySelector('.cm22-open .cm22-preview').textContent")
    bcm=bloco(pv)
    ok('B · o "Detalhes do voo" de Comunicações é IGUAL ao do Status (letra por letra)',bcm is not None and bcm==bst,'\n   Status: '+repr(bst)+'\n   Comunic.: '+repr(bcm))
    ok('B · aparece o aviso de que usa os mesmos dados do Status e o botão "Refazer com os dados do Status"',pg.evaluate("document.querySelector('.cm22-open').textContent.includes('Preenchido com os mesmos dados do relatório de voo transferido do Status. Você pode editar tudo.')")and pg.locator('.cm22-reset').count()==1)
    pg.evaluate(SPLASH); pg.evaluate("document.querySelector('.cm22-open .cm22-msg:not(.cm22-fold)').scrollIntoView({block:'start'})"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/com424_transferencia.png')
    # a outra mensagem de Transferência (após o check-in) também ganha o aviso, e mensagens de outras categorias não
    pg.click("button.cm22-hd:has-text('Transferência após o check-in')"); pg.wait_for_timeout(250)
    ok('B · "Transferência após o check-in" também tem o botão (2 botões, um por cartão aberto)',pg.locator('.cm22-reset').count()==2)
    pg.click("button.cm22-hd:has-text('Transferência após o check-in')"); pg.wait_for_timeout(200)
    pg.evaluate("COMM22.toggleCat('c13')"); pg.wait_for_timeout(250)
    pg.click("button.cm22-hd:has-text('Decolagem da aeronave')"); pg.wait_for_timeout(250)
    ok('B · mensagens de outras categorias NÃO ganham o aviso nem o botão',pg.locator('.cm22-open .cm22-reset').count()==0 and 'relatório de voo transferido do Status' not in pg.evaluate("document.querySelector('.cm22-open').textContent"))
    pg.evaluate("COMM22.toggleCat('c2')"); pg.wait_for_timeout(250)
    # editar o texto → recolher → abrir: continua; Refazer volta ao automático
    pg.click('.cm22-open .cm22-act button:has-text("Editar texto")'); pg.wait_for_timeout(250)
    pg.fill('.cm22-edit','Texto editado pelo teste (transferência)'); pg.wait_for_timeout(200)
    pg.click("button.cm22-hd[aria-expanded='true']"); pg.wait_for_timeout(250)
    ok('B · recolhido, o título da mensagem editada mostra "editado" (e o da outra não)',pg.evaluate("(()=>{const c=[...document.querySelectorAll('.cm22-open .cm22-fold')];const e=c.find(x=>x.textContent.includes('Transferência sem check-in')),o=c.find(x=>x.textContent.includes('Transferência após o check-in'));return !!e&&e.querySelector('.tag').textContent.includes('editado')&&!!o&&!o.querySelector('.tag').textContent.includes('editado')})()"))
    pg.click("button.cm22-hd:has-text('Transferência sem check-in')"); pg.wait_for_timeout(250)
    ok('B · abrir de novo: o texto editado continua',pg.evaluate("document.querySelector('.cm22-edit').value")=='Texto editado pelo teste (transferência)')
    ok('B · o botão "Refazer com os dados do Status" continua disponível com o texto editado',pg.locator('.cm22-reset').count()==1)
    pg.click('.cm22-reset'); pg.wait_for_timeout(300)
    ok('B · Refazer volta ao automático (sem textarea, prévia com os dados do voo)',pg.locator('.cm22-edit').count()==0 and pg.evaluate("!!document.querySelector('.cm22-preview')"))
    pv2=pg.evaluate("document.querySelector('.cm22-open .cm22-preview').textContent")
    ok('B · depois de refazer, o "Detalhes do voo" volta igual ao do Status',bloco(pv2)==bst)
    ok('B · aparece o aviso "Refeito com os dados do voo."',pg.evaluate("window.__toasts.some(t=>t.includes('Refeito com os dados do voo.'))"),str(pg.evaluate("window.__toasts")))
    # mudou no Status → Comunicações acompanha (Check-in)
    pg.evaluate("tab('ck')"); pg.wait_for_timeout(300)
    pg.evaluate("S.man.ci='09:15';save()"); pg.evaluate("tab('cm')"); pg.wait_for_timeout(300)
    pg.evaluate("COMM22.resetAuto('m_transf_sem_checkin')"); pg.wait_for_timeout(300)
    pv3=pg.evaluate("document.querySelector('.cm22-open .cm22-preview')?document.querySelector('.cm22-open .cm22-preview').textContent:''")
    ok('B · mudar o Check-in no voo muda o "Detalhes do voo" da mensagem (09:15)',bool(pv3) and 'Check-in: 09:15' in pv3,(bloco(pv3) or pv3)[:120])
    ok('Sem erros de JavaScript no console',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
