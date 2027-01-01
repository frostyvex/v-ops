"""Decolagem e pouso do formulário do Teams têm de receber a hora do voo, não a hora em que a pessoa preenche.
O formulário falso abre como o de verdade: a hora atual nesses dois campos e "Data e Horário do Voo" vazio.
Uso: python3 tests/vdrops-horarios-4_106_0.test.py <pasta-do-app>"""
import sys,os,mimetypes
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); APP='https://frostyvex.github.io/v-ops/index.html'
FORM='https://modec.sharepoint.com/teams/TT-Jacarepagu-MV27/Lists/Status%20de%20Voos/NewForm.aspx'
US=open(ROOT+'/assistant/vops-assistant.user.js',encoding='utf8').read()
GM="window.GM={getValue:async(k,d)=>{const v=await gmGet_(k);return v==null?d:JSON.parse(v)},setValue:async(k,v)=>gmSet_(k,JSON.stringify(v)),deleteValue:async k=>gmDel_(k)};"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const voo={m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV',nmod:'AW139'},ida:[],ret:[],man:{ci:'',troca:'2 x 2',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},desModec:'sim',pouso:'10:20',cars:[],fin:0,ok:true,tab:'md'};
 localStorage.setItem('loc6t','d');localStorage.setItem('loc6_a',JSON.stringify(voo));localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
PAGINA="""<!doctype html><title>Novo item</title><h1>Novo item</h1><main></main><input type="file"><script>
window.abriu=[];window.salvo={};const main=document.querySelector('main');
const abre=e=>e&&e.matches&&e.matches('input:not([type=file]),textarea,[contenteditable=true]')&&!e.readOnly&&e.getAttribute('inputmode')!=='none';
document.addEventListener('focusin',e=>{if(abre(e.target))abriu.push(e.target.getAttribute('aria-label'))});
(function olha(){const a=document.activeElement;if(abre(a))abriu.push('aberto: '+a.getAttribute('aria-label'));requestAnimationFrame(olha)})();
const TXT=['Aeronave','Nº Atendimento do Voo','Cia Aérea','Tipo de Aeronave e Modelo','Troca de Passageiros','Descrição do Malote','Descrição do No Show','Descrição do Material','Desembarque','Observações'];
const caixa=()=>main.appendChild(document.createElement('div'));
const guarda=(c,n)=>c.addEventListener('focusout',()=>{salvo[n]=c.value});
function campo(n,tag){const c=document.createElement(tag||'input');c.setAttribute('aria-label',n);return c}
const P='Preposto Responsável 1',pb=caixa(),pi=campo(P);pb.append(pi);guarda(pi,P);
pi.addEventListener('input',()=>{if(pb.querySelector('[role=option]'))return;const o=document.createElement('div');o.setAttribute('role','option');o.textContent=pi.value;o.onclick=()=>{o.remove();pi.focus()};pb.append(o)});
for(const n of ['Data e Horário do Voo','Horário Decolagem','Horário Pouso']){const c=campo(n);if(n!=='Data e Horário do Voo')c.value='1/1/2027 03:54 PM';caixa().append(c)}
TXT.forEach((n,i)=>{const b=caixa(),c=campo(n);b.append(c);if(i%3){guarda(c,n);return}
 // troca por uma caixa grande ao ganhar foco, como o campo de várias linhas
 c.addEventListener('focus',()=>{const t=campo(n,'textarea');guarda(t,n);c.replaceWith(t);t.focus()},{once:true})});
for(const n of ['Tipo do Voo','Malote?','No Show?','Material?','Voo Transferido?']){const b=caixa(),c=campo(n);c.setAttribute('role','combobox');c.setAttribute('inputmode','search');b.append(c);
 c.onclick=()=>{c.focus();for(const v of ['Regular','Fretado','Sim','Não']){const o=document.createElement('div');o.setAttribute('role','option');o.textContent=v;o.onclick=()=>{c.value=v;salvo[n]=v;b.querySelectorAll('[role=option]').forEach(x=>x.remove());c.focus()};b.append(o)}}}
</script>"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
def serve(r):
  u=urlparse(r.request.url)
  if u.hostname=='modec.sharepoint.com': return r.fulfill(content_type='text/html; charset=utf-8',body=PAGINA)
  f=ROOT+unquote(u.path).replace('/v-ops','',1)
  if u.hostname=='frostyvex.github.io' and os.path.isfile(f): return r.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'text/javascript')
  r.abort()
with sync_playwright() as pw:
  b=pw.chromium.launch(); gm={}
  c=b.new_context(viewport={'width':800,'height':1200},has_touch=True,service_workers='block'); c.route('**/*',serve)
  c.expose_function('gmGet_',lambda k:gm.get(k)); c.expose_function('gmSet_',lambda k,v:gm.__setitem__(k,v)); c.expose_function('gmDel_',lambda k:gm.pop(k,None) and None)
  pg=c.new_page(); pg.set_default_timeout(8000); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(APP); pg.evaluate(SEED); pg.goto(APP); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(GM+US); pg.evaluate("abrirVoo('a')"); pg.evaluate("S.tab='md';save();app()"); pg.wait_for_timeout(200)
  pg.evaluate("VDrops.open()"); pg.click('#vd-send'); pg.wait_for_selector('#vd-form-link')
  from datetime import datetime
  hoje=datetime.now().strftime('%m/%d/%Y'); AGORA='1/1/2027 03:54 PM'; H='#vops-assistant-beta-host '
  pacote=dict(gm); datas="['Data e Horário do Voo','Horário Decolagem','Horário Pouso'].map(n=>document.querySelector(`[aria-label=\"${n}\"]`).value)"
  def preenche(url=FORM,antes=None):
    gm.clear(); gm.update(pacote)
    p=c.new_page(); p.set_default_timeout(30000); p.on('pageerror',lambda e:errs.append(str(e))); p.goto(url); p.evaluate(GM+US); p.wait_for_selector(H+'#fill')
    if antes: antes(p)
    p.tap(H+'#fill'); p.wait_for_function("/^Campos preenchidos/.test(document.getElementById('vops-assistant-beta-host').shadowRoot.getElementById('fill-result').textContent)&&salvo['Voo Transferido?']"); p.wait_for_timeout(300)
    r=p.evaluate(datas),p.inner_text(H+'#fill-result'); p.close(); return r
  import json; campos=json.loads(pacote['vops-assistant-live-payload-v1'])['fields']
  us=lambda v:datetime.strptime(v[:16],'%Y-%m-%dT%H:%M').strftime('%m/%d/%Y %I:%M %p')
  voo=[us(campos[k]) for k in ('dataVoo','decolagem','pouso')]
  d,txt=preenche(); ok('a hora automática dá lugar à do voo',d==voo and AGORA not in d,(d,voo,txt))
  ok('e as datas não aparecem como "já preenchidas"','NÃO foram alterados' not in txt,txt)
  d,txt=preenche(antes=lambda p:p.tap('[aria-label="Horário Decolagem"]')); ok('só tocar no campo não prende a hora automática',d==voo,d)
  def digita(p): p.tap('[aria-label="Horário Pouso"]'); p.fill('[aria-label="Horário Pouso"]','01/02/2027 11:11 AM')
  d,txt=preenche(antes=digita); ok('o que a pessoa digitou fica, e o resto é preenchido',d==voo[:2]+['01/02/2027 11:11 AM'] and 'NÃO foram alterados' in txt,(d,txt))
  d,txt=preenche(antes=lambda p:p.evaluate("history.replaceState(0,'',location.pathname.replace('NewForm','EditForm'))")); ok('registro já salvo não é trocado sem pedir',d[1:]==[AGORA]*2,(d,txt))
  ok('Sem erros de JavaScript',not errs,errs); b.close()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
