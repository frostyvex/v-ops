"""V-OPS 4.51.0 no navegador: "Todos os aeroportos" no Dashboard. Voos fictícios.
Uso: python3 tests/todos-aeroportos-4_51_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,datetime
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8957'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
D=datetime.date.today().strftime('%d/%m/%Y')
def v(h,n,de,c,p='PR-JJK'): return '\n'.join([h,'#'+n+'\t',p,'S-92A','Omni','✈ 1º/1 desta aeronave hoje\t',de+'→ ',c,'· Nave','PREVISTO'])
TODOS='\n'.join(['HUBS POR ORIGEM','MARICÁ',D,v('23:40','900000004','Maricá ','P-79','PR-LUF'),v('23:10','900000001','Maricá ','UMPT'),v('23:20','900000002','Jacarepaguá ','FPMA','PR-GOJ'),v('23:30','900000003','São Tomé ','P-48','PR-NAM')])
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]; cx=b.new_context(viewport={'width':1366,'height':900},service_workers='block',device_scale_factor=2); pg=cx.new_page(); pg.on('pageerror',lambda x:errs.append(str(x)))
    def abre(): pg.wait_for_timeout(700); pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('dash')}"); pg.wait_for_timeout(200)
    pg.goto(f'http://localhost:{PORT}/index.html'); abre(); V=pg.locator('#vod'); n=lambda: V.locator('.fl').count()
    pg.select_option('#vod-base','SBMI'); pg.select_option('#vod-base','*'); pg.wait_for_timeout(150); ok('sem nada carregado, convida a colar a página de todos','página de todos os voos' in V.inner_text(),V.inner_text()[:600])
    pg.locator('[data-vod=colar]').first.click(); pg.fill('#vod-tx',TODOS); pg.evaluate("{const x=document.querySelector('[data-vod=lerprog]');if(x)x.click()}"); pg.wait_for_timeout(300)
    ok('colar mantém Todos e junta os quatro voos',pg.input_value('#vod-base')=='*' and n()==4,n())
    ap=[x.strip() for x in V.locator('.fl .ap').all_inner_texts()]; ok('cada voo diz o aeroporto',sorted(ap)==['Aerojac','Farol de São Tomé','Maricá','Maricá'],ap)
    for g in ['MODEC','SBM','Outros']:
      h=pg.evaluate("g=>{const o=[];let on=false;document.querySelectorAll('#vod .grp,#vod .fl').forEach(x=>{if(x.classList.contains('grp'))on=x.dataset.arg===g;else if(on)o.push(x.querySelector('.hr').textContent)});return o}",g); ok(f'{g} em ordem de hora',h==sorted(h),h)
    t=V.inner_text(); ok('diz quais não foram carregados','Sem programação carregada neste dia: Cabo Frio, Macaé, Vitória' in t); ok('3 de 6 aeroportos','3 de 6 aeroportos' in t)
    pg.fill('#vod-search','marica'); pg.wait_for_timeout(100); ok('busca pelo aeroporto',n()==2,n()); pg.fill('#vod-search','')
    V.locator('.fl',has_text='P-48').click(); pg.wait_for_timeout(150); ok('detalhe mostra de onde sai','Sai de Farol de São Tomé' in V.locator('aside').inner_text())
    if FOTOS: pg.wait_for_timeout(2600); pg.screenshot(path=f'{FOTOS}/1-todos.png')
    V.locator('[data-vod=assumir]').click(); pg.wait_for_timeout(300); ok('assumir em Todos','Meus voos (1)' in V.inner_text() and V.locator('.fl .me').count()==1)
    pg.evaluate("VOPSDashboard.estado.aba='meus';VOPSDashboard.render()"); ok('Meus voos mantém o aeroporto',V.locator('.fl .ap').all_inner_texts()==['Farol de São Tomé']); pg.evaluate("VOPSDashboard.estado.aba='prog';VOPSDashboard.render()")
    pg.reload(); abre(); ok('continua em Todos depois de recarregar',pg.input_value('#vod-base')=='*' and n()==4)
    pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(200); ok('no tamanho de celular nada sai da tela',pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    if FOTOS: pg.evaluate("document.querySelector('#vod .tabs').scrollIntoView()"); pg.wait_for_timeout(200); pg.screenshot(path=f'{FOTOS}/2-celular.png')
    V.locator('[data-vod=soeste][data-arg=SBMI]').click(); pg.wait_for_timeout(200); ok('Ver abre só aquele aeroporto',pg.input_value('#vod-base')=='SBMI' and n()==2 and V.locator('.ap').count()==0 and 'Condição do aeroporto' in V.inner_text())
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
