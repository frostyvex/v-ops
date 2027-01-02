"""V-OPS no navegador: o que o radar sabe do voo (decolou, voltando, voltou cedo demais) no Dashboard e no voo aberto. Voos fictícios, script simulado.
Uso: python3 tests/radar-caixa-4_131_0.test.py <pasta-do-app> [porta] [pasta-das-imagens]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9180'; IMG=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
SCRIPT="https://script.google.com/macros/s/AKfycbFICTICIO_para_teste_1234567890/exec"
FAKE="""()=>{window.PED=[];window.CASO='cedo';const B=(h,m)=>{const d=new Date();d.setHours(h,m,0,0);return +d};
 VOPSCloud.avisos.token=()=>Promise.resolve('a.b.c');VOPSCloud.avisos.ler=()=>Promise.resolve({url:'%s',pub:'B'.repeat(87)});VOPSCloud.isAdmin=()=>false;
 const s0=VOPSCloud.state;VOPSCloud.state=()=>Object.assign({},s0(),{uid:'levihackerman1'});
 const f0=window.fetch;window.fetch=(u,o)=>{if(!String(u).startsWith('%s'))return f0(u,o);const q=JSON.parse(o.body);if(!q.r)return Promise.resolve(new Response(JSON.stringify({ok:true,n:0})));PED.push(q);
  const C={cedo:{dec:B(12,6),pou:B(12,24),cedo:1,prev:B(14,1)},normal:{dec:B(12,6),eta:B(13,55),mi:42,prev:B(14,1)},nada:{},sem:{}};return Promise.resolve(new Response(JSON.stringify(CASO==='sem'?{ok:true,radar:{ts:0,erro:'sem',L:q.r.map(()=>({}))}}:{ok:true,radar:{ts:B(12,30),erro:'',L:q.r.map(()=>C[CASO])}})))}}"""%(SCRIPT,SCRIPT)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('celular',384,832),('computador',1366,900)]:
      cx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if IMG else 1,service_workers='block'); pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.clock.install(time='2027-01-04T12:30:00'); pg.goto(f'http://localhost:{PORT}/index.html'); pg.clock.run_for(1500)
      pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}"); pg.evaluate(FAKE)
      anda=lambda ms:(pg.clock.run_for(ms),pg.wait_for_timeout(80))
      pg.evaluate("()=>{const V={num:'900000001',etd:'12:00',dep:'',prefix:'PR-JJK',model:'AW139',cia:'Omni',unit:'MV32',sit:'previsto',dests:[{c:'FPAB',n:'FPSO Almirante Barroso'}]},d=VOPSProgramacao.iso(new Date());VOPSProgramacao.gravar('SBJR',d,{ts:Date.now(),flights:[V]});VOPSAero.escolher('SBJR');window.VID=progAssumir(V,d,'SBJR');nav('dash')}"); anda(600)
      pg.locator('.fl[data-vod=sel]',has_text='12:00').first.click(); anda(30000); anda(6000)
      c=pg.locator('.card.sel .radar-cx'); t=c.inner_text() if c.is_visible() else ''
      ok(nome+': Dashboard diz que voltou cedo demais','Decolou às 12:06' in t and 'Pousou de volta às 12:24' in t and 'Voltou antes do previsto' in t and 'Confirme com a companhia' in t,t)
      ok(nome+': crédito do adsb.lol com os dois links',c.locator('a[href*="adsb.lol"]').count()==1 and c.locator('a[href*="opendatacommons.org"]').count()==1)
      q=pg.evaluate("PED[PED.length-1]"); ok(nome+': o pedido leva só prefixo, saída e tempo de voo',q and sorted(q['r'][0])==['e','m','p'] and q['r'][0]['p']=='PR-JJK' and q['r'][0]['m']>60,q)
      n=pg.evaluate('PED.length'); anda(120000); ok(nome+': não pergunta de novo antes de 4 minutos',pg.evaluate('PED.length')==n); anda(150000); ok(nome+': depois pergunta uma vez',pg.evaluate('PED.length')==n+1,pg.evaluate('PED.length'))
      if IMG: c.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-cedo.png')
      pg.evaluate("CASO='normal'"); pg.evaluate("abrirVoo(VID)"); anda(600); pg.evaluate("tab('st')"); anda(300000)
      c=pg.locator('#v .radar-cx'); t=c.inner_text() if c.count() else ''; ok(nome+': voo normal mostra a volta, sem alarme','Está voltando: pouso perto de 13:55, a 42 milhas' in t and 'antes do previsto' not in t,t)
      if IMG: c.scroll_into_view_if_needed(); pg.screenshot(path=f'{IMG}/{nome}-voltando.png')
      dep=lambda: pg.evaluate("(JSON.parse(localStorage.getItem('loc6_'+VID)).op21||{}).depReal||''")
      ok(nome+': não anota a decolagem sozinho',dep()==''); c.get_by_role('button',name='Usar 12:06').click(); anda(4000); ok(nome+': um toque anota a decolagem real',dep()=='12:06',dep()); ok(nome+': depois de anotar, o botão some',pg.locator('#v [data-rad-dec]').count()==0)
      pg.evaluate("tab('md')"); anda(4000); ok(nome+': aparece também junto do horário de decolagem',pg.locator('#v .radar-cx').count()==1)
      ok(nome+': nada passa da largura',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      pg.evaluate("()=>{CASO='nada'}"); anda(300000); ok(nome+': sem sinal, diz que não sabe','Sem sinal' in pg.locator('#v .radar-cx').inner_text())
      cx.close()
    pg=b.new_context(viewport={'width':384,'height':832},service_workers='block').new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.clock.install(time='2027-01-04T12:30:00'); pg.goto(f'http://localhost:{PORT}/index.html'); pg.clock.run_for(1500)
    pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate()}"); pg.evaluate(FAKE); pg.evaluate("CASO='sem'")
    pg.evaluate("()=>{const d=VOPSProgramacao.iso(new Date());abrirVoo(progAssumir({num:'900000002',etd:'12:00',prefix:'PR-JJK',cia:'Omni',unit:'MV32',dests:[{c:'MV32',n:''}]},d,'SBJR'))}"); pg.clock.run_for(600); pg.evaluate("tab('st')"); pg.clock.run_for(40000); pg.wait_for_timeout(100)
    ok('sem a chave no script, a caixa não aparece',not pg.locator('#v .radar-cx').is_visible())
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
