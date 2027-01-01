// Roda todos os testes. Para um só: node testes/isca.js
const {spawnSync}=require('child_process'),path=require('path'),fs=require('fs'),so=process.argv[2];
for(const m of['local','nuvem'])fs.rmSync(path.join(__dirname,'saida',`bk-${m}.zip`),{force:true});
const ok=/falhas: 0\s*$/,T=[
 ['geral.js',ok],['especies.js',ok],['isca.js',ok],['revisao.js local',ok],['revisao.js nuvem',ok],['fotos.js local',ok],['fotos.js nuvem',ok],['fotos.js local',ok],
 ['satelite.js',ok],
 ['clima.js',ok],['hora.js',ok],
 ['nuvem.js',/croqui: 3[\s\S]*erros: nenhum\s*$/],
 ['bussola-claude.js',/unavailable \| A bússola não chega[\s\S]*pediu \["motion"\] \| folha voltou: pinheiro torto[\s\S]*granted \| leitura: 90° magnético/],
 ['pages.js',/subpasta gps: -26\.230000, -52\.670000\n.*leaflet: true\nabre sem internet: true \| erros: \[\]\ncomo arquivo, botão gps: 0/],
 ['atualiza.js',/depois: 2 \| colônia: Antiga \| tem fotos: true \| erros: \[\]/],
 ['declinacao.js',/maior diferença \(graus\): 0\.00\d+\nPato Branco: -18\.45/]];
let ruins=0;
for(const[c,re]of T.filter(t=>!so||t[0].startsWith(so))){const[a,...r]=c.split(' '),x=spawnSync(process.execPath,[path.join(__dirname,a),...r],{encoding:'utf8',timeout:240000}),s=(x.stdout||'')+(x.stderr||''),bom=re.test((x.stdout||'').replace(/\r/g,''))&&!/^(ERRO|PAROU)/m.test(s);if(!bom)ruins++;console.log(bom?'ok  ':'ERRO',c);if(!bom)console.log(s.split('\n').filter(l=>!/^ok/.test(l)).slice(0,25).join('\n'))}
console.log(ruins?`${ruins} com problema`:'tudo certo');process.exit(ruins?1:0);
