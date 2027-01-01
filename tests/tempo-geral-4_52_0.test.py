"""V-OPS 4.52.0 no navegador: tempo geral quando não há METAR. A MET Norway é simulada; nada sai para a internet.
Uso: python3 tests/tempo-geral-4_52_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,datetime,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8967'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
H=datetime.datetime.now(datetime.timezone.utc).replace(minute=0,second=0,microsecond=0)
def corpo(c): return json.dumps({'properties':{'timeseries':[{'time':(H+datetime.timedelta(hours=i)).strftime('%Y-%m-%dT%H:%M:%SZ'),'data':{'instant':{'details':{'air_temperature':c,'relative_humidity':51.3,'wind_speed':5}},'next_1_hours':{'summary':{'symbol_code':'rainshowersandthunder_night'}}}} for i in range(20)]}})
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]; ped=[]; modo={'s':200}
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
def met(r):
  ped.append(r.request.url); c=18 if 'lat=-22.9&' in r.request.url else 31
  r.fulfill(status=modo['s'],headers={'Access-Control-Allow-Origin':'*','Content-Type':'application/json','Expires':(H+datetime.timedelta(hours=2)).strftime('%a, %d %b %Y %H:%M:%S GMT')},body=corpo(c))
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def novo(**k):
      cx=b.new_context(viewport={'width':1366,'height':900},service_workers='block',device_scale_factor=2,**k); cx.route('https://api.met.no/**',met); pg=cx.new_page(); pg.on('pageerror',lambda x:errs.append(str(x))); pg.goto(f'http://localhost:{PORT}/index.html'); abre(pg); return cx,pg
    def abre(pg): pg.wait_for_timeout(700); pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('dash')}"); pg.wait_for_timeout(400)
    cx,pg=novo(); T=lambda: pg.locator('#vod-tempo').inner_text()
    ok('sem METAR mostra o tempo do aeroporto','31°C' in T() and 'Jacarepaguá' in T() and 'Pancadas de chuva com trovoada' in T() and 'Vento 18 km/h' in T(),T()); ok('diz que não é METAR e dá o crédito','não é METAR' in T() and 'MET Norway' in T() and 'CC BY 4.0' in T())
    n=len(ped); pg.reload(); abre(pg); ok('não repete a consulta antes do Expires',len(ped)==n and '31°C' in T(),ped)
    if FOTOS: pg.wait_for_timeout(300); pg.screenshot(path=f'{FOTOS}/1-aeroporto.png',clip={'x':288,'y':76,'width':1078,'height':300})
    pg.select_option('#vod-base','*'); pg.wait_for_timeout(300); ok('em Todos também aparece','31°C' in T())
    pg.select_option('#vod-base','SBJR'); z=H.strftime('%d%H%MZ'); pg.evaluate("z=>{VOPSAero.colar('SBJR','METAR SBJR '+z+' 09005KT 9999 FEW020 27/22 Q1014=');VOPSDashboard.render()}",z); pg.wait_for_timeout(200)
    ok('METAR válido toma o lugar',pg.locator('#vod-tempo').count()==0 and '27°C' in pg.locator('#vod .vt').inner_text()); cx.close()
    cx,pg=novo(permissions=['geolocation'],geolocation={'latitude':-22.91234,'longitude':-43.17654}); ped.clear()
    pg.locator('[data-vod=tempoperto]').click(); ok('explica antes de pedir a localização','11 km' in pg.locator('#vod-ov').inner_text() and not ped); pg.locator('[data-vod=tempook]').click(); pg.wait_for_timeout(600)
    ok('usa a região da pessoa','18°C' in T() and 'sua região' in T(),T()); ok('só sai o ponto arredondado',len(ped)==1 and ped[0].endswith('lat=-22.9&lon=-43.2'),ped); ok('a posição exata não fica salva',not pg.evaluate("JSON.stringify(localStorage).includes('22.91')"))
    pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(200); ok('no tamanho de celular nada sai da tela',pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    if FOTOS: pg.evaluate("document.querySelector('#vod .vt').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200); pg.screenshot(path=f'{FOTOS}/2-celular.png')
    pg.locator('[data-vod=temposair]').click(); pg.wait_for_timeout(400); ok('dá para voltar ao aeroporto e a região é apagada','Jacarepaguá' in T() and pg.evaluate("localStorage.getItem('vops_tempo_reg')") is None,T()); cx.close()
    cx,pg=novo(); pg.locator('[data-vod=tempoperto]').click(); pg.locator('[data-vod=tempook]').click(); pg.wait_for_timeout(500); ok('localização negada: avisa e segue com o aeroporto','não foi permitida' in pg.locator('#vod-er').inner_text() and '31°C' in T(),pg.locator('#vod-er').inner_text()); cx.close()
    modo['s']=500; ped.clear(); cx,pg=novo(); pg.evaluate("VOPSDashboard.open()"); pg.wait_for_timeout(300); ok('fonte fora do ar: volta ao aviso de antes e não insiste','Sem METAR carregado' in T() and len(ped)==1,(T(),ped)); cx.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
