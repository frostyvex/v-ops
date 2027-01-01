"""V-OPS 4.99.0 no navegador: unidades do Offvoos em Outros, procurar, classificar várias e voo fretado. A nuvem é simulada.
Uso: python3 tests/unidades-outros-4_99_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9120'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
SEED="""()=>{localStorage.setItem('vops_prog_v1',JSON.stringify({'SBJR|2027-01-01':{ts:1,flights:[{num:'900001',etd:'08:00',dests:[{c:'NS99',n:'Nave Normandy'},{c:'FPCS',n:'FPSO Cidade de Santos'}]}]}}));
 window.__l=null;const o=VOPSCloud.listas;VOPSCloud.isAdmin=()=>true;VOPSCloud.listas=()=>Object.assign(o(),window.__l?{relacoes:window.__l}:{});VOPSCloud.saveListas=x=>{window.__l=JSON.parse(JSON.stringify(x.relacoes));return Promise.resolve(true)}}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1366,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(SEED)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('unid')}"); pg.wait_for_timeout(300)
      vis=lambda: [x.split('\n')[0] for x in pg.locator('.und[data-q]:visible>summary').all_inner_texts()]
      grp=lambda t: pg.locator('.grp:has(>.ugr)',has=pg.locator('summary.sec',has_text=t))
      fora=grp('Outros, para classificar'); tot=lambda: int(fora.locator(':scope>summary').inner_text().split('(')[1].split(')')[0])
      n0=tot(); ok(nome+': Outros começa fechado',n0>70 and fora.get_attribute('open') is None,n0)
      pg.fill('#vcd-q','p51'); ok(nome+': procurar p51 acha a P-51',vis()==['P-51'],vis())
      pg.fill('#vcd-q','skandi'); ok(nome+': procurar pelo nome abre Outros',len(vis())==4 and fora.get_attribute('open') is not None,vis())
      pg.fill('#vcd-q','skvi'); u=pg.locator('.und[data-q]:visible'); u.locator('summary').first.click(); ok(nome+': tempo aproximado avisado','Tempo de voo aproximado: 1:25 (ida e volta' in u.inner_text(),u.inner_text())
      if IMG: pg.screenshot(path=f'{IMG}/{nome}-tempo.png')
      pg.fill('#vcd-q',''); e=pg.locator('.und',has=pg.locator('summary',has_text='Já foram embora')).first; ok(nome+': Victory já foi embora','Victory' in e.text_content() and 'TEMIS' in e.text_content() and 'Victory' not in fora.text_content())
      pg.fill('#vcd-q','ns99'); ok(nome+': unidade nova da programação entra sozinha',vis()==['NS99 · Nave Normandy'],vis())
      pg.fill('#vcd-q',''); ok(nome+': limpar a procura volta como estava',fora.get_attribute('open') is None and pg.locator('.grp:has(.und[data-q])[open]').count()==0)
      ok(nome+': Equinor marcado como fretado','voo fretado' in grp('Equinor').locator(':scope>summary').inner_text() and 'fretado' not in grp('Petrobras').first.locator(':scope>summary').inner_text())
      pg.get_by_role('button',name='Classificar várias').click(); pg.fill('#vcd-prepostos','MMS'); pg.locator('.ucs label',has_text='NS47').click(); pg.locator('.ucs label',has_text='SKBU').click()
      ok(nome+': botão Salvar sempre à vista',pg.get_by_role('button',name='Salvar',exact=True).bounding_box()['y']<H and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      if IMG: pg.screenshot(path=f'{IMG}/{nome}-classificar.png')
      pg.get_by_role('button',name='Salvar',exact=True).click(); pg.wait_for_timeout(300)
      ok(nome+': as duas saem de Outros e vão para Petrobras, MMS',tot()==n0-2 and grp('Petrobras').first.locator('.ugr',has_text='MMS (2)').count()==1)
      pg.evaluate("VOPSCadastro.editar()"); pg.fill('#vcd-ativo','Falcão Milenar'); pg.fill('#vcd-contratante','Equinor'); pg.fill('#vcd-prepostos','ASA Brasil'); pg.get_by_role('button',name='Salvar',exact=True).click(); pg.wait_for_timeout(300)
      ok(nome+': unidade de voo fretado cadastrada à mão',grp('Equinor').locator('.ugr',has_text='ASA Brasil (2)').count()==1)
      pg.evaluate("VOPSCadastro.editar('NS47')"); pg.fill('#vcd-prepostos','ASA Brasil'); pg.select_option('#vcd-voo','Fretado'); pg.fill('#vcd-base','Maricá'); pg.fill('#vcd-tempo','2:05')
      pg.get_by_role('button',name='Salvar',exact=True).click(); pg.wait_for_timeout(300)
      pg.fill('#vcd-q','ns47'); u=pg.locator('.und[data-q]:visible'); u.locator('summary').first.click(); t=u.inner_text(); ok(nome+': corrigir no mesmo dia e marcar fretado','ASA Brasil' in t and 'Tipo de voo: Fretado' in t and 'Histórico' not in t and 'sai de: Maricá' in t and 'Tempo de voo: 2:05' in t and 'aproximado' not in t,t)
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
