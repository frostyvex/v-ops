"""V-OPS 4.73.0: botão "Enviar ao V-OPS" no painel da Petrobras. Página do painel e gerenciador de scripts simulados; voos fictícios.
Uso: python3 tests/painel-botao-4_73_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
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
    v=app(); v.evaluate("document.querySelector('[data-vod=colar]').click()"); ok('sem o script, a janela Colar ensina a instalar',v.locator('#vod-ov a[href$="vops-painel-petrobras.user.js"]').count()==1)
    if FOTOS: v.wait_for_timeout(2500); v.screenshot(path=FOTOS+'/1-instalar.png')
    v.evaluate(GM); v.evaluate(US); v.evaluate("document.querySelector('[data-vod=fechar]').click();document.querySelector('[data-vod=colar]').click()"); ok('com o script, diz que está instalado','Botão instalado' in v.locator('#vod-ov').inner_text())
    k=cx.new_page(); k.on('pageerror',lambda x:errs.append(str(x))); k.goto('https://transporteaereo.petrobras.com.br/painel'); k.evaluate(GM); k.evaluate(US)
    k.wait_for_selector('#vops-painel-botao'); k.wait_for_timeout(1800); ok('sem clique, nada é lido nem enviado',k.evaluate("Object.keys(S).length")==0)
    n=len(pedidos); k.click('#vops-painel-botao button'); e=k.evaluate("S['painel-envio']")
    ok('envia só os voos, nada do menu ou do login',e['texto'].count('9000000')==2 and 'Ciri' not in e['texto'] and 'Cintra' not in e['texto'],e)
    ok('o clique não consulta o site',len(pedidos)==n)
    v.evaluate("e=>GM_setValue('painel-envio',e)",e); v.wait_for_timeout(300); r=v.evaluate("S['painel-resposta']"); ok('V-OPS recebe e responde',r and r['ok'] and '2 voos lidos' in r['msg'],r)
    ok('a lista aparece no Dashboard e a janela Colar fecha',v.locator('#vod .fl').count()==2 and v.locator('#vod-ov').count()==0,v.locator('#vod').inner_text()[:400])
    k.evaluate("r=>GM_setValue('painel-resposta',r)",r); ok('o painel mostra a resposta','2 voos lidos' in k.inner_text('#vops-painel-botao') and k.locator('#vops-painel-botao button').is_enabled())
    if FOTOS: v.screenshot(path=FOTOS+'/2-recebido.png')
    v.evaluate("()=>{localStorage.removeItem('vops_ptbr_v1');S['painel-resposta']&&L['painel-envio'](0,0,S['painel-envio'])}"); ok('a mesma lista não entra duas vezes',v.evaluate("localStorage.getItem('vops_ptbr_v1')")is None)
    v.evaluate("e=>GM_setValue('painel-envio',{...e,id:'velho',ts:Date.now()-16*60000})",e); v.wait_for_timeout(200); ok('lista com mais de 15 minutos é ignorada',v.evaluate("localStorage.getItem('vops_ptbr_v1')")is None)
    v.bring_to_front(); v.fill('#vod-search','FP'); v.focus('#vod-search'); v.evaluate("e=>GM_setValue('painel-envio',{...e,id:'novo',ts:Date.now()})",e); v.wait_for_timeout(200)
    ok('quem está digitando não é interrompido',v.evaluate("document.activeElement.id+document.activeElement.value")=='vod-searchFP' and v.evaluate("!!localStorage.getItem('vops_ptbr_v1')"))
    v.evaluate("()=>GM_setValue('painel-envio',{id:'x',ts:Date.now(),texto:'<img src=x onerror=alert(1)>'})"); v.wait_for_timeout(200); ok('texto estranho é recusado',v.evaluate("S['painel-resposta'].ok")is False)
    w=app(); w.evaluate(GM); w.evaluate("e=>{localStorage.removeItem('vops_ptbr_v1');S['painel-envio']={...e,ts:Date.now()}}",e); w.evaluate(US); w.wait_for_timeout(300); ok('V-OPS aberto depois recebe sozinho',w.evaluate("S['painel-resposta']&&S['painel-resposta'].ok"))
    k.click('#vops-painel-botao button'); k.wait_for_timeout(5300); ok('sem resposta, oferece abrir o V-OPS',k.locator('#vops-painel-botao a').count()==1)
    k.evaluate("()=>{S={};const[a,c]=document.querySelectorAll('.btn');a.className='btn btn-takeoff-land-secundary';c.className='btn btn-takeoff-land-primary'}"); k.click('#vops-painel-botao button'); ok('Chegadas não é enviada','Toque em Partidas' in k.inner_text('#vops-painel-botao') and k.evaluate("!S['painel-envio']"))
    k.evaluate("()=>{const[a,c]=document.querySelectorAll('.btn');c.className='btn btn-takeoff-land-secundary';a.className='btn btn-takeoff-land-primary';document.querySelectorAll('td[data-header=\"Cia Aérea\"] div').forEach((e,i)=>{e.innerHTML='<img src=\"/logo'+i+'.png\">'})}"); k.wait_for_timeout(700); k.click('#vops-painel-botao button'); ok('com o logotipo no lugar do nome, a companhia continua certa','LIDER' in k.evaluate("S['painel-envio'].texto") and len(k.evaluate("S.logos"))==2)
    k.evaluate("document.querySelector('table').remove()"); k.wait_for_timeout(5600); k.click('#vops-painel-botao button'); ok('janela estreita: explica o que fazer','aumente' in k.inner_text('#vops-painel-botao'))
    ok('nenhum erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(sum(res),'de',len(res)); sys.exit(0 if all(res) else 1)
