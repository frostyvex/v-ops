/* Teste 4.8.2: node tests/destinos-4_8_2.test.js (rodar dentro da pasta v-ops-site) */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pega=(re,n)=>{const m=h.match(re);assert(m,'não achei: '+n);return m[0]};
const src=[pega(/(?:const nz=|function nz\()[^\n]*/,'nz'),pega(/const DESTS=\[[^\n]*\];/,'DESTS'),pega(/const PR=\[[^\n]*DM=\{[^\n]*\};/,'DM'),pega(/function fd\(x\)\{[^\n]*\}/,'fd'),pega(/function fdest\(x\)\{[^\n]*\}/,'fdest')].join('\n');
const f=new Function(src+';return {DESTS,fd,fdest}')(),{DESTS,fd,fdest}=f;
let ok=0;const t=(n,fn)=>{fn();ok++;console.log('ok -',n)};
t('Rodoviária Barra de São João está em DESTS',()=>assert(DESTS.includes('Rodoviária Barra de São João')));
t('sem duplicatas em DESTS',()=>assert.strictEqual(new Set(DESTS).size,DESTS.length));
t('Galeão continua em DESTS[6]',()=>assert.strictEqual(DESTS[6],'Aeroporto Galeão - GIG'));
t('Santos Dumont continua em DESTS[7]',()=>assert.strictEqual(DESTS[7],'Aeroporto Santos Dumont - SDU'));
t('fdest reconhece com acento',()=>assert.strictEqual(fdest('Rodoviária Barra de São João'),'Rodoviária Barra de São João'));
t('fdest reconhece sem acento e em maiúsculas',()=>assert.strictEqual(fdest('RODOVIARIA BARRA DE SAO JOAO'),'Rodoviária Barra de São João'));
t('fd coloca acento em João',()=>assert.strictEqual(fd('rodoviaria barra de sao joao'),'Rodoviária Barra de São João'));
t('Rodoviária Novo Rio não foi afetada',()=>assert.strictEqual(fdest('rodoviaria novo rio'),'Rodoviária Novo Rio'));
t('Galeão por texto continua funcionando',()=>assert.strictEqual(fdest('galeao'),'Aeroporto Galeão - GIG'));
console.log('\n'+ok+' testes passaram');
