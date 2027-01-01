"""V-OPS 4.55.0 no navegador: tocar fora da caixa fecha a janela, sem perder o que foi digitado. Voos fictícios.
Uso: python3 tests/fechar-fora-4_55_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8967'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
SEED="""()=>{const man={ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}};
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:'30/12/2026',etd:'23:30',unit:'MV27',atend:'900001',cia:'Omni',prefix:'PR-JJK'},ida:[{n:'Jinx de Zaun',e:'MODEC'}],ret:[{n:'Triss Merigold',e:'MODEC'}],man,cars:[{n:'115',p:[{n:'Triss Merigold',d:'Niterói',s:0}]}],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'2026-12-30',a:'900001',h:'23:30',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H,toque in [(1366,768,False),(800,1200,True)]:
      tag='[toque] ' if toque else '[mouse] '
      pg=b.new_context(viewport={'width':W,'height':H},has_touch=toque,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('voos')}"); pg.wait_for_timeout(200)
      fora=lambda: ((pg.touchscreen.tap if toque else pg.mouse.click)(6,H//2),pg.wait_for_timeout(120))
      def janela(nome,abrir,sel,campo=None):
        pg.evaluate("()=>{"+abrir+"}"); pg.wait_for_timeout(200); ok(tag+nome+' abre',pg.locator(sel).is_visible())
        if campo:
          e=pg.locator(campo); antes=e.input_value(); e.fill('2'if e.get_attribute('type')=='number' else '01:23' if e.get_attribute('type')=='time' else 'Yennefer'); fora(); ok(tag+nome+': com algo digitado, não fecha e avisa',pg.locator(sel).is_visible() and 'mudou algo' in pg.inner_text('#toast')); e.fill(antes)
        c=pg.locator(sel).locator(':scope > *').first.bounding_box(); pg.mouse.click(c['x']+4,c['y']+c['height']/2); ok(tag+nome+': tocar dentro não fecha',pg.locator(sel).is_visible())
        fora(); ok(tag+nome+': tocar fora fecha',pg.locator(sel).count()==0 or not pg.locator(sel).is_visible())
      janela('relatório do voo',"rel('a')",'[data-fora]','#dc')
      janela('copiar texto',"manual('oi')",'[data-fora]')
      janela('colar programação',"nav('dash');document.querySelector('[data-vod=colar]').click()",'#vod-ov','#vod-tx')
      janela('diagnóstico',"document.getElementById('vops-diag-open').click()",'#vops-diag-panel')
      janela('empresas da unidade',"VOPSCloud.isAdmin=()=>true;VOPSCadastro.editar('')",'#vops-cad-modal','#vcd-obs')
      janela('aeronave',"admAeronaveAbrir(-1)",'#vops-aeronave-modal','#vops-aer-modelo')
      pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(450)
      janela('V-Drops',"VDrops.open()",'#v-drops-modal'); janela('colar imagem',"VDrops.pasteImage()",'#v-drops-paste-modal')
      pg.evaluate("rel('a')"); pg.fill('#dc','01:23'); pg.click('#cb'); fora(); ok(tag+'relatório já copiado com a hora trocada fecha',pg.locator('#dc').count()==0)
      if not toque:
        pg.evaluate("rel('a')"); c=pg.locator('#rt').bounding_box(); pg.mouse.move(c['x']+30,c['y']+10); pg.mouse.down(); pg.mouse.move(6,c['y']+30); pg.mouse.up(); pg.wait_for_timeout(120); ok(tag+'arrastar o texto para fora não fecha',pg.locator('#dc').count()==1); fora()
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
