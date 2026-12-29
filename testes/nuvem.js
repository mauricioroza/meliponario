const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{const docs={'colonias/c1':{id:'c1',nome:'<b>x</b>',esp:'jatai',casa:{tipo:'isca',modelo:'PET 5 L'},inicio:'2026-10-01',aprox:true,ordem:0}},ou={};
 const snap=(c,pen)=>({size:0,docs:Object.keys(docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.split('/')[1],data:()=>Object.freeze(docs[k])})),metadata:{fromCache:false,hasPendingWrites:!!pen}});
 const db={collection:c=>({onSnapshot:f=>{ou[c]=f;setTimeout(()=>f(snap(c)),300)}}),doc:k=>({set:async o=>{const c=k.split('/')[0];docs[k]=o;ou[c](snap(c,1));await new Promise(r=>setTimeout(r,150));if(self.falhar)throw{code:'unavailable'};ou[c](snap(c))},delete:async()=>{delete docs[k];ou[k.split('/')[0]](snap(k.split('/')[0]))}})};
 self.salvos=[];self.docs=docs;self.claude={use:async n=>n==='db'?db:n==='downloads'?{save:async x=>{salvos.push([x.filename,x.data.length]);return{status:'saved'}}}:null}});
await p.goto(require('url').pathToFileURL(__dirname+'/../index.html').href);await p.waitForSelector('.prat b');
const o=[];o.push(['texto escapado',await p.textContent('.prat b')]);
await p.click('[data-a=tarefa] >> nth=0');await p.fill('#f-modelo','INPA');await p.click('dialog [type=submit]');await p.waitForTimeout(500);
o.push(['gravou na nuvem',await p.evaluate(()=>Object.keys(docs).length)],['folha fechou',!(await p.$('dialog[open]'))]);
await p.evaluate(()=>self.falhar=1);await p.click('text=Registrar manejo');await p.click('dialog >> text=Anotação');await p.click('[data-seg=cols]');await p.fill('#f-nota','teste');await p.click('dialog [type=submit]');await p.waitForTimeout(400);
o.push(['falha mantem o texto',await p.inputValue('#f-nota'),await p.textContent('#ferro')]);await p.evaluate(()=>self.falhar=0);await p.click('text=Fechar');
await p.click('nav >> text=Iscas');o.push(['mapa vazio',await p.textContent('#mapa')]);
for(const[nome,c]of[['Isca do muro','-26.2300, -52.6700'],['Isca da araucária','-26.2291, -52.6689'],['Isca <i>3</i>','-26.22905, -52.66885']]){await p.click('text=Instalar isca');o.push(['sem botao de gps',await p.locator('[data-a=gps]').count()]);await p.fill('#f-nome',nome);await p.fill('#f-coord',c);if(nome==='Isca do muro')await p.screenshot({path:SAIDA+'u3.png'});await p.click('dialog [type=submit]');await p.waitForSelector('.etq');await p.click('text=Fechar');await p.waitForTimeout(300)}
await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:SAIDA+'u4.png'});o.push(['croqui',await p.locator('#mapa svg.cr g').count()]);await p.click('#mapa g >> nth=0');await p.waitForTimeout(100);o.push(['foco',await p.locator('.alvo').count()]);
await p.click('nav >> text=Dados');for(const t of['Baixar backup','Registros em CSV','Colônias em CSV','Iscas em CSV','Tarefas para a agenda']){await p.click('text='+t);await p.waitForTimeout(300)}
o.push(['arquivos',JSON.stringify(await p.evaluate(()=>salvos))],['erros',er.join()||'nenhum']);console.log(o.map(x=>x.join(': ')).join('\n'));await b.close()})().catch(e=>{console.error(e.message);process.exit(1)});
