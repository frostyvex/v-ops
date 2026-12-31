"""Teste de tela 4.11.0: Status do Voo gera 3 cartões e não mostra "Conferir antes de enviar" nem "Pronto para o próximo".
Uso: python3 tests/limpeza-4_11.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8893'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':400,'height':900}).new_page()
    pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)))
    pg.on('console',lambda m:errs.append('console: '+m.text) if (m.type=='error' and 'Failed to load resource' not in m.text) else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(500); pg.evaluate("tab('st')"); pg.wait_for_timeout(500)
    ok('Aba Status aberta com o botão "Gerar Status do Voo"',pg.evaluate("[...document.querySelectorAll('#v button')].some(b=>b.textContent.includes('Gerar Status do Voo'))"))
    pg.evaluate("[...document.querySelectorAll('#v button')].find(b=>b.textContent.includes('Gerar Status do Voo')).click()"); pg.wait_for_timeout(600)
    n=pg.evaluate("document.querySelectorAll('#out .cd').length")
    ok('Exatamente 3 cartões gerados',n==3,str(n))
    ok('Cada um dos 3 cartões tem o botão Copiar',pg.evaluate("[...document.querySelectorAll('#out .cd')].every(c=>[...c.querySelectorAll('button')].some(b=>b.textContent.trim()==='Copiar'))"))
    ok('Nada além dos 3 cartões dentro de #out (sem <pre> solto no final)',pg.evaluate("document.querySelectorAll('#out > pre').length")==0 and pg.evaluate("document.querySelector('#out').children.length")==3)
    ok('Nenhum texto "Conferir antes" na tela',('Conferir antes' not in pg.evaluate("document.body.innerText")))
    ok('Nenhum texto "Pronto para o próximo" na tela',('Pronto para o próximo' not in pg.evaluate("document.body.innerText")))
    ok('Sem caixinhas de conferência (checkbox) na área de avisos',pg.evaluate("document.querySelectorAll('#pwb input[type=checkbox]').length")==0)
    ok('Avisos "Antes de gerar" continuam aparecendo quando faltam dados',pg.evaluate("S.man.troca='';save();document.querySelector('#pwb').innerHTML=warnPre();document.querySelector('#pwb').innerText.includes('Antes de gerar')"))
    ok('Nenhum erro de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res))
