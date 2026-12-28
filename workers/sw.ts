export {}
declare const self:ServiceWorkerGlobalScope
// Never cache sessions, API results, documents, login settings or user media.
const bucket='wmk-static-600-r3',prefix=new URL(self.registration.scope);
self.addEventListener('install',e=>e.waitUntil(caches.open(bucket).then(c=>c.addAll(['./v590/start.js?v=600b','./v590/style.css?v=600','./v590/alert.js','./wmk192.png','./wmk512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('wmk-static-')&&k!==bucket).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==prefix.origin||!u.pathname.startsWith(prefix.pathname))return;
 const path=u.pathname.slice(prefix.pathname.length);
 if(!/^(v590\/(fonts\/[^/]+\.woff2|start\.js|alert\.js|style\.css)|wmk(192|512)\.png)$/.test(path))return;
 e.respondWith(caches.open(bucket).then(async c=>(await c.match(e.request,{ignoreSearch:false}))||fetch(e.request)));
});
