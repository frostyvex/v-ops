"""V-OPS 4.47.0: PDF compartilhado de outro app abre o Novo voo já com o texto do manifesto. PDFs feitos na hora, com nomes fictícios.
O menu Compartilhar do Android não existe aqui: o teste envia o mesmo POST que o Chrome envia (share_target do manifest).
Uso: python3 tests/compartilhar-pdf-4_47_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,os,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9470'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
TXT=open(os.path.join(ROOT,'tests','manifestos','s07_FPIB_fretado_CHC_embark.txt'),encoding='utf-8').read()
ESP=json.load(open(os.path.join(ROOT,'tests','manifestos','esperado.json'),encoding='utf-8'))['s07_FPIB_fretado_CHC_embark.txt']
def pdf(txt):
    esc=lambda s:s.encode('cp1252','replace').replace(b'\\',b'\\\\').replace(b'(',b'\\(').replace(b')',b'\\)')
    body=b'BT /F1 7 Tf 30 810 Td 9 TL '+b''.join(b'('+esc(l)+b") Tj T* " for l in txt.split('\n'))+b'ET'
    objs=[b'<</Type/Catalog/Pages 2 0 R>>',b'<</Type/Pages/Kids[3 0 R]/Count 1>>',b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',b'<</Length %d>>stream\n'%len(body)+body+b'\nendstream',b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>']
    o=b'%PDF-1.4\n'; pos=[]
    for i,x in enumerate(objs): pos.append(len(o)); o+=b'%d 0 obj'%(i+1)+x+b'endobj\n'
    x=len(o); return o+b'xref\n0 6\n0000000000 65535 f \n'+b''.join(b'%010d 00000 n \n'%p for p in pos)+b'trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF'%x
ALVO=json.load(open(os.path.join(ROOT,'manifest.webmanifest'),encoding='utf-8')).get('share_target') or {}
# formulário de verdade, montado com os dados do manifest: é o mesmo envio (navegação POST) que o Chrome faz
ENVIA="""([t,nome,tipo,b64])=>{const f=document.createElement('form');f.method=t.method;f.enctype=t.enctype;f.action=new URL(t.action,document.querySelector('link[rel=manifest]').href).href;
 const i=document.createElement('input');i.type='file';i.name=t.params.files[0].name;if(b64!==null){const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],nome,{type:tipo}));i.files=d.files}else i.name='outro';f.append(i);document.body.append(f);f.submit()}"""
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    import base64
    b=pw.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2 if FOTOS else 1,permissions=['clipboard-read','clipboard-write']); pg=cx.new_page(); pg.set_default_timeout(8000); pg.on('pageerror',lambda e:errs.append(str(e)))
    U=f'http://localhost:{PORT}/'
    pg.goto(U+'index.html'); pg.evaluate("navigator.serviceWorker.ready.then(()=>new Promise(r=>{const v=()=>navigator.serviceWorker.controller?r():setTimeout(v,50);v()}))")
    ok('manifest declara o recebimento de PDF',ALVO.get('action')=='./compartilhar' and 'application/pdf' in ALVO['params']['files'][0]['accept'])
    caixa="caches.has('vops-compartilhado')"; mt="document.querySelector('#mt')?.value||''"; st="document.querySelector('#pdfst')?.textContent||''"
    voos="(JSON.parse(localStorage.getItem('loc6i'))||[]).length"
    def limpa(): pg.wait_for_timeout(700); pg.evaluate("['vops-splash','vops-gate'].forEach(i=>document.getElementById(i)?.remove());document.documentElement.removeAttribute('data-vops-gate')")   # a tela de entrar com a conta aparece um pouco depois
    def manda(nome,tipo,dados,espera):
        with pg.expect_navigation(): pg.evaluate(ENVIA,[ALVO,nome,tipo,None if dados is None else base64.b64encode(dados).decode()])
        try: pg.wait_for_function(espera)
        except Exception: pass
        limpa()
    manda('manifesto só.pdf','application/pdf',pdf(TXT),"document.querySelector('#mt')?.value")
    ok('abre o Novo voo',pg.evaluate("document.querySelector('#app h2')?.textContent")=='Novo voo')
    lido=pg.evaluate(mt); ok('campo 1 traz o texto do PDF',all(n.split()[0].lower() in lido.lower() for n in ESP['ida']+ESP['ret']),lido[:200])
    ok('avisa que o PDF foi lido','PDF lido (1 página)' in pg.evaluate(st),pg.evaluate(st))
    ok('o PDF não fica guardado',not pg.evaluate(caixa)); ok('o endereço fica limpo','compartilhado' not in pg.url,pg.url)
    ok('nenhum voo é criado antes de Ler manifesto',pg.evaluate(voos)==0)
    pg.wait_for_timeout(700)
    ok('continua no Novo voo depois de tudo carregar',pg.evaluate(mt)==lido)
    if FOTOS: pg.screenshot(path=FOTOS+'/1-pdf-compartilhado.png')
    pg.locator('#app button.p',has_text='Ler manifesto').click(); pg.wait_for_timeout(300)
    ok('Ler manifesto reconhece os passageiros',pg.evaluate("S.ida.length")==len(ESP['ida']) and pg.evaluate("S.ret.length")==len(ESP['ret']) and pg.evaluate("S.m.unit")==ESP['unidade'],pg.evaluate("[S.m.unit,S.ida.length,S.ret.length]"))
    if FOTOS: pg.evaluate("scrollTo(0,0)"); pg.screenshot(path=FOTOS+'/2-conferir.png')
    salvo=pg.evaluate("localStorage.getItem('loc6_'+ID)")
    manda('outro.pdf','application/pdf',pdf(TXT),"document.querySelector('#mt')?.value"); ok('compartilhar com um voo aberto não mexe nele',pg.evaluate("s=>Object.keys(localStorage).some(k=>/^loc6_/.test(k)&&localStorage[k]===s)",salvo) and pg.evaluate(mt)==lido)
    manda('ruim.pdf','application/pdf',b'isto nao e pdf',"/⚠/.test(document.querySelector('#pdfst')?.textContent||'')"); ok('PDF estragado: explica',"corrompido" in pg.evaluate(st),pg.evaluate(st))
    manda('','',None,"/⚠/.test(document.querySelector('#pdfst')?.textContent||'')"); ok('sem arquivo: explica','não chegou' in pg.evaluate(st),pg.evaluate(st))
    pg.evaluate("caches.open('vops-compartilhado').then(c=>c.put('./pdf-compartilhado',new Response('x')))"); pg.goto(U+'index.html?a'); pg.wait_for_timeout(500)
    ok('sobra de outra vez é apagada ao abrir o app',not pg.evaluate(caixa)); ok('abertura normal não cai no Novo voo',not pg.evaluate("!!document.querySelector('#mt')"))
    # iPhone: o atalho copia o PDF em Base64 (com quebras de linha) e abre ?compartilhado=copiado
    b64=base64.encodebytes(pdf(TXT)).decode()
    pg.evaluate("t=>navigator.clipboard.writeText(t)",b64); pg.goto(U+'?compartilhado=copiado'); pg.wait_for_selector('#pdfcolar',state='attached'); limpa()
    if FOTOS: pg.screenshot(path=FOTOS+'/3-iphone-usar-copiado.png')
    pg.click('#pdfcolar'); pg.wait_for_function("document.querySelector('#mt')?.value"); ok('iPhone: um toque lê o PDF copiado',pg.evaluate(mt)==lido); ok('iPhone: endereço limpo','compartilhado' not in pg.url)
    pg.evaluate("t=>navigator.clipboard.writeText(t)",'Jinx mandou oi'); pg.goto(U+'?compartilhado=copiado'); pg.wait_for_selector('#pdfcolar',state='attached'); limpa(); pg.click('#pdfcolar'); pg.wait_for_timeout(200); ok('iPhone: texto comum não vira PDF','não é um PDF' in pg.evaluate(st),pg.evaluate(st))
    pg.evaluate("t=>navigator.clipboard.writeText(t)",b64); pg.focus('#mt'); pg.keyboard.press('Control+V'); pg.wait_for_timeout(800); ok('colar o PDF copiado no campo 1 também lê',pg.evaluate(mt)==lido,pg.evaluate(mt)[:80])
    pg.evaluate("document.querySelector('#mt').value='';navigator.clipboard.writeText('FLIGHT MANIFEST')"); pg.focus('#mt'); pg.keyboard.press('Control+V'); pg.wait_for_timeout(100); ok('colar texto comum continua igual',pg.evaluate(mt)=='FLIGHT MANIFEST')
    srv.terminate(); srv.wait(); manda('offline.pdf','application/pdf',pdf(TXT),"document.querySelector('#mt')?.value"); ok('funciona sem internet',pg.evaluate(mt)==lido,pg.evaluate(st))
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
