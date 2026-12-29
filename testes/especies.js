const SAIDA=__dirname+'/saida/';require('fs').mkdirSync(SAIDA,{recursive:true});
const {chromium}=require('playwright');
let f=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)f++;console.log(ok?'ok  ':'ERRO',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
(async()=>{const b=await chromium.launch(),cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
 await cx.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
 const p=await cx.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
 // mesmos dados que estão no banco do usuário
 await p.addInitScript(()=>{const m=(id,esp,nome,tipo,inicio,ordem,cient='')=>['colonias/'+id,{id,esp,nome,cient,casa:{tipo,modelo:''},cor:'madeira',inicio,aprox:true,ordem,origem:'',cada:0}];
  const docs=Object.fromEntries([m('jatai-1','jatai','Jataí','isca','2026-10-01',0),m('scapto-1','scapto','Scaptotrigona','isca','2026-11-01',1),m('mandacaia-1','mandacaia','Mandaçaia','caixa','2026-12-25',2),m('velha','outra','Caixa 4','caixa','2026-12-01',3,'Friesella schrottkyi')]);
  window.semente=docs});
 await p.goto(require('url').pathToFileURL(__dirname+'/../index.html').href);await p.waitForSelector('text=Nova colônia');
 await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('meliponario');q.onsuccess=()=>{const t=q.result.transaction('docs','readwrite'),s=t.objectStore('docs');for(const[k,v]of Object.entries(semente))s.put(v,k);t.oncomplete=r}}));
 await p.reload();await p.waitForSelector('.prat >> text=Mandaçaia');
 eq('cartões',await p.$$eval('.prat button',l=>l.slice(0,4).map(x=>[...x.querySelectorAll('b,i')].map(y=>y.textContent).join('|'))),['Jataí|Tetragonisca sp.|na isca','Scaptotrigona|Tubuna ou canudo|Scaptotrigona sp.|na isca','Mandaçaia|Melipona quadrifasciata|na caixa','Caixa 4|Outra espécie|Friesella schrottkyi|na caixa']);
 await p.screenshot({path:SAIDA+'e1.png'});
 await p.click('text=Nova colônia');
 eq('campo retirado',await p.$$eval('#folha label,#folha legend',l=>l.filter(x=>/cient/i.test(x.textContent)).length),0);
 const g=await p.$$eval('#f-esp optgroup',l=>l.map(x=>[x.label,x.children.length]));eq('grupos',g,[['Mais cadastradas no Paraná',15],['Se ainda não identificou',4]]);
 console.log((await p.$$eval('#f-esp option',l=>l.map(x=>x.textContent))).join('\n'));
 await p.fill('#f-nome','Teste');await p.fill('#f-inicio','2026-12-20');await p.click('dialog [type=submit]');eq('exige espécie',await p.textContent('#ferro'),'Preencha: Espécie.');
 await p.selectOption('#f-esp','guaraipo');await p.screenshot({path:SAIDA+'e2.png'});await p.click('dialog [type=submit]');await p.waitForTimeout(300);
 await p.click('.prat button:has-text("Teste")').catch(()=>{});await p.waitForTimeout(200);eq('ficha',(await p.textContent('.campo p')).trim(),'Guaraipo Melipona bicolor');await p.screenshot({path:SAIDA+'e3.png'});
 // trocar a jataí para fiebrigi mantém o resto
 await p.click('nav >> text=Hoje');await p.click('.prat button:has-text("Jataí")');const a0=await p.evaluate(()=>mel.D.colonias['jatai-1']);await p.click('text=Editar >> nth=0');eq('seleção atual',await p.inputValue('#f-esp'),'jatai');await p.selectOption('#f-esp','fiebrigi');await p.click('dialog [type=submit]');await p.waitForTimeout(300);
 const a1=await p.evaluate(()=>mel.D.colonias['jatai-1']);eq('troca',[a1.esp,a1.inicio,a1.casa.tipo,a1.nome,a1.aprox],['fiebrigi',a0.inicio,'isca','Jataí',true]);
 // editar a antiga sem trocar a espécie preserva o nome digitado
 await p.click('nav >> text=Hoje');await p.click('.prat button:has-text("Caixa 4")');await p.click('text=Editar >> nth=0');await p.click('dialog [type=submit]');await p.waitForTimeout(300);eq('nome antigo preservado',await p.evaluate(()=>mel.D.colonias.velha.cient),'Friesella schrottkyi');
 await p.click('nav >> text=Iscas');await p.screenshot({path:SAIDA+'e4.png',fullPage:true});
 await p.click('nav >> text=Dados');await p.screenshot({path:SAIDA+'e5.png',fullPage:true});
 console.log((await p.evaluate(()=>mel.csvColonias())).split('\n').map(l=>l.split(',').slice(1,4).join(',')).join('\n'));
 for(const w of[320,390,760,1200])for(const v of['Hoje','Iscas','Dados']){await p.setViewportSize({width:w,height:844});await p.click(`nav >> text=${v}`);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)eq(`largura ${w} ${v}`,o,0)}
 eq('erros',er,[]);console.log('falhas:',f);await b.close()})().catch(e=>{console.error('PAROU',e.message.slice(0,600));process.exit(1)});
