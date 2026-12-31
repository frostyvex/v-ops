"""V-OPS 4.44.0 no navegador: painel da Petrobras colado junto do Offvoos. Voos fictícios.
Uso: python3 tests/painel-petrobras-4_44_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,datetime
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8945'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
D=datetime.date.today().strftime('%d/%m/%Y')
def of(h,n,p,mo,cia,c,nome,s): return '\n'.join([h,'#'+n+'\t',p,mo,cia,'✈ 1º/1 desta aeronave hoje\t','Jacarepaguá → ',c,'· '+nome,s])
OFF='\n'.join(['· PARTINDO DE SBJR',D,of('23:10','900000001','PR-JAX','S-92A','Líder','FPAR','FPSO Cidade de Angra','PREVISTO'),of('23:20','900000002','PR-VEN','AW189','Omni','FPMR','FPSO Cidade de Maricá','PREVISTO'),of('23:30','900000003','PR-GWY','S-92A','CHC','NS47','Sonda','PREVISTO')])
def pt(h,a,d,n,c,m,s): return '\n'.join([D+' '+h+':00\t',a,d+'\t',n,c,m,s])
def painel(x=0): return '\n'.join(['Partidas','Chegadas','Horário\tAeroporto\tDestino\tVoo\tCia Aérea\tMod. Aeronave\tStatus\tObs.',pt('23:10' if not x else '01:10','JACAREPAGUÁ - AGUP','FPAR','900000001','LIDER','S-92A','Previsto'),pt('23:45' if not x else '01:20','JACAREPAGUÁ - AGUP','FPMR','900000002','OMNI','AW189','Transferido'),pt('23:30' if not x else '01:30','JACAREPAGUÁ - AGUP','NS47','900000003','CHC','S-92A','Previsto'),pt('23:50' if not x else '01:40','JACAREPAGUÁ - AGUP','FPCR','900000004','LIDER','S-92A','Previsto'),pt('23:00' if not x else '01:50','MARICÁ - BÚZIOS','P-80','900000005','OMNI','AW139','Previsto'),'5 Registros / Última informação de voos recebidos em: '+D+' 00:05:18'])
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(w,h,e=1):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',device_scale_factor=e); cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort()); pg=cx.new_page(); pg.on('pageerror',lambda x:errs.append(str(x)))
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700); pg.evaluate("()=>{localStorage.setItem('vops_preposto_nome','Geralt de Rivia');['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated');nav('dash')}"); pg.wait_for_timeout(200); return pg
    def cola(pg,t): pg.evaluate("document.querySelector('[data-vod=colar]').click()"); pg.fill('#vod-tx',t); pg.evaluate("document.querySelector('[data-vod=lerprog]').click()"); pg.wait_for_timeout(200)
    pg=abre(1360,900,2); V=pg.locator('#vod')
    cola(pg,painel()); ok('só com o painel, a lista aparece com a marca Petrobras',V.locator('.fl').count()==4 and V.locator('.tag.pt').count()==4,V.inner_text()[:600])
    cola(pg,OFF); t=V.inner_text(); ok('com o Offvoos, só o voo que falta nele fica como Petrobras',V.locator('.fl').count()==4 and V.locator('.tag.pt').count()==1,t[:900])
    ok('resumo: uma diferença, dois iguais, um só nele','1 diferença' in t and '2 iguais' in t and '1 só nele' in t,t[:500])
    r=V.locator('.fl',has_text='FPMR'); ok('horário e situação do Offvoos continuam',"23:20" in r.inner_text() and 'Previsto' in r.inner_text() and 'Petrobras difere' in r.inner_text(),r.inner_text())
    r.click(); t=V.locator('aside').inner_text(); ok('o detalhe diz o que é diferente','saída às 23:45 (no Offvoos, 23:20)' in t and 'situação transferido' in t,t[:700])
    larg=[]
    for w in (1200,1341,1366,1500,1501,1920): pg.set_viewport_size({'width':w,'height':900}); larg.append(pg.evaluate("[...document.querySelectorAll('#vod .fl')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.querySelector('.bx').getBoundingClientRect().left>=e.getBoundingClientRect().left)"))
    ok('lista cabe em telas de notebook e monitor',all(larg),larg); pg.set_viewport_size({'width':1366,'height':900})
    if FOTOS: pg.wait_for_timeout(2500); pg.screenshot(path=f'{FOTOS}/1-dashboard.png')
    V.locator('.fl',has_text='FPAR').click(); ok('voo igual aparece como conferido','Confere com o painel da Petrobras' in V.locator('aside').inner_text())
    V.locator('.fl',has_text='FPCR').click(); V.get_by_text('Assumir este voo').click(); pg.wait_for_timeout(200); ok('voo só da Petrobras pode ser assumido',V.locator('.fl',has_text='FPCR').locator('.tag.me').count()==1)
    cola(pg,OFF+'\n'+of('23:50','900000004','PR-EXO','S-92A','Líder','FPCR','FPSO Carioca','PREVISTO')); x=V.locator('.fl',has_text='FPCR'); ok('quando entra no Offvoos, vale o do Offvoos, sem duplicar',x.count()==1 and x.locator('.tag.me').count()==1 and x.locator('.tag.pt').count()==0 and 'PR-EXO' in x.inner_text(),x.all_inner_texts())
    cola(pg,painel(1)); ok('aba Chegadas é recusada','parecem ser da aba Chegadas' in pg.locator('#vod-ov').inner_text());
    if FOTOS: pg.evaluate("document.getElementById('vod-er').innerHTML='';document.getElementById('vod-tx').value=''"); pg.screenshot(path=f'{FOTOS}/2-colar.png')
    c=abre(390,844); cola(c,OFF); cola(c,painel()); ok('celular sem rolagem lateral',c.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    if len(sys.argv)>4: c.evaluate("()=>{const e=document.querySelector('[data-vod=dia][data-arg=\"1\"]');e.click()}"); cola(c,open(sys.argv[4]).read()); print(c.locator('#vod .fl').all_inner_texts()[:4])
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
