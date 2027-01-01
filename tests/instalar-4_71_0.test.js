/* V-OPS 4.71.0: os três manifests instalam o mesmo app; o do celular não leva extensão de arquivo nem "Abrir com".
   Uso: node tests/instalar-4_71_0.test.js */
const fs=require('fs'),path=require('path'),assert=require('assert'),r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const [cel,pc,simples]=['manifest','manifest-pc','manifest-simples'].map(n=>JSON.parse(r(n+'.webmanifest')));
const base=m=>{const {share_target,file_handlers,launch_handler,...o}=m;return o};
assert.deepStrictEqual(base(pc),base(cel));assert.deepStrictEqual(base(simples),base(cel));
assert.deepStrictEqual(cel.share_target.params.files[0].accept,['application/pdf']);assert.deepStrictEqual(pc.share_target,cel.share_target);
assert(!cel.file_handlers&&!cel.launch_handler&&pc.file_handlers&&!simples.share_target&&!simples.file_handlers);
assert(r('instalar.html').includes('href="manifest-simples.webmanifest"'));
const V=r('versao.js').match(/'([\d.]+)'/)[1];assert(r('instalar.html').includes('sw.js?v='+V),'atualize a versão no instalar.html');
console.log('ok - manifests do celular, do PC e do plano B coerentes');
