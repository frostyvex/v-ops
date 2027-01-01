"""V-OPS 4.114.0 (V-Drops 0.3.22): falha dentro do formulário do Teams chega ao registro de erros do V-OPS, sem valores.
Script de verdade, formulário falso sem o campo Aeronave. Nomes fictícios. Uso: python3 tests/erros-formulario-4_114_0.test.py <pasta-do-app>"""
import sys,os,json
base=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vdrops-salvo-4_95_0.test.py'),encoding='utf8').read()
exec(base[:base.index('with sync_playwright()')].split('"""',2)[2])   # página, script e servidor do outro teste
PAGINA=PAGINA.replace('<p><input aria-label="Aeronave"></p>','').replace('</body>','')+'<script>setTimeout(()=>{throw new Error("coisa da Microsoft")},2500)</script>'
with sync_playwright() as pw:
  b=pw.chromium.launch(); gm={}; c=b.new_context(viewport={'width':390,'height':700},service_workers='block'); c.route('**/*',serve)
  c.expose_function('gmGet_',lambda k:gm.get(k)); c.expose_function('gmSet_',lambda k,v:gm.__setitem__(k,v)); c.expose_function('gmDel_',lambda k:gm.pop(k,None) and None)
  def nova(u):
    p=c.new_page(); p.set_default_timeout(9000); p.on('pageerror',lambda e:errs.append(str(e))); p.goto(u); p.evaluate(GM+US); return p
  K='vops-assistant-form-errors-v1'
  pg=nova(APP); pg.evaluate(SEED); pg.goto(APP); pg.wait_for_timeout(400); pg.evaluate(G); pg.evaluate(GM+US)
  pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(200); pg.evaluate("VDrops.open()"); pg.click('#vd-send'); pg.wait_for_selector('#vd-form-link'); pg.click('#vd-close')
  p=nova(FORM); p.wait_for_selector(H+'#fill'); p.wait_for_timeout(1500); ok('abrir o formulário sem falha não guarda nada',K not in gm,gm.get(K))
  p.click(H+'#fill'); p.wait_for_timeout(6000); L=json.loads(gm.get(K) or '[]'); ok('campo que sumiu é guardado',any('não localizado: Aeronave' in x['message'] for x in L),L)
  ok('erro da página da Microsoft não entra',any('Microsoft' in e for e in errs) and 'Microsoft' not in json.dumps(L),L); errs[:]=[e for e in errs if 'Microsoft' not in e]
  s=json.dumps(L,ensure_ascii=False); nome=json.loads(gm['vops-assistant-live-payload-v1'])['fields']; vals=[str(v) for v in nome.values() if isinstance(v,str) and len(v)>4]
  ok('nenhum valor de campo é guardado',vals and not any(v in s for v in vals),[v for v in vals if v in s]); p.close()
  pg.evaluate("VOPSDiagnostics.clear();window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(500)
  e=[x for x in pg.evaluate("VOPSDiagnostics.getEntries()") if 'FORMULÁRIO ·' in x['area'] and 'Aeronave' in x['message']]
  ok('chega ao V-OPS uma vez, com passos e estado de lá',len(e)==1 and e[0]['ctx']['passos'] and 'no formulário do Teams da MV27' in e[0]['ctx']['estado'],e); ok('a fila esvazia',K not in gm)
  r=[x for x in pg.evaluate("Object.values(Object.values(JSON.parse(localStorage.getItem('vops_uso_v1')))[0])[0].erros") if 'Aeronave' in x['m']]; ok('entra no resumo do administrador',r and pg.evaluate("e=>VOPSUso.explica(e).k",r[0])=='defeito' and 'MV27' in r[0]['est'],r)
  pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(300); ok('não repete',sum('Aeronave' in x['message'] and 'FORMULÁRIO ·' in x['area'] for x in pg.evaluate("VOPSDiagnostics.getEntries()"))==1)
  ok('sem erro de JavaScript',not errs,errs); b.close()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
