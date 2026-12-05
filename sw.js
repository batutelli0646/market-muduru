// Önce ağdan en yeni sürümü dener, internet yoksa önbellekten açar.
const C='market-v14',FILES=['./','./index.html','./style.css','./geo-tr.js','./data.js','./sim.js','./fin.js','./ext.js','./reg.js','./brands.js','./stock.js','./ui-stock.js','./biz.js','./ui-core.js','./ui-home.js','./ui-map.js','./ui-branch.js','./ui-kit.js','./ui-supply.js','./ui-mkt.js','./ui-bank.js','./ui-reg.js','./ui-corp.js','./main.js','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c)).catch(()=>{});return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))));
});
