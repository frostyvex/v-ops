"""V-OPS 4.123.0: diagnóstico segue o modo escuro, junta os problemas, testa o aparelho e percebe fechamento de repente, tela em branco e espaço cheio. Dados fictícios.
Uso: python3 tests/diagnostico-4_123_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json,re
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9640'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
LUM="s=>{const p=x=>{const v=getComputedStyle(document.querySelector(s))[x].match(/[\\d.]+/g).slice(0,3).map(c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};return [p('backgroundColor'),p('color')]}"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,w,h,t in [('computador escuro',1280,800,'d'),('celular escuro',390,844,'d'),('celular claro',390,844,'l')]:
      c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if FOTOS else 1,timezone_id='America/Sao_Paulo',permissions=['clipboard-read','clipboard-write']); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.add_init_script("if(!localStorage.getItem('loc6t')){localStorage.setItem('loc6t','%s');localStorage.setItem('vops_diag_sessao',JSON.stringify({velha:{t:Date.now()-6e5,p:['2 s antes: abriu Voos'],e:'com internet'}}));localStorage.setItem('loc6i',JSON.stringify([{id:'a1',t:'MV26 Jinx de Zaun'},{id:'a2'}]));localStorage.setItem('loc6_a1','{\"m\":{}}')}"%t)
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_function("!!(window.VOPSDiagnostics&&window.VOPSUso&&window.VOPSPendencias)"); pg.wait_for_timeout(600); pg.evaluate("document.getElementById('vops-splash')?.remove();document.documentElement.removeAttribute('data-vops-gate');document.getElementById('vops-gate')?.remove()")
      pg.evaluate("()=>{for(let i=0;i<3;i++){console.error('V-OPS · Teste:',new TypeError('falhou aqui'));VOPSDiagnostics.log('INFO','TESTE','meio '+i)};const D=VOPSDiagnostics.getEntries();VOPSDiagnostics.log('WARN','MINHA FOLHA','recusada','motivo em texto')}")
      pg.evaluate("nav('voos')"); pg.evaluate("document.getElementById('vops-diag-open').click()"); pg.wait_for_timeout(1500)
      f,x=pg.evaluate(LUM,'#vops-diag-panel .vdg-card'); ct=(max(f,x)+.05)/(min(f,x)+.05); ok(f'{nome}: fundo segue o modo e o texto tem contraste',(f<.1)==(t=='d') and ct>7,(f,x,ct))
      bt=pg.evaluate(LUM,'#vops-diag-panel [data-vdg-baixa]'); ok(f'{nome}: botões também',(bt[0]<.1)==(t=='d'),bt)
      L=pg.locator('#vops-diag-list'); tx=L.inner_text(); ok(f'{nome}: o mesmo erro vira um cartão só','3 vezes' in tx and tx.count('falhou aqui')==1,tx[:700])
      ok(f'{nome}: fechamento de repente aparece','fechou de repente' in tx,tx[:900]); ok(f'{nome}: sem rolagem lateral',pg.evaluate("(()=>{const l=document.getElementById('vops-diag-list');return l.scrollWidth<=l.clientWidth&&document.documentElement.scrollWidth<=innerWidth})()"))
      if FOTOS: pg.screenshot(path=f'{FOTOS}/{nome.replace(" ","-")}-problemas.png')
      pg.click('[data-vdg-aba=teste]'); pg.wait_for_function("!/Testando…/.test(document.getElementById('vops-diag-list').textContent)",timeout=30000); tx=pg.evaluate("[...document.querySelectorAll('#vops-diag-list article')].map(x=>x.textContent).join(' ')")
      ok(f'{nome}: teste acha voo sem dados',re.search(r'Voos salvos.*2 na lista, 1 sem os dados',tx.replace('\n',' ')),tx); ok(f'{nome}: teste cobre tudo',all(q in tx for q in ['Internet e site','Versão','Nuvem','Espaço','Banco','Relógio','sem internet','Permissões','Pendências']) and 'Não respondeu' not in tx,tx)
      if FOTOS: pg.screenshot(path=f'{FOTOS}/{nome.replace(" ","-")}-teste.png')
      pg.click('[data-vdg-aba=tudo]'); tx=L.inner_text(); ok(f'{nome}: abertura numa linha e tela com nome',tx.count('Abriu o V-OPS')==1 and 'Abriu Voos.' in tx and 'inicializado' not in tx,tx[:600])
      pg.fill('.vdg-busca','folha'); ok(f'{nome}: busca',L.locator('article').count()==1 and 'motivo em texto' in L.inner_text(),L.inner_text())
      if FOTOS: pg.fill('.vdg-busca',''); pg.screenshot(path=f'{FOTOS}/{nome.replace(" ","-")}-tudo.png')
      pg.click('[data-vdg-copy]'); pg.wait_for_timeout(200); r=pg.evaluate('navigator.clipboard.readText()'); ok(f'{nome}: relatório completo e sem nome de passageiro',all(q in r for q in ['TESTE DO APARELHO','PROBLEMAS (','LINHA DO TEMPO (','Leituras da nuvem']) and 'Jinx' not in r,r[:900])
      if FOTOS: open(f'{FOTOS}/exemplo.txt','w').write(r)
      with pg.expect_download() as dl: pg.click('[data-vdg-baixa]')
      ok(f'{nome}: baixa o TXT',dl.value.suggested_filename.startswith('v-ops-diagnostico-'))
      pg.mouse.click(3,3) if w>900 else pg.click('[data-vdg-close]'); ok(f'{nome}: fecha',pg.evaluate("document.getElementById('vops-diag-panel').hidden"))
      if t=='l': c.close(); continue
      # lento, tela em branco, limite de registros, marca de sessão
      ok(f'{nome}: marca da sessão só enquanto aberto',pg.evaluate("Object.keys(JSON.parse(localStorage.vops_diag_sessao)).length")==1); pg.evaluate("dispatchEvent(new Event('pagehide'))"); ok(f'{nome}: saiu direito, sem marca',pg.evaluate("localStorage.vops_diag_sessao===undefined"))
      pg.evaluate("VOPSDiagnostics.tela('Teste');document.getElementById('app').innerHTML='<div></div>'"); pg.wait_for_timeout(2700); ok(f'{nome}: tela em branco é registrada',pg.evaluate("VOPSDiagnostics.getEntries().some(e=>e.area==='TELA VAZIA')"))
      pg.evaluate("()=>{for(let i=0;i<450;i++)VOPSDiagnostics.log('INFO','X','n'+i)}"); ok(f'{nome}: lotou, o erro fica',pg.evaluate("(()=>{const e=VOPSDiagnostics.getEntries();return e.length<=400&&e.some(x=>/falhou aqui/.test(x.message))})()"))
      pg.evaluate("localStorage.setItem('enche','x'.repeat(4600000))"); r=pg.evaluate("VOPSDiagnostics.testar().then(t=>t.R.find(x=>/Espaço/.test(x.t)))"); ok(f'{nome}: espaço enchendo avisa',r['k']=='atencao' and 'enchendo' in r['d'],r)
      pg.evaluate("()=>{const k=VOPSCloud.core;VOPSCloud._setUser({uid:'u',email:'vi@zaun.test'});VOPSDiagnostics.clear();VOPSCloud.limiteBateu()}"); e=pg.evaluate("VOPSDiagnostics.getEntries()"); ok(f'{nome}: pausa da nuvem entra uma vez',len([q for q in e if 'entrou em pausa' in q['message']])==1,e)
      c.close()
    b.close()
finally: srv.terminate()
ok('sem erro de JavaScript',not errs,errs); print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
