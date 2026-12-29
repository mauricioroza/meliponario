const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const raiz=__dirname+'/../docs',tipos={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
let falhas=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)falhas++;console.log(ok?'ok  ':'ERRO',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
(async()=>{
 const srv=http.createServer((q,r)=>{let f=path.join(raiz,q.url.split('?')[0].replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':tipos[path.extname(f)]||'text/plain'});r.end(b)})}).listen(8765);
 const b=await chromium.launch();
 const cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'pt-BR',timezoneId:'America/Sao_Paulo',acceptDownloads:true,geolocation:{latitude:-26.2300,longitude:-52.6700,accuracy:14},permissions:['geolocation']});const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==','base64');let tiles=0;await cx.route('https://tile.openstreetmap.org/**',r=>{tiles++;r.fulfill({contentType:'image/png',body:png})});await cx.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
 const p=await cx.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('console',m=>m.type()==='error'&&!/fonts|ERR_/.test(m.text())&&erros.push(m.text()));
 await p.clock.install({time:new Date('2026-12-28T22:30:00-03:00')});
 await p.goto('http://localhost:8765/');await p.waitForSelector('text=Nova colônia');
 await p.screenshot({path:SAIDA+'t0.png'});
 const T=()=>p.evaluate(()=>mel.tarefas().map(t=>[t.tit,t.de,t.ate,t.agora]));
 // cadastro pela tela
 const nova=async(nome,esp,mor,data,ap,cor)=>{await p.click('text=Nova colônia');await p.fill('#f-nome',nome);await p.selectOption('#f-esp',esp);await p.click(`[data-seg=moradia][data-v=${mor}]`);if(cor)await p.click(`[data-seg=cor][data-v=${cor}]`);await p.fill('#f-inicio',data);await p.click(`[data-seg=aprox][data-v=${ap}]`);await p.click('dialog [type=submit]');await p.waitForSelector('dialog:not([open])',{state:'attached'})};
 await nova('Jataí','jatai','isca','2026-10-01','aproximada');await nova('Scaptotrigona','scapto','isca','2026-11-01','aproximada');await nova('Mandaçaia','mandacaia','caixa','2026-12-25','aproximada','branca');
 eq('tarefas iniciais',await T(),[['Transferir da isca para a caixa','2026-10-31','2026-12-30',true],['Transferir da isca para a caixa','2026-12-01','2027-01-30',true],['Revisar a colônia','2027-01-14','2027-01-14',false],['Atualizar o cadastro na Adapar (2026)','2026-05-01','2026-06-30',true]].slice(0,3));
 await p.screenshot({path:SAIDA+'t1.png',fullPage:true});
 // transferencia
 await p.click('[data-k^=tr_] >> nth=0');await p.screenshot({path:SAIDA+'t2.png'});await p.fill('#f-modelo','INPA');await p.click('dialog [type=submit]');await p.waitForTimeout(200);
 eq('apos transferir',(await T()).filter(t=>/Alimentar|Revisar/.test(t[0])).map(t=>t.slice(0,2)),[['Alimentar após a transferência','2026-12-29'],['Revisar a colônia','2027-01-14'],['Revisar a colônia','2027-01-17']]);
 // inspecao com pouco mel
 await p.click('.prat button:has-text("Mandaçaia")');await p.click('text=Inspecionar >> nth=0');
 for(const[f,v]of[['postura','sim'],['pop','alta'],['mel','pouco'],['polen','médio']])await p.click(`[data-seg=${f}][data-v="${v}"]`);await p.fill('#f-diam','8,5');await p.fill('#f-temp','abc');await p.click('dialog [type=submit]');
 eq('recusa temperatura invalida',await p.textContent('#ferro'),'Temperatura (°C): use só número.');await p.fill('#f-temp','27');await p.screenshot({path:SAIDA+'t3.png'});await p.click('dialog [type=submit]');await p.waitForTimeout(200);
 eq('pouca reserva gera alimentar',(await T()).some(t=>t[0].startsWith('Alimentar: pouca')),true);
 // divisao
 await p.click('text=Outro manejo');await p.click('dialog >> text=Divisão');await p.fill('#f-filha','Mandaçaia 2');await p.selectOption('#f-campeiras',{label:'Mandaçaia'});await p.click('dialog [type=submit]');await p.waitForTimeout(200);
 eq('tarefas da divisao',(await T()).filter(t=>/filha|mãe|rainha/i.test(t[0])).map(t=>t.slice(0,3)),[['Alimentar a colônia-mãe','2026-12-29','2026-12-30'],['Alimentar a colônia-filha','2027-01-04','2027-01-05'],['Verificar rainha e postura','2027-01-12','2027-01-17']]);
 await p.screenshot({path:SAIDA+'t4.png',fullPage:true});
 // alimentar varias
 await p.click('nav >> text=Hoje');await p.click('text=Registrar manejo');await p.click('dialog >> text=Alimentação');await p.click('[data-seg=cols] >> nth=0');await p.click('[data-seg=cols] >> nth=2');await p.click('[data-seg=que][data-v=xarope]');await p.fill('#f-ml','100');await p.click('dialog [type=submit]');await p.waitForTimeout(200);
 eq('alimentacao em 2 colonias',await p.evaluate(()=>Object.values(mel.D.eventos).filter(e=>e.tipo==='alimentacao').length),2);
 eq('conferir sobra amanha',(await T()).filter(t=>/sobrou/.test(t[0])).map(t=>t[1]),['2026-12-29','2026-12-29']);
 // adiar
 const antes=(await T()).filter(t=>t[3]).length;await p.click('[data-a=adiar] >> nth=0');await p.click('dialog >> text=1 semana');await p.waitForTimeout(200);eq('adiar tira de agora',(await T()).filter(t=>t[3]).length,antes-1);
 // contagem
 await p.click('nav >> text=Contar');await p.screenshot({path:SAIDA+'t5.png'});await p.click('[data-f=dur][data-v="1"]');await p.click('text=Começar');
 for(let i=0;i<12;i++)await p.dispatchEvent('[data-tap="0"]','pointerdown');for(let i=0;i<48;i++)await p.dispatchEvent('[data-tap="1"]','pointerdown');await p.click('text=Desfazer último');await p.click('[data-tap="2"]');
 await p.screenshot({path:SAIDA+'t6.png'});await p.clock.runFor(61000);await p.waitForSelector('text=retornos por minuto');await p.screenshot({path:SAIDA+'t7.png'});
 await p.click('text=Salvar contagem');await p.waitForTimeout(200);
 eq('contagem gravada',await p.evaluate(()=>{const d=Object.values(mel.D.eventos).find(e=>e.tipo==='contagem').dados;return[d.n,d.seg]}),[[12,47,1],60]);
 eq('poisson 50',await p.evaluate(()=>mel.poisson(50).map(x=>+x.toFixed(1))),[37.1,65.9]);eq('wilson 10/50',await p.evaluate(()=>mel.wilson(10,50).map(x=>Math.round(100*x))),[11,33]);
 // leitura de coordenadas
 eq('coordenadas',await p.evaluate(()=>['-26.2295, -52.6716','(-26.2295,-52.6716)','−26,2295; −52,6716','26°13\'46.2"S 52°40\'17.8"W','26°13\'46.2"S 52°40\'17.8"O','https://www.google.com/maps/place/x/@-26.1,-52.1,17z/data=!3d-26.2295!4d-52.6716','https://maps.google.com/?q=-26.2295,-52.6716','geo:-26.2295,-52.6716','rua tal','-26.2295','26 graus'].map(mel.leCoord)),[...Array(3).fill([-26.2295,-52.6716]),[-26.2295,-52.671611],[-26.2295,-52.671611],...Array(3).fill([-26.2295,-52.6716]),null,null,null]);
 eq('distancia e rumo',await p.evaluate(()=>[Math.round(mel.metros([-26.23,-52.67],[-26.231,-52.67])),mel.rumo([-26.23,-52.67],[-26.231,-52.67]),mel.rumo([-26.23,-52.67],[-26.229,-52.6689]),mel.rumo([-26.23,-52.67],[-26.23,-52.68])]),[111,'ao sul','a nordeste','a oeste']);
 // iscas
 await p.click('nav >> text=Iscas');await p.click('text=Instalar isca');await p.waitForFunction(()=>/14 m/.test(document.querySelector('#gpst').textContent));eq('gps preenche',await p.inputValue('#f-coord'),'-26.230000, -52.670000');await cx.setGeolocation({latitude:-26.23005,longitude:-52.67005,accuracy:5});await p.waitForFunction(()=>/Ponto marcado/.test(document.querySelector('#gpst').textContent));eq('gps melhora e para',[await p.inputValue('#f-coord'),await p.textContent('#gpst')],['-26.230050, -52.670050','Ponto marcado, com precisão de ± 5 m.']);await p.screenshot({path:SAIDA+'u1.png'});await p.click('[data-seg=terceiros][data-v=sim]');await p.click('dialog [type=submit]');eq('exige autorizacao',/autoriz/.test(await p.textContent('#ferro')),true);await p.fill('#f-autor','Vizinho, 28/12');await p.click('dialog [type=submit]');await p.waitForSelector('.etq');await p.screenshot({path:SAIDA+'t8.png'});await p.click('text=Fechar');
 // segundo ponto colado, com erro de sinal
 await p.click('li:has-text("Scaptotrigona") >> text=Marcar no mapa');await p.fill('#f-coord','26.2288, 52.6689');await p.click('dialog [type=submit]');eq('recusa fora do Brasil',/sinal de menos/.test(await p.textContent('#ferro')),true);await p.fill('#f-coord','-26.2288, -52.6689');await p.click('dialog [type=submit]');await p.waitForTimeout(300);
 await p.click('text=Onde estou');await p.waitForSelector('text=de você');eq('distancia na lista',(await p.textContent('li:has-text("Scaptotrigona")')).match(/A \d+ m, a \S+ de você/)[0],'A 180 m, a nordeste de você');await p.waitForTimeout(600);eq('mapa com fundo',[tiles>0,await p.locator('.pino').count(),await p.locator('.leaflet-control-attribution:has-text("OpenStreetMap")').count()],[true,3,1]);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);await p.screenshot({path:SAIDA+'u2.png'});
 await p.locator('li[id^=p-]:has-text("Isca 1") >> text=Ocupou').click();await p.fill('#f-nome','Isca nova');await p.click('dialog [type=submit]');eq('isca ocupada exige especie',await p.textContent('#ferro'),'Preencha: Espécie.');await p.selectOption('#f-esp','fiebrigi');await p.click('dialog [type=submit]');await p.waitForTimeout(200);eq('isca vira colonia',await p.evaluate(()=>[Object.values(mel.D.iscas)[0].situacao,Object.values(mel.D.colonias).length,Object.values(mel.D.colonias).find(c=>c.nome==='Isca nova').lat]),['capturou',5,-26.23005]);
 // apagar e desfazer
 await p.click('nav >> text=Hoje');const n0=await p.evaluate(()=>Object.keys(mel.D.eventos).length);await p.click('.ev >> nth=0');await p.click('dialog >> text=Apagar');await p.waitForTimeout(200);const n1=await p.evaluate(()=>Object.keys(mel.D.eventos).length);await p.click('#toast >> text=Desfazer');await p.waitForTimeout(200);eq('apagar e desfazer',[n1-n0,await p.evaluate(()=>Object.keys(mel.D.eventos).length)-n0],[-1,0]);
 // backup, apagar tudo, restaurar
 await p.click('nav >> text=Dados');await p.screenshot({path:SAIDA+'t9.png',fullPage:true});
 const[dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Baixar backup')]);await dl.saveAs(SAIDA+'bk.json');await p.waitForTimeout(200);
 const foto=()=>p.evaluate(()=>{const{config,...r}=mel.D;return JSON.stringify(Object.keys(r).sort().map(c=>Object.keys(r[c]).sort().map(k=>r[c][k])))});const f0=await foto();
 fs.writeFileSync(SAIDA+'r.csv',await p.evaluate(()=>mel.csvEventos()));fs.writeFileSync(SAIDA+'c.csv',await p.evaluate(()=>mel.csvColonias()));fs.writeFileSync(SAIDA+'t.ics',await p.evaluate(()=>mel.icsTarefas()));
 // offline: recarrega sem rede
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(800);srv.close();srv.closeAllConnections();await cx.setOffline(true);await p.reload();await p.waitForSelector('text=Nova colônia');eq('abre sem internet com os dados',await foto(),f0);await cx.setOffline(false);
 await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('meliponario');q.onsuccess=()=>{const t=q.result.transaction('docs','readwrite');t.objectStore('docs').clear();t.oncomplete=r}}));await p.reload();await p.waitForSelector('text=comece por aqui');
 await p.click('nav >> text=Dados');const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=Restaurar backup')]);await fc.setFiles(SAIDA+'bk.json');await p.waitForTimeout(1500);eq('restaura sem diferenca',await foto(),f0);
 // larguras e tema escuro
 for(const w of[340,390,760,1200])for(const a of['Hoje','Contar','Iscas','Dados']){await p.setViewportSize({width:w,height:844});await p.click(`nav >> text=${a}`);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)eq(`largura ${w} ${a}`,o,0)}
 await p.setViewportSize({width:1100,height:800});await p.click('nav >> text=Hoje');await p.screenshot({path:SAIDA+'t10.png'});
 await p.setViewportSize({width:390,height:844});await p.emulateMedia({colorScheme:'dark'});await p.screenshot({path:SAIDA+'t11.png'});
 eq('erros no console',erros,[]);console.log('falhas:',falhas);await b.close();process.exit()
})().catch(e=>{console.error('PAROU',e.message);process.exit(1)});
