"""Visita: ver o Dashboard com voos inventados antes de entrar. Uso: python3 tests/visita.test.py <pasta-do-app> [porta] [pasta-das-fotos] [parte: computador, celular ou entrada]"""
import _apoio,sys,subprocess,time,json
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8990'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
U=f'http://localhost:{PORT}/'; res=[]; PARTE=sys.argv[4] if len(sys.argv)>4 else ''
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
# localStorage de verdade, visto por um quadro da mesma origem
REAL="()=>{const f=document.createElement('iframe');document.body.append(f);const s=f.contentWindow.localStorage,o={};for(let i=0;i<s.length;i++)o[s.key(i)]=s.getItem(s.key(i));f.remove();return JSON.stringify(o)}"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def nova(w,h,hora='2027-01-02T10:20:00',ls=None,**k):
        # cx sem o preposto do _apoio: aqui o aparelho tem de estar vazio
        cx=_apoio._new_context(b,viewport={'width':w,'height':h},service_workers='block',timezone_id='America/Sao_Paulo',device_scale_factor=2 if FOTOS else 1,**k)
        pg=cx.new_page(); pg.set_default_timeout(5000); pg.on('pageerror',lambda e:errs.append(str(e)))
        if hora: pg.clock.set_system_time(hora+'-03:00')
        pg.goto(U+'versao.js'); pg.evaluate("o=>{localStorage.clear();Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v))}",ls or {})
        pg.pede=[]; pg.on('request',lambda r:pg.pede.append(r.url)); return pg
    def abre(pg,q='?visita'):
        pg.goto(U+q); pg.wait_for_timeout(600); pg.evaluate("document.getElementById('vops-splash')?.remove()")
    def foto(pg,n):
        if FOTOS: pg.wait_for_timeout(400); pg.screenshot(path=f'{FOTOS}/{n}.png')
    titulo=lambda pg:pg.inner_text('#vv-t') if pg.locator('#vv-ov').count() else ''
    fecha=lambda pg:pg.click('#vv-ov .vv-s')

    for nome,w,h in (('computador',1440,900),('celular',390,844)):
        if PARTE not in ('',nome): continue
        pg=nova(w,h,ls={'loc6_pv':'[]','loc6i':'[{"id":"abc"}]','vops_teste':'Gojo'}); antes=pg.evaluate(REAL); abre(pg)
        ok(nome+': abre direto no Dashboard, sem entrada nem primeiro acesso',pg.locator('#vod').is_visible() and not pg.locator('#vops-gate').count() and pg.locator('#vops-preposto-gate').is_hidden())
        ok(nome+': tem voos e dois assumidos',pg.locator('#vod .fl').count()==11 and 'Meus voos (2)' in pg.inner_text('#vod .tabs'),pg.inner_text('#vod .tabs'))
        ok(nome+': avisa que é inventado',pg.get_by_text('Os dados são inventados').is_visible())
        ok(nome+': nada passa da largura',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        foto(pg,nome+'-1-olhada')
        ok(nome+': não mostra o que é só de quem trabalha',not pg.locator('#vod .vsrc').is_visible() and not pg.locator('#vops-diag-open').is_visible())
        pg.locator('#vod .fl').nth(2).click(); ok(nome+': escolher um voo funciona',pg.locator('#vod aside .sel').is_visible() and not titulo(pg)); pg.wait_for_timeout(500); ok(nome+': quem atende a unidade é inventado','Jujutsu Apoio' in pg.inner_text('#vod') and '3Marc' not in pg.inner_text('#vod'))
        pg.locator('#vod [data-vod=assumir]').first.click(); ok(nome+': assumir convida a entrar','assumir este voo' in titulo(pg),titulo(pg)); foto(pg,nome+'-2-convite'); fecha(pg)
        pg.locator('#vod [data-vod=aba][data-arg=meus]').click(); ok(nome+': aba Meus voos',pg.locator('#vod .fl').count()==2)
        pg.locator('#vod [data-vod=aba][data-arg=prog]').click(); pg.fill('#vod-search','caragua'); ok(nome+': busca',pg.locator('#vod .fl').count()==1); pg.fill('#vod-search','')
        pg.select_option('#vod-base','SBMI'); ok(nome+': outro aeroporto tem voos',pg.locator('#vod .fl').count()>2); pg.select_option('#vod-base','+'); ok(nome+': aeroporto novo convida','aeroporto' in titulo(pg) and not pg.locator('#vod-ov').count()); fecha(pg)
        pg.locator('#vod [data-vod=dia][data-arg="1"]').click(); ok(nome+': amanhã tem voos',pg.locator('#vod .fl').count()>2); pg.locator('#vod [data-vod=dia][data-arg="1"]').click(); ok(nome+': mais longe convida','outros dias' in titulo(pg)); fecha(pg)
        pg.keyboard.press('Escape'); pg.locator('#vbn:visible [data-n=voos],#vsn:visible [data-n=voos]').first.click(); ok(nome+': Meus voos abre, com hoje e ontem',pg.locator('#app [onclick^="abrirVoo("]').count()==4 and not titulo(pg)); foto(pg,nome+'-4-meus-voos')
        def toca(sel,quer):
            pg.locator(sel).first.click(); t=titulo(pg); ok(f'{nome}: {sel} convida',quer in t,t); pg.keyboard.press('Escape')
        toca('#app [onclick^="opPlanilhaCopyToday"]','Para copiar'); toca('#app [onclick*="del("]','Para apagar')
        pg.locator('#app [onclick^="rel("]').first.click(); ok(nome+': relatório abre',pg.get_by_text('Copiar relatório').is_visible()); pg.get_by_text('Fechar',exact=True).last.click(); ok(nome+': relatório fecha',not pg.get_by_text('Copiar relatório').count())
        pg.locator('#app [onclick^="abrirVoo("]').first.click(); pg.wait_for_timeout(300); ok(nome+': abre o voo com passageiros',pg.locator('#app .px').count()==7 and '4/7' in pg.inner_text('#app'))
        pg.locator('#app .px input[type=checkbox]:not(:checked)').first.click(); ok(nome+': marcar quem chegou funciona','5/7' in pg.inner_text('#app') and not titulo(pg)); foto(pg,nome+'-5-check-in')
        toca('#app [onclick^="cp("]','Para copiar'); toca('#app [onclick^="ed("]','Para salvar'); toca('#app [onclick="finalizar()"]','Para finalizar'); toca('#app [onclick="mgAbrir()"]','Para importar')
        pg.locator('#tabs [onclick*="st"]').nth(1 if pg.locator('#tabs [onclick*="st"]').nth(0).inner_text().strip().startswith('1') else 0).click(); pg.locator('#app [onclick*="pv(1)"]').click(); ok(nome+': gera o Status do Voo','Atendimento: 9000' in pg.inner_text('#app')); foto(pg,nome+'-6-status')
        toca('#app .radar a','link'); toca('#app [onclick^="cpy"]','Para copiar')
        pg.evaluate("tr1()"); ok(nome+': equipe da transferência é inventada',pg.evaluate("Object.values(EQ).flat().every(x=>!x||/^(Ahri|Shadow|RADIO|Nobara|Triss|Ekko|Panam)/.test(x))")); pg.evaluate("trOff()")
        for n,tx in (('inicio','O que você quer fazer'),('prox','PX-VIX'),('novo','Ler manifesto'),('comm','Comunicações'),('manual','Manual'),('unid','Jujutsu Apoio'),('cfg','Aparência')):
            pg.evaluate("n=>{const b=document.createElement('button');b.setAttribute('onclick',`nav('${n}')`);document.body.append(b);b.click();b.remove()}",n); pg.wait_for_timeout(200)
            t=pg.evaluate("document.querySelector('#app').textContent"); ok(f'{nome}: tela {n}',tx in t and not titulo(pg),t[:200])
            rs=[x for x in ('3Marc','Equinor','TotalEnergies','ASA Brasil','Oliveira Transportes','PR-JBQ') if x in t and n!='cfg']; ok(f'{nome}: tela {n} sem cadastro de verdade',not rs,rs)
            ok(f'{nome}: tela {n} cabe na largura',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            if n=='novo': toca('#app [onclick="pdfPick()"]','Para importar'); toca('#app [onclick="go()"]','Para importar')
            if n=='prox': toca('#app [onclick="pvOpen()"]','planejar')
            if n=='unid': foto(pg,nome+'-7-unidades')
        ok(nome+': o endereço continua na visita','?visita' in pg.url,pg.url)
        ok(nome+': o que era do aparelho continua igual',pg.evaluate(REAL)==antes,pg.evaluate(REAL))
        pg.wait_for_timeout(2500); fora=[u for u in pg.pede if 'localhost' not in u and 'api.met.no' not in u and not u.startswith(('data:','blob:'))]; ok(nome+': nada sai para a nuvem nem para a planilha',not fora,fora)
        pg.click('#vv-barra button'); pg.wait_for_timeout(1500); ok(nome+': Entrar leva à entrada',pg.locator('#vops-gate').is_visible() and '?entrar' in pg.url)
        pg.context.close()

    if PARTE in ('','entrada'):
        for hora in ('2027-01-02T00:02:00','2027-01-02T23:55:00'):
            pg=nova(1280,900,hora); abre(pg); hs=pg.locator('#vod .fl .hr').all_inner_texts(); ok('hora extrema '+hora[11:16],len(hs)==11 and all(len(x)==5 and x<'24:00' for x in hs),hs); pg.context.close()

        FORA="VOPSCloud.core.onSignedOut()"
        pg=nova(390,844); abre(pg,''); pg.evaluate(FORA); pg.wait_for_url('**/?visita'); pg.wait_for_timeout(600); ok('aparelho novo: vai sozinho para a olhada, sem abertura de novo',pg.locator('#vod').is_visible() and not pg.locator('#vops-splash').count()); pg.context.close()
        pg=nova(390,844,ls={'vops_ja_entrou':'1'}); abre(pg,''); pg.evaluate(FORA); pg.wait_for_timeout(500); ok('quem já entrou vê a entrada',pg.locator('#vops-gate').is_visible() and 'visita' not in pg.url)
        ok('a entrada tem o botão da olhada',pg.get_by_text('Dar uma olhada antes').is_visible()); foto(pg,'celular-3-entrada'); pg.get_by_text('Dar uma olhada antes').click(); pg.wait_for_url('**/?visita'); pg.context.close()
        pg=nova(390,844); abre(pg,'?entrar'); pg.evaluate(FORA); pg.wait_for_timeout(500); ok('?entrar não volta para a olhada',pg.locator('#vops-gate').is_visible() and 'entrar' in pg.url); pg.context.close()
        pg=nova(390,844); abre(pg,'?k=poro'); pg.evaluate(FORA); pg.wait_for_timeout(500); ok('link com chave não é desviado','visita' not in pg.url,pg.url); pg.context.close()
    ok('sem erro de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
print(f'{sum(res)}/{len(res)}'); sys.exit(0 if res and all(res) else 1)
