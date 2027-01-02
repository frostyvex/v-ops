"""4.121.0: manifesto do e-mail direto no voo. Webmail e gerenciador de scripts simulados, nomes fictícios.
Uso: python3 tests/correio-4_121_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,datetime,json
from urllib.parse import urlparse,parse_qs
import _apoio
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9860'; res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def px(n,a,b,doc,e='MODEC SERVICOS',canc='false'): return f'<RotasDTO><DscOrigem>{a}</DscOrigem><Origem>{a}</Origem><DscDestino>{b}</DscDestino><Destino>{b}</Destino><Passageiro>{n}</Passageiro><Documento>{doc}</Documento><Empresa>{e}</Empresa><Cancelado>{canc}</Cancelado></RotasDTO>'
def xml(pax,imp='01/01/2027 22:18:01',hora='14:35:00',ac='PR-ZZZ',rot='SBJR -> FPSP -> SBJR'): return f'<?xml version="1.0" encoding="utf-8"?><Relatorios_VooDTO xmlns:xsd="http://www.w3.org/2001/XMLSchema"><Voo>1</Voo><IdVooSap>000599999999</IdVooSap><Base>SBJR</Base><Data>02/01/2027</Data><Hora>{hora}</Hora><Equipamento>{ac}</Equipamento><Empresa>OMNI</Empresa><Roteiro>{rot}</Roteiro><Rotas>{"".join(pax)}</Rotas><DataImpressao>{imp}</DataImpressao></Relatorios_VooDTO>'
JINX=px('JINX ZAUN DE PILTOVER','SBJR','FPSP','00000011111'); EREN=px('EREN YEAGER','SBJR','FPSP','00000022222','TITA &amp; CIA'); GERALT=px('GERALT DE RIVIA','SBJR','FPSP','00000033333')
MAO=px('MAOMAO BOTICARIA','FPSP','SBJR','00000044444'); GOJO=px('SATORU GOJO','FPSP','SBJR','00000055555'); YEN=px('YENNEFER DE VENGERBERG','SBJR','FPSP','00000066666')
US=open(ROOT+'/assistant/vops-email-manifestos.user.js',encoding='utf8').read(); N=datetime.date.today(); dia=lambda n:(N+datetime.timedelta(n)).strftime('%d/%m/%Y'); HOJE,ANT=dia(0),dia(-3)
def mf(num,data,pax,imp,hora='14:35:00'): return xml(pax,imp,hora).replace('000599999999','000'+num).replace('02/01/2027</Data>',data+'</Data>')
CX={}; PED=[]; M={'queda':0,'ordem':1,'login':0}
def assunto(u): return 'Transporte A\u00e9reo - Manifesto do Voo %s'%CX[u][0] if CX[u][0] else 'Almo\u00e7o de equipe'
def webmail(r):
    q=r.request; u=urlparse(q.url); p={k:v[0] for k,v in parse_qs(u.query).items()}; PED.append((q.method,p.get('_action','')))
    if not p.get('_action'): return r.fulfill(content_type='text/html',body='<input type=password name=_pass>' if M['login'] else '<script>var x={"request_token": "tk1"}</script>caixa')
    if p['_action']=='list':
        if M['login']: return r.fulfill(content_type='text/html',body='<html>entre</html>')
        L=sorted(CX,reverse=not M['ordem']); n=max(1,-(-len(L)//3)); g=L[(int(p['_page'])-1)*3:][:3]
        return r.fulfill(content_type='application/json',body=json.dumps({'action':'list','env':{'pagecount':n},'exec':'\n'.join('this.add_message_row(%d,%s,{"seen":1},false);'%(k,json.dumps({'chbox':'<input id="a{}">','subject':assunto(k)},indent=4)) for k in g)}))
    if p['_action']=='get' and p.get('_token')=='tk1' and p.get('_part')=='2.2':
        k=int(p['_uid'])
        if M['queda'] and M['queda']==k: return r.fulfill(status=500)
        return r.fulfill(content_type='text/xml',body='\ufeff'+CX[k][1]) if k in CX and CX[k][1] else r.fulfill(status=404)
    r.fulfill(status=400)
GM="v=>{window.S_=v;window.L_={};window.GM_getValue=(k,d)=>k in S_?S_[k]:d;window.GM_setValue=(k,v)=>{S_[k]=JSON.parse(JSON.stringify(v));L_[k]&&L_[k]()};window.GM_deleteValue=k=>{delete S_[k]};window.GM_addValueChangeListener=(k,f)=>{L_[k]=f}}"
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
V1=[JINX,EREN,MAO]
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); cx=b.new_context(viewport={'width':1200,'height':900},service_workers='block'); cx.route('**/*',lambda r:webmail(r) if 'webmail-seguro' in r.request.url else r.continue_() if '//localhost' in r.request.url else r.abort())
    def ronda(g):   # abre o webmail com o que o gerenciador já guardava e devolve o que ficou
        g=dict(g); g['mf-estado']=dict(g.get('mf-estado') or {},em=0); w=cx.new_page(); w.on('pageerror',lambda e:errs.append(str(e))); w.goto('https://webmail-seguro.com.br/?_task=mail'); w.evaluate(GM,g); w.evaluate(US); w.wait_for_timeout(700); s=w.evaluate('S_'); w.close(); return s
    for k in range(1,9): CX[k]=('509000%03d'%k,mf('509000%03d'%k,ANT,V1,'01/01/2027 10:00:00'))
    CX[9]=('599999999',mf('599999999',HOJE,V1,'01/01/2027 22:10:00')); CX[10]=('',None); CX[12]=('599999999',mf('599999999',HOJE,[JINX,MAO],'01/01/2027 22:05:00')); CX[13]=('599999998',mf('599999998',HOJE,V1,'01/01/2027 22:11:00'))
    g=ronda({}); ix=g.get('mf-indice',{})
    ok('guarda só voo de ontem em diante',sorted(k[:9] for k in ix)==['599999998','599999999'] and g['mf-ultimo']==13,[ix,g.get('mf-ultimo')])
    ok('e-mail que chegou depois, mas foi impresso antes, não ganha','EREN' in [v for k,v in g.items() if k.startswith('mf-599999999')][0])
    ok('documento completo não é guardado','000000' not in json.dumps(g) and '11111' in json.dumps(g))
    ok('só lê: nenhum pedido além de lista e anexo',{a for m,a in PED}=={'','list','get'} and {m for m,a in PED}=={'GET'},set(PED))
    # V-OPS com um voo já criado, um em Conferir, um finalizado e um de outra data
    v=cx.new_page(); v.on('pageerror',lambda e:errs.append(str(e))); v.goto(f'http://localhost:{PORT}/index.html'); v.wait_for_timeout(600)
    v.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>document.getElementById(i)?.remove());VOPSCloud.hideGate();document.body.classList.remove('gated')}")
    v.evaluate("""([h,a])=>{const ix=[];[['aa1','599999999',h,{}],['aa2','599999998',h,{fin:1}],['aa3','599999997',h,{}],['aa4','599999998',a,{}]].forEach(([id,at,date,x])=>{const s=Object.assign({ok:1,fin:0,tab:'ck',m:{atend:at,date,unit:'MV23',prefix:'PR-AAA',etd:'09:00',cia:'CHC',tipo:'PE',ed:{etd:1}},ida:[],ret:[],al:[],man:{ci:'',troca:'',ns:{on:0,sel:[],tx:''},rt:{on:0,tx:''},ml:{on:0,tx:''}},lo:{},free:0},x);localStorage.setItem('loc6_'+id,JSON.stringify(s));ix.push({id,t:at,d:date.split('/').reverse().join('-'),h:'09:00',a:at,f:0,z:s.fin})});localStorage.setItem('loc6i',JSON.stringify(ix))}""",[HOJE,ANT])
    L=lambda i:v.evaluate("i=>JSON.parse(localStorage.getItem('loc6_'+i))",i); manda=lambda g:(v.evaluate("g=>{Object.keys(g).forEach(k=>{S_[k]=g[k]});L_['mf-estado']();L_['mf-indice']()}",g),v.wait_for_timeout(500))
    v.evaluate("abrirVoo('aa1')"); v.wait_for_timeout(200); v.evaluate(GM,{}); v.evaluate(US); v.wait_for_timeout(200); manda(g); s=L('aa1')
    ok('entra no voo aberto, com aviso',[p['n'] for p in s['ida']]==['Jinx Zaun De Piltover','Eren Yeager'] and len(s['ret'])==1 and 'Lista recebida: 2 na ida e 1 no retorno' in v.inner_text('#cx-av') and 'Jinx' in v.inner_text('#v'),[s['ida'],s.get('cx')])
    ok('saída que a pessoa escreveu continua',s['m']['etd']=='09:00' and 'você escreveu 09:00' in v.inner_text('#cx-av'),s.get('cx'))
    ok('finalizado, outra data e voo que não existe ficam como estavam',L('aa2')['ida']==[] and L('aa4')['ida']==[] and v.evaluate('IX().length')==4)
    v.click('#cx-av button'); ok('Entendi tira o aviso',v.locator('#cx-av').count()==0 and 'cx' not in L('aa1'))
    # a pessoa edita; chega versão nova
    v.evaluate("S.ida[1].k=1;S.ida[0].n='Jinx Powder';S.ida[0].nO='Jinx Zaun De Piltover';save()")
    CX[14]=('599999999',mf('599999999',HOJE,[JINX,px('GERALT DE RIVIA','SBJR','FPSP','00000033333')],'02/01/2027 05:00:00')); M['queda']=14; g2=ronda(g); ok('servidor falhou: fica para a próxima ronda',g2['mf-ultimo']==13); M['queda']=0; M['ordem']=0; g2=ronda(g2); ok('acha o novo com a lista na outra ordem',g2['mf-ultimo']==14,g2['mf-ultimo'])
    v.evaluate("()=>{const i=document.createElement('input');i.id='dig';document.body.append(i);i.focus()}"); manda(g2); ok('não interrompe quem está digitando',len(L('aa1')['ida'])==2)
    v.evaluate("document.getElementById('dig').remove();VOPSCorreio.confere()"); s=L('aa1'); nm=[p['n'] for p in s['ida']]; tx=v.inner_text('#cx-av')
    ok('versão nova: edição e check-in continuam',sorted(nm)==['Eren Yeager','Geralt De Rivia','Jinx Powder'],[nm,s['ret']])
    ok('aviso diz quem entrou','Entrou: Geralt De Rivia' in tx,tx)
    ant=json.dumps(s); CX[15]=('599999999',CX[14][1].replace('05:00:00','06:00:00')); g3=ronda(g2); manda(g3); ok('impresso de novo sem mudança não grava',json.dumps(L('aa1'))==ant)
    # voo criado depois que o manifesto chegou
    v.evaluate("()=>{const s=JSON.parse(localStorage.loc6_aa2);s.fin=0;localStorage.loc6_aa2=JSON.stringify(s);const i=IX();i[1].z=0;localStorage.loc6i=JSON.stringify(i);VOPSCorreio.confere()}"); ok('voo criado depois recebe a lista guardada, sem abrir',len(L('aa2')['ida'])==2 and v.evaluate('ID')=='aa1')
    M['login']=1; g4=ronda(g3); ok('sessão caiu: avisa',g4['mf-estado'].get('fora')==1,g4['mf-estado']); manda({'mf-estado':g4['mf-estado']}); ok('V-OPS mostra que precisa entrar','entrar de novo' in v.evaluate('VOPSCorreio.situacao()') and v.evaluate('VOPSCorreio.fora()'))
    v.evaluate("location.hash=''"); v.wait_for_timeout(300); v.evaluate("nav('cfg')"); v.wait_for_timeout(1500); ok('Configurações mostra o script e a situação','1.0.0' in v.text_content('#eml-st') and 'entrar de novo' in v.text_content('#eml-sit'),v.text_content('#eml-st'))
    ok('sem erro de JavaScript',not errs,errs[:3]); b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
