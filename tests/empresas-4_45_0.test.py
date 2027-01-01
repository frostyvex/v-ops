"""V-OPS 4.45.0 no navegador: primeiro acesso por empresa e equipe, quem já usava, troca de empresa e edição pelo administrador.
Nuvem e planilhas de mentira, nomes fictícios. Uso: python3 tests/empresas-4_45_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8945'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
HEX='https://script.google.com/macros/s/'+'h'*30+'/exec'
NUVEM="""([eu,mail,B])=>{window.B=B;const W=[],avisa=()=>W.forEach(w=>w()),ob=(f)=>{W.push(f);setTimeout(f,5);return()=>{const i=W.indexOf(f);if(i>=0)W.splice(i,1)}};window.avisa=avisa;window.PAX=[];
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},getMeta:async()=>null,setMeta:async()=>{},
  watchUm:(c,id,cb)=>ob(()=>cb((B[c]||{})[id]||null)),watchLista:(c,cb)=>ob(()=>cb(B[c]||{})),watchEmpresas:(cb,er)=>B.semRegra?(setTimeout(er,5),()=>{}):ob(()=>cb(JSON.parse(JSON.stringify(B.empresas)),true)),
  watchPax:(s,cb,e,emp)=>{PAX.push('le:'+(emp||'raiz'));return()=>{}},pushPax:async(id,e,emp)=>{PAX.push('grava:'+(emp||'raiz')+':'+e.n);return true},
  apagaDoc:async(c,id)=>{delete B[c][id];avisa()},setDocHora:async(c,id,d)=>{(B[c]=B[c]||{})[id]=JSON.parse(JSON.stringify(d));avisa()}});
 VOPSCloud.core.onSignedIn({uid:eu,displayName:'',email:mail})}"""
def banco(**x):
    b={'contas':{},'acesso':{},'mensalidade':{},'admins':{},'equipe':{},'etiquetas':{},'vinculos':{},'config':{},'empresas':{'hextech':{'nome':'Hextech','planilha':HEX,'equipes':[{'id':'piltover','nome':'Piltover','vdrops':False}]},'zaun':{'nome':'Zaun','planilha':'','equipes':[]}}}
    b.update(x); return b
res=[]; chamadas=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def planilha(r):
    q=json.loads(r.request.post_data); hx=HEX in r.request.url; chamadas.append(('hex' if hx else 'loc',q['key'],len(q['push'])))
    certo=q['key']==('poro' if hx else 'titan')
    r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'ok':True,'pm':[],'ce':[],'now':1} if certo else {'ok':False,'err':'chave'}))
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-proxy-server']); errs=[]
    def rota(r):
        u=r.request.url
        if '//localhost' in u: r.continue_()
        elif 'script.google.com' in u: planilha(r)
        else: r.abort()
    def abre(w,h,eu,mail,banc,ls=None,**k):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',device_scale_factor=2 if FOTOS else 1,**k); cx.route('**/*',rota)
        cx.add_init_script("if(!sessionStorage.ini){sessionStorage.ini=1;Object.entries("+json.dumps(ls or {})+").forEach(([k,v])=>localStorage.setItem(k,v))}")
        pg=cx.new_page(); pg.set_default_timeout(4000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()")
        pg.antes=pg.locator('#vops-preposto-gate').is_visible(); pg.evaluate(NUVEM,[eu,mail,banc]); pg.wait_for_timeout(400); return pg
    def foto(pg,n):
        if FOTOS: pg.wait_for_timeout(400); pg.screenshot(path=f'{FOTOS}/{n}.png')
    LS=lambda pg,k: pg.evaluate('k=>localStorage.getItem(k)',k)
    G='#vops-preposto-gate'; enviar=lambda pg:(pg.click(G+' button[type=submit]'),pg.wait_for_timeout(400))
    aviso=lambda pg:pg.inner_text('#vops-preposto-gate-feedback')

    pg=abre(1280,900,'jinx','jinx@zaun.test',banco())
    ok('antes da conta Google a tela não aparece',not pg.antes); ok('depois da conta aparece',pg.locator(G).is_visible())
    ok('sem senha antes de escolher a empresa',pg.locator('#vops-emp-senha').count()==0); enviar(pg); ok('nome obrigatório','nome e sobrenome' in aviso(pg))
    pg.fill('#vops-preposto-gate-name','Jinx de Zaun'); enviar(pg); ok('empresa obrigatória','Escolha a empresa' in aviso(pg))
    pg.select_option('#vops-emp-sel','locatrans'); ok('MODEC e SBM para marcar',pg.locator('.emp-eq label').all_inner_texts()==['MODEC','SBM']); enviar(pg); ok('equipe obrigatória','pelo menos uma equipe' in aviso(pg))
    pg.get_by_text('MODEC',exact=True).click(); pg.get_by_text('SBM',exact=True).click(); enviar(pg); ok('senha obrigatória','Digite a senha' in aviso(pg))
    ok('sem atalho de pular para quem não é administrador',pg.get_by_text('Entrar sem a senha').count()==0)
    foto(pg,'1-primeiro-acesso'); pg.fill('#vops-emp-senha','errada'); enviar(pg); ok('senha errada não entra','Senha incorreta' in aviso(pg) and not LS(pg,'loc6_key') and pg.locator(G).is_visible())
    pg.fill('#vops-emp-senha','titan'); enviar(pg); ok('senha certa salva',LS(pg,'loc6_key')=='titan' and LS(pg,'vops_chave_emp')=='locatrans')
    ok('duas equipes gravadas na nuvem',pg.evaluate("B.vinculos.jinx.equipes.join()")=='modec,sbm'); ok('senha não vai para nada que o administrador lê','titan' not in pg.evaluate('JSON.stringify(B)'))
    ok('avisa que a senha está correta','Senha correta ✓' in pg.inner_text('#vops-emp-passo2'))
    ok('quem atende MODEC vê o passo do V-Drops','Tampermonkey' in pg.inner_text('#vops-emp-passo2')); foto(pg,'2-passo-do-v-drops')
    pg.get_by_text('Entrar no V-OPS').click(); ok('entra',not pg.locator(G).is_visible() and pg.locator('#vsn [data-n=vdrops]').is_visible())
    pg.evaluate("nav('cfg')"); ok('Configurações mostra empresa e equipes','Locatrans · MODEC, SBM' in pg.inner_text('#vops-emp-perfil'))

    pg.evaluate("localStorage.setItem('loc6_q',JSON.stringify([{k:'x',n:'Viktor do Hexcore',u:1}]))"); chamadas.clear(); pg.get_by_text('Mudar empresa ou equipe').click(); pg.select_option('#vops-emp-sel','hextech'); pg.get_by_text('Piltover',exact=True).click(); pg.fill('#vops-emp-senha','poro'); enviar(pg)
    ok('troca de empresa: o que faltava foi para a planilha antiga',('loc','titan',1) in chamadas and all(c[2]==0 for c in chamadas if c[0]=='hex'),chamadas); ok('senha nova no lugar da antiga',LS(pg,'loc6_key')=='poro')
    ok('sem V-Drops nessa equipe',pg.locator('#vsn [data-n=vdrops]').is_hidden() and not pg.locator(G).is_visible())
    pg.context.close()

    pg=abre(390,844,'vi','vi@piltover.test',banco(equipe={'vi@piltover.test':{'emp':'hextech'}}),{'loc6_pm':json.dumps({'ekko':{'n':'Ekko','e':'Zaun','u':5}})})
    pg.fill('#vops-preposto-gate-name','Vi de Zaun'); pg.select_option('#vops-emp-sel','locatrans'); pg.get_by_text('SBM',exact=True).click(); pg.fill('#vops-emp-senha','titan'); foto(pg,'3-celular'); enviar(pg)
    ok('sem o passo do V-Drops, o aviso da senha aparece ao entrar','Senha correta ✓' in pg.inner_text('body'))
    ok('só SBM: sem passo do V-Drops, no celular',not pg.locator(G).is_visible() and pg.locator('#vsheet [data-n=vdrops]').evaluate("e=>getComputedStyle(e).display")=='none'); pg.wait_for_timeout(3000)
    ok('equipe de outra empresa lê só o cadastro dela e não recebe o que já estava no aparelho',pg.evaluate('PAX.join()')=='le:hextech',pg.evaluate('PAX.join()')); pg.context.close()

    velho={'vops_preposto_nome':'Mikasa Ackerman','loc6_key':'titan','loc6_since':'99'}
    pg=abre(1280,900,'mika','mikasa@paradis.test',banco(equipe={'mikasa@paradis.test':{}}),velho)
    ok('quem já usava: Locatrans marcada e sem pedir senha',pg.input_value('#vops-emp-sel')=='locatrans' and pg.locator('#vops-emp-senha').count()==0 and pg.input_value('#vops-preposto-gate-name')=='Mikasa Ackerman')
    foto(pg,'4-quem-ja-usa'); pg.get_by_text('SBM',exact=True).click(); enviar(pg); ok('chave antiga continua',LS(pg,'loc6_key')=='titan' and LS(pg,'loc6_since')!='' and not pg.locator(G).is_visible()); ok('cadastro da Locatrans continua o de sempre','le:raiz' in pg.evaluate('PAX.join()'))
    pg.reload(); pg.wait_for_timeout(600); pg.evaluate(NUVEM,['mika','mikasa@paradis.test',banco()]); pg.wait_for_timeout(400); ok('na segunda vez entra direto',not pg.locator(G).is_visible()); pg.context.close()

    pg=abre(1280,900,'mika','mikasa@paradis.test',banco(semRegra=1),velho); ok('sem as regras novas, a Locatrans funciona',pg.locator('#vops-emp-sel option').all_inner_texts()==['Escolher','Locatrans','Minha empresa não está na lista']); pg.context.close()
    pg=abre(1280,900,'eren','eren@paradis.test',banco(vinculos={'eren':{'emp':'hextech','nome':'Hextech','equipes':['piltover'],'em':5}}),{'vops_preposto_nome':'Eren Yeager'})
    ok('aparelho novo: já sabe a empresa e só falta a senha',pg.input_value('#vops-emp-sel')=='hextech' and pg.locator('.emp-eq input:checked').count()==1 and pg.locator('#vops-emp-senha').count()==1); pg.context.close()

    ct=lambda m,n:{'email':m,'nome':n,'visto':0,'criado':0,'on':True,'versao':'4.45.0'}
    pg=abre(1280,900,'chefe','frostyvex@gmail.com',banco(contas={'chefe':ct('frostyvex@gmail.com','Geralt de Rívia'),'jinx':ct('jinx@zaun.test','Jinx de Zaun')},equipe={'jinx@zaun.test':{}},vinculos={'jinx':{'emp':'locatrans','nome':'Locatrans','equipes':['modec'],'em':5}}),{'vops_preposto_nome':'Geralt de Rívia'})
    pg.select_option('#vops-emp-sel','locatrans'); pg.get_by_text('MODEC',exact=True).click(); pg.get_by_text('Entrar sem a senha').click(); pg.wait_for_timeout(300); pg.get_by_text('Entrar no V-OPS').click(); ok('administrador entra sem a senha',not pg.locator(G).is_visible() and not LS(pg,'loc6_key'))
    pg.evaluate("nav('contas')"); pg.wait_for_timeout(200); T=pg.locator('#ct-tela'); ok('lista mostra a equipe que a pessoa atende','Atende MODEC' in T.locator('.ct',has_text='Jinx').inner_text())
    T.get_by_role('button',name='Empresas',exact=True).click(); foto(pg,'5-empresas'); T.locator('.ct',has_text='Locatrans').get_by_text('Editar').click(); pg.get_by_text('Adicionar equipe').click(); L=pg.locator('.emp-lin'); L.nth(2).locator('input').first.fill('Yinson'); foto(pg,'6-editar-empresa'); pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); pg.wait_for_timeout(200)
    ok('equipe nova gravada, V-Drops da MODEC mantido',pg.evaluate("JSON.stringify(B.empresas.locatrans.equipes.map(q=>[q.id,q.vdrops]))")=='[["modec",true],["sbm",false],["yinson",false]]')
    T.get_by_text('Adicionar empresa').click(); pg.fill('#ee-nome','Hextech'); pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); ok('nome repetido é recusado','Já existe' in pg.inner_text('#ee-st'))
    pg.fill('#ee-nome','Corpo Kiramman'); pg.fill('#ee-url','https://evil.test/exec'); pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); ok('link estranho é recusado','precisa começar' in pg.inner_text('#ee-st'))
    pg.fill('#ee-url',''); pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); pg.wait_for_timeout(200); ok('empresa nova gravada',pg.evaluate("!!B.empresas['corpo-kiramman']"))
    T.get_by_role('button',name='Contas',exact=True).click(); T.locator('.ct',has_text='Jinx').get_by_text('Empresa',exact=True).click(); pg.locator('#ct-modal').get_by_text('Hextech',exact=True).click(); pg.locator('#ct-eq').get_by_text('Piltover').click(); foto(pg,'7-mudar-pessoa'); pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); pg.wait_for_timeout(300)
    ok('administrador muda empresa e equipes da pessoa, e o cadastro que ela vê',pg.evaluate("B.vinculos.jinx.emp+B.vinculos.jinx.equipes+(B.vinculos.jinx.em>5)+B.equipe['jinx@zaun.test'].emp")=='hextechpiltovertruehextech',pg.evaluate('JSON.stringify([B.vinculos,B.equipe])'))
    ok('sem rolagem para o lado',pg.evaluate('document.documentElement.scrollWidth<=innerWidth')); ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
