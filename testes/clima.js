// Hora e clima na contagem de voo, com o Open-Meteo simulado.
const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
let f=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)f++;console.log(ok?'ok  ':'ERRO',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
(async()=>{
 http.createServer((q,r)=>{const u=q.url.split('?')[0],n=u==='/claude'?path.join(__dirname,'..','index.html'):path.join(__dirname,'..','docs',u==='/'?'index.html':u);fs.readFile(n,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html'});r.end(d)})}).listen(8778);
 const b=await chromium.launch(),op={viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'pt-BR',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'},cx=await b.newContext(op);
 let caiu=false,espera=0,cod=2;const ped=[];
 const rede=c=>c.route(/^https:/,async r=>{const u=new URL(r.request().url());if(u.hostname!=='api.open-meteo.com')return r.fulfill({contentType:'text/css',body:''});ped.push(u.searchParams);if(caiu)return r.abort();if(espera)await new Promise(x=>setTimeout(x,espera));
  return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({minutely_15:{temperature_2m:[24.6],relative_humidity_2m:[63],wind_speed_10m:[7.2],wind_gusts_10m:[18],precipitation:[0],cloud_cover:[41],weather_code:[cod]}})}).catch(()=>{})});
 await rede(cx);const p=await cx.newPage(),er=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>er.push(e.message));
 await p.clock.install({time:new Date('2026-12-29T09:52:10-03:00')});
 const abre=async(p,u)=>{await p.goto('http://localhost:8778'+u);await p.waitForSelector('text=Nova colônia')};
 const colonia=async(p,co)=>{await p.click('text=Nova colônia');await p.fill('#f-nome','Jataí');await p.selectOption('#f-esp','jatai');await p.click('[data-seg=moradia][data-v=caixa]');if(co)await p.fill('#f-coord',co);await p.click('#folha [type=submit]');await p.waitForSelector('dialog:not([open])',{state:'attached'})};
 const conta=async p=>{await p.click('nav >> text=Contar');await p.click('text=Começar');for(let i=0;i<5;i++)await p.dispatchEvent('[data-tap="0"]','pointerdown');await p.clock.runFor(20000);await p.click('text=Encerrar antes');await p.waitForSelector('#clima')};
 const campos=p=>p.$$eval('[data-cl]',l=>l.map(i=>i.value)),ceu=p=>p.$$eval('[data-a=ceu][aria-pressed=true]',l=>l.map(x=>x.textContent)),st=p=>p.textContent('#clst'),salva=async p=>{await p.click('text=Salvar contagem');await p.waitForTimeout(300)};
 const ult=p=>p.evaluate(()=>{const d=Object.values(mel.D.eventos).filter(e=>e.tipo==='contagem').sort((a,b)=>a.criado<b.criado?1:-1)[0].dados;const{modo,seg,n,conf,toques,...r}=d;return r});
 const larg=async(p,n)=>{for(const w of[320,390,1200]){await p.setViewportSize({width:w,height:844});eq(n+' cabe em '+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}await p.setViewportSize(op.viewport)};
 await abre(p,'/');await colonia(p,'-26.230049, -52.671234');eq('sem contagem, nenhum pedido',ped.length,0);
 // automático
 await conta(p);await p.waitForFunction(()=>document.querySelector('#c-temp').value);
 eq('pedido: ponto arredondado e hora',['latitude','longitude','start_minutely_15','end_minutely_15','timezone'].map(k=>ped[0].get(k)),['-26.23','-52.67','2026-12-29T12:45','2026-12-29T12:45','UTC']);eq('um pedido só',ped.length,1);
 eq('preenche',[await campos(p),await ceu(p)],[['24,6','63','7,2'],['algumas nuvens']]);eq('mostra a hora',/às 09:52/.test(await p.textContent('#clima')),true);eq('mostra a fonte',/Open-Meteo\.com \(CC BY 4\.0\)/.test(await st(p)),true);
 await p.screenshot({path:SAIDA+'c1.png',fullPage:true});await larg(p,'fim');
 await salva(p);eq('grava',await ult(p),{hora:'09:52',temp:24.6,umid:63,vento:7.2,rajada:18,chuva:0,nuvens:41,ceu:'algumas nuvens',clima:'Open-Meteo'});
 eq('aparece no histórico',/às 09:52;.*24,6 °C; 63% de umidade; vento 7 km\/h; algumas nuvens/.test(await p.textContent('.ev >> nth=0')),true);eq('sai no CSV',await p.evaluate(()=>['hora','temp','umid','vento','ceu','clima'].every(k=>mel.csvEventos().split('\n')[0].split(',').includes(k))),true);
 // correção à mão, com a resposta chegando depois
 espera=900;await conta(p);eq('avisa que busca',await st(p),'Buscando o clima…');await p.fill('#c-temp','999');await p.waitForFunction(()=>document.querySelector('#c-umid').value);eq('não apaga o digitado',await campos(p),['999','63','7,2']);espera=0;
 await salva(p);eq('recusa valor impossível',await p.textContent('#toast span'),'Temperatura (°C): use um número de -10 a 50.');await p.fill('#c-temp','27,5');await p.click('[data-a=ceu][data-v="céu limpo"]');await p.click('[data-a=conf][data-v="média"]');eq('digitado continua ao redesenhar',[await campos(p),await ceu(p)],[['27,5','63','7,2'],['céu limpo']]);await salva(p);
 eq('guarda o que foi medido',(({temp,ceu,medido,clima})=>[temp,ceu,medido,clima])(await ult(p)),[27.5,'céu limpo',['temp','ceu'],'Open-Meteo']);await p.click('.ev >> nth=0');eq('detalhe mostra as fontes',/Open-Meteo\.com[\s\S]*Anotado por você: temperatura, céu\./.test(await p.textContent('#folha')),true);await p.click('text=Fechar');
 // sem sinal: completa depois, sem trocar o que foi digitado
 caiu=true;await conta(p);await p.waitForFunction(()=>/completa quando/.test(document.querySelector('#clst').textContent));await p.screenshot({path:SAIDA+'c2.png',fullPage:true});await p.fill('#c-temp','22');await salva(p);eq('salva sem clima',await ult(p),{hora:'09:52',temp:22,medido:['temp']});
 caiu=false;cod=61;const n0=ped.length;await p.clock.runFor(7200e3);await p.evaluate(()=>dispatchEvent(new Event('online')));await p.waitForTimeout(500);eq('completa com a hora da contagem',[ped.length-n0,ped.at(-1).get('start_minutely_15')],[1,'2026-12-29T12:45']);eq('completado',(({temp,umid,ceu,clima})=>[temp,umid,ceu,clima])(await ult(p)),[22,63,'chuva','Open-Meteo']);
 await abre(p,'/');await p.waitForTimeout(400);eq('reabrir não pede de novo',ped.length-n0,1);
 // o service worker não guarda o clima
 const ou={};let resp=0;require('vm').runInNewContext(fs.readFileSync(__dirname+'/../docs/sw.js','utf8'),{self:{addEventListener:(n,g)=>ou[n]=g},URL,caches:{match:async()=>({})}});ou.fetch({request:{method:'GET',url:'https://api.open-meteo.com/v1/forecast?x=1',mode:'cors'},respondWith:()=>resp=1});eq('clima fora do cache',resp,0);
 // sem coordenadas
 const c2=await b.newContext(op);await rede(c2);const q=await c2.newPage();q.on('pageerror',e=>er.push(e.message));q.setDefaultTimeout(8000);await q.clock.install({time:new Date('2026-12-29T14:05:00-03:00')});await abre(q,'/');await colonia(q);const n1=ped.length;await conta(q);eq('sem ponto não pede',[ped.length-n1,await st(q)],[0,'Marque as coordenadas da colônia para o clima vir sozinho.']);await salva(q);eq('hora mesmo sem ponto',await ult(q),{hora:'14:05'});
 // página do Claude: hora sozinha, clima à mão, nenhum acesso externo
 const c3=await b.newContext({...op,colorScheme:'dark'});await rede(c3);const r=await c3.newPage();r.on('pageerror',e=>er.push(e.message));r.setDefaultTimeout(8000);await r.clock.install({time:new Date('2026-12-29T14:05:00-03:00')});
 await r.addInitScript(()=>{const docs={},ou={},snap=c=>({size:0,docs:Object.keys(docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.split('/')[1],data:()=>docs[k]})),metadata:{}}),db={collection:c=>({onSnapshot:g=>{ou[c]=g;setTimeout(()=>g(snap(c)),20)}}),doc:k=>({set:async o=>{docs[k]=o;const c=k.split('/')[0];ou[c](snap(c))},delete:async()=>{}})};self.claude={use:async n=>n==='db'?db:null}});
 await r.goto('http://localhost:8778/claude');await r.clock.runFor(500);await r.waitForSelector('text=Nova colônia');await colonia(r,'-26.2300, -52.6700');await conta(r);eq('Claude: avisa',await st(r),'Nesta página o clima não vem sozinho. Anote o que puder medir.');await r.fill('#c-temp','26');await r.click('[data-a=ceu][data-v=nublado]');await r.screenshot({path:SAIDA+'c3.png',fullPage:true});await salva(r);eq('Claude: grava',await ult(r),{hora:'14:05',temp:26,ceu:'nublado',medido:['temp','ceu']});eq('Claude: nenhum pedido',ped.length-n1,0);
 eq('sem erros',er,[]);console.log('falhas:',f);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('PAROU',e.message.slice(0,500));process.exit(1)});
