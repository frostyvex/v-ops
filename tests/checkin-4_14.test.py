"""Testes da versão 4.14.0: no Check-in, "Adicionar passageiro manualmente" e as caixas do rádio ficam recolhíveis;
a lista de desembarque do rádio sai do Status e existe só no Retorno do Check-in.
Uso: python3 tests/checkin-4_14.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8896'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'},{n:'Pedro Alves',e:'Modec',c:'Mecânico'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def det(pg,t): return pg.evaluate("t=>{const d=[...document.querySelectorAll('#v details')].find(x=>x.querySelector('summary').textContent.trim()===t);return d?(d.open?'aberto':'fechado'):'nao'}",t)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':400,'height':900})
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G)
    errs.clear()
    # (a) Ida
    pg.evaluate("S.ck2='ida';ck()")
    ok('Ida: "Adicionar passageiro manualmente" é <details> e começa fechado',det(pg,'Adicionar passageiro manualmente')=='fechado')
    pg.click('summary:has-text("Adicionar passageiro manualmente")'); pg.wait_for_timeout(200)
    ok('Ida: abre ao tocar',det(pg,'Adicionar passageiro manualmente')=='aberto')
    pg.locator('#v input[type=checkbox]').first.check(); pg.wait_for_timeout(300)
    ok('Ida: marcar passageiro redesenha (ck) e continua ABERTO',pg.evaluate("S.ida[0].k")==1 and det(pg,'Adicionar passageiro manualmente')=='aberto')
    pg.click('summary:has-text("Adicionar passageiro manualmente")'); pg.wait_for_timeout(200)
    ok('Ida: fechar também fica salvo',det(pg,'Adicionar passageiro manualmente')=='fechado')
    # (a) Retorno
    pg.evaluate("localStorage.removeItem('vops_tip_Adicionar passageiro manualmente')")
    pg.click('button:has-text("Retorno (")'); pg.wait_for_timeout(200)
    ok('Retorno: "Adicionar passageiro manualmente" é <details> e começa fechado',det(pg,'Adicionar passageiro manualmente')=='fechado')
    pg.click('summary:has-text("Adicionar passageiro manualmente")'); pg.wait_for_timeout(200)
    ok('Retorno: abre ao tocar',det(pg,'Adicionar passageiro manualmente')=='aberto')
    pg.evaluate("ck()"); pg.wait_for_timeout(200)
    ok('Retorno: redesenho de ck() mantém ABERTO',det(pg,'Adicionar passageiro manualmente')=='aberto')
    ok('Campos do formulário manual continuam (mnret, meret, mcret, mtret)',pg.evaluate("['mnret','meret','mcret','mtret'].every(i=>document.getElementById(i))"))
    # (b) caixas do rádio
    ok('Retorno: "Colar lista do rádio no Retorno" é <details> fechado',det(pg,'Colar lista do rádio no Retorno')=='fechado')
    ok('Retorno: "Lista de desembarque do rádio (opcional)" é <details> fechado',det(pg,'Lista de desembarque do rádio (opcional)')=='fechado')
    ok('Retorno: exatamente 2 <details> do rádio',pg.evaluate("[...document.querySelectorAll('#v details')].filter(d=>/rádio/.test(d.querySelector('summary').textContent)).length")==2)
    pg.evaluate("S.ck2='ida';ck()")
    ok('Ida: sem caixas do rádio',pg.evaluate("document.querySelector('#rd')")is None and pg.evaluate("document.querySelector('#rr')")is None)
    # (c) Status sem #rd
    pg.evaluate("tab('st')"); pg.wait_for_timeout(300)
    ok('Status: NÃO existe #rd',pg.evaluate("document.querySelector('#rd')")is None)
    ok('Status: sem "Lista de desembarque do rádio"',pg.evaluate("!document.querySelector('#v').textContent.includes('Lista de desembarque do rádio')"))
    ok('Status: aviso de pré-geração existe (#pwb)',pg.evaluate("!!document.querySelector('#pwb')"))
    # (d) fluxo do rádio no Retorno
    pg.evaluate("tab('ck');S.ck2='ret';ck()"); pg.wait_for_timeout(300)
    pg.click('summary:has-text("Lista de desembarque do rádio (opcional)")'); pg.wait_for_timeout(200)
    ok('Retorno: lista do rádio abre ao tocar',det(pg,'Lista de desembarque do rádio (opcional)')=='aberto')
    pg.fill('#rd','Mauro Dias\tEletricista\tModec\nRita Lopes\tMecânico\tModec'); pg.click('button:has-text("Extrair Modec")'); pg.wait_for_timeout(300)
    ok('Prévia aparece (2 Modec) e a caixa continua aberta',pg.evaluate("document.querySelector('#v').textContent.includes('Prévia (2 Modec)')") and det(pg,'Lista de desembarque do rádio (opcional)')=='aberto')
    ok('Botão "Aplicar à lista de desembarque" existe',pg.locator('button:has-text("Aplicar à lista de desembarque")').count()==1)
    ok('Texto antigo "blocos 2 e 3" não aparece no botão',pg.locator('button:has-text("Aplicar aos blocos 2 e 3")').count()==0)
    pg.click('button:has-text("Aplicar à lista de desembarque")'); pg.wait_for_timeout(300)
    ok('S.radio tem 2 nomes',pg.evaluate("Array.isArray(S.radio)&&S.radio.length===2"),str(pg.evaluate("S.radio")))
    ok('Retorno mostra "Lista do rádio aplicada (2)" ainda na tela do Retorno',pg.evaluate("document.querySelector('#v').textContent.includes('Lista do rádio aplicada (2)')"))
    pg.evaluate("tab('st')"); pg.wait_for_timeout(300); pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    blocos=pg.evaluate("window.B||[]")
    ok('Status gerou 3 blocos',len(blocos)==3)
    ok('Blocos 2 e 3 usam a lista do rádio (Mauro, Rita) e não o manifesto (Luan, Pedro)',len(blocos)==3 and all('1. Mauro Dias' in x and '2. Rita Lopes' in x and 'Luan' not in x and 'Pedro' not in x for x in blocos[1:]))
    # remover lista volta ao manifesto (rdDel -> ck)
    pg.evaluate("tab('ck');S.ck2='ret';ck()"); pg.wait_for_timeout(200)
    pg.click('button:has-text("Remover lista do rádio")'); pg.wait_for_timeout(300)
    ok('4.26: o 1º toque em "Remover lista do rádio" só pede confirmação (a lista ainda existe)',pg.evaluate("S.radio!==null")and pg.evaluate("document.querySelector('button.cf')!==null"))
    pg.click('button.cf'); pg.wait_for_timeout(300)  # 2º toque confirma (4.26: toda ação que apaga exige segunda confirmação)
    ok('Remover lista do rádio: S.radio nulo e continua no Retorno',pg.evaluate("S.radio===null")and pg.evaluate("!!document.querySelector('#rd')"))
    # avisos
    pg.evaluate("S.ret=[{n:'X Y',e:'Petrobras',c:''}];save();tab('st')"); pg.wait_for_timeout(300)
    ok('Aviso do Status cita o Retorno do Check-in',pg.evaluate("document.querySelector('#pwb').textContent.includes('Nenhum colaborador Modec no retorno. Se tiver a lista do rádio, cole no Retorno do Check-in.')"))
    pg.evaluate("tab('ck')"); pg.wait_for_timeout(200)
    ok('Dica do Check-in cita a lista do rádio',pg.evaluate("document.querySelector('#v').textContent.includes('Lista do rádio: no Retorno, abra \"Lista de desembarque do rádio\"')"))
    ok('versão v-ops-4.x.y (4.20: o número vive em versao.js e o sw.js monta VERSAO a partir dele)',pg.evaluate("Promise.all([fetch('sw.js').then(r=>r.text()),fetch('versao.js').then(r=>r.text())]).then(([a,b])=>/VERSAO = 'v-ops-' \\+ self\\.VOPS_VERSAO/.test(a)&&/VOPS_VERSAO='4\\.\\d+\\.\\d+'/.test(b))"))
    # (e)
    ok('Sem erros de console/JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
