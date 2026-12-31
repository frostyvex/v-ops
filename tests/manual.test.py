"""Testes do Manual de Atendimento (V-OPS 4.0).
Uso:  python3 tests/manual.test.py <pasta-do-app> [porta]
O script faz uma CÓPIA temporária do app, preenche a cópia com texto FICTÍCIO de teste (4 procedimentos aprovados
mais 3 casos de bloqueio) e testa nela. A pasta original nunca é alterada.
Obs.: remove a tela de login do Google (data-vops-gate) para navegar sem conta real."""
import sys,json,hashlib,subprocess,time,os,shutil,tempfile
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
SRC=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8898'
ROOT=tempfile.mkdtemp(prefix='vops-manual-test-'); shutil.copytree(SRC,ROOT,dirs_exist_ok=True)
def full(pid,t):
    return {"id":pid,"titulo":t,"status":"aprovado","aprovacao":{"por":"Fulano de Teste","data":"2026-12-02","versao":"T-1"},
     "quando":f"[TESTE-{pid}] quando usar","antes":["verificar A","verificar B"],"passos":["passo um","passo dois",{"titulo":"passo três","texto":"detalhe três"}],
     "mensagens":[{"titulo":"Msg 1","texto":f"Texto copiável de {pid}\nlinha 2 ✅"}],"erros":["erro comum X"],"confirmar":["confirmação Y"]}
W=lambda n,d:open(os.path.join(ROOT,'manual',n+'.json'),'w',encoding='utf-8').write(json.dumps(d,ensure_ascii=False,indent=2))
for pid,t in [("transferencia-sem-checkin","Transferência sem check-in realizado"),("transferencia-apos-checkin","Transferência após check-in"),("desembarque-modec","Desembarque MODEC"),("desembarque-locatrans","Desembarque Locatrans")]: W(pid,full(pid,t))
idx=json.load(open(os.path.join(ROOT,'manual','index.json'),encoding='utf-8'))
for pid,t in [("t-incompleto","Aprovado porém incompleto"),("t-exemplo","Aprovado com texto de exemplo"),("t-rascunho","Rascunho")]:
    idx["procedimentos"][pid]={"titulo":t,"arquivo":pid+".json"}
