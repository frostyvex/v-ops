"""V-OPS 4.131.0 no navegador: botão "Abrir" em cada voo do Dashboard. Voos fictícios.
Uso: python3 tests/abrir-voo-4_131_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9190'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('tablet',1280,800),('computador',1440,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}")
      pg.evaluate("""()=>{const V=(n,h,p,u,c,d,s)=>({num:n,etd:h,dep:'',prefix:p,model:'AW139',cia:'Omni',unit:u,sit:s||'previsto',dests:[{c,n:d}]});
        window.VV=[V('900000001','23:50','PR-JJK','MV32','FPAB','FPSO Almirante Barroso'),V('900000002','23:52','PR-LOL','MV27','FPCA','Caraguatatuba','checkin'),V('900000003','23:54','PR-EXO','FPIB','FPIB','Ilhabela','ckfim'),V('900000004','23:56','PR-NCT','MV33','FPAG','Anita Garibaldi','transferido')];
        VOPSProgramacao.gravar('SBMI',VOPSProgramacao.iso(new Date()),{ts:Date.now(),flights:VV});VOPSAero.escolher('SBMI');nav('dash')}""")
      pg.wait_for_timeout(400); n=lambda:pg.evaluate("JSON.parse(localStorage.getItem('loc6i')||'[]').length")
      abre=lambda h:pg.locator('.flw',has_text=h).locator('.vab').click()
      ver=pg.locator('#vod-ver'); antes=n()
      ok(nome+': todo voo da lista tem Abrir',pg.locator('.vab').count()==4,pg.locator('.vab').count())
      ok(nome+': botão de 40px ou mais, dentro da tela',pg.locator('.vab').evaluate_all('a=>a.every(x=>{const r=x.getBoundingClientRect();return r.height>=40&&r.width>=40&&r.right<=innerWidth})'))
      ok(nome+': nome do voo não encosta na situação',pg.evaluate("[...document.querySelectorAll('.flw')].every(f=>{const g=document.createRange();g.selectNodeContents(f.querySelector('.fl>:nth-child(3)'));const a=g.getBoundingClientRect(),c=f.querySelector('.ch').getBoundingClientRect();return a.right<=c.left||a.bottom<=c.top})"))
      if W>900:
        for w in (1000,1280,1341,1366,1440,1501,1560):
          pg.set_viewport_size({'width':w,'height':H}); ok(f'{nome}: etiqueta da situação não cobre o tempo em {w}px',pg.evaluate("[...document.querySelectorAll('.flw')].every(f=>f.querySelector('.ch').getBoundingClientRect().right<=f.querySelector('.fl>:nth-child(7)').getBoundingClientRect().left)"))
        pg.set_viewport_size({'width':W,'height':H})
      if IMG: pg.evaluate("document.querySelector('.tabs').scrollIntoView()"); pg.screenshot(path=f'{IMG}/{nome}-lista.png')
      pg.locator('.vab').first.scroll_into_view_if_needed(); y=pg.evaluate('scrollY'); abre('23:50'); t=ver.inner_text()
      ok(nome+': mostra os detalhes do voo certo','PR-JJK' in t and '900000001' in t and 'Assumir este voo' in t,t)
      ok(nome+': a janela tem o visual do painel',ver.locator('.card').first.evaluate("e=>getComputedStyle(e).borderTopLeftRadius")=='16px')
      ok(nome+': abrir não assume, não salva e não rola a lista',n()==antes and pg.evaluate('scrollY')==y,(n(),antes,pg.evaluate('scrollY'),y))
      ok(nome+': nada passa da largura',pg.evaluate("document.documentElement.scrollWidth<=innerWidth&&(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.vod-ov .bxx'))"))
      ok(nome+': Assumir fica à vista sem rolar',ver.locator('[data-vod=assumirver]').evaluate('e=>{const r=e.getBoundingClientRect();return r.bottom<=e.closest(".bxx").getBoundingClientRect().bottom}'))
      if IMG: pg.screenshot(path=f'{IMG}/{nome}-aberto.png')
      pg.mouse.click(4,4); ok(nome+': fecha tocando fora',ver.count()==0)
      abre('23:56'); ok(nome+': voo transferido abre, sem Assumir','transferido' in ver.inner_text() and ver.locator('[data-vod=assumirver]').count()==0); pg.keyboard.press('Escape'); ok(nome+': Esc fecha',ver.count()==0)
      # a programação muda com a lista velha na tela: a posição aponta para outro voo
      pg.evaluate("()=>VOPSProgramacao.gravar('SBMI',VOPSProgramacao.iso(new Date()),{ts:Date.now(),flights:VV.slice(1)})")
      abre('23:52'); ok(nome+': lista mudou, abre o voo pedido','PR-LOL' in ver.inner_text(),ver.inner_text())
      pg.evaluate("()=>VOPSProgramacao.gravar('SBMI',VOPSProgramacao.iso(new Date()),{ts:Date.now(),flights:VV})")   # volta a mudar com a janela aberta
      ver.locator('[data-vod=assumirver]').click(); pg.wait_for_timeout(700)
      s=pg.evaluate("()=>{const d=VOPSDashboard.dados();return d.mine.map(r=>r.v.num)}")
      ok(nome+': assumir pela janela assume só esse voo',s==['900000002'] and n()==antes+1,(s,n()))
      ok(nome+': painel mostra o voo assumido','PR-LOL' in pg.locator('.card.sel').inner_text()); ok(nome+': painel à vista',pg.locator('.card.sel').evaluate('e=>{const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}'))
      pg.evaluate('scrollTo(0,0)'); pg.locator('.fl[data-vod=sel]',has_text='23:54').click(); pg.wait_for_timeout(700)
      ok(nome+': tocar na linha continua mostrando o painel',pg.locator('.card.sel').evaluate('e=>{const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}'))
      abre('23:52'); pg.wait_for_timeout(500)
      ok(nome+': voo seu abre direto',ver.count()==0 and pg.locator('#vod').count()==0 and pg.evaluate("vopsBridge.id()")==pg.evaluate("JSON.parse(localStorage.getItem('loc6i'))[0].id"))
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
