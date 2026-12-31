"""Testes da versão 4.17.0: Comunicações com mensagens recolhidas (só título), edições guardadas ao recolher, botões Copiar/Editar/Compartilhar numa linha.
Uso: python3 tests/comunicacoes-4_17.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8899'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 const v=(at)=>JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:at,cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'});
 localStorage.setItem('loc6_a',v('501'));localStorage.setItem('loc6_b',v('502'));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'501',h:'07:30',f:0,z:0},{id:'b',t:'MV27',d:'',a:'502',h:'09:00',f:0,z:0}]))}"""
MID='m_impresso_aguardando'
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':900})
    ctx.grant_permissions(['clipboard-read','clipboard-write'])
    ctx.add_init_script("navigator.share=function(){return Promise.resolve()}")
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G); errs.clear()
    pg.evaluate("tab('cm')"); pg.wait_for_timeout(300); pg.evaluate("COMM22.toggleCat('c13')"); pg.wait_for_timeout(200)
    # (a)
    n=pg.evaluate("document.querySelectorAll('.cm22-open .cm22-msg').length")
    ok('Categoria aberta mostra cartões de mensagem',n>=2,str(n))
    ok('Todos os cartões recolhidos: nenhum .cm22-preview',pg.evaluate("document.querySelectorAll('.cm22-preview').length")==0 and pg.evaluate("document.querySelectorAll('.cm22-open .cm22-fold').length")==n)
    ok('Recolhido mostra só o título (sem botões Copiar)',pg.evaluate("document.querySelectorAll('.cm22-act').length")==0)
    # (b)
    pg.click(f"button.cm22-hd:has-text('Voo fechado, impresso e aguardando embarque')"); pg.wait_for_timeout(250)
    ok('Tocar no título mostra a prévia e os botões',pg.evaluate(f"!!document.getElementById('cm22-pv-{MID}')")and pg.evaluate("document.querySelectorAll('.cm22-act button').length")==3)
    ok('Só esta mensagem abriu',pg.evaluate("document.querySelectorAll('.cm22-preview').length")==1)
    # (c)
    pg.click('.cm22-act button:has-text("Editar texto")'); pg.wait_for_timeout(250)
    pg.fill('.cm22-edit','Texto editado pelo teste'); pg.wait_for_timeout(200)
    pg.click(f"button.cm22-hd[aria-expanded='true']"); pg.wait_for_timeout(250)
    ok('Recolher esconde o textarea',pg.evaluate("document.querySelectorAll('.cm22-edit').length")==0)
    ok('Título recolhido mostra "editado"',pg.evaluate("document.querySelector('.cm22-open .cm22-fold .tag').textContent.includes('editado')"))
    pg.click("button.cm22-hd:has-text('Voo fechado, impresso e aguardando embarque')"); pg.wait_for_timeout(250)
    ok('Abrir de novo: texto editado continua',pg.evaluate("document.querySelector('.cm22-edit').value")=='Texto editado pelo teste')
    ok('Botão mostra "Automático" com title "Voltar ao automático"',pg.evaluate("(()=>{const x=[...document.querySelectorAll('.cm22-act button')][1];return x.textContent.trim()==='Automático'&&x.title==='Voltar ao automático'})()"))
    # (f) copiar continua funcionando
    pg.click(f"#cm22-copy-{MID}"); pg.wait_for_timeout(300)
    ok('Copiar: botão dá feedback "Copiado ✓" (id cm22-copy-… mantido)',pg.evaluate(f"document.getElementById('cm22-copy-{MID}').textContent.includes('Copiado')"))
    # (d) uma linha, 360 e 390
    for w in (360,390):
        pg.set_viewport_size({'width':w,'height':900}); pg.wait_for_timeout(300)
        r=pg.evaluate("(()=>{const bs=[...document.querySelectorAll('.cm22-act button')],a=document.querySelector('.cm22-act');return [bs.length,new Set(bs.map(x=>Math.round(x.getBoundingClientRect().top))).size,a.scrollWidth<=a.clientWidth,bs.filter(x=>x.scrollWidth>x.clientWidth+1).length]})()")
        ok(f'{w}px: 3 botões com o mesmo top, sem estourar a linha',r[0]==3 and r[1]==1 and r[2] and r[3]==0,str(r))
    # compartilhar existe
    ok('Compartilhar existe (navigator.share falso)',pg.locator('.cm22-act button:has-text("Compartilhar")').count()==1)
    # (e) trocar de voo zera
    pg.evaluate("abrirVoo('b')"); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("tab('cm')"); pg.wait_for_timeout(300)
    ok('Trocar de voo: categoria fecha',pg.evaluate("document.querySelectorAll('.cm22-open').length")==0)
    pg.evaluate("COMM22.toggleCat('c13')"); pg.wait_for_timeout(250)
    ok('Trocar de voo: mensagens voltam recolhidas e sem "editado"',pg.evaluate("document.querySelectorAll('.cm22-preview').length")==0 and pg.evaluate("![...document.querySelectorAll('.cm22-fold .tag')].some(t=>t.textContent.includes('editado'))"))
    ok('Sem erros de console/JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
