"""V-OPS 4.104.0: 693 voos no aparelho sem travar (Status, Meus voos, Configurações) e aviso de limite grátis da nuvem.
Uso: python3 tests/limite-nuvem-4_104_0.test.py <pasta-do-app> [porta]   Nomes fictícios."""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '11000'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate');document.querySelectorAll('[id*=splash],[class*=splash]').forEach(e=>e.remove())"
SEED="""()=>{const U=['MV27','BAC','MV26','MV30','MV23'],ix=[],z=n=>String(n).padStart(2,'0'),man=parse('','').man;for(let i=0;i<693;i++){const dt=new Date(Date.now()-Math.floor(i/2)*864e5),iso=isoOf(dt),br=iso.split('-').reverse().join('/'),h=z(7+i%10)+':30',id='h'+i.toString(36);
 const px=k=>Array.from({length:12},(_,j)=>({n:'Geralt '+k+' de Rivia '+(j+i%40),e:'MODEC',c:'Bruxo',t:'',k:0}));
 localStorage.setItem('loc6_'+id,JSON.stringify({m:{date:br,etd:h,unit:U[i%5],atend:String(500+i),cia:'Omni',prefix:'PR-OOV'},ida:px('ida'),ret:px('ret'),man,cars:[],al:[],fin:i?1:0,ok:true,tab:'ck'}));ix.push({id,t:U[i%5]+' · PR-OOV',d:iso,a:String(500+i),h,f:0,z:i?1:0})}localStorage.setItem('loc6i',JSON.stringify(ix))}"""
MS="s=>{const t=performance.now();(0,eval)(s);return Math.round(performance.now()-t)}"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':844}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(400); pg.evaluate(SEED); pg.goto(f'http://localhost:{PORT}/index.html#h0'); pg.reload(); pg.wait_for_timeout(1500); pg.evaluate(G)
    for t,l in (("tab('st')",900),("tab('ck')",900),("save()",400)):
      ms=pg.evaluate(MS,t); ok(f'{t} com 693 voos em menos de {l} ms',ms<l,f'{ms} ms'); pg.wait_for_timeout(300)
    if '--tempo' in sys.argv: b.close(); sys.exit()
    pg.evaluate("tab('st')"); pg.wait_for_timeout(200)
    ok('outros atendimentos da planilha só entram ao abrir',pg.evaluate("document.querySelectorAll('.op-planilha-source').length")==0)
    pg.evaluate("document.querySelector('.op-planilha-source-list').parentNode.open=true"); pg.wait_for_timeout(200)
    ok('ao abrir, aparecem os 692',pg.evaluate("document.querySelectorAll('.op-planilha-source').length")==692)
    pg.evaluate("document.querySelector('.op-planilha-source input').click()"); pg.wait_for_timeout(200)
    ok('marcar um põe 2 linhas na cópia',pg.evaluate("opPlanilhaRows().length")==2)
    pg.evaluate("lista()"); pg.wait_for_timeout(300)
    n=pg.evaluate("document.querySelectorAll('#lv .cd .vrow').length"); ok('Meus voos monta só os dias abertos',0<n<10,n)
    ok('todos os voos estão na lista, com a quantidade certa',pg.evaluate("[...document.querySelectorAll('#lv>details>.dh .dh-n')].reduce((a,e)=>a+parseInt(e.textContent),0)")==693)
    for _ in range(2): pg.evaluate("document.querySelectorAll('#lv .lv-a,#lv .lv-m').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('#lv details:not(.lv-a):not(.lv-m)')[9].querySelector('summary').click()"); pg.wait_for_timeout(300)
    d=pg.evaluate("(()=>{const e=document.querySelectorAll('#lv details:not(.lv-a):not(.lv-m)')[9];return [e.open,e.querySelectorAll('.vrow').length,e.querySelectorAll('.vrow svg').length>2,/2/.test(e.querySelector('.op-planilha-day-card').innerText)]})()")
    ok('abrir um dia antigo mostra os voos dele, com ícones e a cópia do dia',d==[True,2,True,True],d)
    pg.evaluate("busca('MV27')"); pg.wait_for_timeout(200); a=pg.evaluate("document.querySelectorAll('#lv .vrow').length")
    pg.evaluate("[...document.querySelectorAll('#lv > button')].pop().click()"); c=pg.evaluate("document.querySelectorAll('#lv .vrow').length"); ok('busca mostra 60 e depois mais',60<=a<65 and c>a,(a,c))
    pg.evaluate("busca('690')"); ok('busca acha voo antigo',pg.evaluate("document.querySelectorAll('#lv .vrow').length")==1)
    # limite da nuvem
    pg.evaluate("""()=>{window.__p=0;const C=VOPSCloud,no=()=>{__p++;return Promise.reject({code:'resource-exhausted',message:'Quota exceeded.'})};C._adapter({getVoo:async()=>({exists:false}),setVoo:no,listVoos:async()=>[],watchVoos:()=>()=>{},getPrefs:async()=>null,setPrefs:no,updatePrefs:no,provaCota:no});C._setUser({uid:'u',email:'vi@zaun.test'});IX().forEach(x=>C.core.touch(x.id))}""")
    pg.wait_for_timeout(6500); p=pg.evaluate("__p"); pg.evaluate("for(let i=0;i<20;i++)VOPSCloud.core.flush()"); pg.wait_for_timeout(300)
    ok('depois da recusa, para de tentar',p<=3 and pg.evaluate("__p")==p,p)
    ok('os 693 continuam guardados na fila',pg.evaluate("JSON.parse(localStorage.loc6u_u_q).length")==693)
    pg.evaluate("VOPSPendencias.confere();AG21.openBell()"); pg.wait_for_timeout(300); t=pg.inner_text('#vsino')
    ok('sininho diz que está em pausa e quando volta','Nuvem em pausa até o limite grátis voltar' in t and 'por volta das' in t and 'guardados' in t,t[:330].replace('\n',' | '))
    pg.screenshot(path='/tmp/cota_sino.png'); pg.evaluate("closeSheet();cfg()"); pg.wait_for_timeout(500)
    pg.evaluate("(()=>{const c=document.getElementById('vops-cfg'),s=c.closest('details');if(s)s.open=true;c.scrollIntoView()})()"); pg.wait_for_timeout(300)
    t=pg.inner_text('#vops-cfg'); ok('cartão da conta diz Nuvem em pausa','Nuvem em pausa' in t and '693 voos' in t,t[:200].replace('\n',' | ')); pg.screenshot(path='/tmp/cota_cfg.png')
    ms=pg.evaluate("()=>new Promise(r=>{const t=performance.now();let i=0;const o=Storage.prototype.getItem;let n=0;Storage.prototype.getItem=function(){n++;return o.apply(this,arguments)};const f=()=>{document.body.appendChild(document.createElement('i')).remove();++i<10?setTimeout(f,10):(Storage.prototype.getItem=o,r(n))};f()})")
    ok('Configurações não relê os voos a cada mudança na página',ms<300,ms)
    ok('nenhum erro de JavaScript',not errs,str(errs)); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
