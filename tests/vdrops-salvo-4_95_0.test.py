"""Depois de preencher e anexar, o V-Drops pergunta se o formulário foi salvo; com "sim", limpa os dados e o V-OPS marca dia e hora no voo.
Script de verdade, formulário falso com botão Salvar que troca de página, como o do Teams.
Uso: python3 tests/vdrops-salvo-4_95_0.test.py <pasta-do-app>   Capturas em /tmp/salvo_*.png"""
import sys,os,re,mimetypes,json
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); APP='https://frostyvex.github.io/v-ops/index.html'
LISTA='https://modec.sharepoint.com/teams/TT-Jacarepagu-MV27/Lists/Status%20de%20Voos/'; FORM=LISTA+'NewForm.aspx'
US=open(ROOT+'/assistant/vops-assistant.user.js',encoding='utf8').read()
GM="window.GM={getValue:async(k,d)=>{const v=await gmGet_(k);return v==null?d:JSON.parse(v)},setValue:async(k,v)=>gmSet_(k,JSON.stringify(v)),deleteValue:async k=>gmDel_(k)};"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const voo={m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV',nmod:'AW139'},ida:[],ret:[],man:{ci:'',troca:'2 x 2',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},desModec:'sim',pouso:'10:20',cars:[],fin:0,ok:true,tab:'md'};
 localStorage.setItem('loc6t','d');for(const [id,x] of [['a',{}],['b',{atend:'502'}],['c',{atend:'503',unit:'P-70'}]])localStorage.setItem('loc6_'+id,JSON.stringify({...voo,m:{...voo.m,...x}}));
 localStorage.setItem('loc6i',JSON.stringify(['a','b','c'].map(id=>({id,t:'MV27',d:'',a:'',h:'',f:0,z:0}))))}"""
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
TXT=['Preposto Responsável 1','Data e Horário do Voo','Horário Decolagem','Horário Pouso','Aeronave','Nº Atendimento do Voo','Cia Aérea','Tipo de Aeronave e Modelo','Troca de Passageiros','Descrição do Malote','Descrição do No Show','Descrição do Material','Desembarque','Observações']
SEL=['Tipo do Voo','Malote?','No Show?','Material?','Voo Transferido?']
PAGINA='<!doctype html><title>Novo item</title><body style="font:16px system-ui"><button onclick="location.href=\'AllItems.aspx\'">Salvar</button><h1>Novo item</h1>'+''.join(f'<p><input aria-label="{t}"></p>' for t in TXT)+''.join(f'<p><select aria-label="{t}"><option></option>'+''.join(f'<option>{o}</option>' for o in ['Regular','Fretado','Sim','Não'])+'</select></p>' for t in SEL)+'<input type="file" id="anexo" multiple><script>const q=document.querySelector("input");q.oninput=()=>{const o=document.createElement("div");o.setAttribute("role","option");o.textContent=q.value;o.onclick=()=>o.remove();q.after(o)}</script>'
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='modec.sharepoint.com': return r.fulfill(content_type='text/html; charset=utf-8',body=PAGINA if 'NewForm' in u.path else '<!doctype html><title>Status de Voos</title><h1>Status de Voos</h1>')
  f=ROOT+unquote(u.path).replace('/v-ops/','/',1)
  if f.endswith('/'): f+='index.html'
  if u.hostname=='frostyvex.github.io' and os.path.isfile(f): return r.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'text/javascript')
  r.abort()
Q='#vops-drops-salvo '; H='#vops-assistant-beta-host '; HORA=r'✓ Formulário salvo em \d\d/\d\d às \d\d:\d\d'
with sync_playwright() as pw:
  b=pw.chromium.launch()
  for nome,W,Alt in [('pc',1280,800),('tablet',936,1400),('celular',390,700)]:
    gm={}; c=b.new_context(viewport={'width':W,'height':Alt},device_scale_factor=2,service_workers='block'); c.route('**/*',serve)
    c.expose_function('gmGet_',lambda k:gm.get(k)); c.expose_function('gmSet_',lambda k,v:gm.__setitem__(k,v)); c.expose_function('gmDel_',lambda k:gm.pop(k,None) and None)
    def nova(u):
      p=c.new_page(); p.set_default_timeout(9000); p.on('pageerror',lambda e:errs.append(str(e))); p.goto(u); p.evaluate(GM+US); return p
    def voo(v): pg.evaluate(f"abrirVoo('{v}')"); pg.wait_for_timeout(200)
    def manda(v,imagem=True):
      voo(v); pg.evaluate("VDrops.open()")
      if imagem: pg.evaluate("async()=>{const k=document.createElement('canvas');k.width=300;k.height=200;k.getContext('2d').fillRect(0,0,150,200);await VDrops.sendImage(await new Promise(r=>k.toBlob(r)),'x.png')}")
      pg.click('#vd-send'); pg.wait_for_selector('#vd-form-link'); pg.click('#vd-close')
    chaves=lambda: sorted(k.replace('vops-assistant-live-','').replace('-v1','') for k in gm if 'live' in k and 'done' not in k and json.loads(gm[k]))
    pg=nova(APP); pg.evaluate(SEED); pg.goto(APP); pg.wait_for_timeout(400); pg.evaluate(G); pg.evaluate(GM+US)
    voo('a'); ok(f'[{nome}] antes: voo mostra que não foi salvo','○ Formulário não salvo' in pg.inner_text('#vd-selo'))
    voo('c'); ok(f'[{nome}] unidade sem formulário não mostra nada',pg.inner_text('#vd-selo')=='',pg.inner_text('#vd-selo'))
    manda('a'); p=nova(FORM); p.wait_for_selector(H+'#fill'); p.wait_for_timeout(1500)
    ok(f'[{nome}] não pergunta antes de preencher',not p.query_selector('#vops-drops-salvo'))
    r=p.locator(H+'#back').bounding_box(); ok(f'[{nome}] botão Voltar ao V-OPS sempre no painel',r and r['x']+r['width']<=W,r); p.screenshot(path=f'/tmp/salvo_{nome}_0painel.png')
    p.click(H+'#fill'); p.wait_for_function("document.querySelector('#vops-assistant-beta-host').shadowRoot.getElementById('fill-result').textContent.startsWith('Campos preenchidos')"); p.wait_for_timeout(1500)
    ok(f'[{nome}] espera os 3 segundos',not p.query_selector('#vops-drops-salvo')); p.wait_for_selector(Q+'>> text=foi salvo corretamente?')
    ok(f'[{nome}] anexou a imagem e recolheu o painel',p.evaluate("document.getElementById('anexo').files.length")==1 and not p.is_visible(H+'.panel'),p.inner_text(H+'#fill-result'))
    p.screenshot(path=f'/tmp/salvo_{nome}_1pergunta.png')
    p.click(Q+'>> text=Não'); ok(f'[{nome}] "não" guarda tudo','payload' in chaves() and 'Ainda não foi salvo' in p.inner_text(Q+'.caixa'),chaves()); p.click(Q+'>> text=Fechar')
    p.click('text=Salvar'); p.wait_for_url('**/AllItems.aspx'); p.evaluate(GM+US); p.wait_for_selector(Q+'>> text=foi salvo corretamente?'); ok(f'[{nome}] pergunta também na página que abre depois do Salvar',True)
    p.wait_for_timeout(4500); ok(f'[{nome}] sem o aviso de página não reconhecida',not p.query_selector('#vops-assistant-aviso'))
    p.click(Q+'>> text=Sim, foi salvo'); p.wait_for_selector(Q+'>> text=✓ Formulário salvo'); ok(f'[{nome}] "sim" limpa os dados do voo',chaves()==['saved'],chaves()); p.screenshot(path=f'/tmp/salvo_{nome}_2salvo.png')
    voo('b'); p.evaluate("window.close=()=>{}"); p.click(Q+'>> text=Voltar ao V-OPS'); p.wait_for_url('**/v-ops/#a'); ok(f'[{nome}] Voltar abre o V-OPS no voo',True); p.close()
    pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_function("JSON.parse(localStorage.getItem('loc6_a')).vdS?.at>0"); pg.wait_for_timeout(200)
    ok(f'[{nome}] marca o voo certo, não o que está aberto','não salvo' in pg.inner_text('#vd-selo') and not chaves(),(pg.inner_text('#vd-selo'),chaves()))
    voo('a'); ok(f'[{nome}] o voo mostra dia e hora',re.search(HORA,pg.inner_text('#vd-selo')),pg.inner_text('#vd-selo')); ok(f'[{nome}] sem rolagem lateral',pg.evaluate("document.documentElement.scrollWidth<=innerWidth")); pg.wait_for_timeout(2600); pg.screenshot(path=f'/tmp/salvo_{nome}_3voo.png')
    pg.evaluate("VDrops.open()"); ok(f'[{nome}] V-Drops avisa que já foi salvo',re.search(HORA,pg.inner_text('#vd-salvo'))); pg.screenshot(path=f'/tmp/salvo_{nome}_4vdrops.png')
    pg.click('#vd-nao-salvo'); pg.click('#vd-close'); ok(f'[{nome}] dá para desmarcar','não salvo' in pg.inner_text('#vd-selo'))
    if nome=='celular':
      manda('b',False); p=nova(FORM); p.click(H+'#fill'); p.wait_for_function("document.querySelector('#vops-assistant-beta-host').shadowRoot.getElementById('fill-result').textContent.startsWith('Campos preenchidos')"); p.wait_for_timeout(3600)
      ok('sem a imagem que falta, não pergunta sozinho',not p.query_selector('#vops-drops-salvo') and p.is_visible(H+'.panel'))
      p.evaluate("document.querySelector('button').onclick=null"); p.evaluate("[...document.querySelectorAll('button')].find(x=>x.textContent==='Salvar').click()"); p.wait_for_selector(Q+'>> text=foi salvo corretamente?'); a=p.locator(H+'.panel').bounding_box(); q=p.locator(Q+'.caixa').bounding_box()
      ok('com o painel aberto, a pergunta não cobre o painel',a['y']>=0 and a['y']+a['height']<=q['y'],(a,q)); p.screenshot(path='/tmp/salvo_celular_5juntos.png')
      manda('a'); p.click(Q+'>> text=Sim, foi salvo'); p.wait_for_selector(Q+'>> text=✓ Formulário salvo'); ok('não apaga os dados de outro voo já enviados',json.loads(gm['vops-assistant-live-payload-v1'])['meta']['atendimentoId']=='a' and 'image' in chaves(),chaves()); p.close()
    c.close()
  ok('Sem erros de JavaScript',not errs,errs); b.close()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
