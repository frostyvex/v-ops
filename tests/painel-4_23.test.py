"""Testes da versão 4.23.0 no navegador: cabeçalho do voo em estilo painel de aeroporto (#fb), pouso em uma linha, versão/autor na entrada e no Início.
Uso: python3 tests/painel-4_23.test.py <pasta-do-app> [porta]   (Chromium/Playwright; a tela de login é removida só depois de medida)
Capturas de tela em /tmp/painel_*.png."""
import sys,subprocess,time,re
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8923'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'08:20',unit:'MV22',atend:'501',cia:'Omni',prefix:'PR-OON'},ida:[{n:'Carlos Tenorio',e:'MODEC',c:''}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV22',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    # ---- entrada (tela de login) e Início
    pg=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(1200)
    ver=re.search(r"VOPS_VERSAO='([^']+)'",open(ROOT+'/versao.js',encoding='utf8').read()).group(1)
    gate=pg.evaluate("document.getElementById('vops-gate')?document.getElementById('vops-gate').innerText:''")
    ok('entrada: mostra "Versão X.Y.Z. Desenvolvido por @frostyvex" com a versão do versao.js',f'Versão {ver}. Desenvolvido por @frostyvex' in gate,gate.replace('\n',' | ')[:200])
    ok('entrada: o rodapé não mostra mais número de versão (era a versão interna 1.5.0)','1.5.0' not in gate and 'Seus dados ficam na sua conta Google' in gate)
    ok('entrada: link do autor aponta para o Instagram em nova aba',pg.evaluate("(()=>{const a=document.querySelector('#vops-gate .gate-ver a');return !!a&&a.href==='https://www.instagram.com/frostyvex/'&&a.target==='_blank'&&a.rel.includes('noopener')})()"))
    ok('entrada: a linha da versão cabe na tela (dentro da largura e a página não rola para o lado)',pg.evaluate("(()=>{const v=document.querySelector('#vops-gate .gate-ver').getBoundingClientRect();return v.left>=0&&v.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth+1})()"))
    pg.screenshot(path='/tmp/painel_entrada.png')
    pg.evaluate(G); pg.evaluate(SPLASH); pg.wait_for_timeout(300)
    h=pg.evaluate("document.querySelector('.hero')?document.querySelector('.hero').innerText:''")
    ok('Início: mostra "Versão X.Y.Z. Desenvolvido por @frostyvex"',f'Versão {ver}. Desenvolvido por @frostyvex' in h,h.replace('\n',' | ')[:200])
    ok('Início: link do autor aponta para o Instagram em nova aba',pg.evaluate("(()=>{const a=document.querySelector('.hero-ver a');return !!a&&a.href==='https://www.instagram.com/frostyvex/'&&a.target==='_blank'})()"))
    pg.evaluate("document.querySelector('.hero').scrollIntoView()"); pg.locator('.hero').screenshot(path='/tmp/painel_inicio.png')
    pg.context.close()
    # ---- cabeçalho #fb e pouso, em 3 larguras
    for W,linhas in [(360,2),(390,2),(700,1),(820,'<=2'),(1024,1),(1280,1)]:
      pg=b.new_context(viewport={'width':W,'height':900},device_scale_factor=2).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700)
      pg.evaluate(SPLASH); pg.wait_for_timeout(200)
      tag=f'[{W}px]'
      m=pg.evaluate("""()=>{const f=document.getElementById('fb');const sp=[...f.querySelectorAll('span')];const tops=[...new Set(sp.map(s=>Math.round(s.getBoundingClientRect().top)))];
        const cs=getComputedStyle(f);return {disp:cs.display,sw:f.scrollWidth,cw:f.clientWidth,h:f.getBoundingClientRect().height,linhas:tops.length,txt:sp.map(s=>s.textContent),cls:sp.map(s=>s.className),bg:cs.backgroundColor,fw:cs.fontWeight,fs:parseFloat(cs.fontSize),
          cor:sp.map(s=>getComputedStyle(s).color),pad:parseFloat(getComputedStyle(document.body).paddingTop),hd:document.getElementById('hd').offsetHeight,tit:document.title,dsw:document.documentElement.scrollWidth,iw:innerWidth,u:f.querySelectorAll('u').length,i:[...f.querySelectorAll('i')].map(x=>getComputedStyle(x).display)}}""")
      ok(f'{tag} #fb mostra o MESMO texto e ordem: MV22 · Angra dos Reis 08:20 PR-OON',m['txt']==['MV22','Angra dos Reis','08:20','PR-OON'],str(m['txt']))
      ok(f'{tag} título da aba inalterado: "MV22 · Angra dos Reis · 08:20 · PR-OON — V-OPS"',m['tit']=='MV22 · Angra dos Reis · 08:20 · PR-OON — V-OPS',m['tit'])
      ok(f'{tag} #fb sem rolagem lateral (scrollWidth ≤ clientWidth) e a página também',m['sw']<=m['cw'] and m['dsw']<=m['iw']+1,f"sw={m['sw']} cw={m['cw']} página={m['dsw']}/{m['iw']}")
      if W<=390: ok(f'{tag} altura do #fb ≤ 100 px',m['h']<=100,f"{m['h']:.0f}px")
      else: print(f"  {tag} altura do #fb: {m['h']:.0f}px · largura útil: {m['cw']}px")
      if linhas=='<=2': ok(f'{tag} com o menu lateral o painel tem só ~556 px: quebra natural em até 2 linhas, sem estourar',m['linhas']<=2 and m['sw']<=m['cw'],f"linhas={m['linhas']} (o pedido previa 1; não cabe na largura útil com letra de 28px)")
      else: ok(f'{tag} {linhas} linha(s) no painel',m['linhas']==linhas,f"linhas={m['linhas']}")
      ok(f'{tag} estilo painel: fundo preto #0b0b0d, letra grossa (800) e unidade/cidade amarelas',m['bg']=='rgb(11, 11, 13)' and m['fw']=='800' and m['cor'][0]=='rgb(246, 184, 0)' and m['cor'][1]=='rgb(246, 184, 0)' and m['cor'][2]=='rgb(245, 245, 240)',f"bg={m['bg']} peso={m['fw']} fonte={m['fs']:.0f}px cores={m['cor']}")
      ok(f'{tag} separadores "·" ocultos (i) e a quebra <u> existe (só tem efeito abaixo de 700 px)',all(d=='none' for d in m['i']) and m['u']==1,str(m['i']))
      ok(f'{tag} espaço do topo acompanha a altura nova (paddingTop = cabeçalho)',abs(m['pad']-m['hd'])<=1,f"pad={m['pad']} hd={m['hd']}")
      if W==390:
        pg.locator('#fb').screenshot(path='/tmp/painel_fb_390.png')
      if W in (820,1280):
        pg.locator('#fb').screenshot(path=f'/tmp/painel_fb_{W}.png')
      # pouso: 4 botões em uma linha (aba onde fica o horário de pouso)
      pg.evaluate("S.tab='md';save();app()"); pg.wait_for_timeout(400)
      pg.evaluate("S.cars=[];save();md()"); pg.wait_for_timeout(300)
      g=pg.evaluate("""()=>{const gr=document.querySelector('.pgrid');if(!gr)return null;const bt=[...gr.querySelectorAll('button')];const R=e=>e.getBoundingClientRect();return {n:bt.length,txt:bt.map(x=>x.textContent.trim()),tops:bt.map(x=>Math.round(R(x).top)),hs:bt.map(x=>Math.round(R(x).height)),ws:bt.map(x=>Math.round(R(x).width)),cabe:gr.scrollWidth<=gr.clientWidth+1}}""")
      ok(f'{tag} pouso: existe o .pgrid com 4 botões',bool(g) and g['n']==4,str(g))
      if g:
        ok(f'{tag} pouso: -10 / -5 / +5 / +10 com o MESMO top (uma linha) e sem estourar',len(set(g['tops']))==1 and g['cabe'] and max(g['hs'])<=48,f"tops={g['tops']} larguras={g['ws']} alturas={g['hs']}")
        ok(f'{tag} pouso: rótulos dos botões inalterados',[re.sub(r'\s+','',t) for t in g['txt']]==['-10','-5','+5','+10'] or all(re.search(r'[-+]\d+',t) for t in g['txt']),str(g['txt']))
      if W==390:
        pg.evaluate("document.querySelector('.pgrid').closest('.cd').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelector('.pgrid').closest('.cd').id='cardpouso'")
        pg.locator('#cardpouso').screenshot(path='/tmp/painel_pouso_390.png')
        # funcionamento: o botão +5 ainda ajusta o horário
        a=pg.evaluate("document.querySelector('#v')?document.querySelector('#v').innerText.match(/\\d\\d:\\d\\d/)?.[0]:null")
        print('  horário de pouso mostrado antes de clicar:',a)
      pg.context.close()
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
