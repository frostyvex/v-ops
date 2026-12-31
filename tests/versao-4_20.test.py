"""Testes da versão 4.20.0: o número da versão vive num lugar só (versao.js) e aparece igual no menu lateral, nas Configurações e no service worker.
Uso: python3 tests/versao-4_20.test.py <pasta-do-app> [porta]   (Chromium/Playwright; remove a tela de login só para o teste)"""
import sys,subprocess,time,re,os,shutil,tempfile
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=os.path.abspath(sys.argv[1]); PORT=int(sys.argv[2]) if len(sys.argv)>2 else 8920
G="document.getElementById('vops-gate')&&document.getElementById('vops-gate').remove();document.documentElement.removeAttribute('data-vops-gate')"
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,d)
def rd(p): return open(os.path.join(ROOT,p),encoding='utf8').read()
V=re.search(r"VOPS_VERSAO\s*=\s*'([^']+)'",rd('versao.js')).group(1)
print('  versão em versao.js:',V)
# ---- estático: ninguém mais escreve o número na mão
idx,sw=rd('index.html'),rd('sw.js')
ok('versao.js tem um número no formato X.Y.Z',re.fullmatch(r'\d+\.\d+\.\d+',V))
scripts=re.findall(r'<script[^>]*\bsrc="([^"?]+)',idx)
ok('index.html carrega versao.js antes do resto',scripts[:1]==['versao.js'],str(scripts[:3]))
# 4.35.5: o ?v= dos endereços evita arquivo velho no cache. Todos têm de ser iguais a versao.js.
urls=re.findall(r'\?v=(\d+\.\d+\.\d+)',idx)+re.findall(r'\?v=(\d+\.\d+\.\d+)',sw)
ok('todo ?v= de index.html e sw.js é igual a versao.js',bool(urls) and set(urls)=={V},str(set(urls)))
ok('sw.js lê a versão de versao.js (importScripts) e não tem outro número escrito',f"importScripts('versao.js?v={V}')" in sw and 'self.VOPS_VERSAO' in sw and not re.search(r"v-ops-\d",sw))
ok("sw.js guarda versao.js no cache offline","'./versao.js'" in sw)
ok('index.html não tem "Versão X.Y.Z" nem "V-OPS X.Y.Z" escritos na mão (fora de comentários)',not re.search(r'(Vers[ãa]o|V-OPS)\s+\d+\.\d+\.\d+',re.sub(r'/\*.*?\*/|<!--.*?-->','',idx,flags=re.S)))
ok('some o texto "base 8.2.1"','8.2.1' not in idx)
def rodar(pasta,porta,esperado):
    srv=subprocess.Popen(['python3','-m','http.server',str(porta)],cwd=pasta,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(); pg=b.new_context(viewport={'width':1280,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(f'http://localhost:{porta}/index.html'); pg.wait_for_timeout(600); pg.evaluate(G); pg.wait_for_timeout(300)
            side=pg.evaluate("(document.querySelector('#vsn .sfoot')||{}).textContent||''")
            ok(f'menu lateral mostra V-OPS {esperado}',f'V-OPS {esperado}' in side,side[:60])
            pg.evaluate("cfg()"); pg.wait_for_timeout(300)
            t=pg.evaluate("document.body.innerText")
            ok(f'Configurações (Sobre) mostra Versão {esperado}',f'Versão {esperado}.' in t)
            ok('Configurações não mostra mais "base"','(base' not in t)
            r=pg.evaluate("fetch('sw.js').then(r=>r.text()).then(()=>self.VOPS_VERSAO)")
            ok('window.VOPS_VERSAO é o valor de versao.js',r==esperado,str(r))
            b.close()
    finally: srv.terminate()
rodar(ROOT,PORT,V)
# ---- prova de "um lugar só": copia o app, troca SÓ versao.js, e tudo muda junto
tmp=tempfile.mkdtemp(); cp=os.path.join(tmp,'app'); shutil.copytree(ROOT,cp,ignore=shutil.ignore_patterns('tests','vendor','__pycache__'))
open(os.path.join(cp,'versao.js'),'w',encoding='utf8').write("self.VOPS_VERSAO='9.8.7';\n")
rodar(cp,PORT+1,'9.8.7'); shutil.rmtree(tmp,ignore_errors=True)
ok('Sem erros de JavaScript',not errs,str(errs))
f=res.count(False);print(f'\nAprovados: {len(res)-f} · Falhas: {f}');sys.exit(1 if f else 0)
