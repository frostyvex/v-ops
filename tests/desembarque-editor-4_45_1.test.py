"""Editor do modelo de desembarque (4.45.1): carro e número na mesma linha, lixeira pequena ao lado do destino e campos do mesmo tamanho.
Uso: python3 tests/desembarque-editor-4_45_1.test.py <pasta-do-app> [porta]   Capturas em /tmp/editor_*.png"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8945'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const g=(d,...n)=>n.map(x=>({n:x,d,s:0}));
 localStorage.setItem('loc6t','d');
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
 cars:[{n:'115',p:g('Aeroporto Galeão - GIG','Jinx de Zaun','Yennefer de Vengerberg')},{n:'146',p:[...g('Rodoviária Novo Rio','Levi Ackerman','Satoru Gojo','Astarion Ancunin'),...g('Shopping Estrada Campos','Johnny Silverhand')]}],fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
GEO="""()=>{const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,r:b.right,b:b.bottom}},q=(e,s)=>r(e.querySelector(s));
 return {v:[...document.querySelectorAll('.vops-disemb-vehicle')].map(v=>({num:q(v,'[data-vops-visual=vehicle-number]'),fim:q(v,'.vops-disemb-vehicle-title .vops-disemb-del'),
  rot:(()=>{const g=document.createRange();g.selectNodeContents(v.querySelector('.vops-disemb-vehicle-title label').firstChild);return r(g)})(),
  g:[...v.querySelectorAll('.vops-disemb-group')].map(g=>({p:q(g,'textarea'),d:q(g,'input'),x:q(g,'button')}))})),
  corte:[...document.querySelectorAll('.vops-disemb-editor textarea')].some(t=>t.scrollHeight>t.clientHeight+1),
  hs:[...new Set([...document.querySelectorAll('.vops-disemb-editor-body input,.vops-disemb-editor-body button')].map(e=>Math.round(e.getBoundingClientRect().height)))],
  fonte:Math.min(...[...document.querySelectorAll('.vops-disemb-field')].map(e=>parseFloat(getComputedStyle(e).fontSize))),
  larg:document.documentElement.scrollWidth<=innerWidth+1}}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,d)
def meio(a): return a['y']+a['h']/2
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('pc',1100,900),('celular',390,844)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2).new_page(); pg.set_default_timeout(5000); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(400); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(700); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(600); pg.evaluate("S.tab='md';save();app()"); pg.wait_for_timeout(400)
      pg.add_style_tag(content='.foto body>*:not(#app):not(main){visibility:hidden!important}.foto .vops-disemb-editor{visibility:visible}'); pg.evaluate("document.documentElement.classList.add('foto')")
      pg.locator('.vops-disemb-editor').screenshot(path=f'/tmp/editor_{nome}.png')
      pg.evaluate("document.documentElement.classList.remove('foto')")
      if '--foto' in sys.argv: continue
      g=pg.evaluate(GEO); gs=[x for v in g['v'] for x in v['g']]
      ok(f'[{nome}] 2 veículos e 3 grupos',len(g['v'])==2 and len(gs)==3)
      ok(f'[{nome}] rótulo do carro e número na mesma linha',all(abs(meio(v['rot'])-meio(v['num']))<4 and v['rot']['r']<=v['num']['x'] for v in g['v']))
      ok(f'[{nome}] lixeira quadrada ao lado do destino',all(abs(x['x']['w']-x['x']['h'])<1 and abs(x['x']['y']-x['d']['y'])<1 and x['x']['x']>=x['d']['r'] for x in gs))
      if nome=='pc': ok('[pc] passageiros e destino alinhados no topo',all(abs(x['p']['y']-x['d']['y'])<1 for x in gs))
      ok(f'[{nome}] um passageiro: caixa da altura do destino',abs(gs[2]['p']['h']-gs[2]['d']['h'])<1)
      ok(f'[{nome}] todos os nomes aparecem sem rolagem',not g['corte'])
      ok(f'[{nome}] campos e botões com a mesma altura',g['hs']==[46],g['hs'])
      ok(f'[{nome}] rótulos de pelo menos 15px',g['fonte']>=15,g['fonte'])
      ok(f'[{nome}] sem rolagem lateral',g['larg'])
      pg.click('[aria-label="Remover grupo 1 do veículo 2"]'); pg.wait_for_timeout(200)
      n=lambda: pg.evaluate("S.vopsVisualEdit.data.vehicles[1].groups.map(g=>g.destination).join('|')")
      ok(f'[{nome}] lixeira remove só aquele grupo',n()=='Shopping Estrada Campos',n())
      pg.click('#ud button'); pg.wait_for_timeout(200)
      ok(f'[{nome}] Desfazer devolve o grupo no lugar',n()=='Rodoviária Novo Rio|Shopping Estrada Campos',n())
      t=pg.locator('.vops-disemb-editor textarea').nth(2); h=t.bounding_box()['height']; t.press('End'); t.press('Enter'); t.type('Triss Merigold')
      ok(f'[{nome}] a caixa cresce ao digitar outro nome',t.bounding_box()['height']>h)
      ok(f'[{nome}] nome digitado vai para o modelo',pg.evaluate("S.vopsVisualEdit.data.vehicles[1].groups[1].passengers.length")==2)
      pg.context.close()
    ok('Sem erros de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
