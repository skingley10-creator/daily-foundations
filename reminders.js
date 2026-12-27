(()=>{
'use strict';
const SENDER='https://daily-foundations-reminders.skingley10.workers.dev';
const STORE='df-push-device-v1';
let busy=false;
const read=()=>{try{return JSON.parse(localStorage.getItem(STORE))}catch{return null}};
const save=v=>localStorage.setItem(STORE,JSON.stringify(v));
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const supported=()=>window.isSecureContext&&'Notification'in window&&'serviceWorker'in navigator&&'PushManager'in window;
async function api(path,method,token,body){
  const response=await fetch(SENDER+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok){const e=new Error(response.status===401?'Pairing code or device authorisation was rejected.':response.status===404?'Device registration was not found yet. Try again shortly.':'The reminder service is unavailable. Please try again.');e.status=response.status;throw e}
  return response.json();
}
function status(message){const el=document.querySelector('#push-status');if(el)el.textContent=message}
function panel(){
  if(document.querySelector('#push-settings'))return;
  const main=document.querySelector('#main');if(!main)return;
  const section=document.createElement('section');section.id='push-settings';
  section.innerHTML='<h2>Daily reminders</h2><p>Push notifications at 09:15, 13:00 and 21:30 UK time.</p><div id="push-controls"></div><p id="push-status" role="status" aria-live="polite"></p>';
  main.append(section);controls();
}
function controls(){
  const c=document.querySelector('#push-controls');if(!c)return;
  if(!supported()){c.textContent='Push is unavailable in this browser. Try the installed app on a supported browser.';return}
  if(read()){
    c.innerHTML='<button type="button" id="push-test">Send test notification</button> <button type="button" id="push-off">Disable reminders</button>';
    c.querySelector('#push-test').onclick=()=>run(test);
    c.querySelector('#push-off').onclick=()=>run(disable);
    status(Notification.permission==='granted'?'Reminders registered on this device.':'Notification permission is off. Check browser settings.');
  }else{
    c.innerHTML='<label>Private pairing code <input id="push-code" type="password" autocomplete="off" spellcheck="false"></label><button type="button" id="push-on">Enable reminders</button>';
    c.querySelector('#push-on').onclick=()=>run(enable);
  }
}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){status(e.message||'Could not update reminders.')}finally{busy=false}}
async function enable(){
  const input=document.querySelector('#push-code'),code=input?.value.trim();
  if(!code||code.length<24){status('Enter the private pairing code first.');return}
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){status('Notifications were not allowed. Check browser permissions.');return}
  status('Connecting…');
  const {publicKey}=await api('/pair','POST',code);
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription(),created=false;
  if(!sub){sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64(publicKey)});created=true}
  else {
    const actual=sub.options.applicationServerKey;
    if(!actual||b64(new Uint8Array(actual))!==publicKey)throw new Error('An older push subscription exists. Remove it in browser settings and try again.');
  }
  const token=b64(crypto.getRandomValues(new Uint8Array(32)));
  try{await api('/subscriptions','POST',code,{token,endpoint:sub.endpoint})}
  catch(e){if(created)await sub.unsubscribe().catch(()=>{});throw e}
  save({token});input.value='';controls();status('Reminders enabled. Send a test to check delivery.');
}
async function test(){
  const d=read();if(!d)return;
  await api('/test','POST',d.token);status('Test sent. Check your notifications.');
}
async function disable(){
  const d=read();if(!d)return;
  await api('/subscriptions','DELETE',d.token).catch(e=>{if(e.status!==404)throw e});
  const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
  if(sub)await sub.unsubscribe();
  localStorage.removeItem(STORE);controls();status('Reminders disabled on this device.');
}
const show=window.show;
window.show=function(view){show(view);if(view==='Settings'&&document.querySelector('#heading')?.textContent==='Settings')panel()};
async function reconcile(){
  const d=read();if(!d||!supported()||!navigator.onLine)return;
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub)await api('/subscriptions','PUT',d.token,{endpoint:sub.endpoint});}
  catch{/* Settings provides explicit retry controls. */}
}
window.addEventListener('online',reconcile);
reconcile();
})();
