"""Scripts que se atualizam sozinhos, com Firefox e Tampermonkey de verdade. Os três endereços reais são imitados nesta máquina: nada sai para a internet.
Uso: MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 tests/manual/firefox-script-sozinho.py <pasta-do-app> <firefox> <geckodriver> <tampermonkey.xpi> [porta]
Requer: pip install selenium; openssl"""
import sys,os,re,ssl,json,time,shutil,socket,threading,subprocess,tempfile,mimetypes
from urllib.parse import unquote
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
RAIZ,FF,GD,XPI=sys.argv[1:5]; PORTA=int(sys.argv[5]) if len(sys.argv)>5 else 8899
TMP=tempfile.mkdtemp(); APP=TMP+'/app'; shutil.copytree(RAIZ,APP,ignore=shutil.ignore_patterns('.git','tests','docs','assets'))
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=teste','-addext','subjectAltName=DNS:frostyvex.github.io,DNS:modec.sharepoint.com,DNS:transporteaereo.petrobras.com.br','-keyout',TMP+'/k','-out',TMP+'/c'],check=True,stderr=subprocess.DEVNULL)
ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain(TMP+'/c',TMP+'/k')
CSP="default-src 'none'; script-src 'nonce-abc' 'strict-dynamic'; style-src 'unsafe-inline'; object-src 'none'"
FORM='<!doctype html><title>Novo item</title><p>formulário de teste'
PETRO='<!doctype html><title>Painel</title><button class="btn-takeoff-land-primary">Partidas</button><table><tr><td data-header="Horário">10:00</td><td data-header="Voo">1</td></tr></table>'
fora=[False]
def atende(c):
  try:
    h=c.recv(4096).decode(); alvo=h.split()[1]; host=alvo.split(':')[0]
    if host not in('frostyvex.github.io','modec.sharepoint.com','transporteaereo.petrobras.com.br'): c.sendall(b'HTTP/1.1 403 x\r\n\r\n'); return c.close()
    c.sendall(b'HTTP/1.1 200 ok\r\n\r\n'); s=ctx.wrap_socket(c,server_side=True); q=b''
    while b'\r\n\r\n' not in q:
      p=s.recv(8192)
      if not p: return
      q+=p
    cam=unquote(q.split()[1].decode().split('?')[0]); st,tp,b,x='200 ok','text/html; charset=utf-8',b'',''
    if host!='frostyvex.github.io': b=(FORM if 'modec' in host else PETRO).encode(); x='Content-Security-Policy: '+CSP+'\r\n'
    else:
      f=APP+'/'+cam.removeprefix('/v-ops/'); f+='index.html' if f.endswith('/') else ''
      if fora[0] and '.user.js' in f or not os.path.isfile(f): st='404 x'
      else: b=open(f,'rb').read(); tp=mimetypes.guess_type(f)[0] or 'text/plain'
    s.sendall(f'HTTP/1.1 {st}\r\nContent-Type: {tp}\r\nContent-Length: {len(b)}\r\n{x}Connection: close\r\n\r\n'.encode()+b); s.close()
  except Exception: pass
L=socket.create_server(('127.0.0.1',PORTA),backlog=64)
def roda():
  while True:
    try: c=L.accept()[0]
    except OSError: return
    threading.Thread(target=atende,args=(c,),daemon=True).start()
