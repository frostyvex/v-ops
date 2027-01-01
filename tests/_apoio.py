"""Apoio dos testes de navegador. Basta `import _apoio` no topo do teste.
1. Bloqueia toda a rede fora de localhost: nenhum teste alcança a planilha, o Firebase ou o Apps Script reais.
2. Já entra com um preposto fictício, empresa e equipes salvos, para a tela de primeiro acesso (4.45.0) não cobrir o app."""
from playwright.sync_api import Browser, BrowserType

PREPOSTO = 'Geralt de Rívia'
_REDE = ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']
_SALVA = "try{if(!localStorage.getItem('vops_preposto_nome'))localStorage.setItem('vops_preposto_nome','" + PREPOSTO + "');if(!localStorage.getItem('vops_vinculo_v1')){localStorage.setItem('vops_vinculo_v1','{\"emp\":\"locatrans\",\"nome\":\"Locatrans\",\"equipes\":[\"modec\",\"sbm\"],\"em\":0}');localStorage.setItem('vops_sem_senha','locatrans')}}catch(e){}"
_launch, _new_context = BrowserType.launch, Browser.new_context


def launch(self, *a, **k):
    k['args'] = list(k.get('args') or []) + _REDE
    return _launch(self, *a, **k)


def new_context(self, *a, **k):
    ctx = _new_context(self, *a, **k)
    ctx.add_init_script(_SALVA)
    return ctx


BrowserType.launch, Browser.new_context = launch, new_context
