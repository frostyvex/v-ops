"""4.126.0: manifesto pelo Gmail do V-OPS, no celular. Script do Google simulado, nomes fictícios.
Uso: python3 tests/correio-gmail-4_126_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,datetime,json
from urllib.parse import urlparse,parse_qs
import _apoio
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9850'; res=[]; errs=[]; HOJE=datetime.date.today().strftime('%d/%m/%Y')
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def px(n,a,b,doc,e='MODEC SERVICOS',canc='false'): return f'<RotasDTO><DscOrigem>{a}</DscOrigem><Origem>{a}</Origem><DscDestino>{b}</DscDestino><Destino>{b}</Destino><Passageiro>{n}</Passageiro><Documento>{doc}</Documento><Empresa>{e}</Empresa><Cancelado>{canc}</Cancelado></RotasDTO>'
def xml(pax,imp='01/01/2027 22:18:01',hora='14:35:00',ac='PR-ZZZ',rot='SBJR -> FPSP -> SBJR'): return f'<?xml version="1.0" encoding="utf-8"?><Relatorios_VooDTO xmlns:xsd="http://www.w3.org/2001/XMLSchema"><Voo>1</Voo><IdVooSap>000599999999</IdVooSap><Base>SBJR</Base><Data>02/01/2027</Data><Hora>{hora}</Hora><Equipamento>{ac}</Equipamento><Empresa>OMNI</Empresa><Roteiro>{rot}</Roteiro><Rotas>{"".join(pax)}</Rotas><DataImpressao>{imp}</DataImpressao></Relatorios_VooDTO>'
JINX=px('JINX ZAUN DE PILTOVER','SBJR','FPSP','00000011111'); EREN=px('EREN YEAGER','SBJR','FPSP','00000022222','TITA &amp; CIA'); GERALT=px('GERALT DE RIVIA','SBJR','FPSP','00000033333')
MAO=px('MAOMAO BOTICARIA','FPSP','SBJR','00000044444'); GOJO=px('SATORU GOJO','FPSP','SBJR','00000055555'); YEN=px('YENNEFER DE VENGERBERG','SBJR','FPSP','00000066666')
def mf(num,data,pax,imp,hora='14:35:00'): return xml(pax,imp,hora).replace('000599999999','000'+num).replace('02/01/2027</Data>',data+'</Data>')
U='https://script.google.com/macros/s/AKzaun/exec'; K='c'*32; PED=[]; R={'L':[],'erro':''}
def script(r):
    q={k:v[0] for k,v in parse_qs(urlparse(r.request.url).query).items()}; PED.append(q)
    j={'ok':False,'err':'link'} if q.get('k')!=K else {'ok':True,'lido':int(time.time()*1000),'erro':R['erro'],'n':3,'L':[x for n,x in R['L'] if n in q.get('v','').split(',')]}
    r.fulfill(content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(j))
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); cx=b.new_context(viewport={'width':412,'height':900},service_workers='block',has_touch=True); cx.route('**/*',lambda r:script(r) if 'script.google.com' in r.request.url else r.continue_() if '//localhost' in r.request.url else r.abort())
    v=cx.new_page(); v.on('pageerror',lambda e:errs.append(str(e))); v.goto(f'http://localhost:{PORT}/index.html'); v.wait_for_timeout(600)
    v.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>document.getElementById(i)?.remove());VOPSCloud.hideGate();document.body.classList.remove('gated')}")
    v.evaluate("""h=>{const ix=[];[['aa1','599999999',{}],['aa2','599999998',{fin:1}]].forEach(([id,at,x])=>{const s=Object.assign({ok:1,fin:0,tab:'ck',m:{atend:at,date:h,unit:'MV23',prefix:'PR-AAA',etd:'09:00',cia:'CHC',tipo:'PE'},ida:[],ret:[],al:[],man:{ci:'',troca:'',ns:{on:0,sel:[],tx:''},rt:{on:0,tx:''},ml:{on:0,tx:''}},lo:{},free:0},x);localStorage.setItem('loc6_'+id,JSON.stringify(s));ix.push({id,t:at,d:h.split('/').reverse().join('-'),h:'09:00',a:at,f:0,z:s.fin})});localStorage.setItem('loc6i',JSON.stringify(ix))}""",HOJE)
    v.evaluate("VOPSCorreio.busca()"); ok('sem link, não chama nada',PED==[])
    R['L']=[('599999999',mf('599999999',HOJE,[JINX,EREN,MAO],'01/01/2027 22:10:00')),('599999998',mf('599999998',HOJE,[JINX],'01/01/2027 22:10:00'))]
    v.evaluate("nav('cfg')"); v.wait_for_timeout(400); sit=lambda: v.text_content('#cor-sit')
    def salva(u,k): v.fill('#cor-link',u); v.fill('#cor-chave',k); v.evaluate('VOPSCorreio.salva()'); v.wait_for_timeout(200)
    salva('https://script.google.com/x',K); ok('link errado é recusado','precisa começar' in sit() and PED==[],sit()); salva(U,''); ok('pede a chave','Falta a chave' in sit())
    salva(U,'d'*32); ok('chave errada é explicada','recusou a chave' in sit(),sit()); salva(U,K); ok('mostra que está recebendo','Recebendo' in sit() and '3 voos' in sit(),sit())
    ok('pede só os voos abertos',PED[-1].get('v')=='599999999',PED[-1]); s=v.evaluate("JSON.parse(localStorage.loc6_aa1)")
    ok('entra no voo, sem documento completo',len(s['ida'])==2 and len(s['ret'])==1 and s['cx'] and '000000' not in v.evaluate('JSON.stringify(localStorage)'),s)
    n=len(PED); v.evaluate("VOPSCorreio.busca()"); ok('não repete antes de 3 minutos',len(PED)==n); ok('finalizado não muda',v.evaluate("JSON.parse(localStorage.loc6_aa2).ida.length")==0)
    R['erro']='limite do Gmail'; v.evaluate("VOPSCorreio.busca(true)"); v.wait_for_timeout(200); ok('falha da caixa aparece','limite do Gmail' in sit(),sit())
    ok('tela cabe no celular',v.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); v.locator('#cor-link').scroll_into_view_if_needed(); v.screenshot(path='/tmp/cor.png')
    salva('',''); ok('apagar o link desliga','Desligado' in sit() and v.evaluate("localStorage.vops_correio_link")==''); ok('sem erro de JavaScript',not errs,errs[:3]); b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
