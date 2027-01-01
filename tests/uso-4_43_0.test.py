"""V-OPS 4.43.0 no navegador: a pessoa usa e dá erro, o administrador vê. Nuvem de mentira, contas fictícias.
Uso: python3 tests/uso-4_43_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8943'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
NUVEM="""([eu,uso,semRegra])=>{const a=Date.now(),mi=60000,di=864e5,c=(email,nome,v)=>({email,nome,visto:a-v,criado:a-9*di,on:true,versao:'4.43.0'});
 const iso=x=>{const d=new Date(a+x*di);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const B=window.B={contas:{chefe:c('frostyvex@gmail.com','Geralt de Rivia',0),jinx:c('jinx@zaun.test','Jinx de Zaun',mi),astarion:c('astarion@baldur.test','Astarion',2*mi),chen:c('chen@exo.test','Chen do EXO',50*mi)},acesso:{},mensalidade:{astarion:{tipo:'pago',ate:iso(20)}},admins:{},equipe:{},config:{},etiquetas:{},uso:uso||{}},W=[];window.apagou=[];
 const avisa=()=>W.forEach(w=>w());
 VOPSCloud._adapter({watchVoos:()=>()=>{},listVoos:async()=>[],getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async()=>({exists:false}),setVoo:async()=>{},getAdmin:async()=>false,marcaConta:async()=>{},
  watchUm:(col,id,cb)=>{const f=()=>cb((B[col]||{})[id]||null);W.push(f);setTimeout(f,5);return()=>W.splice(W.indexOf(f),1)},
  watchLista:(col,cb,er)=>{if(semRegra&&/uso|etiquetas/.test(col)){setTimeout(()=>er(new Error('permission-denied')),5);return()=>{}}const f=()=>cb(B[col]);W.push(f);setTimeout(f,5);return()=>W.splice(W.indexOf(f),1)},
  apagaDoc:async(col,id)=>{delete B[col][id];avisa()},apagaAntes:async(c,k,v)=>{apagou.push([c,k,v])},
  setDocHora:async(col,id,d)=>{if(semRegra&&col==='uso')throw new Error('permission-denied');B[col][id]=JSON.parse(JSON.stringify(d));avisa()}});
 localStorage.setItem('vops_preposto_nome','Geralt de Rivia');const g=document.getElementById('vops-preposto-gate');if(g)g.hidden=true;
 VOPSCloud.core.onSignedIn({uid:eu,displayName:B.contas[eu].nome,email:B.contas[eu].email})}"""
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def abre(w,h,eu,uso=None,sem=False,escala=1):
        cx=b.new_context(viewport={'width':w,'height':h},service_workers='block',device_scale_factor=escala,accept_downloads=True); cx.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort())
        pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(900); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); pg.evaluate(NUVEM,[eu,uso,sem]); pg.wait_for_timeout(1800); return pg
    def foto(pg,n):
        if FOTOS: pg.wait_for_timeout(2600); pg.screenshot(path=f'{FOTOS}/{n}.png')
    j=abre(390,844,'jinx',escala=2)
    ok('sem aviso do administrador ao entrar','administrador vê' not in j.locator('body').inner_text())
    e=b.new_context(viewport={'width':390,'height':844},service_workers='block',device_scale_factor=2).new_page(); e.route('**/*',lambda r:r.continue_() if '//localhost' in r.request.url else r.abort()); e.goto(f'http://localhost:{PORT}/index.html'); e.wait_for_timeout(1500); e.evaluate("document.getElementById('vops-splash')?.remove();VOPSCloud.renderGate&&VOPSCloud.renderGate()")
    ok('a tela de entrada diz que há registro de uso, voos assumidos e erros','registra nome, foto, uso, voos assumidos e erros' in e.evaluate("document.getElementById('vops-gate')?.textContent||''"),e.evaluate("document.body.innerText.slice(0,300)")); foto(e,'1-entrada'); e.close()
    j.evaluate("""()=>{const d=new Date(),br=[String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),d.getFullYear()].join('/');
      const m={unit:'MV27',prefix:'PR-JAX',date:br,etd:'10:30',cia:'OMNI',atend:'1234567'},f=JSON.parse(JSON.stringify(S));Object.assign(f,{m:Object.assign({},f.m,m),ok:true,tab:'ck',al:[],ida:[{n:'VI DE ZAUN',e:'MMS',d:'123-45',tel:'21999990000'},{n:'EKKO FIRELIGHT',e:'ASA'}],ret:[{n:'SILCO UNDERCITY',e:'MMS'}]});
      localStorage.setItem('loc6_abc1',JSON.stringify(f));localStorage.setItem('loc6i',JSON.stringify([{id:'abc1',u:'MV27',d:br}]))}""")
    j.evaluate("nav('dash');nav('voos');nav('dash');nav('cfg')"); j.evaluate("toast('Não consegui abrir o voo de VI DE ZAUN')")
    j.evaluate("()=>{for(let i=0;i<3;i++)setTimeout(()=>{JSON.parse('VI DE ZAUN 123-45')},0)}"); j.wait_for_timeout(200)
    esperados=[e for e in errs if 'JSON' in e]; errs[:]=[e for e in errs if 'JSON' not in e]; ok('erro de teste aconteceu três vezes',len(esperados)==3,esperados)
    j.evaluate("VOPSUso.envia(true)"); j.wait_for_timeout(200); uso=j.evaluate("B.uso"); ks=list(uso); ok('um documento por conta, aparelho e dia',len(ks)==1 and ks[0].startswith('jinx_d'),ks)
    r=uso[ks[0]]; s=json.dumps(r,ensure_ascii=False); ok('nenhum dado de passageiro sai do aparelho',not any(x in s for x in ['ZAUN','EKKO','SILCO','123-45','99999']),s)
    ok('só os campos que as regras aceitam',set(r)=={'uid','dev','dia','versao','nav','so','apar','ast','base','emp','telas','voos','erros','ult'},r.keys())
    ok('voo assumido vai com unidade, horário e quantidades',len(r['voos'])==1 and r['voos'][0]['etd']=='10:30' and r['voos'][0]['ida']==2 and r['voos'][0]['ret']==1 and 'MV27' in r['voos'][0]['un'],r['voos'])
    ok('telas contadas',r['telas'].get('dash')==2 and r['telas'].get('voos')==1,r['telas'])
    ok('erro repetido em uma linha com três vezes',any(e['n']==3 and 'JSON' in e['m'] for e in r['erros']),r['erros']); ok('falha vista na tela também conta',any(e['a']=='TELA' for e in r['erros']),r['erros'])
    n=j.evaluate("(async()=>{let q=0;const a=VOPSCloud.uso.enviar;VOPSCloud.uso.enviar=x=>{q++;return a(x)};await VOPSUso.envia(true);await VOPSUso.envia(true);return q})()"); ok('sem novidade, não grava de novo',n==0,n)
    j.evaluate("nav('cfg')"); ok('Configurações sem o cartão do administrador','administrador vê' not in j.locator('#app').inner_text()); ok('conta comum não abre Uso nem Erros',j.evaluate("nav('contas'),VOPSContas.aba('erros'),document.getElementById('ct-tela').textContent.includes('Só o administrador')"))
    # um segundo usuário, com versão velha, e um texto malicioso
    v=json.loads(json.dumps(r)); v.update(uid='astarion',dev='dx',versao='4.41.0',ast='0.3.1',apar='computador',so='Windows 11',nav='Edge 140',emp='Locatrans',voos=[{'id':'z','num':'7654321','un':'P-74','ac':'PR-VEN','cia':'CHC','etd':'09:10','sit':'Voando','ida':12,'ret':11}]); v['erros'].append({'a':'<img src=x data-furo>','m':'<i data-furo></i> tela travou','d':'','n':4,'de':r['ult'],'ate':r['ult'],'tela':'vdrops','v':'4.41.0'}); uso['astarion_dx_'+r['dia']]=v
    pg=abre(1280,900,'chefe',uso,escala=2); pg.evaluate("nav('contas')"); pg.wait_for_timeout(200); T=pg.locator('#ct-tela')
    def empresa(nome,emp,paga):
        T.locator('.ct',has_text=nome).get_by_text('Empresa',exact=True).click(); pg.locator('#ct-modal .row').get_by_text(emp,exact=True).click(); pg.select_option('#ct-paga',paga)
        if nome=='Jinx': foto(pg,'2-empresa')
        pg.locator('#ct-modal').get_by_text('Salvar',exact=True).click(); pg.wait_for_timeout(150)
    empresa('Jinx','MMS','empresa'); empresa('Chen','MMS','empresa'); empresa('Astarion','Locatrans','pessoa')
    ok('etiqueta salva',pg.evaluate("JSON.stringify(B.etiquetas.jinx)")=='{"empresa":"MMS","paga":"empresa"}',pg.evaluate("JSON.stringify(B.etiquetas)"))
    T.locator('.ct-emp',has_text='MMS').get_by_text('Mensalidade',exact=True).click(); ok('mensalidade da empresa vale para as duas',"2 pessoas" in pg.locator('#ct-modal').inner_text()); pg.get_by_text('Não pagou').click(); pg.wait_for_timeout(150)
    ok('empresa atrasada conta uma vez',pg.evaluate("B.mensalidade['emp-mms'].tipo")=='aberto' and '1 mensalidade vencida' in pg.locator('#vsn-contas').inner_text(),pg.locator('#vsn-contas').inner_text()); foto(pg,'3-contas')
    T.locator('.ct-emp',has_text='MMS').get_by_text('Ver só esta').click(); ok('filtra por empresa',T.locator('.ct').count()==2); T.get_by_text('Ver todas').click()
    T.get_by_role('button',name='Uso',exact=True).click(); pg.wait_for_timeout(200); t=T.inner_text(); ok('uso mostra telas, voos, situação e versões',all(x in t for x in ['Telas mais abertas','Dashboard','P-74','Voando','12 ida, 11 retorno','V-OPS 4.41.0 (desatualizado)','MV27']),t); foto(pg,'4-uso')
    T.get_by_role('button',name='Erros',exact=True).click(); pg.wait_for_timeout(300); t=T.inner_text(); ok('erros juntos por pessoa',"2 pessoas" in t and '6 vezes' in t,t); ok('texto malicioso não vira código',pg.locator('[data-furo]').count()==0)
    T.locator('details summary').first.click(); ok('compara o Assistant com o publicado','Script do V-Drops 0.3.1 (desatualizado' in T.inner_text(),T.inner_text()); pg.evaluate("B.uso.novo=Object.assign({},Object.values(B.uso)[0],{uid:'chen',dev:'dn'});VOPSContas.pinta();VOPSContas.periodo('hoje')"); ok('lista aberta continua aberta',T.locator('details[open]').count()==1); foto(pg,'5-erros')
    with pg.expect_download() as d: T.get_by_text('Baixar TXT').click()
    x=open(d.value.path(),encoding='utf-8-sig').read(); ok('TXT com nome, aparelho e versão',d.value.suggested_filename.endswith('.txt') and all(y in x for y in ['Astarion (Locatrans)','Edge 140','Windows 11','Jinx de Zaun (MMS)']) and 'VI DE' not in x,x)
    if FOTOS: open(FOTOS+'/exemplo.txt','w').write(x)
    ok('apaga só o que passou de 30 dias',pg.evaluate("apagou.length===1&&apagou[0][0]==='uso'"))
    c=abre(390,844,'chefe',uso); c.evaluate("nav('contas')"); larg=[c.evaluate("a=>{VOPSContas.aba(a);return new Promise(r=>setTimeout(()=>r(document.documentElement.scrollWidth<=innerWidth),150))}",a) for a in ['contas','uso','erros']]; ok('celular sem rolagem lateral',all(larg),larg); c.evaluate("VOPSContas.aba('uso')"); foto(c,'6-celular')
    z=abre(1000,800,'chefe',None,True); z.evaluate("nav('contas')"); z.wait_for_timeout(200); t=z.locator('#ct-tela').inner_text(); ok('sem as regras novas, Contas continua e avisa',z.locator('#ct-tela .ct').count()==4 and 'falta publicar as regras' in t,t[:200]); z.evaluate("VOPSContas.aba('erros')"); z.wait_for_timeout(100); ok('sem as regras, Erros explica','Falta publicar' in z.locator('#ct-tela').inner_text())
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
