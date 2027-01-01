/* V-OPS 4.34.1 · faixa de identificação do voo em uma linha e paleta do produto */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const version = fs.readFileSync(path.join(root, 'versao.js'), 'utf8');

function test(name, fn) { fn(); console.log('ok - ' + name); }

test('faixa usa as variáveis de identidade visual do V-OPS', () => {
  const css = html.match(/\/\* 4\.34\.1 · faixa de identificação[\s\S]*?\/\* ── Menu lateral/)[0];
  assert(css.includes('background:var(--sf)'));
  assert(css.includes('border:1px solid var(--bd)'));
  assert(css.includes('box-shadow:var(--sh2)'));
  assert(css.includes('linear-gradient(135deg,var(--pr),var(--p2))'));
  assert(!css.includes('#0b0b0d'));
  assert(!css.includes('#f6b800'));
});

test('faixa não permite quebra de linha em telas estreitas', () => {
  const css = html.match(/\/\* 4\.34\.1 · faixa de identificação[\s\S]*?\/\* ── Menu lateral/)[0];
  assert(css.includes('flex-wrap:nowrap'));
  assert(css.includes('white-space:nowrap'));
  assert(css.includes('overflow:hidden'));
  assert(css.includes('text-overflow:ellipsis'));
  assert(!css.includes('flex:0 0 100%'));
});

test('mobile reduz espaçamento e tipografia sem criar segunda linha', () => {
  const css = html.match(/\/\* 4\.34\.1 · faixa de identificação[\s\S]*?\/\* ── Menu lateral/)[0];
  assert(css.includes('@media (max-width:479px)'));
  /* 4.60: os blocos dividem a largura e a letra é a maior que couber */
  assert(css.includes('@media (max-width:1023px)'));
  assert(html.includes('f.style.fontSize'));
});

test('fbar gera apenas os quatro segmentos, sem elemento de quebra artificial', () => {
  const js = html.match(/function fbar\(\)[\s\S]*?document\.body\.style\.paddingTop=t\.offsetHeight\+'px'\}/)[0];
  assert(js.includes('g.map(x=>`<span class="${x[0]}"'));
  assert(js.includes("join('')"));
  assert(!js.includes('<u>'));
  assert(!js.includes("replace('</span><i>·</i><span class=\"s\">'"));
});

test('mantém identificação e título da aba para voo em operação', () => {
  const js = html.match(/function fbar\(\)[\s\S]*?document\.body\.style\.paddingTop=t\.offsetHeight\+'px'\}/)[0];
  assert(js.includes("['p',m.unit==='BAC'?'Bacalhau':m.unit]"));
  assert(js.includes("['c',m.unit&&m.unit!=='BAC'&&UN[m.unit]"));
  assert(js.includes("['s',m.etd]"));
  assert(js.includes("['b',m.prefix]"));
  assert(js.includes("' — V-OPS'"));
});

test('versao.js no formato X.Y.Z', () => {
  assert(/^self\.VOPS_VERSAO='\d+\.\d+\.\d+';/m.test(version));
});
