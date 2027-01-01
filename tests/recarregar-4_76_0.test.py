"""V-OPS 4.76.0: botão Recarregar ao lado do nome. Servidor com cache de 10 min, como o GitHub Pages; dados fictícios.
Uso: python3 tests/recarregar-4_76_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,threading,functools,re
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=int(sys.argv[2]) if len(sys.argv)>2 else 8985; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
V=re.search(r"'([\d.]+)'",open(ROOT+'/versao.js').read())[1]; NOVA='99.0.0'; est={'nova':False,'fora':False}
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_HEAD(self): self.do_GET()
    def do_GET(self):
        if est['fora']: self.close_connection=True; self.connection.close(); return
        f=self.path.split('?')[0].lstrip('/') or 'index.html'
        try: d=open(ROOT+'/'+f,'rb').read()
        except OSError: self.send_error(404); return
        if est['nova'] and f in('index.html','versao.js','sw.js'): d=d.replace(V.encode(),NOVA.encode())
        if est['nova'] and f=='preposto.js': d+=b'\n;window.MODULO_NOVO=1;'
        self.send_response(200); self.send_header('Content-Type',self.guess_type(f)); self.send_header('Cache-Control','max-age=600'); self.send_header('Content-Length',str(len(d))); self.end_headers()
        if self.command=='GET': self.wfile.write(d)
srv=ThreadingHTTPServer(('localhost',PORT),H); srv.handle_error=lambda *a:None; threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
LIMPA="()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated')}"
VOO="""()=>{const man={ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}};
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:'01/01/2027',etd:'23:30',unit:'MV27',atend:'900001',cia:'Omni',prefix:'PR-JJK'},ida:[{n:'Jinx de Zaun',e:'MODEC'}],ret:[],man,cars:[],fin:0,ok:true,tab:'st'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'2027-01-01',a:'900001',h:'23:30',f:0,z:0}]))}"""
def toca(pg):
    with pg.expect_navigation(wait_until='load',timeout=20000): pg.click('#vrec')
    pg.wait_for_timeout(300)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,Hh,t in [(412,915,''),(360,740,'d'),(820,1180,''),(1366,768,'d')]:
      pg=b.new_context(viewport={'width':W,'height':Hh},service_workers='block',device_scale_factor=2).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/'); pg.evaluate("t=>localStorage.setItem('loc6t',t)",t); pg.reload(); pg.evaluate(LIMPA); pg.wait_for_timeout(200)
      # conta conectada: chips da nuvem e da pessoa ocupam lugar no cabeçalho
      pg.evaluate("()=>{const s=document.getElementById('vops-sync');s.hidden=false;s.innerHTML='<i></i><span>Sincronizado</span>';const u=document.getElementById('vops-user');u.hidden=false;u.innerHTML='<button class=\"uchip\"><span class=\"un\">Geralt</span><span class=\"uf\">G</span></button>'}")
      r=pg.evaluate("()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),a=q('#vrec'),m=q('#top .brand'),s=q('#vbell');return{w:a.width,h:a.height,x:a.left,y:a.top+a.height/2,mr:m.right,my:m.top+m.height/2,sy:s.top+s.height/2,hd:document.getElementById('top').offsetHeight,lat:document.documentElement.scrollWidth<=innerWidth+1}}")
      ok(f'[{W}] botão de 40px ou mais, sem rolagem lateral',r['w']>=40 and r['h']>=40 and r['lat'],r)
      if W<768: ok(f'[{W}] colado no nome, mesma linha do sininho, cabeçalho até 138px',0<=r['x']-r['mr']<=12 and abs(r['y']-r['my'])<4 and abs(r['y']-r['sy'])<4 and r['hd']<=138,r)
      if FOTOS: pg.screenshot(path=f'{FOTOS}/cabecalho-{W}.png',clip={'x':0,'y':0,'width':W,'height':min(Hh,420)})
      pg.context.close()
    cx=b.new_context(viewport={'width':412,'height':915}); pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/'); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.evaluate(VOO); pg.reload(); pg.evaluate(LIMPA)
    ok('outros módulos podem chamar vopsRecarregar',pg.evaluate("window.vopsRecarregar===recarregar"))
    ok('o app já está atendido pelo service worker',pg.evaluate("!!navigator.serviceWorker.controller"))
    toca(pg); ok('sem versão nova, diz que está em dia',f'mais nova: {V}' in pg.inner_text('#toast'),pg.inner_text('#toast')); ok('volta sem a abertura',pg.locator('#vops-splash').count()==0)
    pg.evaluate(LIMPA); pg.evaluate("nav('novo')"); pg.fill('#mt','Manifesto de Kaer Morhen'); toca(pg)
    ok('texto colado no Novo voo continua',pg.input_value('#mt')=='Manifesto de Kaer Morhen')
    for v in ['dash','prox','cfg','voos']:
      pg.evaluate(LIMPA); pg.evaluate("v=>nav(v)",v); pg.wait_for_timeout(150); a=pg.evaluate("document.querySelector('.bi.cur,.ni.cur').dataset.n+document.querySelector('#app').innerText.slice(0,15)"); toca(pg); pg.evaluate(LIMPA)
      ok('volta para a mesma tela: '+v,pg.evaluate("document.querySelector('.bi.cur,.ni.cur').dataset.n+document.querySelector('#app').innerText.slice(0,15)")==a,[a,pg.evaluate("document.querySelector('#app').innerText.slice(0,40)")])
    pg.evaluate(LIMPA); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(400)
    est['nova']=True; toca(pg)
    ok('pega a versão nova num toque só',pg.evaluate("VOPS_VERSAO")==NOVA and NOVA in pg.inner_text('#toast'),pg.evaluate("VOPS_VERSAO"))
    ok('módulo sem número no endereço também vem novo',pg.evaluate("window.MODULO_NOVO")==1)
    ok('voo aberto continua aberto na mesma aba',pg.evaluate("ID+S.tab+S.ida[0].n")=='astJinx de Zaun')
    ok('nada fica guardado depois de voltar',pg.evaluate("sessionStorage.getItem('vops_volta')") is None)
    pg.evaluate(LIMPA); pg.evaluate("window.MARCA=1"); est['fora']=True; pg.click('#vrec'); pg.wait_for_function("/Sem internet/.test(document.getElementById('toast').textContent)",timeout=17000)
    ok('sem internet: avisa, não recarrega e o botão volta',pg.evaluate("MARCA===1&&!document.getElementById('vrec').classList.contains('is-loading')"))
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.shutdown()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
