"""Emojis do texto de desembarque: escolher, ver na hora, valer no voo e em outro aparelho da mesma conta, e continuar legível.
Uso: python3 tests/texto-emojis.test.py <pasta-do-app> [porta]   Capturas em /tmp/tx_*.png. Nomes fictícios."""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '9040'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
BANCO={}; res=[]; errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,'' if c else d)
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear(),g=(d,...n)=>n.map(x=>({n:x,d,s:0}));
 const V={m:{date:hoje,etd:'10:20',unit:'MV20',atend:'501',cia:'Omni',prefix:'PR-VOP'},pouso:'12:52',ida:[],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[{n:'99',p:g('Aeroporto Galeão - GIG','Jinx de Zaun','Geralt de Rívia')},{n:'114',p:g('Rodoviária Novo Rio','Satoru Gojo')}],desModec:'sim',fin:0,ok:true,tab:'md'};
 V.cars[0].p[1].s=2;localStorage.setItem('loc6t','d');localStorage.setItem('loc6_a',JSON.stringify(V));localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV20',d:'',a:'',h:'',f:0,z:0}]))}"""
NUVEM="""()=>{const le=async k=>JSON.parse(await bdLe(k)||'null'),poe=(k,v)=>bdPoe(k,JSON.stringify(v)),olha=(k,cb)=>{let a='x';const v=async()=>{const s=await bdLe(k)||'null';if(s!==a){a=s;cb(JSON.parse(s),false)}};v();const t=setInterval(v,120);return()=>clearInterval(t)},M=(u,n)=>u+'/meta/'+n;
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},getMeta:(u,n)=>le(M(u,n)),setMeta:(u,n,d)=>poe(M(u,n),d),updateMeta:async(u,n,f)=>{const r=f(await le(M(u,n)));if(r)await poe(M(u,n),r);return r},watchMeta:(u,n,cb)=>olha(M(u,n),cb),watchUm:(c,id,cb)=>olha(c+'/'+id,cb),watchLista:()=>()=>{},watchEmpresas:cb=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:(c,id,d)=>poe(c+'/'+id,d)});
 VOPSCloud.core.onSignedIn({uid:'jinx',displayName:'',email:'jinx@zaun.test'})}"""
