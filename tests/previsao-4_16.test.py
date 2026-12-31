"""Testes da versão 4.16.0: no Desembarque (Modec) aparece o texto "Previsão de retorno" como guia, sempre com o horário do pouso (editável).
Uso: python3 tests/previsao-4_16.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8898'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'},{n:'Pedro Alves',e:'Modec',c:'Mecânico'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
PRE="(document.getElementById('prevret-pre')||{}).textContent||''"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':900})
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G); errs.clear()
    pg.evaluate("tab('md')"); pg.wait_for_timeout(400)
    un=pg.evaluate("UN.MV27"); cidade=un[1]; tmp=un[2]
    def soma(h,t):
        a=int(h[:2])*60+int(h[3:]); x,y=t.split(':'); a+=int(x)*60+int(y); a%=1440; return f'{a//60:02d}:{a%60:02d}'
    prev0=soma('07:30',tmp)
    # (a)
    t=pg.evaluate(PRE)
    ok('Cartão "Previsão de retorno (para se guiar)" é <details> e começa aberto',pg.evaluate("(()=>{const d=document.getElementById('prevret-pre');const e=d&&d.closest('details');return !!e&&e.open&&e.querySelector('summary').textContent.trim()==='Previsão de retorno (para se guiar)'})()"))
    ok('Texto começa com "Previsão de retorno:" e tem 🔮, 🛩 e 📍',t.startswith('Previsão de retorno:\n\n🔮 ') and '\n🛩 PR-OOV\n📍' in t,repr(t))
    ok('Lista numerada de Modec (1. Luan Silva, 2. Pedro Alves) sob "Colaboradores Modec:"','Colaboradores Modec:\n\n1. Luan Silva\n2. Pedro Alves' in t)
    ok('Antes de editar: hora = ETD + tempo da unidade',f'🔮 {cidade} - {prev0}' in t,f'esperado {prev0}')
    # (b) decolagem real
    pg.click('#dreal'); pg.fill('#dreal','08:00'); pg.wait_for_timeout(300)
    esp=soma('08:00',tmp)
    ok(f'Digitar decolagem real 08:00 muda o 🔮 para {esp} (sem redesenhar a tela)',f'🔮 {cidade} - {esp}' in pg.evaluate(PRE),repr(pg.evaluate(PRE)[:50]))
    pg.evaluate("document.getElementById('dreal').blur()"); pg.wait_for_timeout(400)
    ok('Após confirmar (onchange/refresh) continua com a hora nova',f'🔮 {cidade} - {esp}' in pg.evaluate(PRE) and pg.evaluate("S.pouso")==esp)
    # (c) editar pouso
    pg.fill('#pouso-in','16:20'); pg.evaluate("document.getElementById('pouso-in').dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(400)
    ok('Editar o pouso para 16:20 muda o 🔮 para 16:20',f'🔮 {cidade} - 16:20' in pg.evaluate(PRE),repr(pg.evaluate(PRE)[:50]))
    pg.click('summary:has-text("Previsão de retorno (para se guiar)")'); pg.wait_for_timeout(200)
    pg.evaluate("md()"); pg.wait_for_timeout(200)
    ok('Recolher o cartão fica salvo após redesenho',pg.evaluate("(()=>{const d=document.getElementById('prevret-pre');return !!d&&!d.closest('details').open})()"))
    pg.click('summary:has-text("Previsão de retorno (para se guiar)")'); pg.wait_for_timeout(200)
    # (d) Status
    pg.evaluate("tab('st')"); pg.wait_for_timeout(400); pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    B=pg.evaluate("window.B")
    ok('Status: blocos 2 e 3 mostram a mesma hora (16:20)',len(B)==3 and all(f'🔮 {cidade} - 16:20' in x for x in B[1:]))
    # (e) transferido e livre
    pg.evaluate("S.tr=1;save();tab('md')"); pg.wait_for_timeout(400)
    ok('Voo transferido (S.tr): cartão não aparece',pg.evaluate("document.getElementById('prevret-pre')")is None)
    pg.evaluate("S.tr=0;save()")
    pg.evaluate("freeMd()"); pg.wait_for_timeout(600); pg.evaluate(G)
    ok('Modo livre: cartão não aparece',pg.evaluate("S.free")==1 and pg.evaluate("document.getElementById('prevret-pre')")is None)
    ok('Sem erros de console/JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
