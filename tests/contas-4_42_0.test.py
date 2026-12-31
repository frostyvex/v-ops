"""V-OPS 4.42.0 no navegador: tela Contas do administrador e tela da conta bloqueada. Nuvem de mentira, contas fictícias.
Uso: python3 tests/contas-4_42_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8942'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
NUVEM="""eu=>{const a=Date.now(),mi=60000,di=864e5,c=(email,nome,v,on)=>({email,nome,visto:a-v,criado:a-9*di,on:on!==false,versao:'4.42.0'});
 const iso=x=>{const d=new Date(a+x*di);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const B=window.B={contas:{chefe:c('frostyvex@gmail.com','Geralt de Rivia',0),jinx:c('jinx@zaun.test','Jinx de Zaun',mi),astarion:c('astarion@baldur.test','Astarion',2*mi),chen:c('chen@exo.test','<i data-furo></i>Chen D\\'EXO',50*mi),silco:c('silco@zaun.test','Silco',5*di)},
  acesso:{silco:{estado:'banido'}},mensalidade:{astarion:{tipo:'pago',ate:iso(20)},chen:{tipo:'pago',ate:iso(-2)},jinx:{tipo:'isento'}},admins:{},equipe:{'jinx@zaun.test':{}},vinculos:{},config:{}},W=[];
 const avisa=()=>W.forEach(w=>w());
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  watchUm:(col,id,cb)=>{const f=()=>cb(B[col][id]||null);W.push(f);setTimeout(f,5);return()=>W.splice(W.indexOf(f),1)},watchLista:(col,cb)=>{const f=()=>cb(B[col]);W.push(f);setTimeout(f,5);return()=>W.splice(W.indexOf(f),1)},
  apagaDoc:async(col,id)=>{delete B[col][id];avisa()},
  setDocHora:async(col,id,d)=>{const v=Object.assign({},d);if(v.ate instanceof Date)v.ate=v.ate.getTime();B[col][id]=v;avisa()}});
 window.avisa=avisa;localStorage.setItem('vops_preposto_nome','Geralt de Rivia');const g=document.getElementById('vops-preposto-gate');if(g)g.hidden=true;
 VOPSCloud.core.onSignedIn(Object.assign({uid:eu,displayName:B.contas[eu].nome},{email:B.contas[eu].email}))}"""
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(w,h,eu,escala=1):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',device_scale_factor=escala); cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort())
        pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(900); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); pg.evaluate(NUVEM,eu); pg.wait_for_timeout(500); return pg
    def foto(pg,n):
        if FOTOS: pg.wait_for_timeout(3500); pg.screenshot(path=f'{FOTOS}/{n}.png')
    pg=abre(1280,900,'chefe',2); lat=pg.locator('#vsn-contas')
    ok('menu lateral mostra online e vencida','3 online' in lat.inner_text() and '1 mensalidade vencida' in lat.inner_text(),lat.inner_text())
    lat.locator('button').click(); pg.wait_for_timeout(200); T=pg.locator('#ct-tela')
    ok('lista as cinco contas',T.locator('.ct').count()==5); ok('nome com código vira texto',pg.locator('i[data-furo]').count()==0)
    ok('administrador sem botão de bloquear',T.locator('.ct',has_text='Geralt').get_by_text('Bloquear').count()==0)
    ok('botão flutuante do V-Drops não cobre os botões',not pg.locator('#v-drops-launch').is_visible())
    if FOTOS: pg.evaluate("B.contas.chen.nome='Chen do EXO';B.mensalidade.astarion.ate=VOPSContas.proximo(null,new Date());avisa()")
    foto(pg,'1-contas')
    T.locator('.ct',has_text='Astarion').get_by_text('Bloquear',exact=True).click(); foto(pg,'2-castigo-ou-banir')
    pg.fill('#ct-h','0'); pg.get_by_text('Dar castigo').click(); ok('zero hora é recusado',pg.evaluate("!B.acesso.astarion"))
    pg.fill('#ct-h','5'); pg.get_by_text('Dar castigo').click(); pg.wait_for_timeout(150)
    ok('castigo de 5 horas gravado',pg.evaluate("B.acesso.astarion.estado==='castigo'&&Math.abs(B.acesso.astarion.ate-Date.now()-5*36e5)<5000")); ok('aparece na lista','Castigo até' in T.locator('.ct',has_text='Astarion').inner_text())
    T.locator('.ct',has_text='Astarion').get_by_text('Desbloquear').click(); pg.wait_for_timeout(150); ok('desbloqueia',pg.evaluate("B.acesso.astarion.estado==='liberado'"))
    T.locator('.ct',has_text='Chen').get_by_text('Bloquear',exact=True).click(); pg.get_by_text('Banir conta').click(); pg.wait_for_timeout(150); ok('bane',pg.evaluate("B.acesso.chen.estado==='banido'"))
    T.locator('.ct',has_text='Chen').get_by_text('Mensalidade',exact=True).click(); foto(pg,'3-mensalidade'); pg.get_by_text('Pagou: vale até').click(); pg.wait_for_timeout(150)
    ok('pagamento vale até um dia 9',pg.evaluate("B.mensalidade.chen.tipo==='pago'&&/-09$/.test(B.mensalidade.chen.ate)")); ok('pagar não desbloqueia sozinho',pg.evaluate("B.acesso.chen.estado==='banido'"))
    A=T.locator('.ct',has_text='Astarion'); A.get_by_text('Pôr na equipe').click(); ok('sem empresa, não entra na equipe',pg.locator('#ct-modal').count()==0); pg.evaluate("B.etiquetas={astarion:{empresa:'Locatrans',paga:'pessoa'}};avisa()"); A.get_by_text('Pôr na equipe').click(); ok('equipe avisa sobre passageiros','cadastro compartilhado de passageiros' in pg.locator('#ct-modal').inner_text()); pg.locator('#ct-modal').get_by_text('Pôr na equipe',exact=True).click(); pg.wait_for_timeout(150)
    ok('entra na equipe pelo e-mail',pg.evaluate("'astarion@baldur.test' in B.equipe")); A.get_by_text('Tirar da equipe').click(); pg.locator('#ct-modal').get_by_text('Tirar da equipe',exact=True).click(); pg.wait_for_timeout(150); ok('sai da equipe',pg.evaluate("!('astarion@baldur.test' in B.equipe)&&'jinx@zaun.test' in B.equipe"))
    T.get_by_text('Ligar',exact=True).click(); pg.wait_for_timeout(200); ok('aprovação ligada libera quem já estava, sem tirar o banimento',pg.evaluate("B.config.acesso.aprovar===true&&B.acesso.jinx.estado==='liberado'&&B.acesso.silco.estado==='banido'"))
    pg.evaluate("nav('cfg')"); pg.wait_for_timeout(200); ok('cartão em Configurações',pg.locator('#vops-contas-cfg button').count()==1)
    c=abre(390,844,'chefe'); c.evaluate("nav('contas')"); c.wait_for_timeout(300); ok('celular sem rolagem lateral',c.evaluate("document.documentElement.scrollWidth<=innerWidth")); foto(c,'celular'); c.evaluate("openSheet()"); ok('celular tem Contas em Mais',c.locator('#vsh-contas button').is_visible())
    j=abre(390,844,'jinx',2); ok('conta comum não vê a tela nem o menu',j.locator('#vsn-contas button,#vsh-contas button').count()==0 and j.evaluate("nav('contas'),document.getElementById('ct-tela').textContent.includes('Só o administrador')"))
    j.evaluate("localStorage.setItem('loc6_z9','{\"m\":{}}');localStorage.setItem('loc6i','[{\"id\":\"z9\"}]')")
    with j.expect_navigation(): j.evaluate("B.acesso.jinx={estado:'castigo',ate:Date.now()+5*36e5};avisa()")
    j.wait_for_timeout(900); ok('dados saem de vista no aparelho',j.evaluate("localStorage.getItem('loc6_z9')===null&&JSON.parse(localStorage.getItem('loc6u_jinx')).voos.z9!==undefined"))
    j.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); j.evaluate(NUVEM.replace("acesso:{","acesso:{jinx:{estado:'castigo',ate:a+5*36e5},"),'jinx'); j.wait_for_timeout(400)
    ok('V-Drops some na tela bloqueada',not j.locator('#v-drops-launch').is_visible()); ok('tela de castigo diz até quando','suspensa até' in j.locator('#vops-gate').inner_text(),j.locator('#vops-gate').inner_text()); foto(j,'4-conta-em-castigo')
    j.evaluate("B.acesso.jinx={estado:'liberado'};avisa()"); j.wait_for_timeout(400); ok('liberada, abre sozinha e devolve os voos',j.evaluate("document.getElementById('vops-gate').hidden&&localStorage.getItem('loc6_z9')!==null"))
    ok('sem erro de JavaScript',not errs,str(errs[:3])); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
