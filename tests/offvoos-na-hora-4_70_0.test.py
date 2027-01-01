"""V-OPS 4.70.0 no navegador: botão Atualizar do Offvoos no Dashboard. Script de mentira.
Uso: python3 tests/offvoos-na-hora-4_70_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json,datetime
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8997'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
LINK='https://script.google.com/macros/s/'+'o'*30+'/exec?k='+'a'*32; HOJE=datetime.date.today().isoformat()
res=[]; ped=[]; m={'novo':True,'cai':'','ts':int(time.time()*1000)-540000}
def ok(t,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),t,'' if c else d)
def rota(r):
    u=r.request.url; ped.append(u); ja='agora=1' in u; H={'Access-Control-Allow-Origin':'*'}
    if m['cai'] and 'b='+m['cai'] in u: return r.fulfill(status=500,headers=H,body='')
    if ja: time.sleep(.15)
    ts=int(time.time()*1000) if ja and m['novo'] else m['ts']
    if ja and m['novo']: m['ts']=ts
    j={'ok':True,'dados':{'ts':ts,'voos':[{'n':'900000001','dia':HOJE,'h':'23:10','dep':'','ac':'PR-JJK','mod':'S-92A','cia':'Omni','d':[['UMPT','Nave']],'st':'PREVISTO','t':''}]},'erro':''}
    if m['novo']: j['naHora']=True
    r.fulfill(status=200,headers=H,body=json.dumps(j))
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]; cx=b.new_context(viewport={'width':1366,'height':900},service_workers='block',device_scale_factor=2); cx.route('https://script.google.com/**',rota); pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    def abre(): pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700); pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('dash')}"); pg.wait_for_timeout(500)
    J=pg.locator('#vod .ja[data-vod=ofvja]'); T=lambda: pg.locator('#toast').inner_text(); jas=lambda: [u for u in ped if 'agora=1' in u]
    abre(); ok('sem link, o botão não aparece',J.count()==0); pg.evaluate("l=>localStorage.setItem('vops_offvoos_link',l)",LINK); abre(); pg.evaluate('VOPSDashboard.puxar(true)'); pg.wait_for_timeout(500)
    ok('com link, aparece dentro do quadrinho do Offvoos',pg.locator('#vod .pill .ja[data-vod=ofvja]').count()==1 and 'automático' in pg.locator('#vod .pill').first.inner_text()); ok('abrir a tela não pede leitura na hora',ped and not jas())
    if FOTOS: pg.screenshot(path=f'{FOTOS}/1-botao.png',clip={'x':288,'y':76,'width':1078,'height':330})
    tr=pg.evaluate("()=>{document.querySelector('#vod .ja[data-vod=ofvja]').click();const j=document.querySelector('#vod .ja[data-vod=ofvja]');return j.disabled+j.getAttribute('aria-label')+j.innerText.trim()}"); ok('enquanto lê, fica travado e avisa',tr=='trueLendo o Offvoos',tr); pg.wait_for_timeout(700); ok('um aeroporto: um pedido só',len(jas())==1 and 'b=jacarepagua' in jas()[0],jas()); ok('diz que atualizou e destrava','Offvoos atualizado às' in T() and J.is_enabled(),T())
    pg.select_option('#vod-base','*'); pg.wait_for_timeout(600); ped.clear(); J.click(); pg.wait_for_timeout(2200); ok('em Todos lê os seis, um de cada vez',len(jas())==6,jas())
    m['cai']='macae'; J.click(); pg.wait_for_timeout(2200); ok('falha aponta o aeroporto','Não consegui atualizar: Macaé' in T(),T()); m['cai']=''
    m['novo']=False; J.click(); pg.wait_for_timeout(2200); ok('script antigo: avisa para trocar','versão nova' in T(),T())
    pg.evaluate("document.querySelector('[data-vod=dia][data-arg=\"-1\"]').click()"); ok('em outro dia, sem botão',J.count()==0); pg.evaluate("document.querySelector('[data-vod=dia][data-arg=\"0\"]').click()")
    pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(2600); ok('no tamanho de celular nada sai da tela',J.is_visible() and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    if FOTOS: pg.evaluate("document.querySelector('#vod .vhead').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200); pg.screenshot(path=f'{FOTOS}/2-celular.png')
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