LIMPA="document.querySelectorAll('#vops-splash,#vops-gate').forEach(e=>e.remove());document.documentElement.removeAttribute('data-vops-gate')"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def abre(w,h):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',permissions=['clipboard-read','clipboard-write'],device_scale_factor=2)
        cx.expose_function('bdLe',lambda k:BANCO.get(k)); cx.expose_function('bdPoe',lambda k,v:BANCO.__setitem__(k,v))
        p=cx.new_page(); p.set_default_timeout(5000); p.on('pageerror',lambda e:errs.append(str(e)))
        p.goto(f'http://localhost:{PORT}/index.html'); p.evaluate(SEED); p.reload(); p.wait_for_timeout(600); p.evaluate(LIMPA); p.evaluate(NUVEM); p.wait_for_timeout(500); p.evaluate("document.querySelectorAll('#vops-preposto-gate,#vops-mig').forEach(e=>e.remove())"); p.add_style_tag(content='#vops-mig,#toast,.toast,#vbn{display:none!important}'); return p
    def espera(p,js):
        try: p.wait_for_function(js); return True
        except Exception: return False
    A=abre(390,1040); B=abre(900,1000)
    T=lambda p:p.evaluate("(()=>{S.tab='md';rp();return window.RP})()")
    A.evaluate("abrirVoo('a')"); A.wait_for_timeout(300)
    padrao="Voo MV20 Santos Aeronave PR-VOP completou a missão e pousou no Aerojac aprox às 12:52\n\nInformações de desembarque Modec:\n\n🚘 Carro 99\n🚹 Jinx de Zaun\n🚹 Geralt de Rívia — Dispensou o carro\n📍 Aeroporto Galeão - GIG\n\n🚘 Carro 114\n🚹 Satoru Gojo\n📍 Rodoviária Novo Rio\n\nAtendimento finalizado ✅"
    ok('sem escolher nada: texto de sempre, com a frase de pouso nova',T(A)==padrao,T(A))

    A.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    A.click('[data-tx-abrir]'); A.click('.tx-j [data-tx=carro][data-v="🔵"]'); A.click('.tx-j [data-tx=pax][data-v="•"]')
    ok('o emoji aparece no botão',A.inner_text('.tx-j [data-tx=carro][data-v="🚗"]')=='🚗')
    ok('exemplo muda na hora','🔵 Carro 99\n• Jinx' in A.inner_text('.tx-j .tx-p'))
    A.fill('.tx-j input[data-tx=dest]','🦄'); A.keyboard.press('Tab'); ok('aceita emoji digitado','🦄 Rodoviária' in A.inner_text('.tx-j .tx-p'))
    A.fill('.tx-j input[data-tx=fim]','ok'); A.keyboard.press('Tab'); ok('recusa letras','um emoji só' in A.inner_text('.tx-j .tx-e'))
    A.fill('.tx-j input[data-tx=pax]','🦄'); A.keyboard.press('Tab'); ok('recusa o mesmo emoji em passageiro e destino','diferentes' in A.inner_text('.tx-j .tx-e') and A.evaluate("VOPSTexto.atual().pax")=='•')
    A.click('.tx-j [data-tx=fim][data-v="✅"]'); A.screenshot(path='/tmp/tx_celular.png')
    ok('nada passa da largura',A.evaluate("document.querySelector('.tx-j').scrollWidth<=document.querySelector('.tx-j').clientWidth"))
    A.mouse.click(5,5); ok('tocar fora fecha',A.locator('.tx-j').count()==0)
    novo=padrao.replace('🚘','🔵').replace('🚹','•').replace('📍','🦄')
    ok('texto do voo com os emojis da pessoa',T(A)==novo,T(A)); ok('o texto na tela já mudou',A.evaluate("[...document.querySelectorAll('pre')].some(e=>e.textContent===window.RP)"))

    ok('chega ao outro aparelho da conta',espera(B,"VOPSTexto.atual().dest==='🦄'"),BANCO)
    B.evaluate("nav('cfg')"); B.wait_for_timeout(300); d=B.locator('details[data-b="@texto"]')
    ok('resumo no bloco fechado','🔵 • 🦄 ✅' in d.locator('summary').inner_text(),d.locator('summary').inner_text())
    d.locator('summary').click(); B.wait_for_timeout(200); d.evaluate('e=>e.scrollIntoView({block:"center"})'); B.wait_for_timeout(200); d.screenshot(path='/tmp/tx_pc.png')
    d.locator('[data-tx=dest][data-v=""]').click(); ok('sem emoji no destino vira "Destino:"','Destino: Rodoviária Novo Rio' in d.locator('.tx-p').inner_text()); ok('volta para o primeiro aparelho',espera(A,"VOPSTexto.atual().dest===''"))
    d.locator('[data-tx-padrao]').click(); ok('voltar ao padrão vale nos dois',espera(A,"VOPSTexto.atual().dest==='📍'&&VOPSTexto.atual().carro==='🚘'") and T(A)==padrao)
    A.evaluate("S.desModec='nao'"); ok('voo sem desembarque usa a mesma frase',A.evaluate("semDesTexto()").startswith('Voo MV20 Santos Aeronave PR-VOP completou') and A.evaluate("semDesTexto()").endswith('MODEC.\n\nAtendimento finalizado ✅'),A.evaluate("semDesTexto()"))

    # desembarque de um colega, colado, no padrão da pessoa
    COLEGA="Desembarque finalizado com sucesso!!!\n\n🔵CARRO 129\nLevi Ackerman - GIG\nSatoru Gojo - Campos\nMikasa Ackerman - GIG Dispensou\n\nUber Corporativo\nDestino: Novo Rio\n• Johnny Silverhand\n\n12 x 34 ??\n\nObrigado pelo suporte."
    A.evaluate("t=>{S.desModec='sim';S.rpManualTx=t;S.rpManualActive=1;save();md();document.querySelectorAll('details').forEach(d=>d.open=true)}",COLEGA)
    R="window.RP"; PV='#rp-manual-preview'
    ok('sem emojis próprios: começa como foi colado',A.evaluate(R)==COLEGA and A.evaluate("document.querySelector('#rp-manual-preview').textContent")==COLEGA)
    A.click('text=No meu padrão')
    meu="Voo MV20 Santos Aeronave PR-VOP completou a missão e pousou no Aerojac aprox às 12:52\n\nInformações de desembarque Modec:\n\n🚘 Carro 129\n🚹 Levi Ackerman\n🚹 Mikasa Ackerman — Dispensou o carro\n📍 Aeroporto Galeão - GIG\n🚹 Satoru Gojo\n📍 Campos\n\n🚘 Uber Corporativo\n🚹 Johnny Silverhand\n📍 Rodoviária Novo Rio\n\nAtendimento finalizado ✅"
    ok('no meu padrão: cada um com o seu destino',A.evaluate(R)==meu,A.evaluate(R))
    ok('avisa a linha que ficou de fora','12 x 34' in A.inner_text('#rp-manual-painel .w'),A.inner_text('#rp-manual-painel'))
    A.click('#rp-manual-painel [data-tx-abrir]'); A.click('.tx-j [data-tx=carro][data-v="🚗"]'); A.click('.tx-j [data-tx=dest][data-v="🏁"]'); A.mouse.click(5,5)
    ok('trocar emojis muda o texto colado',A.evaluate(R)==meu.replace('🚘','🚗').replace('📍','🏁'),A.evaluate(R))
    ok('o texto do colega continua guardado',A.evaluate("S.rpManualTx")==COLEGA)
    A.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); A.wait_for_timeout(200); A.locator('#rp-manual-painel').screenshot(path='/tmp/tx_colado.png')
    ok('a preferência chega ao outro aparelho',espera(B,"VOPSTexto.colado()==='meu'&&VOPSTexto.atual().dest==='🏁'"))
    B.evaluate("nav('cfg')"); B.evaluate("document.querySelector('[data-tx-padrao]').click()"); ok('voltar ao padrão dos emojis não perde a preferência',B.evaluate("VOPSTexto.colado()")=='meu'); espera(A,"VOPSTexto.atual().dest==='📍'")
    relido=A.evaluate("()=>{const f=t=>{const s=S.rpManualTx;S.rpManualTx=t;const d=rpManualLido().data;S.rpManualTx=s;return JSON.stringify(d.vehicles)},r=[];for(const pax of ['🚹','•','-','🐸',''])for(const dest of ['📍','🦄','➡️','']){localStorage.setItem('vops_texto',JSON.stringify({em:Date.now()+1e6,pax,dest,colado:'meu'}));const o=f(S.rpManualTx),t=rpManualMeu().t,n=f(t);if(o!==n)r.push([pax,dest,n])}return r}")
    ok('reescrito e colado de novo: mesmos carros, nomes e destinos',not relido,relido[:2])
    A.evaluate("localStorage.setItem('vops_texto',JSON.stringify({em:Date.now()+2e6,colado:'meu'}))")
    A.evaluate("S.rpManualTx='Os colaboradores seguiram:\\n- Astarion Ancunin\\nDestino: Hotel Ultima Gota\\n\\nPouso da Aeronave PR-LOL às 08h59';md()"); ok('relatório sem carro não inventa carro','Carro' not in A.evaluate(R) and '🚹 Astarion Ancunin\n📍 Hotel Ultima Gota' in A.evaluate(R) and 'PR-LOL' in A.evaluate(R) and '08:59' in A.evaluate(R),A.evaluate(R))
    A.evaluate("S.rpManualTx='Bom dia';md()"); ok('texto sem carros nem nomes fica como foi colado',A.evaluate(R)=='Bom dia')

    # colar de volta: cada combinação tem de dar os mesmos carros, nomes e destinos
    ruim=A.evaluate("""()=>{const C=[{n:'99',p:[{n:'Jinx de Zaun',d:'Aeroporto Galeão - GIG'},{n:'Geralt de Rívia',d:'Aeroporto Galeão - GIG'}]},{n:'114',p:[{n:'Satoru Gojo',d:'Rodoviária Novo Rio'}]}],lê=t=>JSON.stringify(VOPSDesembarqueImagem.parseManual(t,{}).data.vehicles.map(v=>[v.number,v.groups.map(g=>[g.destination,g.passengers.map(p=>p.name)])])),certo=JSON.stringify(C.map(c=>[c.n,[[c.p[0].d,c.p.map(p=>p.n)]]])),r=[];
      for(const carro of ['🚘','🔵','👨‍✈️',''])for(const pax of ['🚹','🧍🏽','•','-','🐸',''])for(const dest of ['📍','➡️','🦄','🏨',''])for(const fim of ['✅','🙏','']){const t=VOPSTexto.montar({abertura:[VOPSTexto.pouso('MV20 Santos','PR-VOP','12:52'),'','Informações de desembarque Modec:',''],carros:C},{carro,pax,dest,fim});if(lê(t)!==certo)r.push([carro,pax,dest,fim,lê(t)])}return r}""")
    ok('360 combinações coladas de volta',not ruim,f'{len(ruim)} falharam, ex.: {ruim[:2]}')
    ok('sem erros na página',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