idx["categorias"][1]["procedimentos"]+=["t-incompleto","t-exemplo","t-rascunho"]
json.dump(idx,open(os.path.join(ROOT,'manual','index.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
inc=full("t-incompleto","x");inc["erros"]=[]; W("t-incompleto",inc)
ex=full("t-exemplo","x");ex["passos"][0]="[PREENCHER] passo"; W("t-exemplo",ex)
ras=full("t-rascunho","x");ras["status"]="rascunho"; W("t-rascunho",ras)
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
URL=f'http://localhost:{PORT}/index.html'; res=[]; errs=[]
def ok(n,c,d=''): res.append((n,bool(c),d)); print(('OK   ' if c else 'FALHA'),n,d)
H=lambda f:hashlib.md5(open(os.path.join(ROOT,f),'rb').read()).hexdigest()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':420,'height':900}); ctx.grant_permissions(['clipboard-read','clipboard-write'])
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    def boot(url=URL):
      pg.goto(url); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')")
    boot()
    pg.evaluate("""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
      localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'1',cia:'Omni',prefix:'PR-OOV'},ida:[],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
      localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}""")
    pg.reload(); pg.wait_for_timeout(800); pg.evaluate("document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')")
    # 1 abrir a seção e todos os procedimentos
    pg.evaluate("manualAtend()"); pg.wait_for_timeout(500)
    tiles=pg.evaluate("[...document.querySelectorAll('.screen[data-view=manual] .tile')].map(t=>t.textContent.trim())")
    cats=pg.evaluate("[...document.querySelectorAll('.mn-cat')].map(t=>t.textContent)")
    ok('Seção Manual abre com categorias',cats==['Transferência de voo','Desembarque'],str(cats))
    ids=['transferencia-sem-checkin','transferencia-apos-checkin','desembarque-modec','desembarque-locatrans']
    SECS=['Quando utilizar','O que verificar antes de começar','Passos','Mensagens prontas','Erros comuns','Como confirmar que terminou corretamente']
    for i in ids:
      pg.evaluate(f"manualProc('{i}')"); pg.wait_for_timeout(350)
      h=pg.evaluate("document.querySelector('.screen[data-view=manual]').innerText")
      okS=all(x in h for x in SECS); okP=pg.evaluate("document.querySelectorAll('.mn-passos li').length")==3
      ok(f'Abre {i}: 6 seções e 3 passos numerados',okS and okP and 'Manual oficial' in h)
    # 2 bloqueios
    for i,nome in [('t-incompleto','aprovado mas incompleto'),('t-exemplo','com texto de exemplo'),('t-rascunho','rascunho')]:
      pg.evaluate(f"manualProc('{i}')"); pg.wait_for_timeout(350)
      h=pg.evaluate("document.querySelector('.screen[data-view=manual]').innerText")
      ok(f'Bloqueado ({nome}): mostra "Em elaboração" e nenhum passo','Em elaboração' in h and 'passo um' not in h and pg.evaluate("document.querySelectorAll('.mn-passos').length")==0)
    pg.evaluate("manualAtend()"); pg.wait_for_timeout(400)
    st=pg.evaluate("[...document.querySelectorAll('.screen[data-view=manual] .tile small')].map(t=>t.textContent)")
    ok('Lista marca os 3 bloqueados como "Em elaboração" e os 4 completos como aprovados',st.count('Em elaboração · conteúdo oficial pendente')==3 and st.count('Procedimento aprovado')==4,str(st))
    # 3 ajuda contextual
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(600)
    # 4.12.0: o botão "?" saiu da barra de abas; manualAjuda() (o que ele chamava) continua existindo e é o que os testes abaixo acionam
    ok('Botão (?) não está mais na barra do voo (4.12.0) e manualAjuda() continua existindo',pg.evaluate("!document.querySelector('#tabs .hlp')&&typeof manualAjuda==='function'"))
    for tab,esp in [('md','Desembarque MODEC'),('lo','Desembarque Locatrans')]:
      pg.evaluate(f"tab('{tab}')"); pg.wait_for_timeout(400); pg.evaluate("manualAjuda()"); pg.wait_for_timeout(500)
      t=pg.evaluate("document.querySelector('.screen[data-view=manual] h2').textContent")
      ok(f'(?) na aba {tab} abre direto "{esp}"',t==esp,t)
    pg.evaluate("tab('cm')"); pg.wait_for_timeout(400); pg.evaluate("manualAjuda()"); pg.wait_for_timeout(500)
    ct=pg.evaluate("[...document.querySelectorAll('.mn-cat')].map(t=>t.textContent)"); tl=pg.evaluate("document.querySelectorAll('.screen[data-view=manual] .tile').length")
    ok('(?) na aba Comunicações abre a categoria Transferência (2 procedimentos)',ct==['Transferência de voo'] and tl==2,f'{ct} {tl}')
    pg.evaluate("tab('ck')"); pg.wait_for_timeout(400); pg.evaluate("manualAjuda()"); pg.wait_for_timeout(500)
    ok('(?) em Check-in abre o Manual completo',pg.evaluate("document.querySelectorAll('.mn-cat').length")==2)
    pg.evaluate("[...document.querySelectorAll('.screen button')].find(b=>/Voltar ao voo/.test(b.textContent)).click()"); pg.wait_for_timeout(500)
    ok('"Voltar ao voo" retorna à aba onde estava',pg.evaluate("S.tab")=='ck' and pg.evaluate("!!document.querySelector('#tabs')"))
    # 4 copiar
    pg.evaluate("manualProc('desembarque-modec')"); pg.wait_for_timeout(400)
    pg.click('.mn-msg button.p'); pg.wait_for_timeout(400)
    clip=pg.evaluate("navigator.clipboard.readText()")
    ok('Copiar põe o texto exato da mensagem na área de transferência',clip=='Texto copiável de desembarque-modec\nlinha 2 ✅',repr(clip))
    # 5 prévia
    boot(URL+'?manualPreview=1'); pg.evaluate("manualProc('t-rascunho')"); pg.wait_for_timeout(450)
    h=pg.evaluate("document.querySelector('.screen[data-view=manual]').innerText")
    ok('Modo prévia mostra rascunho com faixa "NÃO APROVADO"','RASCUNHO — NÃO APROVADO' in h and 'passo um' in h)
    pg.evaluate("manualProc('t-incompleto')"); pg.wait_for_timeout(350)
    ok('Modo prévia indica o que falta',('Falta:' in pg.evaluate("document.querySelector('.screen[data-view=manual]').innerText")))
    boot()
    # 6 atualização de conteúdo sem mexer no código
    h0=H('index.html'),H('sw.js')
    f=os.path.join(ROOT,'manual','desembarque-modec.json'); d=json.load(open(f,encoding='utf-8')); d['passos'][0]='PASSO ATUALIZADO PELO ARQUIVO'; json.dump(d,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    pg.reload(); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')")
    pg.evaluate("manualProc('desembarque-modec')"); pg.wait_for_timeout(450)
    ok('Editar só o JSON atualiza o manual, sem tocar em index.html/sw.js','PASSO ATUALIZADO PELO ARQUIVO' in pg.evaluate("document.querySelector('.screen[data-view=manual]').innerText") and h0==(H('index.html'),H('sw.js')))
    # voltar a pendente => some
    d['status']='pendente'; json.dump(d,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    pg.reload(); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')")
    pg.evaluate("manualProc('desembarque-modec')"); pg.wait_for_timeout(450)
    ok('Trocar status para "pendente" retira o conteúdo da tela','Em elaboração' in pg.evaluate("document.querySelector('.screen[data-view=manual]').innerText") and 'PASSO ATUALIZADO' not in pg.evaluate("document.body.innerText"))
    # 7 fallback de cópia existente continua intacto
    ok('Função original manual(s) (cópia manual) preservada',pg.evaluate("typeof manual==='function' && manual.length===1"))
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally:
  srv.terminate(); shutil.rmtree(ROOT,ignore_errors=True)
f=sum(1 for r in res if not r[1]); print(f'\nAprovados: {len(res)-f} · Falhas: {f}'); sys.exit(1 if f else 0)
