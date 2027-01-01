"""iPhone: o Userscripts só entrega GM.* (com espera) e roda o código com Function(); aqui o script roda do mesmo jeito. Confere a atualização sozinha e as instruções na tela.
Imita o iPhone no Chromium: não substitui o teste no aparelho. Uso: python3 tests/scripts-iphone-4_93_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,os,re,json,mimetypes
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); FOTOS=sys.argv[3] if len(sys.argv)>3 else ''; BASE='https://frostyvex.github.io/v-ops/'
FORM='https://modec.sharepoint.com/teams/TT-Jacarepagu-MV23/Lists/Status%20de%20Voos/NewForm.aspx'
F=('vops-assistant.user.js','vops-painel-petrobras.user.js'); ORIG={f:open(f'{ROOT}/assistant/{f}',encoding='utf8').read() for f in F}; V={f:re.search(r'@version\s+([\d.]+)',ORIG[f])[1] for f in F}
pub=dict(ORIG); cofre={}; res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def serve(r):
  u=urlparse(r.request.url)
  if u.netloc=='modec.sharepoint.com': return r.fulfill(body='<!doctype html><title>Novo item</title>',content_type='text/html')
  p=unquote(u.path).removeprefix('/v-ops/') or 'index.html'; n=os.path.basename(p)
  if n in pub: return r.fulfill(body=pub[n],content_type='application/javascript')
  f=os.path.join(ROOT,p)
  return r.fulfill(body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'text/plain') if os.path.isfile(f) else r.fulfill(status=404,body='')
RODA="""([nome,codigo])=>{const GM={getValue:async(k,d)=>{const v=await gmGet_(nome+k);return v==null?d:JSON.parse(v)},setValue:async(k,v)=>gmSet_(nome+k,JSON.stringify(v)),deleteValue:async k=>gmDel_(nome+k),info:{scriptHandler:'Userscripts'}};
 Function('{GM,GM_info}','(async () => {\\ntry {\\n'+codigo+'\\n} catch (e) { console.error(e) }\\n})();')({GM,GM_info:GM.info})}"""
LIMPA="()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated')}"
with sync_playwright() as pw:
  b=pw.chromium.launch(); UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
  cx=b.new_context(viewport={'width':390,'height':844},user_agent=UA,is_mobile=True,has_touch=True,service_workers='block',device_scale_factor=2 if FOTOS else 1); cx.route('**/*',serve)
  cx.expose_function('gmGet_',lambda k:cofre.get(k)); cx.expose_function('gmSet_',lambda k,v:cofre.__setitem__(k,v)); cx.expose_function('gmDel_',lambda k:cofre.pop(k,None))
  p=cx.new_page(); p.on('pageerror',lambda e:errs.append(str(e)))
  def abre(u,scripts=True):
    p.goto(u); p.wait_for_timeout(700)
    if 'v-ops' in u: p.evaluate(LIMPA)
    if scripts:
      for f in F: p.evaluate(RODA,[f,ORIG[f]])
      p.wait_for_timeout(1200)
  def cartao():
    p.evaluate("nav('cfg')"); p.wait_for_function("!/Conferindo/.test(document.getElementById('ast-st').textContent+document.getElementById('ptb-st').textContent)",timeout=20000); return p.inner_text('#ast-st'),p.inner_text('#ptb-st')
  abre(BASE+'index.html',False); a,c=cartao()
  ok('sem script: explica os passos do iPhone uma vez só',p.locator('[data-ast-ios]').count()==1 and 'ícone ao lado do endereço' in a and 'Tampermonkey' not in a+c,a+c)
  ok('sem rolagem lateral',p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  if FOTOS: p.locator('#cfg-con .cd').first.screenshot(path=FOTOS+'/iphone-instalar.png')
  abre(BASE+'index.html'); a,c=cartao(); ok('instalados: ativos na versão do arquivo',V[F[0]] in a and V[F[1]] in c and 'sozinho' in a and 'sozinho' in c,a+c)
  for f,n in zip(F,('0.9.1','1.9.1')): pub[f]=ORIG[f].replace(V[f],n)
  abre(BASE+'index.html'); a,c=cartao(); ok('saiu versão nova: os dois se atualizam sozinhos','0.9.1' in a and '1.9.1' in c and 'última versão' in a,a+c)
  abre(FORM); ok('o formulário do Teams roda a nova','V-OPS 0.9.1' in p.evaluate("[...document.querySelectorAll('*')].map(e=>e.shadowRoot?e.shadowRoot.textContent:'').join(' ')"))
  p.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})"); abre(BASE+'index.html',False); a,c=cartao(); ok('pelo ícone da tela de início: manda abrir no Safari','pelo Safari' in a and 'pelo Safari' in c and p.locator('[data-ast=script]').count()==0,a+c)
  ok('e oferece o botão que abre o Safari',p.locator('#ast-st a[href^="x-safari-https://frostyvex.github.io/v-ops/"]').count()==1)
  p.evaluate("nav('dash')"); p.wait_for_timeout(500); p.locator('[data-vod=ptabre]').first.evaluate('e=>e.click()',timeout=5000); j=p.locator('h3:has-text("abre pelo Safari")').locator('..'); t=j.inner_text()
  ok('Petrobras pelo ícone: sem instalar nem Já instalei, só abrir no Safari','Já instalei' not in t and 'Instale' not in t and j.locator('a[href^="x-safari-https:"]').count()==1,t)
  if FOTOS: p.screenshot(path=FOTOS+'/iphone-petrobras.png')
  ok('sem erro na página',not errs,errs); b.close()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
