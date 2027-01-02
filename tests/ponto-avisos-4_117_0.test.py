"""V-OPS 4.117.0 no navegador: avisos de preenchimento em Minha folha. Nuvem de mentira, dados fictícios.
Uso: python3 tests/ponto-avisos-4_117_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '11170'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
DIA=lambda e='',s='',p=(),f=0:{'e':e,'s':s,'p':[list(x) for x in p],'f':f,'o':''}
NUVEM={'ponto-2026-02':{'schema':1,'dias':{'28':DIA('12:00','22:00',[('15:00','16:00')])}},
 'ponto-2026-03':{'schema':1,'dias':{'01':DIA('06:00','15:00',[('10:00','11:00')]),'02':DIA('07:00','17:00',[('12:00','12:30')]),'03':DIA('08:00','17:00',[('12:00','13:00')]),'04':DIA('08:00'),'05':DIA(f=1),'15':DIA('08:00','17:00',[('12:00','13:00')])}}}; GRAVOU=[]
ENTRA="""()=>{VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  getMeta:async(u,n)=>JSON.parse(await bdLe(u+'/'+n)),setMeta:async()=>{},updateMeta:async(u,n,f)=>{await bdGrava(n);return f(null)},watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:()=>()=>{},watchEmpresas:cb=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:async()=>{}});
 VOPSCloud.core.onSignedIn({uid:'chefe',displayName:'',email:'frostyvex@gmail.com'})}"""
res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H,tema in [(360,780,'dark'),(1280,900,'light')]:
      t=f'[{W}] '; cx=b.new_context(viewport={'width':W,'height':H},service_workers='block',timezone_id='America/Sao_Paulo',locale='pt-BR',color_scheme=tema,device_scale_factor=2 if FOTOS else 1)
      cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort()); cx.expose_function('bdLe',lambda k:json.dumps(NUVEM.get(k.split('/')[1]))); cx.expose_function('bdGrava',lambda k:GRAVOU.append(k))
      p=cx.new_page(); p.set_default_timeout(5000); p.on('pageerror',lambda e:errs.append(str(e)))
      p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(800); p.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); p.evaluate(ENTRA); p.wait_for_timeout(700)
      def dia(d): p.evaluate("d=>VOPSPonto.abre(d)",d); p.wait_for_timeout(500); return p.inner_text('#pt-res')
      x=dia('2026-03-01'); ok(t+'descanso olha o mês anterior','Só 8h00 de descanso desde a saída do dia anterior (22:00)' in x,x)
      x=dia('2026-02-28'); ok(t+'e o mês seguinte','até a entrada do dia seguinte (06:00)' in x,x)
      x=dia('2026-03-02'); ok(t+'intervalo curto','O maior intervalo tem 30 min' in x and '9h30 trabalhadas' in x,x)
      if FOTOS: p.wait_for_timeout(2500); p.screenshot(path=f'{FOTOS}/avisos-{W}.png')
      p.fill('#pt-dia input[data-k="0-1"]','13:00'); p.wait_for_timeout(300); x=p.inner_text('#pt-res'); ok(t+'corrigiu, o aviso some','Confira' not in x and '9h00 trabalhadas' in x,x)
      p.fill('#pt-dia input[data-k="0-1"]','14:10'); p.wait_for_timeout(300); x=p.inner_text('#pt-res'); ok(t+'intervalo longo avisa na hora','2h10. O máximo é 2h' in x,x)
      ok(t+'dia certo sem aviso','Confira' not in dia('2026-03-03')); ok(t+'falta a saída','Falta a saída' in dia('2026-03-04')); ok(t+'folga sem aviso','Confira' not in dia('2026-03-05'))
      x=dia('2026-03-15'); ok(t+'dia 15 lembra da foto','Dia 15' in x and 'Confira' not in x,x)
      x=p.inner_text('#pt-mes summary'); ok(t+'mês conta os dias','3 dias para conferir' in x,x); p.click('#pt-mes summary'); ok(t+'lista marca os dias',p.locator('.pt-m button',has_text='conferir').count()==3)
      ok(t+'não passa da largura',p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
      if FOTOS: p.locator('#pt-mes').scroll_into_view_if_needed(); p.screenshot(path=f'{FOTOS}/avisos-mes-{W}.png')
    ok('sem erros na página',not errs,errs)
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) and res else 1)
