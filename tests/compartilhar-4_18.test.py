"""Testes da versão 4.18.0: todo botão que mandava texto pelo WhatsApp agora é "Compartilhar" e abre a folha de compartilhamento do aparelho (navigator.share).
Uso: python3 tests/compartilhar-4_18.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8900'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação',t:'21988887777'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
  cars:[{n:'1',p:[{n:'Luan Silva',d:'Aerojac',s:0}]}],
  lo:{nome:'Teste',txt:'',rows:[{n:'Ana Souza',t:'21 98888-7777',d:'Rodoviária'}],emp:'Modec',un:'Santos',pf:'PR-OOV',mot:'Joao Motorista',mt:'(21 999999999)',vei:'ABC1D23 Van',g:0},
  fin:0,ok:true,tab:'st'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'501',h:'07:30',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
BTN="t=>[...document.querySelectorAll('#v button')].filter(b=>b.textContent.trim()===t).length"
SHARE_OK="window.__sh=[];navigator.share=function(o){window.__sh.push(o);return Promise.resolve()};0"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':900})
    ctx.grant_permissions(['clipboard-read','clipboard-write'])
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(700); pg.evaluate(G); errs.clear()
    pg.evaluate("tab('st')"); pg.wait_for_timeout(300); pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    # (a)
    pg.evaluate(SHARE_OK)
    ok('Voo começa aberto (não finalizado) nos testes (a)-(d)',pg.evaluate("!S.fin"))
    ok('Status: 3 botões "Compartilhar" (um por bloco)',pg.evaluate("document.querySelectorAll('#out button')&&[...document.querySelectorAll('#out button')].filter(b=>b.textContent.trim()==='Compartilhar').length")==3)
    pg.locator('#out button',has_text='Compartilhar').first.click(); pg.wait_for_timeout(300)
    sh=pg.evaluate("window.__sh"); blk=pg.evaluate("window.B[0]")
    ok('Compartilhar do bloco 1 chama navigator.share com {text: texto do bloco}',len(sh)==1 and sh[0]=={'text':blk},str(sh)[:80])
    # (b) AbortError silencioso
    pg.evaluate("document.getElementById('toast')&&(document.getElementById('toast').textContent='')")
    pg.evaluate("navigator.share=function(){return Promise.reject(new DOMException('cancelado','AbortError'))};0")
    pg.locator('#out button',has_text='Compartilhar').first.click(); pg.wait_for_timeout(400)
    tx=pg.evaluate("(document.getElementById('toast')||{}).textContent||''")
    ok('Cancelar a folha (AbortError): nenhuma mensagem aparece',tx=='' and not errs,repr(tx)+str(errs))
    # (c) sem share
    pg.evaluate("navigator.share=undefined")
    pg.locator('#out button',has_text='Compartilhar').first.click(); pg.wait_for_timeout(500)
    tx=pg.evaluate("(document.getElementById('toast')||{}).textContent||''")
    ok('Sem navigator.share: aparece o aviso "Texto copiado"','Texto copiado' in tx,repr(tx))
    cl=pg.evaluate("navigator.clipboard.readText().catch(()=>null)")
    ok('Sem navigator.share: o texto do bloco foi copiado',cl==blk,repr(cl)[:60])
    # (d) sem botões "WhatsApp"
    def zero():
        return pg.evaluate("[...document.querySelectorAll('#v button')].filter(b=>/whatsapp/i.test(b.textContent)).length")==0
    ok('Status: nenhum <button> "WhatsApp"',zero())
    pg.evaluate("S.tr=1;S.te=S.te||team(S.m.unit);save();tab('st')"); pg.wait_for_timeout(400)
    ok('Voo transferido: botão "Compartilhar" no anúncio e nenhum "WhatsApp"',pg.evaluate(f"({BTN})('Compartilhar')")>=1 and zero())
    pg.evaluate("S.tr=0;save()")
    pg.evaluate("tab('md')"); pg.wait_for_timeout(400)
    ok('Desembarque (relatório gerado): botão "Compartilhar texto" e nenhum "WhatsApp"/"Enviar no WhatsApp"',pg.evaluate("!!window.RP")and pg.evaluate(f"({BTN})('Compartilhar texto')")>=1 and zero() and pg.evaluate(f"({BTN})('Enviar no WhatsApp')")==0)
    pg.evaluate("tab('lo')"); pg.wait_for_timeout(400)
    pg.click('#v button.p:has-text("Gerar mensagens")'); pg.wait_for_timeout(400)
    ok('Locatrans: 3+ botões "Compartilhar" e nenhum "WhatsApp"',pg.evaluate(f"({BTN})('Compartilhar')")>=3 and zero())
    pg.evaluate("tab('ck');S.ck2='ida';ck()"); pg.wait_for_timeout(300)
    ok('Link "WhatsApp" do telefone do passageiro (telLn) continua existindo (wa.me)',pg.evaluate("[...document.querySelectorAll('#v a')].filter(a=>a.textContent.trim()==='WhatsApp'&&a.href.startsWith('https://wa.me/')).length")>=1)
    # (e) voo finalizado
    pg.evaluate(SHARE_OK); pg.evaluate("S.fin=1;save();app();tab('st')"); pg.wait_for_timeout(400)
    ok('Voo finalizado: cadeado 🔒 ativo',pg.evaluate("S.fin")==1 and pg.evaluate("!!document.querySelector('#tabs .lk.on')"))
    pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(400)
    pg.locator('#out button',has_text='Compartilhar').nth(1).click(); pg.wait_for_timeout(300)
    sh=pg.evaluate("window.__sh"); blk=pg.evaluate("window.B[1]")
    ok('Voo finalizado: Compartilhar continua funcionando (bloco 2)',len(sh)==1 and sh[0]=={'text':blk},str(sh)[:80])
    ok('Sem erros de console/JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
