const RELEASE=14,CACHE='df-release-'+RELEASE;
const ASSETS=['./','./index.html','./manifest.json','./icon.svg','./artwork.js?v=release-7','./enhancements.js?v=release-9','./migration.js?v=release-3','./app-update.js?v=release-14','./stretch-progress.css?v=3','./reminders.js?v=release-14',...['couch','bridge','pigeon','lunge','squat'].map(x=>'./assets/stretches/'+x+'.webp')];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('df-release-')&&k!==CACHE).map(k=>caches.delete(k)));
})()));
self.addEventListener('message',e=>{
  if(e.data?.type==='DF_GET_RELEASE')e.ports[0]?.postMessage({release:RELEASE});
});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/staging/'))return;
  if(e.request.mode==='navigate'){
    e.respondWith((async()=>{
      try{return await fetch(e.request,{cache:'no-store'})}
      catch{return (await caches.open(CACHE)).match('./index.html')}
    })());return;
  }
  if(ASSETS.some(p=>new URL(p,self.registration.scope).href===url.href)){
    e.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(e.request))||fetch(e.request)})());
  }
});

self.addEventListener('push',e=>{
  e.waitUntil(self.registration.showNotification('Daily Foundations',{
    body:'Time to fill in what you’ve done today.',
    icon:new URL('icon.svg',self.registration.scope).href,
    tag:'daily-foundations-check-in',
    data:{url:self.registration.scope}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil((async()=>{
    const scope=self.registration.scope;
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app=windows.find(c=>c.url.startsWith(scope));
    if(app){await app.focus();return}
    await self.clients.openWindow(scope);
  })());
});
