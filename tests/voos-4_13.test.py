"""Testes da versão 4.13.0: na tela Voos, Abrir/Relatório/Apagar ficam em UMA linha (.vrow).
Uso: python3 tests/voos-4_13.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8889'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate');document.querySelectorAll('[id*=splash],[class*=splash]').forEach(e=>e.remove())"
SEED="""()=>{[['a',0],['b',0],['c',1]].forEach(([id,fr])=>localStorage.setItem('loc6_'+id,JSON.stringify({m:{date:'05/12/2026',etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[],ret:[],man:{},cars:[],fin:0,ok:true,tab:'ck',free:fr})));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27 · PR-OOV',d:'2026-12-05',a:'501',h:'07:30',f:0,z:0},{id:'b',t:'BAC · PR-XYZ',d:'2026-12-05',a:'502',h:'09:10',f:0,z:1},{id:'c',t:'Locatrans (livre)',d:'2026-12-05',a:'',h:'10:00',f:1,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
INFO="""()=>[...document.querySelectorAll('#lv .vrow')].map(r=>{const bs=[...r.querySelectorAll('button')];return {n:bs.length,tops:bs.map(b=>b.getBoundingClientRect().top),sw:r.scrollWidth,cw:r.clientWidth,h:r.getBoundingClientRect().height,txt:bs.map(b=>b.innerText.trim()),cortado:bs.filter(b=>b.scrollWidth>b.clientWidth).map(b=>b.innerText.trim())}})"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H in [(360,800),(390,844)]:
      tag=f'[{W}x{H}] '
      pg=b.new_context(viewport={'width':W,'height':H}).new_page()
      pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)))
      pg.on('console',lambda m:errs.append('console: '+m.text) if (m.type=='error' and 'Failed to load resource' not in m.text) else None)
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(400); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(2000); pg.evaluate(G)
      pg.evaluate("document.documentElement.style.removeProperty('--z')"); pg.evaluate("lista()"); pg.wait_for_timeout(500)
      ok(tag+'--z = 1',pg.evaluate("document.documentElement.style.getPropertyValue('--z')")=='')
      info=pg.evaluate(INFO)
      ok(tag+'3 cartões, cada um com uma .vrow (a antiga linha .row não é mais usada nos botões)',len(info)==3 and pg.evaluate("document.querySelectorAll('#lv .cd .row').length")==0,str(len(info)))
      ok(tag+'voos normais têm 3 botões (Abrir, Relatório, Apagar) e o livre tem 2 (Abrir, Apagar)',[r['n'] for r in info]==[3,3,2] or sorted(r['n'] for r in info)==[2,3,3],str([r['txt'] for r in info]))
      for i,r in enumerate(info):
        ok(tag+f'.vrow #{i+1}: todos os botões com o mesmo top',len(set(r['tops']))==1,str(r['tops']))
        ok(tag+f'.vrow #{i+1}: scrollWidth <= clientWidth',r['sw']<=r['cw'],f"{r['sw']} vs {r['cw']}")
        ok(tag+f'.vrow #{i+1}: nenhum texto de botão cortado a 100%',r['cortado']==[],str(r['cortado']))
      ok(tag+'voo livre não tem o botão Relatório',pg.evaluate("[...document.querySelectorAll('#lv .cd')].filter(c=>/livre/i.test(c.innerText)).every(c=>![...c.querySelectorAll('button')].some(b=>/Relat/.test(b.innerText)))"))
      # Apagar -> Confirmar? sem mudar a altura da linha
      h0=info[0]['h']
      pg.evaluate("[...document.querySelectorAll('#lv .vrow')][0].querySelector('button[onclick*=\"dataset.c\"]').click()"); pg.wait_for_timeout(400)
      a=pg.evaluate(INFO)[0]
      ok(tag+'tocar em Apagar troca o texto para "Confirmar?"',any('Confirmar?' in t for t in a['txt']),str(a['txt']))
      ok(tag+'altura da linha não muda ao confirmar',abs(a['h']-h0)<0.5,f"{h0} -> {a['h']}")
      ok(tag+'continua em uma linha depois de "Confirmar?"',len(set(a['tops']))==1 and a['sw']<=a['cw'],str(a['tops']))
      ok(tag+'"Confirmar?" não fica cortado',a['cortado']==[],str(a['cortado']))
      ok(tag+'nada foi apagado só com o primeiro toque',pg.evaluate("JSON.parse(localStorage.getItem('loc6i')).length")==3)
      pg.screenshot(path=f'/tmp/voos_{W}.png')
    ok('Nenhum erro de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res))
