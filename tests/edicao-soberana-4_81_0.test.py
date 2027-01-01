"""4.81.0: o que a pessoa edita vale mais que qualquer manifesto lido depois; link com # nunca abre o cadastro como voo.
Nomes fictícios. Uso: python3 tests/edicao-soberana-4_81_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,re,json,os
import _apoio
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9780'
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
U='http://localhost:'+PORT+'/index.html'; res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
M=open(os.path.join(ROOT,'tests/manifestos/s01_comitiva_14h_SBMI.txt'),encoding='utf-8').read()
LIMPA="document.getElementById('vops-gate')?.remove();document.getElementById('vops-splash')?.remove();delete document.documentElement.dataset.vopsGate"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':1100,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    def abre(h=''):
        pg.goto(U+'?z='+str(time.time())+h); pg.wait_for_timeout(700); pg.evaluate(LIMPA)
    def le(t):
        abre(); pg.evaluate("nav('novo')"); pg.fill('#mt',t); pg.evaluate("go()")
    P="n=>{const p=[...S.ida,...S.ret].find(x=>x.n===n);return p&&{e:p.e,c:p.c,t:p.t||'',d:p.d||'',mem:p.mem||0}}"
    le(M); A=pg.evaluate("S.ida[0].n"); orig=pg.evaluate(P,A)
    # 1. corrigir na tela Conferir
    i=pg.locator('.rvp .row').first.locator('input').nth(1); i.fill('Ambipar')
    ok('corrigir em Conferir só guarda ao confirmar',pg.evaluate("Object.keys(LS('loc6_pm')).length")==0)
    pg.click('button:has-text("Confirmar")'); pg.wait_for_timeout(200)
    ok('Conferir: empresa corrigida fica no voo',pg.evaluate(P,A)['e']=='Ambipar' and pg.evaluate(P,A)['mem']==1,pg.evaluate(P,A))
    ok('Conferir: cargo do manifesto não vira edição',pg.evaluate("Object.values(LS('loc6_pm')).map(v=>[v.e,v.c||''])")==[['Ambipar','']],pg.evaluate("LS('loc6_pm')"))
    le(M); ok('manifesto lido depois não troca a empresa',pg.evaluate(P,A)['e']=='Ambipar' and pg.evaluate(P,A)['c']==orig['c'],pg.evaluate(P,A))
    le(M.replace('30/11/2026','30/11/2027')); ok('nem um manifesto de data posterior',pg.evaluate(P,A)['e']=='Ambipar',pg.evaluate(P,A))
    # 2. só outra edição troca
    pg.click('button:has-text("Confirmar")'); pg.evaluate("ed('ida',0)"); pg.fill('#eeida0','Fratelli'); pg.evaluate("sv('ida',0)")
    le(M); ok('a edição mais nova, pelo lápis, é a que vale',pg.evaluate(P,A)['e']=='Fratelli',pg.evaluate(P,A))
    # 3. voo que já tinha a empresa velha, completado com manifesto depois da edição feita em outro voo
    r=pg.evaluate("""()=>{const base=(e,x)=>({m:{},man:{troca:'',ns:{sel:[]}},ret:[],al:[],ida:[Object.assign({n:'Jinx Zaun',e,c:'Soldadora',d:'11111',k:1},x||{})]});
      const n=base('Ambipar',{mem:1,o:{e:'Modec',c:'Soldadora'}}),j=VOPSProgramacao.juntar(base('Modec'),n).ida[0],s=VOPSProgramacao.juntar(base('Ambipar',{mem:1}),base('Modec')).ida[0];return [j.e,j.mem,j.k,j.o.e,s.e]}""")
    ok('juntar manifesto: vale a edição, e o check-in continua',r==['Ambipar',1,1,'Modec','Ambipar'],r)
    # 4. lista do rádio
    r=pg.evaluate("""()=>{remember('Eren Yeager','Ambipar','','','22222');S.ret=[];S.ok=true;S.tab='ck';app();let t=document.querySelector('#rr');if(!t){t=document.createElement('textarea');t.id='rr';document.body.appendChild(t)}t.value='Eren Yeager | Mecânico | Modec';rrX();const a=S.rrP.out[0].e;rrOk();return [a,S.ret[0].e,S.ret[0].c,S.ret[0].d]}""")
    ok('lista do rádio também respeita a edição',r==['Ambipar','Ambipar','Mecânico','22222'],r)
    # 5. homônimo com outro documento não recebe a edição
    r=pg.evaluate("()=>{const p={n:'Eren Yeager',e:'Modec',c:'',d:'33333'};applyPM(p);return p.e}"); ok('homônimo com outro documento não é afetado',r=='Modec',r)
    # 6. apagar em Conferir volta ao manifesto
    le(M); pg.locator('.rvp .row').first.locator('input').nth(1).fill(''); pg.click('button:has-text("Confirmar")')
    ok('apagar a empresa volta à do manifesto',pg.evaluate(P,A)['e']==orig['e'],[pg.evaluate(P,A),orig])
    # 7. link com # de cadastro
    src=''.join(open(os.path.join(ROOT,f),encoding='utf-8').read() for f in os.listdir(ROOT) if re.match(r'(index\.html|(vops-(?!assistant)|v-drops|preposto).*\.js)$',f))
    nomes=sorted(set(re.findall(r"['\"]loc6_([A-Za-z0-9_]+)['\"]",src))); ruins=pg.evaluate("L=>L.filter(x=>idOk(x))",nomes)
    ok('nenhum nome de cadastro serve como id de voo (%d)'%len(nomes),len(nomes)>=13 and not ruins,ruins)
    antes=pg.evaluate("localStorage.getItem('loc6_pm')"); abre('#pm'); pg.fill('#mt',M) if pg.locator('#mt').count() else None
    if pg.locator('#mt').count(): pg.evaluate("go()")
    ok('link #pm não estraga o cadastro',pg.evaluate("localStorage.getItem('loc6_pm')")==antes and pg.evaluate("ID")!='pm')
    ok('ids de voo de verdade continuam valendo',pg.evaluate("newId();idOk(ID)&&idOk('t1abc')"))
    ok('sem erro de JavaScript',not errs,errs[:3]); b.close()
finally: srv.terminate()
print('RESULTADO',sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
