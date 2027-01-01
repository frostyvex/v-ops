"""V-OPS 4.47.1: PC, "Abrir com > V-OPS" (file_handlers). Simula a entrega do arquivo (launchQueue); o menu do sistema só dá para testar à mão.
Uso: python3 tests/abrir-com-4_47_1.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time; ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9480'
from playwright.sync_api import sync_playwright
import _apoio
s=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=-3,stderr=-3); time.sleep(1)
src=open(ROOT+'/tests/compartilhar-pdf-4_47_0.test.py').read(); a=src.index('def pdf('); ns={}; exec(src[a:src.index('ALVO=')],ns)
import base64; B=base64.b64encode(ns['pdf']('FLIGHT MANIFEST\nPassengers Ciri de Cintra, Triss Merigold')).decode()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script("Object.defineProperty(window,'launchQueue',{value:{setConsumer(f){setTimeout(()=>f({files:[{getFile:async()=>new File([Uint8Array.from(atob('%s'),c=>c.charCodeAt(0))],'m.pdf',{type:'application/pdf'})}]}),50)}}})"%B)
    pg.goto('http://localhost:'+PORT+'/?compartilhado=abrir'); pg.wait_for_function("document.querySelector('#mt')?.value",timeout=8000); r=[('texto no campo 1','Ciri de Cintra' in pg.evaluate("document.querySelector('#mt').value")),('endereço limpo','compartilhado' not in pg.url),('sem erro',not er)]
    for n,c in r: print('OK   ' if c else 'FALHA',n)
finally: s.terminate()
sys.exit(0 if all(c for _,c in r) else 1)
