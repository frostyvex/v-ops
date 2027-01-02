"""V-OPS 4.135.0 no navegador: busca do Dashboard por voo de qualquer dia e por passageiro. Nomes fictícios, nuvem de mentira.
Uso: python3 tests/busca-4_135_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9230'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
MONTA="""()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();
 const P=VOPSProgramacao,D=n=>{const d=new Date();d.setDate(d.getDate()+n);return P.iso(d)};window.DD=D;
 const V=(n,h,p,u,c,d,s)=>({num:n,etd:h,dep:'',prefix:p,model:'AW139',cia:'Omni',unit:u,sit:s||'previsto',dests:[{c,n:d}]});
 P.gravar('SBMI',D(0),{ts:Date.now(),flights:[V('900000001','23:50','PR-JJK','MV32','FPAB','FPSO Almirante Barroso'),V('900000002','23:52','PR-LOL','MV27','FPCA','Caraguatatuba')]});
 P.gravar('SBMI',D(-2),{ts:Date.now(),flights:[V('900000050','08:10','PR-NCT','MV33','FPAG','Anita Garibaldi','transferido'),V('900000060','09:00','PR-EXO','MV23','FPSP','São Paulo','pousou')]});
 P.gravar('SBJR',D(-1),{ts:Date.now(),flights:[V('900000070','10:00','PR-VIX','FPIB','FPIB','Ilhabela','pousou')]});
 const ix=[],poe=(id,at,dia,un,ac,x)=>{const date=P.br(dia),s=Object.assign({ok:1,fin:1,tab:'ck',m:{atend:at,date,unit:un,prefix:ac,etd:'09:00',cia:'CHC',tipo:'PE'},ida:[],ret:[],al:[],man:{ci:'',troca:'',ns:{on:0,sel:[],tx:''},rt:{on:0,tx:''},ml:{on:0,tx:''}},lo:{},free:0},x||{});localStorage.setItem('loc6_'+id,JSON.stringify(s));ix.push({id,t:un+' · '+ac+' · 09:00 · '+date,d:dia,h:'09:00',a:at,f:x&&x.free?1:0,z:s.fin})};
 poe('aa1','900000060',D(-2),'MV23','PR-EXO',{ida:[{n:'Geralt De Rívia',e:'MODEC',c:'',d:'77777',t:'21 90000-1234'}],ret:[{n:'Mariana Jinx Da Silva',e:'TITA & CIA',c:''}]});
 poe('aa2','599999991','2025-03-10','MV26','PR-AAA'); poe('aa3','900000002',D(0),'MV27','PR-LOL',{fin:0,ida:[{n:'Ana Lux Crownguard',e:'MODEC',c:''}]});
 poe('aa4','','2026-05-05','','PR-FRE',{free:1,fd:'2026-05-05',pouso:'15:00',ret:[{n:'Satoru Gojo',e:'Modec',c:''}]});
 window.NM=+(window.NM||0);for(let i=0;i<NM;i++)poe('zz'+i,'8'+String(i).padStart(8,'0'),'2026-0'+(1+i%9)+'-1'+i%10,'MV24','PR-ZZZ',{ida:Array.from({length:12},(_,k)=>({n:'Teemo Numero '+k,e:'MODEC',c:''})),ret:Array.from({length:12},(_,k)=>({n:'Ahri Numero '+k,e:'MODEC',c:''}))});
 localStorage.setItem('loc6i',JSON.stringify(ix));VOPSAero.escolher('SBMI');nav('dash')}"""
NUVEM="""()=>{window.LIDO=[];VOPSCloud.listasVoo={ler:async n=>{LIDO.push(n);if(window.CAIU)throw Error('x');return n==='lista-2025-03'?{schema:1,t:JSON.stringify({aa2:{i:[['Maomao Boticária','SBM OFFSHORE','55555']],r:[],x:''}})}:null},junta:async()=>{}};return VOPSListas.entrou('jinx')}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1440,900)]:
      pg=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(MONTA); pg.wait_for_timeout(300)
      r=pg.locator('#vod-res'); bx=pg.locator('#vod-search'); ach=pg.locator('#vod-res .flw:has(.ach)')
      def q(t): bx.fill(t); pg.wait_for_timeout(80); return r.inner_text()
      ok(nome+': sem busca, nada de outros dias',ach.count()==0)
      t=q('mv'); ok(nome+': duas letras filtram só o dia',ach.count()==0 and 'PR-JJK' in t,t)
      t=q('900000050'); ok(nome+': voo de dois dias atrás pelo número',ach.count()==1 and 'PR-NCT' in t and 'Transferido' in t and 'mas achei este' in t,t)
      t=q('exo'); ok(nome+': voo seu não repete o da programação',ach.count()==1 and 'Seu' in t,t)
      t=q('prvix'); ok(nome+': aeronave sem traço, outro aeroporto',ach.count()==1 and 'Aerojac' in t,t)
      t=q('10/03/2025'); ok(nome+': voo seu antigo pela data',ach.count()==1 and '599999991' in t,t)
      t=q('geralt rivia'); ok(nome+': passageiro sem acento, com sentido e empresa','Geralt De Rívia · embarque · MODEC' in t and ach.count()==1,t)
      ok(nome+': não mostra documento nem telefone','77777' not in t and '1234' not in t); q('77777'); ok(nome+': documento não é buscável',ach.count()==0)
      t=q('ana'); ok(nome+': "ana" acha Ana no voo de hoje e não Mariana','Ana Lux Crownguard' in t and 'Mariana' not in t,t)
      t=q('mv23 silva'); ok(nome+': unidade e nome juntos','Mariana Jinx Da Silva · desembarque' in t and ach.count()==1,t)
      t=q('gojo'); ok(nome+': desembarque livre','Satoru Gojo' in t and ach.count()==1,t); ach.locator('.vab').click(); pg.wait_for_timeout(500); ok(nome+': desembarque livre abre',pg.evaluate('vopsBridge.id()')=='aa4'); pg.evaluate("nav('dash')"); pg.wait_for_timeout(200); ok(nome+': voltar de voo finalizado não desliga o Dashboard',bx.is_enabled())
      t=q('yennefer'); ok(nome+': nada achado avisa','Nenhum voo ou passageiro encontrado' in t,t)
      q(''); bx.click(); pg.evaluate("window.CAMPO=document.getElementById('vod-search')"); pg.keyboard.type('geralt',delay=15); ok(nome+': escrever não troca o campo nem perde o foco',pg.evaluate("CAMPO===document.activeElement&&CAMPO.isConnected") and 'Geralt' in r.inner_text())
      ok(nome+': nada passa da largura',pg.evaluate("document.documentElement.scrollWidth<=innerWidth")); ok(nome+': botão de 40px ou mais',ach.locator('.vab').first.bounding_box()['height']>=40)
      pg.evaluate("window.CAIU=1"); pg.evaluate(NUVEM); pg.evaluate("Date.now=(f=>()=>f()+61000)(Date.now)"); t=q('maomao'); pg.wait_for_timeout(200); t=r.inner_text()
      ok(nome+': conta fora do ar avisa','não puderam ser lidas' in t,t)
      pg.evaluate("window.CAIU=0;Date.now=(f=>()=>f()+61000)(Date.now)"); q('maoma'); q('maomao'); pg.wait_for_timeout(300); t=r.inner_text()
      ok(nome+': passageiro que está só na conta','Maomao Boticária · embarque · SBM OFFSHORE' in t and '55555' not in t,t)
      ok(nome+': lê só o mês que falta',set(pg.evaluate('LIDO'))=={'lista-2025-03'},pg.evaluate('LIDO')); n=pg.evaluate('LIDO.length'); pg.evaluate("Date.now=(f=>()=>f()+61000)(Date.now)"); q('geralt'); pg.wait_for_timeout(150); ok(nome+': não lê de novo',pg.evaluate('LIDO.length')==n)
      t=q('mv23'); ok(nome+': filtro SBM vale para os outros dias',ach.count()>0); pg.locator('[data-vod=filtro][data-arg=SBM]').click(); ok(nome+': filtro tira os MODEC e explica',ach.count()==0 and 'olhando só' in r.inner_text(),r.inner_text()); pg.locator('[data-vod=filtro][data-arg=all]').click()
      if IMG: q('mv23'); pg.locator('.tabs').scroll_into_view_if_needed(); pg.evaluate("document.querySelector('#vod .tabs').scrollIntoView();scrollBy(0,-90)"); pg.wait_for_timeout(200); pg.screenshot(path=f'{IMG}/{nome}-voo.png'); q('geralt'); pg.evaluate("document.querySelector('#vod .tabs').scrollIntoView();scrollBy(0,-90)"); pg.wait_for_timeout(200); pg.screenshot(path=f'{IMG}/{nome}-passageiro.png')
      q('prvix'); ach.locator('.vab').click(); pg.wait_for_timeout(400); v=pg.locator('#vod-ver')
      ok(nome+': voo da programação de outro dia abre só para ver',v.count()==1 and 'PR-VIX' in v.inner_text() and pg.evaluate('VOPSDashboard.estado.dia===DD(-1)'),v.count()); pg.keyboard.press('Escape')
      q('geralt'); ach.locator('.vab').click(); pg.wait_for_timeout(500); ok(nome+': voo seu abre direto',pg.evaluate('vopsBridge.id()')=='aa1' and 'Geralt De Rívia' in pg.inner_text('#app'))
      pg.context.close()
    # ano inteiro salvo, processador lento como o de celular
    pg=b.new_context(viewport={'width':384,'height':832},service_workers='block').new_page(); pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate("window.NM=1000"); pg.evaluate(MONTA); pg.context.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate',{'rate':4})
    T="t=>{const e=document.getElementById('vod-search'),a=performance.now();e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));return Math.round(performance.now()-a)}"
    m=[pg.evaluate(T,t) for t in ('tee','teem','teemo','teemo n')]; print('ms por letra',m); ok('1000 voos: cada letra em menos de 400 ms',max(m[1:])<400,m)
    ok('mostra 30 e oferece mais',pg.locator('#vod-res .ach').count()==30 and pg.locator('[data-vod=maisbusca]').count()==1); pg.locator('[data-vod=maisbusca]').click(); ok('mostrar mais',pg.locator('#vod-res .ach').count()==90)
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
