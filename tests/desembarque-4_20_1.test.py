"""Testes da versão 4.20.1: cartão de desembarque mais compacto (Passageiro/Destino com o campo ao lado, Ditar e Remover na mesma linha, sem resumo repetido).
Uso: python3 tests/desembarque-4_20_1.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)
Tira capturas em /tmp/desemb_*.png (celular 390px e tablet 1000px)."""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8921'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
 cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
# mede a geometria dos 3 passageiros: mesma linha = diferença de centro vertical pequena
GEO="""()=>[...document.querySelectorAll('#v .px')].map(px=>{const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,w:b.width,cy:b.y+b.height/2,y:b.y,h:b.height}};
 const rows=[...px.querySelectorAll(':scope>.row')],lb=[...px.querySelectorAll('.lb')];
 return {h:px.getBoundingClientRect().height,nrows:rows.length,txtLb:lb.map(x=>x.textContent.trim()),
  nome:r(px.querySelector('input[id^=cn]')),dest:r(px.querySelector('input[id^=cd]')),
  lbN:r(lb[0]),lbD:r(lb[1]),mics:[...px.querySelectorAll('.mic')].map(r),
  rem:r([...px.querySelectorAll('button')].find(b=>(b.getAttribute('onclick')||'').includes('delPaxCar('))),
  resumo:!!px.querySelector('b')||!!px.querySelector('.sm')||px.textContent.includes('📍')}})"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def mesma(a,b,tol=14): return abs(a['cy']-b['cy'])<=tol
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',390,844),('tablet',1000,800)]:
      pg=b.new_context(viewport={'width':W,'height':H}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700)
      pg.evaluate("S.tab='md';save();app()"); pg.wait_for_timeout(400)
      pg.evaluate("S.cars=[{n:'144',p:[{n:'Alex',d:'Niterói',s:0},{n:'Andre',d:'Niterói',s:0},{n:'Juliana',d:'Rio das Ostras',s:0}]}];save();md()"); pg.wait_for_timeout(400)
      g=pg.evaluate(GEO); pg.screenshot(path=f'/tmp/desemb_{nome}.png',full_page=True)
      ok(f'[{nome}] 3 passageiros desenhados',len(g)==3)
      ok(f'[{nome}] rótulos Passageiro e Destino presentes',all(x['txtLb']==['Passageiro','Destino'] for x in g),str(g[0]['txtLb']))
      ok(f'[{nome}] Passageiro: rótulo, campo, Ditar e Remover na MESMA linha',all(mesma(x['lbN'],x['nome']) and mesma(x['nome'],x['mics'][0]) and mesma(x['nome'],x['rem']) for x in g))
      ok(f'[{nome}] Destino: rótulo, campo e Ditar na MESMA linha',all(mesma(x['lbD'],x['dest']) and mesma(x['dest'],x['mics'][1]) for x in g))
      ok(f'[{nome}] campo fica À DIREITA do rótulo (não embaixo)',all(x['nome']['x']>x['lbN']['x']+x['lbN']['w']-4 and x['dest']['x']>x['lbD']['x']+x['lbD']['w']-4 for x in g))
      ok(f'[{nome}] campos de nome e destino com a mesma largura e alinhados',all(abs(x['nome']['x']-x['dest']['x'])<=2 for x in g))
      cabe=pg.evaluate("(()=>{const i=document.querySelector('#cn0_0');const o=i.value;i.value='Ezreal Loiro Souza';const a=i.scrollWidth<=i.clientWidth+1;i.value='Ezreal Loiro';const b=i.scrollWidth<=i.clientWidth+1;const d=document.querySelector('#cd0_0');d.value='Rodoviária Novo Rio';const c=d.scrollWidth<=d.clientWidth+1;i.value=o;d.value='Niterói';return [a,b,c]})()")
      rl=pg.evaluate("[...document.querySelectorAll('#v .px .lb')].every(l=>l.scrollWidth<=l.clientWidth+1)")
      ok(f'[{nome}] rótulos Passageiro/Destino cabem inteiros',rl)
      ok(f'[{nome}] cabe "Ezreal Loiro" no campo de nome e "Rodoviária Novo Rio" no de destino sem cortar',cabe[1] and cabe[2],f"{cabe} (3º valor: nome com 3 palavras cabe? {cabe[0]})" + f" nome={g[0]['nome']['w']:.0f}px destino={g[0]['dest']['w']:.0f}px")
      ok(f'[{nome}] sem linha de resumo repetida (nome em negrito + 📍 destino)',not any(x['resumo'] for x in g))
      ok(f'[{nome}] só 3 linhas por passageiro (nome, destino, Chegou/Dispensou)',all(x['nrows']==3 for x in g),str([x['nrows'] for x in g]))
      ok(f'[{nome}] nada estoura a largura da tela (sem rolagem lateral)',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
      print(f'  [{nome}] altura de cada passageiro: {[round(x["h"]) for x in g]}px · nome={g[0]["nome"]["w"]:.0f}px')
      # campos mostram os valores
      v=pg.evaluate("[...document.querySelectorAll('#v .px')].map(p=>[p.querySelector('input[id^=cn]').value,p.querySelector('input[id^=cd]').value])")
      ok(f'[{nome}] campos mostram nome e destino',v==[['Alex','Niterói'],['Andre','Niterói'],['Juliana','Rio das Ostras']],str(v))
      if nome=='celular':
        # funcionamento: digitar, Ditar existe, Chegou/Dispensou, Remover
        pg.fill('#cn0_0','alex souza'); pg.press('#cn0_0','Tab'); pg.wait_for_timeout(300)
        ok('Digitar o nome continua funcionando e salva',pg.evaluate("S.cars[0].p[0].n")=='Alex Souza')
        pg.fill('#cd0_0','Niterói'); pg.press('#cd0_0','Tab'); pg.wait_for_timeout(300)
        ok('Digitar o destino continua funcionando',bool(pg.evaluate("S.cars[0].p[0].d")))
        ok('Botões Ditar mantêm os ids dos campos (cn/cd)',pg.evaluate("[...document.querySelectorAll('#v .px')[0].querySelectorAll('.mic')].map(m=>m.dataset.micc).join()")=='cn0_0,cd0_0')
        ok('Datalists de passageiro e destino continuam ligadas',pg.evaluate("document.querySelector('#cn0_0').getAttribute('list')==='dl-p'&&document.querySelector('#cd0_0').getAttribute('list')==='dl-d'"))
        pg.click('button[onclick="s2(0,1,1)"]'); pg.wait_for_timeout(250)
        ok('Chegou continua funcionando',pg.evaluate("S.cars[0].p[1].s")==1)
        pg.click('button[onclick="s2(0,1,2)"]'); pg.wait_for_timeout(250)
        ok('Dispensou continua funcionando',pg.evaluate("S.cars[0].p[1].s")==2)
        pg.click('button[onclick*="delPaxCar(0,2)"]'); pg.wait_for_timeout(250)
        ok('4.26: o 1º toque em Remover só pede confirmação (nada some)',pg.evaluate("S.cars[0].p.length")==3 and pg.locator('button.cf').count()==1)
        pg.click('button[onclick*="delPaxCar(0,2)"]'); pg.wait_for_timeout(250)
        ok('Remover tira o passageiro',pg.evaluate("S.cars[0].p.length")==2 and pg.evaluate("S.cars[0].p.map(p=>p.n).join()")=='Alex Souza,Andre')
      pg.context.close()
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
