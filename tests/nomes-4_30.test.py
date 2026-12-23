"""Teste 4.30.0 no navegador: nome e sobrenome em OUTRA ORDEM (comum em nomes japoneses) ao ler a OS, a lista do rádio e a colagem no Retorno.
Uso: python3 tests/nomes-4_30.test.py <pasta-do-app> [porta]   (Chromium/Playwright)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8971'
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
SETUP="""()=>{home();ex();go();S.ok=true;S.tab='md';
 S.ret=[{n:'Aya Kawakubo',e:'Modec',c:''},{n:'Tetsu Shimizu',e:'Modec',c:''},{n:'Hong Min-Woo',e:'Modec',c:''}];
 S.ida=[{n:'Julsimario Vieira De Jesus',e:'Priner',c:''},{n:'Ana Silva',e:'Acme',c:''}];S.cars=[];S.radio=null;save();app()}"""
LISTA=['Aya Kawakubo','Tetsu Shimizu','Hong Min-Woo','Julsimario Vieira De Jesus','Ana Silva','Ana Souza Silva','Nao Tanabe','José da Silva Neto']
FN="l=>{const f=fn(l,%s);return f?f[0]:null}"%str(LISTA)
ROWS="S.pp.rows.map(r=>[r.n,r.c,r.d,!!r.u])"
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate(SPLASH)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(700); pg.evaluate(G); pg.evaluate(SPLASH)
    f=lambda l: pg.evaluate(FN,l)
    # ---- casamento de nomes (função fn)
    ok('mesma ordem da lista continua casando',f('144 AYA KAWAKUBO NITEROI')=='Aya Kawakubo' and f('C-150 Julsimario Vieira de Jesus RODOVIARIA')=='Julsimario Vieira De Jesus')
    ok('sobrenome + nome (ordem invertida) casa com o nome da lista',f('144 KAWAKUBO AYA NITEROI')=='Aya Kawakubo' and f('SHIMIZU TETSU 150 GALEAO')=='Tetsu Shimizu')
    ok('com hífen, partículas, acento e vírgula',f('150 MIN WOO HONG')=='Hong Min-Woo' and f('150 JESUS JULSIMARIO VIEIRA')=='Julsimario Vieira De Jesus' and f('150 TANABE, NAO - Niterói')=='Nao Tanabe' and f('150 SILVA NETO, JOSÉ DA')=='José da Silva Neto')
    ok('NÃO confunde pessoas diferentes ("Ana Souza Silva" ≠ "Ana Silva")',f('144 ANA SOUZA SILVA')=='Ana Souza Silva' and f('144 ANA SILVA')=='Ana Silva' and f('144 ANA SOUZA') is None)
    ok('NÃO casa se as palavras estão separadas por outras palavras, nem nome de uma palavra só',f('AYA 144 NITEROI KAWAKUBO') is None and pg.evaluate("fn('144 MADONNA GALEAO',['Madonna Silva'])")is None)
    ok('achaNome acha em qualquer ordem e devolve o nome da lista',pg.evaluate("achaNome(%s,'SHIMIZU TETSU')"%str(LISTA))=='Tetsu Shimizu' and pg.evaluate("achaNome(%s,'Souza Ana')"%str(LISTA)) is None)
    # ---- lendo a OS no app
    pg.evaluate(SETUP); pg.evaluate("t=>{document.querySelector('#os').value=t;rOS()}","144 | KAWAKUBO AYA | Niterói\n150 | SHIMIZU TETSU | Galeão\n150 | MIN WOO HONG | Galeão")
    r=pg.evaluate(ROWS)
    ok('OS "144 | SOBRENOME NOME | destino": cada pessoa volta com o nome CERTO da lista, carro e destino',r==[['Aya Kawakubo','144','Niterói',False],['Tetsu Shimizu','150','Aeroporto Galeão - GIG',False],['Hong Min-Woo','150','Aeroporto Galeão - GIG',False]],str(r))
    pg.evaluate(SETUP); pg.evaluate("t=>{document.querySelector('#os').value=t;rOS()}","DESEMBARQUE\nVTR 144\nKAWAKUBO AYA\nNITEROI\nDESEMBARQUE\nVTR 150\nTETSU SHIMIZU GALEAO\nJESUS JULSIMARIO VIEIRA GALEAO")
    r=pg.evaluate(ROWS)
    ok('OS em bloco (VTR + nome + destino): ninguém some e todos voltam com o nome da lista',r==[['Aya Kawakubo','144','Niterói',False],['Tetsu Shimizu','150','Aeroporto Galeão - GIG',False],['Julsimario Vieira De Jesus','150','Aeroporto Galeão - GIG',False]],str(r))
    pg.evaluate(SETUP); pg.evaluate("t=>{document.querySelector('#os').value=t;rOS()}","144 | AYA KAWAKUBO | Niterói\n150 | TETSU SHIMIZU | Galeão")
    r=pg.evaluate(ROWS)
    ok('OS na mesma ordem da lista: resultado igual ao de antes',r==[['Aya Kawakubo','144','Niterói',False],['Tetsu Shimizu','150','Aeroporto Galeão - GIG',False]],str(r))
    # montar os cartões a partir da prévia
    pg.evaluate("okOS()"); pg.wait_for_timeout(300)
    c=pg.evaluate("S.cars.map(c=>[c.n,c.p.map(p=>p.n+'|'+p.d)])")
    ok('"Montar cartões" usa os nomes da lista (sem duplicar pessoa)',c==[['144',['Aya Kawakubo|Niterói']],['150',['Tetsu Shimizu|Aeroporto Galeão - GIG']]],str(c))
    # ---- lista do rádio e colagem no Retorno
    pg.evaluate(SETUP)
    rd=pg.evaluate("()=>parseRd('SHIMIZU TETSU | MODEC\\nKAWAKUBO AYA\\tMODEC\\nMIN WOO HONG | MODEC',false).out.map(x=>[x.n,!!x.fora])")
    ok('lista do rádio com nome invertido: reconhece no manifesto e usa o nome do manifesto',rd==[['Tetsu Shimizu',False],['Aya Kawakubo',False],['Hong Min-Woo',False]],str(rd))
    rw=pg.evaluate("()=>parseRaw('SHIMIZU TETSU\\tMODEC\\nKAWAKUBO AYA\\tMODEC').out.map(x=>[x.n,!!x.dup])")
    ok('colar lista no Retorno: pessoa já existente com nome invertido NÃO vira passageiro duplicado',rw==[['Tetsu Shimizu',True],['Aya Kawakubo',True]],str(rw))
    ok('sem erro de JavaScript em todo o fluxo',not errs,str(errs))
    b.close()
finally:
  srv.terminate()
print(f"\n{sum(res)}/{len(res)} verificações passaram"); sys.exit(0 if all(res) else 1)
