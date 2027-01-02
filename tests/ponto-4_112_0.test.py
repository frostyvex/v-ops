"""V-OPS 4.112.0 no navegador: folha de ponto só na conta principal, atalho na foto, dois aparelhos, escala e envio. Nuvem e script de mentira, nomes fictícios.
Uso: python3 tests/ponto-4_112_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9410'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
BANCO={}; PEDIDOS=[]; GRAV=[0]; LINK='https://script.google.com/macros/s/'+'p'*40+'/exec'
def grava(k,v): BANCO[k]=v; GRAV[0]+=('ponto-2' in k)
NUVEM="""([eu,email])=>{const le=async k=>JSON.parse(await bdLe(k)||'null'),poe=(k,v)=>{const aninha=(x,l)=>x&&typeof x==='object'&&(l&&Array.isArray(x)||Object.values(x).some(y=>aninha(y,Array.isArray(x))));if(aninha(v,false))throw Object.assign(Error('Nested arrays are not supported'),{code:'invalid-argument'});return bdPoe(k,JSON.stringify(v))};
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  getMeta:(u,n)=>le(u+'/'+n),setMeta:(u,n,d)=>poe(u+'/'+n,d),updateMeta:async(u,n,f)=>{if(window.CAIU)throw Error('x');const r=f(await le(u+'/'+n));if(r)await poe(u+'/'+n,r);return r},watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:()=>()=>{},watchEmpresas:cb=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:async()=>{}});
 VOPSCloud.core.onSignedIn({uid:eu,displayName:'',email});VOPSCloud.avisos.token=async()=>'a.b.c'}"""
def voo(i,un,h,cia,fin,hoje,tipo=''): return {'ok':1,'fin':fin,'tab':'ck','ida':[],'ret':[],'al':[],'m':{'unit':un,'date':hoje,'etd':h,'cia':cia,'prefix':'PR-ZAU','atend':'ZAUN_'+i,'tipo':tipo},'man':{'ci':'10:56','troca':'08x06','ns':{'on':0,'sel':[],'tx':''},'rt':{'on':0,'tx':''},'ml':{'on':0,'tx':''}},'ck':{}}
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(eu,email,w=390,h=844,fuso='America/Sao_Paulo'):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',timezone_id=fuso,locale='pt-BR',device_scale_factor=2 if FOTOS else 1)
        def rota(r):
            u=r.request.url
            if '//localhost' in u: r.continue_()
            elif u==LINK:
                q=json.loads(r.request.post_data); PEDIDOS.append(q)
                r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'ok':True,'r':[{'k':k,'ok':True} for k in ['escala','relatorios','manifestos','documentos','backup']]} if q.get('acao') else {'ok':False,'err':'topico'} if q['id'].startswith('relatorios') else {'ok':True,'como':'novo'}))
            else: r.abort()
        cx.route('**/*',rota); cx.expose_function('bdLe',lambda k:BANCO.get(k)); cx.expose_function('bdPoe',grava)
        pg=cx.new_page(); pg.set_default_timeout(5000); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(800); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); pg.evaluate(NUVEM,[eu,email]); pg.wait_for_timeout(700)
        d=pg.evaluate("new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})"); br='/'.join(reversed(d.split('-')))
        pg.evaluate("v=>{localStorage.setItem('loc6i',JSON.stringify(Object.entries(v).map(([id,f])=>({id,t:f.m.unit,d:'%s',h:f.m.etd,a:f.m.atend,f:0,z:f.fin}))));Object.entries(v).forEach(([id,f])=>localStorage.setItem('loc6_'+id,JSON.stringify(f)))}"%d,{'aaa1':voo('1','MV27','12:30','Omni',1,br),'aaa2':voo('2','MV30','14:45','CHC',1,br,'PE'),'aaa3':voo('3','MV26','14:25','Líder',0,br,'PE')})
        return pg,d
    def foto(pg,n,full=True):
        if FOTOS: pg.wait_for_timeout(3500); pg.screenshot(path=f'{FOTOS}/{n}.png',full_page=full)
    meta=lambda d: json.loads(BANCO.get('chefe/ponto-'+d[:7],'{"dias":{}}'))['dias'].get(d[8:],{})
    O,d=abre('jinx','jinx@zaun.test'); O.evaluate("inicio()"); ok('outra conta não vê a folha',O.locator('[data-n=ponto]').count()==0 and 'Minha folha' not in O.inner_text('#app'))
    O.evaluate("nav('ponto')"); ok('nem chamando a tela direto',O.locator('#pt-tela').count()==0); O.locator('#vops-user button').click(); ok('a foto dela continua abrindo a conta',O.locator('#vops-acc').is_visible()); ok('o backup dela não leva folha',O.evaluate("!('ponto' in VOPSCloud.core.buildBackup())")); O.context.close()
    A,d=abre('chefe','frostyvex@gmail.com',fuso='Asia/Tokyo'); A.evaluate("inicio()"); ok('conta principal vê no Início',A.locator('#ini-ponto .tile').is_visible())
    perm=A.evaluate("JSON.stringify([Notification.permission,localStorage.getItem('vops_avisos_v1'),localStorage.getItem('vops_push_off')])")
    A.locator('#vops-user button').click(); A.wait_for_timeout(300); foto(A,'1-foto-de-perfil',False); A.get_by_text('Registrar entrada').click(); A.wait_for_timeout(500)
    h=A.evaluate("new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})"); x=A.evaluate("d=>VOPSPonto.dia(d)",d); ok('entrada com a hora do Brasil, mesmo com o aparelho em outro fuso',abs(int(x['e'][3:])-int(h[3:]))<=1 and x['e'][:2]==h[:2],[x,h])
    A.locator('#vops-user button').click(); ok('trabalhando: oferece intervalo e saída',A.locator('#pt-menu').get_by_text('Começar intervalo').is_visible() and A.locator('#pt-menu').get_by_text('Registrar saída').is_visible()); A.get_by_text('Começar intervalo').click(); A.wait_for_timeout(400)
    A.locator('#vops-user button').click(); ok('em intervalo: só oferece voltar',A.locator('#pt-menu').get_by_text('Voltar do intervalo').is_visible() and A.locator('#pt-menu').get_by_text('Registrar saída').count()==0); A.get_by_text('Voltar do intervalo').click(); A.wait_for_timeout(300)
    ok('intervalo não mexe nos avisos',perm==A.evaluate("JSON.stringify([Notification.permission,localStorage.getItem('vops_avisos_v1'),localStorage.getItem('vops_push_off')])"))
    # preencher na mão
    A.evaluate("nav('ponto')"); A.wait_for_timeout(400); f=lambda k,v: A.fill(f'#pt-dia input[data-k="{k}"]',v)
    f('e','07:05'); f('0-0','11:00'); f('0-1','11:30'); A.get_by_text('Adicionar intervalo').click(); f('1-0','14:00'); f('1-1','15:00'); f('s','17:05'); A.wait_for_timeout(200)
    ok('conta as horas','8h30 trabalhadas' in A.inner_text('#pt-res'),A.inner_text('#pt-res')); t=A.input_value('#pt-txt')
    ok('escala com horários e voos certos','Entrada: 07:05\n1º intervalo: 11:00 - 11:30\n2º intervalo: 14:00 - 15:00\nSaída: 17:05' in t and 'Omni:\nMV27 12:30 - Finalizado\n\nSaguão:\nMV26 14:25 - Em aberto\nMV30 14:45 - Finalizado' in t and t.startswith('*Geralt'),t)
    GRAV[0]=0; A.wait_for_timeout(6000); ok('edições seguidas viram uma gravação só',GRAV[0]==1 and meta(d)['s']=='17:05',[GRAV,BANCO]); ok('mostra que subiu','Salvo na sua conta' in A.inner_text('#pt-res'))
    # outro aparelho
    B,_=abre('chefe','frostyvex@gmail.com',1280,900); B.evaluate("nav('ponto')"); B.wait_for_timeout(600); ok('outro aparelho recebe a folha',B.input_value('#pt-dia input[data-k="e"]')=='07:05')
    f('e','07:00'); A.evaluate("VOPSPonto.sobe()"); A.wait_for_timeout(300); B.fill('#pt-dia input[data-k="s"]','17:30'); B.evaluate("VOPSPonto.sobe()"); B.wait_for_timeout(300)
    ok('dois aparelhos: nenhum apaga o outro',meta(d)['e']=='07:00' and meta(d)['s']=='17:30',meta(d)); ok('correção guarda o horário antigo',meta(d)['ant'][0]['e']=='07:05',meta(d))
    # sem nuvem
    B.evaluate("window.CAIU=1"); B.evaluate("VOPSPonto.vai(-1)"); B.wait_for_timeout(300); B.check('#pt-folga'); B.evaluate("VOPSPonto.sobe()"); B.wait_for_timeout(300); ok('nuvem fora: avisa e guarda','Salvo neste aparelho' in B.inner_text('#pt-res')); B.evaluate("window.CAIU=0;VOPSPonto.sobe()"); B.wait_for_timeout(400); ok('e sobe depois','Salvo na sua conta' in B.inner_text('#pt-res')); ok('folga na escala','Folga' in B.input_value('#pt-txt')); B.evaluate("VOPSPonto.vai(1)"); B.wait_for_timeout(300)
    # telegram
    ok('sem o link, não oferece enviar',B.get_by_text('Conferir e enviar').count()==0); B.locator('#pt-cfg summary').click(); B.fill('#pt-url','https://evil.test/x'); B.locator('#pt-cfg').get_by_text('Salvar').click(); ok('link estranho é recusado','precisa começar' in B.inner_text('#pt-cfg')); B.fill('#pt-nome','Ciri 🐺'); B.fill('#pt-url',LINK); B.locator('#pt-cfg').get_by_text('Salvar').click(); B.wait_for_timeout(300)
    B.get_by_text('Mandar um teste em cada tópico').click(); B.wait_for_timeout(300); ok('teste dos tópicos','As 5 mensagens' in B.inner_text('#pt-cfg')); PEDIDOS.clear(); B.locator('#pt-cfg summary').click()
    ok('escala do dia vem desmarcada, resumo do mês marcado',not B.is_checked('#pt-k1') and B.is_checked('#pt-k0')); B.check('#pt-k1'); B.set_input_files('#pt-doc',{'name':'folha-assinada.jpg','mimeType':'image/jpeg','buffer':b'\xff\xd8 foto'}); B.set_input_files('#pt-pdf',{'name':'manifesto-kaer-morhen.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 teste'}); foto(B,'3-computador'); B.get_by_text('Conferir e enviar').click(); ok('nada sai antes de confirmar',not PEDIDOS and B.locator('#pt-conf').is_visible()); B.locator('#pt-conf .p').click(); B.wait_for_timeout(1200)
    ok('cada coisa no seu tópico',[p['topico'] for p in PEDIDOS]==['escala','escala','relatorios','manifestos','documentos','backup'],[p['topico'] for p in PEDIDOS]); mes=PEDIDOS.pop(0); ok('resumo do mês leva o dia, os voos e os horários',mes['id']=='mes-'+d[:7]+'-1' and 'MV27 - 12:30\nMV26 - 14:25\nMV30 - 14:45\nEntrada: 07:00' in mes['texto'],mes); ok('texto com o nome novo',PEDIDOS and PEDIDOS[0]['texto'].startswith('*Ciri 🐺*')); ok('relatórios do dia juntos',PEDIDOS[1]['texto'].count('Detalhes do voo')==3,PEDIDOS[1]); r=B.inner_text('#pt-env'); ok('falha aparece e não para os outros','tópico não foi encontrado' in r and r.count('enviado.')==5,r)
    import base64; bk=json.loads(base64.b64decode(PEDIDOS[-1]['arq']['b64'])); ok('backup leva a folha e os voos',bk['ponto']['meses'][d[:7]][d[8:]]['e']=='07:00' and len(bk['voos'])==3,bk.get('ponto'))
    # restaurar
    BANCO.pop('chefe/ponto-'+d[:7]); C,_=abre('chefe','frostyvex@gmail.com'); r=C.evaluate("b=>VOPSCloud.core.importBackup(b,{}).then(r=>r.rep.ponto)",bk); ok('restaura a folha do backup',r>=1 and C.evaluate("d=>VOPSPonto.dia(d).s",d)=='17:30',r); r=C.evaluate("b=>VOPSCloud.core.importBackup(b,{}).then(r=>r.rep.ponto)",bk); ok('restaurar de novo não troca nada',r==0,r)
    C.evaluate("nav('ponto')"); C.wait_for_timeout(500); ok('não passa da largura no celular',C.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); foto(C,'2-celular')
    # PDF importado no Novo voo
    M={'unit':'MV27','etd':'10:00','atend':'502 - 19NOV2026','date':'19/11/2026'}; lido="()=>VOPSPonto.pdfLido(new File(['%PDF teste'],'m.pdf',{type:'application/pdf'}),'MANIFEST MV27 1 ANDRÉ  MEDARDA 2 CAITLYN KIRAMMAN')"
    PEDIDOS.clear(); C.evaluate(lido); C.evaluate("m=>VOPSPonto.confirmado(m,['Andre Medarda','Caitlyn Kiramman'])",M); ok('sem ligar, o PDF não sai sozinho',not PEDIDOS); C.evaluate("nav('ponto')"); C.wait_for_timeout(300); ok('mas fica separado na folha, com a legenda','MV27 10:00 502 - 19NOV2026' in C.inner_text('#pt-env'))
    C.locator('#pt-cfg summary').click(); C.check('#pt-auto'); C.locator('#pt-cfg').get_by_text('Salvar').click(); C.wait_for_timeout(900); C.evaluate(lido); ok('ligado, vai ao confirmar o voo',C.evaluate("m=>VOPSPonto.confirmado(m,['Andre Medarda','Caitlyn Kiramman'])",M) and PEDIDOS[-1]['topico']=='manifestos' and PEDIDOS[-1]['texto'].startswith('MV27 10:00 502'),PEDIDOS)
    n=len(PEDIDOS); C.evaluate(lido); C.evaluate("m=>VOPSPonto.confirmado(m,['Triss Merigold','Caitlyn K','Yennefer','Ciri'])",M); ok('PDF de outro voo não vai',len(PEDIDOS)==n); ok('o Confirmar do voo chama o envio','VOPSPonto.confirmado' in C.evaluate("rev.toString()") and 'pdfLido' in C.evaluate("pdfImport.toString()"))
    ok('sem erros na página',not errs,errs)
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) and res else 1)