threading.Thread(target=roda,daemon=True).start()
V,P=('vops-assistant.user.js','vops-painel-petrobras.user.js'); ORIG={f:open(f'{RAIZ}/assistant/{f}',encoding='utf8').read() for f in(V,P)}
atual={f:re.search(r'@version\s+([\d.]+)',ORIG[f])[1] for f in ORIG}
def publica(f,v,muda=lambda s:s): open(f'{APP}/assistant/{f}','w',encoding='utf8').write(muda(ORIG[f].replace(atual[f],v)))
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d,flush=True)
o=Options(); o.add_argument('-headless'); o.binary_location=FF; o.accept_insecure_certs=True
for k,v in(('network.proxy.type',1),('network.proxy.ssl','127.0.0.1'),('network.proxy.ssl_port',PORTA),('network.proxy.http','127.0.0.1'),('network.proxy.http_port',PORTA)): o.set_preference(k,v)
d=webdriver.Firefox(options=o,service=Service(GD)); SITE='https://frostyvex.github.io/v-ops/'
FM='https://modec.sharepoint.com/teams/TT-Jacarepagu-MV23/Lists/Status%20de%20Voos/NewForm.aspx'; PB='https://transporteaereo.petrobras.com.br/'
def abre(u,t=3): d.get(u); time.sleep(t)
NO="return document.documentElement.getAttribute('data-nucleo-%s')"; PRONTO="return JSON.parse(document.getElementById('vops-assistant-bridge-v1').getAttribute('data-vops-userscript-ready')).version"
TELA="return [...document.querySelectorAll('*')].map(e=>e.shadowRoot?e.shadowRoot.textContent:'').join(' ')"
PET="return document.getElementById('vops-painel-ptbr').getAttribute('data-script')"
js=lambda s:d.execute_script(s)
renova=lambda n,v:d.execute_async_script("const f=arguments[2];VOPSInstalar.renova(arguments[0],arguments[1]).then(f)",n,v)
try:
  d.set_script_timeout(20); d.install_addon(XPI); time.sleep(5); casa=d.current_window_handle; abre(SITE)
  for f in(V,P):
    js(f"VOPSInstalar.abrir('assistant/{f}')"); time.sleep(3)
    for h in d.window_handles:
      d.switch_to.window(h)
      if 'ask.html' in d.current_url: js("[...document.querySelectorAll('input[type=button],button')].find(b=>/^(install|instalar)/i.test(b.value||b.innerText)).click()"); break
    time.sleep(2); d.switch_to.window(casa)
  for h in d.window_handles:
    if h!=casa: d.switch_to.window(h); d.close()
  d.switch_to.window(casa); abre(SITE)
  ok('instalados, na versão do arquivo',(js(NO%'vdrops'),js(NO%'petrobras'),js(PRONTO),js(PET))==(atual[V],atual[P],atual[V],atual[P]),[js(NO%'vdrops'),js(PRONTO),js(PET)])
  publica(V,'0.9.1'); publica(P,'1.9.1'); abre(SITE)
  ok('abriu o V-OPS: os dois já na versão nova',(js(NO%'vdrops'),js(NO%'petrobras'),js(PRONTO),js(PET))==('0.9.1','1.9.1','0.9.1','1.9.1'),[js(NO%'vdrops'),js(PRONTO),js(PET)])
  publica(V,'0.9.2'); ok('saiu outra com o V-OPS aberto: pega sem recarregar',renova('vdrops','0.9.2') and js(NO%'vdrops')=='0.9.2')
  ok('nenhuma aba do Tampermonkey abriu',len(d.window_handles)==1)
  abre(FM); ok('formulário do Teams com regra de segurança fechada: roda a nova','V-OPS 0.9.2' in js(TELA),js(TELA)[-300:])
  abre(PB); ok('painel da Petrobras: botão aparece',js("return !!document.getElementById('vops-painel-botao')"))
  abre(SITE); publica(V,'0.9.3',lambda s:s.replace("const STORE_KEY","const const STORE_KEY")); ok('versão quebrada é recusada',not renova('vdrops','0.9.3') and js(NO%'vdrops')=='0.9.2',js(NO%'vdrops'))
  publica(V,'0.9.4',lambda s:s.replace('CASCA = 1;','CASCA = 2;')); abre(SITE); ok('casca nova não entra sozinha',js(NO%'vdrops')=='0.9.2',js(NO%'vdrops'))
  fora[0]=True; abre(SITE); ok('sem conseguir baixar, segue com a guardada',js(PRONTO)=='0.9.2')
  abre(FM); ok('e o formulário também','V-OPS 0.9.2' in js(TELA))
finally: d.quit(); L.close(); shutil.rmtree(TMP)
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
