// Gerado por montar.js. Guarda o app inteiro para abrir sem internet.
const V='meliponario-110c3f946e',ARQ=["./","index.html","leaflet.js","leaflet.css","manifest.webmanifest","icone.svg","icone-192.png","icone-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('meliponario-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||/^tile\.openstreetmap\.org$|\.arcgis\.com$/.test(new URL(e.request.url).hostname))return; // imagens do mapa e do satélite: só o cache normal do navegador, como pede a política do OpenStreetMap
 e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(n=>{if(n.ok||n.type==='opaque'){const c=n.clone();caches.open(V).then(k=>k.put(e.request,c))}return n})))});
