// V-OPS 4.36.1 · datas do V-Drops, voo certo no Dashboard e botão de novo voo.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
{
  const window={},document={readyState:'loading',addEventListener(){}};
  vm.runInNewContext(read('v-drops.js'),{window,document,Date,Math,Promise,setTimeout,clearTimeout});
  const f=d=>window.VDrops.getFields({m:{date:d,etd:'14:00',unit:'MV27'},op21:{depReal:'14:05'},pouso:'16:35'},{});
  for(const d of ['31/12/2099','2099-12-31']){const r=f(d);assert.deepStrictEqual([r.dataVoo,r.decolagem,r.pouso],['2099-12-31T14:00','2099-12-31T14:05','2099-12-31T16:35'])}
  assert.strictEqual(f('31/02/2099').dataVoo,'');
}
{
  let id='a1',pending='',opened=[],created=0;const ls=new Set();
  const window={localStorage:{getItem:()=>null,setItem(){}},vopsBridge:{id:()=>id},abrirVoo:x=>{pending=x},abrirVDrops:()=>opened.push(id),nav:a=>opened.push(a+':'+id),clr(){},novo(){created++},
    addEventListener:(n,f)=>ls.add(f),removeEventListener:(n,f)=>ls.delete(f)};
  const document={head:{appendChild(){}},createElement:()=>({}),getElementById:()=>null};
  vm.runInNewContext(read('vops-dashboard.js'),{window,document,setTimeout,clearTimeout});
  const D=window.VOPSDashboard;
  D.openFlight('b2','vdrops');assert.deepStrictEqual(opened,[],'não abre antes da troca do voo');
  id=pending;[...ls].forEach(f=>f());assert.deepStrictEqual(opened,['b2']);assert.strictEqual(ls.size,0);
  D.openFlight('b2','desemb');assert.deepStrictEqual(opened,['b2','desemb:b2']);
  D.newFlight();assert.strictEqual(created,1);
  assert(!/onclick="rootNovoVoo/.test(read('vops-dashboard.js')));
}
console.log('ok - correções 4.36.1');
