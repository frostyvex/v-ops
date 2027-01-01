"""Testes da versão 4.22.0 no navegador: botões dos lembretes em UMA linha ([Abrir voo] [Adiar] [X]) e rótulo "UNIDADE HH:MM".
Uso: python3 tests/lembretes-4_22.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)
O relógio do navegador é fixado em 03/12/2026 09:00; o voo tem ETD 10:00 (60 min depois)."""
import sys,subprocess,time,re
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8922'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const F={a:{m:{date:'03/12/2026',etd:'10:00',unit:'MV30',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'A B',e:'Modec'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'st'},
 b:{m:{date:'03/12/2026',etd:'10:30',unit:'MV22',atend:'502',cia:'Omni',prefix:'PR-OOW'},ida:[{n:'C D',e:'Modec'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'st'}};
 Object.keys(F).forEach(k=>localStorage.setItem('loc6_'+k,JSON.stringify(F[k])));
 localStorage.setItem('loc6i',JSON.stringify(Object.keys(F).map(k=>({id:k,t:k,d:'',a:'',h:'',f:0,z:0}))));
 ['loc6_r21_snooze','loc6_r21_seen','loc6_r21_dis'].forEach(k=>localStorage.removeItem(k))}"""
# para cada .ag-row dentro de `raiz`: posições dos 3 botões, largura do X, cor, título do cartão
MED="""raiz=>[...document.querySelectorAll(raiz+' .ag-row')].map(r=>{const bt=[...r.querySelectorAll('button')],g=r.querySelector('.ag-go'),s=r.querySelector('.ag-sn'),x=r.querySelector('.ag-x');
 const R=e=>e.getBoundingClientRect();const card=r.closest('.cd')||r.parentElement;const b=card.querySelector('h2')||card.querySelector('b');
 return {n:bt.length,tops:bt.map(e=>Math.round(R(e).top)),cys:bt.map(e=>Math.round((R(e).top+R(e).height/2)*2)/2),hs:bt.map(e=>Math.round(R(e).height)),xw:R(x).width,xh:R(x).height,xcor:getComputedStyle(x).color,gtxt:g.textContent.trim(),stxt:s.textContent.trim(),
  ordem:R(g).left<R(s).left&&R(s).left<R(x).left,cabe:r.scrollWidth<=r.clientWidth+1&&R(x).right<=innerWidth+0.5,gw:R(g).width,sw:R(s).width,titulo:b?b.textContent.trim():''}})"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W in (360,390):
      pg=b.new_context(viewport={'width':W,'height':800}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.clock.set_fixed_time('2026-12-03T09:00:00')
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G)
      pg.evaluate("AG21.tick(0)")
      for nome,abrir,raiz in [('sininho',"AG21.openBell()",'#vsheet'),('O que fazer agora?',"AG21.openScreen()",'.screen[data-view="agora"]')]:
        pg.evaluate(abrir); pg.wait_for_timeout(300)
        m=pg.evaluate(f"({MED})('{raiz}')")
        tag=f'[{W}px · {nome}]'
        ok(f'{tag} há lembretes (1 por voo = 2)',len(m)>=2,f'linhas={len(m)}')
        ok(f'{tag} 3 botões por lembrete, na ordem Abrir voo · Adiar · X',all(x['n']==3 and x['ordem'] for x in m))
        ok(f'{tag} os 3 botões de cada lembrete ficam na MESMA linha (mesmo centro vertical, ±1 px)',all(max(x['cys'])-min(x['cys'])<=1 for x in m),f"centros={[x['cys'] for x in m]} tops={[x['tops'] for x in m]}")
        ok(f'{tag} textos "Abrir voo" e "Adiar"',all(x['gtxt']=='Abrir voo' and x['stxt']=='Adiar' for x in m),str({(x['gtxt'],x['stxt']) for x in m}))
        ok(f'{tag} X com largura ≤ 40 px e de outra cor (vermelho)',all(x['xw']<=40 and x['xcor'] in ('rgb(179, 38, 62)','rgb(255, 141, 153)') for x in m),f"xw={m[0]['xw']:.0f} cor={m[0]['xcor']}")
        ok(f'{tag} nada estoura a largura e o botão principal é o maior',all(x['cabe'] and x['gw']>x['sw']>x['xw'] for x in m),f"abrir={m[0]['gw']:.0f} adiar={m[0]['sw']:.0f} x={m[0]['xw']:.0f}")
        ok(f'{tag} os botões não quebram em 2 linhas (altura ≤ 48 px)',all(max(x['hs'])<=48 for x in m),str([x['hs'] for x in m]))
        tit=[x['titulo'] for x in m]
        ok(f'{tag} título no formato "UNIDADE HH:MM"',all(re.fullmatch(r'MV\d\d [A-Z].* \d\d:\d\d',t or '') for t in tit),str(tit))
        ok(f'{tag} voo MV30/10:00 aparece como "MV30 Carioca 10:00" e MV22/10:30 como "MV22 Angra dos Reis 10:30"',set(tit)=={'MV30 Carioca 10:00','MV22 Angra dos Reis 10:30'},str(tit))
        pg.evaluate("closeSheet()") if nome=='sininho' else pg.evaluate("rst()")
      if W==390:
        # comportamento: Abrir voo abre o voo, Adiar adia, X limpa
        pg.evaluate("AG21.openBell()"); pg.wait_for_timeout(250)
        pg.click('#vsheet .ag-row .ag-go'); pg.wait_for_timeout(500)
        ok('Abrir voo abre o voo (endereço #a ou #b)',pg.evaluate("location.hash")in('#a','#b'),pg.evaluate("location.hash"))
        pg.evaluate("AG21.openBell()"); pg.wait_for_timeout(250)
        ids=pg.evaluate("[...document.querySelectorAll('#vsheet .ag-sn')].map(e=>e.getAttribute('onclick'))")
        pg.click('#vsheet .ag-row .ag-sn'); pg.wait_for_timeout(300)
        ok('Adiar continua adiando 5 min (grava o adiamento)',pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('loc6_r21_snooze')||'{}')).length")>=1)
        pg.evaluate("AG21.openBell()"); pg.wait_for_timeout(250)
        pg.click('#vsheet .ag-row .ag-x'); pg.wait_for_timeout(300)
        ok('X continua limpando (grava o lembrete como dispensado)',pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('loc6_r21_dis')||'{}')).length")>=1)
        # texto da decolagem sem horário repetido
        txt=pg.evaluate("VOPS21.build({a:JSON.parse(localStorage.getItem('loc6_a'))},{now:new Date('2026-12-03T10:05:00').getTime(),unitMinutesMap:{},snooze:{},dismissed:{}}).map(t=>t.texto).join(' | ')")
        ok('texto da decolagem não repete o horário: "…do voo MV30 Carioca 10:00 já decolou"','do voo MV30 Carioca 10:00 já decolou' in txt and 'MV30 Carioca 10:00 10:00' not in txt,txt[:200])
      pg.context.close()
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
