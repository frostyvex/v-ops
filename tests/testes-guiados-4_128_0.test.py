"""V-OPS 4.128.0: testes automáticos novos e testes com você no painel de diagnóstico. Dados fictícios.
Uso: python3 tests/testes-guiados-4_128_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json,re
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9660'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
FF='Mozilla/5.0 (Android 16; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0'; SA='Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36'; IP='Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'
IDS="VOPSTestes.lista().map(x=>x.t.id)"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def abre(w,h,t='d',ua=None):
      c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if FOTOS else 1,timezone_id='America/Sao_Paulo',user_agent=ua,permissions=['clipboard-read','clipboard-write','notifications']); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.add_init_script("localStorage.getItem('loc6t')||localStorage.setItem('loc6t','%s')"%t)
      pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_function("!!(window.VOPSTestes&&window.VOPSDiagnostics&&window.VOPSUso)"); pg.wait_for_timeout(600)
      pg.evaluate("document.getElementById('vops-splash')?.remove();document.documentElement.removeAttribute('data-vops-gate');document.getElementById('vops-gate')?.remove()"); return c,pg
    for nome,w,h,t,ua in [('computador',1280,800,'d',None),('celular',360,780,'d',FF),('celular claro',390,844,'l',SA)]:
      c,pg=abre(w,h,t,ua); antes=pg.evaluate("Object.keys(localStorage).filter(k=>/^loc6/.test(k)).sort().join()")
      R=pg.evaluate("VOPSDiagnostics.testar().then(t=>t.R)"); P={x['t']:x for x in R}
      for q in ['Leitor de manifesto em texto','Leitor de manifesto em XML','Leitor de PDF','Imagem do desembarque','Scripts repetidos','Velocidade','Tela']: ok(f'{nome}: {q}',P.get(q,{}).get('k')=='ok',P.get(q))
      ok(f'{nome}: todos responderam',not [x for x in R if 'Não respondeu' in x['d'] or x['k'] not in ('ok','atencao','problema','info')] and len(R)>25,R)
      ok(f'{nome}: testar não mexe nos voos nem na configuração',pg.evaluate("Object.keys(localStorage).filter(k=>/^loc6/.test(k)).sort().join()")==antes)
      pg.evaluate("VOPSDiagnostics.testar()"); pg.wait_for_timeout(1500); E=pg.evaluate("VOPSDiagnostics.getEntries()"); ok(f'{nome}: resumo entra no registro uma vez',len([e for e in E if e['area']=='TESTE' and 'OK, problema em' in e['message']])==1,E)
      pg.evaluate("VOPSDiagnostics.open()"); pg.click('[data-vdg-aba=teste]'); pg.wait_for_timeout(1500); L=pg.locator('#vops-diag-list')
      ok(f'{nome}: blocos começam recolhidos',pg.locator('[data-cod=auto-ok]').count()==1 and not pg.evaluate("document.querySelector('[data-cod=auto-ok]').open"))
      if FOTOS: pg.screenshot(path=f'{FOTOS}/{nome.replace(" ","-")}-1.png')
      ids=pg.evaluate(IDS); ok(f'{nome}: só testes deste aparelho',{'computador':'pdf-abrir' in ids and 'pdf-compartilhar' not in ids and 'instalado' not in ids,'celular':'pdf-compartilhar' not in ids and 'pdf-abrir' not in ids,'celular claro':'pdf-compartilhar' in ids}[nome] and not {'safari','safari-script','pdf-atalho'}&set(ids),ids)
      # abre, roda, marca que não funcionou
      pg.evaluate("document.querySelector('[data-cod=\"g-Imagem e mensagens\"]').open=true;document.querySelector('[data-cod=t-img-copiar]').open=true"); pg.wait_for_timeout(100)
      pg.click('[data-cod=t-img-copiar] [data-vdg-faz]'); pg.wait_for_function("/aceitou copiar/.test(document.querySelector('[data-diz=img-copiar]').textContent)"); ok(f'{nome}: copiar põe mesmo uma imagem',pg.evaluate("navigator.clipboard.read().then(r=>r[0].types.includes('image/png'))"))
      pg.click('[data-cod=t-img-copiar] [data-vdg-nega]'); pg.wait_for_selector('[data-cod=t-img-copiar] [data-vdg-nao]')
      if FOTOS: pg.evaluate("document.querySelector('[data-cod=t-img-copiar]').scrollIntoView()"); pg.screenshot(path=f'{FOTOS}/{nome.replace(" ","-")}-2.png')
      ok(f'{nome}: sem rolagem lateral',pg.evaluate("(()=>{const l=document.getElementById('vops-diag-list');return l.scrollWidth<=l.clientWidth})()")); al=pg.evaluate("[...document.querySelectorAll('#vops-diag-list button')].filter(x=>x.offsetParent&&x.offsetHeight<40).length"); ok(f'{nome}: botões com 40px ou mais',al==0,al)
      pg.click('[data-cod=t-img-copiar] [data-vdg-nao="Colou vazio"]'); pg.wait_for_timeout(100); ok(f'{nome}: o bloco continua aberto depois de marcar',pg.evaluate("document.querySelector('[data-cod=t-img-copiar]').open") and 'Não funcionou' in pg.locator('[data-cod=t-img-copiar]').inner_text())
      r=pg.evaluate('VOPSDiagnostics.texto()'); v=pg.evaluate('VOPS_VERSAO')
      ok(f'{nome}: relatório diz o que falhou, quando, versão, resposta e o esperado',re.search(r'\[NÃO FUNCIONOU\] Imagem e mensagens · Copiar a imagem do desembarque: Colou vazio \| \d\d/\d\d/\d{4}, \d\d:\d\d, versão '+re.escape(v)+r' \| o aparelho respondeu: O navegador aceitou copiar\. \| era para a imagem inteira',r),r[:3500]); ok(f'{nome}: falha vira problema com código',re.search(r'\d+\. E-\w+ · Precisa de conserto\n   \[TESTE COM VOCÊ\] Não funcionou: Copiar a imagem do desembarque\. Colou vazio\.',r),r[-2500:]); ok(f'{nome}: automáticos no relatório, os piores primeiro','[NÃO SE APLICA]' in r and r.index('[OK]')<r.index('[NÃO SE APLICA]'))
      pg.click('[data-cod=t-img-copiar] [data-vdg-sim]'); pg.wait_for_timeout(100); ok(f'{nome}: refez e funcionou, o problema fecha',pg.evaluate("VOPSDiagnostics.problemas().filter(g=>/TESTE COM/.test(g.item.area)).every(g=>g.parou)") and '[FUNCIONOU] Imagem e mensagens · Copiar a imagem' in pg.evaluate('VOPSDiagnostics.texto()'))
      pg.reload(); pg.wait_for_function("!!window.VOPSTestes"); ok(f'{nome}: resposta continua depois de recarregar',pg.evaluate("VOPSTestes.lista().find(x=>x.t.id==='img-copiar').r.r")=='sim')
      c.close()
    # iPhone e falta confirmar do administrador
    c,pg=abre(390,844,'d',IP); ids=pg.evaluate(IDS); ok('iPhone no Safari: testes dele','safari-script' in ids and 'pdf-atalho' in ids and 'safari' not in ids,ids)
    pg.evaluate("VOPSCloud.isAdmin=()=>true"); ok('falta confirmar aparece para quem administra',pg.evaluate("VOPSTestes.lista().some(x=>x.t.id==='radar'&&x.falta)")); 
    pg.evaluate("VOPSDiagnostics.open()"); pg.click('[data-vdg-aba=teste]'); pg.wait_for_timeout(300); ok('falta confirmar vem aberto e primeiro',pg.evaluate("(()=>{const d=document.querySelector('[data-cod^=g-]');return d.dataset.cod==='g-Falta confirmar'&&d.open})()"))
    pg.evaluate("VOPSTestes.marca('radar','nao','O FlightAware não abriu')"); ok('marcado, continua à vista até fechar o app',pg.evaluate("VOPSTestes.lista().some(x=>x.t.id==='radar'&&x.falta&&x.r)"))
    d=pg.evaluate("(async()=>{const f=VOPSTestes.pdfTeste();return [f.type,(await PDFX.extract(new Uint8Array(await f.arrayBuffer()))).text]})()"); q=pg.evaluate("t=>{const r=parse(t);return [r.ida.length,r.ret.length]}",d[1]); ok('o PDF de teste dá voo certo no leitor',q==[2,1],(q,d))
    e=pg.evaluate("(async()=>{VOPSTestes.guiados.push({id:'zz',g:'Tela',t:'Quebra',p:[],certo:'x',nao:[],faz:[['b',()=>Promise.reject(new DOMException('negado','NotAllowedError'))]]});return VOPSTestes.roda('zz',0)})()"); ok('recusa do navegador fica clara',e=='O navegador recusou: NotAllowedError, negado.',e)
    G=pg.evaluate("VOPSTestes.guiados.filter(t=>t.id!=='zz').map(t=>({id:t.id,ok:!!(t.g&&t.t&&t.p.length&&t.certo&&t.nao.length),x:VOPSUso.limpa('Não funcionou: '+t.t+'. '+t.nao.join('. '))}))"); ok('ids únicos e completos',len({g['id'] for g in G})==len(G) and all(g['ok'] for g in G),G); ruim=[g for g in G if '[nome]' in g['x'] or '…' in g['x']]; ok('a limpeza do administrador não apaga o nome do teste',not ruim,ruim)
    c.close(); b.close()
finally: srv.terminate()
ok('sem erro de JavaScript',not errs,errs); print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
