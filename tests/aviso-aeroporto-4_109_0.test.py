"""V-OPS 4.109.0 no navegador: aviso de voo saindo de aeroporto fora do costume, tempo de voo por voo e previsão de pouso. Voos fictícios.
Uso: python3 tests/aviso-aeroporto-4_109_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9180'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1366,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}")
      def assume(un,num,base): pg.evaluate("([u,n,b])=>{const d=VOPSProgramacao.iso(new Date()),id=progAssumir({num:n,etd:'10:00',prefix:'PR-JJK',cia:'Omni',unit:u,dests:[{c:u,n:''}]},d,b);abrirVoo(id)}",[un,num,base]); pg.wait_for_timeout(450)
      av=pg.locator('#sai-av'); tab=lambda t:(pg.evaluate("t=>tab(t)",t),pg.wait_for_timeout(150))
      pouso=lambda: pg.evaluate("pouso()")
      assume('MV33','900000001','SBJR'); t=av.inner_text() if av.count() else ''
      ok(nome+': MV33 saindo do Aerojac avisa e usa 2:50','sai de Jacarepaguá' in t and 'mas a MV33 normalmente sai de São Tomé' in t and '2:50' in t and pouso()=='12:50',(t,pouso()))
      if IMG: pg.wait_for_timeout(4500); av.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-aviso.png')
      tab('st'); a=av.count(); tab('md'); ok(nome+': o aviso aparece em Status e Desembarque',a==1 and av.count()==1)
      ok(nome+': nada passa da largura',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      pg.evaluate("decApply('10:10',true)"); ok(nome+': decolagem real calcula o pouso com 2:50',pouso()=='13:00',pouso())
      av.locator('select').select_option('SBFS'); pg.wait_for_timeout(150); ok(nome+': trocar para São Tomé tira o aviso e usa 1:08',av.count()==0 and pouso()=='11:18',pouso())
      pg.locator('.sai-c select').select_option('SBJR'); pg.wait_for_timeout(150); ok(nome+': voltar para o Aerojac avisa de novo',av.count()==1 and pouso()=='13:00')
      i=av.locator('input'); i.fill('245'); i.dispatch_event('change'); pg.wait_for_timeout(150); ok(nome+': tempo escrito vale para este voo e encerra o aviso',av.count()==0 and pouso()=='12:55' and pg.locator('.sai-c input').input_value()=='2:45',pouso())
      assume('MV33','900000002','SBJR'); av.get_by_role('button',name='Está certo').click(); pg.wait_for_timeout(150); pg.evaluate("()=>{S=JSON.parse(localStorage.getItem('loc6_'+ID));app()}"); pg.wait_for_timeout(300); ok(nome+': Está certo encerra o aviso e fica guardado',av.count()==0 and pouso()=='12:50')
      assume('MV20','900000003','SBJR'); ok(nome+': MV20 no aeroporto de sempre não avisa',av.count()==0 and pouso()=='11:33')
      assume('MV20','900000004','SBMI'); ok(nome+': MV20 saindo de Maricá avisa',av.count()==1 and 'sai de Maricá' in av.inner_text())
      assume('NS40','900000005','SBJR'); t=av.inner_text(); ok(nome+': unidade sem tempo pede o tempo','não tem o tempo' in t and av.get_by_role('button',name='Está certo').count()==0,t)
      assume('MV33','900000006',''); ok(nome+': sem aeroporto e sem perfil não inventa aviso',av.count()==0 and pouso()=='11:08')
      pg.evaluate("()=>{VOPSPreposto.perfil=()=>({name:'Geralt de Rívia',base:'SBJR'});app()}"); pg.wait_for_timeout(300); ok(nome+': com o aeroporto do perfil, avisa como palpite',av.count()==1 and 'o seu aeroporto é Jacarepaguá' in av.inner_text(),pg.evaluate("[S.m,aeroDe(S.m,S.orig),VOPSPreposto.perfil(),VOPSProgramacao.baseDoVoo(VOPSProgramacao.brIso(S.m.date),S.m,S.orig)]"))
      pg.evaluate("()=>{const d=VOPSProgramacao.iso(new Date());VOPSProgramacao.gravar('SBJR',d,{ts:Date.now(),flights:[{num:'900000009',etd:'23:50',dep:'',prefix:'PR-AOT',model:'AW139',cia:'Omni',unit:'MV32',sit:'previsto',dests:[{c:'FPAB',n:'FPSO Almirante Barroso'}]}]});VOPSAero.escolher('SBJR');nav('dash')}"); pg.wait_for_timeout(400)
      pg.locator('.fl[data-vod=sel]',has_text='23:50').first.click(); pg.wait_for_timeout(200); ok(nome+': Dashboard avisa antes de assumir','normalmente sai de Maricá' in pg.locator('.card.sel').inner_text(),pg.locator('.card.sel').inner_text()[:300])
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
