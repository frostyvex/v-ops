/* Teste 4.11.0 (limpeza): node tests/limpeza-4_11.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let ok=0;const t=(n,fn)=>{fn();ok++;console.log('ok -',n)};
const conta=(s,x)=>s.split(x).length-1;
t('não contém "Conferir antes de enviar"',()=>assert.strictEqual(conta(h,'Conferir antes de enviar'),0));
t('não contém "Pronto para o próximo"',()=>assert.strictEqual(conta(h,'Pronto para o próximo'),0));
t('"Atendimento finalizado ✅" continua no modelo de Comunicações',()=>assert(conta(h,'Atendimento finalizado ✅')>=1));
t('o texto do desembarque ainda termina com "Atendimento finalizado ✅" (agora em vops-texto.js)',()=>{const T=require('../vops-texto.js');assert(h.includes('window.RP=VOPSTexto.montar('));assert(T.montar({abertura:['x'],carros:[]}).endsWith('\nAtendimento finalizado ✅'))});
const L=h.split('\n'),i0=L.findIndex(x=>x.startsWith('function warnPre()')),i1=L.findIndex((x,i)=>i>i0&&x.startsWith(' return (w.length'));
const wp=i0>=0&&i1>i0?[L.slice(i0,i1+1).join('\n')]:null;/* só as linhas de warnPre(): da declaração até a linha do return */
t('warnPre() existe e ainda contém "Antes de gerar"',()=>{assert(wp,'warnPre não encontrada');assert(wp[0].includes('Antes de gerar'));assert(!wp[0].includes('type="checkbox"'))});
t('warnPre() ainda monta os avisos (⚠️) e termina o return em :\'\')}',()=>{assert(wp[0].includes('⚠️ ${E(x)}'));assert(/:''\)\}\s*$/.test(wp[0].trimEnd()),wp[0].slice(-60))});
t('linha de pv() com window.B=[b1,b2,b3] termina em .join(\'\')}',()=>{const l=h.split('\n').find(x=>x.includes('window.B=[b1,b2,b3]'));assert(l,'linha não encontrada');assert(l.trimEnd().endsWith(".join('')}"),l.slice(-80));assert(l.includes('cpyB(\'st${i}\',B[${i}])')&&l.includes('wa(B[${i}])'))});
t('sw.js tem VERSAO v-ops-4.x e o rótulo "Sobre" tem versão 4.x (4.12.0: não prende mais ao número 4.11.0)',()=>{const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');assert(/const VERSAO = 'v-ops-' \+ self\.VOPS_VERSAO;/.test(sw)&&/VOPS_VERSAO='4\.\d+\.\d+'/.test(fs.readFileSync(path.join(__dirname,'..','versao.js'),'utf8')));/* 4.20: o número vive em versao.js */assert(/Versão \$\{window\.VOPS_VERSAO/.test(h))});
console.log('\n'+ok+' testes passaram');
