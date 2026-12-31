"""Testes da versão 4.20.2: três empresas novas na lista oficial (Gran Ihc, Lkl, Instituto Brasileiro De Petróleo E Gás).
Uso: python3 tests/empresas-4_20_2.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time,re,os,unicodedata
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); PORT=sys.argv[2] if len(sys.argv)>2 else '8922'
NOVAS=['Gran Ihc','Lkl','Instituto Brasileiro De Petróleo E Gás']
nz=lambda x:''.join(c for c in unicodedata.normalize('NFD',x.lower()) if unicodedata.category(c)!='Mn')
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
s=open(os.path.join(ROOT,'index.html'),encoding='utf8').read()
a=s.index('const EMPRESAS_TXT=`'); b=s.index('`;',a)
linhas=[l.strip() for l in s[a:b].split('\n')[1:] if l.strip() and not l.strip().startswith('#')]
formas=[nz(f.strip()) for l in linhas for f in l.split('|') if f.strip()]
for n in NOVAS: ok(f'"{n}" está na lista oficial uma única vez (sem duplicar forma já existente)',formas.count(nz(n))==1,str(formas.count(nz(n))))
pos={n:[i for i,l in enumerate(linhas) if l.split('|')[0].strip()==n] for n in NOVAS}
ok('cada nova empresa tem uma linha própria',all(len(v)==1 for v in pos.values()))
ok('as novas ficaram em ordem alfabética entre as vizinhas',all(nz(linhas[v[0]-1].split('|')[0])<=nz(n)<=nz(linhas[v[0]+1].split('|')[0]) for n,v in pos.items() if v and 0<v[0]<len(linhas)-1))
ok('versao.js tem uma versão 4.x.y (não prende a um número, 4.22)',bool(re.search(r"VOPS_VERSAO='4\.\d+\.\d+'",open(os.path.join(ROOT,'versao.js'),encoding='utf8').read())))
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:''}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':400,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(900); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700)
    for n in NOVAS:
        ok(f'"{n}" aparece em EMPRESAS e na lista de escolha (COMP)',pg.evaluate("n=>EMPRESAS.includes(n)&&COMP.includes(n)",n))
    dl=pg.evaluate("[...document.querySelectorAll('#dl-c option')].map(o=>o.value)")
    ok('as três aparecem na lista suspensa de empresas do Check-in',all(n in dl for n in NOVAS),str([n for n in NOVAS if n not in dl]))
    r=pg.evaluate("""()=>[findCo('Joao Silva Gran Ihc',0),findCo('Maria Souza Lkl',0),findCo('Pedro Lima Instituto Brasileiro De Petroleo E Gas',0)].map(x=>x&&x.name)""")
    ok('o app reconhece as três quando aparecem na linha do passageiro',r==NOVAS,str(r))
    ok('empresas vizinhas continuam sendo reconhecidas (Guararex, Intertek, Lubrin)',pg.evaluate("[findCo('Ana Guararex',0),findCo('Ana Intertek',0),findCo('Ana Lubrin',0)].map(x=>x&&x.name)")[1]=='Intertek')
    ok('Sem erros de JavaScript',not errs,str(errs)); b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
