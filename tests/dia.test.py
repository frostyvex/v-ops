"""Testes da versão 4.2: voos de hoje (Status, Check-in, Próximos voos).
Uso: python3 tests/dia.test.py <pasta-do-app> [porta]   O relógio do navegador é fixado em 03/12/2026 09:00."""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8887'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{
 const base=(id,unit,etd,extra)=>Object.assign({m:{date:'03/12/2026',etd,unit,atend:id,cia:'Omni',prefix:'PR-OOV'},ida:[{n:'A B',e:'Modec'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'st'},extra||{});
 const F={
  a:base('a','BAC','07:15',{op21:{depReal:'07:20'},gen:1}),
  b:base('b','MV27','07:30',{op21:{depReal:'07:37'},gen:1}),
  c:base('c','BAC','12:15'),
  f:base('f','MV27','06:00',{fin:1}),
  g:Object.assign(base('g','BAC','12:15'),{m:{date:'02/12/2026',etd:'12:15',unit:'BAC',atend:'g',cia:'Omni',prefix:'PR-OOV'}}),
  h:base('h','BAC','11:40',{gen:1}),
 };
 Object.keys(F).forEach(k=>localStorage.setItem('loc6_'+k,JSON.stringify(F[k])));
 localStorage.setItem('loc6i',JSON.stringify(Object.keys(F).map(k=>({id:k,t:k,d:'',a:'',h:'',f:0,z:F[k].fin?1:0}))));
 localStorage.setItem('loc6_pv',JSON.stringify([
  {id:'p1',voo:'MV27',cia:'Omni',dest:'Caraguatatuba',etd:'12:30',ac:'PR-OOV',esc:'2026-12-02',op:'2026-12-03',sit:'previsto',opId:'',ts:1},
  {id:'p2',voo:'BAC',cia:'Omni',dest:'Bacalhau',etd:'01:00',ac:'',esc:'2026-12-02',op:'2026-12-03',sit:'previsto',opId:'',ts:2},
  {id:'p3',voo:'MV27',cia:'Omni',dest:'Caraguatatuba',etd:'12:30',ac:'',esc:'2026-12-03',op:'2026-12-04',sit:'previsto',opId:'',ts:3},
  {id:'p4',voo:'BAC',cia:'Omni',dest:'Bacalhau',etd:'13:00',ac:'',esc:'2026-12-02',op:'2026-12-03',sit:'concluido',opId:'',ts:4}]));
}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':400,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.clock.set_fixed_time('2026-12-03T09:00:00')
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G)
    txt="DIA.lista().map(x=>x.e.ident+' '+x.e.etd+' - '+x.fz.txt)"
    L=pg.evaluate(txt)
    print('  lista:',*L,sep='\n   ')
    ok('Cenário do usuário às 09:00: BAC 07:15 em desembarque no hangar da Omni',any(l=='Bacalhau 07:15 - desembarque 10:00 no hangar da Omni' for l in L))
    ok('MV27 07:30 em desembarque (decolagem 07:37 + 2:30)',any(l=='MV27 Caraguatatuba 07:30 - desembarque 10:07 no hangar da Omni' for l in L))
    ok('Bacalhau 12:15: check-in às 11:00 (regra Bacalhau 75 min)',any(l=='Bacalhau 12:15 - check-in às 11:00 no hangar da Omni' for l in L))
    ok('MV27 12:30 programado: check-in às 11:00 (regra MV27 90 min)',any(l=='MV27 Caraguatatuba 12:30 - check-in às 11:00 no hangar da Omni' for l in L))
    ok('Voo finalizado não aparece',not any('06:00' in l for l in L))
    ok('Voo de outro dia (02/12) não aparece',len([l for l in L if l.startswith('Bacalhau 12:15')])==1)
    ok('Programado de outro dia de operação não aparece (p3) e concluído não aparece (p4)',not any('13:00' in l for l in L))
    ok('Programado cuja janela já acabou (ETD 01:00 + voo + 30 min < 09:00) não aparece',not any('01:00' in l for l in L))
    ok('Check-in já encerrado (status gerado) mostra aguardando decolagem',any(l=='Bacalhau 11:40 - aguardando decolagem às 11:40' for l in L))
    ok('Ordem por horário',[l.split(' - ')[0] for l in L]==['Bacalhau 07:15','MV27 Caraguatatuba 07:30','Bacalhau 11:40','Bacalhau 12:15','MV27 Caraguatatuba 12:30'],str([l.split(' - ')[0] for l in L]))
    # telas
    pg.evaluate("abrirVoo('c')");pg.wait_for_timeout(600);pg.evaluate("tab('st')");pg.wait_for_timeout(300)
    t=pg.evaluate("document.querySelector('.dia').innerText")
    ok('Aba Status mostra a situação do dia e marca este voo','Situação dos voos de hoje' in t and 'Bacalhau 07:15 - desembarque 10:00' in t and 'este voo' in t)
    pg.evaluate("tab('ck')");pg.wait_for_timeout(300)
    t=pg.evaluate("document.querySelector('.dia').innerText")
    ok('Aba Check-in lista só quem tem check-in em aberto','Voos de hoje com check-in em aberto' in t and 'Bacalhau 12:15 - check-in às 11:00' in t and 'MV27 Caraguatatuba 12:30' in t and 'desembarque' not in t and 'aguardando' not in t,t.replace('\n',' | '))
    ok('Check-in: voo do outro (programado) tem botão Abrir operação',pg.evaluate("!!document.querySelector('.dia .dia-b')"))
    pg.evaluate("prox()");pg.wait_for_timeout(300)
    t=pg.evaluate("document.querySelector('.dia').innerText")
    ok('Próximos voos: topo mostra os voos de hoje em aberto','Hoje · voos em aberto para atender' in t and t.count(' - ')>=5,t.replace('\n',' | '))
    pg.focus('#app input[placeholder^="Buscar"]');pg.keyboard.type('MV27');pg.wait_for_timeout(300)
    ok('Busca em Próximos voos mantém o foco ao digitar',pg.evaluate("document.activeElement&&document.activeElement.placeholder&&document.activeElement.placeholder.startsWith('Buscar')") and pg.evaluate("document.activeElement.value")=='MV27')
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
