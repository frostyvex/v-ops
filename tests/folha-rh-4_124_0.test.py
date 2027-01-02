"""V-OPS 4.124.0 no navegador: folha de ponto do RH. Nuvem de mentira, dados fictícios.
Uso: python3 tests/folha-rh-4_124_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json,base64
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '11240'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
DIA=lambda e='',s='',p=(),f=0,o='':{'e':e,'s':s,'p':p,'f':f,'o':o}
BANCO={'ponto-2026-12':{'schema':1,'dias':{'%02d'%d:DIA('08:22','17:21',['11:40-12:40']) for d in range(16,32)}},'ponto-2027-01':{'schema':1,'dias':{'01':DIA(f=1,o='Férias em Toussaint'),'02':DIA('10:25','',['12:10-12:38','15:20-16:20'],o='Feriado de Nilfgaard, com plantão dobrado no pátio das aeronaves e relatório entregue ao conselho dos bruxos')}}}
BANCO['ponto-2026-12']['dias'].pop('20')
def poe(k,v): BANCO[k.split('/')[1]]=json.loads(v)
ENTRA="""()=>{const le=async k=>JSON.parse(await bdLe(k));VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  getMeta:(u,n)=>le(u+'/'+n),setMeta:async()=>{},updateMeta:async(u,n,f)=>{const r=f(await le(u+'/'+n));if(r)await bdPoe(u+'/'+n,JSON.stringify(r));return r},watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:()=>()=>{},watchEmpresas:cb=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:async()=>{}});
 VOPSCloud.core.onSignedIn({uid:'chefe',displayName:'',email:'frostyvex@gmail.com'})}"""
res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def abre(w,h,tema,envia):
      cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',timezone_id='America/Sao_Paulo',locale='pt-BR',color_scheme=tema,device_scale_factor=2 if FOTOS else 1,accept_downloads=True)
      cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort()); cx.expose_function('bdLe',lambda k:json.dumps(BANCO.get(k.split('/')[1]))); cx.expose_function('bdPoe',poe)
      cx.add_init_script("window.FOI=[];navigator.canShare="+('o=>!!o.files' if envia else '()=>false')+";navigator.share=async o=>{const f=o.files[0];let s='';new Uint8Array(await f.arrayBuffer()).forEach(c=>s+=String.fromCharCode(c));FOI.push([f.name,f.type,btoa(s),Object.keys(o).join()])}")
      p=cx.new_page(); p.set_default_timeout(6000); p.on('pageerror',lambda e:errs.append(str(e))); p.clock.install(time='2027-01-02T12:00:00-03:00')
      p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(800); p.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); p.evaluate(ENTRA); p.wait_for_timeout(700); p.evaluate("VOPSPonto.abre('2027-01-02')"); p.wait_for_timeout(600); return p
    p=abre(390,844,'dark',True); t=p.inner_text('#pt-rh'); ok('sem cabeçalho: pede para preencher','Folha de Janeiro 2027' in t and 'Ver e enviar' not in t,t)
    for k,v in {'emp':'KAER MORHEN TRANSPORTES DE BRUXOS LTDA','cnpj':'00.000.000/0000-00','rua':'TRILHA DOS BRUXOS','num':'7 B','bairro':'VALE AZUL','cid':'KAEDWEN/KW','nome':'Geralt de Rívia','cargo':'Bruxo de Logística II','rod':'KAER MORHEN | Trilha dos Bruxos, 7 B, Vale Azul | corvo@kaermorhen.test'}.items(): p.fill('#fl-'+k,v)
    png=base64.b64decode(p.evaluate("()=>{const c=document.createElement('canvas');c.width=900;c.height=300;const g=c.getContext('2d');g.fillStyle='#5426A8';g.fillRect(0,0,900,300);g.fillStyle='#fff';g.font='bold 150px Arial';g.fillText('LOBO',230,200);return c.toDataURL().split(',')[1]}"))
    p.set_input_files('#fl-logo',{'name':'logo.png','mimeType':'image/png','buffer':png}); p.wait_for_timeout(2500); f=(BANCO.get('ponto-cfg') or {}).get('folha') or {}
    ok('cabeçalho e logo vão para a conta',f.get('nome')=='Geralt de Rívia' and f.get('logo','').startswith('data:image/jpeg') and len(f['logo'])<60000,{k:str(v)[:40] for k,v in f.items()}); ok('nada aninhado para o Firestore recusar',all(isinstance(v,str) for v in f.values()))
    p.get_by_role('button',name='Ver e enviar ao RH').click(); p.wait_for_selector('#fl-ov img'); p.wait_for_timeout(400); t=p.inner_text('#fl-ov')
    ok('avisa o dia em branco e a saída que falta','Dia em branco: 20/12.' in t and 'A saída de hoje ainda não foi marcada.' in t,t); ok('não passa da largura',p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    if FOTOS: p.screenshot(path=FOTOS+'/rh-celular.png')
    p.get_by_role('button',name='Enviar em PDF').click(); p.wait_for_timeout(500); q=p.evaluate('FOI')[0]; ok('compartilha só o PDF, com nome certo',q[0]=='Folha de Ponto - Janeiro 2027.pdf' and q[1]=='application/pdf' and q[3]=='files',q[:2]); ok('fecha depois de enviar',p.locator('#fl-ov').count()==0)
    if FOTOS: open(FOTOS+'/rh.pdf','wb').write(base64.b64decode(q[2]))
    ok('tamanho bom para o WhatsApp',20000<len(q[2])*3/4<1500000,len(q[2]))
    p.get_by_role('button',name='Ver e enviar ao RH').click(); p.get_by_role('button',name='Enviar como foto').click(); p.wait_for_timeout(400); ok('também como foto',p.evaluate('FOI')[1][1]=='image/jpeg')
    # 4.129.0: o Word do RH, e a baixa quando o navegador recusa Word
    import zipfile,io,xml.dom.minidom as X
    p.get_by_role('button',name='Ver e enviar ao RH').click(); p.get_by_role('button',name='Enviar em Word').click(); p.wait_for_timeout(400); q=p.evaluate('FOI')[2]; z=zipfile.ZipFile(io.BytesIO(base64.b64decode(q[2]))); x=z.read('word/document.xml').decode()
    ok('Word com o nome que o RH conhece',q[0]=='Folha de Ponto - Janeiro 2027.docx',q[0]); ok('Word inteiro e válido',z.testzip() is None and all(X.parseString(z.read(n)) for n in z.namelist() if n.endswith(('.xml','.rels')))); ok('Word preenchido, com logo',all(t in x for t in ['Geralt de Rívia','Sáb – 02/01/2027','12:10','15:20','Feriado de Nilfgaard']) and '{{' not in x and len(z.read('word/media/image1.jpeg'))>500)
    p.evaluate("()=>{navigator.share=async()=>{throw new DOMException('x','NotAllowedError')}}"); p.get_by_role('button',name='Ver e enviar ao RH').click()
    with p.expect_download() as w: p.get_by_role('button',name='Enviar em Word').click()
    ok('navegador que recusa Word: baixa',w.value.suggested_filename=='Folha de Ponto - Janeiro 2027.docx'); p.evaluate('VOPSFolha.fecha()')
    d=abre(1280,900,'light',False); ok('outro aparelho recebe o cabeçalho',d.input_value('#fl-nome')=='Geralt de Rívia'); d.get_by_role('button',name='Ver e enviar ao RH').click()
    # 4.134.0: copiar como imagem; recusa do navegador vira aviso
    d.context.grant_permissions(['clipboard-read','clipboard-write']); d.get_by_role('button',name='Copiar como imagem').click(); d.wait_for_timeout(500); c=d.evaluate("async()=>{const i=(await navigator.clipboard.read())[0],b=await createImageBitmap(await i.getType('image/png'));return [i.types.join(),b.width,b.height]}")
    ok('copia a folha como imagem',c==['image/png',2339,1654] and 'Folha copiada' in d.inner_text('body'),c)
    d.evaluate("()=>{navigator.clipboard.write=async()=>{throw new Error('x')}}"); d.get_by_role('button',name='Copiar como imagem').click(); d.wait_for_timeout(300); ok('se recusar, avisa','Não consegui copiar' in d.inner_text('body'))
    with d.expect_download() as w: d.get_by_role('button',name='Baixar em PDF').click()
    ok('sem compartilhar: baixa',w.value.suggested_filename=='Folha de Ponto - Janeiro 2027.pdf')
    if FOTOS: d.screenshot(path=FOTOS+'/rh-pc.png')
    d.evaluate("VOPSFolha.fecha();VOPSPonto.abre('2027-01-16')"); d.wait_for_timeout(500); ok('dia 16 já é a folha seguinte','Folha de Fevereiro 2027' in d.inner_text('#pt-rh'))
    # 4.125.0: aparelho que nunca viu o link do Telegram não apaga o da conta
    LINK='https://script.google.com/macros/s/'+'y'*40+'/exec'; cabe=BANCO['ponto-cfg']['folha']; BANCO['ponto-cfg'].update(url=LINK,nome='Lobo Branco',auto=1,desde='2026-12')
    def velho(cfg): d.evaluate("c=>{const k='loc6u_chefe_ponto',v=JSON.parse(localStorage.getItem(k));v.cfg=c;localStorage.setItem(k,JSON.stringify(v))}",cfg); d.evaluate('VOPSPonto.sobe()'); d.wait_for_timeout(400); return BANCO['ponto-cfg'],d.evaluate("JSON.parse(localStorage.getItem('loc6u_chefe_ponto')).cfg")
    n,l=velho({'nome':'','url':'','auto':0,'desde':'2024-12','x':1}); ok('versão antiga pendente: link, nome e cabeçalho ficam',(n['url'],n['nome'],n['auto'],n['desde'],n['folha'])==(LINK,'Lobo Branco',1,'2024-12',cabe) and l['url']==LINK and 'x' not in l,[n['url'],l])
    n,l=velho({'nome':'','url':'','auto':0,'desde':'2024-11','x':{'desde':1}}); ok('só o campo mudado sobe',n['url']==LINK and n['desde']=='2024-11')
    n,l=velho({'nome':'','url':'','auto':0,'desde':'2024-11','x':{'url':1}}); ok('apagar o link de propósito continua valendo',n['url']=='' and n['nome']=='Lobo Branco')
    ok('sem erros na página',not errs,errs)
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) and res else 1)
