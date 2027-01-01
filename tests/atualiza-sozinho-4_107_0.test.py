"""V-OPS 4.107.0: aba em versão velha recarrega quando a nova chega ao navegador; a nova se atualiza sozinha quando ninguém usa. Nada salvo se perde.
Uso: python3 tests/atualiza-sozinho-4_107_0.test.py <pasta-do-app> [porta] [pasta-de-uma-versao-antiga-de-verdade]"""
import sys,threading,re
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=int(sys.argv[2]) if len(sys.argv)>2 else 11990; REAL=sys.argv[3] if len(sys.argv)>3 else ''
V=re.search(r"'([\d.]+)'",open(ROOT+'/versao.js').read())[1]; est={'v':'velha'}
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_HEAD(self): self.do_GET()
    def do_GET(self):
        f=self.path.split('?')[0].lstrip('/') or 'index.html'; velha=est['v']=='velha'
        try: d=open((REAL if velha and REAL else ROOT)+'/'+f,'rb').read()
        except OSError: self.send_error(404); return
        if f in('index.html','versao.js','sw.js'):
            if velha and not REAL: d=d.replace(V.encode(),b'4.50.0').replace(b'e.data.vopsVersao',b'0')
            if est['v']=='futura': d=d.replace(V.encode(),b'99.0.0')
        self.send_response(200); self.send_header('Content-Type',self.guess_type(f)); self.send_header('Cache-Control','max-age=600'); self.send_header('Content-Length',str(len(d))); self.end_headers()
        if self.command=='GET': self.wfile.write(d)
srv=ThreadingHTTPServer(('localhost',PORT),H); srv.handle_error=lambda *a:None; threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
ver=lambda p: p.evaluate("window.VOPS_VERSAO")
LIMPA="()=>{['vops-splash','vops-preposto-gate','vops-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});document.documentElement.removeAttribute('data-vops-gate')}"
with sync_playwright() as pw:
    b=pw.chromium.launch(); cx=b.new_context(); A=cx.new_page(); U=f'http://localhost:{PORT}/'
    A.goto(U); A.evaluate("navigator.serviceWorker.ready.then(()=>1)"); A.wait_for_timeout(1200)
    A.evaluate("()=>{localStorage.setItem('loc6_a',JSON.stringify({m:{unit:'MV27',date:'01/01/2027'},ida:[{n:'Jinx de Zaun'}],ret:[]}));localStorage.setItem('loc6u_u_q',JSON.stringify([{id:'a',op:'set',upd:1,v:1}]));window.MARCA=1}"); va=ver(A)
    G="()=>[localStorage.getItem('loc6_a'),localStorage.getItem('loc6u_u_q')].join()"; antes=A.evaluate(G)
    est['v']='nova'; B=cx.new_page(); B.goto(U); B.evaluate("window.MARCA=1"); B.wait_for_timeout(20000)
    ok(f'a aba velha ({va}) recarregou sozinha na versão nova',ver(A)==V and not A.evaluate("window.MARCA"),ver(A))
    ok('a aba nova não recarregou',ver(B)==V and B.evaluate("window.MARCA")==1)
    ok('voo salvo e fila de envio intactos',A.evaluate(G)==antes,A.evaluate(G)); A.close(); B.close()
    # daqui para a frente: sozinha, só quando ninguém usa
    C=cx.new_page(); C.clock.install(); C.goto(U); C.clock.run_for(3000); C.evaluate(LIMPA); est['v']='futura'
    def passa(s,mexe=False):
        for _ in range(s//30):
            if mexe: C.evaluate("document.dispatchEvent(new Event('pointerdown'))")
            C.clock.run_for(30000); C.wait_for_timeout(60)
    passa(660,True); C.wait_for_timeout(500); ok('usando o app, não recarrega',ver(C)==V)
    C.evaluate("()=>{const d=document.createElement('div');d.id='v-drops-modal';d.textContent='Ult do Yasuo';document.body.appendChild(d)}"); passa(240); ok('com janela aberta, não recarrega',ver(C)==V)
    C.evaluate("document.getElementById('v-drops-modal').remove()")
    try: passa(30)
    except Exception: pass   # recarregou no meio da espera
    try: C.wait_for_function("window.VOPS_VERSAO==='99.0.0'",timeout=8000,polling=200)
    except Exception: pass
    C.wait_for_timeout(300); ok('parado 3 min, atualiza sozinho',ver(C)=='99.0.0',ver(C)); ok('e a fila continua lá',C.evaluate(G)==antes)
    b.close()
srv.shutdown(); print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
