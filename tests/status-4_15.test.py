"""Testes da versão 4.15.0: na aba Status, No-show, Material RT e Malote ficam num único cartão compacto "Ocorrências do voo".
Uso: python3 tests/status-4_15.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8897'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
TIT="t=>[...document.querySelectorAll('#v .cd')].filter(c=>{const b=c.querySelector(':scope > b,:scope > summary b');return b&&b.textContent.trim()===t})"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':900})
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G); errs.clear()
    pg.evaluate("tab('st')"); pg.wait_for_timeout(400)
    n=lambda t:pg.evaluate("("+TIT+")('"+t+"').length")
    # (a)
    ok('Existe UM cartão "Ocorrências do voo"',n('Ocorrências do voo')==1)
    ok('Cartão tem as 3 linhas (No-show, Material RT, Malote)',pg.evaluate("(()=>{const c=("+TIT+")('Ocorrências do voo')[0];return [...c.querySelectorAll('.ocl')].map(x=>x.textContent).join('|')})()")=='No-show|Material RT|Malote')
    ok('Não existem cartões separados "No-show", "Material RT", "Malote"',n('No-show')==0 and n('Material RT')==0 and n('Malote')==0)
    ok('Posição: depois das Mensagens de check-in e antes do cartão "Cia:"',pg.evaluate("(()=>{const cs=[...document.querySelectorAll('#v .cd')],t=x=>cs.findIndex(c=>x(c.textContent));const a=t(x=>x.startsWith('Mensagens de check-in')),o=t(x=>x.startsWith('Ocorrências do voo')),c=t(x=>x.startsWith('Cia:'));return a>=0&&a<o&&o<c})()"))
    # (b)
    h=pg.evaluate("("+TIT+")('Ocorrências do voo')[0].getBoundingClientRect().height")
    ok('Altura com os 3 em "Não" < 170 px a 390 de largura',h<170,f'altura={h:.0f}px')
    # (c) Malote
    ok('Sem textarea enquanto Malote = Não',pg.evaluate("document.querySelectorAll('.ocx textarea').length")==0)
    pg.locator('.ocr',has_text='Malote').locator('button:has-text("Sim")').click(); pg.wait_for_timeout(200)
    ok('Sim no Malote mostra um textarea',pg.evaluate("document.querySelectorAll('.ocx textarea').length")==1)
    pg.locator('.ocx textarea').type('2 malotes'); pg.wait_for_timeout(200)
    ok('S.man.ml.on/tx guardados',pg.evaluate("S.man.ml.on===true&&S.man.ml.tx==='2 malotes'"))
    pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    b1=pg.evaluate("window.B[0]")
    ok('Bloco 1: "Malote: Sim" seguido de "2 malotes"','Malote: Sim\n2 malotes' in b1,repr(b1[-60:]))
    # (d) No-show
    pg.locator('.ocr',has_text='No-show').locator('button:has-text("Sim")').click(); pg.wait_for_timeout(200)
    ok('Sim no No-show mostra chips dos passageiros da ida',pg.evaluate("[...document.querySelectorAll('.ocx .chip')].map(x=>x.textContent).join('|')")=='Ezreal Loiro|Ana Souza')
    ok('Os textos do Malote continuam ao alternar outra linha',pg.evaluate("document.querySelector('.ocx textarea').value")=='2 malotes')
    pg.click('.ocx .chip >> text=Ana Souza'); pg.wait_for_timeout(300)
    ok('Chip marcado fica "on" e S.man.ns.sel=[1]',pg.evaluate("S.man.ns.sel.join()")=='1' and pg.evaluate("document.querySelector('.ocx .chip.on').textContent")=='Ana Souza')
    pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    b1=pg.evaluate("window.B[0]")
    ok('Bloco 1: nome aparece abaixo de "No-show: Sim"','No-show: Sim\nAna Souza' in b1,repr(b1))
    pg.fill('.ocx input[placeholder="Outro nome"]','Fulano Extra'); pg.wait_for_timeout(300)
    ok('Campo "Outro nome" entra no bloco 1',pg.evaluate("window.B[0].includes('No-show: Sim\\nAna Souza\\nFulano Extra')"))
    # (e) Material RT
    ok('Sem textarea de RT enquanto RT = Não',pg.evaluate("S.man.rt.on")==False)
    pg.locator('.ocr',has_text='Material RT').locator('button:has-text("Sim")').click(); pg.wait_for_timeout(200)
    pg.locator('.ocx textarea').nth(0).type('1 caixa de ferramentas'); pg.wait_for_timeout(300)
    ok('Sim no Material RT mostra textarea próprio',pg.evaluate("document.querySelectorAll('.ocx textarea').length")==2 and pg.evaluate("S.man.rt.tx")=='1 caixa de ferramentas')
    pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    ok('Bloco 1: "Material RT: Sim" seguido do texto','Material RT: Sim\n1 caixa de ferramentas' in pg.evaluate("window.B[0]"))
    # voltar para Não
    pg.locator('.ocr',has_text='Malote').locator('button:has-text("Não")').click(); pg.wait_for_timeout(300)
    ok('Voltar a "Não" recolhe o textarea e o bloco 1 diz "Malote: Não"',pg.evaluate("S.man.ml.on")==False and 'Malote: Não' in pg.evaluate("window.B[0]"))
    ok('Sem erros de console/JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
