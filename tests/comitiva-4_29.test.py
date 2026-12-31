"""Teste 4.29.0 no navegador: leitura do manifesto de COMITIVA copiado da tela (EMBARQUE / DESEMBARQUE com número, nome, função e empresa).
Uso: python3 tests/comitiva-4_29.test.py <pasta-do-app> [porta]   (Chromium/Playwright; precisa do arquivo tests/comitiva-amostra.txt)"""
import sys,subprocess,time,os
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8931'
AMOSTRA=open(os.path.join(ROOT,'tests','comitiva-amostra.txt'),encoding='utf-8').read()
ANOTADA=AMOSTRA.replace("PRINER\n\n8\n\nRENGAR","PRINER\n\nsão 09x09\ntodos q vão são priner\ntodos q voltam são modec\n\n8\n\nRENGAR",1)
assert ANOTADA!=AMOSTRA,'a amostra anotada deveria ser diferente da original'
IDA=['Sylas Corrente Quebrada','Tryndamere Imortal Furioso','Mel Medarda Noxus','Sett Chefao Dos Ringues','Warwick Lobao De Zaun','Fiddlesticks Espantalho Corvo Dos Milharais','Ziggs Da Silva Bomba','Rengar Gatao De Kumungu','Veigar Maligno Pequenino']
RET=['Withers Esqueleto Sabio','Mei Hatsume','David Martinez','Viego Ruinado Camavor','Volibear Trovao Urso Freljord','Gortash De Bane Tirano','Rui Ayaki','Lee Donghyuck','Armin Arlert']
ANTIGO="EMBARK\nNOME\nJOAO DA SILVA\nMARIA SOUZA LIMA\nFUNÇÃO\nENGENHEIRO\nTECNICO\nEMPRESA\nMODEC\nPETROBRAS\nDISEMBARK\nNOME\nPEDRO ALVES\nFUNÇÃO\nGERENTE\nEMPRESA\nMODEC\nFRETADO MV27 10/12/2026 »14:30h\n"
COLUNAS="MANIFESTO DE TRANSPORTE\nATENDIMENTO: 0001234\nEMBARQUE Quantidade 2\nPR-OFK\nFP CA\n100000000001 1/2 ANA SOUZA 12345678901\n100000000002 1/2 BRUNO LIMA 12345678902\nTOTAL DO TRECHO:\n"
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
PARSE="t=>{const o=parse(t,'');return {m:o.m,ida:o.ida.map(p=>p.n),ret:o.ret.map(p=>p.n),eida:[...new Set(o.ida.map(p=>p.e))],eret:[...new Set(o.ret.map(p=>p.e))],cida:o.ida.map(p=>p.c),cret:o.ret.map(p=>p.c),al:o.al,troca:o.man.troca}}"
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate(SPLASH)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(700); pg.evaluate(G); pg.evaluate(SPLASH)
    r=pg.evaluate(PARSE,AMOSTRA); m=r['m']
    ok('comitiva: 9 passageiros na ida, na ordem do manifesto',r['ida']==IDA,str(r['ida']))
    ok('comitiva: 9 passageiros no retorno (inclui os nomes que vieram quebrados em várias linhas)',r['ret']==RET,str(r['ret']))
    ok('comitiva: nome que veio quebrado em duas linhas ("DOS" + "MILHARAIS") foi juntado','Fiddlesticks Espantalho Corvo Dos Milharais' in r['ida'])
    ok('comitiva: ninguém virou nome por engano (cargos, empresas, "NOME", "FUNÇÃO", "Reply", "MV31 VIP")',not any(x in ' '.join(r['ida']+r['ret']) for x in ('Andaimes','Engineer','Modec','Priner','Reply','Vip','Funcao')))
    ok('comitiva: todos que vão são Priner (empresa canônica do app)',r['eida']==['Priner Servicos Industriais S.A.'],str(r['eida']))
    ok('comitiva: todos que voltam são Modec',r['eret']==['Modec'],str(r['eret']))
    ok('comitiva: unidade MV31 (pelo FPGU e pelo "MV31 VIP")',m['unit']=='MV31',m['unit'])
    ok('comitiva: data 10/12/2026 e saída 15:00',m['date']=='10/12/2026' and m['etd']=='15:00',f"{m['date']} {m['etd']}")
    ok('comitiva: troca calculada 09x09',r['troca']=='09x09',r['troca'])
    ok('comitiva: tipo planilha (PL) e sem atendimento/aeronave, sem quebrar',m['tipo']=='PL' and m['atend']=='' and m['prefix']=='')
    ok('comitiva: funções só quando não há dúvida (1 nome + 1 função no bloco)',r['cida'][0]=='Enc Mont Andaimes' and r['cida'][5]=='' and r['cret'][2]=='' and r['cret'][0]=='Consultor De Operacoes',str((r['cida'],r['cret'])))
    ok('comitiva: avisa o que faltou (prefixo e companhia) e a empresa única aplicada',('Prefixo não identificado' in r['al']) and ('Companhia aérea não identificada' in r['al']) and any('só reconheci a empresa' in a for a in r['al']),str(r['al']))
    r2=pg.evaluate(PARSE,ANOTADA)
    ok('anotações minúsculas coladas no meio ("são 09x09...") não viram passageiro',r2['ida']==IDA and r2['ret']==RET and r2['troca']=='09x09')
    # ---- nada dos tipos antigos pode mudar
    a=pg.evaluate(PARSE,ANTIGO)
    ok('planilha do leiaute antigo (EMBARK/DISEMBARK empilhado) continua igual',a['ida']==['Joao Da Silva','Maria Souza Lima'] and a['ret']==['Pedro Alves'] and a['m']['unit']=='MV27' and a['m']['etd']=='14:30',str(a['ida']+a['ret']))
    c=pg.evaluate(PARSE,COLUNAS)
    ok('manifesto em colunas com "EMBARQUE Quantidade" NÃO é lido como comitiva (não passa pelo leitor de EMBARQUE/DESEMBARQUE: cai na lista simples e pergunta Ida ou Retorno)',c['m']['tipo']!='PL' or c['m'].get('dir')=='?',str((c['m']['tipo'],c['m'].get('dir'))))
    ex=pg.evaluate("()=>{home();ex();const o=parse(document.querySelector('#mt').value,document.querySelector('#ch').value);return {ida:o.ida.length,ret:o.ret.length,tipo:o.m.tipo,cia:o.m.cia,unit:o.m.unit}}")
    ok('voo de exemplo do app continua lido (ida e retorno > 0, tipo ≠ PL)',ex['ida']>0 and ex['ret']>0 and ex['tipo']!='PL',str(ex))
    # ---- fluxo completo: colar → Conferir → Confirmar → abas
    pg.evaluate("home()"); pg.wait_for_timeout(300)
    pg.evaluate("t=>{document.querySelector('#mt').value=t;document.querySelector('#ch').value=''}",AMOSTRA)
    pg.evaluate("go()"); pg.wait_for_timeout(600); pg.evaluate(SPLASH)
    conf=pg.evaluate("[...document.querySelectorAll('#app .cd > input')].map(i=>i.value)")
    ok('tela Conferir abre com unidade MV31, data e saída preenchidas (atendimento, cia e aeronave vazios para preencher)',conf[3:6]==['MV31','10/12/2026','15:00'] and conf[:3]==['','',''],str(conf))
    ok('tela Conferir lista 9 + 9 passageiros',pg.evaluate("document.querySelector('#app').innerHTML.includes('Ida: 9 · Retorno: 9')"))
    pg.screenshot(path='/tmp/comitiva_conferir.png',full_page=True)
    pg.evaluate("S.ok=true;save();app()"); pg.wait_for_timeout(500)
    for t in ('ck','st','md','lo','cm'):
        pg.evaluate(f"S.tab='{t}';save();app()"); pg.wait_for_timeout(300)
    ok('abas Check-in, Status, Desembarque, Locatrans e Comunicações abrem sem erro com o voo da comitiva',not errs,str(errs))
    b.close()
finally:
  srv.terminate()
print(f"\n{sum(res)}/{len(res)} verificações passaram"); sys.exit(0 if all(res) else 1)
