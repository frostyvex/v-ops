"""Imagem do desembarque guardada (4.62.0): reabre pronta neste e em outro aparelho, mostra gerada/copiada/salva/enviada, avisa quando os dados mudam e recolhe a edição.
Uso: python3 tests/desembarque-guardada-4_62_0.test.py <pasta-do-app> [porta]   Capturas em /tmp/guardada_*.png"""
import sys,subprocess,time
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8975'
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
G="document.querySelectorAll('#vops-splash').forEach(e=>e.remove());document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
SEED="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),hoje=p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
 const g=(d,...n)=>n.map(x=>({n:x,d,s:0}));
 localStorage.setItem('loc6t','d');
 localStorage.setItem('loc6_a',JSON.stringify({m:{date:hoje,etd:'07:30',unit:'MV27',atend:'501',cia:'Omni',prefix:'PR-OOV'},ida:[{n:'Ezreal Loiro',e:'MODEC',c:'Técnico'}],ret:[],man:{ci:'',troca:'',ns:{on:false,sel:[],tx:''},rt:{on:false,tx:''},ml:{on:false,tx:''},fr:{on:false,tx:''}},
 cars:[{n:'115',p:g('Aeroporto Galeão - GIG','Jinx de Zaun','Yennefer de Vengerberg')},{n:'146',p:[...g('Rodoviária Novo Rio','Levi Ackerman','Satoru Gojo','Astarion Ancunin'),...g('Shopping Estrada Campos','Johnny Silverhand')]}],fin:0,ok:true,tab:'md'}));
 localStorage.setItem('loc6i',JSON.stringify([{id:'a',t:'MV27',d:'',a:'',h:'',f:0,z:0}]))}"""
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print('OK   ' if c else 'FALHA',n,d)
IMG='#vops-disemb-image-preview'
def abre(pg):
  pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.evaluate("abrirVoo('a')"); pg.wait_for_timeout(400); pg.evaluate("S.tab='md';save();app()")
def nova(b,W,H):
  c=b.new_context(viewport={'width':W,'height':H},accept_downloads=True,permissions=['clipboard-read','clipboard-write']); pg=c.new_page(); pg.set_default_timeout(6000); pg.on('pageerror',lambda e:errs.append(str(e))); return pg
saida=lambda pg: pg.inner_text('#vops-disemb-saida')
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nome,W,H in [('pc',1100,900),('celular',390,844)]:
      pg=nova(b,W,H); pg.goto(f'http://localhost:{PORT}/index.html'); pg.evaluate(SEED); abre(pg)
      ok(f'[{nome}] começa dizendo que não foi gerada','não gerada' in saida(pg) and not pg.query_selector(IMG))
      ok(f'[{nome}] edição aberta antes da primeira imagem',pg.evaluate("document.querySelector('.vops-disemb-editor').open"))
      pg.click('text=Aplicar alterações e gerar PNG'); pg.wait_for_selector(IMG); pg.wait_for_timeout(500)
      ok(f'[{nome}] gerar recolhe a edição',not pg.evaluate("document.querySelector('.vops-disemb-editor').open"))
      pg.wait_for_timeout(700); pg.screenshot(path=f'/tmp/guardada_{nome}_tela.png')
      y=pg.evaluate("document.getElementById('vops-disemb-image-card').getBoundingClientRect().top"); ok(f'[{nome}] depois de gerar, a tela fica no começo do cartão',100<y<260,y)
      ok(f'[{nome}] mostra gerada e o que falta',all(x in saida(pg) for x in ['✓ Gerada às','○ Não copiada','○ Não salva','○ Não enviada']),saida(pg)[:90])
      pg.click('text=Copiar imagem para o Teams'); pg.wait_for_selector('text=✓ Copiada às')
      with pg.expect_download(): pg.click('text=Salvar imagem (PNG)')
      pg.wait_for_selector('text=✓ Salva às')
      pg.evaluate("window.VDrops={sendImage:async()=>({ok:true})}"); pg.click('text=Enviar imagem ao V-Drops'); pg.wait_for_selector('text=✓ No V-Drops às')
      abre(pg); pg.wait_for_selector(IMG)
      ok(f'[{nome}] reabrir o voo traz a imagem e a situação',all(x in saida(pg) for x in ['✓ Gerada','✓ Copiada','✓ Salva','✓ No V-Drops']))
      ok(f'[{nome}] edição continua recolhida',not pg.evaluate("document.querySelector('.vops-disemb-editor').open"))
      ok(f'[{nome}] sem rolagem lateral',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
      pg.locator('#vops-disemb-image-card').screenshot(path=f'/tmp/guardada_{nome}.png')
      dados=pg.evaluate("Object.fromEntries(Object.entries(localStorage))")
      p2=nova(b,W,H); p2.goto(f'http://localhost:{PORT}/index.html'); p2.evaluate("d=>{/* como chega da nuvem: campos em ordem alfabética e sem a marca de tela */const o=x=>Array.isArray(x)?x.map(o):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,o(x[k])])):x;for(const k in d){let v=d[k];if(k==='loc6_a'){const f=o(JSON.parse(v));delete f.vopsVisualEditorOpen;v=JSON.stringify(f)}localStorage.setItem(k,v)}}",dados); abre(p2); p2.wait_for_selector(IMG)
      ok(f'[{nome}] outro aparelho com o mesmo voo mostra a imagem copiada','✓ Copiada' in saida(p2) and not p2.evaluate("document.querySelector('.vops-disemb-editor').open")); p2.context.close()
      ok(f'[{nome}] a imagem não pesa no voo salvo',len(dados['loc6_a'])<8000,len(dados['loc6_a']))
      pg.evaluate("S.cars[0].p[0].d='Hotel Ibis';save();md()")
      ok(f'[{nome}] dado mudou: avisa que está desatualizada e esconde a antiga','desatualizada' in saida(pg) and not pg.query_selector(IMG))
      pg.evaluate("S.cars[0].p[0].d='Aeroporto Galeão - GIG';save();md()"); pg.wait_for_selector(IMG)
      ok(f'[{nome}] dado voltou: a imagem volta com a situação','✓ Copiada' in saida(pg))
      pg.click('.vops-disemb-editor>summary'); pg.fill('[data-vops-visual=vehicle-number][data-vehicle="0"]','116')
      ok(f'[{nome}] editar também avisa, sem tirar o cursor do campo','desatualizada' in saida(pg) and pg.evaluate("document.activeElement.value")=='116')
      pg.click('text=Gerar de novo'); pg.wait_for_selector(IMG)
      ok(f'[{nome}] imagem nova começa como não copiada','○ Não copiada' in saida(pg))
      pg.click('#vops-disemb-image-card>summary'); pg.wait_for_timeout(100); pg.evaluate('md()')
      ok(f'[{nome}] o cartão inteiro recolhe e fica recolhido',not pg.evaluate("document.getElementById('vops-disemb-image-card').open"))
      ok(f'[{nome}] recolhido, o título diz a situação',pg.inner_text('#vops-disemb-resumo')=='gerada')
      pg.screenshot(path=f'/tmp/guardada_{nome}_fechado.png'); pg.context.close()
    ok('Sem erros de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
