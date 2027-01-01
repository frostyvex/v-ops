"""V-OPS 4.80.0: pendências no sininho, com botão que leva ao lugar certo. Scripts do navegador e versões publicadas simulados.
Uso: python3 tests/pendencias-4_80_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8990'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
SCR="""const _f=()=>{let b=document.getElementById('vops-assistant-bridge-v1');if(!b){b=document.createElement('div');b.id='vops-assistant-bridge-v1';b.hidden=true;document.documentElement.appendChild(b)}b.setAttribute('data-vops-userscript-ready',JSON.stringify({version:'0.3.10'}));const p=document.getElementById('vops-painel-ptbr');if(p)p.setAttribute('data-script','1.0.0')};document.addEventListener('DOMContentLoaded',_f)"""
VOO="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),F={m:{date:p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear(),etd:p(d.getHours())+':'+p(d.getMinutes()),unit:'MV30',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'GERALT DE RIVIA',e:'Modec'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'st'};localStorage.setItem('loc6_a',JSON.stringify(F));localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'a',d:'',a:'',h:'',f:0,z:0}]));AG21.tick(0)}"""
LIMPA="()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated');document.documentElement.removeAttribute('data-vops-gate')}"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H,cel in (('1-celular',390,844,True),('2-computador',1366,860,False)):
      cx=b.new_context(viewport={'width':W,'height':H},service_workers='block',device_scale_factor=2 if FOTOS else 1,has_touch=cel,is_mobile=cel); cx.add_init_script(SCR)
      velho=[True]
      cx.route('**/versao.js?confere=1',lambda r:r.fulfill(body="self.VOPS_VERSAO='%s';"%('9.0.0' if velho[0] else '0.0.1'),content_type='text/javascript'))
      p=cx.new_page(); p.on('pageerror',lambda e:errs.append(str(e))); p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(900); p.evaluate(LIMPA); p.evaluate("nav('inicio');VOPSPendencias.confere()"); p.wait_for_timeout(300)
      ok(nome+': o número do sininho conta as 3 pendências',p.inner_text('#vbelln')=='3',p.evaluate("JSON.stringify(VOPSPendencias.lista())"))
      p.evaluate(VOO); ok(nome+': e soma o aviso do voo',p.inner_text('#vbelln')=='4',p.inner_text('#vbelln'))
      p.click('#vbell'); p.wait_for_timeout(400); t=p.inner_text('#vsheet')
      ok(nome+': mostra o que arrumar e os voos',all(x in t for x in('Tem versão nova do V-OPS','V-OPS Assistant desatualizado','Botão da Petrobras desatualizado','Para arrumar','Seus voos','MV30')),t)
      ok(nome+': sem rolagem lateral',p.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#vsheet .ag-row')].every(r=>r.scrollWidth<=r.clientWidth+1)"))
      if FOTOS: p.wait_for_timeout(4500); p.screenshot(path=f'{FOTOS}/{nome}.png')
      p.evaluate("()=>{window.ab=[];window.open=(...a)=>{ab.push(a[0])}}")
      p.locator('.pd',has_text='Assistant').locator('.ag-go').click(); p.wait_for_timeout(200)
      ok(nome+': Atualizar abre o script do Assistant',p.evaluate("ab.length==1&&ab[0].endsWith('/assistant/vops-assistant.user.js')"))
      ok(nome+': depois oferece recarregar','Já atualizei' in p.locator('.pd',has_text='Assistant').inner_text())
      p.locator('.pd',has_text='Petrobras').locator('.ag-x').click(); p.wait_for_timeout(200)
      ok(nome+': X esconde só aquela',p.locator('#vsheet .pd').count()==2 and p.inner_text('#vbelln')=='3')
      p.evaluate("AG21.dispensarTodas()"); ok(nome+': limpar os voos não apaga as pendências',p.locator('#vsheet .pd').count()==2)
      p.evaluate("syncTxt='⚠️ Chave da equipe incorreta.';VOPSPendencias.confere()"); p.locator('.pd',has_text='Senha da planilha').locator('.ag-go').click(); p.wait_for_timeout(1200)
      ok(nome+': o botão da senha abre Configurações no cartão certo',p.evaluate("(()=>{const e=document.getElementById('sy');if(!e||!document.getElementById('vsheet').hidden)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.top<innerHeight})()"))
      velho[0]=False; p.evaluate("window.vopsRecarregar=()=>{window.rec=1};AG21.openBell()"); p.locator('.pd',has_text='versão nova').locator('.ag-go').click(); ok(nome+': versão nova recarrega o app',p.evaluate('window.rec')==1)
      p.evaluate("sessionStorage.clear()"); p.reload(); p.wait_for_timeout(900); p.evaluate(LIMPA); p.evaluate('VOPSPendencias.confere()'); ok(nome+': ao recarregar na última versão, o aviso some e o escondido não volta',[x['id'][:3] for x in p.evaluate('VOPSPendencias.lista()')]==['ast'],p.evaluate('VOPSPendencias.lista()'))
      p.wait_for_timeout(3500); p.evaluate("()=>{localStorage.removeItem('vops_pend_dito');localStorage.removeItem('vops_pend_fora');toast('Mensagem de outra parte');VOPSPendencias.confere()}"); p.wait_for_timeout(300)
      ok(nome+': não cobre a mensagem que está na tela',p.inner_text('#toast')=='Mensagem de outra parte',p.inner_text('#toast'))
      p.wait_for_timeout(4500); ok(nome+': e fala depois que ela sai','Toque no sininho' in p.inner_text('#toast'),p.inner_text('#toast'))
      cx.close()
    ok('sem erros de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
f=res.count(False); print(f'\nAprovados: {len(res)-f} · Falhas: {f}'); sys.exit(1 if f else 0)
