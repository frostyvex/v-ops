"""V-OPS 4.59.0 no navegador: blocos que recolhem, com resumo, sem esconder o que falta. Voos fictícios.
Uso: python3 tests/recolher-4_59_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8967'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),br=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear(),man={ci:'',troca:'02x02',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}};localStorage.setItem('loc6t','d');
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:br,etd:'23:30',unit:'MV27',atend:'900001',cia:'Omni',prefix:'PR-JJK'},ida:[{n:'Jinx de Zaun',e:'MODEC'},{n:'Levi Ackerman',e:'MODEC'}],ret:[{n:'Triss Merigold',e:'MODEC'},{n:'Satoru Gojo',e:'MODEC'}],man,cars:[],fin:0,ok:true,tab:'st'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),a:'900001',h:'23:30',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for W,H in [(390,844),(1366,850)]:
      tag=f'[{W}] '; cx=b.new_context(viewport={'width':W,'height':H},service_workers='block',device_scale_factor=2 if FOTOS else 1); pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
      url=f'http://localhost:{PORT}/index.html'; pg.goto(url); pg.evaluate(SEED)
      def abre(): pg.reload(); pg.wait_for_timeout(600); pg.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();abrirVoo('a')}"); pg.wait_for_timeout(450)
      B=lambda k: pg.locator(f'[data-b="{k}"]'); aberto=lambda k: B(k).evaluate('e=>e.tagName==="DETAILS"?e.open:!e.classList.contains("fech")'); R=lambda k: B(k).locator('.blk-r').first.text_content()
      toca=lambda k: (B(k).locator('summary').first.click(),pg.wait_for_timeout(60)); foto=lambda n: FOTOS and pg.screenshot(path=f'{FOTOS}/{n}-{W}.png',full_page=True)
      larg=lambda: pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
      abre()
      ok(tag+'falta o horário: avisa até com o bloco aberto',aberto('ci') and B('ci').locator('.blk-r').is_visible() and 'Falta o horário' in R('ci'),R('ci'))
      pg.fill('#ci','22:10'); toca('ci'); ok(tag+'resumo do check-in acompanha o que foi digitado',not aberto('ci') and '22:10' in R('ci') and '02x02' in R('ci'),R('ci'))
      pg.locator('.ocr',has_text='Malote').locator('button:has-text("Sim")').click(); ok(tag+'malote Sim sem detalhe aparece no resumo','Falta detalhar: Malote' in R('oc'),R('oc'))
      pg.fill('.ocx textarea','2 malotes'); pg.wait_for_timeout(220); toca('oc'); ok(tag+'ocorrências recolhem com resumo',R('oc')=='Malote' and not aberto('oc'),R('oc'))
      pg.click('button:has-text("Gerar Status do Voo")'); pg.wait_for_timeout(100); ok(tag+'gerar abre os três textos',all(aberto('st%d'%i) for i in range(3)) and R('st0')=='Ainda não copiado')
      ok(tag+'botão de gerar fica logo acima dos textos',pg.evaluate("document.getElementById('out').previousElementSibling.textContent.trim()")=='Gerar Status do Voo')
      for i in range(3): B('st%d'%i).locator('button:has-text("Copiar")').click(); pg.wait_for_timeout(100)
      ok(tag+'copiar recolhe e diz a hora',all(not aberto('st%d'%i) and 'Copiado às' in R('st%d'%i) for i in range(3)),R('st0')); foto('status')
      toca('oc'); pg.fill('.ocx textarea','3 malotes'); pg.wait_for_timeout(220); ok(tag+'mudou depois de copiar: o resumo avisa só no texto que mudou','Mudou' in R('st0') and 'Copiado' in R('st1'),R('st0')+R('st1'))
      ok(tag+'planilha começa recolhida com resumo',not aberto('pl') and R('pl')!='',R('pl')); toca('pl'); ok(tag+'planilha abre',pg.locator('#op-planilha-table-wrap').is_visible()); toca('pl')
      abre(); ok(tag+'aberto, fechado e copiado continuam depois de recarregar',not aberto('ci') and not aberto('st1') and 'Copiado' in R('st1') and aberto('oc'))
      ok(tag+'Status sem rolagem lateral',larg())
      pg.evaluate("S.desModec='sim';tab('md')"); pg.wait_for_timeout(150); pg.fill('#os','146 | Triss Merigold | Niterói\n146 | Satoru Gojo | Galeão'); pg.click('button:has-text("Ler OS")'); pg.wait_for_timeout(150)
      ok(tag+'ler a OS recolhe a colagem e pede para confirmar',not aberto('os') and 'confirme 2 passageiros' in R('os'),R('os')); pg.click('button:has-text("Confirmar e montar")'); pg.wait_for_timeout(150)
      ok(tag+'OS recolhida diz quantos foram para os carros',not aberto('os') and '2 passageiros nos carros' in R('os'),R('os'))
      for i in range(2): pg.locator('[data-b=car146] button:has-text("Chegou")').nth(i).click(); pg.wait_for_timeout(100)
      pg.click('button:has-text("Copiar mensagem para o motorista")'); pg.wait_for_timeout(120); ok(tag+'copiar a mensagem do motorista recolhe o carro',not aberto('car146') and 'copiado às' in R('car146') and not pg.locator('#cn0_0').is_visible(),R('car146')); foto('desembarque')
      pg.click('[data-b=car146] .blk-t'); ok(tag+'a seta abre o carro de novo',pg.locator('#cn0_0').is_visible()); ok(tag+'Desembarque sem rolagem lateral',larg())
      pg.evaluate("S.fin=0;S.reab=1;S.cars=[];S.pp=null;save();app()"); pg.wait_for_timeout(120); pg.fill('#os','texto sem passageiro'); pg.click('button:has-text("Ler OS")'); pg.wait_for_timeout(120); ok(tag+'OS que não deu para ler continua aberta, com o aviso',aberto('os') and 'Nenhum passageiro reconhecido' in pg.inner_text('#v'))
      pg.evaluate("S.lo={nome:'Geralt',txt:'x',rows:[{n:'Ciri',t:'21900000001',d:'Niterói'}],emp:'',un:'MV27',pf:'PR-JJK',mot:'Roach',mt:'',vei:'ABC1D23'};S.tab='lo';save();app()"); pg.wait_for_timeout(120); pg.click('button:has-text("Gerar mensagens")'); pg.wait_for_timeout(120)
      ok(tag+'Locatrans: com dado faltando o bloco fica aberto e diz qual',aberto('lod') and 'empresa' in R('lod'),R('lod')); B('lod').locator('input').first.fill('Modec'); pg.click('button:has-text("Gerar mensagens")'); pg.wait_for_timeout(120)
      ok(tag+'Locatrans: dados completos recolhem e as mensagens abrem',not aberto('lod') and aberto('lo0') and aberto('lo2')); B('lo1').locator('button:has-text("Copiar")').click(); pg.wait_for_timeout(120); ok(tag+'Locatrans: copiar recolhe',not aberto('lo1') and aberto('lo0'))
      pg.evaluate("S.fin=1;S.tab='md';S.cars=[{n:'9',p:[{n:'Ciri',d:'Niterói',s:1}]}];save();app()"); pg.wait_for_timeout(150); pg.click('[data-b=car9] .blk-t'); ok(tag+'voo finalizado também recolhe',not aberto('car9')); antes=pg.evaluate("localStorage.getItem('loc6_a')"); toca('pou'); ok(tag+'recolher não muda o voo salvo',pg.evaluate("localStorage.getItem('loc6_a')")==antes)
      pg.evaluate("nav('cfg')"); pg.wait_for_timeout(150); pg.click('#cfg-tela>summary'); pg.wait_for_timeout(60); ok(tag+'parte das Configurações recolhe',not pg.evaluate("document.getElementById('cfg-tela').open")); pg.evaluate("nav('inicio');nav('cfg')"); pg.wait_for_timeout(120); ok(tag+'e continua recolhida ao voltar',not pg.evaluate("document.getElementById('cfg-tela').open")); pg.click('.cfg-i [data-k=tela]'); ok(tag+'o atalho abre a parte',pg.evaluate("document.getElementById('cfg-tela').open"))
      cx.close()
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
