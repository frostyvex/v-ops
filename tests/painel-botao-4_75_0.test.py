"""V-OPS 4.75.0: botão "Enviar ao V-OPS" no painel da Petrobras. Página do painel e gerenciador de scripts simulados; voos fictícios.
Uso: python3 tests/painel-botao-4_75_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,datetime,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8955'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
D=datetime.date.today().strftime('%d/%m/%Y'); US=open(ROOT+'/assistant/vops-painel-petrobras.user.js',encoding='utf8').read()
GM="()=>{window.S={};window.L={};window.GM_getValue=(k,d)=>k in S?S[k]:d;window.GM_setValue=(k,v)=>{S[k]=v;L[k]&&L[k](k,0,v)};window.GM_addValueChangeListener=(k,f)=>{L[k]=f}}"
def tr(h,a,d,n,c,m,s): return '<tr class="table-row">'+''.join(f'<td data-header="{k}"><div><span>{v}</span></div></td>' for k,v in zip(['Horário','Aeroporto','Destino','Voo','Cia Aérea','Mod. Aeronave','Status','Obs.'],[f'{D} {h}:00',a,d,n,c,m,s,'']))+'</tr>'
HTML='<meta charset=utf8><div>Olá, Ciri de Cintra (login)</div><button class="btn btn-takeoff-land-primary">Partidas</button><button class="btn btn-takeoff-land-secundary">Chegadas</button><p>2 Registros / Última informação de voos recebidos em: '+D+' 09:10:12</p><table>'+tr('23:10','JACAREPAGUÁ - AGUP','FPAR','900000001','LIDER','S-92A','Previsto')+tr('23:50','JACAREPAGUÁ - AGUP','FPCR','900000004','OMNI','AW189','Previsto')+'</table>'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]; pedidos=[]
    cx=b.new_context(viewport={'width':1366,'height':900},service_workers='block',device_scale_factor=2)
    def rota(r):
        u=r.request.url
        if 'transporteaereo.petrobras' in u: pedidos.append(u); return r.fulfill(body=HTML,content_type='text/html; charset=utf-8')
        return r.continue_() if '//localhost' in u else r.abort()
    cx.route('**/*',rota)
    def app():
        p=cx.new_page(); p.on('pageerror',lambda x:errs.append(str(x))); p.goto(f'http://localhost:{PORT}/index.html'); p.wait_for_timeout(700)
        p.evaluate("()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated');nav('dash')}"); p.wait_for_timeout(200); return p
    v=app(); v.evaluate("document.querySelector('.pill [data-vod=ptabre]').click()"); ok('sem o script, a seta ensina a instalar',v.locator('#vod-ov a[href$="vops-painel-petrobras.user.js"]').count()==1)
    if FOTOS: v.wait_for_timeout(2500); v.screenshot(path=FOTOS+'/1-instalar.png')
    v.evaluate(GM); v.evaluate(US); v.evaluate("document.querySelector('[data-vod=fechar]').click();document.querySelector('[data-vod=colar]').click()"); v.evaluate("()=>{window.ab=[];window.open=(...a)=>{ab.push(a)}}"); v.evaluate("document.querySelector('#vod-ov [data-vod=ptabre]').click()"); ok('com o script, a seta abre o painel e avisa que foi daqui',v.evaluate("Date.now()-S['vops-abriu']<5000&&ab.length==1&&ab[0][0].endsWith('paineldevoos&MenuName=Painel%20de%20voos')"),v.evaluate('ab')); v.evaluate("document.querySelector('[data-vod=colar]').click()")
    k=cx.new_page(); k.on('pageerror',lambda x:errs.append(str(x))); k.goto('https://transporteaereo.petrobras.com.br/painel'); k.evaluate(GM); k.evaluate(US)
    k.wait_for_selector('#vops-painel-botao'); k.wait_for_timeout(1800); ok('sem clique, nada é lido nem enviado',k.evaluate("Object.keys(S).length")==0)
    n=len(pedidos); k.click('#vops-painel-botao > button'); k.wait_for_timeout(200); e=k.evaluate("S['painel-envio']")
    ok('envia só os voos, nada do menu ou do login',e['texto'].count('9000000')==2 and 'Ciri' not in e['texto'] and 'Cintra' not in e['texto'],e)
    ok('o clique não consulta o site',len(pedidos)==n)
    v.evaluate("e=>GM_setValue('painel-envio',e)",e); v.wait_for_timeout(300); r=v.evaluate("S['painel-resposta']"); ok('V-OPS recebe e responde',r and r['ok'] and '2 voos lidos' in r['msg'],r)
    ok('a lista aparece no Dashboard e a janela Colar fecha',v.locator('#vod .fl').count()==2 and v.locator('#vod-ov').count()==0,v.locator('#vod').inner_text()[:400])
    k.evaluate("r=>GM_setValue('painel-resposta',r)",r); ok('o painel mostra a resposta','2 voos lidos' in k.inner_text('#vops-painel-botao') and k.locator('#vops-painel-botao > button').is_enabled())
    if FOTOS: v.screenshot(path=FOTOS+'/2-recebido.png')
    v.evaluate("()=>{localStorage.removeItem('vops_ptbr_v1');L['painel-envio']()}"); v.wait_for_timeout(200); ok('a mesma lista não entra duas vezes',v.evaluate("localStorage.getItem('vops_ptbr_v1')")is None)
    v.evaluate("e=>GM_setValue('painel-envio',{...e,id:'velho',ts:Date.now()-16*60000})",e); v.wait_for_timeout(200); ok('lista com mais de 15 minutos é ignorada',v.evaluate("localStorage.getItem('vops_ptbr_v1')")is None)
    v.bring_to_front(); v.fill('#vod-search','FP'); v.focus('#vod-search'); v.evaluate("e=>GM_setValue('painel-envio',{...e,id:'novo',ts:Date.now()})",e); v.wait_for_timeout(200)
    ok('quem está digitando não é interrompido',v.evaluate("document.activeElement.id+document.activeElement.value")=='vod-searchFP' and v.evaluate("!!localStorage.getItem('vops_ptbr_v1')"))
    v.evaluate("()=>GM_setValue('painel-envio',{id:'x',ts:Date.now(),texto:'<img src=x onerror=alert(1)>'})"); v.wait_for_timeout(200); ok('texto estranho é recusado',v.evaluate("S['painel-resposta'].ok")is False)
    w=app(); w.evaluate(GM); w.evaluate("e=>{localStorage.removeItem('vops_ptbr_v1');S['painel-envio']={...e,ts:Date.now()}}",e); w.evaluate(US); w.wait_for_timeout(300); ok('V-OPS aberto depois recebe sozinho',w.evaluate("S['painel-resposta']&&S['painel-resposta'].ok"))
    k.click('#vops-painel-botao > button'); k.wait_for_timeout(2900); ok('sem resposta, diz que guardou e oferece voltar','2 voos guardados' in k.inner_text('#vops-painel-botao') and k.get_by_role('button',name='Voltar ao V-OPS').count()==1)
    k.evaluate("()=>{S={};const[a,c]=document.querySelectorAll('.btn');a.className='btn btn-takeoff-land-secundary';c.className='btn btn-takeoff-land-primary'}"); k.click('#vops-painel-botao > button'); ok('Chegadas não é enviada','Toque em Partidas' in k.inner_text('#vops-painel-botao') and k.evaluate("!S['painel-envio']"))
    k.evaluate("()=>{const[a,c]=document.querySelectorAll('.btn');c.className='btn btn-takeoff-land-secundary';a.className='btn btn-takeoff-land-primary';document.querySelectorAll('td[data-header=\"Cia Aérea\"] div').forEach((e,i)=>{e.innerHTML='<img src=\"/logo'+i+'.png\">'})}"); k.wait_for_timeout(700); k.click('#vops-painel-botao > button'); k.wait_for_timeout(300); ok('com o logotipo no lugar do nome, a companhia continua certa','LIDER' in k.evaluate("S['painel-envio'].texto") and len(k.evaluate("S.logos"))==2)
    k.evaluate("document.querySelector('table').remove()"); k.wait_for_timeout(2900); k.click('#vops-painel-botao > button'); k.wait_for_timeout(200); ok('sem lista, pede para esperar','ainda não apareceu' in k.inner_text('#vops-painel-botao'))
    # celular: o site só desenha a tabela quando a marca do body é "desktop"; iPhone só tem GM.* assíncrono, sem aviso de mudança
    GMI="()=>{window.S={};window.GM={getValue:async(k,d)=>k in S?S[k]:d,setValue:async(k,v)=>{S[k]=v},closeTab:async()=>{window.fechou=1}}}"
    m=b.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'); m.route('**/*',rota); cx=m
    h=m.new_page(); h.on('pageerror',lambda x:errs.append(str(x))); h.goto('https://transporteaereo.petrobras.com.br/painel')
    h.evaluate("()=>{const t=document.querySelector('table'),b=document.body;b.className='phone portrait';t.remove();new MutationObserver(()=>{if(b.classList.contains('desktop'))setTimeout(()=>b.append(t),200);else t.remove()}).observe(b,{attributes:true})}"); h.evaluate(GMI); h.evaluate(US); h.wait_for_selector('#vops-painel-botao')
    n=len(pedidos); h.tap('#vops-painel-botao button'); h.wait_for_timeout(1200); e=h.evaluate("S['painel-envio']"); ok('celular: pede a tabela completa ao site e lê',e and e['texto'].count('9000000')==2 and 'JACAREPAGUÁ' in e['texto'] and len(pedidos)==n,e)
    h.wait_for_timeout(2600); h.evaluate("S['vops-visto']=Date.now()");
    if FOTOS: h.screenshot(path=FOTOS+'/5-celular-painel.png')
    h.get_by_role('button',name='Voltar ao V-OPS').tap(); h.wait_for_timeout(200); ok('celular: voltar fecha a aba do painel',h.evaluate('window.fechou')==1)
    i=app(); i.evaluate("document.querySelector('.pill [data-vod=ptabre]').click()"); t=i.locator('#vod-ov').inner_text(); ok('iPhone: ensina com o Userscripts','Userscripts' in t and 'Tampermonkey' not in t,t)
    if FOTOS: i.screenshot(path=FOTOS+'/4-celular-instalar.png')
    i.evaluate("document.querySelector('[data-vod=fechar]').click()"); i.evaluate(GMI); i.evaluate(US); i.evaluate("e=>{S['painel-envio']={...e,ts:Date.now()}}",e); i.wait_for_timeout(2600); ok('iPhone: V-OPS recebe ao voltar para a tela',i.locator('#vod .fl').count()==2 and i.evaluate("S['painel-resposta'].ok"))
    ok('celular sem rolagem lateral',i.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    if FOTOS: i.screenshot(path=FOTOS+'/6-celular-recebido.png')
    # a página inicial do site no lugar do painel: só leva ao painel quem veio do V-OPS, com um toque só
    INI="()=>{document.body.className='tablet portrait';document.body.innerHTML='<a href=\"#\" onclick=\"window.foi=(window.foi||0)+1\"><img src=\"/x/GetFileURL?FileId=1Painel de Voos.png&Extension=png\"></a><a href=\"#\" onclick=\"window.errou=1\"><img src=\"/x/Meus voos.png\"></a>'}"
    for nome,S0,quer in (('quem vem da seta vai ao painel, uma vez só',"{'vops-abriu':Date.now()}",1),('quem entrou por conta própria fica onde está','{}',None),('toque antigo na seta não vale',"{'vops-abriu':Date.now()-90000}",None)):
        g=b.new_context(service_workers='block'); g.route('**/*',rota); y=g.new_page(); y.goto('https://transporteaereo.petrobras.com.br/inicio'); y.evaluate(INI); y.evaluate(GM); y.evaluate('()=>{window.S='+S0+'}'); y.evaluate(US); y.wait_for_timeout(1800)
        ok(nome,y.evaluate('window.foi')==quer and y.evaluate('window.errou') is None and y.locator('#vops-painel-botao').count()==0,y.evaluate('window.foi')); g.close()
    g=b.new_context(service_workers='block'); g.route('**/*',rota); y=g.new_page(); y.goto('https://transporteaereo.petrobras.com.br/p?PageUrl=paineldevoos'); y.evaluate("()=>{document.body.className='tablet portrait';document.body.innerHTML='<div class=\"osui-accordion-item\">Hora</div>'}"); y.evaluate(GM); y.evaluate(US); y.wait_for_timeout(900); ok('tablet em pé: o botão aparece mesmo sem Partidas e Chegadas',y.locator('#vops-painel-botao').count()==1)
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
