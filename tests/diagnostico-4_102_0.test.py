"""Diagnóstico e sincronização da planilha (4.102.0), e a imagem do desembarque no Firefox do Android (imitado pelo User-Agent).
Uso: python3 tests/diagnostico-4_102_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9310'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
URL=f'http://localhost:{PORT}/index.html'; res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,d if not c else '')
FF='Mozilla/5.0 (Android 17; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0'
CORS={'access-control-allow-origin':'*'}
FS='https://firestore.googleapis.com/google.firestore.v1.Firestore/'
pega=lambda pg: pg.evaluate("VOPSDiagnostics.getEntries()")
def vai(pg,u): pg.evaluate("u=>fetch(u).catch(()=>{})",u)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    c=b.new_context(); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('https://firestore.googleapis.com/**',lambda r: r.abort() if 'Write' in r.request.url else r.fulfill(status=404 if '/regras/' in r.request.url or '/outra' in r.request.url else 400,headers=CORS,body='x'))
    pedidos=[]; modo={'m':'ok'}; presos=[]
    def planilha(r):
      pedidos.append(json.loads(r.request.post_data))
      if modo['m']=='cai': return r.abort()
      if modo['m']=='prende': presos.append(r); return
      r.fulfill(headers=CORS,body='{"ok":true,"now":9,"pm":[],"ce":[]}')
    pg.route('https://script.google.com/**',planilha)
    pg.goto(URL); pg.wait_for_function("!!(window.VOPSDiagnostics&&window.VOPSUso)"); pg.wait_for_timeout(500)
    # ── relatório ──
    pg.evaluate("VOPSDiagnostics.clear()")
    vai(pg,'https://firestore.googleapis.com/v1/projects/x/databases/(default)/documents/regras/4.74.0'); ok('404 da versão das regras não aparece',pega(pg)==[],pega(pg))
    vai(pg,FS+'Listen/channel'); vai(pg,FS+'Write/channel'); e=pega(pg); ok('reconexão da nuvem é informação, não erro',[x['level'] for x in e]==['INFO','INFO'],e)
    vai(pg,'https://firestore.googleapis.com/outra'); vai(pg,'https://inexistente.test/a'); e=pega(pg); ok('falha de verdade continua aparecendo',[x['level'] for x in e[2:]]==['WARN','ERROR'],e)
    vai(pg,'https://inexistente.test/a'); vai(pg,'https://inexistente.test/a'); e=pega(pg); ok('repetido vira uma linha com contagem',len(e)==4 and e[3].get('n')==3,e)
    pg.evaluate("VOPSDiagnostics.clear();console.error('[2027-01-01T17:12:28.788Z]  @firebase/firestore:','Firestore (10.12.5): Uncaught Error in snapshot listener:','FirebaseError: [code=permission-denied]: Missing or insufficient permissions. users/AbC123/voos/f9')")
    e=pega(pg)[0]; ok('erro do Firebase mostra o motivo, sem a hora repetida nem a conta','permission-denied' in e['message'] and '2027' not in e['message'] and 'AbC123' not in e['message'] and e['level']=='ERROR',e)
    pg.evaluate("VOPSDiagnostics.clear();console.warn('[2027-01-01T17:12:28.788Z]  @firebase/firestore:','Firestore (10.12.5): WebChannelConnection RPC',\"'Listen' stream transport errored:\",{status:1})"); e=pega(pg)[0]; ok('queda do canal é informação',e['level']=='INFO' and e['area']=='NUVEM',e)
    pg.evaluate("VOPSDiagnostics.clear();console.error('V-OPS · Teste:',new TypeError('falhou aqui'))"); e=pega(pg)[0]; ok('erro do app traz nome e texto',e['message']=='V-OPS · Teste: TypeError: falhou aqui',e)
    pg.evaluate("VOPSDiagnostics.clear();dispatchEvent(new Event('pagehide'))"); vai(pg,'https://inexistente.test/b'); e=pega(pg); ok('pedido cortado ao recarregar não é erro',e[0]['level']=='INFO' and 'recarregada' in e[0]['message'],e)
    pg.evaluate("dispatchEvent(new Event('pageshow'))"); vai(pg,'https://inexistente.test/b'); ok('depois de voltar, conta de novo',pega(pg)[-1]['level']=='ERROR')
    # ── planilha ──
    pg.evaluate("localStorage.setItem('loc6_key','hexcore');VOPSEmpresas.marcaChave()"); fila=lambda: pg.evaluate("JSON.parse(localStorage.getItem('loc6_q')||'[]').map(x=>x.k)")
    poe=lambda k: pg.evaluate("k=>{const q=JSON.parse(localStorage.getItem('loc6_q')||'[]');q.push({k,n:k,u:1});localStorage.setItem('loc6_q',JSON.stringify(q))}",k)
    pg.wait_for_timeout(1300); pedidos.clear(); modo['m']='prende'; poe('jinx'); pg.evaluate("syncNow();syncNow();syncNow();0"); pg.wait_for_timeout(300)
    ok('três chamadas juntas, um envio',len(pedidos)==1,len(pedidos)); poe('vi'); modo['m']='ok'; presos[0].fulfill(headers=CORS,body='{"ok":true,"now":9,"pm":[],"ce":[]}'); pg.wait_for_timeout(600)
    ok('o que entrou no meio é enviado depois e nada se perde',len(pedidos)==2 and [x['k'] for x in pedidos[1]['push']]==['vi'] and fila()==[],(pedidos,fila()))
    pedidos.clear(); modo['m']='cai'; poe('ekko'); pg.evaluate("syncNow()"); ok('sem conexão, fica na fila',fila()==['ekko']); modo['m']='ok'; pg.wait_for_timeout(5600); ok('tenta de novo em 5 s',len(pedidos)==2 and fila()==[],(len(pedidos),fila()))
    c.close()
    # ── imagem ──
    for nome,ua in [('Firefox no Android',FF),('outros',None)]:
      c=b.new_context(viewport={'width':390,'height':844},**({'user_agent':ua} if ua else {})); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto(URL)
      h=pg.evaluate("()=>{const E=vopsImgEstado;window.VOPSDesembarquePreview={url:'x',h:10};vopsImgEstado=()=>'pronta';S={dImg:{g:1}};const h=vopsImgSaida({ok:true,data:{}});vopsImgEstado=E;return h}")
      copia='onclick="copiarImagemDesembarqueTeams()"' in h; ok(f'{nome}: botão de copiar {"some" if ua else "continua"}',copia==(not ua) and ('não copia imagens' in h)==bool(ua) and ('Não copiada' in h)==(not ua) and 'Salvar imagem (PNG)' in h,h)
      c.close()
    b.close()
finally: srv.kill()
ok('sem erro de JavaScript',not errs,errs); print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
