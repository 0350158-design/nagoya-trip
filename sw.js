/* Nagoya Diary：離線也能開。
   開網頁時：有存過的版本 → 最多等 4 秒下載最新版，網路慢就先用存的（背景繼續更新，下次打開就是新的）
   沒存過 → 直接從網路下載 */
const C='nagoya-diary-v2';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const H={headers:{'Content-Type':'text/html; charset=utf-8'}};
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).catch(()=>{}).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin&&(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html'))){
    e.respondWith((async()=>{
      const cached=await caches.match('./index.html');
      if(!cached)return fetch(r).then(res=>{if(res.ok){const cp=res.clone();e.waitUntil(caches.open(C).then(c=>c.put('./index.html',cp)));}return res;});
      const net=fetch(r,{cache:'no-store'}).then(res=>res.ok?res.blob():null).then(async b=>{
        if(b&&b.size>100000){const c=await caches.open(C);await c.put('./index.html',new Response(b,H));}return b;}).catch(()=>null);
      e.waitUntil(net);
      const b=await Promise.race([net,new Promise(ok=>setTimeout(()=>ok(null),4000))]);
      return b?new Response(b,H):cached;
    })());return;}
  if(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));}return res;})));}
});
