"""Testes 4.6: identificador do passageiro (nome + 5 últimos do documento), homônimos e máscara. Uso: python3 tests/pax-id-4_6.test.py <pasta-do-app> [porta]"""
import subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
import sys
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8898'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
errs=[];res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':400,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:%s/index.html'%PORT); pg.wait_for_timeout(1500); pg.evaluate(G)
    ok('docMask CPF', pg.evaluate("docMask('23718')")=='***.***.237-18')
    ok('docMask passaporte', pg.evaluate("docMask('8564Z')")=='******8564Z')
    ok('docKey completo', pg.evaluate("docKey('11122208809')")=='08809')
    ok('docKey mascarado', pg.evaluate("docKey('***.***.237-18')")=='23718')
    # homônimos: mesmo nome, documentos diferentes
    r=pg.evaluate("""()=>{localStorage.removeItem('loc6_pm');
      remember('Fernando Da Silva','Modec','Soldador','21999990001','11111');
      remember('Fernando Da Silva','Equinor','Operador','','22222');
      const a={n:'Fernando Da Silva',e:'Empresa não informada',c:'',d:'11111'};applyPM(a);
      const b={n:'Fernando Da Silva',e:'Empresa não informada',c:'',d:'22222'};applyPM(b);
      const c={n:'Fernando Da Silva',e:'Empresa não informada',c:''};applyPM(c);
      const d={n:'Fernando Da Silva',e:'Empresa não informada',c:'',d:'33333'};applyPM(d);
      return {a:[a.e,a.c,a.t],b:[b.e,b.c,b.t],c:[c.e,c.d||''],d:[d.e,d.mem||0],keys:Object.keys(LS('loc6_pm'))}}""")
    ok('homônimo A pega o cadastro dele', r['a']==['Modec','Soldador','21999990001'],str(r['a']))
    ok('homônimo B pega o cadastro dele', r['b'][:2]==['Equinor','Operador'],str(r['b']))
    ok('sem documento + 2 homônimos: não chuta', r['c'][0]=='Empresa não informada' and not r['c'][1],str(r['c']))
    ok('documento novo sem cadastro: não aplica', r['d'][0]=='Empresa não informada' and r['d'][1]==0,str(r['d']))
    ok('chaves com nome|doc', sorted(r['keys'])==['fernando da silva|11111','fernando da silva|22222'],str(r['keys']))
    # sem documento + 1 só cadastro: adota
    r=pg.evaluate("""()=>{localStorage.removeItem('loc6_pm');remember('Ana Souza','Petro','Eng','','98765');
      const p={n:'Ana Souza',e:'Empresa não informada',c:''};applyPM(p);return [p.e,p.c,p.d]}""")
    ok('único com o nome: aplica e adota o id', r==['Petro','Eng','98765'],str(r))
    # cadastro antigo (só nome) continua valendo para quem chega com documento
    r=pg.evaluate("""()=>{localStorage.setItem('loc6_pm',JSON.stringify({'jose lima':{n:'Jose Lima',e:'Modec',c:'Op',u:1}}));
      const p={n:'Jose Lima',e:'Empresa não informada',c:'',d:'55555'};applyPM(p);return [p.e,p.c]}""")
    ok('cadastro antigo (só nome) ainda vale', r==['Modec','Op'],str(r))
    # sugestões distinguem homônimos e mostram só máscara
    pg.evaluate("""()=>{localStorage.removeItem('loc6_pm');PAXP=null;
      remember('Fernando Da Silva','Modec','Soldador','','11111');remember('Fernando Da Silva','Equinor','Operador','','22222')}""")
    html=pg.evaluate("""()=>{S={ida:[],ret:[]};document.body.insertAdjacentHTML('beforeend','<div id="tx"><input id="mnida"><div class="ac"></div><select id="msida"><option value=""></option></select><input id="meida"><input id="mcida"><input id="mtida"></div>');
      const i=document.getElementById('mnida');i.value='fernando';acNome(i);return document.querySelector('#tx .ac').innerText}""")
    ok('duas sugestões de homônimos com máscara', '***.***.111-11' in html.replace('\n',' ') or '***.***.' in html, html.replace('\n',' | '))
    ok('2 botões', html.count('Fernando')==2, html)
    ok('CPF completo nunca aparece na tela', '11122208809' not in pg.evaluate("document.body.innerText"))
    r=pg.evaluate("""()=>{acNomePick(1,'ida');const n=document.getElementById('mnida');return [n.dataset.d,n.dataset.dn,document.getElementById('mcida').value]}""")
    ok('escolher grava o id escondido e preenche cargo', r[0] in ('11111','22222') and r[2] in ('Soldador','Operador'),str(r))
    r=pg.evaluate("""()=>{const n=document.getElementById('mnida');n.value='Outro Nome';acNome(n);return n.dataset.d||''}""")
    ok('mudar o nome limpa o id escondido', r=='')
    print('erros de página:',errs); ok('sem erros JS',not errs)
finally:
  srv.terminate()
print('RESULTADO',sum(res),'/',len(res))
