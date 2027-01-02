"""V-OPS 4.53.0 no navegador: cartão do Offvoos diz se o link está certo ou falhando e avisa o administrador. Script de mentira.
Uso: python3 tests/offvoos-situacao-4_53_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8947'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
NUVEM="""m=>{VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:(c,cb)=>{setTimeout(()=>cb({}),5);return()=>{}},setDocHora:async()=>{}});VOPSCloud.core.onSignedIn({uid:'u1',displayName:'Geralt de Rívia',email:m})}"""
LINK='https://script.google.com/macros/s/'+'o'*30+'/exec?k='; AGORA=1799067600000  # 04/01/2027, 10h em Brasília
res=[]; modo=['ok']; n=[0]
def ok(t,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),t,'' if c else d)
def rota(r):
    u=r.request.url
    if 'script.google.com' in u:
        n[0]+=1; H={'Access-Control-Allow-Origin':'*'}
        if modo[0]=='cai': return r.fulfill(status=404,headers=H,body='<html>')
        j={'ok':False,'err':'link'} if 'k='+'a'*32 not in u else {'ok':True,'dados':{'ts':AGORA-300000,'voos':[]},'erro':''}
        if modo[0]=='macae' and 'b=macae' in u: j={'ok':True,'dados':{'ts':AGORA-3600000,'voos':[]},'erro':'O Offvoos respondeu 403.'}
        r.fulfill(status=200,headers=H,body=json.dumps(j))
    elif '//localhost' in u: r.continue_()
    else: r.abort()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(mail):
        cx=b.new_context(viewport={'width':1100,'height':760},service_workers='block',device_scale_factor=2 if FOTOS else 1); cx.route('**/*',rota); cx.add_init_script(f"const D0=Date.now(),N=Date.now.bind(Date);window.PULA=0;Date.now=()=>{AGORA}+N()-D0+PULA")
        pg=cx.new_page(); pg.set_default_timeout(5000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700)
        pg.evaluate("document.getElementById('vops-splash')?.remove()"); pg.evaluate(NUVEM,mail); pg.wait_for_timeout(400); pg.evaluate("nav('cfg')"); pg.wait_for_timeout(500); return pg
    pg=abre('frostyvex@gmail.com'); S=pg.locator('#ofv-sit'); foto=lambda k: FOTOS and (pg.evaluate("document.getElementById('vops-ofv').scrollIntoView({block:'center'})"),pg.wait_for_timeout(300),pg.locator('#vops-ofv .cd').screenshot(path=f'{FOTOS}/{k}.png'))
    ok('sem link, diz que está desligado','Sem link nesta conta' in S.inner_text(),S.inner_text()); foto('1-sem-link')
    def salva(k): pg.fill('#ofv-link',LINK+k); pg.locator('button[onclick="VOPSDashboard.salvarLink()"]').first.click(); pg.wait_for_timeout(500)
    salva('b'*32); ok('chave errada: falhando, com o que fazer','falhando' in S.inner_text() and 'minhaChave' in S.inner_text(),S.inner_text()); foto('2-falhando')
    salva('a'*32); ok('link certo','Link certo ✓' in S.inner_text() and 'às 09:55' in S.inner_text(),S.inner_text()); foto('3-certo')
    salvo=lambda: pg.evaluate("localStorage.getItem('vops_offvoos_link')"); ST=lambda: pg.locator('#ofv-st').inner_text(); U=LINK.split('?')[0]
    def dois(u,k): pg.evaluate("localStorage.setItem('vops_offvoos_link','')"); pg.fill('#ofv-link',u); pg.fill('#ofv-chave',k); pg.locator('button[onclick="VOPSDashboard.salvarLink()"]').first.click(); pg.wait_for_timeout(500)
    dois(U,''); ok('só o URL: pede a chave',"Falta a chave" in ST() and not salvo(),ST()); dois(U[:-4]+'dev','a'*32); ok('URL de teste é recusado','/exec' in ST() and not salvo(),ST())
    dois(U,'a'*32); ok('URL e chave em campos separados',salvo()==LINK+'a'*32 and 'Link certo ✓' in S.inner_text(),S.inner_text()); foto('4-dois-campos')
    modo[0]='macae'; pg.evaluate("nav('inicio');nav('cfg')"); pg.wait_for_timeout(500); ok('ao abrir confere sozinho e aponta o aeroporto','com falhas' in S.inner_text() and 'Macaé: O Offvoos respondeu 403' in S.inner_text(),S.inner_text())
    modo[0]='cai'; pg.evaluate("nav('inicio')"); passo="async()=>{PULA+=601000;return VOPSDashboard.vigia()}"
    ok('primeira falha ainda não avisa',pg.evaluate(passo)==False); ok('segunda falha seguida avisa o administrador',pg.evaluate(passo)==True and 'Offvoos automático falhando' in pg.locator('body').inner_text()); ok('mesmo motivo não repete no dia',pg.evaluate(passo)==False)
    a=n[0]; ok('menos de 10 min: não consulta de novo',pg.evaluate('VOPSDashboard.vigia()')==False and n[0]==a)
    pg=abre('jinx@zaun.test'); ok('sem link e sem ser administrador, o cartão não aparece',pg.locator('#ofv-sit').count()==0)
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
