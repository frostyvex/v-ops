"""Voo sem desembarque MODEC (4.62.0): pergunta antes de começar, arte própria para o Não e volta ao Sim sem perder nada.
Uso: python3 tests/desembarque-sem-4_62_0.test.py <pasta-do-app> [porta]   Capturas em /tmp/sem_*.png"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8976'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const g=(d,...n)=>n.map(x=>({n:x,d,s:0}));
 localStorage.setItem('loc6t','d');
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico'}],ret:[{n:'Yennefer de Vengerberg',e:'MODEC',c:'Técnica'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
 cars:[],carsX:[{n:'115',p:g('Aeroporto Galeão - GIG','Jinx de Zaun','Yennefer de Vengerberg')},{n:'146',p:[...g('Rodoviária Novo Rio','Levi Ackerman','Satoru Gojo','Astarion Ancunin'),...g('Shopping Estrada Campos','Johnny Silverhand')]}],fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,d)
IMG='#vops-disemb-image-preview'
def abre(pg):
  pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(400); pg.evaluate("S.tab='md';save();app()")
def nova(b,W,H):
  c=b.new_context(viewport={'width':W,'height':H},accept_downloads=True,permissions=['clipboard-read','clipboard-write']); pg=c.new_page(); pg.set_default_timeout(6000); pg.on('pageerror',lambda e:errs.append(str(e))); return pg
P='.des-perg'
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('pc',1100,900),('celular',390,844)]:
      pg=nova(b,W,H); pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate(SEED); abre(pg)
      v=lambda: pg.evaluate("vopsDesembarque(vopsBridge.snapshot())"); tem=lambda s: bool(pg.query_selector(s))
      ok(f'[{nome}] sem resposta: pergunta e esconde o desembarque',tem(P) and not tem('#os') and v()=='')
      ok(f'[{nome}] a pergunta diz quantos MODEC há no retorno','1 colaborador MODEC' in pg.inner_text(P))
      pg.screenshot(path=f'/tmp/sem_{nome}_pergunta.png')
      pg.click(P+' >> text="Sim"'); ok(f'[{nome}] Sim abre o desembarque de sempre',tem('#os') and v()=='sim' and pg.evaluate('S.desModec')=='sim')
      pg.evaluate("S.cars=S.carsX;save();md();gerarImagemDesembarque()"); pg.wait_for_selector(IMG); pg.evaluate("vopsImgMarca('c')")
      pg.click('.vops-disemb-editor>summary'); pg.fill('[data-vops-visual=subtitle]','Teste de edição'); pg.evaluate("gerarImagemDesembarque()"); pg.wait_for_selector(IMG); pg.evaluate("vopsImgMarca('c')")
      cars=pg.evaluate('JSON.stringify(S.cars)')
      pg.click(P+' >> text="Não"'); ok(f'[{nome}] Não recolhe o resto e guarda a resposta',not tem('#os') and not tem('[data-b^=car]') and v()=='nao')
      ok(f'[{nome}] avisa que os carros continuam guardados','continuam guardados' in pg.inner_text(P))
      ok(f'[{nome}] a imagem do Não começa como não gerada','ainda não gerada' in pg.inner_text('#vops-disemb-saida'))
      pg.click('text=Gerar imagem'); pg.wait_for_selector(IMG); pg.wait_for_timeout(300)
      s=pg.evaluate("VOPSDesembarqueImagem.createSVG(vopsVisualBase().data).svg")
      ok(f'[{nome}] arte do Não: frase, sem carro e sem total','necessidade de' in s and 'CARRO' not in s and 'INFORMAÇÕES DE DESEMBARQUE' not in s and 'TOTAL' not in s and '>Atendimento realizado pelo preposto' in s)
      ok(f'[{nome}] não oferece mandar a imagem ao V-Drops',not tem('text=Enviar imagem ao V-Drops') and 'V-Drops' not in pg.inner_text('.vops-img-selos'))
      ok(f'[{nome}] texto pronto com a mesma frase','Não houve necessidade de desembarque logístico para colaboradores MODEC.' in pg.inner_text('[data-b=sdt]'))
      ok(f'[{nome}] sem rolagem lateral',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
      pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(2500); pg.screenshot(path=f'/tmp/sem_{nome}_nao.png')
      abre(pg); pg.wait_for_selector(IMG); ok(f'[{nome}] reabrir mantém o Não e a imagem',v()=='nao')
      pg.click(P+' >> text="Sim"'); pg.wait_for_selector(IMG)
      ok(f'[{nome}] voltar ao Sim traz carros, edição e situação',pg.evaluate('JSON.stringify(S.cars)')==cars and pg.input_value('[data-vops-visual=subtitle]')=='Teste de edição' and '✓ Copiada' in pg.inner_text('#vops-disemb-saida'))
      pg.evaluate("delete S.desModec;save();md()"); ok(f'[{nome}] voo antigo com carros, sem resposta: conta como Sim',v()=='sim' and tem('#os'))
      pg.evaluate("S.desModec='nao';S.tr=1;save();md()"); ok(f'[{nome}] transferido vale mais: sem pergunta',v()=='transferido' and not tem(P) and tem('#os'))
      pg.evaluate("S.tr=0;tab('lo')"); loc=lambda: pg.evaluate("vopsDesembarqueLoc(vopsBridge.snapshot())"); nome_=lambda: bool(pg.query_selector('[data-b=lop]'))
      ok(f'[{nome}] Locatrans sem resposta: vale Não, sem pendência em vermelho',loc()=='nao' and not nome_() and not tem('.blk-r.ruim') and pg.evaluate('S.desLoc')is None)
      pg.screenshot(path=f'/tmp/sem_{nome}_loc.png')
      pg.click(P+' >> text="Sim"'); ok(f'[{nome}] Locatrans Sim abre a programação',loc()=='sim' and nome_())
      pg.evaluate("S.lo.mot='Roach';save()"); pg.click(P+' >> text="Não"'); ok(f'[{nome}] Locatrans Não esconde e guarda',not nome_() and pg.evaluate('S.lo.mot')=='Roach')
      pg.evaluate("delete S.desLoc;save();lo()"); ok(f'[{nome}] voo antigo que já usou a Locatrans vale Sim',loc()=='sim' and nome_())
      pg.context.close()
    ok('Sem erros de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
