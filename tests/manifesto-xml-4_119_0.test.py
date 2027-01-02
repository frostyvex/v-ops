"""4.119.0: manifesto da Petrobras em XML, versão nova do manifesto e campos do voo que a pessoa escreveu. Nomes e documentos fictícios.
Uso: python3 tests/manifesto-xml-4_119_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time
import _apoio
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9890'
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
U='http://localhost:'+PORT+'/index.html'; res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def px(n,a,b,doc,e='MODEC SERVICOS',canc='false'): return f'<RotasDTO><DscOrigem>{a}</DscOrigem><Origem>{a}</Origem><DscDestino>{b}</DscDestino><Destino>{b}</Destino><Passageiro>{n}</Passageiro><Documento>{doc}</Documento><Empresa>{e}</Empresa><Cancelado>{canc}</Cancelado></RotasDTO>'
def xml(pax,imp='01/01/2027 22:18:01',hora='14:35:00',ac='PR-ZZZ',rot='SBJR -> FPSP -> SBJR'): return f'<?xml version="1.0" encoding="utf-8"?><Relatorios_VooDTO xmlns:xsd="http://www.w3.org/2001/XMLSchema"><Voo>1</Voo><IdVooSap>000599999999</IdVooSap><Base>SBJR</Base><Data>02/01/2027</Data><Hora>{hora}</Hora><Equipamento>{ac}</Equipamento><Empresa>OMNI</Empresa><Roteiro>{rot}</Roteiro><Rotas>{"".join(pax)}</Rotas><DataImpressao>{imp}</DataImpressao></Relatorios_VooDTO>'
JINX=px('JINX ZAUN DE PILTOVER','SBJR','FPSP','00000011111'); EREN=px('EREN YEAGER','SBJR','FPSP','00000022222','TITA &amp; CIA'); GERALT=px('GERALT DE RIVIA','SBJR','FPSP','00000033333')
MAO=px('MAOMAO BOTICARIA','FPSP','SBJR','00000044444'); GOJO=px('SATORU GOJO','FPSP','SBJR','00000055555'); YEN=px('YENNEFER DE VENGERBERG','SBJR','FPSP','00000066666')
V1=xml([JINX,EREN,GERALT,MAO,GOJO])
LIMPA="document.getElementById('vops-gate')?.remove();document.getElementById('vops-splash')?.remove();delete document.documentElement.dataset.vopsGate"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':412,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    pg.goto(U); pg.wait_for_timeout(700); pg.evaluate(LIMPA)
    def envia(t,nome='Voo 599999999.xml'):
        pg.set_input_files('#pdfin',{'name':nome,'mimeType':'text/xml','buffer':b'\xef\xbb\xbf'+t.encode()}); pg.wait_for_timeout(300)
    N="k=>S[k].map(p=>p.n)"
    pg.evaluate("nav('novo')"); pg.wait_for_selector('#pdfin',state='attached')
    envia('<?xml version="1.0"?><ManifestoCargaDTO><Voo>1</Voo></ManifestoCargaDTO>','ManifestoCargaVoo599999999.xml')
    ok('XML da carga é recusado com explicação','ManifestoCarga' in pg.inner_text('#pdfst'),pg.inner_text('#pdfst'))
    envia(V1); m=pg.evaluate("S.m")
    ok('dados do voo',[m[k] for k in('atend','prefix','unit','date','etd','cia','tipo','sai')]==['599999999','PR-ZZZ','MV23','02/01/2027','14:35','Omni','PE','SBJR'],m)
    ok('ida e retorno',pg.evaluate(N,'ida')==['Jinx Zaun De Piltover','Eren Yeager','Geralt De Rivia'] and pg.evaluate(N,'ret')==['Maomao Boticaria','Satoru Gojo'],pg.evaluate("[S.ida,S.ret]"))
    ok('empresa com & e documento só com o final',pg.evaluate("[S.ida[1].e,S.ida[1].d]")==['TITA & CIA','22222'])
    ok('documento completo não fica em lugar nenhum',pg.evaluate("!/0000002{5}/.test(JSON.stringify(localStorage)+document.documentElement.innerHTML)"))
    ok('sem avisos à toa',pg.evaluate("S.al")==[],pg.evaluate("S.al"))
    # a pessoa edita saída e um nome; depois faz check-in do Eren
    pg.locator('input[type=time]').fill('15:10'); pg.locator('.rvp .row').nth(0).locator('input').nth(0).fill('Jinx Powder'); pg.click('button:has-text("Confirmar")'); pg.evaluate("S.ida[1].k=1;save()")
    def nova(t): pg.evaluate("home(1)"); pg.wait_for_selector('#pdfin',state='attached'); envia(t)
    nova(xml([JINX,YEN,MAO],'02/01/2027 06:00:00','14:50:00','PR-YYY'))
    tx=pg.inner_text('#app')
    ok('saída escrita pela pessoa continua',pg.evaluate("S.m.etd")=='15:10' and 'você escreveu 15:10 e o manifesto diz 14:50' in tx,pg.evaluate("S.al"))
    ok('aeronave que ninguém editou atualiza',pg.evaluate("S.m.prefix")=='PR-YYY')
    ida=pg.evaluate(N,'ida')
    ok('nome corrigido continua, sem duplicar',ida.count('Jinx Powder')==1 and 'Jinx Zaun De Piltover' not in ida,ida)
    ok('quem saiu sem ninguém ter mexido sai; com check-in fica','Geralt De Rivia' not in ida and 'Eren Yeager' in ida and pg.evaluate(N,'ret')==['Maomao Boticaria'],[ida,pg.evaluate(N,'ret')])
    ok('mostra quem entrou e quem saiu','Entrou na versão nova: Yennefer' in tx and 'Saiu na versão nova: Geralt' in tx and 'Satoru Gojo (retorno)' in tx,tx[:900])
    ok('troca acompanha a lista',pg.evaluate("S.man.troca")=='03x01',pg.evaluate("S.man.troca"))
    pg.click('button:has-text("Confirmar")')
    nova(V1)
    ok('versão mais antiga não muda nada',pg.evaluate("S.m.prefix")=='PR-YYY' and pg.evaluate(N,'ida')==ida and 'mais antigo (01/01 às 22:18)' in pg.inner_text('#app'),pg.evaluate("S.al"))
    # parada em outra plataforma e cancelado
    r=pg.evaluate("t=>{const r=parse(t,'');return [r.m.unit,r.ida.map(p=>p.n),r.ret.map(p=>p.n),r.al]}",xml([JINX,px('CAITLYN KIRAMMAN','SBJR','P-68','1'*11),GOJO,px('VI DE ZAUN','SBJR','FPSP','2'*11,canc='true')],rot='SBJR -> P-68 -> FPSP -> SBJR'))
    ok('só quem é da nossa unidade; cancelado fora',r[0]=='MV23' and r[1]==['Jinx Zaun De Piltover'] and r[2]==['Satoru Gojo'] and any('outra parada' in a for a in r[3]) and any('Vi De Zaun' in a for a in r[3]),r)
    r=pg.evaluate("t=>{const r=parse(t,'saída 16:20');return [r.m.etd,r.m.ed]}",V1); ok('campo Mudanças também vale como edição',r==['16:20',{'etd':1}],r)
    # lote: completa só o que existe, usa a versão mais nova, separa transferido pela data
    pg.evaluate('''()=>{ID='';S={};localStorage.clear();const v=(id,at,date,x)=>{localStorage.setItem('loc6_'+id,JSON.stringify(Object.assign({m:{atend:at,date,unit:'MV23',prefix:'PR-AAA',etd:'09:00',cia:'CHC'},ida:[],ret:[],al:[],man:{ci:'',troca:'11x14',ns:{on:true,sel:[],tx:'Baby Sauro'},rt:{},ml:{},fr:{}},ok:true,fin:1},x||{})));const L=JSON.parse(localStorage.getItem('loc6i')||'[]');L.push({id,t:at,d:date,a:at,f:0,z:1});localStorage.setItem('loc6i',JSON.stringify(L))};
      v('ta','599999999','02/01/2027');v('tb','599999998','01/01/2027');v('tc','599999998','03/01/2027');v('td','599999997','02/01/2027',{ida:[{n:'Ahri Fox',e:'Modec'}]})}''')
    def arq(t,n): return {'name':n,'mimeType':'text/xml','buffer':t.encode()}
    def no(t,num,dia): return t.replace('000599999999','000'+num).replace('02/01/2027</Data>',dia+'/01/2027</Data>')
    pg.evaluate("home()"); pg.wait_for_selector('#pdfin',state='attached')
    jun='<T>'+no(V1,'599999998','03').split('?>')[1]+no(V1,'599999997','02').split('?>')[1]+no(V1,'599999000','02').split('?>')[1]+'</T>'
    pg.set_input_files('#pdfin',[arq(xml([JINX,YEN],'02/01/2027 06:00:00'),'Voo 1.xml'),arq(V1,'Voo 1b.xml'),arq(jun,'juntos.xml'),arq('<a/>','ManifestoCargaVoo1.xml')]); pg.wait_for_selector('#xlote'); tx=pg.inner_text('#xlote')
    ok('resumo do lote',all(q in tx for q in['5 manifestos lidos','2 voos seus vão','1 voo já estava completo','1 versão antiga','1 voo que não está']),tx)
    pg.click('#xlote button'); pg.wait_for_function("/completados/.test(document.querySelector('#pdfst').innerText)")
    g=pg.evaluate("()=>['ta','tb','tc','td'].map(i=>{const s=JSON.parse(localStorage.getItem('loc6_'+i));return [s.ida.length,s.ret.length,s.m.etd,s.m.prefix,s.man.troca,s.man.ns.tx,s.fin]})"); k=['09:00','PR-AAA','11x14','Baby Sauro',1]
    ok('voo finalizado recebe só os passageiros, da versão mais nova e da data certa',g==[[2,0]+k,[0,0]+k,[3,2]+k,[1,0]+k],g)
    ok('lote não cria voo nem guarda documento completo',pg.evaluate("IX().length")==4 and pg.evaluate("!/00000011111/.test(JSON.stringify(localStorage))"))
    ok('sem erro de JavaScript',not errs,errs[:3]); b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
