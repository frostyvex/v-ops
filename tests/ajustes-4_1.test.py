"""Testes da versão 4.1: linha única de passageiro, abas numa linha, empresa no check-in pendente, decolagem real + pouso automático.
Uso: python3 tests/ajustes-4_1.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8889'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''},{n:'Beto Lima',e:'',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':400,'height':900}); ctx.grant_permissions(['clipboard-read','clipboard-write'])
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(600)
    L="[...document.querySelectorAll('.px label')].map(l=>l.innerText.replace(/\\n/g,' | '))"
    ida=pg.evaluate(L)
    ok('Check-in: "Nome - Empresa [cargo]" numa linha',ida[0]=='1. Ezreal Loiro - Modec [Técnico de Operação]' and ida[1]=='2. Ana Souza - Petrobras',str(ida))
    ok('Check-in: sem empresa mostra "Empresa não informada"',ida[2]=='3. Beto Lima - Empresa não informada')
    ok('Nome em negrito e empresa sem negrito',pg.evaluate("(()=>{const l=document.querySelector('.px label'),b=l.querySelector('b');return getComputedStyle(b).fontWeight>=600&&b.textContent.indexOf('Modec')<0&&b.style.display!=='block'&&getComputedStyle(b).display==='inline'})()"))
    pg.evaluate("S.ck2='ret';ck()"); ret=pg.evaluate(L)
    ok('Retorno no mesmo formato',ret==['1. Luan Silva - Modec [Eletricista]'],str(ret))
    # abas
    for w in (375,390,412,430,820):
      pg.set_viewport_size({'width':w,'height':900}); pg.evaluate("tab('ck')"); pg.wait_for_timeout(250)
      r=pg.evaluate("(()=>{const t=document.getElementById('tabs'),bs=[...t.querySelectorAll('button')];return [new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top))).size,t.scrollWidth<=t.clientWidth+1,bs.filter(b=>b.scrollWidth>b.clientWidth+1).length]})()")
      ok(f'Abas numa linha, sem rolagem e sem texto cortado ({w}px)',r[0]==1 and r[1] and r[2]==0,str(r))
    pg.set_viewport_size({'width':400,'height':900})
    # comunicações
    pg.evaluate("tab('cm')");pg.evaluate("COMM22.toggleCat('c13')")
    pg.evaluate("COMM22.toggleMsg('m_checkin_pendente')")  # 4.17: a mensagem agora começa recolhida
    pool=pg.evaluate("[...document.querySelectorAll('.cm22-names span')].map(s=>s.textContent)")
    ok('Comunicações: lista de pendentes traz "Nome - Empresa"',pool==['Ana Souza - Petrobras','Beto Lima - Empresa não informada','Ezreal Loiro - Modec'],str(pool))
    pg.evaluate("COMM22.toggleName('m_checkin_pendente','Ezreal Loiro - Modec');COMM22.toggleName('m_checkin_pendente','Ana Souza - Petrobras')")
    t=pg.evaluate("document.getElementById('cm22-pv-m_checkin_pendente').textContent")
    ok('Mensagem de check-in pendente sai com a empresa',t.startswith('Ezreal Loiro - Modec\nAna Souza - Petrobras\nFaltando para finalizar o check-in.'),repr(t))
    # MODEC
    pg.evaluate("tab('md')");pg.wait_for_timeout(300)
    order=pg.evaluate("[...document.querySelectorAll('#v .cd>b,#v .cd>summary b')].map(b=>b.textContent)")
    ok('Decolagem real aparece antes do pouso',order.index('Horário real de decolagem')<order.index('Horário de pouso (aprox.)'),str(order[:3]))
    pg.fill('#dreal','07:37');pg.press('#dreal','Tab');pg.wait_for_timeout(450)
    msg=pg.evaluate("document.getElementById('dmsg').textContent")
    ok('Mensagem de decolagem no formato pedido',msg=='Voo MV27 de 07:30\n🛫 Decolagem da aeronave: PR-OOV\nÀs: 07:37',repr(msg))
    ok('Pouso calculado = decolagem + tempo de voo da unidade (MV27: 2:30)',pg.evaluate("document.getElementById('pouso-in').value")=='10:07' and pg.evaluate("S.pouso")=='10:07')
    pg.click('text=Copiar mensagem');pg.wait_for_timeout(300)
    ok('Botão copia a mensagem',pg.evaluate("navigator.clipboard.readText()")==msg)
    pg.click('[data-b=dec]>summary')  # 4.57: copiar recolhe o bloco
    pg.fill('#dreal','07:45');pg.press('#dreal','Tab');pg.wait_for_timeout(450)
    ok('Mudar a decolagem recalcula o pouso (07:45 + 2:30 = 10:15)',pg.evaluate("S.pouso")=='10:15')
    pg.evaluate("S.m.unit='';S.fu='';decApply('08:00',true)");pg.wait_for_timeout(300)
    ok('Unidade sem tempo cadastrado: não inventa pouso, avisa',('Sem tempo de voo' in pg.evaluate("document.getElementById('dhint').textContent")))
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
