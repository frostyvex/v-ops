"""Testes da versão 4.12.0: barra de abas em uma linha, sem "?", aba única "Desembarque" com sub-botões Modec | Locatrans.
Uso: python3 tests/abas-4_12.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8891'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate');document.querySelectorAll('[id*=splash],[class*=splash]').forEach(e=>e.remove())"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
MEDE="""()=>{const t=document.querySelector('#tabs'),r=t.getBoundingClientRect(),bs=[...t.querySelectorAll('button')];
 const vis=b=>b.innerText.trim();
 return {n:bs.length,hlp:t.querySelectorAll('.hlp').length,sw:t.scrollWidth,cw:t.clientWidth,
  fora:bs.map(b=>{const q=b.getBoundingClientRect();return (q.left<r.left-0.5||q.right>r.right+0.5||q.top<r.top-0.5||q.bottom>r.bottom+0.5)?vis(b):null}).filter(Boolean),
  cortado:bs.map(b=>b.scrollWidth>b.clientWidth?vis(b)+' ('+b.scrollWidth+'>'+b.clientWidth+')':null).filter(Boolean),
  rotulos:bs.map(b=>vis(b).replace(/\\s+/g,' ')),h:Math.round(r.height),larg:Math.round(r.width),usada:Math.round(bs[bs.length-1].getBoundingClientRect().right-bs[0].getBoundingClientRect().left),
  fonte:getComputedStyle(bs[0]).fontSize,z:document.documentElement.style.getPropertyValue('--z')||'1'}}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H in [(360,800),(390,844),(412,915)]:
      ctx=b.new_context(viewport={'width':W,'height':H}); pg=ctx.new_page()
      pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)))
      pg.on('console',lambda m:errs.append('console: '+m.text) if (m.type=='error' and 'Failed to load resource' not in m.text) else None)
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(2200); pg.evaluate(G)
      pg.evaluate("document.documentElement.style.removeProperty('--z')")
      pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G)
      m=pg.evaluate(MEDE); tag=f'[{W}x{H}] '
      print(tag,m)
      ok(tag+'--z = 1',m['z']=='1')
      ok(tag+'6 botões na barra (Check-in, Status, Comun., Desemb., Voos, cadeado)',m['n']==6,str(m['rotulos']))
      ok(tag+'nenhum botão .hlp ("?") na barra',m['hlp']==0)
      ok(tag+'rótulos esperados',m['rotulos'][:5]==['1 Check-in','2 Status','3 Comun.','4 Desemb.','Voos'],str(m['rotulos']))
      ok(tag+'#tabs sem rolagem lateral (scrollWidth <= clientWidth)',m['sw']<=m['cw'],f"{m['sw']} vs {m['cw']}")
      ok(tag+'cada botão está dentro do retângulo de #tabs',m['fora']==[],str(m['fora']))
      ok(tag+'texto de nenhum botão está cortado (button.scrollWidth <= clientWidth)',m['cortado']==[],str(m['cortado']))
      ok(tag+'barra em UMA linha (altura baixa)',m['h']<=48,str(m['h']))
      pg.screenshot(path=f'/tmp/aba_{W}.png',clip={'x':0,'y':0,'width':W,'height':230})
      # (d) aba Desembarque + sub-botões
      pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>/Desemb/.test(b.textContent)).click()"); pg.wait_for_timeout(500)
      ok(tag+'tocar em Desemb. abre S.tab=md',pg.evaluate("S.tab")=='md')
      sg=pg.evaluate("[...document.querySelectorAll('#v .segd button')].map(b=>b.textContent.trim())")
      ok(tag+'.segd mostra "Modec" e "Locatrans"',sg==['Modec','Locatrans'],str(sg))
      ok(tag+'Desemb. marcada ativa em md',pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>/Desemb/.test(b.textContent)).classList.contains('on')"))
      ok(tag+'.segd é o primeiro item da área da aba',pg.evaluate("document.querySelector('#v').firstElementChild.classList.contains('segd')"))
      pg.evaluate("[...document.querySelectorAll('#v .segd button')].find(b=>b.textContent.trim()==='Locatrans').click()"); pg.wait_for_timeout(500)
      ok(tag+'tocar em Locatrans muda S.tab para "lo"',pg.evaluate("S.tab")=='lo')
      ok(tag+'aba Desemb. continua marcada como ativa em "lo"',pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>/Desemb/.test(b.textContent)).classList.contains('on')"))
      ok(tag+'em "lo" o .segd também é o primeiro item e Locatrans está ativo',pg.evaluate("(()=>{const s=document.querySelector('#v').firstElementChild;return s.classList.contains('segd')&&s.querySelectorAll('button')[1].classList.contains('on')})()"))
      ok(tag+'toque na aba Desemb. estando em "lo" continua em "lo"',(pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>/Desemb/.test(b.textContent)).click()") or True) and pg.evaluate("S.tab")=='lo')
      pg.evaluate("[...document.querySelectorAll('#v .segd button')].find(b=>b.textContent.trim()==='Modec').click()"); pg.wait_for_timeout(400)
      ok(tag+'Modec volta para S.tab="md"',pg.evaluate("S.tab")=='md')
      m2=pg.evaluate(MEDE)
      ok(tag+'barra continua em uma linha e sem corte em Desemb.',m2['sw']<=m2['cw'] and m2['cortado']==[] and m2['fora']==[])
      pg.screenshot(path=f'/tmp/aba_{W}_desemb.png',clip={'x':0,'y':0,'width':W,'height':330})
      # outras abas não ganham sub-botões
      pg.evaluate("tab('st')"); pg.wait_for_timeout(300)
      ok(tag+'abas Check-in/Status/Comun. não têm .segd',pg.evaluate("document.querySelectorAll('#v .segd').length")==0)
      # modo livre: sem sub-botões
      ok(tag+'modo livre: segDes() vazio',pg.evaluate("(()=>{const o=S.free;S.free=1;const r=segDes();S.free=o;return r===''})()"))
      # (e) Manual pelo menu
      pg.evaluate("tab('ck')"); pg.wait_for_timeout(300)
      pg.evaluate("document.querySelector('#vbn button[data-n=mais]').click()"); pg.wait_for_timeout(300)
      pg.evaluate("document.querySelector('#vsheet .ni[data-n=manual]').click()"); pg.wait_for_timeout(600)
      ok(tag+'Manual abre pelo menu (Mais > Manual)',pg.evaluate("!!document.querySelector('.screen[data-view=manual]')&&document.querySelectorAll('.mn-cat').length")>=1)
      ok(tag+'manualAjuda() continua existindo (só o botão saiu)',pg.evaluate("typeof manualAjuda")=='function')
      ctx.close()
    ok('Nenhum erro de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res))
