"""Teste 4.75.0: manifesto copiado no Drive ou no Xodo, do jeito que a cópia chega. Nomes fictícios (tests/manifestos/s15 a s21).
Uso: python3 tests/manifestos-copiados-4_75_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,os,json,unicodedata
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9340'
D=os.path.join(ROOT,'tests','manifestos'); le=lambda f:open(os.path.join(D,f),encoding='utf-8').read()
P="t=>{const o=parse(t,'');return {m:o.m,ida:o.ida,ret:o.ret,al:o.al}}"
NE="t=>{const o=parse(t,'');return ['ida','ret'].map(k=>o[k].map(p=>[p.n,p.e]))}"
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700)
    pg.evaluate("document.getElementById('vops-gate')?.remove();document.documentElement.removeAttribute('data-vops-gate')")
    dois=le('s15_drive_equinor_dois_voos.txt'); i=dois.index('FLIGHT MANIFEST',50); v1,v2=dois[:i],dois[i:]
    drive={'Equinor':v1,'Equinor com escala':v2,'Total com escala':le('s18_drive_total_NO102_carga.txt'),'Petrobras':le('s20_drive_petrobras.txt')}
    xodo={'Equinor':'s16_xodo_equinor_BAC.txt','Equinor com escala':'s17_xodo_equinor_west_saturn.txt','Total com escala':'s19_xodo_total_NO102.txt','Petrobras':'s21_xodo_petrobras.txt'}
    for n,t in drive.items():
        a=pg.evaluate(NE,t); x=pg.evaluate(NE,le(xodo[n]))
        ok(f'{n}: Drive e Xodo dão os mesmos nomes e empresas, na mesma ordem',a==x and a[0] and a[1],f'{a}\n{x}')
        base=pg.evaluate(P,t)
        for v,u in {'espaço inseparável':t.replace(' ','\u00a0'),'tabulação':t.replace(' ',' \t'),'quebra do Windows':t.replace('\n','\r\n'),'linhas em branco':t.replace('\n','\n\n'),'acento separado':unicodedata.normalize('NFD',t),'sem quebra de linha':t.replace('\n',' ')}.items():
            r=pg.evaluate(P,u); ok(f'{n}: {v} não muda a leitura',r==base,json.dumps(r,ensure_ascii=False)[:600])
    import re
    q=re.sub(r' (DO BRASI|OPERAÇÃO)',r'\n\1',re.sub(r'(XK\d+|-) M ',r'\1\nM ',drive['Petrobras']))
    ok('Petrobras: linha do passageiro quebrada no meio não muda a leitura',pg.evaluate(P,q)==pg.evaluate(P,drive['Petrobras']))
    mil=v1.replace('Production Supervisor','Production\nCargo Supervisor'); ok('cargo que começa com "Cargo" na linha de baixo não corta a lista',len(pg.evaluate(P,mil)['ida'])==12)
    # dois voos no mesmo texto: pergunta qual
    abre=lambda:(pg.evaluate("ID='';S={};home()"),pg.wait_for_timeout(300),pg.evaluate("t=>{document.querySelector('#mt').value=t;go()}",dois),pg.wait_for_timeout(300))
    abre(); bt="[...document.querySelectorAll('#pdfst button')]"
    ok('dois voos colados: pergunta qual ler e ainda não cria o voo',pg.evaluate(bt+".length===2&&!ID&&/O texto colado tem 2/.test(document.querySelector('#pdfst').textContent)"))
    pg.evaluate(bt+"[1].click()"); pg.wait_for_timeout(500)
    ok('escolher o segundo abre a conferência dele',pg.evaluate("S.m.etd==='14:00'&&S.ida.length===3&&S.ret.length===3&&document.querySelector('#app').textContent.includes('Conferir')"))
    abre(); pg.evaluate(bt+"[0].click()"); pg.wait_for_timeout(500)
    ok('escolher o primeiro lê 12 e 11',pg.evaluate("S.m.etd==='10:05'&&S.ida.length===12&&S.ret.length===11"))
    ok('sem erro na página',not errs,str(errs)); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
