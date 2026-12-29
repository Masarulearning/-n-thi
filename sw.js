'use strict';
/* Giữ trang trong máy để mở nhanh và học được khi mất mạng. Phần vỏ: có mạng thì lấy bản mới. Các gói nội dung (đã mã hóa): lấy một lần rồi giữ. */
const V='352c89599d',VO=["./", "app.css", "fflate.js", "icon-180.png", "icon-192.png", "icon-512.png", "khoa.json", "lexend-latin-ext-wght-normal.woff2", "lexend-latin-wght-normal.woff2", "lexend-vietnamese-wght-normal.woff2", "manifest.json", "web.js"],VP=["meo-ban.webp", "meo-ban2.webp", "meo-cau.webp", "meo-cau2.webp", "meo-cuaso.webp", "meo-cuaso2.webp", "meo-day.webp", "meo-may.webp", "meo-may2.webp", "meo-mo.webp", "meo-mo2.webp", "meo-ngoi.webp", "meo-ngoivui.webp"],GOC=new URL('./',location).href;
self.addEventListener('install',e=>e.waitUntil(caches.open('vo-'+V).then(c=>c.addAll(VO.map(u=>new Request(u,{cache:'reload'}))).then(()=>Promise.allSettled(VP.map(u=>c.add(new Request(u,{cache:'reload'})))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('vo-')&&k!=='vo-'+V)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(GOC))return;const u=new URL(q.url),goi=u.pathname.endsWith('.bin');
  e.respondWith((async()=>{
    if(goi){const c=await caches.open('dl'),h=await c.match(q.url);if(h)return h;const f=await fetch(q);if(f.ok)await c.put(q.url,f.clone()).catch(()=>{});return f}
    const c=await caches.open('vo-'+V),k=q.mode==='navigate'?'./':GOC+u.pathname.slice(new URL(GOC).pathname.length);
    if(k.endsWith('.webp')){const h=await c.match(k);if(h)return h}   // hình con mèo: có trong máy thì dùng luôn
    try{const f=await Promise.race([fetch(q),new Promise((_,x)=>setTimeout(()=>x(Error('chậm')),5000))]);if(f.ok)await c.put(k,f.clone()).catch(()=>{});return f}catch(x){return await c.match(k)||Response.error()}})())});
