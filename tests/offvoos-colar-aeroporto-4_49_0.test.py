"""V-OPS 4.49.0 no navegador: Offvoos colado com vários aeroportos. Voos fictícios.
Uso: python3 tests/offvoos-colar-aeroporto-4_49_0.test.py <pasta-do-app> [porta] [pasta-das-fotos] [texto-real-da-pagina-de-todos-os-voos]"""
import sys,subprocess,time,datetime
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8947'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
D=datetime.date.today().strftime('%d/%m/%Y')
def v(h,n,de,c): return '\n'.join([h,'#'+n+'\t','PR-JJK','S-92A','Omni','✈ 1º/1 desta aeronave hoje\t',de+'→ ',c,'· Nave','PREVISTO'])
TODOS='\n'.join(['HUBS POR ORIGEM','MARICÁ',D,v('23:10','900000001','Maricá ','UMPT'),v('23:20','900000002','Jacarepaguá ','FPMA'),v('23:30','900000003','São Tomé ','P-48'),v('23:40','900000004','Maricá ','P-79'),v('23:50','900000005','Aracaju ','PCM-9')])
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]; cx=b.new_context(viewport={'width':1366,'height':900},service_workers='block',device_scale_factor=2); pg=cx.new_page(); pg.on('pageerror',lambda x:errs.append(str(x)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700); pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('dash')}"); pg.wait_for_timeout(200); V=pg.locator('#vod')
    def cola(t): pg.evaluate("document.querySelector('[data-vod=colar]').click()"); pg.fill('#vod-tx',t); pg.evaluate("document.querySelector('[data-vod=lerprog]').click()"); pg.wait_for_timeout(200)
    def n(i): return pg.evaluate("i=>{const g=VOPSProgramacao.ler(i,VOPSProgramacao.iso(new Date()));return g?g.flights.length:0}",i)
    cola(TODOS); ok('página de todos os voos: cada um no seu aeroporto',[n(i) for i in ['SBJR','SBMI','SBFS','SBCB']]==[1,2,1,0],[n(i) for i in ['SBJR','SBMI','SBFS','SBCB']]); ok('continua no aeroporto aberto',V.locator('.fl').count()==1 and 'FPMA' in V.locator('.fl').inner_text()); ok('avisa quantos ficaram de fora','1 de outros aeroportos' in pg.locator('#toast').inner_text(),pg.locator('#toast').inner_text())
    pg.select_option('#vod-base','SBMI'); pg.wait_for_timeout(200); ok('trocar para Maricá mostra os dois dela',V.locator('.fl').count()==2)
    cola('\n'.join([D,v('23:15','900000008','','P-48')])); ok('sem aeroporto no texto, pergunta',pg.locator('[data-vod=progde]').count()==6 and n('SBMI')==2)
    if FOTOS: pg.wait_for_timeout(2500); pg.screenshot(path=f'{FOTOS}/1-pergunta.png')
    pg.locator('[data-vod=progde][data-arg=SBCB]').click(); pg.wait_for_timeout(200); ok('a escolha vale, e a tela vai para ela',n('SBCB')==1 and pg.input_value('#vod-base')=='SBCB')
    cola('\n'.join(['· PARTINDO DE SBST',D,v('23:30','900000003','São Tomé ','P-48'),v('23:35','900000007','São Tomé ','P-51')])); ok('página só de São Tomé abre São Tomé',n('SBFS')==2 and pg.input_value('#vod-base')=='SBFS')
    if len(sys.argv)>4: pg.select_option('#vod-base','SBMI'); pg.evaluate("t=>{window.P0=t}",1); r=open(sys.argv[4]).read(); import re; d=re.search(r'\d{2}/\d{2}/\d{4}',r).group(0); i='-'.join(reversed(d.split('/'))); cola(r); print({k:pg.evaluate("([i,d])=>(VOPSProgramacao.ler(i,d)||{flights:[]}).flights.length",[k,i]) for k in ['SBJR','SBMI','SBCB','SBME','SBFS','SBVT']}); pg.wait_for_timeout(300); FOTOS and pg.screenshot(path=f'{FOTOS}/2-real.png')
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
