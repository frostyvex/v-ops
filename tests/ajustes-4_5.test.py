"""Testes da versão 4.5: empresas novas, lista suspensa ao adicionar passageiro, autocompletar de cargo, escolha de versão do voo.
Uso: python3 tests/ajustes-4_5.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8895'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':400,'height':900})
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    # ---- empresas
    casos={'Maria Silva Palfinger Marine Do Brasil Ltda':'Palfinger Marine Do Brasil Ltda.',
           'Joao Souza Seachiller':'Seachiller',
           'Pedro Lima Tosolve Engenharia E Tecnologia':'Tosolve Engenharia E Tecnologia',
           'Ana Reis Tosolve':'Tosolve Engenharia E Tecnologia',
           'Rui Costa Hydratight Equipamentos, Serviços E Indústria Ltda':'Hydratight Equipamentos, Serviços E Indústria Ltda',
           'Rui Costa Hydratight Equipamentos, Serviços E':'Hydratight Equipamentos, Serviços E Indústria Ltda',
           'Lia Souza Hydratight':'Hydratight Equipamentos, Serviços E Indústria Ltda',
           'Zeca Dias Honeywell':'Honeywell',
           'Caio Melo Sse Sirio Sistemas Eletronicos Ltda':'Sse Sirio Sistemas Eletronicos Ltda',
           'Caio Melo Sse Sirio Sistemas':'Sse Sirio Sistemas Eletronicos Ltda',
           'Caio Melo Sse':'Sse Sirio Sistemas Eletronicos Ltda',
           'Bia Rocha Telespazio Brasil Sa':'Telespazio Brasil Sa',
           'Bia Rocha Telespazio Brasil':'Telespazio Brasil Sa',
           'Bia Rocha Telespazio':'Telespazio Brasil Sa'}
    for txt,esp in casos.items():
        r=pg.evaluate("t=>{const m=findCo(t);return m?m.name:null}",txt)
        ok(f'Detecta "{txt.split(" ",2)[2]}" → nome completo',r==esp,str(r))
    mult=pg.evaluate("coAll('Seachiller Honeywell Telespazio Brasil Sa Tosolve').map(x=>x.name)")
    ok('Detecta mais de uma empresa na mesma linha',mult==['Seachiller','Honeywell','Telespazio Brasil Sa','Tosolve Engenharia E Tecnologia'],str(mult))
    ok('Nomes antigos continuam sendo detectados (Modec, Palfinger, Sauer)',pg.evaluate("['Joao Modec','Ana Palfinger','Luis Sauer Compressores'].map(t=>findCo(t)&&findCo(t).name)")==['Modec','Palfinger Marine Do Brasil Ltda.','Sauer Compressores'])
    # ---- lista suspensa ao adicionar
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(600)
    pg.click('summary:has-text("Adicionar passageiro manualmente")'); pg.wait_for_timeout(200)  # 4.14: o formulário agora começa recolhido
    # 4.9.0: a empresa deixou de ser <select>; agora é campo livre com sugestões (datalist dl-c)
    ok('Adicionar passageiro: empresa é campo livre com sugestões (input + datalist dl-c)',pg.evaluate("(()=>{const e=document.querySelector('#meida');return e.tagName==='INPUT'&&e.getAttribute('list')==='dl-c'&&!document.querySelector('#msida')})()"))
    opts=pg.evaluate("[...document.querySelectorAll('#dl-c option')].map(o=>o.value)")
    for n in ['Seachiller','Tosolve Engenharia E Tecnologia','Telespazio Brasil Sa','Sse Sirio Sistemas Eletronicos Ltda','Honeywell','Palfinger Marine Do Brasil Ltda.','Hydratight Equipamentos, Serviços E Indústria Ltda']:
        ok(f'Lista traz "{n}"',n in opts)
    ok('Lista não traz o nome curto "Sse" sozinho',not any(o.strip()=='Sse' for o in opts))
    pg.fill('#meida','Seachiller'); pg.fill('#mnida','joana prado'); pg.fill('#mcida','Soldador'); pg.fill('#mtida','21988887777'); pg.click('text=Adicionar à Ida'); pg.wait_for_timeout(500)
    p=pg.evaluate("S.ida.find(x=>x.n==='Joana Prado')")
    ok('Passageiro entra com a empresa escolhida na lista',p and p['e']=='Seachiller' and p['c']=='Soldador' and p['t']=='21988887777',str(p))
    pm=pg.evaluate("JSON.parse(localStorage.getItem('loc6_pm'))['joana prado']")
    ok('Cargo e telefone ficam na memória (que sobe para a nuvem)',pm and pm['c']=='Soldador' and pm['t']=='21988887777',str(pm))
    # outra empresa digitada
    vis=pg.evaluate("getComputedStyle(document.querySelector('#meida')).display")
    ok('Campo de empresa está sempre visível para digitar',vis!='none')
    pg.fill('#meida','Empresa Teste Nova Ltda'); pg.fill('#mnida','paulo nunes'); pg.click('text=Adicionar à Ida'); pg.wait_for_timeout(500)
    ok('Empresa digitada entra e é aprendida',pg.evaluate("S.ida.find(x=>x.n==='Paulo Nunes').e")=='Empresa Teste Nova Ltda' and 'Empresa Teste Nova Ltda' in pg.evaluate("JSON.parse(localStorage.getItem('loc6_ce'))"))
    ok('Empresa aprendida aparece nas sugestões',('Empresa Teste Nova Ltda' in pg.evaluate("[...document.querySelectorAll('#dl-c option')].map(o=>o.value)")))
    # sem empresa
    pg.fill('#mnida','sem empresa teste'); pg.click('text=Adicionar à Ida'); pg.wait_for_timeout(400)
    ok('Sem escolher empresa: entra como "Empresa não informada"',pg.evaluate("S.ida.find(x=>x.n==='Sem Empresa Teste').e")=='Empresa não informada')
    # ---- cargo autocompletar
    ok('Cargo NÃO é lista suspensa (sem datalist)',pg.evaluate("document.querySelector('#mcida').getAttribute('list')")is None)
    pg.click('#mcida'); pg.keyboard.type('sold',delay=40); pg.wait_for_timeout(200)
    sug=pg.evaluate("[...document.querySelectorAll('#mcida + .ac .acb')].map(b=>b.textContent)")
    ok('Digitar "sold" sugere Soldador',('Soldador' in sug),str(sug))
    pg.click('#mcida + .ac .acb >> text=Soldador'); 
    ok('Tocar na sugestão preenche o campo',pg.evaluate("document.querySelector('#mcida').value")=='Soldador')
    pg.fill('#mcida',''); pg.keyboard.type('zzzz',delay=30); pg.wait_for_timeout(200)
    ok('Sem correspondência: nenhuma sugestão e campo continua livre',pg.evaluate("document.querySelectorAll('#mcida + .ac .acb').length")==0 and pg.evaluate("document.querySelector('#mcida').value")=='zzzz')
    pg.fill('#mcida','Cargo Totalmente Novo'); pg.fill('#mnida','novo cargo teste'); pg.click('text=Adicionar à Ida'); pg.wait_for_timeout(400)
    ok('Cargo digitado livre é salvo e aprendido',pg.evaluate("S.ida.find(x=>x.n==='Novo Cargo Teste').c")=='Cargo Totalmente Novo' and 'Cargo Totalmente Novo' in pg.evaluate("JSON.parse(localStorage.getItem('loc6_cg'))"))
    pg.click('#mcida'); pg.keyboard.type('totalmente',delay=30); pg.wait_for_timeout(200)
    ok('Cargo novo já aparece nas sugestões seguintes',('Cargo Totalmente Novo' in pg.evaluate("[...document.querySelectorAll('#mcida + .ac .acb')].map(b=>b.textContent)")))
    # edição pelo lápis
    pg.evaluate("ed('ida',0)"); pg.wait_for_timeout(200); pg.fill('#ecgida0',''); pg.click('#ecgida0'); pg.keyboard.type('mecha',delay=30); pg.wait_for_timeout(200)
    ok('Editar passageiro: cargo também autocompleta',('Mechanic' in pg.evaluate("[...document.querySelectorAll('#ecgida0 + .ac .acb')].map(b=>b.textContent)")))
    # ---- tela de escolha de versão
    pg.evaluate("""()=>{const st=VOPSCloud.state();st.uid='u1';st.conflicts.push({id:'a',copyId:'a-c1',mainSide:'local',at:Date.now(),remoteAt:Date.now()-60000,local:{pax:8,ck:5,ed:1,fin:false},remote:{pax:0,ck:0,ed:0,fin:false},title:'MV27 · PR-OOV'});VOPSCloud.openConflict('a-c1')}""")
    pg.wait_for_timeout(300)
    ok('Tela de escolha abre com as duas versões',pg.evaluate("document.querySelectorAll('#vops-cf .vc').length")==2)
    t=pg.evaluate("document.getElementById('vops-cf').innerText")
    ok('Mostra passageiros e check-ins de cada versão',('8 passageiro(s)' in t and '5 check-in(s)' in t and '0 passageiro(s)' in t),t[:200].replace('\n',' | '))
    ok('Marca qual está como principal',pg.evaluate("document.querySelectorAll('#vops-cf .vc.main').length")==1)
    pg.click('#vops-cf .vc >> nth=0 >> button'); 
    ok('Primeiro toque só pede confirmação (não apaga)',pg.evaluate("document.getElementById('vops-cf')!==null")and 'confirmar' in pg.evaluate("document.querySelector('#vops-cf .vc button').textContent"))
    pg.click('text=Decidir depois'); pg.wait_for_timeout(200)
    ok('"Decidir depois" fecha a tela',pg.evaluate("document.getElementById('vops-cf')")is None)
    ok('Sem erros de JavaScript',not errs,str(errs))
    b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
