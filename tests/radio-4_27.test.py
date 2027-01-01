"""Teste 4.27.0 no navegador: cartão-atalho "Lista do rádio" no Desembarque Modec e caixa da lista do rádio no TOPO do Retorno do Check-in.
Uso: python3 tests/radio-4_27.test.py <pasta-do-app> [porta]   (Chromium/Playwright; usa innerHTML porque a tela de login deixa o app invisível)
Capturas em /tmp/radio_*.png."""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8927'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900},device_scale_factor=2).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate(SPLASH)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(700); pg.evaluate(G); pg.evaluate(SPLASH)
    pg.evaluate("home();ex();go();S.ok=true;S.tab='md';S.desModec='sim';S.ck2='ida';save();app()"); pg.wait_for_timeout(600); pg.evaluate(SPLASH)
    html=pg.evaluate("document.getElementById('app').innerHTML")
    # ---- (a) cartão no Desembarque Modec
    ok('Desembarque Modec: o cartão "Lista do rádio" aparece',pg.evaluate("document.querySelector('#v')!==null")and 'Lista do rádio' in html and 'abrirRadio()' in html)
    ok('o cartão avisa que ainda não há lista aplicada e oferece "Colar lista"','Ainda não aplicada (usa os Modec do retorno do manifesto).' in html and 'Colar lista' in html)
    i1,i2,i3=html.find('Previsão de retorno'),html.find('Lista do rádio'),html.find('Local de busca no Aerojac')
    ok('ordem: Previsão de retorno → Lista do rádio → Local de busca no Aerojac',0<=i1<i2<i3,f'{i1} < {i2} < {i3}')
    ok('a caixa da lista NÃO aparece no Desembarque (continua só no Retorno): sem textarea #rd aqui',pg.evaluate("document.getElementById('rd')")is None)
    pg.evaluate("document.querySelector('#app').querySelectorAll('.cd b').forEach(b=>{if(b.textContent.trim()==='Lista do rádio')b.closest('.cd').id='cardradio'})")
    pg.evaluate("document.getElementById('cardradio').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
    pg.locator('#cardradio').screenshot(path='/tmp/radio_cartao.png')
    ok('o botão do cartão é tocável e cabe na linha (390 px)',pg.evaluate("(()=>{const c=document.getElementById('cardradio'),bt=c.querySelector('button'),r=bt.getBoundingClientRect(),cr=c.getBoundingClientRect();return r.right<=cr.right+0.5&&r.width>=60&&r.height>=36})()"))
    # ---- com lista aplicada
    pg.evaluate("S.radio=['Ana Lima','Bruno Souza','Carla Dias'];save();md()"); pg.wait_for_timeout(300)
    h2=pg.evaluate("document.getElementById('app').innerHTML")
    ok('com lista aplicada: "Aplicada: 3 Modec na lista de desembarque." e botão "Ver / trocar"','Aplicada: 3 Modec na lista de desembarque.' in h2 and 'Ver / trocar' in h2)
    pg.evaluate("S.radio=null;save();md()"); pg.wait_for_timeout(200)
    # ---- voo transferido: sem cartão
    com_tr=pg.evaluate("(()=>{const a=S.tr;S.tr=1;const x=radioCard();S.tr=a;return x})()")
    ok('voo transferido não mostra o cartão',com_tr=='')
    # ---- (b) abrirRadio → Check-in → Retorno com a caixa aberta
    pg.click('button:has-text("Colar lista")'); pg.wait_for_timeout(700)
    e=pg.evaluate("({tab:S.tab,ck2:S.ck2,aberto:!!document.querySelector('details.tip[open] #rd'),foco:document.activeElement&&document.activeElement.id,existe:!!document.getElementById('rd')})")
    ok('abrirRadio (tocando em "Colar lista"): vai para Check-in > Retorno',e['tab']=='ck' and e['ck2']=='ret',str(e))
    ok('a caixa "Lista de desembarque do rádio" abre sozinha (details.tip[open] #rd)',e['aberto'],str(e))
    ok('o cursor já está no campo de colar (foco no #rd)',e['foco']=='rd',str(e))
    ok('o estado "aberta" foi guardado (a caixa continua aberta ao voltar)',pg.evaluate("Object.keys(localStorage).some(k=>/rádio/i.test(k)&&localStorage.getItem(k)==='1')"))
    # ---- a caixa está no TOPO do Retorno (antes da lista de passageiros)
    pos=pg.evaluate("""()=>{const a=document.getElementById('rd').closest('details.tip').getBoundingClientRect().top+scrollY;
      const nomes=[...document.querySelectorAll('#v .px, #v .cd')].filter(x=>!x.contains(document.getElementById('rd')));
      const html=document.getElementById('app').innerHTML;return {rdPos:html.indexOf('id="rd"'),primeiroPax:html.indexOf(S.ret[0]?S.ret[0].n:'§§'),nRet:S.ret.length,topoCaixa:a}}""")
    ok('Retorno: a caixa da lista do rádio vem ANTES da lista de passageiros do retorno',pos['nRet']>0 and 0<pos['rdPos']<pos['primeiroPax'],str(pos))
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/radio_retorno.png')
    ok('a caixa existe SÓ no Retorno: na aba Ida não há #rd',pg.evaluate("(()=>{S.ck2='ida';save();ck();return document.getElementById('rd')===null})()"))
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
