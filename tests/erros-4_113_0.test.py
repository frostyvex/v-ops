"""V-OPS 4.113.0 no navegador: o erro chega com onde, passos e estado; erro cedo não se perde; administrador vê separado e é avisado. Contas fictícias.
Uso: python3 tests/erros-4_113_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json,re,os
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9420'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
NUVEM=re.search(r'NUVEM="""(.*?)"""',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'uso-4_43_0.test.py'),encoding='utf-8').read(),re.S).group(1)
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def abre(w,h,eu,uso=None,cedo=False,regra=404):
      cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',device_scale_factor=2 if FOTOS else 1); pg=cx.new_page(); pg.regras=0
      def rota(r):
        if '/regras/' in r.request.url: pg.regras+=1; return r.fulfill(status=regra,headers={'access-control-allow-origin':'*'},body='x')
        return r.continue_() if '//localhost' in r.request.url else r.abort()
      cx.route('**/*',rota); pg.on('pageerror',lambda e:errs.append(str(e)))
      if cedo: pg.add_init_script("document.addEventListener('readystatechange',()=>{if(document.readyState==='interactive')null.cedoDemais},{once:true})")
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(900); pg.evaluate("document.getElementById('vops-splash')?.remove()"); pg.evaluate(NUVEM,[eu,uso,False]); pg.wait_for_timeout(1500); return pg
    j=abre(390,844,'jinx',cedo=True)
    ok('erro de antes do diagnóstico carregar é guardado',j.evaluate("VOPSDiagnostics.getEntries().some(e=>/cedoDemais/.test(e.message))"),j.evaluate("VOPSDiagnostics.getEntries()"))
    j.evaluate("nav('dash');nav('voos')"); j.evaluate("()=>{const x=document.createElement('button');x.id='bt-vi';x.textContent='VI DE ZAUN';x.setAttribute('onclick',\"quebraTudo('VI DE ZAUN 123-45')\");document.body.append(x);const k=document.createElement('script');k.textContent='function quebraTudo(){null.innerHTML}\\n//# sourceURL=http://localhost/teste.js';document.body.append(k);x.click()}"); j.wait_for_timeout(200)
    j.evaluate("toast('Não consegui abrir o voo de VI DE ZAUN')"); j.evaluate("VOPSUso.envia(true)"); j.wait_for_timeout(300)
    uso=j.evaluate("B.uso"); r=list(uso.values())[0]; e=[x for x in r['erros'] if 'innerHTML' in x['m']]; s=json.dumps(r,ensure_ascii=False)
    ok('erro traz onde foi',e and 'quebraTudo' in e[0]['pil'][0],e); ok('traz os passos, com tela e botão',e and any('abriu Voos' in p for p in e[0]['pas']) and 'tocou em quebraTudo' in e[0]['pas'][-1],e); ok('traz o estado do aparelho',e and 'com internet' in e[0]['est'] and 'janela 390x844' in e[0]['est'],e)
    ok('nenhum nome nem documento',not any(x in s for x in ['ZAUN','123-45']),s); ok('aviso da tela traz os passos',any(x['a']=='TELA' and x['pas'] for x in r['erros']),r['erros'])
    t=j.evaluate("VOPSDiagnostics.open();document.getElementById('vops-diag-list').innerText"); ok('painel do aparelho explica',all(x in t for x in ['Por quê:','Onde:','Antes do erro:']),t[:600])
    j.evaluate("()=>{for(let i=0;i<50;i++)VOPSDiagnostics.log('ERROR','TESTE','x'+i)}"); ok('só os 30 erros mais novos guardam tudo',j.evaluate("VOPSDiagnostics.getEntries().filter(e=>e.ctx).length")==30)
    j.evaluate("()=>{const f=Date.now()+3300;setTimeout(()=>{while(Date.now()<f);},0)}"); j.wait_for_timeout(4200); ok('tela travada é registrada',j.evaluate("VOPSDiagnostics.getEntries().some(e=>e.area==='DESEMPENHO')"))
    esp=[x for x in errs if 'innerHTML' in x or 'cedoDemais' in x]; errs[:]=[x for x in errs if x not in esp]
    # administrador
    v=json.loads(json.dumps(r)); v.update(uid='astarion',dev='dx',versao='4.999.0',erros=[{'a':'JAVASCRIPT','m':'erro antigo','d':'','n':3,'de':1,'ate':2,'tela':'dash','v':'4.41.0'},{'a':'REDE','m':'Failed to fetch','d':'/google.firestore.v1.Firestore/Listen/channel','n':9,'de':1,'ate':2,'tela':'dash','v':'4.999.0'}]); uso['astarion_dx_'+r['dia']]=v
    c=abre(390,844,'chefe',uso,regra=429); c.evaluate("localStorage.removeItem('vops_err_adm');VOPSContas.confereErros()"); c.wait_for_timeout(200); ok('sininho avisa erro novo',any(p['ir']=='erros' for p in c.evaluate("VOPSPendencias.confere()")),c.evaluate("VOPSPendencias.lista()"))
    l=c.evaluate("(()=>{let q=0;const f=VOPSCloud.contas.observarUso;VOPSCloud.contas.observarUso=(...a)=>{q++;return f(...a)};for(let i=0;i<5;i++)VOPSContas.confereErros();VOPSCloud.contas.observarUso=f;return q})()"); ok('lê no máximo uma vez por hora',l==0,l)
    c.evaluate("VOPSPendencias.ir(VOPSPendencias.lista().find(p=>p.ir==='erros').id)"); c.wait_for_timeout(300); T=c.locator('#ct-tela'); t=T.inner_text()
    ok('abre nos erros, com causa',all(x in t for x in ['para ver','Por quê:','O que fazer:','Internet e reconexão (','Não voltaram depois da atualização (1)']),t[:900]); ok('ruído fica recolhido','Failed to fetch' not in t and 'erro antigo' not in t,t[:900])
    ok('visto, sai do sininho',not any(p['ir']=='erros' for p in c.evaluate("VOPSPendencias.confere()")))
    T.locator('.ct-erro summary').first.click(); T.locator('details.cd summary').first.click(); c.evaluate("B.uso.n=Object.assign({},Object.values(B.uso)[0],{uid:'chen',dev:'dn'});VOPSContas.periodo('hoje')"); c.wait_for_timeout(100); ok('o que estava aberto continua',T.locator('details[open]').count()==2,T.locator('details[open]').count())
    ok('celular sem rolagem lateral',c.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    if FOTOS: c.wait_for_timeout(2600); c.screenshot(path=FOTOS+'/celular-erros.png',full_page=True); open(FOTOS+'/exemplo.txt','w').write(c.evaluate("VOPSContas.textoErros()"))
    [(c.evaluate("VOPSContas.confereRegras()"),c.wait_for_timeout(200)) for _ in range(4)]; ok('no limite do Firebase, não insiste na conferência das regras',c.regras==1,c.regras)
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
