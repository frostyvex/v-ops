"""Desfazer nos dados da imagem do desembarque: apagar veículo, apagar o texto colado e voltar aos dados originais.
Uso: python3 tests/desfazer-imagem.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8947'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
G="document.getElementById('vops-gate')?.remove();document.documentElement.removeAttribute('data-vops-gate');document.getElementById('vops-splash')?.remove()"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');localStorage.setItem('loc6_a',JSON.stringify({m:{date:p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear(),etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'md',
 rpManualActive:1,rpManualTx:'Aeronave PR-OOV pousou às 12:45\\n\\nCarro 146\\n🚹 Garen Demacia Franco\\n📍 Rodoviária Novo Rio\\n\\nCarro 115\\n🚹 Jinx Psiquiatra De Zaun\\n📍 Aeroporto Galeão - GIG'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
V="()=>S.vopsVisualEdit.data.vehicles.map(v=>v.number+':'+v.groups.flatMap(g=>g.passengers.map(p=>p.name)).join('+'))"
TODOS=['146:Garen Demacia Franco','115:Jinx Psiquiatra De Zaun']
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H in [(390,844),(1280,900)]:
      pg=b.new_context(viewport={'width':W,'height':H}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
      def abre():
        pg.wait_for_timeout(900); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate("tab('md')"); pg.wait_for_timeout(250); mostra()
      def mostra(): pg.evaluate("document.querySelectorAll('#v details').forEach(d=>d.open=true)"); pg.wait_for_timeout(150)
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(400); pg.evaluate(SEED); pg.reload(); abre()
      t=f'[{W}px] '
      ok(t+'texto colado vira dois carros',pg.evaluate(V)==TODOS,str(pg.evaluate(V)))
      ok(t+'sem mudança, não oferece voltar ao original',not pg.locator('#vops-disemb-restaurar').is_visible())
      pg.click('button[aria-label="Excluir veículo 1"]'); pg.wait_for_timeout(250)
      ok(t+'carro apagado da imagem',pg.evaluate(V)==TODOS[1:])
      pg.click('#ud button'); pg.wait_for_timeout(250)
      ok(t+'Desfazer devolve o carro na mesma posição',pg.evaluate(V)==TODOS,str(pg.evaluate(V)))
      mostra(); pg.click('button[aria-label="Excluir veículo 1"]'); pg.wait_for_timeout(200)
      pg.reload(); abre()
      ok(t+'depois de recarregar, o carro apagado continua fora',pg.evaluate(V)==TODOS[1:])
      pg.click('#vops-disemb-restaurar'); pg.wait_for_timeout(250)
      ok(t+'Voltar aos dados originais traz o carro, mesmo sem o Desfazer',pg.evaluate(V)==TODOS,str(pg.evaluate(V)))
      pg.click('#ud button'); pg.wait_for_timeout(200)
      ok(t+'a volta ao original também pode ser desfeita',pg.evaluate(V)==TODOS[1:])
      mostra(); pg.locator('[data-vops-visual="vehicle-number"]').first.fill('999')
      ok(t+'editar um campo mantém o botão de voltar visível',pg.locator('#vops-disemb-restaurar').is_visible())
      mostra(); pg.click('button[onclick="rpManualClear()"]'); pg.wait_for_timeout(200)
      ok(t+'Limpar texto apaga',pg.evaluate("S.rpManualTx")=='')
      pg.click('#ud button'); pg.wait_for_timeout(200)
      ok(t+'Desfazer devolve o texto colado','Garen' in pg.evaluate("S.rpManualTx") and pg.evaluate("S.rpManualActive")==1)
      pg.evaluate("S.osTx='guardado';const o=document.getElementById('os');o.value='';rOS()")
      ok(t+'Ler OS com a caixa vazia não apaga o texto guardado',pg.evaluate("S.osTx")=='guardado')
      pg.context.close()
    ok('Sem erros de JavaScript',not errs,str(errs)); b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
