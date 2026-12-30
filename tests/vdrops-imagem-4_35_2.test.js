const fs=require('fs'),assert=require('assert');
const root=__dirname+'/..';
const src=fs.readFileSync(root+'/v-drops.js','utf8');
assert(src.includes('async function sendImage(blob,fileName,meta)'));
assert(src.includes('async function normalizePng(blob)'));
assert(src.includes("blob.type==='image/png'"));
assert(src.includes('8*1024*1024'));
assert(src.includes("name:'vops-assistant-send-image'"));
assert(src.includes("sendImage:sendImage"));
console.log('ok - compatibilidade do fluxo anterior preservada no V-Drops 0.1.5');


