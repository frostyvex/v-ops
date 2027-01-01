"""Desembarque pronto colado, na tela: resumo do que foi entendido, imagem, e texto sem logística. Nomes fictícios.
Uso: python3 tests/desembarque-formatos-4_66_0.test.py <pasta-do-app> [porta]   Capturas em /tmp/fmt_*.png"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8986'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'10:20',unit:'MV20',atend:'600123456',cia:'Omni',prefix:'PR-OOV'},ida:[],ret:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],desModec:'sim',fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV20',d:'',a:'',h:'',f:0,z:0}]))}"""
T1='''Informo pouso às 12h52

Carro 161
Destino Ribalta

• GAREN DEMACIA FRANCO Dispensou
• EZREAL LOIRO

Carro: Uber Corporativo
Destino: Novo Rio

• TEEMO ESCOTEIRO

🔵CARRO 137
Tanjiro Kamado - NR
Nezuko Kamado - GIG

Carro: 105 🚙
Shoto Todoroki
Ochaco Uraraka
(Destino: Rodoviária de Rio das Ostras e Macaé)

Obrigado pelo suporte.'''
SEM='Atendimento finalizado!!!!\nDevido não haver colaborador MODEC, não houve logística.'
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2); pg=c.new_page(); pg.set_default_timeout(6000); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate(SEED); pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(400); pg.evaluate("S.tab='md';save();app()")
    pg.evaluate("document.getElementById('rp-manual-input').closest('details,.blk,.cd').querySelector('summary')?.click()")
    R='#rp-manual-lido'
    pg.fill('#rp-manual-input',T1); ok('resumo aparece ao colar','4 carros e 7 passageiros, 1 dispensou' in pg.inner_text(R) and not pg.query_selector(R+' .w'),pg.inner_text(R))
    pg.fill('#rp-manual-input',T1.replace('Informo pouso','Aeronave PR-JBQ pousou')+'\n<b>zz9</b>'); t=pg.inner_text(R); ok('avisa aeronave de outro voo e linha não lida, sem virar HTML','PR-JBQ' in t and '<b>zz9</b>' in t,t)
    pg.fill('#rp-manual-input',T1); pg.wait_for_timeout(4500); pg.evaluate("document.querySelector('#rp-manual-lido').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/fmt_tela.png')
    pg.click('text=Usar este texto no relatório'); pg.evaluate('gerarImagemDesembarque()'); pg.wait_for_selector('#vops-disemb-image-preview')
    d=pg.evaluate('vopsVisualBase().data'); ok('imagem com os quatro carros e a hora do texto',len(d['vehicles'])==4 and d['arrivalTime']=='12:52' and d['vehicles'][1]['groups'][0]['destination']=='Rodoviária Novo Rio')
    import base64; open('/tmp/fmt_arte.png','wb').write(base64.b64decode(pg.evaluate("VOPSDesembarquePreview.blob.arrayBuffer().then(b=>btoa(Array.from(new Uint8Array(b),x=>String.fromCharCode(x)).join('')))")))
    ok('texto colado continua igual',pg.evaluate('window.RP')==T1)
    pg.evaluate("t=>{rpManualOff();S.rpManualTx=t;save();md();rpManualUse()}",SEM); ok('sem logística muda a resposta para Não',pg.evaluate('S.desModec')=='nao' and pg.evaluate('S.rpManualTx')==SEM)
    pg.evaluate('gerarImagemDesembarque()'); pg.wait_for_selector('#vops-disemb-image-preview'); ok('e gera a arte do Não',pg.evaluate('vopsVisualBase().data.noDisembark')is True)
    pg.evaluate("t=>{S.free=1;S.desModec=undefined;S.rpManualTx=t;S.rpManualActive=1;S.vopsVisualEdit=null}",SEM); ok('modo livre: também gera a arte do Não',pg.evaluate('(()=>{const b=vopsVisualBase();return b.ok&&b.data.noDisembark})()')is True)
    ok('sem rolagem lateral',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')); ok('Sem erros de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
