// Revisão de isca: foto inicial, ocupação, estado, fotos por revisão, backup. Uso: node testes/revisao.js [nuvem]
const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
let f=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)f++;console.log(ok?'ok  ':'ERRO',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
const FT=n=>__dirname+'/apoio/'+n,nuvem=process.argv[2]==='nuvem',PORTA=nuvem?8776:8775;
(async()=>{
 const arq={};
 http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u.startsWith('/_blob/')){const x=arq[u.slice(7)];r.writeHead(x?200:404,{'content-type':'image/jpeg'});return r.end(x)}fs.readFile(nuvem?path.join(__dirname,'..','index.html'):path.join(__dirname,'..','docs',u==='/'?'index.html':u),(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':u.endsWith('.js')?'text/javascript':u.endsWith('.css')?'text/css':'text/html'});r.end(d)})}).listen(PORTA);
 const b=await chromium.launch(),er=[];
 const abre=async()=>{
  const cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'pt-BR',timezoneId:'America/Sao_Paulo',acceptDownloads:true});
  await cx.route(/^https:/,r=>r.fulfill({contentType:'text/css',body:''}));const p=await cx.newPage();p.on('pageerror',e=>er.push(e.message));
  if(nuvem){
   await p.exposeFunction('guardaArq',(id,b64)=>{arq[id]=Buffer.from(b64,'base64')});await p.exposeFunction('apagaArq',id=>{const t=!!arq[id];delete arq[id];return t});
   await p.addInitScript(()=>{const docs=JSON.parse(sessionStorage.docs||'{}'),ou={},b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
    const snap=c=>({size:0,docs:Object.keys(docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.split('/')[1],data:()=>Object.freeze(docs[k])})),metadata:{fromCache:false,hasPendingWrites:false}}),muda=k=>{sessionStorage.docs=JSON.stringify(docs);const c=k.split('/')[0];ou[c](snap(c))};
    const db={collection:c=>({onSnapshot:f=>{ou[c]=f;setTimeout(()=>f(snap(c)),50)}}),doc:k=>({set:async o=>{docs[k]=o;muda(k)},delete:async()=>{delete docs[k];muda(k)}})};
    const as={upload:async(b,o)=>{const id=crypto.randomUUID();await guardaArq(id,b64(new Uint8Array(await b.arrayBuffer())));return{id,url:'/_blob/'+id,sizeBytes:b.size,contentType:o.type}},delete:async id=>({deleted:await apagaArq(id)})};
    self.salvos=[];self.claude={use:async n=>n==='db'?db:n==='assets'?as:n==='downloads'?{save:async x=>{salvos.push([x.filename,b64(new Uint8Array(await new Blob([x.data]).arrayBuffer()))]);return{status:'saved'}}}:null}});
  }
  await p.clock.install({time:new Date('2026-12-29T10:00:00-03:00')});await p.goto(`http://localhost:${PORTA}/`);await p.waitForSelector('text=Nova colônia');return p};
 const p=await abre();
 const pega=async(p,sel,a)=>{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles(a);return fc};
 const espera=n=>p.waitForFunction(n=>document.querySelectorAll('#folha .tira img').length===n,n),salva=async()=>{await p.click('#folha [type=submit]');await p.waitForTimeout(350)};
 const abrem=(p,s)=>p.$$eval(s,l=>l.map(i=>i.complete&&i.naturalWidth>0&&!i.classList.contains('x')));
 const guard=()=>nuvem?Object.keys(arq).length:p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('meliponario');q.onsuccess=()=>{const t=q.result.transaction('fotos').objectStore('fotos').count();t.onsuccess=()=>{q.result.close();r(t.result)}}}));
 const topo=()=>p.textContent('.campo p >> nth=0'),titulos=()=>p.$$eval('section h2',l=>l.map(h=>h.textContent)),cartao='li:has(> h3)';
 // instala com foto inicial
 await p.click('nav >> text=Iscas');await p.click('text=Instalar isca');await p.fill('#f-nome','Isca do ipê');await p.fill('#f-instalada','2026-10-10');
 const c1=await pega(p,'#folha >> text=Escolher foto',FT('girada.jpg'));eq('foto inicial é uma só',c1.isMultiple(),false);await espera(1);eq('formulário preservado',await p.inputValue('#f-instalada'),'2026-10-10');await salva();await p.click('text=Fechar');await p.waitForTimeout(200);
 eq('foto inicial na lista',await abrem(p,'.ini img'),[true]);
 // revisão vazia
 await p.click('text=Revisar');eq('título diz a isca',await p.textContent('#ftit'),'Revisão da isca: Isca do ipê');eq('não pede colônia',await p.locator('[data-seg=cols]').count(),0);
 await salva();eq('ocupação obrigatória',await p.textContent('#ferro'),'Preencha: A isca está.');
 await p.click('[data-seg=ocup][data-v=vazia]');await p.fill('#f-quando','2026-10-01');await salva();eq('recusa antes da instalação',await p.textContent('#ferro'),'A revisão não pode ser antes da instalação.');
 await p.fill('#f-quando','2026-11-10');await p.click('[data-seg=estado][data-v="precisa de reparo"]');await p.click('[data-seg=achou][data-v=formigas]');await p.click('[data-seg=achou][data-v="água dentro"]');await p.fill('#f-nota','fita solta');
 const c2=await pega(p,'#folha >> text=Escolher fotos',[FT('a.jpg'),FT('b.jpg')]);eq('revisão aceita várias',c2.isMultiple(),true);await espera(2);await p.screenshot({path:SAIDA+'r1.png'});await salva();
 eq('revisão na lista',/Revisão da isca.*vazia; estado: precisa de reparo; formigas, água dentro; fita solta/.test(await p.textContent(cartao+' .lista.e')),true);eq('continua vazia',await topo(),'1 vazia, 0 com enxame; 0 capturas em 1 instalada');eq('atrativo ainda é cobrado',await p.evaluate(()=>mel.tarefas().filter(t=>t.acao==='atrativo').length),1);eq('três arquivos',await guard(),3);
 // segunda revisão: abelhas rondando
 await p.click('text=Revisar');await p.click('[data-seg=ocup][data-v="abelhas rondando"]');await p.click('[data-seg=estado][data-v=boa]');await p.fill('#f-quando','2026-12-01');await pega(p,'#folha >> text=Escolher fotos',FT('p.png'));await espera(1);await salva();
 eq('mais nova primeiro',/abelhas rondando/.test(await p.textContent(cartao+' > .lista.e')),true);eq('anterior recolhida',[await p.textContent('summary'),await p.isVisible('text=fita solta')],['Revisão anterior',false]);await p.click('summary');eq('abre as anteriores',await p.isVisible('text=fita solta'),true);await p.waitForTimeout(300);eq('fotos abrem',await abrem(p,cartao+' .tira img'),[true,true,true,true]);await p.screenshot({path:SAIDA+'r2.png',fullPage:true});
 // visualizador em ordem do tempo
 await p.click('.ini button');await p.waitForTimeout(400);eq('começa na foto inicial',await p.textContent('#vleg'),'Isca do ipê. Foto inicial, 10 out (1 de 4)');eq('sem trocar exibição',await p.isHidden('[data-a=vfUsar]'),true);await p.click('text=Próxima');await p.waitForTimeout(500);eq('segue para a revisão',await p.textContent('#vleg'),'Isca do ipê. Revisão da isca, 10 nov (2 de 4)');await p.click('#ver >> text=Fechar');
 // editar mantém o vínculo; apagar e desfazer
 await p.click(cartao+' > .lista.e .ev');eq('edição traz tudo',[await p.getAttribute('[data-seg=ocup][data-v="abelhas rondando"]','aria-pressed'),await p.locator('#folha .tira img').count()],['true',1]);await p.fill('#f-nota','três na entrada');await salva();eq('vínculo fica',await p.evaluate(()=>Object.values(mel.D.eventos).every(e=>e.isca&&e.colonia==='')),true);
 await p.click(cartao+' > .lista.e .ev');await p.click('text=Apagar');await p.waitForTimeout(200);eq('apagada some',await p.locator('summary').count(),0);await p.click('#toast >> text=Desfazer');await p.waitForTimeout(300);eq('desfazer traz de volta',await p.locator('summary').count(),1);
 // editar a isca não perde a foto; trocar apaga a antiga
 await p.click('text=Editar');eq('editar traz a foto',await p.locator('#folha .tira img').count(),1);await p.fill('#f-local','ipê');await salva();eq('foto continua',await abrem(p,'.ini img'),[true]);
 await p.click('text=Editar');await pega(p,'#folha >> text=Escolher foto',FT('b.jpg'));await espera(1);await salva();await p.waitForTimeout(200);eq('trocar não deixa sobra',await guard(),4);
 // ocupada, cadastro para depois
 await p.click('text=Revisar');await p.click('[data-seg=ocup][data-v=ocupada]');await p.fill('#f-quando','2026-12-20');await salva();eq('oferece cadastrar',[await p.textContent('#ftit'),await p.inputValue('#f-inicio')],['Isca ocupada','2026-12-20']);await p.waitForTimeout(300);await p.fill('#f-nome','x');eq('folha segue viva',await p.locator('#folha[open]').count(),1);await p.click('text=Fechar');await p.waitForTimeout(200);
 eq('muda de grupo',[await topo(),(await titulos()).includes('Ocupadas, falta cadastrar'),(await titulos()).includes('Vazias')],['0 vazias, 1 por cadastrar, 0 com enxame; 0 capturas em 1 instalada',true,false]);eq('não cobra atrativo',await p.evaluate(()=>mel.tarefas().filter(t=>t.acao==='atrativo').length),0);await p.screenshot({path:SAIDA+'r3.png',fullPage:true});
 // recarrega e cadastra
 await p.reload();await p.waitForSelector('nav >> text=Iscas');await p.waitForSelector('text=Últimos registros');eq('hoje mostra o nome da isca',/Revisão da isca, Isca do ipê/.test(await p.textContent('main')),true);
 await p.click('nav >> text=Iscas');await p.click('text=Cadastrar a colônia');await p.fill('#f-nome','Jataí');await p.selectOption('#f-esp','jatai');await p.fill('#f-inicio','2026-12-18');await salva();
 eq('colônia mostra a isca',[await p.textContent('h1'),await p.locator('.ini img').count(),await p.textContent('summary')],['Jataí',1,'2 revisões anteriores']);await p.click('summary');await p.waitForTimeout(300);eq('fotos na colônia',(await abrem(p,'section .tira img')).every(Boolean),true);await p.screenshot({path:SAIDA+'r4.png',fullPage:true});
 // CSV
 const csv=await p.evaluate(()=>[mel.csvColonias(),mel.csvIscas(),mel.csvEventos()]);eq('CSV com colunas iguais',csv.map(t=>new Set(t.trim().split('\n').map(l=>l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).length)).size),[1,1,1]);eq('CSV resume a última revisão',csv[1].trim().endsWith(',3,2026-12-20,ocupada,,,'),true);
 // backup e restauração em um aparelho limpo
 await p.click('nav >> text=Dados');const zf=SAIDA+`rev-${nuvem?'nuvem':'local'}.zip`;
 if(nuvem){await p.click('text=Baixar backup');await p.waitForFunction(()=>salvos.length);fs.writeFileSync(zf,Buffer.from((await p.evaluate(()=>salvos[0]))[1],'base64'))}else{const[d]=await Promise.all([p.waitForEvent('download'),p.click('text=Baixar backup')]);await d.saveAs(zf)}
 eq('nomes no zip',(fs.readFileSync(zf).toString('latin1').match(/fotos\/[\w-]+\.jpg/g)||[]).map(n=>n.replace(/_[a-z0-9]+\.jpg$/,'')).filter((x,i,l)=>i<l.length/2),['fotos/2026-10-10_Isca-do-ipe_inicial','fotos/2026-11-10_Isca-do-ipe_revisaisca','fotos/2026-11-10_Isca-do-ipe_revisaisca','fotos/2026-12-01_Isca-do-ipe_revisaisca']);
 if(nuvem)for(const k in arq)delete arq[k];
 const q=await abre();await q.click('nav >> text=Dados');await pega(q,'text=Restaurar backup',zf);await q.waitForTimeout(1500);await q.click('nav >> text=Iscas');await q.click('summary');await q.waitForTimeout(500);eq('restaura com as fotos',await abrem(q,'section .tira img'),[true,true,true,true]);
 // registros já presentes, mas sem os arquivos: restaurar de novo recupera as fotos
 if(nuvem)for(const k in arq)delete arq[k];else await q.evaluate(()=>new Promise(r=>{const o=indexedDB.open('meliponario');o.onsuccess=()=>{const t=o.result.transaction('fotos','readwrite');t.objectStore('fotos').clear();t.oncomplete=()=>{o.result.close();r()}}}));
 await q.reload();await q.waitForSelector('text=Nova colônia');const volta=async()=>{await q.click('nav >> text=Dados');await pega(q,'text=Restaurar backup',zf);await q.waitForTimeout(1500);const m=await q.textContent('#toast span');await q.click('nav >> text=Iscas');await q.click('summary');await q.waitForTimeout(500);return[m,await abrem(q,'section .tira img')]};
 eq('recupera as fotos que faltam',await volta(),['4 fotos recuperadas.',[true,true,true,true]]);eq('repetir não mexe',(await volta())[0],'Nada novo no backup.');
 // dados antigos, sem os campos novos
 await q.evaluate(()=>{const i=Object.values(mel.D.iscas)[0];mel.D.iscas.velha={id:'velha',nome:'Antiga',instalada:'2026-09-01',situacao:'instalada'};delete i.foto});await q.click('nav >> text=Dados');await q.click('nav >> text=Iscas');eq('isca antiga abre',await q.locator('#p-velha [data-a=revIsca]').count(),1);
 for(const w of[320,390,1200])for(const a of['Hoje','Iscas']){await p.setViewportSize({width:w,height:844});await p.click(`nav >> text=${a}`);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)eq(`largura ${w} ${a}`,o,0)}
 eq('erros',er,[]);console.log('falhas:',f);await b.close();process.exit()
})().catch(e=>{console.error('PAROU',e.message.slice(0,700));process.exit(1)});
