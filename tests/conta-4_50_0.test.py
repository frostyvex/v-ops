"""V-OPS 4.50.0 no navegador: o que a pessoa preenche num aparelho aparece nos outros com o mesmo e-mail. Nuvem e planilha de mentira, nomes fictícios.
Uso: python3 tests/conta-4_50_0.test.py <pasta-do-app> [porta]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8965'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
LINK='https://script.google.com/macros/s/'+'o'*30+'/exec?k='+'z'*16
BANCO={}   # a nuvem: caminho -> texto JSON
NUVEM="""([eu])=>{const le=async k=>JSON.parse(await bdLe(k)||'null'),poe=(k,v)=>bdPoe(k,JSON.stringify(v)),olha=(k,cb)=>{let a='x',on=1;const v=async()=>{if(!on)return;const s=await bdLe(k)||'null';if(on&&s!==a){a=s;cb(JSON.parse(s),false)}};v();const t=setInterval(v,120);return()=>{on=0;clearInterval(t)}};
 const M=(u,n)=>u+'/meta/'+n;
 VOPSCloud._adapter({watchVoos:(u,cb)=>{let s='';const v=async()=>{const t=await bdVoos(u);if(t!==s){s=t;cb(Object.entries(JSON.parse(t)).map(([id,data])=>({id,data,type:'added'})))}};v();const t=setInterval(v,150);return()=>clearInterval(t)},listVoos:async u=>Object.entries(JSON.parse(await bdVoos(u))).map(([id,data])=>({id,data})),
  getPrefs:async()=>null,setPrefs:async()=>{},getVoo:async(u,id)=>{const d=await le(u+'/voos/'+id);return{exists:!!d,data:d}},setVoo:(u,id,d)=>poe(u+'/voos/'+id,d),getAdmin:async()=>false,marcaConta:async()=>{},
  getMeta:(u,n)=>le(M(u,n)),setMeta:(u,n,d)=>poe(M(u,n),d),updateMeta:async(u,n,f)=>{const r=f(await le(M(u,n)));if(r)await poe(M(u,n),r);return r},watchMeta:(u,n,cb)=>olha(M(u,n),cb),
  watchUm:(c,id,cb)=>olha(c+'/'+id,cb),watchLista:()=>()=>{},watchEmpresas:(cb)=>{setTimeout(()=>cb({},true),5);return()=>{}},watchPax:()=>()=>{},setDocHora:(c,id,d)=>poe(c+'/'+id,d)});
 VOPSCloud.core.onSignedIn({uid:eu,displayName:'',email:eu+'@zaun.test'})}"""
res=[]; senha=['titan']
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-proxy-server']); errs=[]
    def rota(r):
        u=r.request.url
        if '//localhost' in u: r.continue_()
        elif 'script.google.com' in u and r.request.post_data: r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'ok':True,'pm':[],'ce':[],'now':1} if json.loads(r.request.post_data)['key']==senha[0] else {'ok':False,'err':'chave'}))
        else: r.abort()
    def abre(eu,ls=None):
        cx=b.new_context(viewport={'width':390,'height':844},service_workers='block'); cx.route('**/*',rota)
        cx.expose_function('bdLe',lambda k:BANCO.get(k)); cx.expose_function('bdPoe',lambda k,v:BANCO.__setitem__(k,v))
        cx.expose_function('bdVoos',lambda u:json.dumps({k.split('/')[-1]:json.loads(v) for k,v in BANCO.items() if k.startswith(u+'/voos/')}))
        cx.add_init_script("if(!sessionStorage.ini){sessionStorage.ini=1;Object.entries("+json.dumps(ls or {})+").forEach(([k,v])=>localStorage.setItem(k,v))}")
        pg=cx.new_page(); pg.set_default_timeout(4000); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('vops-splash')&&document.getElementById('vops-splash').remove()"); entra(pg,eu); return pg
    def entra(pg,eu): pg.evaluate(NUVEM,[eu]); pg.wait_for_timeout(800)
    LS=lambda pg,k: pg.evaluate('k=>localStorage.getItem(k)',k)
    def espera(pg,js,t=6000):
        try: pg.wait_for_function(js,timeout=t); return True
        except Exception: return False
    meta=lambda u,n: json.loads(BANCO.get(u+'/meta/'+n,'null')); G='#vops-preposto-gate'

    A=abre('jinx'); ok('conta nova: primeiro acesso aparece',A.locator(G).is_visible())
    A.fill('#vops-preposto-gate-name','Jinx de Zaun'); A.select_option('#vops-emp-sel','locatrans'); A.get_by_text('SBM',exact=True).click(); A.fill('#vops-emp-senha','titan'); A.click(G+' button[type=submit]'); A.wait_for_timeout(700)
    A.evaluate("nav('cfg')"); A.fill('#vops-perfil-funcao','Preposto'); A.select_option('#vops-perfil-base','SBCB'); A.get_by_text('Salvar perfil').click()
    A.evaluate("l=>{learnDest('Hotel Ultima Gota');localStorage.setItem('vops_correio_link',l+'9');localStorage.setItem('loc6_eq',JSON.stringify({MV27:['Radio','Vi','Ekko']}));VOPSAero.incluir('SBZN','Zaun');VOPSAero.salvarChaves({redemet:'poro'});localStorage.setItem('vops_offvoos_link',l)}",LINK)
    A.wait_for_timeout(2500)
    ok('tudo na conta',meta('jinx','preposto')['profile']['base']=='SBCB' and meta('jinx','ajustes')['destinos']==['Hotel Ultima Gota'] and meta('jinx','senhas')['planilha']=={'emp':'locatrans','v':'titan'},BANCO)
    ok('destinos não viram um voo',not [k for k in BANCO if '/voos/' in k],list(BANCO))

    B=abre('jinx'); ok('aparelho novo com o mesmo e-mail não pergunta nada',not B.locator(G).is_visible())
    ok('nome, função, aeroporto, empresa e equipe chegaram',B.evaluate("JSON.stringify([VOPSPreposto.perfil(),VOPSAero.atual().icao,VOPSEmpresas.vinculo().equipes])")==json.dumps([{'funcao':'Preposto','empresa':'Locatrans','base':'SBCB','name':'Jinx de Zaun'},'SBCB',['sbm']],separators=(',',':'),ensure_ascii=False),B.evaluate("JSON.stringify([VOPSPreposto.perfil(),VOPSAero.atual().icao,VOPSEmpresas.vinculo()])"))
    ok('senha da planilha, Offvoos e chaves chegaram',LS(B,'loc6_key')=='titan' and B.evaluate('VOPSEmpresas.chaveVale()') and LS(B,'vops_offvoos_link')==LINK and LS(B,'vops_correio_link')==LINK+'9' and B.evaluate('VOPSAero.chaves().redemet')=='poro')
    ok('destinos, equipe da unidade e aeroporto chegaram',B.evaluate("DESTS.includes('Hotel Ultima Gota')&&team('MV27')[1]==='Vi'&&!!VOPSAero.base('SBZN')"))

    B.evaluate("nav('cfg')"); B.fill('#vops-preposto-settings-name','Jinx Arcane'); B.get_by_text('Salvar perfil').click(); ok('mudança chega ao outro aparelho aberto, sem recarregar',espera(A,"VOPSPreposto.get()==='Jinx Arcane'&&document.getElementById('vops-preposto-settings-name').value==='Jinx Arcane'") and A.evaluate('VOPSPreposto.perfil().funcao')=='Preposto')
    B.evaluate("learnDest('Hotel Piltover')"); A.evaluate("learnDest('Hotel Zaun')"); ok('destinos dos dois aparelhos se somam',espera(A,"DESTS.includes('Hotel Piltover')") and espera(B,"DESTS.includes('Hotel Zaun')"))
    senha[0]='hexcore'; B.evaluate("localStorage.removeItem('loc6_key')"); B.wait_for_timeout(500); ok('Trocar chave não traz a velha de volta',not LS(B,'loc6_key'))
    B.evaluate("localStorage.setItem('loc6_key','errada');VOPSEmpresas.marcaChave();syncNow()"); B.wait_for_timeout(500); ok('senha errada não sobe',meta('jinx','senhas')['planilha']['v']=='titan')
    B.evaluate("localStorage.setItem('loc6_key','hexcore');syncNow()"); ok('senha nova aceita chega ao outro aparelho',espera(A,"localStorage.getItem('loc6_key')==='hexcore'"))
    A.evaluate("nav('cfg')"); A.evaluate("localStorage.setItem('vops_offvoos_link','')"); ok('desligar o Offvoos vale nos dois',espera(B,"localStorage.getItem('vops_offvoos_link')===''"))

    # aparelho parado, com nome antigo, e empresa mudada em outro aparelho: o nome novo não pode voltar atrás
    BANCO['vinculos/jinx']=json.dumps({'emp':'locatrans','nome':'Locatrans do Norte','equipes':['modec'],'em':int(time.time()*1000)})
    C=abre('jinx',{'loc6u_dono':'jinx','vops_preposto_nome':'Powder de Zaun','vops_preposto_profile_v1':json.dumps({'name':'Powder de Zaun','empresa':'Outra','updatedAt':5}),'vops_vinculo_v1':json.dumps({'emp':'locatrans','nome':'Outra','equipes':['sbm'],'em':5})}); C.wait_for_timeout(600)
    ok('nome antigo de um aparelho parado não passa por cima do novo',C.evaluate('VOPSPreposto.get()')=='Jinx Arcane' and meta('jinx','preposto')['profile']['name']=='Jinx Arcane',meta('jinx','preposto')); C.context.close()

    # lista de destinos que já tinha subido como voo
    BANCO['vi/voos/cd']=json.dumps({'id':'cd','upd':9,'dev':'x','schema':1,'data':['Hotel Kiramman']}); BANCO['vi/meta/preposto']=json.dumps({'profile':{'name':'Vi de Zaun','funcao':'Líder','updatedAt':7}})
    D=abre('vi',{'loc6i':json.dumps([{'id':'cd','t':'Voo sem dados','d':'2026-12-31','h':'10:00'}])}); D.wait_for_timeout(1800)
    ok('voo fantasma some e os destinos ficam',LS(D,'loc6i')=='[]' and D.evaluate("DESTS.includes('Hotel Kiramman')"),LS(D,'loc6i'))

    # outra conta no mesmo aparelho
    A.evaluate('VOPSCloud.core.guardaConta("jinx")'); entra(A,'ekko'); A.wait_for_timeout(2600)
    ok('outra conta no mesmo aparelho não herda nem envia nada da primeira',not LS(A,'loc6_key') and not LS(A,'loc6_cd') and not LS(A,'vops_aero_keys') and meta('ekko','senhas') is None and meta('ekko','ajustes') is None,BANCO)
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
