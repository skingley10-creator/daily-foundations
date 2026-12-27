(()=>{
'use strict';
const APP_RELEASE=14;
if(!('serviceWorker' in navigator)||location.protocol!=='https:')return;
let registration=null,pending=false,reloading=false;
const status=text=>{const el=document.querySelector('#app-update-status');if(el)el.textContent=text};
function canReload(){
  const heading=document.querySelector('#heading')?.textContent;
  return !document.hidden&&typeof timer!=='undefined'&&!timer&&['Today','Progress','Settings'].includes(heading)&&
    !document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
}
function applyWhenSafe(){
  if(!pending||reloading)return;
  if(!canReload()){status('Update ready. It will apply after your current activity.');return}
  reloading=true;location.reload();
}
function workerRelease(worker){
  return new Promise(resolve=>{
    if(!worker){resolve(null);return}
    const channel=new MessageChannel();
    const timeout=setTimeout(()=>{channel.port1.close();resolve(null)},2000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();resolve(e.data?.release??null)};
    try{worker.postMessage({type:'DF_GET_RELEASE'},[channel.port2])}catch{clearTimeout(timeout);resolve(null)}
  });
}
async function checkController(){
  const release=await workerRelease(navigator.serviceWorker.controller||registration?.active);
  if(release!=null&&release>APP_RELEASE){pending=true;applyWhenSafe()}
}
async function checkForUpdates(manual=false){
  if(!registration)return;
  if(!navigator.onLine){if(manual)status('Connect to the internet to check for updates.');return}
  if(manual)status('Checking for updates…');
  try{
    await registration.update();
    await checkController();
    if(manual&&!pending&&!reloading)status(registration.installing||registration.waiting?'Update downloading…':'You are using the latest available version.');
  }catch{if(manual)status('Could not check for updates. Please try again when online.')}
}
function watchWorker(worker){
  if(!worker)return;
  worker.addEventListener('statechange',()=>{if(worker.state==='activated')checkController()});
}
navigator.serviceWorker.addEventListener('controllerchange',()=>checkController());
navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;watchWorker(reg.installing);
  reg.addEventListener('updatefound',()=>watchWorker(reg.installing));
  checkForUpdates();
}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){applyWhenSafe();checkForUpdates()}});
window.addEventListener('online',()=>checkForUpdates());
setInterval(applyWhenSafe,15000);
const originalShow=window.show;
window.show=function(view){
  originalShow(view);
  if(view!=='Settings'||document.querySelector('#heading')?.textContent!=='Settings')return;
  const panel=document.createElement('section');panel.id='app-update';
  panel.innerHTML='<h2>App updates</h2><p>Version '+APP_RELEASE+'</p><button type="button">Check for updates</button><p id="app-update-status" role="status"></p>';
  panel.querySelector('button').onclick=()=>checkForUpdates(true);
  document.querySelector('#main').append(panel);
};
})();
