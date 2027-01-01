"""V-OPS 4.85.0: avisos no celular com o app fechado. Conta, script do Google e serviço de notificação simulados; o service worker é o de verdade.
Uso: python3 tests/avisos-4_85_0.test.py <pasta-do-app> [porta] [pasta-das-fotos]"""
import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import _apoio  # bloqueia a rede externa e salva um preposto fictício
ROOT=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8960'; FOTOS=sys.argv[3] if len(sys.argv)>3 else ''
srv=subprocess.Popen(['python3','-m','http.server',PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
res=[];errs=[]
def ok(n,c,d=''): res.append(bool(c)); print(('OK   ' if c else 'FALHA'),n,'' if c else d)
LIMPA="()=>{['vops-splash','vops-preposto-gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});VOPSCloud.hideGate();document.body.classList.remove('gated');document.documentElement.removeAttribute('data-vops-gate')}"
# voo daqui a 3 horas, no mesmo dia (relógio fixo às 10h)
VOO="""()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),F={m:{date:p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear(),etd:'14:25',unit:'MV30',atend:'900001',cia:'Omni',prefix:'PR-AOT'},ida:[{n:'GERALT DE RIVIA',e:'Kaer Morhen'}],ret:[{n:'LEVI ACKERMAN',e:'Paradis'}],man:{},al:[],ok:true};localStorage.setItem('loc6_vooteste1',JSON.stringify(F));localStorage.setItem('loc6i',JSON.stringify([{id:'vooteste1',t:1}]))}"""
U='https://script.google.com/macros/s/AKfycbxTESTEteste1234567890/exec'; PUB='B'+'A'*86
CONTA="""(a)=>{const s=VOPSCloud.state();s.uid='levihackerman1';s.user={email:'levi@paradis.test'};s.status='ok';VOPSCloud.isAdmin=()=>a.adm;window.gravou=[];
 let c=a.cfg;VOPSCloud.avisos={token:async()=>'a.b.c',ler:async()=>c,gravar:async d=>{gravou.push(d);c=d}};
 const S=n=>({endpoint:'https://fcm.googleapis.com/fcm/send/'+n,options:{},getKey:k=>new Uint8Array(k==='auth'?16:65).fill(4).buffer,unsubscribe:async()=>{window.morreu=(window.morreu||0)+1;window.sub=null;return true}});
 window.sub=null;PushManager.prototype.getSubscription=async()=>window.sub;PushManager.prototype.subscribe=async o=>{window.pediu=o.userVisibleOnly;return window.sub=S('A')}}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chromium')  # a versão reduzida do navegador nega notificações
    for nome,W,H,cel in (('1-celular',390,844,True),('2-computador',1366,860,False)):
      cx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if FOTOS else 1,has_touch=cel,is_mobile=cel,timezone_id='America/Sao_Paulo')
      cx.grant_permissions(['notifications'],origin=f'http://localhost:{PORT}')
      posts=[]; velho=[False]
      def google(r):
        if r.request.method=='POST':
          q=json.loads(r.request.post_data); posts.append(q); r.fulfill(json={'ok':True,'n':1},headers={'Access-Control-Allow-Origin':'*'})
        else: r.fulfill(json={'ok':False,'err':'link'} if velho[0] else {'ok':True,'avisos':{'pub':PUB,'gat':True}},headers={'Access-Control-Allow-Origin':'*'})
      cx.route('https://script.google.com/**',google)
      p=cx.new_page(); p.on('pageerror',lambda e:errs.append(str(e)+(e.stack or '')[:400])); p.clock.install(time='2027-01-04T10:00:00-03:00'); p.goto(f'http://localhost:{PORT}/index.html'); p.clock.run_for(900); p.wait_for_timeout(500); p.evaluate(LIMPA); p.evaluate(VOO)
      p.evaluate("navigator.serviceWorker.ready.then(()=>1)")
      # administrador: publica o endereço sozinho
      velho[0]=True; p.evaluate(CONTA,{'adm':True,'cfg':None}); p.evaluate(f"localStorage.setItem('vops_offvoos_link','{U}?k=chavechavechave1')")
      ok(nome+': com o script antigo, não liga',p.evaluate("VOPSAvisos.religar()")==False and p.evaluate("VOPSAvisos.scriptVelho()")=='velho' and not posts)
      p.evaluate('VOPSPendencias.confere()'); ok(nome+': e o sininho do administrador avisa',p.evaluate("VOPSPendencias.lista().some(x=>x.id==='avisos-velho')"))
      velho[0]=False; ok(nome+': com o script novo, liga e publica para a equipe',p.evaluate("VOPSAvisos.religar()")==True and p.evaluate('gravou')==[{'url':U,'pub':PUB}] and p.evaluate('pediu')==True,p.evaluate('gravou'))
      p.evaluate('VOPSPendencias.confere()'); ok(nome+': a pendência some',not p.evaluate("VOPSPendencias.lista().some(x=>/^avisos/.test(x.id))"))
      q=posts[-1]; t=json.dumps(q,ensure_ascii=False)
      ok(nome+': agenda com check-in e decolagem na hora certa',[(x['h'],time.strftime('%H:%M',time.gmtime(x['t']/1000-10800))) for x in q['g']][1:]==[('O voo já decolou?','14:25')] and q['g'][0]['h'].startswith('Check-in às '),q['g'])
      ok(nome+': vigia o voo no Offvoos',q['w'][0]['n']=='900001' and q['w'][0]['d']=='2027-01-04',q['w'])
      ok(nome+': nenhum passageiro sai do aparelho',not any(x in t.upper() for x in('GERALT','LEVI ACK','KAER','PARADIS')),t)
      n=len(posts); p.evaluate("VOPSAvisos.sincroniza()"); ok(nome+': nada mudou, nada é enviado',len(posts)==n)
      p.evaluate("()=>{const f=JSON.parse(localStorage.loc6_vooteste1);f.m.etd='15:10';localStorage.loc6_vooteste1=JSON.stringify(f)}"); p.evaluate("VOPSAvisos.sincroniza()")
      ok(nome+': mudou o horário, a agenda nova vai',len(posts)==n+1 and '15:10' in posts[-1]['g'][1]['x'],posts[-1])
      p.evaluate("nav('cfg')"); p.evaluate("document.getElementById('cfg-tela').open=true;document.getElementById('av-st').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
      ok(nome+': a tela diz que está ligado e oferece teste',all(x in p.inner_text('#av-st') for x in('mesmo com o V-OPS fechado','Podem atrasar','Mandar um teste','Desligar')),p.inner_text('#av-st'))
      ok(nome+': sem rolagem lateral',p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
      if FOTOS: p.locator('.cd:has(#av-st)').last.screenshot(path=f'{FOTOS}/{nome}.png')
      p.click('#av-st button:has-text("Mandar um teste")'); p.wait_for_timeout(300); ok(nome+': o teste é pedido ao script',posts[-1].get('teste')==1 and 'Enviado' in p.inner_text('#av-st'),p.inner_text('#av-st'))
      # service worker de verdade: recebe o envio e mostra
      cd=cx.new_cdp_session(p); regs=[]; cd.on('ServiceWorker.workerRegistrationUpdated',lambda e:regs.extend(e['registrations'])); cd.send('ServiceWorker.enable'); p.wait_for_timeout(300)
      cd.send('ServiceWorker.deliverPushMessage',{'origin':f'http://localhost:{PORT}','registrationId':regs[-1]['registrationId'],'data':json.dumps({'i':'vooteste1::decolagem::0','v':'vooteste1','h':'O voo já decolou?','x':'MV30 · PR-AOT','a':'st'})}); p.wait_for_timeout(700)
      N=p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.getNotifications()).then(L=>L.map(n=>[n.title,n.body,n.tag,n.data.v]))")
      ok(nome+': a notificação aparece',['O voo já decolou?','MV30 · PR-AOT','vooteste1::decolagem::0','vooteste1'] in N,N)
      p.evaluate("nav('inicio')"); p.evaluate("navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{vopsAviso:'vooteste1',aba:'st'}}))"); p.clock.run_for(600); p.wait_for_timeout(300)
      ok(nome+': tocar nela abre o voo','vooteste1' in p.evaluate('location.hash'),p.evaluate('location.hash'))
      p.evaluate("VOPSAvisos.sair()"); ok(nome+': sair da conta desliga o aparelho',p.evaluate('window.morreu')>=1 and 'tira' in posts[-1],posts[-1])
      p.evaluate("nav('cfg')"); p.evaluate("VOPSAvisos.desligar()"); ok(nome+': desligado, oferece ligar','desligado neste aparelho' in p.inner_text('#av-st').lower() or p.locator('#av-st button:has-text("Ligar")').count()==1); cx.close()
    ok('sem erros de JavaScript',not errs,errs); b.close()
finally: srv.terminate()
f=res.count(False); print(f'\nAprovados: {len(res)-f} · Falhas: {f}'); sys.exit(1 if f else 0)
