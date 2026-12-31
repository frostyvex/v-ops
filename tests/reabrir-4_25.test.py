"""Teste 4.25.0 no navegador: o "Reabrir voo" (🔒) não é desfeito pela finalização automática.
Uso: python3 tests/reabrir-4_25.test.py <pasta-do-app> [porta]   (Chromium/Playwright; leva ~50 s porque espera 40 s de verdade, mais que o ciclo de 30 s do AG21)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8925'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV22',atend:'501',cia:'Omni',prefix:'PR-OON'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:''}],ret:[],
  man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
  cars:[{n:'144',p:[{n:'Alex',d:'Niterói',s:0},{n:'Andre',d:'Niterói',s:0}]}],fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV22',d:'',a:'501',h:'07:30',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def est(pg): return pg.evaluate("({fin:S.fin,reab:S.reab||0,salvoFin:JSON.parse(localStorage.getItem('loc6_a')).fin})")
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(900); pg.evaluate(G)
    ok('voo aberto com 2 passageiros pendentes: NÃO finaliza',est(pg)['fin']==0,str(est(pg)))
    # todos como Chegou / Dispensou → finaliza sozinho
    pg.evaluate("S.cars[0].p[0].s=1;S.cars[0].p[1].s=1;save()"); pg.wait_for_timeout(1500)
    e=est(pg); ok('todos "Chegou": o voo finaliza sozinho (S.fin = 1)',e['fin']==1 and e['salvoFin']==1,str(e))
    ok('o cadeado 🔒 aparece',pg.locator('button.lk.on').count()==1)
    # 🔒 reabre; espera 40 s (> 30 s do ciclo do AG21) e confere
    pg.click('button.lk.on'); pg.wait_for_timeout(1500)
    e=est(pg); ok('tocar no 🔒 reabre (S.fin = 0) e marca que foi de propósito (reab = 1)',e['fin']==0 and e['reab']==1,str(e))
    pg.wait_for_timeout(40000)
    e=est(pg); ok('depois de 40 s o voo continua reaberto (S.fin = 0), na memória e no que está salvo',e['fin']==0 and e['salvoFin']==0,str(e))
    ok('o cadeado continua aberto (🔓)',pg.locator('button.lk.on').count()==0)
    # surge um passageiro pendente → marca é limpa; concluir de novo → volta a finalizar sozinho
    pg.evaluate("S.cars[0].p.push({n:'Nova',d:'Niterói',s:0});save()"); pg.wait_for_timeout(800)
    e=est(pg); ok('com passageiro pendente a marca de reaberto é limpa (reab = 0) e o voo segue aberto',e['reab']==0 and e['fin']==0,str(e))
    pg.evaluate("S.cars[0].p[2].s=2;save()"); pg.wait_for_timeout(1500)
    e=est(pg); ok('todos concluídos de novo: a finalização automática volta a valer (S.fin = 1)',e['fin']==1,str(e))
    # Desfazer da finalização não é refeito
    pg.evaluate("reabrir()"); pg.wait_for_timeout(500); pg.evaluate("finalizar()"); pg.wait_for_timeout(600)
    ok('finalização manual (finalizar) continua funcionando',est(pg)['fin']==1)
    if pg.locator('button:has-text("Desfazer")').count():
        pg.click('button:has-text("Desfazer")'); pg.wait_for_timeout(2500)
        e=est(pg); ok('Desfazer da finalização reabre e NÃO finaliza de novo (tudo concluído)',e['fin']==0,str(e))
    else: ok('botão Desfazer apareceu após finalizar',False)
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
