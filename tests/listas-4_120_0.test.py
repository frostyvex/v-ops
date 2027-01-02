"""4.120.0: passageiros dos voos finalizados ficam nas listas por mês (vops-listas.js), fora do registro do voo. Nuvem de mentira, nomes fictícios.
Uso: python3 tests/listas-4_120_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,json
import _apoio
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9870'
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
BANCO={}; res=[]; errs=[]; CONT={'g':0,'l':0}
def grava(k,v): BANCO[k]=v; CONT['g']+='/lista-' in k
def le(k): CONT['l']+='/lista-' in k; return BANCO.get(k)
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def px(n,a,b,doc,e='MODEC SERVICOS',canc='false'): return f'<RotasDTO><DscOrigem>{a}</DscOrigem><Origem>{a}</Origem><DscDestino>{b}</DscDestino><Destino>{b}</Destino><Passageiro>{n}</Passageiro><Documento>{doc}</Documento><Empresa>{e}</Empresa><Cancelado>{canc}</Cancelado></RotasDTO>'
def xml(pax,imp='01/01/2027 22:18:01',hora='14:35:00',ac='PR-ZZZ',rot='SBJR -> FPSP -> SBJR'): return f'<?xml version="1.0" encoding="utf-8"?><Relatorios_VooDTO xmlns:xsd="http://www.w3.org/2001/XMLSchema"><Voo>1</Voo><IdVooSap>000599999999</IdVooSap><Base>SBJR</Base><Data>02/01/2027</Data><Hora>{hora}</Hora><Equipamento>{ac}</Equipamento><Empresa>OMNI</Empresa><Roteiro>{rot}</Roteiro><Rotas>{"".join(pax)}</Rotas><DataImpressao>{imp}</DataImpressao></Relatorios_VooDTO>'
JINX=px('JINX ZAUN DE PILTOVER','SBJR','FPSP','00000011111'); EREN=px('EREN YEAGER','SBJR','FPSP','00000022222','TITA &amp; CIA'); GERALT=px('GERALT DE RIVIA','SBJR','FPSP','00000033333')
MAO=px('MAOMAO BOTICARIA','FPSP','SBJR','00000044444'); GOJO=px('SATORU GOJO','FPSP','SBJR','00000055555'); YEN=px('YENNEFER DE VENGERBERG','SBJR','FPSP','00000066666')
V1=xml([JINX,EREN,GERALT,MAO,GOJO])
NUVEM="""([eu,email])=>{const le=async k=>JSON.parse(await bdLe(k)||'null'),poe=(k,v)=>bdPoe(k,JSON.stringify(v));
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  getMeta:(u,n)=>le(u+'/'+n),setMeta:(u,n,d)=>poe(u+'/'+n,d),updateMeta:async(u,n,f)=>{if(window.CAIU)throw Error('x');const r=f(await le(u+'/'+n));if(r)await poe(u+'/'+n,r);return r},watchUm:(c,i,cb)=>{setTimeout(()=>cb(null),5);return()=>{}},watchLista:()=>()=>{},watchEmpresas:cb=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:async()=>{}});
 VOPSCloud.core.onSignedIn({uid:eu,displayName:'',email});VOPSCloud.avisos.token=async()=>'a.b.c'}"""

def no(num,data,pax,imp='01/01/2027 22:18:01'): return xml(pax,imp).replace('000599999999','000'+num).replace('02/01/2027</Data>',data+'</Data>')
VOO="""L=>{const ix=[];L.forEach(([id,at,date,x])=>{const s=Object.assign({ok:1,fin:1,tab:'ck',m:{atend:at,date,unit:'MV23',prefix:'PR-AAA',etd:'09:00',cia:'CHC',tipo:'PE'},ida:[],ret:[],al:[],man:{ci:'',troca:'',ns:{on:0,sel:[],tx:''},rt:{on:0,tx:''},ml:{on:0,tx:''}},lo:{},free:0},x||{});localStorage.setItem('loc6_'+id,JSON.stringify(s));ix.push({id,t:at,d:date.split('/').reverse().join('-'),h:'09:00',a:at,f:0,z:s.fin})});localStorage.setItem('loc6i',JSON.stringify(ix))}"""
VOOS=[['aa1','599999991','10/03/2025'],['aa2','599999992','11/03/2025'],['aa3','599999993','05/04/2025'],['aa4','599999994','06/04/2025',{'fin':0}]]
GU="i=>JSON.parse(localStorage.getItem('loc6_'+i))"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def abre(voos=VOOS,caiu=0,uid='jinx'):
        cx=b.new_context(viewport={'width':412,'height':900},service_workers='block'); cx.expose_function('bdLe',le); cx.expose_function('bdPoe',grava)
        pg=cx.new_page(); pg.set_default_timeout(6000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        entra(pg,caiu,uid); pg.evaluate(VOO,voos); return pg
    def entra(pg,caiu=0,uid='jinx'):
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate("c=>{window.CAIU=c;document.getElementById('vops-splash')?.remove()}",caiu); pg.evaluate(NUVEM,[uid,uid+'@zaun.test']); pg.wait_for_timeout(500)
    def lote(pg,t):
        pg.evaluate("location.hash=''"); pg.wait_for_timeout(150); pg.evaluate("home()"); pg.wait_for_selector('#pdfin',state='attached'); pg.set_input_files('#pdfin',[{'name':n,'mimeType':'text/xml','buffer':c.encode()} for n,c in(('j.xml',t),('vazio.xml','<a/>'))]); pg.wait_for_selector('#xlote'); r=pg.inner_text('#xlote')
        if pg.locator('#xlote button').count(): pg.click('#xlote button'); pg.wait_for_function("/completado/.test(document.querySelector('#pdfst').innerText)"); pg.wait_for_timeout(200)
        return r,pg.inner_text('#pdfst')
    J='<T>'+''.join(x.split('?>')[1] for x in [no('599999991','10/03/2025',[JINX,EREN,MAO]),no('599999992','11/03/2025',[GERALT]),no('599999993','05/04/2025',[YEN]),no('599999994','06/04/2025',[JINX])])+'</T>'
    A=abre(caiu=1); r=lote(A,J)
    ok('nuvem parada: avisa que sobe depois',"4 voos completados" in r[1] and 'quando a nuvem voltar' in r[1] and CONT['g']==0,r)
    ok('registro do voo finalizado não cresce',A.evaluate(GU,'aa1')['ida']==[] and len(A.evaluate(GU,'aa4')['ida'])==1)
    ok('conta como pendente ao sair',A.evaluate("VOPSListas.sujos()")==2)
    entra(A); A.wait_for_timeout(500)
    ok('ao voltar, sobe um documento por mês',CONT['g']==2 and sorted(k for k in BANCO if 'lista-' in k)==['jinx/lista-2025-03','jinx/lista-2025-04'],[CONT,list(BANCO)])
    ok('documento completo não sobe','0000' not in ''.join(BANCO[k] for k in BANCO if 'lista-' in k) and '11111' in BANCO['jinx/lista-2025-03'])
    A.evaluate("abrirVoo('aa1')"); A.wait_for_timeout(300)
    ok('voo aberto mostra os passageiros','Jinx Zaun De Piltover' in A.inner_text('#app') and A.evaluate("[S.ida.length,S.ret.length,S.man.troca]")==[2,1,'02x01'],A.inner_text('#app')[:300])
    A.evaluate("tab('st');save()"); ok('abrir e trocar de aba não engorda o voo',A.evaluate(GU,'aa1')['ida']==[])
    A.evaluate("abrirVoo('aa2')"); A.wait_for_timeout(200); ok('outro voo mostra a lista dele',A.evaluate("S.ida.map(p=>p.n)")==['Geralt De Rivia'])
    A.evaluate("abrirVoo('aa1')"); A.wait_for_timeout(200); A.evaluate("reabrir();S.ida[0].n='Jinx Powder';save();finalizar()"); A.evaluate("abrirVoo('aa2')"); A.wait_for_timeout(200); A.evaluate("abrirVoo('aa1')"); A.wait_for_timeout(200)
    ok('edição da pessoa fica no voo e vale',A.evaluate("S.ida[0].n")=='Jinx Powder' and A.evaluate(GU,'aa1')['ida'][0]['n']=='Jinx Powder')
    g=CONT['g']; r=lote(A,J); ok('repetir o lote não muda nem grava',"4 voos já estavam" in r[0] and CONT['g']==g,[r,CONT,g])
    r=lote(A,no('599999992','11/03/2025',[GERALT,YEN],'02/01/2027 08:00:00')); A.evaluate("abrirVoo('aa2')"); A.wait_for_timeout(200)
    # lista já completa não troca sozinha: mesma regra do voo finalizado com passageiros
    ok('voo finalizado com lista não troca',"1 voo já estava" in r[0] and A.evaluate("S.ida.length")==1,r)
    # outro aparelho: lê só o mês do voo aberto, uma vez
    l=CONT['l']; B=abre(); B.evaluate("abrirVoo('aa3')"); B.wait_for_timeout(500)
    ok('outro aparelho mostra depois de ler 1 documento','Yennefer' in B.inner_text('#app') and CONT['l']-l==1,[CONT,l]); B.evaluate("location.hash=''"); B.wait_for_timeout(200); B.evaluate("abrirVoo('aa3')"); B.wait_for_timeout(300)
    ok('reabrir não lê de novo',CONT['l']-l==1 and B.evaluate("S.ida.length")==1)
    bk=B.evaluate("VOPSListas.tudo().then(()=>VOPSCloud.core.buildBackup())"); ok('backup leva as listas',sorted(bk.get('listas',{}))==['2025-03','2025-04'],list(bk.get('listas',{})))
    for k in [k for k in BANCO if 'lista-' in k]: del BANCO[k]
    C=abre(uid='vi'); C.evaluate("abrirVoo('aa3')"); C.wait_for_timeout(300); ok('outra conta não vê',C.evaluate("S.ida.length")==0)
    C.evaluate("b=>VOPSCloud.core.importBackup(b,{})",bk); C.wait_for_timeout(500); ok('restaurar devolve as listas','vi/lista-2025-04' in BANCO)
    C.evaluate("VOPSListas.apaga('vi')"); C.wait_for_timeout(200); ok('sair e apagar limpa o aparelho',C.evaluate("new Promise(k=>{const r=indexedDB.open('vops-listas');r.onsuccess=()=>{const q=r.result.transaction('m').objectStore('m').count();q.onsuccess=()=>k(q.result)}})")==0)
    ok('sem erro de JavaScript',not errs,errs[:3]); b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
