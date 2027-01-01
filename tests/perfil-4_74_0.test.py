"""V-OPS 4.74.0 no navegador: nome do preposto no topo e em Contas, foto própria e perfil com etiquetas. Nuvem de mentira, contas fictícias.
Uso: python3 tests/perfil-4_74_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,struct,zlib
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9340'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
def png(w,h):
    chunk=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    L=b''.join(b'\0'+b''.join(bytes((40+150*y//h,90+120*x//w,200-90*y//h)) if (x-w/2)**2+(y-h*.42)**2>(h*.2)**2 and not (y>h*.68 and abs(x-w/2)<h*.32) else b'\xff\xd9\x8a' for x in range(w)) for y in range(h))
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(L))+chunk(b'IEND',b'')
def png2(w,h):
    chunk=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    L=b''.join(b'\0'+(b'\x00\xff\x00'*w if y<h//6 else b'\xff\x00\x00'*(w//2)+b'\x00\x00\xff'*(w-w//2)) for y in range(h))
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(L))+chunk(b'IEND',b'')
DUAS={'name':'duas.png','mimeType':'image/png','buffer':png2(900,300)}
IMG={'name':'foto.png','mimeType':'image/png','buffer':png(600,400)}
NUVEM="""([eu,semRegra])=>{const a=Date.now(),mi=60000,di=864e5,c=(email,nome,v)=>({email,nome,visto:a-v,criado:a-9*di,on:true,versao:'4.74.0'});
 const iso=x=>{const d=new Date(a+x*di);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const B=window.B={contas:{chefe:c('frostyvex@gmail.com','Conta do Google',0),jinx:c('jinx@zaun.test','Jinx de Zaun',mi),ekko:c('ekko@zaun.test','Ekko de Zaun',50*mi)},
  acesso:{ekko:{estado:'banido'}},mensalidade:{ekko:{tipo:'pago',ate:iso(-3)},jinx:{tipo:'isento'}},admins:{},equipe:{},etiquetas:{ekko:{empresa:'Locatrans',paga:'pessoa'}},
  vinculos:{chefe:{emp:'locatrans',nome:'Locatrans',equipes:['modec'],em:1},jinx:{emp:'locatrans',nome:'Locatrans',equipes:['modec'],em:1}},perfis:{ekko:{foto:'x" onerror="window.furo=1',capa:'x" onerror="window.furo=1',google:'https://evil.test/a',cargo:'Analista'}},config:{},uso:{u1:{uid:'ekko',dia:iso(0),ult:a,telas:{},erros:[],voos:[{id:'a1',etd:'10:00'},{id:'a2',etd:'11:00'},{id:'a3',etd:'12:00'}]}}},W=[],M=window.M=window.M||{};
 const avisa=window.avisa=()=>W.slice().forEach(w=>w()),nega=(c,e)=>{if(semRegra&&c==='perfis'){setTimeout(()=>e&&e({code:'permission-denied'}),5);return true}};
 const liga=f=>{W.push(f);setTimeout(f,5);return()=>W.splice(W.indexOf(f),1)};
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,
  marcaConta:async(u,d,r)=>{B.contas[u]=Object.assign({},B.contas[u],d,{nome:d.nome||(B.contas[u]||{}).nome||r,visto:Date.now()});avisa()},
  getMeta:async(u,n)=>M[u+n]||null,setMeta:async(u,n,d)=>{M[u+n]=d},watchUm:(col,id,cb,er)=>nega(col,er)?()=>{}:liga(()=>cb((B[col]||{})[id]||null)),watchLista:(col,cb,er)=>nega(col,er)?()=>{}:liga(()=>cb(B[col]||{})),
  apagaDoc:async(col,id)=>{delete B[col][id];avisa()},
  setDocHora:async(col,id,d)=>{if(semRegra&&col==='perfis')throw{code:'permission-denied'};B[col][id]=Object.assign({},d);avisa()}});
 VOPSCloud.core.onSignedIn({uid:eu,displayName:B.contas[eu].nome,email:B.contas[eu].email,photoURL:'https://lh3.googleusercontent.com/a/teste=s96-c'})}"""
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(w,h,eu,sem=False,nome='Geralt de Rívia'):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',device_scale_factor=2 if FOTOS else 1); cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort())
        cx.add_init_script("if(!localStorage.getItem('vops_preposto_profile_v1')){localStorage.setItem('vops_preposto_nome','%s');localStorage.setItem('vops_preposto_profile_v1',JSON.stringify({name:'%s',funcao:'Preposto',empresa:'Locatrans',updatedAt:5}))}"%(nome,nome))
        pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(900); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); pg.evaluate(NUVEM,[eu,sem]); pg.wait_for_timeout(1000); return pg
    def foto(pg,n):
        if FOTOS: pg.wait_for_timeout(3500); pg.screenshot(path=f'{FOTOS}/{n}.png')
    def usar(pg):
        if pg.locator('#pf-corte').count(): pg.locator('#pf-corte').get_by_text('Usar assim').click(); pg.wait_for_timeout(300)
    def troca(pg,arq=IMG):
        with pg.expect_file_chooser() as fc: pg.locator('.pf-f').click()
        fc.value.set_files(arq); pg.wait_for_timeout(400); usar(pg)
    pg=abre(1280,900,'chefe'); chip=pg.locator('#vops-user .un')
    ok('topo mostra o nome do preposto',chip.inner_text()=='Geralt de Rívia',chip.inner_text())
    ok('a conta vai para a lista com o nome do preposto',pg.evaluate("B.contas.chefe.nome")=='Geralt de Rívia')
    ok('menu lateral mostra o nome do preposto','Geralt de Rívia' in pg.locator('#vsn-contas').inner_text() and 'Conta do Google' not in pg.locator('#vsn-contas').inner_text())
    ok('cargo e foto do e-mail sobem',pg.evaluate("B.perfis.chefe&&B.perfis.chefe.cargo==='Preposto'&&/googleusercontent/.test(B.perfis.chefe.google)&&B.perfis.chefe.foto===''"),pg.evaluate("JSON.stringify(B.perfis.chefe)"))
    pg.locator('#vops-user button').click(); pg.get_by_text('Minha conta e perfil').click(); m=pg.locator('#pf-meu')
    ok('cartão tem nome, cargo, empresa e e-mail',all(x in m.inner_text() for x in ['Geralt de Rívia','Preposto','Locatrans','MODEC','frostyvex@']),m.inner_text())
    ok('administrador tem badge e assinatura',m.locator('.pf-adm').count()==1 and 'Desenvolvido pela @frostyvex' in m.inner_text())
    troca(pg); ok('foto salva pequena e quadrada',pg.evaluate("VOPSPerfil.fotoOk(B.perfis.chefe.foto)!==''&&B.perfis.chefe.foto.length<60000") and pg.evaluate("new Promise(r=>{const i=new Image();i.onload=()=>r(i.width+'x'+i.height);i.src=B.perfis.chefe.foto})")=='256x256')
    ok('foto nova aparece no topo',pg.locator('#vops-user img[src^="data:image/jpeg"]').count()==1); foto(pg,'1-sua-conta')
    # ajuste: imagem com a metade esquerda vermelha e a direita azul, e uma faixa verde no alto
    antes=pg.evaluate("B.perfis.chefe.foto"); COR="new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.drawImage(i,0,0);r([[20,128],[236,128],[128,8]].map(p=>[...x.getImageData(p[0],p[1],1,1).data].slice(0,3).map(v=>v>128?1:0).join('')).join(' '))};i.src=B.perfis.chefe.foto})"
    def abre_corte(pg,arq):
        with pg.expect_file_chooser() as fc: pg.locator('.pf-f').click()
        fc.value.set_files(arq); pg.wait_for_timeout(400); return pg.locator('.pf-q').bounding_box()
    q=abre_corte(pg,DUAS); pg.locator('#pf-corte').get_by_text('Cancelar').click(); ok('cancelar o ajuste não muda a foto',pg.evaluate("B.perfis.chefe.foto")==antes and pg.locator('#pf-corte').count()==0)
    abre_corte(pg,DUAS); usar(pg); ok('sem mexer, fica o meio da imagem',pg.evaluate(COR)=='100 001 010',pg.evaluate(COR))
    q=abre_corte(pg,DUAS); mx,my=q['x']+q['width']/2,q['y']+q['height']/2; pg.mouse.move(mx,my); pg.mouse.down(); pg.mouse.move(mx+900,my,steps=4); pg.mouse.up(); usar(pg); ok('arrastar para o lado mostra a ponta, sem passar da borda',pg.evaluate(COR)=='100 100 010',pg.evaluate(COR))
    q=abre_corte(pg,DUAS); pg.locator('.pf-z input').evaluate("e=>{e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}))}"); foto(pg,'1a-ajustar-foto'); usar(pg); ok('zoom aproxima o meio e tira a faixa de cima',pg.evaluate(COR)=='100 001 100' or pg.evaluate(COR)=='100 001 001',pg.evaluate(COR))
    q=abre_corte(pg,DUAS); pg.mouse.move(mx,my); pg.mouse.wheel(0,-300); ok('a roda do mouse dá zoom',float(pg.locator('.pf-z input').input_value())>1); pg.keyboard.press('ArrowLeft'); usar(pg)
    troca(pg); antes=pg.evaluate("B.perfis.chefe.foto"); troca(pg,{'name':'x.png','mimeType':'image/png','buffer':b'isto nao e imagem'}); ok('arquivo que não é imagem é recusado',pg.evaluate("B.perfis.chefe.foto")==antes)
    pg.get_by_text('Editar perfil').click(); pg.fill('#pf-cargo','Rascunho'); pg.locator('[aria-label="Capa Noite"]').click(); pg.wait_for_timeout(200); ok('capa pronta salva sem perder o que foi digitado',pg.evaluate("B.perfis.chefe.capa==='noite'&&B.perfis.chefe.foto!==''") and pg.input_value('#pf-cargo')=='Rascunho')
    ok('diz o tamanho indicado da capa','900 x 260 pixels' in m.inner_text())
    with pg.expect_file_chooser() as fc: pg.get_by_text('Capa com imagem minha').click()
    fc.value.set_files(IMG); pg.wait_for_timeout(400); foto(pg,'1c-ajustar-capa'); usar(pg); ok('capa com imagem própria',pg.evaluate("/^data:image.jpeg/.test(B.perfis.chefe.capa)&&B.perfis.chefe.capa.length<=90000")); pg.locator('[aria-label="Capa Roxo V-Ops"]').click(); pg.wait_for_timeout(200); foto(pg,'1b-editar')
    pg.fill('#pf-nome','Geralt'); m.get_by_text('Salvar',exact=True).click(); ok('pede nome e sobrenome','dois nomes' in pg.locator('#pf-erro').inner_text())
    pg.fill('#pf-nome','Yennefer de Vengerberg'); pg.fill('#pf-cargo','Analista'); pg.evaluate("avisa()"); ok('aviso da nuvem não apaga o que está sendo digitado',pg.input_value('#pf-nome')=='Yennefer de Vengerberg')
    m.get_by_text('Salvar',exact=True).click(); pg.wait_for_timeout(300)
    ok('nome e cargo mudam em tudo',chip.inner_text()=='Yennefer de Vengerberg' and pg.evaluate("B.contas.chefe.nome==='Yennefer de Vengerberg'&&B.perfis.chefe.cargo==='Analista'&&M.chefepreposto.profile.name==='Yennefer de Vengerberg'"),pg.evaluate("JSON.stringify([B.contas.chefe,B.perfis.chefe.cargo,M])"))
    ok('mudar o cargo não perde a foto',pg.evaluate("B.perfis.chefe.foto")==antes)
    pg.get_by_text('Editar perfil').click(); pg.get_by_text('Usar a foto do e-mail').click(); pg.wait_for_timeout(200); ok('volta para a foto do e-mail',pg.evaluate("B.perfis.chefe.foto")=='')
    troca(pg); pg.get_by_text('Voltar',exact=True).click(); pg.mouse.click(5,450); ok('fecha tocando fora',pg.locator('#vops-acc').count()==0)
    # administrador
    pg.locator('#vsn-contas .ct-mini',has_text='Ekko').click() if pg.locator('#vsn-contas .ct-mini',has_text='Ekko').count() else pg.evaluate("VOPSContas.perfil('ekko')")
    f=pg.locator('#ct-perfil'); ok('perfil mostra as etiquetas',all(x in f.inner_text() for x in ['Ekko de Zaun','Analista','Locatrans','Vencida desde','Banida','Adicionar equipe','Atendendo 3 voos hoje']),f.inner_text())
    ok('foto falsa de outra conta não roda nada',pg.evaluate("!window.furo") and f.locator('img').count()==1 and f.locator('.pf-av img').count()==0); foto(pg,'2-perfil-vencido')
    ok('perfil de quem não é administrador não tem badge',f.locator('.pf-adm,.pf-dev').count()==0)
    f.get_by_text('Vencida desde').click(); foto(pg,'3-marcar-pago'); pg.locator('#ct-modal').get_by_text('Pagou, e liberar o acesso').click(); pg.wait_for_timeout(200)
    ok('pagou e liberou num toque',pg.evaluate("B.mensalidade.ekko.tipo==='pago'&&/-09$/.test(B.mensalidade.ekko.ate)&&B.acesso.ekko.estado==='liberado'")); ok('volta para o perfil já atualizado','Paga até' in f.inner_text() and 'Liberado' in f.inner_text(),f.inner_text())
    f.get_by_text('Adicionar equipe').click(); pg.locator('#ct-eq label',has_text='SBM').click(); pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); pg.wait_for_timeout(200)
    ok('põe a equipe pelo perfil',pg.evaluate("B.vinculos.ekko.equipes.join()==='sbm'") and 'SBM' in f.inner_text(),f.inner_text()); foto(pg,'4-perfil-em-dia')
    f.get_by_text('Liberado').click(); pg.wait_for_timeout(50); pg.mouse.click(5,450); pg.wait_for_timeout(100); ok('tocar fora volta ao perfil',f.count()==1)
    f.get_by_text('Ver uso e voos').click(); pg.wait_for_timeout(200); ok('abre o uso da pessoa',pg.locator('#ct-modal').count()==0 and 'Todas as pessoas' in pg.locator('#ct-tela').inner_text())
    pg.evaluate("VOPSContas.aba('contas')"); foto(pg,'5-contas'); pg.locator('#ct-tela .ct-abre',has_text='Jinx').click(); ok('abre pelo nome na tela Contas','Isento' in f.inner_text()); pg.locator('#ct-modal').get_by_text('Fechar',exact=True).click(); ok('fecha',pg.locator('#ct-modal').count()==0)
    pg.locator('#ct-tela .ct',has_text='Jinx').get_by_text('Bloquear',exact=True).click(); pg.locator('#ct-modal').get_by_text('Cancelar').click(); ok('janela aberta fora do perfil não abre o perfil',pg.locator('#ct-modal').count()==0)
    # celular, conta comum
    c=abre(390,844,'jinx',nome='Jinx Psiquiatra'); c.locator('#vops-user button').click(); c.evaluate("document.documentElement.style.setProperty('--z','1.15')")
    with c.expect_file_chooser() as fc: c.locator('.pf-f').click()
    fc.value.set_files(DUAS); c.wait_for_timeout(400); q=c.locator('.pf-q').bounding_box(); X,Y=q['x']+q['width']/2,q['y']+q['height']/2
    cd=c.context.new_cdp_session(c); T=lambda t,d: cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':X+a,'y':Y,'id':i} for i,a in enumerate(d)]})
    T('touchStart',[-40,40]); [T('touchMove',[-40-k,40+k]) for k in (15,30,45,60)]; T('touchEnd',[]); c.wait_for_timeout(100); z=float(c.locator('.pf-z input').input_value()); ok('pinça com dois dedos dá zoom',2<z<3,z)
    ok('tela de ajuste cabe no celular',c.evaluate("(r=>r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth)(document.querySelector('#pf-corte .cd').getBoundingClientRect())")); foto(c,'6b-celular-ajustar'); usar(c); ok('conta comum troca a foto',c.evaluate("VOPSPerfil.fotoOk(B.perfis.jinx.foto)!==''")); ok('celular sem rolagem lateral',c.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#vops-acc .cd').scrollWidth<=document.querySelector('#vops-acc .cd').clientWidth")); foto(c,'6-celular-sua-conta'); c.evaluate("document.documentElement.dataset.t='d'"); foto(c,'8-escuro')
    c.evaluate("VOPSPreposto.set('Adm Jinx',Object.assign(VOPSPreposto.perfil(),{funcao:'ADM'}))"); c.wait_for_timeout(200); ok('digitar ADM no nome e no cargo não dá a badge','Adm Jinx' in c.locator('#pf-meu').inner_text() and c.locator('.pf-adm,.pf-dev').count()==0)
    c.evaluate("VOPSContas.perfil('ekko')"); ok('conta comum não abre perfil de ninguém',c.locator('#ct-modal').count()==0)
    a=abre(390,844,'chefe'); a.locator('#vops-user button').click(); a.get_by_text('Minha conta e perfil').click(); foto(a,'9-celular-adm'); a.evaluate("VOPSCloud.closeAccount()"); a.evaluate("nav('contas')"); a.wait_for_timeout(200); a.evaluate("VOPSContas.perfil('ekko')"); a.wait_for_timeout(100); ok('perfil cabe no celular',a.evaluate("document.querySelector('#ct-modal .cd').scrollWidth<=document.querySelector('#ct-modal .cd').clientWidth")); foto(a,'7-celular-perfil')
    # antes de publicar as regras
    s=abre(1280,900,'chefe',sem=True); ok('sem as regras novas, as contas continuam aparecendo','Jinx' in s.locator('#vsn-contas').inner_text()); s.locator('#vops-user button').click(); s.get_by_text('Minha conta e perfil').click(); troca(s); ok('e a troca de foto avisa','não foi liberada' in s.evaluate("document.body.innerText"))
    # segunda conta de administrador: vem da lista /admins, sem o e-mail no código
    k=abre(1280,900,'jinx'); k.locator('#vops-user button').click(); antes=k.locator('.pf-adm').count(); k.evaluate("VOPSCloud._adapter().getAdmin=async()=>true;VOPSCloud.core.loadAdmin()"); k.wait_for_timeout(200); ok('administrador extra ganha a badge quando a lista confirma',antes==0 and k.locator('.pf-adm').count()==1)
    # conta nova num aparelho que era de outra pessoa
    n=abre(1280,900,'chefe'); n.evaluate("localStorage.setItem('vops_preposto_profile_v1',JSON.stringify({name:'Geralt de Rívia',updatedAt:0}))"); ok('nome de quem usou antes não vale para a conta nova',n.evaluate("VOPSPreposto.daConta()")=='')
    ok('sem erro de JavaScript',not errs,str(errs[:3])); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
