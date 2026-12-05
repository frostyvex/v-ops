"""Testes da versão 4.19.0: sininho e "O que fazer agora?" mostram só o PRÓXIMO lembrete de cada voo (AG21.proximos); VOPS21.build não mudou.
Uso: python3 tests/lembretes-4_19.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8901'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
# voo a: ETD daqui a ~92 min; voo b: ETD daqui a ~160 min (relativos ao relógio do navegador)
SEED="""()=>{const pad=n=>String(n).padStart(2,'0'),f=(min)=>{const d=new Date(Date.now()+min*60000);return [pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear(),pad(d.getHours())+':'+pad(d.getMinutes())]};
 const mk=(at,min)=>{const [dt,h]=f(min);return JSON.stringify({m:{date:dt,etd:h,unit:'MV27',atend:at,cia:'Omni',prefix:'PR-OOV'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico'}],ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'})};
 localStorage.setItem('loc6_a',mk('501',92));localStorage.setItem('loc6_b',mk('502',160));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'501',h:'',f:0,z:0},{id:'b',t:'MV27',d:'',a:'502',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
BUILD="(fl,dis)=>VOPS21.build(fl,{now:Date.now(),unitMinutesMap:{},snooze:{},dismissed:dis||{}})"
FL="ids=>{const o={};ids.forEach(i=>o[i]=JSON.parse(localStorage.getItem('loc6_'+i)));return o}"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':900})
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(1500); pg.evaluate(G); errs.clear()
    ev=lambda js,*a:pg.evaluate(js,*a) if a else pg.evaluate(js)
    # (a)
    r=ev("(()=>{const fl=("+FL+")(['a']),l=("+BUILD+")(fl),p=AG21.proximos(l,Date.now());return [l.length,p.length,p[0]&&p[0].vooId]})()")
    ok('(a) VOPS21.build gera VÁRIOS lembretes para um voo (base não mudou)',r[0]>=5,str(r))
    ok('(a) AG21.proximos devolve exatamente UM',r[1]==1,str(r))
    # (b)
    r=ev("(()=>{const fl=("+FL+")(['a','b']),l=("+BUILD+")(fl),p=AG21.proximos(l,Date.now());return [p.length,p.map(t=>t.vooId).sort()]})()")
    ok('(b) dois voos devolvem 2 (um por voo)',r[0]==2 and r[1]==['a','b'],str(r))
    # (c) tolerância de 2 min e (d) tudo atrasado
    r=ev("""(()=>{const fl=("""+FL+""")(['a']),l=("""+BUILD+""")(fl),n=Date.now(),base=l[0];
      const mk=(id,t)=>Object.assign({},base,{id:id,horarioRelacionado:t});
      const c=AG21.proximos([mk('v1',n-60000),mk('v2',n+600000)],n), c2=AG21.proximos([mk('v2',n+600000),mk('v1',n-60000)],n);
      const d=AG21.proximos([mk('o1',n-600000),mk('o2',n-300000),mk('o3',n-900000)],n);
      const lim=AG21.proximos([mk('l1',n-130000),mk('l2',n+600000)],n);
      return [c.length,c[0]&&c[0].id,c2[0]&&c2[0].id,d.length,d[0]&&d[0].id,lim[0]&&lim[0].id]})()""")
    ok('(c) tarefa 1 min atrasada e outra daqui a 10 min: vale a de 1 min (qualquer ordem de entrada)',r[0]==1 and r[1]=='v1' and r[2]=='v1',str(r))
    ok('(c) tarefa atrasada há mais de 2 min é pulada: vale a seguinte',r[5]=='l2',str(r))
    ok('(d) tudo atrasado há mais de 2 min: devolve a mais recente',r[3]==1 and r[4]=='o2',str(r))
    # (e)
    r=ev("[AG21.proximos([],Date.now()),AG21.proximos(null,Date.now()),AG21.proximos(undefined,Date.now())].map(x=>Array.isArray(x)&&x.length===0)")
    ok('(e) lista vazia devolve lista vazia',all(r),str(r))
    # (f) sininho
    ev("AG21.tick(0)"); pg.wait_for_timeout(300)
    nb=ev("(()=>{const e=document.getElementById('vbelln');return e?[e.hidden,e.textContent]:null})()")
    nv=ev("(()=>{const fl=("+FL+")(['a','b']);return new Set(("+BUILD+")(fl).map(t=>t.vooId)).size})()")
    ok('(f) número no sininho (#vbelln) = número de voos com lembrete',bool(nb) and not nb[0] and nb[1]==str(nv) and nv==2,f'{nb} voos={nv}')
    # (g) dispensar o visível mostra o seguinte do mesmo voo
    vis=lambda:ev("(()=>{const fl=("+FL+")(['a','b']),dis=JSON.parse(localStorage.getItem('loc6_r21_dis')||'{}');return AG21.proximos(("+BUILD+")(fl,dis),Date.now()).map(t=>[t.vooId,t.id,t.horarioRelacionado])})()")
    v0=vis(); a0=[x for x in v0 if x[0]=='a'][0]
    ev("AG21.dispensar('"+a0[1]+"')"); pg.wait_for_timeout(400)
    v1=vis(); a1=[x for x in v1 if x[0]=='a']
    ok('(g) dispensar o lembrete visível do voo a faz aparecer o seguinte do MESMO voo',len(a1)==1 and a1[0][1]!=a0[1] and a1[0][2]>a0[2],f'{a0[1]} -> {a1[0][1] if a1 else None}')
    nb=ev("document.getElementById('vbelln').textContent")
    ok('(g) o sininho continua com 1 lembrete por voo (2)',nb=='2',nb)
    # (h) sem toast duplicado. Voo a recebe ETD daqui a ~91 min: seu lembrete "checkin_inicio::0" acaba de vencer e deve disparar UMA vez
    ev("""(()=>{const pad=n=>String(n).padStart(2,'0'),d=new Date(Date.now()+91*60000),o=JSON.parse(localStorage.getItem('loc6_a'));o.m.date=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();o.m.etd=pad(d.getHours())+':'+pad(d.getMinutes());localStorage.setItem('loc6_a',JSON.stringify(o));
      localStorage.removeItem('loc6_r21_seen');localStorage.removeItem('loc6_r21_dis');window.__t=[];window.toast=function(m){window.__t.push(String(m))};return 0})()""")
    ev("AG21.tick(0)"); ev("AG21.tick(1)"); n1=len(ev("window.__t")); ev("AG21.tick(1)"); ev("AG21.tick(1)")
    t=ev("window.__t")
    ok('(h) um lembrete vencido dispara toast na 1ª vez (teste não é vazio)',n1==1,str(t)[:160])
    ok('(h) o mesmo lembrete não dispara toast duas vezes (3 ticks seguidos)',len(t)==1 and len(set(t))==1,str(t)[:160])
    seen=ev("Object.keys(JSON.parse(localStorage.getItem('loc6_r21_seen')||'{}'))")
    ok('(h) só o lembrete visível fica registrado como avisado (1 por voo vencido)',len(seen)==1 and seen[0].startswith('a::'),str(seen))
    ok('Sem erros de console/JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
