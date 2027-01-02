"""V-OPS 4.136.0 no navegador: lista com dois nomes na janela "Abrir" e o botão do administrador. Pessoas fictícias.
Uso: python3 tests/nomes-colegas-4_136_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9210'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1440,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.set_default_timeout(4000); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}")
      pg.evaluate("""()=>{window.QE={uid:'ciri',adm:false,ligado:true,semRegra:false,le:true,envia:false};window.LI=0;window.FA=false;
        Object.assign(VOPSCloud.nomes,{estado:()=>QE,ler:async()=>{LI++;if(FA)throw 1;return {voos:{'900000001':{un:'MV32',etd:'23:50',base:'SBMI',ida:['GERALT RIVIA','JUDY ALVAREZ','JINX ZAUN','JINX ZAUN','MIKASA ACKERMAN','TANJIRO KAMADO']}}}},ligar:async s=>{QE.ligado=s}});
        const V=(n,h,p)=>({num:n,etd:h,dep:'',prefix:p,model:'AW139',cia:'Omni',unit:'MV32',sit:'previsto',dests:[{c:'FPAB',n:'FPSO Almirante Barroso'}]});
        VOPSProgramacao.gravar('SBMI',VOPSProgramacao.iso(new Date()),{ts:Date.now(),flights:[V('900000001','23:50','PR-JJK'),V('900000002','23:55','PR-LOL')]});VOPSAero.escolher('SBMI');nav('dash')}"""); pg.wait_for_timeout(400)
      abre=lambda h:(pg.locator('.flw',has_text=h).locator('.vab').click(),pg.wait_for_timeout(200)); nm=pg.locator('#vod-nm'); fecha=lambda:pg.keyboard.press('Escape')
      ok(nome+': abrir o Dashboard não gasta leitura',pg.evaluate('LI')==0)
      abre('23:50'); t=nm.inner_text(); ok(nome+': mostra os passageiros com dois nomes','(6)' in t and 'GERALT RIVIA' in t,t); ok(nome+': homônimos avisam','2 pessoas com estes nomes' in t,t)
      ok(nome+': cabe na janela',pg.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.vod-ov .bxx'))"))
      if IMG: nm.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-nomes.png')
      fecha(); abre('23:55'); ok(nome+': sem lista não diz que a pessoa não voa','não quer dizer' in nm.inner_text(),nm.inner_text()); ok(nome+': dois voos, uma leitura só',pg.evaluate('LI')==1); fecha()
      pg.evaluate('QE.le=false'); abre('23:50'); ok(nome+': quem não foi aprovado não vê nada',nm.count()==0); fecha()
      pg.evaluate("()=>{QE.uid='vi';QE.le=true;FA=true}"); abre('23:50'); ok(nome+': sem internet avisa','Não consegui' in nm.inner_text(),nm.inner_text()); fecha()
      pg.evaluate("()=>{QE.ligado=false;QE.adm=true;nav('cfg')}"); c=pg.locator('#vops-nomes-cfg'); pg.wait_for_timeout(200)
      ok(nome+': administrador vê o botão, desligado','desligada' in c.inner_text() and 'ok da empresa' in c.inner_text(),c.inner_text())
      if IMG: c.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-ligar.png')
      c.locator('button').click(); pg.wait_for_timeout(200); ok(nome+': liga',pg.evaluate('QE.ligado') is True)
      pg.evaluate("()=>{QE.adm=false;VOPSNomes.pinta()}"); ok(nome+': colega não vê o botão',c.inner_text()=='')
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
