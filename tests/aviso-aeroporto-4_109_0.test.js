/* V-OPS 4.109.0 · aeroporto do voo lido do manifesto e aviso de aeroporto fora do costume. */
const assert=require('assert'),fs=require('fs'),path=require('path'),P=require('../vops-programacao.js'),C=require('../vops-cadastro.js');
const le=f=>P.saidaDe(fs.readFileSync(path.join(__dirname,'manifestos',f),'utf8'));
assert.deepStrictEqual(['s01_comitiva_14h_SBMI.txt','s13_petrobras_MV24_retorno_maior.txt','s14_equinor_BAC_west_saturn.txt','s12_total_MV27_passaporte_NO102.txt','s11_lista_numerada_MV32.txt'].map(le),['SBMI','SBJR','SBJR','SBJR','']);
assert.strictEqual(P.saidaDe('Roteiro previsto: SBST -> FPAG -> SBST'),'SBFS'); assert.strictEqual(P.saidaDe('SBJR e SBMI'),''); assert.strictEqual(P.saidaDe(''),'');
assert.deepStrictEqual([['MV33','SBJR'],['MV33','SBFS'],['MV20','SBJR'],['MV20','SBMI'],['SATO','SBCB'],['SATO','SBJR'],['ATIVO NOVO','SBJR'],['MV20','']].map(x=>C.incomum(x[0],x[1],'2027-01-01')),['São Tomé','','','Jacarepaguá','','Macaé ou Cabo Frio','','']);
const base=(sai,M)=>({m:Object.assign({atend:'1',unit:'MV33'},sai?{sai}:{},M?{saiM:1}:{}),ida:[],ret:[],man:{}});
assert.strictEqual(P.juntar(base('SBFS'),base('SBJR')).voo?.m.sai??(r=>(r.r||r).m.sai)(P.juntar(base('SBFS'),base('SBJR'))),'SBJR');
assert.strictEqual((r=>(r.voo||r.r||r).m.sai)(P.juntar(base('SBFS',1),base('SBJR'))),'SBFS','a escolha da pessoa vale mais');
console.log('ok - aeroporto do voo e fora do costume');
