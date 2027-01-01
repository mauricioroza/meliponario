// Gera docs/ (a versão instalável, servida pelo GitHub Pages) a partir do index.html.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const aqui=p=>path.join(__dirname,p),lista=['leaflet.js','leaflet.css','manifest.webmanifest','icone.svg','icone-192.png','icone-512.png'];
const s=fs.readFileSync(aqui('index.html'),'utf8').replace(/\r\n/g,'\n');
const cab='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icone.svg"><meta name="theme-color" content="#ffc933"><link rel="stylesheet" href="leaflet.css"><script src="leaflet.js"></script>';
const o=s.replace('<!--pwa-->',()=>cab).replace('</body>\n</html>',`<script>{const w=navigator.serviceWorker,tinha=w?.controller;w?.register('sw.js');w?.addEventListener('controllerchange',()=>{if(!tinha)return;const a=document.querySelector('#aviso');a.innerHTML='Versão nova pronta. <button type="button" style="background:none;color:inherit;text-decoration:underline;font-weight:700">Atualizar</button>';a.hidden=false;a.querySelector('button').onclick=()=>location.reload()})}</script>\n</body>\n</html>`);
if(o.split("register('sw.js')").length!==2||o.split('src="leaflet.js"').length!==2)throw Error('index.html perdeu o marcador <!--pwa--> ou o fechamento </body></html>');
fs.writeFileSync(aqui('docs/index.html'),o);
// O nome do cache vem do conteúdo: qualquer mudança faz as cópias instaladas se atualizarem.
const h=crypto.createHash('sha256');h.update(o);for(const f of lista)h.update(fs.readFileSync(aqui('docs/'+f)));
const V='meliponario-'+h.digest('hex').slice(0,10);
fs.writeFileSync(aqui('docs/sw.js'),`// Gerado por montar.js. Guarda o app inteiro para abrir sem internet.
const V='${V}',ARQ=${JSON.stringify(['./','index.html',...lista])};
// cache:'reload' busca no servidor: o GitHub Pages deixa o navegador guardar por 10 minutos, e a página velha entrava no pacote novo
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('meliponario-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||/^tile\\.openstreetmap\\.org$|\\.arcgis\\.com$|^api\\.open-meteo\\.com$/.test(new URL(e.request.url).hostname))return; // clima, sempre da rede; imagens do mapa e do satélite: só o cache normal do navegador, como pede a política do OpenStreetMap
 e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(n=>{if(n.ok||n.type==='opaque'){const c=n.clone();caches.open(V).then(k=>k.put(e.request,c))}return n})))});
`);
console.log('docs/ pronto,',V);
