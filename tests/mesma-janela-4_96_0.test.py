"""V-Ops aberto pelo ícone no Firefox: a Petrobras abre na própria janela e "Voltar" traz o V-Ops original. O Teams abre sempre à parte: na mesma janela, o Salvar caía em página em branco. Nos outros casos, continuam em outra aba.
Imita o Firefox e o ícone no Chromium; não substitui o tablet. Uso: python3 tests/mesma-janela-4_96_0.test.py <pasta-do-app>"""
import sys,os,json,datetime,mimetypes
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); BASE='https://frostyvex.github.io/v-ops/'
D=datetime.date.today().strftime('%d/%m/%Y'); ler=lambda f:open(f'{ROOT}/assistant/{f}',encoding='utf8').read(); AS,PT=ler('vops-assistant.user.js'),ler('vops-painel-petrobras.user.js')
GM="window.L={};window.GM={getValue:async(k,d)=>{const v=await gmGet_(k);return v==null?d:JSON.parse(v)},setValue:async(k,v)=>gmSet_(k,JSON.stringify(v)),deleteValue:async k=>gmDel_(k),closeTab:async()=>gmSet_('fechou','1')};"
tr=lambda n,d:'<tr>'+''.join(f'<td data-header="{k}">{v}</td>' for k,v in zip(['Horário','Aeroporto','Destino','Voo','Cia Aérea','Mod. Aeronave','Status'],[f'{D} 23:10:00','JACAREPAGUÁ - AGUP',d,n,'LIDER','S-92A','Previsto']))+'</tr>'
PAINEL='<!doctype html><meta charset=utf8><button class="btn btn-takeoff-land-primary">Partidas</button><p>Última informação de voos recebidos em: '+D+' 09:10:12</p><table>'+tr('900000001','FPAR')+tr('900000004','FPCR')+'</table>'
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const voo={m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV',nmod:'AW139'},ida:[],ret:[],man:{ci:'',troca:'2 x 2',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},desModec:'sim',pouso:'10:20',cars:[],fin:0,ok:true,tab:'md'};
 localStorage.setItem('loc6t','d');localStorage.setItem('loc6_a',JSON.stringify(voo));localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
LIMPA="()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated')}"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='modec.sharepoint.com': return r.fulfill(content_type='text/html',body='<!doctype html><title>Novo item</title><input aria-label="Desembarque">')
  if u.hostname=='transporteaereo.petrobras.com.br': return r.fulfill(content_type='text/html; charset=utf-8',body=PAINEL)
  f=ROOT+'/'+(unquote(u.path).removeprefix('/v-ops/') or 'index.html')
  if u.hostname=='frostyvex.github.io' and os.path.isfile(f): return r.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'text/javascript')
  r.abort()
