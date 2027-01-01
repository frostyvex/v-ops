"""Teste 4.30.0 no navegador: nome e sobrenome em OUTRA ORDEM (comum em nomes japoneses) ao ler a OS, a lista do rádio e a colagem no Retorno.
Uso: python3 tests/nomes-4_30.test.py <pasta-do-app> [porta]   (Chromium/Playwright)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8971'
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
SETUP="""()=>{home();ex();go();S.ok=true;S.tab='md';
 S.ret=[{n:'Mei Hatsume',e:'Modec',c:''},{n:'Armin Arlert',e:'Modec',c:''},{n:'Park Chan-Yeol',e:'Modec',c:''}];
 S.ida=[{n:'Warwick Lobao De Zaun',e:'Priner',c:''},{n:'Ana Silva',e:'Acme',c:''}];S.cars=[];S.radio=null;S.desModec='sim';save();app()}"""
LISTA=['Mei Hatsume','Armin Arlert','Park Chan-Yeol','Warwick Lobao De Zaun','Ana Silva','Ana Souza Silva','Rui Ayaki','José da Silva Neto']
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
    ok('mesma ordem da lista continua casando',f('144 MEI HATSUME NITEROI')=='Mei Hatsume' and f('C-150 Warwick Lobao de Zaun RODOVIARIA')=='Warwick Lobao De Zaun')
    ok('sobrenome + nome (ordem invertida) casa com o nome da lista',f('144 HATSUME MEI NITEROI')=='Mei Hatsume' and f('ARLERT ARMIN 150 GALEAO')=='Armin Arlert')
    ok('com hífen, partículas, acento e vírgula',f('150 CHAN YEOL PARK')=='Park Chan-Yeol' and f('150 ZAUN WARWICK LOBAO')=='Warwick Lobao De Zaun' and f('150 AYAKI, RUI - Niterói')=='Rui Ayaki' and f('150 SILVA NETO, JOSÉ DA')=='José da Silva Neto')
    ok('NÃO confunde pessoas diferentes ("Ana Souza Silva" ≠ "Ana Silva")',f('144 ANA SOUZA SILVA')=='Ana Souza Silva' and f('144 ANA SILVA')=='Ana Silva' and f('144 ANA SOUZA') is None)
    ok('NÃO casa se as palavras estão separadas por outras palavras, nem nome de uma palavra só',f('MEI 144 NITEROI HATSUME') is None and pg.evaluate("fn('144 MADONNA GALEAO',['Madonna Silva'])")is None)
    ok('achaNome acha em qualquer ordem e devolve o nome da lista',pg.evaluate("achaNome(%s,'ARLERT ARMIN')"%str(LISTA))=='Armin Arlert' and pg.evaluate("achaNome(%s,'Souza Ana')"%str(LISTA)) is None)
    # ---- lendo a OS no app
    pg.evaluate(SETUP); pg.evaluate("t=>{document.querySelector('#os').value=t;rOS()}","144 | HATSUME MEI | Niterói\n150 | ARLERT ARMIN | Galeão\n150 | CHAN YEOL PARK | Galeão")
    r=pg.evaluate(ROWS)
    ok('OS "144 | SOBRENOME NOME | destino": cada pessoa volta com o nome CERTO da lista, carro e destino',r==[['Mei Hatsume','144','Niterói',False],['Armin Arlert','150','Aeroporto Galeão - GIG',False],['Park Chan-Yeol','150','Aeroporto Galeão - GIG',False]],str(r))
    pg.evaluate(SETUP); pg.evaluate("t=>{document.querySelector('#os').value=t;rOS()}","DESEMBARQUE\nVTR 144\nHATSUME MEI\nNITEROI\nDESEMBARQUE\nVTR 150\nARMIN ARLERT GALEAO\nZAUN WARWICK LOBAO GALEAO")
    r=pg.evaluate(ROWS)
    ok('OS em bloco (VTR + nome + destino): ninguém some e todos voltam com o nome da lista',r==[['Mei Hatsume','144','Niterói',False],['Armin Arlert','150','Aeroporto Galeão - GIG',False],['Warwick Lobao De Zaun','150','Aeroporto Galeão - GIG',False]],str(r))
    pg.evaluate(SETUP); pg.evaluate("t=>{document.querySelector('#os').value=t;rOS()}","144 | MEI HATSUME | Niterói\n150 | ARMIN ARLERT | Galeão")
    r=pg.evaluate(ROWS)
    ok('OS na mesma ordem da lista: resultado igual ao de antes',r==[['Mei Hatsume','144','Niterói',False],['Armin Arlert','150','Aeroporto Galeão - GIG',False]],str(r))
    # montar os cartões a partir da prévia
    pg.evaluate("okOS()"); pg.wait_for_timeout(300)
    c=pg.evaluate("S.cars.map(c=>[c.n,c.p.map(p=>p.n+'|'+p.d)])")
    ok('"Montar cartões" usa os nomes da lista (sem duplicar pessoa)',c==[['144',['Mei Hatsume|Niterói']],['150',['Armin Arlert|Aeroporto Galeão - GIG']]],str(c))
    # ---- lista do rádio e colagem no Retorno
    pg.evaluate(SETUP)
    rd=pg.evaluate("()=>parseRd('ARLERT ARMIN | MODEC\\nHATSUME MEI\\tMODEC\\nCHAN YEOL PARK | MODEC',false).out.map(x=>[x.n,!!x.fora])")
    ok('lista do rádio com nome invertido: reconhece no manifesto e usa o nome do manifesto',rd==[['Armin Arlert',False],['Mei Hatsume',False],['Park Chan-Yeol',False]],str(rd))
    rw=pg.evaluate("()=>parseRaw('ARLERT ARMIN\\tMODEC\\nHATSUME MEI\\tMODEC').out.map(x=>[x.n,!!x.dup])")
    ok('colar lista no Retorno: pessoa já existente com nome invertido NÃO vira passageiro duplicado',rw==[['Armin Arlert',True],['Mei Hatsume',True]],str(rw))
    ok('sem erro de JavaScript em todo o fluxo',not errs,str(errs))
    b.close()
finally:
  srv.terminate()
print(f"\n{sum(res)}/{len(res)} verificações passaram"); sys.exit(0 if all(res) else 1)
