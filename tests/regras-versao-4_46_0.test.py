"""V-OPS 4.46.0: Configurações mostra, só para administrador, se as regras publicadas no Firebase estão em dia. Nuvem de mentira.
Uso: python3 tests/regras-versao-4_46_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,re
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8946'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
TXT=open(ROOT+'/firestore.rules',encoding='utf8').read(); V=re.search(r'REGRAS (\S+)',TXT).group(1)
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
NUVEM="""m=>{VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:(c,cb)=>{setTimeout(()=>cb({}),5);return()=>{}},setDocHora:async()=>{}});VOPSCloud.core.onSignedIn({uid:'u1',displayName:'Geralt de Rívia',email:m})}"""
res=[]; st=[403]; urls=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def rota(r):
    u=r.request.url
    if 'firestore.googleapis.com' in u and '/regras/' in u: urls.append(u); r.fulfill(status=st[0],headers={'Access-Control-Allow-Origin':'*'},body='{}')
    elif '//localhost' in u: r.continue_()
    else: r.abort()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(mail):
        cx=b.new_context(viewport={'width':1100,'height':760},service_workers='block',device_scale_factor=2 if FOTOS else 1,permissions=['clipboard-read','clipboard-write']); cx.route('**/*',rota)
        pg=cx.new_page(); pg.set_default_timeout(5000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700)
        pg.evaluate("document.getElementById('vops-splash')?.remove()"); pg.evaluate(NUVEM,mail); pg.wait_for_timeout(400); pg.evaluate("nav('cfg')"); pg.wait_for_timeout(600); return pg
    pg=abre('frostyvex@gmail.com'); T=pg.locator('#vops-regras-cfg')
    ok('regras antigas: avisa qual falta','falta publicar a '+V in T.inner_text(),T.inner_text()[:200]); ok('pergunta pela versão do repositório',urls and urls[0].endswith('/regras/'+V),urls)
    ok('fica no bloco Administração',pg.evaluate("!!document.getElementById('vops-regras-cfg').closest('#cfg-adm')"))
    if FOTOS: pg.screenshot(path=FOTOS+'/1-falta-publicar.png')
    T.get_by_text('Copiar regras').click(); pg.wait_for_timeout(200); ok('copia o arquivo inteiro',pg.evaluate('navigator.clipboard.readText()').replace('\r','')==TXT)
    st[0]=404; T.get_by_text('Conferir de novo').click(); pg.wait_for_timeout(400); ok('regras novas: mostra a versão em dia',V+' ✓' in T.inner_text())
    if FOTOS: T.scroll_into_view_if_needed(); pg.evaluate('scrollBy(0,200)'); pg.wait_for_timeout(200); pg.screenshot(path=FOTOS+'/2-em-dia.png')
    pg.evaluate("nav('contas')"); pg.wait_for_timeout(200); ok('saiu da tela Contas','Regras do Firebase' not in pg.locator('#ct-tela').inner_text()); pg.evaluate("nav('cfg')")
    st[0]=500; pg.evaluate('VOPSContas.confereRegras(true)'); pg.wait_for_timeout(400); ok('falha de rede não vira "falta publicar"','Não consegui conferir' in T.inner_text())
    # 4.118.0: em dia fica guardado; com o limite do Firebase estourado, não pergunta à toa
    st[0]=404; pg.evaluate('VOPSContas.confereRegras(true)'); pg.wait_for_timeout(300); ok('em dia fica guardado no aparelho',V in (pg.evaluate("localStorage.getItem('vops_regras_ok')") or ''))
    st[0]=429; pg.evaluate('VOPSContas.confereRegras(true)'); pg.wait_for_timeout(300); ok('429: nuvem em pausa e o cartão explica',pg.evaluate('!!VOPSCloud.cota()') and 'Confiro quando o limite' in T.inner_text(),T.inner_text())
    n=len(urls); pg.evaluate('VOPSContas.confereRegras()'); pg.wait_for_timeout(300); ok('em pausa não pergunta de novo',len(urls)==n)
    n=len(urls); pg=abre('jinx@zaun.test'); ok('quem não é administrador não vê nem consulta','Regras do Firebase' not in pg.locator('body').inner_text() and len(urls)==n)
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
