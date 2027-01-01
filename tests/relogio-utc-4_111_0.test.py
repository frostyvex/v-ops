"""V-OPS 4.111.0: hora de agora em UTC e em Brasília, com segundos, no cabeçalho. O aparelho está em outro fuso de propósito.
Uso: python3 tests/relogio-utc-4_111_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,datetime
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8990'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
LE="()=>[...document.querySelectorAll('#vhoras [data-tz]')].map(e=>e.textContent)"
seg=lambda t:sum(int(x)*k for x,k in zip(t.split(':'),(3600,60,1)))
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    for nome,w,h in (('celular',360,740),('tablet',936,700),('computador',1366,900)):
      cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',timezone_id='Asia/Tokyo',device_scale_factor=2)
      p=cx.new_page(); p.on('pageerror',lambda x:errs.append(str(x))); p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(700)
      p.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated');nav('dash')}"); p.wait_for_timeout(300)
      u,br=p.evaluate(LE); n=datetime.datetime.now(datetime.timezone.utc); ag=n.hour*3600+n.minute*60+n.second
      ok(nome+': UTC certo, com segundos',len(u)==8 and (ag-seg(u))%86400<=2,u)
      ok(nome+': Brasília é UTC menos 3, mesmo com o aparelho em outro fuso',(seg(u)-seg(br))%86400==10800,[u,br])
      p.evaluate("()=>{window.no=document.querySelector('#vhoras [data-tz]')}"); p.wait_for_timeout(2100)
      ok(nome+': anda sozinho sem redesenhar a tela',p.evaluate("()=>window.no.isConnected&&window.no.textContent")!=u)
      ok(nome+': cabe na largura',p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth"))
      ok(nome+': lado a lado',p.evaluate("()=>{const [a,b]=[...document.querySelectorAll('#vhoras [data-tz]')].map(e=>e.getBoundingClientRect());return Math.abs(a.top-b.top)<1&&b.left>a.right}"))
      if FOTOS: p.screenshot(path=f'{FOTOS}/{nome}.png')
      cx.close()
    ok('sem erro na página',not errs,errs); b.close()
finally: srv.terminate()
sys.exit(0 if all(res) else 1)
