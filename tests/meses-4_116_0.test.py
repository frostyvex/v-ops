"""V-OPS 4.116.0: Meus voos agrupado por ano, mês e dia. Voos fictícios.
Uso: python3 tests/meses-4_116_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '11160'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
# 2 voos por dia, de 02/01/2027 para trás
SEED="""n=>{const U=['MV27','BAC','MV26','MV30','MV23'],ix=[],man=parse('','').man;localStorage.setItem('loc6t','d');for(let i=0;i<n;i++){const iso=isoOf(new Date(Date.now()-Math.floor(i/2)*864e5)),h=String(7+i%10).padStart(2,'0')+':30',id='h'+i.toString(36);
 localStorage.setItem('loc6_'+id,JSON.stringify({m:{date:iso.split('-').reverse().join('/'),etd:h,unit:U[i%5],atend:String(900000+i),cia:'Omni',prefix:'PR-JJK'},ida:[{n:'Jinx de Zaun',e:'MODEC'}],ret:[],man,cars:[],fin:1,ok:true,tab:'ck'}));ix.push({id,t:U[i%5]+' · PR-JJK · '+h,d:iso,a:String(900000+i),h,f:0,z:1})}localStorage.setItem('loc6i',JSON.stringify(ix));localStorage.removeItem('vops_blk')}"""
T="s=>[...document.querySelectorAll('#lv '+s+'>summary')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()+(e.parentNode.open?' [aberto]':''))"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H in [(412,892),(1366,850)]:
      tag=f'[{W}] '; pg=b.new_context(viewport={'width':W,'height':H},timezone_id='America/Sao_Paulo',service_workers='block',device_scale_factor=2 if FOTOS else 1).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.clock.install(time='2027-01-02T12:00:00-03:00')
      def abre(n=None):
        if n is not None: pg.evaluate(SEED,n)
        pg.reload(); pg.wait_for_timeout(500); pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('voos')}"); pg.wait_for_timeout(200)
      foto=lambda n: FOTOS and pg.screenshot(path=f'{FOTOS}/{n}-{W}.png')
      pg.goto(f'http://localhost:{PORT}/index.html'); abre(1500)
      a=pg.evaluate(T,'.lv-a'); ok(tag+'anos do mais novo ao mais velho, só o atual aberto',a==['2027 4 voos [aberto]','2026 730 voos','2025 730 voos','2024 36 voos'],a)
      m=pg.evaluate(T,'.lv-m'); ok(tag+'mês atual aberto, com os dias',m==['Janeiro de 2027 4 voos [aberto]'] and pg.locator('#lv .vrow').count()==4,m); foto('1-inicio')
      pg.locator('#lv .lv-a>summary').nth(1).click(); pg.wait_for_timeout(150); m=pg.evaluate(T,'.lv-m'); ok(tag+'abrir 2026 mostra os 12 meses fechados',len(m)==13 and m[1]=='Dezembro de 2026 62 voos' and m[12]=='Janeiro de 2026 62 voos',m); foto('2-ano-aberto')
      pg.locator('#lv .lv-m>summary').nth(2).click(); pg.wait_for_timeout(150); ok(tag+'abrir novembro mostra 30 dias fechados, sem montar voos',pg.locator('#lv .lv-m').nth(2).locator('details').count()==30 and pg.locator('#lv .vrow').count()==4)
      dia=pg.locator('#lv .lv-m').nth(2).locator('details').first; dia.locator('summary').click(); pg.wait_for_timeout(150); ok(tag+'dia abre com os voos e a cópia do dia',dia.locator('.vrow').count()==2 and '(2)' in dia.locator('.op-planilha-day-card').inner_text()); dia.scroll_into_view_if_needed(); foto('3-dia-aberto')
      abre(); ok(tag+'o que foi aberto continua aberto depois de recarregar',pg.locator('#lv .vrow').count()==6 and pg.locator('#lv .lv-m').count()==13)
      pg.locator('#lv .lv-a>summary').nth(1).click(); pg.locator('#lv .lv-a>summary').nth(1).click(); pg.wait_for_timeout(150); ok(tag+'fechar e abrir não repete os meses',pg.locator('#lv .lv-m').count()==13)
      pg.fill('input[aria-label="Buscar voo"]','901499'); ok(tag+'busca acha voo de 2024 sem abrir nada',pg.locator('#lv .vrow:visible').count()==1); pg.fill('input[aria-label="Buscar voo"]','')
      ok(tag+'limpar a busca volta aos anos',pg.locator('#lv .lv-a').count()==4)
      ok(tag+'sem rolagem lateral',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
      abre(4); ok(tag+'um mês só: só os dias',pg.locator('#lv details').count()==2 and pg.locator('#lv .lv-a,#lv .lv-m').count()==0)
      pg.evaluate("()=>{const x=IX().map((v,i)=>({...v,d:i<2?'2026-12-20':'2026-10-05'}));localStorage.setItem('loc6i',JSON.stringify(x));nav('voos')}"); m=pg.evaluate(T,'.lv-m'); ok(tag+'um ano só: meses sem o ano em cima; os dois dias mais novos abertos',pg.locator('#lv .lv-a').count()==0 and m==['Dezembro de 2026 2 voos [aberto]','Outubro de 2026 2 voos [aberto]'] and pg.locator('#lv .vrow').count()==4,m)
      abre(0); ok(tag+'sem voo nenhum',pg.inner_text('#lv')=='Nenhum voo ainda.')
      pg.context.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
