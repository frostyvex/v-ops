"""Teste 4.26.0 no navegador: toda ação que apaga exige segunda confirmação (segundo toque no mesmo botão) e carro/passageiro/linha da prévia têm Desfazer.
Uso: python3 tests/apagar-4_26.test.py <pasta-do-app> [porta]   (Chromium/Playwright; leva ~20 s porque espera 4 s de verdade)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8926'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV22',atend:'501',cia:'Omni',prefix:'PR-OON'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:''}],ret:[],
  man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV22',d:'',a:'501',h:'07:30',f:0,z:0}]))}"""
CARROS="[{n:'144',p:[{n:'Alex',d:'Niterói',s:1},{n:'Andre',d:'Niterói',s:2}]},{n:'145',p:[{n:'Juliana',d:'Rio das Ostras',s:0}]}]"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def cars(pg): return pg.evaluate("S.cars.map(c=>c.n+':'+c.p.map(p=>p.n).join('+'))")
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900},device_scale_factor=2).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(800); pg.evaluate(G); pg.evaluate(SPLASH)
    pg.evaluate("S.tab='md';save();app()"); pg.wait_for_timeout(300)
    pg.evaluate(f"S.cars={CARROS};save();md()"); pg.wait_for_timeout(300)
    antes=cars(pg); ok('cenário: 2 carros com passageiros',antes==['144:Alex+Andre','145:Juliana'],str(antes))
    ic=pg.evaluate("['delCar(0)','delPaxCar(0,0)','delPaxCar(0,1)'].map(k=>{const b=document.querySelector('button[onclick*=\"'+k+'\"]');const u=b&&b.querySelector('svg use');return !!u&&u.getAttribute('href')==='#i-trash'})")
    ok('os botões de remover (carro e passageiros) continuam com o ícone da lixeira',all(ic),str(ic))
    # ----- carro: 1 toque
    bt='button[onclick*="delCar(0)"]'
    pg.click(bt); pg.wait_for_timeout(300)
    ok('carro: 1 toque NÃO apaga nada',cars(pg)==antes)
    ok('carro: o botão fica vermelho e mostra "Confirma?"',pg.evaluate("(()=>{const b=document.querySelector('button.cf[onclick*=\"delCar(0)\"]');if(!b)return false;const s=getComputedStyle(b),a=getComputedStyle(b,'::after');return s.backgroundColor==='rgb(220, 38, 38)'&&a.content.includes('Confirma?')})()"))
    pg.evaluate("document.querySelector('button.cf').closest('.cd').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/apagar_confirma_carro.png')
    pg.wait_for_timeout(4400)
    ok('carro: depois de 4 s volta ao normal (sem vermelho)',pg.locator('button.cf').count()==0 and cars(pg)==antes)
    # ----- carro: 2 toques apagam e aparece Desfazer
    pg.click(bt); pg.wait_for_timeout(200); pg.click('button.cf[onclick*="delCar(0)"]'); pg.wait_for_timeout(400)
    ok('carro: 2 toques apagam o carro 144',cars(pg)==['145:Juliana'],str(cars(pg)))
    ok('carro: aparece o aviso "Carro removido" com o botão Desfazer',pg.evaluate("document.body.textContent.includes('Carro removido')")and pg.locator('button:has-text("Desfazer")').count()>=1)
    ok('carro: o voo continua aberto (S.fin = 0)',pg.evaluate("S.fin")==0)
    pg.click('button:has-text("Desfazer")'); pg.wait_for_timeout(400)
    ok('carro: Desfazer devolve o carro na mesma posição (144 antes do 145)',cars(pg)==antes,str(cars(pg)))
    # ----- passageiro do carro (390 px)
    pb='button[onclick*="delPaxCar(0,1)"]'
    pg.evaluate("document.querySelector('%s').scrollIntoView({block:'center'})"%pb); pg.wait_for_timeout(200)
    pg.click(pb); pg.wait_for_timeout(300)
    ok('passageiro (390 px): 1 toque não apaga e mostra "Confirma?" em vermelho',cars(pg)==antes and pg.evaluate("(()=>{const b=document.querySelector('button.cf[onclick*=\"delPaxCar(0,1)\"]');if(!b)return false;return getComputedStyle(b).backgroundColor==='rgb(220, 38, 38)'&&getComputedStyle(b,'::after').content.includes('Confirma?')})()"))
    ok('passageiro (390 px): o botão não estoura a linha (cabe na tela)',pg.evaluate("(()=>{const r=document.querySelector('button.cf').getBoundingClientRect();return r.right<=innerWidth&&r.width>=60&&document.documentElement.scrollWidth<=innerWidth+1})()"),str(pg.evaluate("Math.round(document.querySelector('button.cf').getBoundingClientRect().width)")))
    pg.screenshot(path='/tmp/apagar_confirma_pax.png')
    pg.click('button.cf'); pg.wait_for_timeout(400)
    ok('passageiro: 2º toque apaga Andre e aparece "Passageiro removido do carro"',cars(pg)==['144:Alex','145:Juliana'] and pg.evaluate("document.body.textContent.includes('Passageiro removido do carro')"))
    pg.click('button:has-text("Desfazer")'); pg.wait_for_timeout(400)
    ok('passageiro: Desfazer devolve na mesma posição',cars(pg)==antes,str(cars(pg)))
    # ----- tocar em outro botão enquanto um espera confirmação: cada botão tem a sua confirmação
    pg.click('button[onclick*="delPaxCar(0,0)"]'); pg.wait_for_timeout(200)
    ok('um passageiro pedindo confirmação não apaga outro',cars(pg)==antes and pg.locator('button.cf').count()==1)
    pg.wait_for_timeout(4400)
    # ----- o caso que importa: só sobra gente concluída depois de apagar o item pendente → NÃO finaliza sozinho
    pg.evaluate("S.cars=[{n:'144',p:[{n:'Alex',d:'Niterói',s:1},{n:'Andre',d:'Niterói',s:2}]},{n:'145',p:[{n:'Juliana',d:'Rio das Ostras',s:0}]}];S.fin=0;S.reab=0;save();md()"); pg.wait_for_timeout(500)
    ok('cenário: um passageiro pendente (Juliana) e o resto concluído; voo aberto',pg.evaluate("S.fin")==0)
    pg.click('button[onclick*="delCar(1)"]'); pg.wait_for_timeout(200); pg.click('button.cf[onclick*="delCar(1)"]'); pg.wait_for_timeout(1500)
    e=pg.evaluate("({fin:S.fin,reab:S.reab||0,n:S.cars.length})")
    ok('apagar o carro pendente (sobra tudo concluído) NÃO finaliza o voo sozinho e marca reab = 1',e['fin']==0 and e['reab']==1 and e['n']==1,str(e))
    pg.click('button:has-text("Desfazer")'); pg.wait_for_timeout(500)
    ok('Desfazer devolve o carro pendente e o voo segue aberto',pg.evaluate("S.cars.length")==2 and pg.evaluate("S.fin")==0)
    # ----- tudo concluído + apagar um item não finaliza o voo sozinho
    pg.evaluate("S.cars=[{n:'144',p:[{n:'Alex',d:'Niterói',s:1},{n:'Andre',d:'Niterói',s:2}]},{n:'145',p:[{n:'Juliana',d:'Rio das Ostras',s:1}]}];S.fin=0;S.reab=0;save();md()"); pg.wait_for_timeout(1200)
    fin1=pg.evaluate("S.fin")
    pg.evaluate("reabrir()"); pg.wait_for_timeout(300)
    pg.click('button[onclick*="delPaxCar(1,0)"]'); pg.wait_for_timeout(200); pg.click('button.cf'); pg.wait_for_timeout(800)
    ok('com tudo concluído, apagar um item do voo reaberto NÃO finaliza o voo sozinho',pg.evaluate("S.fin")==0,f'fin antes={fin1} depois={pg.evaluate("S.fin")}')
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
