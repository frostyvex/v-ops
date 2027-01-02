"""V-OPS 4.122.0: voo finalizado mostra o Status gerado sem tocar no botão e sem gravar nada. Dados fictícios.
Uso: python3 tests/status-finalizado-4_122_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '11210'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
SEED="""()=>{localStorage.setItem('loc6i',JSON.stringify([['fim',1],['aberto',0]].map(([id,fin])=>{const f={ok:true,tab:'st',ida:[],ret:[],al:[],opPlanilhaPreposto:'Geralt de Rívia',m:{unit:'MV27',date:'02/03/2025',etd:'07:30',cia:'Omni',prefix:'PR-JJK',atend:'NILFGAARD_'+id},man:{ci:'06:10',troca:'08x06',ns:{on:0,sel:[],tx:''},rt:{on:0,tx:''},ml:{on:0,tx:''}}};if(fin)f.fin=1;localStorage.setItem('loc6_'+id,JSON.stringify(f));return {id,t:'MV27',d:'2025-03-02',h:'07:30',a:f.m.atend,f:0,z:fin}})))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_context(viewport={'width':390,'height':844},timezone_id='America/Sao_Paulo',service_workers='block').new_page(); p.set_default_timeout(5000); p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(600); p.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); p.evaluate(SEED); p.evaluate('VOPSCloud.hideGate()')
    cru=lambda i:p.evaluate("i=>localStorage.getItem('loc6_'+i)",i)
    antes=cru('fim'); p.evaluate("abrirVoo('fim')"); p.wait_for_timeout(500); p.evaluate("tab('st')"); p.wait_for_timeout(400); t=p.evaluate("document.querySelector('#out').textContent")
    ok('finalizado: os três textos prontos',all(x in t for x in ['NILFGAARD_fim','Previsão para os motoristas','Previsão para o rádio']),t[:200]); ok('não marca nem grava o voo','"gen"' not in cru('fim') and p.evaluate("([a,b])=>{const f=s=>{const o=JSON.parse(s);delete o.tab;return JSON.stringify(Object.entries(o).sort())};return f(a)===f(b)}",[antes,cru('fim')]),cru('fim'))
    p.evaluate("abrirVoo('aberto')"); p.wait_for_timeout(500); p.evaluate("tab('st')"); p.wait_for_timeout(400); ok('voo aberto continua esperando o botão',p.evaluate("document.querySelector('#out').textContent")=='')
    p.locator('#app button',has_text='Gerar Status do Voo').click(); p.wait_for_timeout(300); ok('botão continua gerando e marcando','NILFGAARD_aberto' in p.evaluate("document.querySelector('#out').textContent") and '"gen":1' in cru('aberto'))
    ok('sem erros na página',not errs,errs)
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) and res else 1)
