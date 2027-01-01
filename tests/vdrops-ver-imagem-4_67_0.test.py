"""Ver a imagem do desembarque no V-Drops e no painel do formulário (4.67.0), com o Assistant de verdade e um formulário falso.
Uso: python3 tests/vdrops-ver-imagem-4_67_0.test.py <pasta-do-app>   Capturas em /tmp/verimg_*.png"""
import sys,os,mimetypes
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); APP='https://frostyvex.github.io/v-ops/index.html'
FORM='https://modec.sharepoint.com/teams/TT-Jacarepagu-MV27/Lists/Status%20de%20Voos/NewForm.aspx'
US=open(ROOT+'/assistant/vops-assistant.user.js',encoding='utf8').read()
GM="window.GM={getValue:async(k,d)=>{const v=await gmGet_(k);return v==null?d:JSON.parse(v)},setValue:async(k,v)=>gmSet_(k,JSON.stringify(v)),deleteValue:async k=>gmDel_(k)};"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const g=(d,...n)=>n.map(x=>({n:x,d,s:0})),voo={m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV',nmod:'AW139'},ida:[],ret:[],man:{ci:'',troca:'2 x 2',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},desModec:'sim',pouso:'10:20',
 cars:[{n:'115',p:g('Aeroporto Galeão - GIG','Jinx de Zaun','Yennefer de Vengerberg')},{n:'146',p:g('Rodoviária Novo Rio','Levi Ackerman','Satoru Gojo')}],fin:0,ok:true,tab:'md'};
 localStorage.setItem('loc6t','d');localStorage.setItem('loc6_a',JSON.stringify(voo));localStorage.setItem('loc6_b',JSON.stringify({...voo,m:{...voo.m,atend:'502'}}));
 localStorage.setItem('loc6i',JSON.stringify(['a','b'].map(id=>({id,t:'MV27',d:'',a:'',h:'',f:0,z:0}))))}"""
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='modec.sharepoint.com': return r.fulfill(content_type='text/html',headers={'content-security-policy':"img-src 'self'"},body='<!doctype html><title>Novo item</title><h1>Novo item</h1><label>Desembarque<input aria-label="Desembarque"></label><p>Anexos</p><input type="file" id="anexo" multiple>')
  f=ROOT+unquote(u.path).replace('/v-ops','',1)
  if u.hostname=='frostyvex.github.io' and os.path.isfile(f): return r.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'text/javascript')
  r.abort()
def app(pg,voo='a'):
  pg.goto(APP); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(GM+US); pg.evaluate(f"abrirVoo('{voo}')"); pg.evaluate("S.tab='md';save();app()"); pg.wait_for_timeout(200)
def foto_cheia(pg,sel): return pg.evaluate("""s=>{const q=document.getElementById('vops-assistant-beta-host').shadowRoot.querySelector(s);if(!q)return 0;const d=q.getContext('2d').getImageData(0,0,q.width,q.height).data,c=new Set();for(let i=0;i<d.length;i+=4004)c.add(d[i]+','+d[i+1]+','+d[i+2]);return c.size}""",sel)
with sync_playwright() as pw:
  b=pw.chromium.launch()
  for nome,W,H in [('pc',1100,900),('celular',390,844)]:
    gm={}; c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2,service_workers='block',permissions=['clipboard-read','clipboard-write']); c.route('**/*',serve)
    c.expose_function('gmGet_',lambda k:gm.get(k)); c.expose_function('gmSet_',lambda k,v:gm.__setitem__(k,v)); c.expose_function('gmDel_',lambda k:gm.pop(k,None) and None)
    pg=c.new_page(); pg.set_default_timeout(8000); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(APP); pg.evaluate(SEED); app(pg)
    pg.evaluate("VDrops.open()"); pg.wait_for_function("document.getElementById('vd-img-resumo').textContent==='nenhuma'")
    ok(f'[{nome}] sem imagem, diz que não há nenhuma','Nenhuma imagem' in pg.inner_text('#vd-img-ver')); pg.click('#vd-close')
    pg.evaluate("gerarImagemDesembarque()"); pg.wait_for_selector('#vops-disemb-image-preview'); pg.click('text=Enviar imagem ao V-Drops'); pg.wait_for_selector('text=✓ No V-Drops às')
    app(pg); pg.evaluate("VDrops.open()"); pg.wait_for_selector('#vd-img-ver img')
    igual=pg.evaluate("async()=>{const a=await(await fetch(document.querySelector('#vd-img-ver img').src)).arrayBuffer(),b=await window.VOPSDesembarquePreview?.blob?.arrayBuffer();return !b||a.byteLength===b.byteLength}") 
    ok(f'[{nome}] depois de recarregar, mostra a imagem guardada',igual and 'recebida às' in pg.inner_text('#vd-img-resumo') and pg.evaluate("document.querySelector('#vd-img-ver img').naturalWidth")>600)
    ok(f'[{nome}] sem rolagem lateral',pg.evaluate("(e=>e.scrollWidth<=e.clientWidth+1)(document.querySelector('#v-drops-modal section'))")); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/verimg_{nome}_1vdrops.png')
    pg.click('[data-vd-zoom]'); pg.wait_for_selector('#v-drops-zoom img'); r=pg.evaluate("(r=>[r.width,r.height,r.right,r.bottom])(document.querySelector('#v-drops-zoom img').getBoundingClientRect())")
    ok(f'[{nome}] ampliada cabe na tela',r[2]<=W+1 and r[3]<=H+1,r); pg.screenshot(path=f'/tmp/verimg_{nome}_2ampliada.png')
    pg.click('#v-drops-zoom img'); ok(f'[{nome}] outro toque mostra em tamanho real',pg.evaluate("document.querySelector('#v-drops-zoom img').getBoundingClientRect().width")>600)
    pg.click('#v-drops-zoom [data-z=fim]'); ok(f'[{nome}] fechar volta ao V-Drops',not pg.query_selector('#v-drops-zoom') and pg.query_selector('#v-drops-modal'))
    pg.select_option('#vd-dest','nao'); ok(f'[{nome}] sem desembarque, o bloco some',not pg.is_visible('#vd-imgbox')); pg.select_option('#vd-dest','desembarque')
    pg.click('#vd-send'); pg.wait_for_selector('#vd-form-link')
    p2=c.new_page(); p2.set_default_timeout(8000); p2.on('pageerror',lambda e:errs.append(str(e))); p2.goto(FORM); p2.evaluate(GM+US)
    H_='#vops-assistant-beta-host '; p2.wait_for_selector(H_+'.shot canvas')
    ok(f'[{nome}] painel do formulário mostra a imagem antes de anexar','Ainda não foi anexada' in p2.inner_text(H_+'#shot') and foto_cheia(p2,'.shot canvas')>3)
    p2.locator(H_+'#shot').scroll_into_view_if_needed(); p2.screenshot(path=f'/tmp/verimg_{nome}_3antes.png')
    R="document.getElementById('vops-assistant-beta-host').shadowRoot.getElementById('%s')"; pronto=lambda:p2.wait_for_function("/^Campos preenchidos/.test("+R%'fill-result'+".textContent)&&!"+R%'fill'+".disabled")
    ok(f'[{nome}] um botão só: o de anexar fica escondido',not p2.is_visible(H_+'#attach-vdrops-image') and p2.inner_text(H_+'#fill')=='Preencher campos e anexar imagem')
    p2.set_default_timeout(40000); p2.click(H_+'#fill'); p2.wait_for_selector(H_+'.shot.ok'); pronto()
    ok(f'[{nome}] um toque preenche e anexa','✓ Imagem anexada.' in p2.inner_text(H_+'#fill-result') and p2.input_value('[aria-label=Desembarque]').startswith('Anexado'),p2.inner_text(H_+'#fill-result'))
    p2.locator(H_+'#fill').scroll_into_view_if_needed(); p2.screenshot(path=f'/tmp/verimg_{nome}_umtoque.png')
    p2.click(H_+'#fill'); p2.wait_for_timeout(200); pronto(); ok(f'[{nome}] tocar de novo não põe outro anexo','já está no formulário' in p2.inner_text(H_+'#fill-result') and p2.evaluate("document.getElementById('anexo').files.length")==1)
    ok(f'[{nome}] depois de anexar, mostra a que entrou no formulário','entrou no formulário' in p2.inner_text(H_+'#shot') and p2.evaluate("document.getElementById('anexo').files.length")==1 and foto_cheia(p2,'.shot canvas')>3)
    p2.evaluate("window.dispatchEvent(new Event('focus'))"); p2.wait_for_timeout(300)
    ok(f'[{nome}] voltar à aba não apaga a imagem mostrada',p2.query_selector(H_+'.shot.ok canvas')); p2.screenshot(path=f'/tmp/verimg_{nome}_4anexada.png')
    p2.click(H_+'.shot-open'); ok(f'[{nome}] painel também amplia',foto_cheia(p2,'.zoom canvas')>3); p2.screenshot(path=f'/tmp/verimg_{nome}_5ampliada.png'); p2.click(H_+'#zoom-close')
    pg.click('#vd-close'); pg.evaluate("VDrops.open()"); pg.wait_for_selector('#vd-img-resumo:has-text("anexada às")')
    ok(f'[{nome}] o V-Drops diz que já foi anexada e ainda mostra',pg.query_selector('#vd-img-ver img')); pg.click('#vd-close')
    pg.evaluate("enviarImagemDesembarqueVDrops()"); pg.wait_for_function("1"); pg.wait_for_timeout(600)
    p2.evaluate("window.dispatchEvent(new Event('focus'))"); p2.wait_for_selector(H_+'.shot:not(.ok) canvas'); ok(f'[{nome}] imagem nova aparece no painel já aberto',True)
    ok(f'[{nome}] imagem nova depois de preencher traz o botão de anexar',p2.is_visible(H_+'#attach-vdrops-image'))
    p2.click(H_+'#fill'); p2.wait_for_timeout(200); pronto(); ok(f'[{nome}] com anexo no formulário, avisa em vez de duplicar','já tem um anexo' in p2.inner_text(H_+'#fill-result') and p2.is_visible(H_+'#attach-vdrops-image'))
    p2.evaluate("document.getElementById('anexo').value=''"); p2.click(H_+'#attach-vdrops-image'); p2.wait_for_selector(H_+'.shot.ok'); ok(f'[{nome}] o botão de reserva anexa',p2.evaluate("document.getElementById('anexo').files.length")==1)
    p2.evaluate("document.getElementById('anexo').value=''"); p2.click(H_+'#fill'); p2.wait_for_timeout(200); pronto(); ok(f'[{nome}] sem imagem, preenche e avisa','nenhuma recebida' in p2.inner_text(H_+'#fill-result'))
    app(pg,'b'); pg.evaluate("VDrops.open()"); pg.wait_for_function("document.getElementById('vd-img-resumo').textContent==='nenhuma'")
    ok(f'[{nome}] não mostra a imagem de outro voo',not pg.query_selector('#vd-img-ver img'))
    pg.evaluate("async()=>{const c=document.createElement('canvas');c.width=300;c.height=200;c.getContext('2d').fillRect(0,0,150,200);await navigator.clipboard.write([new ClipboardItem({'image/png':await new Promise(r=>c.toBlob(r))})])}")
    pg.click('#vd-paste-open'); pg.click('#vd-paste-read'); pg.wait_for_selector('#vd-paste-zone img'); pg.screenshot(path=f'/tmp/verimg_{nome}_6colada.png')
    ok(f'[{nome}] a imagem colada aparece na hora',pg.evaluate("document.querySelector('#vd-img-ver img').naturalWidth")==300)
    c.close()
  ok('Sem erros de JavaScript',not errs,errs); b.close()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
