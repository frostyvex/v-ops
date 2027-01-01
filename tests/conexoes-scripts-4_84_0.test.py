"""V-OPS Scripts nas Conexões: V-Drops e Painel da Petrobras no mesmo cartão; "Empresas que você ensinou" só para o administrador.
Uso: python3 tests/conexoes-scripts-4_84_0.test.py <pasta-do-app> [porta] [pasta-dos-prints]"""
import sys,subprocess,time,re
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9230'; OUT=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
ver=lambda f:re.search(r'@version\s+([\d.]+)',open(ROOT+'/assistant/'+f,encoding='utf8').read()).group(1)
AST,PTB=ver('vops-assistant.user.js'),ver('vops-painel-petrobras.user.js')
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
ATIVO="""([a,p])=>{let n=document.getElementById('vops-assistant-bridge-v1');if(!n){n=document.createElement('div');n.id='vops-assistant-bridge-v1';n.hidden=true;document.documentElement.appendChild(n)}
 a?n.setAttribute('data-vops-userscript-ready',JSON.stringify({version:a})):n.removeAttribute('data-vops-userscript-ready');
 const q=document.getElementById('vops-painel-ptbr');p?q.setAttribute('data-script',p):q.removeAttribute('data-script')}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H in [(390,844),(1366,768)]:
      tag=f'[{W}] '; pg=b.new_context(viewport={'width':W,'height':H},service_workers='block',device_scale_factor=2 if OUT else 1).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate("localStorage.setItem('loc6_ce',JSON.stringify(['Umbrella Offshore','Arasaka Marine']))"); pg.reload(); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}")
      def abre(a,p):
        pg.evaluate(ATIVO,[a,p]); pg.evaluate("nav('cfg')"); pg.wait_for_function("!/Conferindo/.test(document.getElementById('ast-st').textContent+document.getElementById('ptb-st').textContent)")
        return pg.inner_text('#ast-st'),pg.inner_text('#ptb-st')
      def foto(n):
        if OUT: pg.locator('#cfg-con .cd').first.screenshot(path=f'{OUT}/{n}-{W}.png')
      a,p=abre('',''); t=pg.inner_text('#cfg-con'); foto('instalar')
      ok(tag+'um cartão com os dois scripts','V-OPS Scripts no Tampermonkey' in t and t.index('V-Drops')<t.index('Painel da Petrobras') and 'Assistant' not in t,t)
      ok(tag+'sem script: oferece instalar os dois',pg.locator('#ast-st [data-ast=script]').count()==1 and pg.get_attribute('#ptb-st [data-ast=script]','href').endswith('/assistant/vops-painel-petrobras.user.js'),p)
      ok(tag+'passo do Tampermonkey aparece como botão uma vez só',pg.locator('#cfg-con [data-ast=ext]').count()==1)
      a,p=abre(AST,PTB); foto('em-dia'); ok(tag+'os dois em dia',AST in a and 'última versão' in a and PTB in p and 'última versão' in p,a+p)
      a,p=abre(AST,'0.0.1'); ok(tag+'Petrobras velha: atualizar só ela','Atualizar script da Petrobras' in p and 'última versão' in a,p)
      pg.evaluate("document.documentElement.setAttribute('data-sem-vdrops','')"); abre('','')
      ok(tag+'sem V-Drops: some só a parte dele',not pg.locator('#ast-st').is_visible() and pg.locator('#ptb-st [data-ast=ext]').is_visible() and pg.locator('#ptb-st [data-ast=script]').is_visible())
      pg.evaluate("document.documentElement.removeAttribute('data-sem-vdrops')")
      ok(tag+'usuário comum não vê as empresas ensinadas','ensinou' not in pg.inner_text('#app'))
      pg.evaluate("VOPSCloud.isAdmin=()=>true;nav('cfg')"); pg.wait_for_timeout(200)
      ok(tag+'administrador vê só na Administração','Empresas que você ensinou' in pg.text_content('#cfg-adm') and 'ensinou' not in pg.text_content('#cfg-con'))
      pg.locator('#cfg-adm summary',has_text='ensinou').click(); pg.wait_for_timeout(100); ok(tag+'abre a lista','Umbrella Offshore' in pg.inner_text('#vops-admin-lists'))
      if OUT: pg.locator('#vops-admin-lists .cd').first.screenshot(path=f'{OUT}/administracao-{W}.png')
      ok(tag+'o que foi ensinado continua valendo',pg.evaluate("EMPRESAS.includes('Umbrella Offshore')"))
      ok(tag+'sem rolagem lateral',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    b.close()
  ok('sem erro na página',not errs,errs)
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
