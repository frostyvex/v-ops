"""V-OPS 4.127.0 no navegador: links "Ver no radar" no Dashboard e no Status do Voo. Voos fictícios.
Uso: python3 tests/radar-4_127_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9180'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
URLS=['https://www.flightradar24.com/data/aircraft/pr-jjk','https://www.flightaware.com/live/flight/PRJJK']
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1366,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}")
      voo="(n,h,p)=>({num:n,etd:h,dep:'',prefix:p,model:'AW139',cia:'Omni',unit:'MV32',sit:'previsto',dests:[{c:'FPAB',n:'FPSO Almirante Barroso'}]})"
      pg.evaluate("()=>{const V="+voo+",d=VOPSProgramacao.iso(new Date());VOPSProgramacao.gravar('SBMI',d,{ts:Date.now(),flights:[V('900000001','23:50','PR-JJK'),V('900000002','23:55','')]});VOPSAero.escolher('SBMI');nav('dash')}"); pg.wait_for_timeout(400)
      L=lambda s:pg.locator(s+' .radar a'); url=lambda s:L(s).evaluate_all('a=>a.map(x=>x.href)')
      pg.locator('.fl[data-vod=sel]',has_text='23:50').first.click(); pg.wait_for_timeout(200)
      ok(nome+': Dashboard mostra os dois links da aeronave',url('.card.sel')==URLS,url('.card.sel'))
      ok(nome+': abre em outra aba, sem passar referência',L('.card.sel').evaluate_all("a=>a.every(x=>x.target=='_blank'&&x.rel=='noopener noreferrer')"))
      ok(nome+': alvo de toque de 40px ou mais',L('.card.sel').evaluate_all('a=>a.every(x=>x.getBoundingClientRect().height>=40)'))
      if IMG: pg.wait_for_timeout(4000); pg.locator('.card.sel').scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-dashboard.png')
      pg.locator('.fl[data-vod=sel]',has_text='23:55').first.click(); pg.wait_for_timeout(200); ok(nome+': voo sem prefixo não mostra link',L('.card.sel').count()==0)
      pg.evaluate("()=>{const d=VOPSProgramacao.iso(new Date()),id=progAssumir({num:'900000001',etd:'23:50',prefix:'PR-JJK',cia:'Omni',unit:'MV32',dests:[{c:'MV32',n:''}]},d,'SBMI');abrirVoo(id)}"); pg.wait_for_timeout(450); pg.evaluate("tab('st')"); pg.wait_for_timeout(200)
      ok(nome+': Status do Voo mostra os mesmos links',url('#v')==URLS,url('#v'))
      if IMG: L('#v').first.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-status.png')
      ok(nome+': nada passa da largura',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      ok(nome+': prefixo inválido não vira link',pg.evaluate("VOPSProgramacao.radar('\"><b>')+VOPSProgramacao.radar('')+VOPSProgramacao.radar('N123')")=='')
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
