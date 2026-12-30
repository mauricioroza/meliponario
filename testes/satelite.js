// Satélite da Esri na versão instalada, com o serviço simulado, e o link na página do Claude.
const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
let f=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)f++;console.log(ok?'ok  ':'ERRO',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
(async()=>{
 http.createServer((q,r)=>{const u=q.url.split('?')[0],n=u==='/claude'?path.join(__dirname,'..','index.html'):path.join(__dirname,'..','docs',u==='/'?'index.html':u);fs.readFile(n,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html'});r.end(d)})}).listen(8777);
 const b=await chromium.launch(),cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'pt-BR',acceptDownloads:true,serviceWorkers:'block'}),foto=fs.readFileSync(__dirname+'/apoio/a.jpg');
 let boa='CHAVE+boa/1',caiu=false;const ped=[];
 await cx.route(/^https:/,r=>{const u=new URL(r.request().url());
  if(u.hostname==='ibasemaps-api.arcgis.com'){ped.push(u);if(caiu)return r.abort();return u.searchParams.get('token')===boa?r.fulfill({contentType:'image/jpeg',headers:{'access-control-allow-origin':'*'},body:foto}):r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":{"code":498,"message":"Token Invalid."}}'})}
  return r.fulfill({contentType:u.hostname==='tile.openstreetmap.org'?'image/jpeg':'text/css',body:u.hostname==='tile.openstreetmap.org'?foto:''})});
 const p=await cx.newPage(),er=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>er.push(e.message));
 const abre=async(p,u)=>{await p.goto('http://localhost:8777'+u);await p.waitForSelector('text=Nova colônia')},salva=async()=>{await p.click('#folha [type=submit]');await p.waitForTimeout(400)};
 const isca=async p=>{await p.click('nav >> text=Iscas');await p.click('text=Instalar isca');await p.fill('#f-nome','Isca do ipê');await p.fill('#f-coord','-26.2300, -52.6700');await p.click('#folha [type=submit]');await p.waitForSelector('.etq');await p.click('text=Fechar');await p.waitForTimeout(300)};
 const fundo=()=>p.$$eval('#mapa .leaflet-tile',l=>[...new Set(l.map(i=>new URL(i.src).hostname))]),ligado=()=>p.$eval('.fundo [aria-pressed=true]',b=>b.textContent);
 await abre(p,'/');await p.click('nav >> text=Iscas');eq('sem pontos, sem botão',await p.locator('.fundo').count(),0);await isca(p);
 eq('começa no mapa',[await ligado(),await fundo()],['Mapa',['tile.openstreetmap.org']]);eq('nada vai para a Esri',ped.length,0);eq('instalada não repete o link',await p.locator('text=Ver no satélite').count(),0);
 // chave
 await p.click('.fundo >> text=Satélite');eq('pede a chave',await p.textContent('#ftit'),'Chave do satélite');await p.screenshot({path:SAIDA+'s1.png'});await salva();eq('chave obrigatória',await p.textContent('#ferro'),'Preencha: Chave da Esri.');
 await p.fill('#f-chave','errada');await salva();eq('recusa a errada',[/^A Esri recusou/.test(await p.textContent('#ferro')),await p.evaluate(()=>localStorage.esri||'')],[true,'']);
 caiu=true;await p.fill('#f-chave',boa);await salva();eq('sem conexão avisa',/^Não consegui conferir/.test(await p.textContent('#ferro')),true);caiu=false;
 await p.fill('#f-chave',' CHAVE+boa/1\n ');await salva();await p.waitForTimeout(400);eq('liga o satélite',[await ligado(),await fundo()],['Satélite',['ibasemaps-api.arcgis.com']]);
 eq('atribuição da Esri',/Powered by Esri/.test(await p.textContent('.leaflet-control-attribution')),true);eq('escala visível',await p.locator('.leaflet-top.leaflet-right .leaflet-control-scale').count(),1);eq('pino continua',await p.locator('#mapa .pino').count(),1);await p.screenshot({path:SAIDA+'s2.png'});
 const m=ped.at(-1).pathname.match(/tile\/(\d+)\/(\d+)\/(\d+)$/).map(Number),la=-26.23*Math.PI/180,z=m[1];eq('ordem z/y/x',[Math.abs(m[2]-Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*2**z))<6,Math.abs(m[3]-Math.floor((180-52.67)/360*2**z))<6],[true,true]);
 // aproximar até o fim nunca pede o zoom 19
 for(let i=0;i<3;i++){const q=p.locator('.leaflet-control-zoom-in');if(!/disabled/.test(await q.getAttribute('class')))await q.click();await p.waitForTimeout(400)}eq('zoom 19 amplia o 18',Math.max(...ped.map(u=>+u.pathname.match(/tile\/(\d+)/)[1])),18);
 // guarda a escolha, sem cache no app e sem backup
 await p.reload();await p.waitForSelector('text=Nova colônia');await p.click('nav >> text=Iscas');await p.waitForTimeout(600);eq('lembra depois de recarregar',await ligado(),'Satélite');
 // o service worker não pode guardar blocos de mapa nem a chave: roda o arquivo gerado com eventos simulados
 const ou={},pega=u=>{let r=0;ou.fetch({request:{method:'GET',url:u,mode:'no-cors'},respondWith:x=>{r=1;x?.catch?.(()=>{})}});return r};require('vm').runInNewContext(fs.readFileSync(__dirname+'/../docs/sw.js','utf8'),{self:{addEventListener:(n,f)=>ou[n]=f},URL,caches:{match:async()=>({})}});
 eq('service worker deixa os mapas passarem',['https://ibasemaps-api.arcgis.com/x?token=1','https://tile.openstreetmap.org/1/1/1.png','https://mauricioroza.github.io/meliponario/leaflet.js'].map(pega),[0,0,1]);
 await p.click('nav >> text=Dados');const[d]=await Promise.all([p.waitForEvent('download'),p.click('text=Baixar backup')]);await d.saveAs(SAIDA+'sat.json');eq('chave fora do backup',/CHAVE|esri/i.test(fs.readFileSync(SAIDA+'sat.json','utf8')),false);eq('chave fora da tela',/CHAVE/.test(await p.textContent('main')),false);await p.locator('text=Satélite no mapa').scrollIntoViewIfNeeded();await p.screenshot({path:SAIDA+'s3.png'});
 // sem sinal não perde a chave; vencida volta para o mapa
 caiu=true;await p.click('nav >> text=Iscas');await p.waitForTimeout(500);eq('sem sinal mantém',[await ligado(),await p.locator('#mapa .pino').count()],['Satélite',1]);caiu=false;
 boa='outra';await p.reload();await p.waitForSelector('text=Nova colônia');await p.click('nav >> text=Iscas');await p.waitForSelector('#toast:has-text("A Esri recusou a chave")');await p.waitForTimeout(300);eq('vencida volta para o mapa',[await ligado(),await fundo()],['Mapa',['tile.openstreetmap.org']]);
 await p.click('nav >> text=Dados');await p.click('text=Apagar chave');eq('apaga a chave',await p.evaluate(()=>[localStorage.esri||'',localStorage.fundo||'']),['','']);
 for(const w of[320,390,1200])for(const a of['Iscas','Dados']){await p.setViewportSize({width:w,height:844});await p.click(`nav >> text=${a}`);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)eq(`largura ${w} ${a}`,o,0)}
 // página do Claude: sem Leaflet, só o link
 const c2=await b.newContext({locale:'pt-BR'});await c2.route(/^https:/,r=>r.fulfill({contentType:'text/css',body:''}));const q=await c2.newPage();q.on('pageerror',e=>er.push(e.message));await abre(q,'/claude');await isca(q);
 eq('Claude: link',await q.getAttribute('text=Ver no satélite','href'),'https://www.google.com/maps/@?api=1&map_action=map&center=-26.23%2C-52.67&zoom=19&basemap=satellite');eq('Claude: sem botão nem chave',await q.locator('.fundo').count(),0);await q.click('nav >> text=Dados');eq('Claude: Dados sem chave',await q.locator('text=Satélite no mapa').count(),0);
 eq('erros',er,[]);console.log('falhas:',f);await b.close();process.exit()
})().catch(e=>{console.error('PAROU',e.message.slice(0,700));process.exit(1)});
