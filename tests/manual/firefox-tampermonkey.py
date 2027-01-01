"""V-OPS 4.86.0: atualizar script com Firefox e Tampermonkey de verdade, acordado e adormecido. Fica fora da suíte: precisa baixar os dois e o geckodriver.
Uso: MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 tests/manual/firefox-tampermonkey.py <pasta-do-app> <firefox> <geckodriver> <tampermonkey.xpi> [porta] [pasta-das-fotos]
Requer: pip install selenium"""
import sys,subprocess,time
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
ROOT,FF,GD,XPI=sys.argv[1:5]; PORT=sys.argv[5] if len(sys.argv)>5 else '8890'; FOTOS=sys.argv[6] if len(sys.argv)>6 else ''
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
o=Options(); o.add_argument('-headless'); o.binary_location=FF
o.set_preference('network.proxy.type',0); o.set_preference('network.proxy.allow_hijacking_localhost',False)
d=webdriver.Firefox(options=o,service=Service(GD))
ABAS="return [...Services.wm.getEnumerator('navigator:browser')].flatMap(w=>w.gBrowser.tabs.map(t=>t.linkedBrowser.currentURI.spec+(t.selected?' *':'')))"
DORME="const cb=arguments[0];WebExtensionPolicy.getByID('firefox@tampermonkey.net').extension.terminateBackground({ignoreDevToolsAttached:true,disableResetIdleForTest:true}).then(()=>cb(),()=>cb())"
LIMPA="['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated');document.documentElement.removeAttribute('data-vops-gate')"
LINK="const a=document.createElement('a');a.href='assistant/%s.user.js';a.target='_blank';a.rel='noopener';a.textContent='x';document.body.appendChild(a);a.click();a.remove()"
AV="const e=document.getElementById('vops-instalar');return e&&e.open?e.innerText:''"
def chrome(js,a=False):
  with d.context('chrome'): return d.execute_async_script(js) if a else d.execute_script(js)
try:
  d.install_addon(XPI); time.sleep(5); casa=d.current_window_handle; url=f'http://localhost:{PORT}/index.html'
  for nome,js,dorme,app in (('link, acordado',LINK%'vops-assistant',0,0),('link, adormecido',LINK%'vops-assistant',1,0),('Petrobras, adormecido',LINK%'vops-painel-petrobras',1,0),('por código, adormecido',"VOPSInstalar.abrir('assistant/vops-assistant.user.js')",1,0),('pelo ícone, adormecido',LINK%'vops-assistant',1,1)):
    d.get(url); time.sleep(3); d.execute_script(LIMPA)
    if app: d.execute_script("const m=window.matchMedia.bind(window);window.matchMedia=q=>/standalone/.test(q)?{matches:true}:m(q)")
    if dorme: chrome(DORME,True)
    d.execute_script(js); time.sleep(4); t=chrome(ABAS)
    ok(nome+': abre a tela do Tampermonkey, em primeiro lugar',sum('/ask.html' in x for x in t)==1 and any('/ask.html' in x and x.endswith('*') for x in t),t)
    ok(nome+': nenhuma aba mostra o código',not any('.user.js' in x for x in t),t)
    ok(nome+': o V-OPS continua no endereço dele',d.current_url==url,d.current_url)
    av=d.execute_script(AV); ok(nome+(': explica onde está a tela' if app else ': sem aviso à toa'),('pelo ícone dele' in av)==bool(app) and bool(av)==bool(app),av)
    for h in d.window_handles:
      if h!=casa: d.switch_to.window(h); d.close()
    d.switch_to.window(casa)
    if app and FOTOS: d.set_window_size(820,900); time.sleep(1); d.save_screenshot(FOTOS+'/pelo-icone.png')
finally: d.quit(); srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
