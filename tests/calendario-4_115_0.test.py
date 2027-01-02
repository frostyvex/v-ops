"""V-OPS 4.115.0 no navegador: calendário de Minha folha. Nuvem de mentira, nomes fictícios.
Uso: python3 tests/calendario-4_115_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9415'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
DIA=lambda e='',s='',f=0,o='':{'e':e,'s':s,'p':[],'f':f,'o':o}
NUVEM={'ponto-2026-03':{'schema':1,'dias':{'02':DIA('07:00','17:00'),'03':DIA(f=1,o='Férias'),'31':DIA('08:00','18:00')}}}; LIDOS=[]
def le(k): LIDOS.append(k); return json.dumps(NUVEM.get(k.split('/')[1]))
ENTRA="""()=>{VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  getMeta:async(u,n)=>JSON.parse(await bdLe(u+'/'+n)),setMeta:async()=>{},updateMeta:async(u,n,f)=>f(null),watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:()=>()=>{},watchEmpresas:cb=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:async()=>{}});
 VOPSCloud.core.onSignedIn({uid:'chefe',displayName:'',email:'frostyvex@gmail.com'});
 const I=[];for(let i=0;i<700;i++){const d=new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10),id='kaer'+i;I.push({id,t:'MV27',d,h:'12:30',a:'KAER_'+i,f:0,z:1});localStorage.setItem('loc6_'+id,JSON.stringify({ok:1,fin:1,ida:[],ret:[],al:[],m:{unit:'MV27',date:d.split('-').reverse().join('/'),etd:'12:30',cia:'Omni',atend:'KAER_'+i},man:{},ck:{}}))}
 localStorage.setItem('loc6i',JSON.stringify(I))}"""
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(w,h,tema='dark'):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',timezone_id='America/Sao_Paulo',locale='pt-BR',color_scheme=tema,device_scale_factor=2 if FOTOS else 1)
        cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort()); cx.expose_function('bdLe',le)
        p=cx.new_page(); p.set_default_timeout(5000); p.on('pageerror',lambda e:errs.append(str(e)))
        p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(800); p.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); p.evaluate(ENTRA); p.wait_for_timeout(700)
        p.evaluate("VOPSPonto.abre('2026-03-15')"); p.wait_for_timeout(500); return p
    A=abre(360,780); d=lambda t:A.locator('#pt-cal').get_by_role('button',name=t)
    ok('começa fechado',A.locator('.pt-cal').count()==0); A.click('#pt-dt'); ok('abre no mês do dia',A.input_value('#pt-cm')=='03' and A.input_value('#pt-ca')=='2026' and A.get_attribute('#pt-dt','aria-expanded')=='true')
    ok('todos os dias do mês, começando no domingo certo',A.locator('.pt-g button').count()==31 and A.locator('.pt-g > span').count()==7)   # 1/3/2026 é domingo
    ok('marca horário, folga e voo',d('02/03/2026, segunda, com horário, 1 voo').count()==1 and d('03/03/2026, terça, folga, 1 voo').count()==1 and d('04/03/2026, quarta, 1 voo').count()==1,A.locator('.pt-g').inner_html()[:600])
    ok('marca o dia aberto',A.locator('.pt-g [aria-current=date]').inner_text()=='15'); ok('não passa da largura',A.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    ok('dias com bom tamanho para o dedo',A.evaluate("Math.min(...[...document.querySelectorAll('.pt-g button')].map(x=>Math.min(x.offsetWidth,x.offsetHeight)))")>=40)
    if FOTOS: A.wait_for_timeout(2500); A.screenshot(path=FOTOS+'/calendario-celular.png')
    d('02/03/2026').click(); A.wait_for_timeout(300); ok('tocar no dia abre a folha dele e fecha',A.input_value('#pt-dia input[data-k="e"]')=='07:00' and A.locator('.pt-cal').count()==0 and '02/03/2026' in A.inner_text('#pt-dt'))
    A.click('#pt-dt'); LIDOS.clear(); [A.click('#pt-c0') for _ in range(4)]; A.wait_for_timeout(800); ok('passar rápido lê só o mês em que parou',[x for x in LIDOS if 'ponto-2' in x]==['chefe/ponto-2025-11'],LIDOS); ok('setas viram o ano',A.input_value('#pt-cm')=='11' and A.input_value('#pt-ca')=='2025')
    A.select_option('#pt-ca','2024'); A.select_option('#pt-cm','12'); ok('chega a dezembro de 2024',d('02/12/2024, segunda').count()==1 and A.locator('.pt-g button').count()==31)
    A.select_option('#pt-ca','2026'); A.select_option('#pt-cm','02'); ok('fevereiro com 28 dias',A.locator('.pt-g button').count()==28)
    t=A.evaluate("()=>{const t=performance.now();VOPSPonto.calend('2026-01');return performance.now()-t}"); ok('abre rápido com 700 voos',t<200,t); print('     ms:',round(t))
    A.get_by_role('button',name='Hoje',exact=True).click(); A.wait_for_timeout(300); ok('Hoje volta para hoje','hoje' in A.inner_text('#pt-dt')); A.click('#pt-dt'); ok('hoje já aberto não mostra o botão',A.get_by_role('button',name='Hoje',exact=True).count()==0); A.click('#pt-dt'); ok('tocar de novo fecha',A.locator('.pt-cal').count()==0)
    B=abre(1280,900,'light'); B.click('#pt-dt'); B.keyboard.press('Tab'); B.keyboard.press('Tab'); B.keyboard.press('Enter'); ok('teclado: a seta guarda o foco',B.evaluate("document.activeElement.id")=='pt-c0' and B.input_value('#pt-cm')=='02'); B.click('#pt-c1')
    if FOTOS: B.wait_for_timeout(2500); B.screenshot(path=FOTOS+'/calendario-computador.png')
    # voo transferido pela importação, sem a equipe salva
    B.evaluate("()=>{const f=JSON.parse(localStorage.getItem('loc6_kaer439'));f.tr=1;f.tab='ck';f.man={ci:'10:56',troca:'08x06',ns:{on:0,sel:[],tx:''},rt:{on:0,tx:''},ml:{on:0,tx:''}};localStorage.setItem('loc6_kaer439',JSON.stringify(f));abrirVoo('kaer439')}"); B.wait_for_timeout(500); B.evaluate("tab('st')"); B.wait_for_timeout(300); ok('voo transferido sem equipe abre o Status','Voo transferido' in B.inner_text('#app'),B.inner_text('#app')[:300])
    ok('sem erros na página',not errs,errs)
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) and res else 1)
