"""V-OPS 4.39.3 no navegador: texto vindo de fora (cadastro da equipe, backup) nunca vira código nem elemento na tela, e CPF completo nunca é guardado.
Dados fictícios. Uso: python3 tests/seguranca-4_39_3.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,json,re,glob,os
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8939'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
# marcador inofensivo: se o texto for interpretado, nasce um elemento <i data-furo> ou window.__furo muda
X="""x"><i data-furo></i>'+(window.__furo=1)+'"""
SEED="""X=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const v={m:{date:hoje,etd:'07:30',unit:'MV22',atend:'501',cia:'Omni',prefix:'PR-OON'},ida:[{n:'Ahri Fox',e:'MODEC',c:'Diver',d:X},{n:"Kaisa D'Void",e:X,c:X}],ret:[{n:X,e:'MODEC',c:'',d:X}],man:{ci:'07:00',troca:X,ns:{on:false,sel:[],tx:X},rt:{on:false,tx:X},ml:{on:false,tx:X},fr:{on:false,tx:X}},cars:[],te:["Vi D'Zaun",X,''],tr:1,fin:0,ok:true,tab:'ck'};
 localStorage.setItem('loc6_a',JSON.stringify(v));localStorage.setItem('loc6_'+X,JSON.stringify(v));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV22',d:'',a:X,h:'07:30',f:0,z:0},{id:X,t:'MV22',d:'',a:'9',h:'08:00',f:0,z:0}]));
 localStorage.setItem('loc6_pm',JSON.stringify({'jinx|x':{n:'Jinx de Zaun',e:X,c:X,t:X,d:X,u:5}}));
 localStorage.setItem('loc6_pv',JSON.stringify([{id:X,voo:'1',data:hoje},{id:'b1',voo:X,cia:X,dest:X,etd:X,ac:X,obs:X,data:hoje}]))}"""
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':900}); errs=[]
    cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort())
    pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(SEED,X); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    def limpo(onde):
        f=pg.evaluate("""()=>{const o=[...document.querySelectorAll('i[data-furo]')].map(e=>e.parentElement.outerHTML.slice(0,160));
          document.querySelectorAll('[onclick],[onchange],[oninput]').forEach(e=>{for(const a of ['onclick','onchange','oninput']){const c=e.getAttribute(a)||'';if(c.includes('__furo'))o.push(a+': '+c.slice(0,120))}});return window.__furo?['executou',...o]:o}""")
        ok(onde,not f,str(f[:3]))
    limpo('lista de voos'); ok('voo com id adulterado não aparece',pg.evaluate("IX().length===1&&pvGet().length===1"))
    for js in ["nav('inicio')","nav('prox')","prox()","pvOpen('b1')","nav('voos')","nav('dash')","nav('cfg')","lista()","rel('a')"]:
        pg.evaluate("j=>{try{(0,eval)(j)}catch(e){}}",js); pg.wait_for_timeout(200); limpo('tela '+js)
    pg.reload(); pg.wait_for_timeout(600); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(500); pg.evaluate(G)
    for tb in ['ck','md','st','cm','lo']:
        pg.evaluate("t=>{try{tab(t)}catch(e){}}",tb); pg.wait_for_timeout(120); limpo('aba '+tb)
    pg.evaluate("tab('ck')"); pg.evaluate("ed('ida',1)"); limpo('edição de passageiro')
    pg.evaluate("tab('ck')"); pg.evaluate("(()=>{const i=document.querySelector('#mnida');i.value='jinx';acNome(i)})()"); pg.wait_for_timeout(150)
    ok('autocompletar acha o cadastro',pg.locator('.acb').count()>0); limpo('autocompletar')
    pg.evaluate("window.__c=[];cpy=s=>window.__c.push(s);document.body.insertAdjacentHTML('beforeend','<div id=tu>'+trUI()+'</div>')"); limpo('voo transferido')
    pg.evaluate("document.querySelectorAll('#tu button').forEach(b=>{if(/cpy\\(S\\.te/.test(b.getAttribute('onclick')))b.click()})")
    ok('copiar analista funciona com apóstrofo no nome',pg.evaluate("window.__c[0]===\"Vi D'Zaun\""),str(pg.evaluate("window.__c")))
    ok('final do documento continua aparecendo',pg.evaluate("docMask('08809')")=='***.***.088-09')
    pg.goto(f"http://localhost:{PORT}/index.html#a'b"); pg.reload(); pg.wait_for_timeout(500); ok('endereço adulterado é ignorado',pg.evaluate("ID")=='')
    def link(antes,k,aceita):
        q=[]; pg.evaluate("a=>a?localStorage.setItem('loc6_key',a):localStorage.removeItem('loc6_key')",antes)
        h=lambda d:(q.append(d.message),d.accept() if aceita else d.dismiss()); pg.on('dialog',h)
        pg.goto(f"http://localhost:{PORT}/index.html?k={k}"); pg.wait_for_timeout(400); pg.remove_listener('dialog',h)
        return pg.evaluate("localStorage.getItem('loc6_key')"),len(q),'?k' in pg.url
    ok('link com chave: primeira vez salva sem perguntar',link('','CHAVE-A',False)==('CHAVE-A',0,False))
    ok('link com chave: outra chave só troca se a pessoa aceitar',link('CHAVE-A','CHAVE-B',False)==('CHAVE-A',1,False) and link('CHAVE-A','CHAVE-B',True)==('CHAVE-B',1,False))
    ok('link com chave: mesma chave não pergunta',link('CHAVE-A','CHAVE-A',False)==('CHAVE-A',0,False))
    # CPF completo: põe um número falso em cada formato de manifesto e procura no que o app guardaria
    F='11122208809'; M='111.222.088-09'; vaz=[]
    fs=[open(f,encoding='utf8').read() for f in sorted(glob.glob(os.path.join(ROOT,'tests/manifestos/*.txt')))]
    tx=[]
    for s in fs:
        for c in (F,M):
            tx.append(re.sub(r'(?m)^([A-ZÀ-Ú]{3,}(?: [A-ZÀ-Ú]+){1,5})$',lambda m:m[1]+' '+c,s)); tx.append(re.sub(r'(?m)^([A-ZÀ-Ú]{3,}(?: [A-ZÀ-Ú]+){1,5})$',lambda m:c+' '+m[1],s))
    tx.append('\n'.join(f'{i} TT 1 1/2 AHRI FOX {F} M MODEC ____' for i in range(1,4)))
    tx.append('MANIFESTO DE TRANSPORTE\nATENDIMENTO: 0001234\nEMBARQUE Quantidade 2\n'+'\n'.join(f'10000000000{i} 1/2 JINX DE ZAUN {c}' for i,c in enumerate((F,M,F,M))))
    for i,s in enumerate(tx):
        o=pg.evaluate("s=>JSON.stringify(parse(s,''))",s)
        if F in o or M in o: vaz.append((i,o[max(0,(o.find(F)if F in o else o.find(M))-60):][:90]))
    ok('CPF completo não é guardado em nenhum formato',not vaz,str(vaz[:3]))
    ok('sem erro de JavaScript',not errs,str(errs[:3])); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
