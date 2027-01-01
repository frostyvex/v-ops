"""V-OPS 4.82.0: cabeçalho em todas as larguras e página nova sem esperar o cache de 10 min. Dados fictícios.
Uso: python3 tests/cabecalho-4_82_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,threading,re
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=int(sys.argv[2]) if len(sys.argv)>2 else 8995; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
V=re.search(r"'([\d.]+)'",open(ROOT+'/versao.js').read())[1]; NOVA='99.0.0'; est={'nova':False}
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        f=self.path.split('?')[0].lstrip('/') or 'index.html'
        try: d=open(ROOT+'/'+f,'rb').read()
        except OSError: self.send_error(404); return
        if est['nova'] and f in('index.html','versao.js','sw.js'): d=d.replace(V.encode(),NOVA.encode())
        self.send_response(200); self.send_header('Content-Type',self.guess_type(f)); self.send_header('Cache-Control','max-age=600'); self.send_header('Content-Length',str(len(d))); self.end_headers(); self.wfile.write(d)
srv=ThreadingHTTPServer(('localhost',PORT),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
LIMPA="()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated')}"
CONTA="""t=>{const s=document.getElementById('vops-sync');s.hidden=!t;s.dataset.s='ok';s.innerHTML='<i class="dot"></i><span>'+t+'</span>';
 const u=document.getElementById('vops-user');u.hidden=false;u.innerHTML='<button class="uchip"><span class="av">G</span><span class="un">Geralt de Rívia</span></button>';
 const b=document.getElementById('vops-diag-count');b.hidden=false;b.textContent='58';
 const V=[...document.querySelectorAll('#top .brand,#top button,#vops-sync,#vclk,#vhoras span')].filter(e=>e.offsetWidth),R=V.map(e=>[e.id||e.className,e.getBoundingClientRect()]);let sob=[];
 R.forEach((a,i)=>R.slice(i+1).forEach(b=>{const x=Math.min(a[1].right,b[1].right)-Math.max(a[1].left,b[1].left),y=Math.min(a[1].bottom,b[1].bottom)-Math.max(a[1].top,b[1].top);if(x>1&&y>1)sob.push(a[0]+'/'+b[0])}));
 const q=i=>document.getElementById(i).getBoundingClientRect(),cab=document.getElementById('hd').getBoundingClientRect();
 return{sob,alt:document.getElementById('top').offsetHeight,lat:document.documentElement.scrollWidth<=innerWidth+1,fora:R.filter(x=>x[1].right>innerWidth||x[1].left<cab.left).map(x=>x[0]),vrec:q('vrec').width,linha:new Set(['vrec','vbell','th'].map(i=>Math.round(q(i).top+q(i).height/2))).size,pilha:q('vclk').top>=q('vops-sync').bottom-1,inteiro:[...document.querySelectorAll('#vops-sync span,#vclk,#vhoras span')].every(e=>e.scrollWidth<=e.clientWidth+1),enfeite:document.getElementById('top').innerText.includes('Operacional'),tema:document.getElementById('th').innerText.trim()}}"""
if True:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,Hh in [(360,740),(412,915),(480,960),(600,960),(700,960),(768,1024),(800,1232),(899,1232),(900,1232),(936,1440),(1099,800),(1100,800),(1366,768)]:
      pg=b.new_context(viewport={'width':W,'height':Hh},service_workers='block',device_scale_factor=2).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/'); pg.evaluate("localStorage.setItem('loc6t','d')"); pg.reload(); pg.evaluate(LIMPA)
      for t in ['Falha na sincronização','Somente neste aparelho','Sincronizado às 10:01','']:
        r=pg.evaluate(CONTA,t); ok(f'[{W}] {t or "sem conta"}: nada por cima nem fora, botões na mesma linha',not r['sob'] and not r['fora'] and r['lat'] and r['vrec']>=40 and r['linha']==1 and r['tema']=='' and r['alt']<=(138 if W<768 else 102 if W<930 else 72) and (not t or r['pilha']) and r['inteiro'] and not r['enfeite'],r)
        if 'às' in t and FOTOS and W in(412,480,936,1366): pg.screenshot(path=f'{FOTOS}/cabecalho-{W}.png',clip={'x':0,'y':0,'width':W,'height':360})
      if W>=768:
        for z in (1.2,1.4,1.6):
          pg.evaluate("z=>{zoomSet(z);fbar()}",z); r=pg.evaluate("()=>[...document.querySelectorAll('#top button')].filter(e=>e.offsetWidth&&e.getBoundingClientRect().right>document.getElementById('hd').getBoundingClientRect().right+1).map(e=>e.id)"); ok(f'[{W}] letra em {int(z*100)}%: nenhum botão sai da tela',not r,r)
      pg.context.close()
    cx=b.new_context(viewport={'width':412,'height':915}); pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/'); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.goto(f'http://localhost:{PORT}/'); pg.close()
    est['nova']=True; pg=cx.new_page(); pg.goto(f'http://localhost:{PORT}/')   # abrir de novo, não recarregar
    ok('abrir o app já traz a página nova',pg.evaluate("document.querySelector('script[src^=\"versao.js\"]').getAttribute('src')")=='versao.js?v='+NOVA)
    pg.evaluate(LIMPA); pg.evaluate("()=>{const s=document.getElementById('vops-sync');s.hidden=false;s.innerHTML='<i class=\"dot\"></i><span>Sincronizado às 10:01</span>'}"); cx.set_offline(True); pg.wait_for_timeout(200); t=pg.inner_text('#top'); ok('sem rede: só "Sem internet"','Sem internet' in t and 'Sincronizado' not in t,t)
    if FOTOS: pg.screenshot(path=FOTOS+'/sem-internet.png',clip={'x':0,'y':0,'width':412,'height':120})
    cx.set_offline(False); pg.wait_for_timeout(200); ok('a rede voltou: o aviso some','Sem internet' not in pg.inner_text('#top'))
    pg.wait_for_timeout(500); srv.shutdown(); srv.server_close(); pg.goto(f'http://localhost:{PORT}/'); ok('sem servidor, abre pela cópia guardada',pg.locator('#vrec').count()==1)
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
