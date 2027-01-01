// Gerado por montar.js. Guarda o app inteiro para abrir sem internet.
const V='meliponario-1ddd27368e',ARQ=["./","index.html","leaflet.js","leaflet.css","manifest.webmanifest","icone.svg","icone-192.png","icone-512.png"];
// cache:'reload' busca no servidor: o GitHub Pages deixa o navegador guardar por 10 minutos, e a página velha entrava no pacote novo
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('meliponario-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||/^tile\.openstreetmap\.org$|\.arcgis\.com$|^api\.open-meteo\.com$/.test(new URL(e.request.url).hostname))return; // clima, sempre da rede; imagens do mapa e do satélite: só o cache normal do navegador, como pede a política do OpenStreetMap
 e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(n=>{if(n.ok||n.type==='opaque'){const c=n.clone();caches.open(V).then(k=>k.put(e.request,c))}return n})))});
