/* NEEDU+ only. Never clear other applications' caches or storage. */
const CACHE_PREFIX = 'needu-plus-pwa:';
const CACHE_NAME = CACHE_PREFIX + 'v0.15';
const ROOT = new URL(self.registration.scope);
const APP = new URL('index.html',ROOT).href;
const FILES = ['index.html','manifest.webmanifest','manifest.webmanifest?v=10','icon-180.png','icon-180.png?v=10','icon-192.png','icon-192.png?v=10','icon-512.png','icon-512.png?v=10','icon-maskable-512.png','icon-maskable-512.png?v=10'].map(p=>new URL(p,ROOT).href);
self.addEventListener('install', event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event=>{
 const req=event.request, url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
 const isApp= url.pathname===ROOT.pathname || url.pathname===new URL(APP).pathname;
 if(req.mode==='navigate'&&isApp){
   event.respondWith((async()=>{
     try{
       const response=await fetch(req,{cache:'no-store'});
       if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(APP,response.clone());return response}
       if(response.status<500)return response;
       throw new Error('server unavailable');
     }catch(error){return (await caches.open(CACHE_NAME)).match(APP).then(r=>r||Response.error())}
   })());return;
 }
 // Cache only files belonging to this app; other requests go directly to network.
 if(!FILES.includes(url.href))return;
 event.respondWith((async()=>{
   try{const response=await fetch(req);if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(req,response.clone())}return response}
   catch(error){return (await caches.open(CACHE_NAME)).match(req).then(r=>r||Response.error())}
 })());
});
