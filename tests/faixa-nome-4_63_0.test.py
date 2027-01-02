"""V-OPS 4.63.0 no navegador: faixa do voo preenche a largura, nome da unidade padronizado e grupos que recolhem. Voos fictícios.
Uso: python3 tests/faixa-nome-4_60_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8967'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),iso=x=>x.getFullYear()+'-'+p(x.getMonth()+1)+'-'+p(x.getDate()),br=x=>p(x.getDate())+'/'+p(x.getMonth()+1)+'/'+x.getFullYear(),man={ci:'',troca:'02x02',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}};localStorage.setItem('loc6t','d');const ix=[];
 [['a','MV27','07:30','PR-OOV','Caraguatatuba',0],['b','MV29','08:20','PR-JJK','MV29',0],['c','BAC','09:00','PR-LUF','BAC',0],['d','MV27','10:00','PR-OOV','MV27',5],['e','MV30','10:00','PR-OOV','Carioca',6],['f','MV26','10:00','PR-OOV','Itaguaí',7]].forEach(([id,u,h,pf,t,ago])=>{const x=new Date(d-ago*864e5);
  localStorage.setItem('loc6_'+id,JSON.stringify({m:{date:br(x),etd:h,unit:u,atend:'90000'+id.charCodeAt(0),cia:'Omni',prefix:pf},ida:[{n:'Jinx de Zaun',e:'MODEC'},{n:'Levi Ackerman',e:'MODEC'}],ret:[{n:'Triss Merigold',e:'MODEC'}],man,cars:[],fin:0,ok:true,tab:'ck'}));ix.push({id,t:[t,pf,h,br(x)].join(' · '),d:iso(x),a:'90000'+id.charCodeAt(0),h,f:0,z:0})});
 localStorage.setItem('loc6i',JSON.stringify(ix))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    pg=b.new_context(viewport={'width':412,'height':892},service_workers='block',device_scale_factor=2 if FOTOS else 1).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.clock.install(time=time.strftime('%Y-%m-20T12:00:00'))  # dia 20: os 7 dias do teste caem no mesmo mês
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate(SEED); antes=pg.evaluate("localStorage.getItem('loc6_d')+localStorage.getItem('loc6i')"); pg.reload(); pg.wait_for_timeout(600)
    pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();nav('voos')}"); pg.wait_for_timeout(200)
    FECHA=pg.evaluate("[...document.querySelectorAll('#lv details')].map(d=>d.open)"); pg.evaluate("document.querySelectorAll('#lv details').forEach(d=>d.open=true)"); pg.wait_for_timeout(150); t=pg.evaluate("[...document.querySelectorAll('#lv .cd>b')].map(b=>b.textContent)"); ok('nome igual, tenha sido salvo com código ou com nome',t[0].startswith('MV27 Caraguatatuba · PR-OOV · 07:30 · ') and t[1].startswith('MV29 Campos dos Goytacazes · ') and t[3].startswith('MV27 Caraguatatuba · '),t); ok('Bacalhau fica só Bacalhau',t[2].startswith('Bacalhau · PR-LUF'),t[2]); pg.evaluate("e=>document.querySelectorAll('#lv details').forEach((d,i)=>d.open=e[i])",FECHA)
    ok('o dado salvo não muda',pg.evaluate("localStorage.getItem('loc6_d')+localStorage.getItem('loc6i')")==antes)
    ab=lambda: pg.evaluate("[...document.querySelectorAll('#lv details')].map(d=>d.open)"); ok('dias antigos começam fechados, os recentes abertos',ab()==[True,True,False,False],ab()); pg.fill('input[aria-label="Buscar voo"]','mv26'); ok('busca acha pelo código e mostra dia fechado',pg.locator('#lv .cd:visible').count()==1,pg.inner_text('#lv')); pg.fill('input[aria-label="Buscar voo"]','')
    pg.evaluate("document.querySelectorAll('#lv details').forEach(d=>d.open=true)"); pg.wait_for_timeout(150); cp=pg.evaluate("()=>{window.cpy=s=>{window.__c=String(s)};return [...document.querySelectorAll('#lv details')].map(d=>{const b=d.querySelector('.op-planilha-day-card button');b.click();return [d.children[1].className.includes('day-card'),b.textContent,__c.split('\\n').map(l=>l.split('\\t').length+':'+l.split('\\t')[0]).join()]})}"); ok('cada dia copia só os voos dele, com o botão antes dos voos',[c[0] for c in cp]==[True]*4 and [c[1][-3:] for c in cp]==['(3)','(1)','(1)','(1)'] and cp[0][2]=='14:9000097,14:9000098,14:9000099' and cp[1][2]=='14:90000100' and cp[3][2]=='14:90000102',cp); pg.evaluate("e=>document.querySelectorAll('#lv details').forEach((d,i)=>d.open=e[i])",FECHA)
    pg.locator('#lv summary').nth(0).click(); pg.wait_for_timeout(60); pg.evaluate("nav('inicio');nav('voos')"); ok('dia fechado continua fechado',ab()[0] is False); pg.locator('#lv summary').nth(0).click(); pg.wait_for_timeout(60)
    ok('avisos e situação do dia usam o mesmo nome',pg.evaluate("DIA.lista().every(x=>/^(MV\\d\\d [A-Z]|Bacalhau)/.test(x.e.ident))&&AG21.lista().every(x=>/^(MV\\d\\d [A-Z]|Bacalhau)/.test(x.voo))"))
    for id,tx in [('a',['MV27','Caraguatatuba','07:30','PR-OOV']),('b',['MV29','Campos dos Goytacazes','08:20','PR-JJK']),('c',['Bacalhau','09:00','PR-LUF'])]:
      for W in (320,360,384,412,600,800,1000,1366):
        pg.set_viewport_size({'width':W,'height':892}); pg.evaluate("i=>{nav('voos');abrirVoo(i)}",id); pg.wait_for_timeout(120)
        m=pg.evaluate("()=>{const f=document.getElementById('fb'),s=[...f.querySelectorAll('span')],r=s.map(x=>x.getBoundingClientRect()),F=f.getBoundingClientRect();return {t:s.map(x=>x.textContent),g:r.slice(1).map((x,i)=>Math.round(x.left-r[i].right)),l:r[0].left-F.left,d:F.right-r[r.length-1].right,corta:s.some(x=>x.scrollWidth>x.clientWidth),z:parseFloat(getComputedStyle(f).fontSize),h:F.height,o:f.scrollWidth-f.clientWidth}}")
        bom=m['t']==tx and not m['corta'] and m['o']<=0 and len(set(m['g']))==1 and abs(m['l']-m['d'])<2 and m['z']>=11 and (W>=1024 or m['l']<12)
        ok(f'faixa {tx[0]} em {W}px: junta, igual dos dois lados, inteira',bom,m)
        if id=='a' and W==800: ok('tablet em pé: botões não cobrem o relógio',pg.evaluate("()=>{const q=document.createRange();q.selectNodeContents(document.getElementById('vclk'));return q.getBoundingClientRect().right<=document.getElementById('zm').getBoundingClientRect().left}"))
        if FOTOS and id=='a' and W in (412,800): pg.locator('#hd').screenshot(path=f'{FOTOS}/faixa-{W}.png')
    pg.set_viewport_size({'width':412,'height':892}); pg.evaluate("nav('voos');abrirVoo('a')"); pg.wait_for_timeout(450); ok('letra da faixa no S24+ maior que antes (13px)',pg.evaluate("parseFloat(getComputedStyle(document.getElementById('fb')).fontSize)")>=14,pg.evaluate("getComputedStyle(document.getElementById('fb')).fontSize"))
    ib=lambda: pg.locator('#v .px .ib:visible').count(); n=ib(); pg.click('.pxc'); pg.wait_for_timeout(60); ok('lista curta esconde os botões e guarda a escolha',n>0 and ib()==0); pg.evaluate("tab('st');tab('ck')"); ok('lista curta continua',ib()==0 and pg.locator('#v .px input[type=checkbox]').first.is_visible()); pg.click('.pxc'); ok('e volta',ib()==n)
    pg.evaluate("S.ida.forEach(p=>p.k=1);save();ck()"); ok('resumo da Ida diz que todos chegaram','Todos chegaram' in pg.locator('[data-b=ida] .blk-r').text_content())
    pg.evaluate("nav('inicio')"); pg.locator('.grp summary').nth(2).click(); pg.wait_for_timeout(60); pg.evaluate("nav('voos');nav('inicio')"); ok('grupo do Início fica recolhido',pg.evaluate("[...document.querySelectorAll('.grp')].map(d=>d.open)")==[True,True,False])
    pg.evaluate("nav('dash')"); pg.wait_for_timeout(200); d=pg.locator('#vod [data-b="@vod-con"]'); d.locator('summary').first.click(); pg.wait_for_timeout(60); pg.evaluate("VOPSDashboard.render()"); ok('bloco do Dashboard fica recolhido depois de atualizar, com resumo',not d.evaluate('e=>e.open') and d.locator('.blk-r').first.text_content()!='')
    tx=pg.inner_text('#vod'); ok('programação do Dashboard usa o mesmo nome','MV27 Caraguatatuba' in tx and 'MV29 Campos dos Goytacazes' in tx,tx[:600])
    ok('sem rolagem lateral no Dashboard',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
