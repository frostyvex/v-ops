"""Testes da versão 4.19.0: sininho e tela "O que fazer agora?" mostram só o PRÓXIMO lembrete de cada voo (AG21.proximos).
Uso: python3 tests/lembretes-4_19.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)
O relógio do navegador é fixado em 03/12/2026 09:00."""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8919'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{
 const base=(id,unit,etd)=>({m:{date:'03/12/2026',etd,unit,atend:id,cia:'Omni',prefix:'PR-OOV'},ida:[{n:'A B',e:'Modec'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'st'});
 const F={a:base('a','BAC','10:30'),b:base('b','MV27','11:00')};
 Object.keys(F).forEach(k=>localStorage.setItem('loc6_'+k,JSON.stringify(F[k])));
 localStorage.setItem('loc6i',JSON.stringify(Object.keys(F).map(k=>({id:k,t:k,d:'',a:'',h:'',f:0,z:0}))));
 ['loc6_r21_snooze','loc6_r21_seen','loc6_r21_dis'].forEach(k=>localStorage.removeItem(k));
}"""
# lê os voos semeados e monta as listas usando o código de produção (VOPS21.build / AG21.proximos)
LIB="""()=>{
 window.__fl=(ids)=>{const o={};ids.forEach(i=>o[i]=JSON.parse(localStorage.getItem('loc6_'+i)));return o};
 window.__dis=()=>{try{return JSON.parse(localStorage.getItem('loc6_r21_dis')||'{}')}catch(e){return {}}};
 window.__all=(ids)=>VOPS21.build(window.__fl(ids),{now:Date.now(),unitMinutesMap:{},snooze:{},dismissed:window.__dis()});
 window.__vis=(ids)=>AG21.proximos(window.__all(ids),Date.now());
 window.__toasts=[];const ot=window.toast;window.toast=function(m){window.__toasts.push(String(m));return ot.apply(this,arguments)};
}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':400,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.clock.set_fixed_time('2026-12-03T09:00:00')
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G)
    pg.evaluate(LIB)
    ok('AG21.proximos está exportada',pg.evaluate("typeof AG21.proximos==='function'"))

    # (a) um voo com ETD daqui a 90 min: build gera vários, proximos devolve exatamente um
    n_build=pg.evaluate("window.__all(['a']).length"); n_prox=pg.evaluate("window.__vis(['a']).length")
    ok('(a) VOPS21.build gera VÁRIOS lembretes para o voo (base inalterada)',n_build>=5,f'build={n_build}')
    ok('(a) AG21.proximos devolve exatamente UM',n_prox==1,f'proximos={n_prox}')
    horas=pg.evaluate("window.__all(['a']).map(t=>t.tipo+':'+t.horarioPrevisto)")
    print('  build do voo a:',horas)

    # (b) dois voos devolvem 2
    ok('(b) dois voos devolvem 2 lembretes',pg.evaluate("window.__vis(['a','b']).length")==2 and pg.evaluate("new Set(window.__vis(['a','b']).map(t=>t.vooId)).size")==2)

    # (c) tarefa 1 min atrasada e outra daqui a 10 min: vale a de 1 min (tolerância de 2 min); 3 min atrasada perde para a de 10 min
    r=pg.evaluate("""()=>{const n=Date.now(),mk=(id,off)=>({id,vooId:'x',voo:'X',severidade:'atencao',atraso:off<0,horarioRelacionado:n+off});
      const c1=AG21.proximos([mk('t10',600000),mk('t-1',-60000)],n).map(t=>t.id);
      const c2=AG21.proximos([mk('t10',600000),mk('t-3',-180000)],n).map(t=>t.id);
      const c3=AG21.proximos([mk('t10',600000),mk('t-2',-120000)],n).map(t=>t.id);return [c1,c2,c3]}""")
    ok('(c) com 1 min atrasada e outra em 10 min, vale a de 1 min',r[0]==['t-1'],str(r[0]))
    ok('(c) 3 min atrasada já passou da tolerância: vale a de 10 min',r[1]==['t10'],str(r[1]))
    ok('(c) exatamente 2 min atrasada ainda vale (limite da tolerância)',r[2]==['t-2'],str(r[2]))

    # (d) tudo atrasado há mais de 2 min: devolve a mais recente
    r=pg.evaluate("""()=>{const n=Date.now(),mk=(id,off)=>({id,vooId:'x',voo:'X',severidade:'agora',atraso:true,horarioRelacionado:n+off});
      return AG21.proximos([mk('t-10',-600000),mk('t-3',-180000),mk('t-5',-300000)],n).map(t=>t.id)}""")
    ok('(d) tudo atrasado há mais de 2 min: devolve a mais recente',r==['t-3'],str(r))

    # (e) lista vazia
    r=pg.evaluate("[AG21.proximos([],Date.now()),AG21.proximos(null,Date.now()),AG21.proximos(undefined,Date.now())]")
    ok('(e) lista vazia devolve lista vazia',r==[[],[],[]],str(r))

    # (f) número no sininho = número de voos com lembrete
    pg.evaluate("AG21.tick(0)")
    nb=pg.evaluate("document.getElementById('vbelln').textContent"); hid=pg.evaluate("document.getElementById('vbelln').hidden")
    voos=pg.evaluate("new Set(window.__all(['a','b']).map(t=>t.vooId)).size")
    ok('(f) #vbelln é igual ao número de voos com lembrete',(not hid) and nb==str(voos)==str(2),f'sininho={nb} voos={voos}')
    pg.evaluate("AG21.openBell()"); pg.wait_for_timeout(200)
    cards=pg.evaluate("document.querySelectorAll('#vsheet .sh-p .cd').length")
    ok('(f) o sininho aberto lista 1 cartão por voo',cards==2,f'cartões={cards}')
    pg.evaluate("closeSheet()")
    pg.evaluate("AG21.openScreen()"); pg.wait_for_timeout(200)
    t=pg.evaluate("document.querySelector('.screen[data-view=\"agora\"]').innerText")
    ok('"O que fazer agora?" mostra 1 lembrete por voo (2 cartões "Abrir")',pg.evaluate("document.querySelectorAll('.screen[data-view=\"agora\"] button.p').length")==2,t.replace('\n',' | ')[:200])
    pg.evaluate("rst()")

    # (g) dispensar o lembrete visível faz aparecer o seguinte do mesmo voo
    antes=pg.evaluate("window.__vis(['a','b']).filter(t=>t.vooId==='a')[0]")
    pg.evaluate("AG21.dispensar(window.__vis(['a','b']).filter(t=>t.vooId==='a')[0].id)")
    depois=pg.evaluate("window.__vis(['a','b']).filter(t=>t.vooId==='a')[0]")
    nb=pg.evaluate("document.getElementById('vbelln').textContent")
    ok('(g) depois de dispensar, aparece o seguinte do mesmo voo',depois and depois['id']!=antes['id'] and depois['horarioRelacionado']>antes['horarioRelacionado'],f"{antes['id']} -> {depois and depois['id']}")
    pg.evaluate("AG21.openBell()"); pg.wait_for_timeout(200)
    html=pg.evaluate("document.getElementById('vsheet').innerHTML")
    ok('(g) o sininho mostra o novo e não mostra o dispensado',(depois['id'] in html) and (antes['id'] not in html))
    pg.evaluate("closeSheet()")
    ok('(g) o número no sininho continua 2 (o voo ainda tem lembrete)',nb=='2',nb)

    # "Limpar todas" limpa os visíveis e o seguinte de cada voo aparece
    vis0=pg.evaluate("window.__vis(['a','b']).map(t=>t.id)")
    pg.evaluate("AG21.openBell()"); pg.wait_for_timeout(200); pg.evaluate("AG21.dispensarTodas()"); pg.wait_for_timeout(200)
    vis1=pg.evaluate("window.__vis(['a','b']).map(t=>t.id)")
    ok('"Limpar todas" limpa os visíveis e o seguinte de cada voo aparece',len(vis1)==2 and not set(vis0)&set(vis1),f'{vis0} -> {vis1}')
    pg.evaluate("closeSheet()")

    # (h) o mesmo lembrete não dispara toast duas vezes; só o visível dispara
    pg.evaluate("['loc6_r21_snooze','loc6_r21_seen','loc6_r21_dis'].forEach(k=>localStorage.removeItem(k));AG21.tick(0);window.__toasts.length=0")
    vis=pg.evaluate("window.__vis(['a','b']).length")
    pg.evaluate("AG21.tick(1)"); t1=len(pg.evaluate("window.__toasts"))
    pg.evaluate("AG21.tick(1)"); pg.evaluate("AG21.tick(1)"); t2=len(pg.evaluate("window.__toasts"))
    ok('(h) 1º tick dispara 1 toast por lembrete visível (os escondidos não disparam)',t1==vis==2,f'toasts={t1} visíveis={vis}')
    ok('(h) o mesmo lembrete não dispara toast duas vezes',t2==t1,f'{t1} -> {t2}')
    # 6 min depois o lembrete seguinte do voo a vira o visível e dispara UMA vez; o anterior (já avisado) não repete
    pg.clock.set_fixed_time('2026-12-03T09:06:00'); pg.evaluate("AG21.tick(1)"); t3=len(pg.evaluate("window.__toasts"))
    pg.evaluate("AG21.tick(1)"); t4=len(pg.evaluate("window.__toasts"))
    ok('(h) o lembrete seguinte dispara 1 toast quando passa a ser o visível',t3==t1+1,f'{t1} -> {t3}')
    ok('(h) e também não repete',t4==t3,f'{t3} -> {t4}')
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
