"""V-OPS 4.58.0 no navegador: iPhone e Android na mesma conta. Nuvem de mentira que devolve os campos em ordem alfabética, como o Firestore. Nomes fictícios.
Uso: python3 tests/sync-4_58_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time,json
import _apoio
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8990'; FOTO=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
BANCO={}; N={'le':0,'poe':0}; res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def poe(k,v): N['poe']+=1; BANCO[k]=json.loads(v)
def lista(): N['le']+=1; return json.dumps(BANCO,sort_keys=True)
NUVEM="""()=>{const todos=async()=>JSON.parse(await bdLista());
 VOPSCloud._adapter({watchVoos:(u,cb)=>{let on=1,v={};const f=async()=>{if(!on)return;const t=JSON.parse(await bdOlha()),c=[];for(const id in t)if(v[id]!==t[id].upd){v[id]=t[id].upd;c.push({id,data:t[id],type:'modified'})}if(c.length&&on)cb(c);setTimeout(f,150)};f();return()=>{on=0}},
  listVoos:async()=>Object.entries(await todos()).map(([id,data])=>({id,data})),getVoo:async(u,id)=>{const t=JSON.parse(await bdOlha());return{exists:!!t[id],data:t[id]||null}},setVoo:(u,id,d)=>bdPoe(id,JSON.stringify(d)),
  getPrefs:async()=>null,setPrefs:async()=>{},getAdmin:async()=>!!window.CHEFE,marcaConta:async()=>{},getMeta:async()=>null,setMeta:async()=>{},updateMeta:async(u,n,f)=>f(null),watchMeta:()=>()=>{},
  watchUm:(c,id,cb)=>{cb(null);return()=>{}},watchLista:(n,cb)=>{setTimeout(()=>cb((window.LISTAS||{})[n]||{}),5);return()=>{}},watchEmpresas:cb=>{cb({},true);return()=>{}},watchPax:()=>()=>{},apagaAntes:async()=>{},setDocHora:async()=>{}});
 VOPSCloud.core.onSignedIn({uid:'vi',displayName:'Vi de Piltover',email:'vi@zaun.test'})}"""
IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'
AND='Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Mobile Safari/537.36'
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(ua,ini=''):
        cx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2 if FOTO else 1,user_agent=ua,service_workers='block')
        cx.expose_function('bdOlha',lambda:json.dumps(BANCO,sort_keys=True)); cx.expose_function('bdLista',lista); cx.expose_function('bdPoe',poe)
        cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort())
        pg=cx.new_page(); pg.set_default_timeout(4000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.clock.install()
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.clock.run_for(900); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()")
        if ini: pg.evaluate(ini)
        pg.evaluate(NUVEM); passa(pg,6); return pg
    def passa(pg,s):
        p=5000 if s>30 else 500   # cada volta espera um pouco de verdade: a nuvem falsa responde fora do relógio da página
        for _ in range(s*1000//p): pg.clock.run_for(p); pg.wait_for_timeout(40)
    conf=lambda pg: pg.evaluate("VOPSCloud.state().conflicts.length")
    voo=lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('loc6_v1'))")
    NOVO="""()=>{S=parse('','');S.ok=true;S.tab='ck';S.al=[];Object.assign(S.m,{unit:'MV26',prefix:'PR-XXX',etd:'14:25',date:'30/12/2026'});S.ida=['Jinx de Zaun','Vi de Piltover','Geralt de Rívia'].map(n=>({n,e:'MMS',c:'',k:0}));S.ret=[];ID='v1';save();location.hash='v1';app()}"""
    A=abre(AND); A.evaluate(NOVO); passa(A,7); ok('voo criado no Android sobe','v1' in BANCO)
    I=abre(IOS); ok('chega ao iPhone',len(voo(I)['ida'])==3)
    I.evaluate("location.hash='v1'"); passa(I,7)
    for t in ['st','md','lo','ck']: I.evaluate("t=>tab(t)",t); A.evaluate("t=>tab(t)",t); passa(I,1); passa(A,1)
    passa(A,4); passa(I,4); N.update(le=0,poe=0); passa(A,120); ok('Android parado 2 min: nenhum envio, nenhuma leitura',N=={'le':0,'poe':0},N)
    passa(I,120); ok('iPhone parado 2 min: confere a cada 1 min e não envia',1<=N['le']<=3 and N['poe']==0,N)
    ok('ninguém viu aviso de conflito',conf(A)==0 and conf(I)==0)
    A.evaluate("S.ida[0].k=1;save();app()"); passa(A,7); passa(I,7); ok('check-in chega ao iPhone na hora',voo(I)['ida'][0]['k']==1)
    # digitando no iPhone e saindo do app sem tirar o foco
    I.evaluate("blkPoe('pl',1);tab('st')"); passa(I,1)
    alvo=I.evaluate("()=>{const e=[...document.querySelectorAll('#app input[onchange^=opPlanilhaEditCell]')].filter(x=>x.offsetParent).pop();if(!e)return '';e.id='alvo-t';return e.id}")
    ok('há campo que só salva ao perder o foco',bool(alvo))
    if alvo:
        I.focus('#'+alvo); I.keyboard.type('Ultima Gota'); ok('texto ainda não salvo está marcado',I.evaluate("localStorage.getItem('loc6u_digitando')!=null") and 'Ultima Gota' not in json.dumps(voo(I)))
        I.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); I.wait_for_timeout(200)
        ok('sair do app salva e envia o que estava sendo digitado','Ultima Gota' in json.dumps(voo(I)).replace('Ú','U') and 'Ultima Gota' in json.dumps(BANCO['v1']) and I.evaluate("localStorage.getItem('loc6u_digitando')==null"),I.evaluate("i=>document.getElementById(i)&&document.getElementById(i).outerHTML.slice(0,300)",alvo))
        I.evaluate("delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))")
    passa(A,7); passa(I,7); ok('e chega ao Android sem perguntar','Ultima Gota' in json.dumps(voo(A)) and conf(A)==0)
    # mudança real nos dois ao mesmo tempo
    A.evaluate("S.ida[1].c='Lutadora';S.ida[1].k=1;save()"); I.evaluate("S.ida[2].k=1;save()"); passa(A,7); passa(I,7); passa(A,7)
    ok('mudança real nos dois: um aparelho só pergunta',conf(A)+conf(I)==1,(conf(A),conf(I)))
    P=I if conf(I) else A; txt=P.locator('#vops-cf').inner_text()
    ok('a tela diz o que é diferente','O que é diferente' in txt and 'Vi de Piltover, cargo' in txt and 'Geralt de Rívia, check-in' in txt,txt)
    larg=P.evaluate("document.documentElement.scrollWidth<=innerWidth"); ok('a tela cabe no celular',larg)
    if FOTO: P.screenshot(path=FOTO+'/1-o-que-mudou.png')
    M=P.evaluate("JSON.parse(localStorage.getItem('vops_uso_v1'))"); ok('o monitor contou',any(d['telas'].get('sConf')==1 for d in M['vi'].values()),M)
    # monitor do administrador
    D=time.strftime('%Y-%m-%d'); uso={str(i):dict(uid='vi',dev=d,dia=D,versao='4.58.0',nav='x',so=so,apar=ap,telas=t,voos=[],erros=[],ult=1) for i,(d,so,ap,t) in enumerate([('a','iOS 18','iPhone',dict(checkin=9,sEnv=31,sVolta=3,sIgual=6,sPerda=1)),('b','Android 16','celular',dict(checkin=7,sEnv=40,sIgual=9)),('c','Windows 11','computador',dict(dash=8,sEnv=12,sConf=1))])}
    C=abre(AND,"window.CHEFE=1;window.LISTAS="+json.dumps({'contas':{'vi':{'email':'vi@zaun.test','nome':'Vi de Piltover','visto':1}},'uso':uso})); C.evaluate("VOPSContas.verUso('');nav('contas')"); passa(C,3)
    s=C.locator('#ct-sync'); ok('administrador vê os três tipos, com perda em destaque',s.count()==1 and all(x in s.inner_text() for x in ['iPhone e iPad','Android','Computador','1 possível perda','média 31,0']),s.inner_text() if s.count() else C.locator('#app').inner_text()[:500])
    C.evaluate("VOPSContas.periodo('mes')"); passa(C,1); ok('período de 30 dias abre',C.locator('#ct-sync').count()==1)
    if FOTO and s.count(): C.evaluate("document.querySelectorAll('#ct-sync details').forEach(d=>d.open=true)"); s.screenshot(path=FOTO+'/2-monitor.png')
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
