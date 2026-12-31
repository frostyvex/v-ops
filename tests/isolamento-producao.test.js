/* A produção não pode receber peças do V-OPS Beta, nem o contrário.
   O teste do lado Beta (beta-isolation-4_35_4) fica no repositório v-ops.beta.
   Uso: node tests/isolamento-producao.test.js */
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html'),cfg=read('firebase-config.js'),sw=read('sw.js'),script=read('assistant/vops-assistant.user.js');
assert(!html.includes('AMBIENTE BETA'));
assert(!html.includes('<meta name="vops-assistant-beta" content="true">'));
assert(!/VOPS_BETA_LOCAL\s*=\s*true/.test(cfg));
assert(!/window\.VOPS_FIREBASE\s*=\s*\{\s*\}/.test(cfg));
assert(cfg.includes('v-ops-8aa9f'));
assert(sw.includes("const CACHE = 'vops-prod-' + VERSAO"));
assert(sw.includes("k.startsWith('vops-prod-')"));
assert(!sw.includes('vops-beta-'));
assert(script.includes('https://frostyvex.github.io/v-ops/*'));
assert(!script.includes('v-ops.beta'));
console.log('ok - produção usa o próprio Firebase, cache e userscript, sem peças do Beta');
