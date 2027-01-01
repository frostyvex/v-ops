/* Testes da versão 4.23.0 (Node, sem dependências): pouso em uma linha, versão/autor na entrada e no Início, cabeçalho em estilo painel de aeroporto.
   Uso: node tests/painel-4_23.test.js   (lê ../index.html, ../vops-cloud.js e ../versao.js) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const rd=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const h=rd('index.html'),c=rd('vops-cloud.js');
let f=0,n=0;const t=(nome,fn)=>{n++;try{fn();console.log('OK   '+nome)}catch(e){f++;console.log('FALHA '+nome+' · '+e.message.split('\n')[0])}};
const gate=(()=>{const i=c.indexOf('function gateHTML');const j=c.indexOf('\n  function ',i+10);return c.slice(i,j>0?j:i+4000)})();
const pcSrc=(()=>{const i=h.indexOf('Horário de pouso (aprox.)');return h.slice(i-600,i+1400)})();
const hero=(()=>{const i=h.indexOf('class="hero-ver"');return h.slice(i-250,i+260)})();
const fbarSrc=(()=>{const i=h.indexOf('function fbar(){');return h.slice(i,h.indexOf('document.body.style.paddingTop=t.offsetHeight',i)+60)})();
// (a)
t('(a) existe o CSS .pgrid (flex, sem quebra) e .pgrid button',()=>{assert(h.includes('.pgrid{display:flex;flex-wrap:nowrap;gap:6px;margin-top:8px}'));assert(h.includes('.pgrid button{flex:1 1 0;min-width:0;min-height:38px;padding:4px 6px;font-size:15px}'))});
t('(a) a pc() usa class="pgrid" e não tem mais <div class="row" style="margin-top:6px">${[-10',()=>{assert(h.includes('<div class="pgrid">${[-10,-5,5,10].map('));assert(!h.includes('<div class="row" style="margin-top:6px">${[-10'))});
t('(a) o bloco do pouso (pc) contém o pgrid',()=>assert(pcSrc.includes('class="pgrid"')));
t('(a) os botões -10/-5/+5/+10 e adj() continuam iguais',()=>{assert(/\[-10,-5,5,10\]\.map\(/.test(h));assert(/function adj\(|const adj=/.test(h))});
// (b)
t('(b) o gateHTML contém "gate-ver" e "VOPS_VERSAO"',()=>{assert(gate.includes('gate-ver'));assert(gate.includes('VOPS_VERSAO'))});
t('(b) o gateHTML NÃO contém mais "\' + APP_VER + \'" (e o rodapé não tem número)',()=>{assert(!gate.includes("' + APP_VER + '"));assert(c.includes('<p class="gate-foot">Seus dados ficam na sua conta Google</p>'))});
t('(b) autor @frostyvex com link do Instagram na entrada',()=>assert(gate.includes('https://www.instagram.com/frostyvex/')&&gate.includes('@frostyvex')&&gate.includes('rel="noopener noreferrer"')));
t('(b) APP_VER (versão interna da nuvem) continua existindo para os backups',()=>assert(c.includes("var APP_VER = '1.5.0'")&&c.includes('versao: APP_VER')));
// (c)
t('(c) o Início contém "hero-ver" e "VOPS_VERSAO"',()=>{assert(hero.includes('hero-ver'));assert(hero.includes('VOPS_VERSAO'))});
t('(c) autor @frostyvex com link do Instagram no Início',()=>assert(hero.includes('https://www.instagram.com/frostyvex/')&&hero.includes('@frostyvex')));
t('(b/c) CSS do gate-ver e hero-ver presente',()=>['.gate-brand p.gate-ver{margin:6px 0 0;font-size:13px;letter-spacing:0;text-transform:none;opacity:.85}','.gate-ver a{color:inherit;font-weight:700}','.hero p.hero-ver{margin:6px 0 0;font-size:14px;font-weight:600;color:#D9CCFF}','.hero-ver a{color:inherit;font-weight:800}'].forEach(x=>assert(h.includes(x),x)));
// (d)
t('(d) sem número de versão fixo (X.Y.Z, "Versão 4…", "V-OPS 4…") no texto do gate e do Início',()=>{[gate,hero].forEach(x0=>{const x=x0.replace(/\sd="[^"]*"/g,'');const m=x.match(/(Vers[ãa]o|V-OPS)\s+\d|\b\d+\.\d+\.\d+\b/);assert(!m,m&&x.slice(m.index-15,m.index+25))})});/* o gate tem um SVG do Google cujos números (ex.: 4.2) não são versão */
t('(d) a versão vem só do versao.js (4.x.y) e o sw.js não tem número',()=>{assert(/VOPS_VERSAO='4\.\d+\.\d+'/.test(rd('versao.js')));assert(!/v-ops-\d/.test(rd('sw.js')))});
// (e)
t('(e) a faixa #fb usa paleta V-OPS e mantém uma linha',()=>{const i=h.indexOf('/* 4.34.1 · faixa de identificação');const l=h.slice(i,h.indexOf('/* ── Menu lateral',i));assert(l.includes('background:var(--sf)'));assert(l.includes('border:1px solid var(--bd)'));assert(l.includes('flex-wrap:nowrap'));assert(l.includes('white-space:nowrap'));assert(l.includes('text-overflow:ellipsis'));assert(!l.includes('#0b0b0d'));assert(!l.includes('#f6b800'))});
t('(e) as duas linhas antigas do #fb (roxo) foram apagadas',()=>{assert(!h.includes('#fb .p{color:var(--mint)}'));assert(!h.includes('linear-gradient(135deg,#2A1260,#5426A8 70%,#7041C6);font:700 17px'))});
t('(e) segmentos da faixa usam cores por função e estilos responsivos',()=>{const i=h.indexOf('/* 4.34.1 · faixa de identificação');const l=h.slice(i,h.indexOf('/* ── Menu lateral',i));['#fb .p{','#fb .c{','#fb .s{','#fb .b{','@media (max-width:479px)'].forEach(x=>assert(l.includes(x),x));assert(l.includes('background:linear-gradient(135deg,var(--pr),var(--p2))'));assert(!l.includes('flex:0 0 100%'))});
// (f)
t('(f) fbar não injeta elemento artificial de quebra de linha',()=>{assert(!fbarSrc.includes('<u></u>'));assert(!fbarSrc.includes('<i>'));assert(!fbarSrc.includes('replace('));assert(fbarSrc.includes("join('')"))});
t('(f) as três modalidades continuam a exibir a unidade/local na classe c',()=>{assert(fbarSrc.includes("['c',S.fu]"));assert(fbarSrc.includes("['c',S.lo&&S.lo.un]"));assert(fbarSrc.includes("['c',m.unit&&m.unit!=='BAC'&&UN[m.unit]"))});
t('(f) texto, ordem e título da aba continuam: unidade · cidade horário prefixo',()=>{assert(fbarSrc.includes("g=[['p',m.unit==='BAC'?'Bacalhau':m.unit],['c',m.unit&&m.unit!=='BAC'&&UN[m.unit]"));assert(fbarSrc.includes("['s',m.etd],['b',m.prefix]]"));assert(fbarSrc.includes("document.title=on?g.map(x=>x[1]).join(' · ')+' — V-OPS':'V-OPS'"));assert(fbarSrc.includes('document.body.style.paddingTop=t.offsetHeight'))});
console.log(`\nAprovados: ${n-f} · Falhas: ${f}`);process.exit(f?1:0);
