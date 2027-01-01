"""V-OPS 4.54.0 no navegador: conforto visual. Voos fictícios.
Uso: python3 tests/visual-4_52_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8967'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
SEED="""t=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),br=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear(),man={ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}};
 localStorage.setItem('loc6t',t);localStorage.setItem('loc6_a',JSON.stringify({m:{date:br,etd:'23:30',unit:'MV27',atend:'900001',cia:'Omni',prefix:'PR-JJK'},ida:[{n:'Jinx de Zaun',e:'MODEC'},{n:'Levi Ackerman',e:'MODEC'}],ret:[{n:'Triss Merigold',e:'MODEC'}],man,cars:[{n:'115',p:[{n:'Triss Merigold',d:'Niterói',s:0}]}],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),a:'900001',h:'23:30',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
LARG="document.documentElement.scrollWidth<=innerWidth+1"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H,t in [(390,844,'d'),(360,740,''),(1366,768,'d')]:
      cel=W<768; tag=f'[{W}] '; pg=b.new_context(viewport={'width':W,'height':H},service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate(SEED,t); pg.reload(); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('inicio')}"); pg.wait_for_timeout(250)
      for v in ['inicio','dash','voos','novo','prox','cfg','unid','manual']:
        pg.evaluate("v=>nav(v)",v); pg.wait_for_timeout(120); ok(tag+v+' sem rolagem lateral',pg.evaluate(LARG))
      if cel:
        ok(tag+'cabeçalho ocupa até 138px',pg.evaluate("document.getElementById('top').offsetHeight")<=138,pg.evaluate("document.getElementById('top').offsetHeight"))
        ok(tag+'a hora aparece inteira',pg.evaluate("(()=>{const e=document.getElementById('vclk');return e.scrollWidth<=e.clientWidth+1&&/\\d\\d:\\d\\d:\\d\\d/.test(document.getElementById('vhoras').textContent)})()"))
        ok(tag+'menu de baixo: nenhum nome quebra ou vaza',pg.evaluate("[...document.querySelectorAll('.bi')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.querySelector('span').getBoundingClientRect().height<24)"))
        pg.click('#vbell'); pg.wait_for_timeout(150); pg.evaluate("closeSheet()"); pg.click('#vbn [data-n=mais]'); pg.wait_for_timeout(150)
        ok(tag+'Mais mostra o menu mesmo depois de abrir o sininho','Mais opções' in pg.inner_text('#vsheet') and pg.locator('#vsheet .ni').count()==8,pg.inner_text('#vsheet')[:80]); pg.evaluate("closeSheet()")
      else: ok(tag+'menu lateral mostra Configurações sem rolar',pg.evaluate("document.querySelector('#vsn [data-n=cfg]').getBoundingClientRect().bottom<=innerHeight"))
      pg.evaluate("nav('unid');document.querySelectorAll('.grp').forEach(d=>d.open=true)"); u=pg.locator('.und').first; h=u.bounding_box()['height']; u.locator('summary').click(); ok(tag+'unidade abre ao tocar',u.bounding_box()['height']>h+60 and 'prepostos' in u.inner_text())
      pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(450)
      for a in ['ck','st','cm','md','lo']:
        pg.evaluate("a=>tab(a)",a); pg.wait_for_timeout(150); ok(tag+'aba '+a+' sem rolagem lateral',pg.evaluate(LARG))
        ok(tag+'aba '+a+': V-Drops na linha da data, nada flutuando',pg.locator('.vinf .so-vdrops').count()==1 and pg.locator('#v-drops-launch').count()==0)
      pg.evaluate("tab('md')"); pg.wait_for_timeout(150); ok(tag+'um só seletor Modec | Locatrans',pg.evaluate("[...document.querySelectorAll('#app button')].filter(b=>b.textContent.trim()==='Locatrans').length")==1)
      ok(tag+'remover é um quadrado',pg.evaluate("[...document.querySelectorAll('#v button.rm')].every(b=>Math.abs(b.offsetWidth-b.offsetHeight)<=4)"))
      ok(tag+'nenhum botão com seta que não diz nada',pg.evaluate("[...document.querySelectorAll('button use')].filter(u=>u.getAttribute('href')==='#i-chev'&&!u.closest('.tile,#vod')).length")==0)
      pg.evaluate("tab('ck')"); pg.wait_for_timeout(150); c=pg.locator('#v .px input[type=checkbox]').first; c.check(); pg.wait_for_timeout(150); ok(tag+'marcar check-in funciona',pg.evaluate("S.ida[0].k")==1)
      pg.evaluate("finalizar()"); pg.wait_for_timeout(150); ok(tag+'voo finalizado ainda abre o V-Drops',pg.locator('.vinf .so-vdrops').is_enabled())
      pg.click('.vinf .so-vdrops'); pg.wait_for_timeout(200); tx=pg.inner_text('#v-drops-modal'); ok(tag+'V-Drops com nomes de gente, não de código','Data e hora do voo' in tx and 'dataVoo' not in tx and 'descMalote' not in tx)
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
