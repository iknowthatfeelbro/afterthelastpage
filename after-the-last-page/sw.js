/* Installable web app: network-first navigation; never store private pages/API data. */
const CACHE='atlp-offline-v1',OFFLINE='/offline.html';
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.add(OFFLINE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('atlp-offline-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||req.mode!=='navigate'||url.origin!==self.location.origin||/^\/(api|moderate|editor-studio|curation|room|account|entry|read)(\/|\.html|$)/.test(url.pathname))return;
 event.respondWith(fetch(req).catch(()=>caches.match(OFFLINE)));
});