with sync_playwright() as pw:
  b=pw.chromium.launch()
  for nome,icone in (('ícone',True),('navegador',False)):
    gm={}; c=b.new_context(viewport={'width':800,'height':1200},has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (Android 15; Tablet; rv:147.0) Gecko/147.0 Firefox/147.0'); c.route('**/*',serve); c.set_default_timeout(8000)
    c.expose_function('gmGet_',lambda k:gm.get(k)); c.expose_function('gmSet_',lambda k,v:gm.__setitem__(k,v)); c.expose_function('gmDel_',lambda k:gm.pop(k,None) and None)
    if icone: c.add_init_script("{const m=window.matchMedia.bind(window);window.matchMedia=q=>/standalone/.test(q)?{matches:true,media:q,addEventListener(){},addListener(){}}:m(q)}")
    p=c.new_page(); p.on('pageerror',lambda e:errs.append(str(e)))
    def app():
      p.wait_for_load_state(); p.wait_for_timeout(500); p.evaluate(LIMPA); p.evaluate(GM+AS); p.evaluate(PT); p.wait_for_timeout(300)
    p.goto(BASE+'index.html'); p.evaluate(SEED); p.goto(BASE+'index.html'); app()
    p.evaluate("abrirVoo('a')"); p.evaluate("S.tab='md';save();app();VDrops.open()"); p.click('#vd-send'); p.wait_for_selector('#vd-form-link')
    if not icone:
      with c.expect_page() as n: p.click('#vd-form-link')
      ok('[navegador] o Teams continua em outra aba','sharepoint' in n.value.url); n.value.close(); p.click('#vd-close'); p.evaluate("nav('dash')")
      with c.expect_page() as n: p.locator('[data-vod=ptabre]').first.click()
      ok('[navegador] a Petrobras continua em outra aba','petrobras' in n.value.url and gm.get('vops-mesma-janela')=='0',gm.get('vops-mesma-janela')); c.close(); continue
    with c.expect_page() as n: p.click('#vd-form-link')
    ok('[ícone] o Teams abre à parte, para o Salvar funcionar','sharepoint' in n.value.url and p.url.endswith('#a'),p.url)
    t=n.value; t.wait_for_load_state(); t.evaluate(GM+AS); t.click('#vops-assistant-beta-host #back'); t.wait_for_selector('#vops-drops-salvo >> text=Toque no X lá em cima'); t.wait_for_timeout(1000)
    ok('[ícone] voltar do Teams manda tocar no X e não abre um segundo V-Ops','sharepoint' in t.url and len(c.pages)==2,t.url); t.screenshot(path='/tmp/salvo_x.png')
    a=json.loads(gm['vops-assistant-live-payload-v1']); gm['vops-assistant-live-pending-v1']=json.dumps({'atendimentoId':'a','at':a['createdAt'],'withX':True,'label':'MV27'}); t.reload(); t.evaluate(GM+AS)
    t.click('#vops-drops-salvo >> text=Sim, foi salvo'); t.wait_for_selector('#vops-drops-salvo >> text=✓ Formulário salvo'); ok('[ícone] depois de salvar, também manda tocar no X','Toque no X' in t.inner_text('#vops-drops-salvo .caixa') and not t.query_selector('#vops-drops-salvo >> text=Voltar ao V-OPS')); t.close(); p.click('#vd-close')
    p.evaluate("location.hash=''"); p.wait_for_timeout(200); p.evaluate("nav('dash')"); p.locator('[data-vod=ptabre]').first.click(); p.wait_for_url('**/transporteaereo.petrobras.com.br/**')
    ok('[ícone] a Petrobras abre na mesma janela',len(c.pages)==1); p.evaluate(GM+PT); p.click('#vops-painel-botao > button'); p.wait_for_selector('text=2 voos prontos'); ok('[ícone] o painel diz para voltar',True)
    p.get_by_role('button',name='Voltar ao V-OPS').click(); p.wait_for_url(BASE+'**'); app()
    p.wait_for_function("document.querySelectorAll('#vod .fl').length>=2"); ok('[ícone] volta no Dashboard, com os voos recebidos e sem fechar a janela','fechou' not in gm and len(c.pages)==1)
    c.close()
  # script velho, que não confirma a mesma janela: abre à parte, como antes
  c=b.new_context(service_workers='block',user_agent='Mozilla/5.0 (Android 15; Tablet; rv:147.0) Gecko/147.0 Firefox/147.0'); c.route('**/*',serve); c.add_init_script("{const m=window.matchMedia.bind(window);window.matchMedia=q=>/standalone/.test(q)?{matches:true,media:q,addEventListener(){},addListener(){}}:m(q)}")
  p=c.new_page(); p.goto(BASE+'index.html'); p.wait_for_timeout(500); p.evaluate(LIMPA); p.evaluate("document.getElementById('vops-painel-ptbr').setAttribute('data-script','1.3.1');nav('dash')")
  with c.expect_page() as n: p.locator('[data-vod=ptabre]').first.click()
  ok('script da Petrobras antigo: abre em outra aba','petrobras' in n.value.url)
  ok('Sem erros de JavaScript',not errs,errs); b.close()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
