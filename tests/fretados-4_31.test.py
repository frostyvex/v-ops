"""Teste 4.31.0 no navegador: aprender a ler manifestos de comitiva, voos fretados e listas copiadas da tela.
Cada arquivo tests/manifestos/*.txt mantém o formato de um manifesto real, com nomes fictícios; tests/manifestos/esperado.json diz o que o app deve ler.
Para ensinar um manifesto novo: troque os nomes por fictícios, salve o texto em tests/manifestos/NOME.txt e acrescente a entrada no esperado.json.
Uso: python3 tests/fretados-4_31.test.py <pasta-do-app> [porta]   (Chromium/Playwright)"""
import sys,subprocess,time,os,json,unicodedata,datetime
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8941'
DIR=os.path.join(ROOT,'tests','manifestos'); ESP=json.load(open(os.path.join(DIR,'esperado.json'),encoding='utf-8'))
nz=lambda s:unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()
ANO=str(datetime.date.today().year)
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SPLASH="[...document.querySelectorAll('body *')].forEach(e=>{if(e.id==='vops-splash')e.style.display='none'})"
PARSE="t=>{const o=parse(t,'');return {m:o.m,ida:o.ida.map(p=>[p.n,p.e,p.c]),ret:o.ret.map(p=>[p.n,p.e,p.c]),fim:Object.fromEntries([...o.ida,...o.ret].map(p=>[p.n,p.d||''])),al:o.al,troca:o.man.troca}}"
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_context(viewport={'width':390,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate(SPLASH)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(700); pg.evaluate(G); pg.evaluate(SPLASH)
    tot=hit=0
    for arq,e in sorted(ESP.items()):
        t=open(os.path.join(DIR,arq),encoding='utf-8').read(); r=pg.evaluate(PARSE,t); m=r['m']; nome=arq[:-4]
        for lab,esp in (('ida',e['ida']),('ret',e['ret'])):
            E=[nz(x) for x in esp]; Gt=[nz(x[0]) for x in r[lab]]; extra=[x for x in Gt if x not in E and x not in [nz(y) for y in e.get('nomes_extras_aceitos',[])]]
            miss=[x for x in E if x not in Gt]; tot+=len(E); hit+=len(E)-len(miss)
            ok(f'{nome}: {lab} lê os {len(esp)} nomes certos, sem sobra',not miss and not extra,f'faltou {miss} sobrou {extra}' if miss or extra else '')
        ok(f'{nome}: direção '+('indefinida (pergunta Ida ou Retorno)' if e['direcao_indefinida'] else 'definida pelo texto'),(m.get('dir')=='?')==e['direcao_indefinida'],str(m.get('dir')))
        if 'data' in e: ok(f'{nome}: data {e["data"]}',m['date']==e['data'],m['date'])
        if 'dia_mes' in e: ok(f'{nome}: dia/mês {e["dia_mes"]} (ano atual)',m['date']==e['dia_mes']+'/'+ANO,m['date'])
        if 'saida' in e: ok(f'{nome}: saída {e["saida"]}',m['etd']==e['saida'],m['etd'])
        if 'unidade' in e: ok(f'{nome}: unidade {e["unidade"]}',m['unit']==e['unidade'],m['unit'])
        if 'prefixo' in e: ok(f'{nome}: aeronave {e["prefixo"]}',m['prefix']==e['prefixo'],m['prefix'])
        if 'cia' in e: ok(f'{nome}: companhia {e["cia"]}',m['cia']==e['cia'],m['cia'])
        for n,emp in e.get('empresas',{}).items():
            p=[x for x in r['ida']+r['ret'] if nz(x[0])==nz(n)]; ok(f'{nome}: {n} → {emp}',p and nz(p[0][1]).startswith(nz(emp)),str(p[0][1]) if p else 'não lido')
        for n,fim in e.get('finais',{}).items(): ok(f'{nome}: final do documento de {n}',r['fim'].get(n)==fim,str(r['fim'].get(n)))
        if 'alertas' in e: ok(f'{nome}: avisos esperados, sem sobra',len(r['al'])==len(e['alertas']) and all(any(q in a for a in r['al']) for q in e['alertas']),str(r['al']))
        if e.get('retorno_sem_empresa'): ok(f'{nome}: retorno sem empresa ligada (colunas separadas), com aviso',all(x[1]=='Empresa não informada' for x in r['ret']) and any('não consegui ligar' in a for a in r['al']))
    ok(f'total de nomes lidos nas {len(ESP)} amostras: {hit} de {tot}',hit==tot)
    # ---- a tela Conferir pergunta Ida ou Retorno quando o texto não diz
    s11=open(os.path.join(DIR,'s11_lista_numerada_MV32.txt'),encoding='utf-8').read()
    pg.evaluate("home()"); pg.wait_for_timeout(300); pg.evaluate("t=>{document.querySelector('#mt').value=t;document.querySelector('#ch').value=''}",s11); pg.evaluate("go()"); pg.wait_for_timeout(600); pg.evaluate(SPLASH)
    ok('Conferir mostra a pergunta "Esta lista é de qual sentido?"',pg.evaluate("document.querySelector('#app').innerHTML.includes('Esta lista é de qual sentido?')"))
    pg.evaluate("[...document.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='Confirmar').click()"); pg.wait_for_timeout(200)
    ok('Confirmar fica bloqueado até escolher Ida ou Retorno',pg.evaluate("!S.ok&&S.m.dir==='?'"))
    pg.evaluate("[...document.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='Retorno').click()"); pg.wait_for_timeout(300)
    ok('escolher Retorno move os 8 nomes para o Retorno, recalcula a troca (00x08) e tira o aviso',pg.evaluate("S.ret.length===8&&S.ida.length===0&&S.man.troca==='00x08'&&S.m.dir==='R'&&!S.al.some(a=>/^Não encontrei EMBARQUE/.test(a))"))
    ok('depois de escolher, a pergunta some e Confirmar funciona',pg.evaluate("!document.querySelector('#app').innerHTML.includes('Esta lista é de qual sentido?')") and pg.evaluate("(()=>{[...document.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='Confirmar').click();return !!S.ok})()"))
    pg.evaluate("home()"); pg.wait_for_timeout(300); pg.evaluate("t=>{document.querySelector('#mt').value=t;document.querySelector('#ch').value=''}",s11); pg.evaluate("go()"); pg.wait_for_timeout(500)
    pg.evaluate("[...document.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='Ida').click()"); pg.wait_for_timeout(300)
    ok('escolher Ida mantém os 8 nomes na Ida (troca 08x00)',pg.evaluate("S.ida.length===8&&S.ret.length===0&&S.man.troca==='08x00'&&S.m.dir==='I'"))
    # ---- unidade da SBM (FPIB) sem tempo de voo: todas as abas e o relatório rápido funcionam
    s07=open(os.path.join(DIR,'s07_FPIB_fretado_CHC_embark.txt'),encoding='utf-8').read()
    pg.evaluate("home()"); pg.wait_for_timeout(300); pg.evaluate("t=>{document.querySelector('#mt').value=t;document.querySelector('#ch').value=''}",s07); pg.evaluate("go()"); pg.wait_for_timeout(600); pg.evaluate(SPLASH)
    pg.evaluate("S.ok=true;save();app()"); pg.wait_for_timeout(500)
    for tb in ('ck','st','cm','md','lo'):
        pg.evaluate(f"S.tab='{tb}';save();app()"); pg.wait_for_timeout(350)
    ok('unidade FPIB (Ilhabela, SBM): todas as abas abrem sem erro',not errs,str(errs))
    ok('unidade FPIB: com tempo de voo 2:40, a previsão de retorno vira saída + 2:40 (14:00 → 16:40)',pg.evaluate("S.m.etd==='14:00'&&prev(S.m)==='16:40'&&unTempo()!==null&&UN.FPIB[1]==='Ilhabela'"))
    ok('unidade nova SEM tempo de voo continua protegida: previsão vazia (sem "NaN") e Relatório rápido funcionando',pg.evaluate("(()=>{const u=S.m.unit;UN.XTESTE=['XTESTE','Teste'];S.m.unit='XTESTE';const r=prev(S.m)===''&&unTempo()===null&&typeof relData(ID).s==='string';S.m.unit=u;delete UN.XTESTE;return r})()"))
    ok('unidade FPIB: o Relatório rápido da lista de voos continua funcionando',pg.evaluate("(()=>{const d=relData(ID);return typeof d.s==='string'&&d.s.includes('Detalhes do voo FPIB')})()"))
    ok('as 4 unidades da SBM existem com o tempo de voo (FPIB Ilhabela 2:40, FPMR Maricá 2:37, FPPA Paraty 2:30, FPSA Saquarema 2:35)',pg.evaluate("['FPIB','FPMR','FPPA','FPSA'].every(k=>UN[k]&&FP[k]===k)") and pg.evaluate("UN.FPMR[1]==='Maricá'&&UN.FPPA[1]==='Paraty'&&UN.FPSA[1]==='Saquarema'&&UN.FPIB[2]==='2:40'&&UN.FPMR[2]==='2:37'&&UN.FPPA[2]==='2:30'&&UN.FPSA[2]==='2:35'"))
    # ---- o que já funcionava não muda
    ex=pg.evaluate("()=>{home();ex();const o=parse(document.querySelector('#mt').value,document.querySelector('#ch').value);return {ida:o.ida.length,ret:o.ret.length,tipo:o.m.tipo,dir:o.m.dir||''}}")
    ok('voo de exemplo do app continua lido (tipo ≠ PL, sem pergunta de sentido)',ex['ida']>0 and ex['ret']>0 and ex['tipo']!='PL' and ex['dir']=='',str(ex))
    b.close()
finally:
  srv.terminate()
print(f"\n{sum(res)}/{len(res)} verificações passaram"); sys.exit(0 if all(res) else 1)
