"""V-OPS 4.92.0 no navegador: Unidades por dono do poço, empresa embaixo, segunda opção de carro.
Uso: python3 tests/unidades-por-dono-4_92_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9110'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1366,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600)
      abre=lambda: (pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('unid')}"),pg.wait_for_timeout(300))
      abre(); g=pg.locator('.grp:has(>.ugr)')
      ok(nome+': donos na ordem',[x.split(' (')[0] for x in g.locator(':scope>summary').all_inner_texts()]==['Petrobras','Equinor','TotalEnergies','Outros, para classificar'],g.locator(':scope>summary').all_inner_texts())
      ok(nome+': empresas de cada dono',[g.nth(i).locator('.usb').all_text_contents() for i in range(3)]==[['MODEC (12)','SBM (4)','Petrobras (34)'],['MODEC (1)','ASA Brasil (1)'],['MODEC (1)','MMS (1)']])
      ok(nome+': North Ocean com a MMS a confirmar','a confirmar' in pg.locator('.und',has_text='North Ocean').text_content())
      ok(nome+': tudo começa recolhido, só os donos à vista',pg.locator('.grp:has(.und[data-q])[open]').count()==0 and not pg.locator('.und[data-q]:visible').count())
      if IMG: pg.screenshot(path=f'{IMG}/{nome}-recolhido.png')
      g.first.locator(':scope>summary').click(); ok(nome+': dono aberto mostra as empresas, ainda recolhidas',g.first.locator('.usb:visible').count()==3 and not pg.locator('.und[data-q]:visible').count())
      g.first.locator('.usb').first.click(); ok(nome+': empresa aberta mostra só as unidades dela',pg.locator('.und[data-q]:visible').count()==12)
      u=pg.locator('.und',has_text='MV20').first; u.locator('summary').first.click(); t=u.inner_text()
      ok(nome+': 3Marc padrão e Locatrans segunda opção','(padrão): 3Marc' in t and '(2ª opção): Locatrans' in t,t)
      ok(nome+': aeroporto de costume na linha e dentro',u.locator('summary span').inner_text()=='sai de Jacarepaguá' and 'Normalmente sai de: Jacarepaguá' in t and 'Tempo de voo: 1:33' in t,t)
      ok(nome+': nada passa da largura',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      x=pg.locator('.und',has_text='MV33').first; x.locator('summary').first.click(); t=x.inner_text()
      ok(nome+': MV33 com o tempo do Offvoos, a confirmar','aproximado: 1:08' in t and 'a confirmar' in t and 'Aerojac, perto de 2:50' in t,t)
      r=pg.evaluate("()=>{const f=u=>{S={m:{unit:u,etd:'10:00'},op21:{depReal:'10:05'}};S.pouso='';const t=hm(S.op21.depReal)+hm(unTempo()[2]);S.pouso=pad(Math.floor(t/60))+':'+pad(t%60);return decHint()},o=S,r=[f('MV33'),f('MV20')];S=o;return r}")
      ok(nome+': previsão de pouso usa o tempo novo e avisa; MV20 não muda','Pouso calculado: 11:13' in r[0] and 'perto de 2:50' in r[0] and r[1]=='Pouso calculado: 11:38 (decolagem 10:05 + 1:33 de voo)',r)
      if IMG: x.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-mv33.png')
      pg.wait_for_timeout(300); abre(); ok(nome+': o que a pessoa abriu continua aberto',g.first.get_attribute('open') is not None and g.nth(1).get_attribute('open') is None and pg.locator('.und[data-q]:visible').count()==12)
      pg.evaluate("VOPSCloud.isAdmin=()=>true;VOPSCadastro.editar('MV20')"); ok(nome+': administrador edita a segunda opção',pg.input_value('#vcd-logistica2')=='Locatrans')
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
