"""Testes de tela da versão 4.9.0 (digitação livre de empresa e destino).
Uso: python3 tests/livre-4_9.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8899'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');const hoje=pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear();
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},
  ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico de Operação'},{n:'Ana Souza',e:'petrobras',c:''}],
  ret:[{n:'Luan Silva',e:'Modec',c:'Eletricista'}],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},cars:[],fin:0,ok:true,tab:'ck'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def ev(pg,js,arg=None): return pg.evaluate(js,arg) if arg is not None else pg.evaluate(js)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); ctx=b.new_context(viewport={'width':400,'height':900})
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e))); pg.on('console',lambda m:errs.append('console: '+m.text) if (m.type=='error' and 'Failed to load resource' not in m.text) else None)
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500); pg.evaluate(G); pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)

    # ---------- Próximos Voos: Novo voo programado ----------
    pg.evaluate("pvOpen('')"); pg.wait_for_timeout(300)
    ok('Empresa é <input list="dl-pvcia"> (não select)',ev(pg,"(()=>{const e=document.querySelector('#pvCiaSel');return e.tagName==='INPUT'&&e.getAttribute('list')==='dl-pvcia'})()"))
    ok('Destino é <input list="dl-pvdest"> (não select)',ev(pg,"(()=>{const e=document.querySelector('#pvDestSel');return e.tagName==='INPUT'&&e.getAttribute('list')==='dl-pvdest'})()"))
    ok('Não existem mais pvCiaOut/pvDestOut na tela',ev(pg,"!document.querySelector('#pvCiaOut')&&!document.querySelector('#pvDestOut')"))
    ok('Datalist de empresas vem preenchido',ev(pg,"document.querySelectorAll('#dl-pvcia option').length")>5)
    ok('Datalist de destinos traz os destinos oficiais',ev(pg,"[...document.querySelectorAll('#dl-pvdest option')].some(o=>o.value==='Rodoviária Novo Rio')"))
    ok('Botões de microfone ao lado dos dois campos',ev(pg,'''['#pvCiaSel','#pvDestSel'].every(s=>{const b=document.querySelector(s).parentNode.querySelector('button.ib.mic');return !!b&&b.getAttribute('onclick').indexOf("dict('#")===0&&!!b.querySelector('use')&&b.querySelector('use').getAttribute('href')==='#i-mic'&&b.textContent.trim()==='Ditar'})'''))
    pg.screenshot(path='/tmp/s1_novo_voo.png')
    # validação continua exigindo preenchimento
    pg.fill('#pvVoo','LT-4900'); pg.fill('#pvEtd','09:15'); pg.click('text=Salvar voo programado'); pg.wait_for_timeout(200)
    erro=ev(pg,"document.querySelector('#pvErr').innerText")
    ok('Sem empresa: avisa "Informe a empresa"',('mpresa' in erro),erro)
    pg.fill('#pvCiaSel','Empresa Livre Teste Ltda'); pg.click('text=Salvar voo programado'); pg.wait_for_timeout(200)
    erro=ev(pg,"document.querySelector('#pvErr').innerText")
    ok('Sem destino: avisa "Informe o destino"',('estino' in erro),erro)
    ok('Nada foi salvo enquanto faltava campo',ev(pg,"(JSON.parse(localStorage.getItem('loc6_pv')||'[]')).length")==0)
    pg.fill('#pvDestSel','hotel livre teste'); pg.click('text=Salvar voo programado'); pg.wait_for_timeout(500)
    pv=ev(pg,"JSON.parse(localStorage.getItem('loc6_pv')||'[]')")
    ok('Voo salvo com empresa e destino digitados',len(pv)==1 and pv[0]['cia']=='Empresa Livre Teste Ltda' and pv[0]['dest']=='Hotel Livre Teste',str(pv))
    ok('Destino novo ficou lembrado em loc6_cd',ev(pg,"JSON.parse(localStorage.getItem('loc6_cd')||'[]')")==['Hotel Livre Teste'])
    ok('Empresa nova ficou lembrada em loc6_ce',('Empresa Livre Teste Ltda' in ev(pg,"JSON.parse(localStorage.getItem('loc6_ce')||'[]')")))
    ok('Destino novo entrou no FIM de DESTS; DESTS[6] e [7] intactos',ev(pg,"DESTS[DESTS.length-1]")=='Hotel Livre Teste' and ev(pg,"DESTS[6]")=='Aeroporto Galeão - GIG' and ev(pg,"DESTS[7]")=='Aeroporto Santos Dumont - SDU')
    # editar: campos voltam preenchidos
    pg.evaluate("pvOpen(JSON.parse(localStorage.getItem('loc6_pv'))[0].id)"); pg.wait_for_timeout(300)
    ok('Editar voo: empresa e destino voltam preenchidos',ev(pg,"[document.querySelector('#pvCiaSel').value,document.querySelector('#pvDestSel').value]")==['Empresa Livre Teste Ltda','Hotel Livre Teste'])
    ok('Editar voo: destino aprendido aparece nas sugestões',ev(pg,"[...document.querySelectorAll('#dl-pvdest option')].some(o=>o.value==='Hotel Livre Teste')"))
    # destino já conhecido, digitado sem acento/caixa: normaliza e não duplica
    pg.fill('#pvDestSel','RODOVIARIA NOVO RIO'); pg.click('text=Salvar alterações'); pg.wait_for_timeout(400)
    ok('Destino conhecido digitado em maiúsculas vira o nome oficial e não duplica',ev(pg,"JSON.parse(localStorage.getItem('loc6_pv'))[0].dest")=='Rodoviária Novo Rio' and ev(pg,"JSON.parse(localStorage.getItem('loc6_cd'))")==['Hotel Livre Teste'])
    # recarrega o app: destino lembrado continua
    pg.reload(); pg.wait_for_timeout(800); pg.evaluate(G)
    ok('Depois de recarregar, o destino lembrado volta para DESTS (no fim)',ev(pg,"DESTS[DESTS.length-1]")=='Hotel Livre Teste' and ev(pg,"DESTS[6]")=='Aeroporto Galeão - GIG')

    # ---------- Cadastro manual de passageiro ----------
    pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(600)
    pg.click('summary:has-text("Adicionar passageiro manualmente")'); pg.wait_for_timeout(200)  # 4.14: o formulário agora começa recolhido
    ok('Cadastro manual: empresa é <input list="dl-c"> e não existe #msida',ev(pg,"(()=>{const e=document.querySelector('#meida');return e.tagName==='INPUT'&&e.getAttribute('list')==='dl-c'&&!document.querySelector('#msida')})()"))
    ok('Cadastro manual: microfone ao lado da empresa',ev(pg,'''(()=>{const b=document.querySelector('#meida').parentNode.querySelector('button.ib.mic');return !!b&&b.querySelector('use').getAttribute('href')==='#i-mic'&&b.textContent.trim()==='Ditar'})()'''))
    pg.screenshot(path='/tmp/s2_cadastro_manual.png')
    pg.fill('#mnida','zeca livre'); pg.fill('#meida','Empresa Manual Livre Ltda'); pg.click('text=Adicionar à Ida'); pg.wait_for_timeout(500)
    p=ev(pg,"S.ida.find(x=>x.n==='Zeca Livre')")
    ok('Passageiro entra com a empresa digitada',p and p['e']=='Empresa Manual Livre Ltda',str(p))
    ok('Empresa digitada é aprendida (loc6_ce)',('Empresa Manual Livre Ltda' in ev(pg,"JSON.parse(localStorage.getItem('loc6_ce'))")))
    pg.fill('#mnida','sem empresa livre'); pg.click('text=Adicionar à Ida'); pg.wait_for_timeout(400)
    ok('Sem empresa digitada: "Empresa não informada"',ev(pg,"S.ida.find(x=>x.n==='Sem Empresa Livre').e")=='Empresa não informada')
    # nome sugerido preenche a empresa conhecida no mesmo campo
    ev(pg,"remember('Beto Conhecido','Modec','Soldador','','')"); ev(pg,"PAXP=null")
    pg.click('#mnida'); pg.keyboard.type('beto con',delay=30); pg.wait_for_timeout(300)
    pg.click('#mnida + .ac button'); pg.wait_for_timeout(200)
    ok('Escolher nome sugerido preenche a empresa conhecida no input me',ev(pg,"[document.querySelector('#meida').value,document.querySelector('#mcida').value]")==['Modec','Soldador'])
    ok('Escolher nome sem empresa conhecida limpa o campo',ev(pg,"(()=>{PAXR=[{n:'Fulano Sem Nada',e:'',c:'',t:'',d:''}];document.querySelector('#meida').value='Resto';acNomePick(0,'ida');return document.querySelector('#meida').value})()")=='')

    # ---------- Desembarque: cartões ----------
    pg.evaluate("S.tab='md';S.desModec='sim';save();app()"); pg.wait_for_timeout(400)
    pg.evaluate("S.cars=[{n:'144',p:[{n:'',d:'',s:0}]}];save();md()"); pg.wait_for_timeout(300)
    ok('Cartão: passageiro e destino são <input> com datalist (sem select)',ev(pg,"(()=>{const a=document.querySelector('#cn0_0'),d=document.querySelector('#cd0_0');return a.tagName==='INPUT'&&a.getAttribute('list')==='dl-p'&&d.tagName==='INPUT'&&d.getAttribute('list')==='dl-d'&&!document.querySelector('.cd select.big')})()"))
    ok('Cartão: sem <select> de passageiro/destino dentro do carro',ev(pg,"document.querySelectorAll('#v .cd .px select').length")==0)
    ok('Cartão: datalists dl-p e dl-d existem e dl-d traz o destino aprendido',ev(pg,"!!document.querySelector('#dl-p')&&[...document.querySelectorAll('#dl-d option')].some(o=>o.value==='Hotel Livre Teste')"))
    pg.fill('#cn0_0','joao novo pax'); pg.press('#cn0_0','Tab'); pg.wait_for_timeout(300)
    ok('Passageiro digitado vira nome formatado e é salvo',ev(pg,"S.cars[0].p[0].n")=='Joao Novo Pax',ev(pg,"S.cars[0].p[0].n"))
    pg.fill('#cd0_0','hotel cartao novo'); pg.press('#cd0_0','Tab'); pg.wait_for_timeout(300)
    ok('Destino digitado é normalizado e salvo',ev(pg,"S.cars[0].p[0].d")=='Hotel Cartao Novo',ev(pg,"S.cars[0].p[0].d"))
    ok('Destino digitado no cartão ficou lembrado (loc6_cd) e em DESTS',('Hotel Cartao Novo' in ev(pg,"JSON.parse(localStorage.getItem('loc6_cd'))")) and ev(pg,"DESTS[DESTS.length-1]")=='Hotel Cartao Novo')
    ok('4.20.1: sem linha de resumo repetida (nome + 📍 destino); o nome e o destino ficam só nos campos',ev(pg,"(()=>{const px=document.querySelector('#v .px');return !px.querySelector('b')&&!px.querySelector('.sm')&&!px.textContent.includes('📍')&&document.querySelector('#cn0_0').value==='Joao Novo Pax'&&document.querySelector('#cd0_0').value==='Hotel Cartao Novo'})()"))
    ok('Botões Chegou, Dispensou e remover (✕, agora com 2º toque na 4.26) continuam',ev(pg,'''(()=>{const bs=[...document.querySelectorAll('#v .px button')],oc=b=>b.getAttribute('onclick')||'';return bs.some(b=>b.textContent.trim()==='Chegou'&&oc(b).indexOf('s2(0,0,1)')>=0)&&bs.some(b=>b.textContent.trim()==='Dispensou'&&oc(b).indexOf('s2(0,0,2)')>=0)&&bs.some(b=>oc(b).indexOf('dupla(this,()=>delPaxCar(0,0))')>=0)})()'''))  # 4.26: remover passageiro pede segunda confirmação
    pg.click('button[onclick="s2(0,0,1)"]'); pg.wait_for_timeout(200)
    ok('Botão Chegou ainda funciona',ev(pg,"S.cars[0].p[0].s")==1)
    # o app finaliza e trava o voo sozinho quando todos chegam (comportamento antigo): desfaz o Chegou e reabre para seguir testando
    ev(pg,"S.cars[0].p[0].s=0;S.fin=0;save();app()"); pg.wait_for_timeout(500)
    ok('Voo reaberto: campos do cartão editáveis de novo',ev(pg,"!document.querySelector('#cd0_0').disabled&&S.cars[0].p[0].s===0"))
    # destino já conhecido, sem acento: usa o nome oficial e não aprende duplicado
    n0=ev(pg,"DESTS.length"); pg.fill('#cd0_0','galeao'); pg.press('#cd0_0','Tab'); pg.wait_for_timeout(300)
    ok('"galeao" vira o nome oficial do Galeão e não cria destino novo',ev(pg,"S.cars[0].p[0].d")=='Aeroporto Galeão - GIG' and ev(pg,"DESTS.length")==n0)
    # prévia das OS: destino digitado também é aprendido
    ev(pg,"S.pp={rows:[{c:'144',n:'Joao Novo Pax',d:'',u:0}]};save();md()"); pg.wait_for_timeout(300)
    pg.fill('#v input[placeholder="Destino"]','hotel previa novo'); pg.press('#v input[placeholder="Destino"]','Tab'); pg.wait_for_timeout(300)
    ok('Prévia das OS aprende destino digitado',('Hotel Previa Novo' in ev(pg,"JSON.parse(localStorage.getItem('loc6_cd'))")))
    ev(pg,"S.pp=null;save();md()"); pg.wait_for_timeout(200)

    # ---------- Microfone nos cartões (reconhecimento de voz simulado) ----------
    ev(pg,"""()=>{window.SpeechRecognition=class{constructor(){window.__r=this}start(){}stop(){this.onend&&this.onend()}}}""")
    ok('Microfone do cartão: botões com ids cn0_0 e cd0_0',ev(pg,"!!document.querySelector('button[data-micc=\"cn0_0\"]')&&!!document.querySelector('button[data-micc=\"cd0_0\"]')"))
    pg.screenshot(path='/tmp/s3_cartao.png')
    ok('Botões de microfone dos cartões mostram "Ditar" (nunca "Remover")',ev(pg,"[...document.querySelectorAll('button[data-micc]')].every(b=>b.textContent.trim()==='Ditar')"))
    pg.fill('#cd0_0',''); pg.press('#cd0_0','Tab'); pg.wait_for_timeout(300)   # a dict() acrescenta ao texto do campo; aqui ele começa vazio e já confirmado
    pg.click('button[data-micc="cd0_0"]'); pg.wait_for_timeout(100)
    ev(pg,"""()=>{window.__r.onresult({resultIndex:0,results:[Object.assign([{transcript:'rodoviária macaé'}],{isFinal:true})]})}""")
    ok('Ditado preenche o campo de destino',ev(pg,"document.querySelector('#cd0_0').value").lower()=='rodoviária macaé')
    ok('Durante o ditado nada é gravado ainda (sem re-desenhar a tela)',ev(pg,"S.cars[0].p[0].d")=='')
    pg.click('button[data-micc="cd0_0"]'); pg.wait_for_timeout(1000)
    ok('Ao terminar o ditado, o destino é confirmado e salvo',ev(pg,"S.cars[0].p[0].d")=='Rodoviária Macaé',ev(pg,"S.cars[0].p[0].d"))
    ok('Destino ditado já existente não vira duplicado',ev(pg,"DESTS.filter(x=>x==='Rodoviária Macaé').length")==1)
    pg.fill('#cn0_0',''); pg.press('#cn0_0','Tab'); pg.wait_for_timeout(300)
    pg.click('button[data-micc="cn0_0"]'); pg.wait_for_timeout(100)
    ev(pg,"""()=>{window.__r.onresult({resultIndex:0,results:[Object.assign([{transcript:'maria ditada'}],{isFinal:true})]})}""")
    pg.click('button[data-micc="cn0_0"]'); pg.wait_for_timeout(1000)
    ok('Passageiro ditado é confirmado e salvo',ev(pg,"S.cars[0].p[0].n")=='Maria Ditada',ev(pg,"S.cars[0].p[0].n"))

    # ---------- Geral ----------
    ok('Nenhum erro no console nem erro de página',not errs,str(errs))
    print('erros:',errs)
    b.close()
finally:
  srv.terminate()
print('RESULTADO',sum(res),'/',len(res))
