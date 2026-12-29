const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
let f=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)f++;console.log(ok?'ok  ':'ERRO',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
const FT=n=>__dirname+'/apoio/'+n,modo=process.argv[2];
(async()=>{
 const b=await chromium.launch(),cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'pt-BR',timezoneId:'America/Sao_Paulo',acceptDownloads:true});
 const arq={};let srv;const nuvem=modo==='nuvem';
 srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u.startsWith('/_blob/')){const x=arq[u.slice(7)];if(!x){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':'image/jpeg'});return r.end(x)}fs.readFile(nuvem?__dirname+'/../index.html':path.join(__dirname,'..','docs',u==='/'?'index.html':u),(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html'});r.end(d)})}).listen(nuvem?8768:8767);
 const URL_='http://localhost:'+(nuvem?8768:8767)+'/';
 await cx.route('https://**',r=>r.fulfill({contentType:'text/css',body:''}));
 const p=await cx.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&!/404|403|quota_or_state/.test(m.text())&&er.push(m.text()));
 if(nuvem){
  await p.exposeFunction('guardaArq',(id,b64)=>{arq[id]=Buffer.from(b64,'base64')});await p.exposeFunction('apagaArq',id=>{const t=!!arq[id];delete arq[id];return t});
  await p.addInitScript(()=>{const docs=JSON.parse(sessionStorage.docs||'null')||{'colonias/m1':{id:'m1',nome:'Mandaçaia',esp:'mandacaia',casa:{tipo:'caixa'},cor:'madeira',inicio:'2026-12-25',ordem:0,mod:'2026-01-01'}},ou={};self.docs=docs;
   const snap=(c,w)=>({size:0,docs:Object.keys(docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.split('/')[1],data:()=>Object.freeze(docs[k])})),metadata:{fromCache:false,hasPendingWrites:!!w}}),g=()=>sessionStorage.docs=JSON.stringify(docs);
   const db={collection:c=>({onSnapshot:f=>{ou[c]=f;setTimeout(()=>f(snap(c)),50)}}),doc:k=>({set:async o=>{docs[k]=o;g();ou[k.split('/')[0]](snap(k.split('/')[0]))},delete:async()=>{delete docs[k];g();ou[k.split('/')[0]](snap(k.split('/')[0]))}})};
   self.salvos=[];const as={upload:async(b,o)=>{if(self.cheio)throw{code:'quota_or_state',message:'x'};const id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));await guardaArq(id,btoa(s));return{id,url:'/_blob/'+id,sizeBytes:b.size,contentType:o.type}},delete:async id=>({deleted:await apagaArq(id)})};
   self.claude={use:async n=>n==='db'?db:n==='assets'?as:n==='downloads'?{save:async x=>{const u=new Uint8Array(await new Blob([x.data]).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));salvos.push([x.filename,btoa(s)]);return{status:'saved'}}}:null}});
 }
 await p.goto(URL_);await p.waitForSelector('text=Nova colônia');
 const pega=async(sel,arqs)=>{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles(arqs);return fc};
 const nImg=s=>p.$$eval(s,l=>l.map(i=>i.complete&&i.naturalWidth>0&&!i.classList.contains('x')));
 const nGuard=()=>nuvem?Object.keys(arq).length:p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('meliponario');q.onsuccess=()=>{const t=q.result.transaction('fotos').objectStore('fotos').count();t.onsuccess=()=>{q.result.close();r(t.result)}}}));
 if(!nuvem){await p.click('text=Nova colônia');await p.fill('#f-nome','Mandaçaia');await p.selectOption('#f-esp','mandacaia');await p.fill('#f-inicio','2026-12-01');await p.click('dialog [type=submit]');await p.waitForTimeout(300);await p.click('.prat button >> nth=0')}else await p.click('.prat button >> nth=0');
 // foto de exibição
 await p.click('text=Adicionar foto');eq('dois botões no celular',await p.locator('#folha [data-a=foto]').count(),2);
 const c1=await pega('#folha >> text=Escolher foto',FT('girada.jpg'));eq('exibição: uma só',c1.isMultiple(),false);await p.waitForSelector('#folha .tira img');await p.waitForTimeout(300);
 eq('prévia abre',await nImg('#folha .tira img'),[true]);await p.screenshot({path:SAIDA+'f1.png'});await p.click('#folha [type=submit]');await p.waitForSelector('text=Trocar foto');await p.waitForTimeout(400);
 eq('exibição na ficha',await nImg('.campo .ret img'),[true]);
 const dim=await p.$eval('.campo .ret img',i=>[i.naturalWidth,i.naturalHeight]);eq('reduzida e em pé',dim,[1200,1600]);
 await p.click('nav >> text=Hoje');await p.waitForTimeout(300);eq('exibição na prateleira',await nImg('.prat .ret img'),[true]);await p.screenshot({path:SAIDA+'f2.png'});
 // revisão com fotos
 await p.click('.prat button >> nth=0');await p.click('text=Inspecionar');await p.click('[data-seg=pop][data-v=alta]');await p.fill('#f-diam','8,5');
 const c2=await pega('#folha >> text=Escolher fotos',[FT('a.jpg'),FT('b.jpg'),FT('ruim.heic'),FT('p.png')]);eq('revisão: várias',c2.isMultiple(),true);await p.waitForFunction(()=>document.querySelectorAll('#folha .tira img').length===3);
 eq('avisa a ilegível',await p.textContent('#ferro'),'Não consegui abrir: ruim.heic. Use uma imagem JPG ou PNG.');eq('formulário preservado',[await p.inputValue('#f-diam'),await p.getAttribute('[data-seg=pop][data-v=alta]','aria-pressed')],['8,5','true']);
 await p.click('[aria-label="Remover foto 3"]');eq('remove uma',await p.locator('#folha .tira img').count(),2);await p.waitForTimeout(200);await p.locator('#folha .tira').scrollIntoViewIfNeeded();await p.screenshot({path:SAIDA+'f3.png'});
 if(nuvem){await p.evaluate(()=>self.cheio=1);await p.click('#folha [type=submit]');await p.waitForTimeout(300);eq('falha no envio mantém tudo',[await p.textContent('#ferro'),await p.locator('#folha .tira img').count(),await p.textContent('#folha [type=submit]')],['Não há espaço para mais fotos, ou o envio está indisponível agora.',2,'Salvar']);await p.evaluate(()=>self.cheio=0)}
 await p.click('#folha [type=submit]');await p.waitForSelector('.lista.e .tira');await p.waitForTimeout(400);eq('fotos no histórico',await nImg('.lista.e .tira img'),[true,true]);eq('guardadas',await nGuard(),3);await p.screenshot({path:SAIDA+'f4.png',fullPage:true});
 // visualizador
 await p.click('.lista.e .tira button >> nth=0');await p.waitForTimeout(400);const leg=()=>p.textContent('#vleg');eq('legenda',await leg(),'Mandaçaia. Inspeção, 29 dez (2 de 3)'.replace('29 dez',await p.evaluate(()=>document.querySelector('.ev .s').textContent)));await p.screenshot({path:SAIDA+'f5.png'});
 await p.click('text=Próxima');await p.waitForTimeout(500);eq('próxima',/3 de 3/.test(await leg()),true);eq('fim desativa',await p.isDisabled('[data-a=vfProx]'),true);await p.evaluate(()=>{const r=document.querySelector('.rolo');r.scrollTo(0,0)});await p.waitForTimeout(500);eq('arrastar atualiza',/1 de 3/.test(await leg()),true);eq('já é exibição',await p.isHidden('[data-a=vfUsar]'),true);
 await p.keyboard.press('ArrowRight');await p.waitForTimeout(500);await p.click('text=Usar como exibição');await p.waitForTimeout(400);eq('troca exibição',await p.evaluate(()=>{const c=Object.values(mel.D.colonias)[0],e=Object.values(mel.D.eventos)[0];return c.foto.k===e.fotos[0].k}),true);eq('antiga apagada',await nGuard(),2);
 // editar registro: remover a foto que também é exibição não apaga o arquivo
 await p.click('.ev >> nth=0');await p.click('[aria-label="Remover foto 1"]');await p.click('#folha [type=submit]');await p.waitForTimeout(400);eq('arquivo compartilhado fica',[await nGuard(),await p.locator('.lista.e .tira img').count()],[2,1]);
 // apagar e desfazer
 await p.click('.ev >> nth=0');await p.click('text=Apagar');await p.waitForTimeout(300);await p.click('#toast >> text=Desfazer');await p.waitForTimeout(300);eq('desfazer traz as fotos',await p.locator('.lista.e .tira img').count(),1);await p.waitForTimeout(9200);eq('e o arquivo continua',await nGuard(),2);
 // recarrega
 await p.reload();await p.waitForSelector('.prat .ret img');await p.waitForTimeout(500);eq('volta depois de recarregar',await nImg('.prat .ret img'),[true]);
 // backup
 await p.click('nav >> text=Dados');const zf=SAIDA+`bk-${modo}.zip`;
 if(nuvem){await p.click('text=Baixar backup');await p.waitForFunction(()=>salvos.length);const[n,d]=await p.evaluate(()=>salvos[0]);fs.writeFileSync(zf,Buffer.from(d,'base64'));console.log(n)}else{const[dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Baixar backup')]);await dl.saveAs(zf);console.log(dl.suggestedFilename())}
 await p.waitForTimeout(300);{const u=fs.readFileSync(zf),L=[];let q=u.readUInt32LE(u.length-6);for(let i=u.readUInt16LE(u.length-12);i--;){const t=u.readUInt32LE(q+20),n=u.readUInt16LE(q+28),o=u.readUInt32LE(q+42),a=o+30+u.readUInt16LE(o+26),d=u.subarray(a,a+t);L.push([u.toString('utf8',q+46,q+46+n).replace(/_[a-z0-9]+\.jpg$/,'.jpg'),zlib.crc32(d)===u.readUInt32LE(q+16),d[0]===0xff&&d[1]===0xd8||d[0]===123]);q+=46+n}const h=await p.evaluate(()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`});eq('zip íntegro',L,[['meliponario.json',true,true],['fotos/exibicao_Mandacaia.jpg',true,true],[`fotos/${h}_Mandacaia_inspecao.jpg`,true,true]])}
 // apagar o registro de vez
 await p.click('nav >> text=Hoje');await p.click('.prat button >> nth=0');await p.click('.ev >> nth=0');await p.click('text=Apagar');await p.waitForTimeout(9400);eq('apagado leva o arquivo',await nGuard(),1);
 // restaura o backup do outro lado, se existir
 const outro=SAIDA+`bk-${nuvem?'local':'nuvem'}.zip`;
 if(fs.existsSync(outro)){const n0=await nGuard();await p.click('nav >> text=Dados');await pega('text=Restaurar backup',outro);await p.waitForTimeout(1500);console.log('toast:',await p.textContent('#toast span').catch(()=>''));eq('restaura com fotos do outro lado',await nGuard()-n0,2);const g=await nGuard();await pega('text=Restaurar backup',outro);await p.waitForTimeout(800);eq('repetir não duplica',await nGuard(),g);await p.click('nav >> text=Hoje');await p.waitForTimeout(500);eq('todas abrem',(await nImg('.prat .ret img, .lista.e .tira img')).every(Boolean),true)}
 // página descartada com a câmera aberta
 await p.click('nav >> text=Hoje');await p.click('.prat button >> nth=0');await p.click('text=Inspecionar');await p.fill('#f-temp','27');const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=Tirar foto')]);eq('abre a câmera',await fc.element().getAttribute('capture'),'environment');await p.reload();await p.waitForSelector('#folha[open]');eq('rascunho volta',await p.inputValue('#f-temp'),'27');await p.click('text=Fechar');await p.reload();await p.waitForSelector('.prat');await p.waitForTimeout(300);eq('fechado não volta',await p.locator('#folha[open]').count(),0);
 for(const w of[320,390,1200]){await p.setViewportSize({width:w,height:844});const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)eq('largura '+w,o,0)}
 eq('erros',er,[]);console.log('falhas:',f);await b.close();process.exit()
})().catch(e=>{console.error('PAROU',e.message.slice(0,700));process.exit(1)});
