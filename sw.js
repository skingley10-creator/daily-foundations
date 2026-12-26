const CACHE='df-release-4';
const ASSETS=['./','./index.html','./manifest.json','./icon.svg','./artwork.js?v=release-1','./enhancements.js?v=release-4','./migration.js?v=release-3','./stretch-progress.css?v=3',...['couch','bridge','pigeon','lunge','squat'].map(x=>'./assets/stretches/'+x+'.webp')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('df-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/staging/'))return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return}
  if(ASSETS.some(p=>new URL(p,self.registration.scope).href===url.href))e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request)));
});
