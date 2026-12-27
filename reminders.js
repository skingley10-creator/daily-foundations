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
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
  let response;
  try{response=await fetch(SENDER+path,{method,signal:controller.signal,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})}
  catch{throw new Error('Could not reach the reminder service. Check your connection and try again.')}
  finally{clearTimeout(timeout)}
  if(!response.ok){const e=new Error(response.status===401?'Pairing code or device authorisation was rejected.':response.status===404?'Device registration was not found yet. Try again shortly.':'The reminder service is unavailable. Please try again.');e.status=response.status;throw e}
  return response.json();
}
function status(message){const el=document.querySelector('#push-status');if(el)el.textContent=message}
function panel(){
  if(document.querySelector('#push-settings'))return;
  const main=document.querySelector('#main');if(!main)return;
  const section=document.createElement('section');section.id='push-settings';
  section.innerHTML='<h2>Daily reminders</h2><p>Push notifications at 09:15, 13:00 and 21:30 UK time.</p><p id="push-status" role="status" aria-live="polite"></p><div id="push-controls"></div>';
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
    if(Notification.permission==='denied')status('Notifications are blocked. Allow notifications for this site in your browser or app settings, then try again.');
  }
}
async function run(fn){
  if(busy)return;
  busy=true;
  const button=document.querySelector('#push-on')||document.querySelector('#push-test');
  const label=button?.textContent;
  if(button){button.textContent='Working…';button.disabled=true}
  try{await fn()}catch(e){status(e.message||'Could not update reminders.')}
  finally{busy=false;if(button){button.textContent=label;button.disabled=false}}
}
function bounded(promise,ms,message){
  let timeout;
  return Promise.race([promise,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error(message)),ms)})]).finally(()=>clearTimeout(timeout));
}
async function enable(){
  const input=document.querySelector('#push-code'),code=input?.value.trim();
  if(!code||code.length<24){status('Enter the private pairing code first.');return}
  if(Notification.permission==='denied'){
    status('Notifications are blocked. Allow notifications for this site in your browser or app settings, then try again.');return;
  }
  status('Waiting for notification permission. If a prompt appears, tap Allow.');
  const permission=Notification.permission==='granted'?'granted':await bounded(
    Notification.requestPermission(),20000,
    'No permission response. Check the browser notification prompt or site settings, then try again.'
  );
  if(permission!=='granted'){status('Notifications were not allowed. Check this site’s notification permissions and try again.');return}
  status('Connecting to the reminder service…');
  const {publicKey}=await api('/pair','POST',code);
  const reg=await bounded(navigator.serviceWorker.ready,15000,'The app worker is not ready. Close and reopen Daily Foundations, then try again.');
  let sub=await reg.pushManager.getSubscription(),created=false;
  if(!sub){
    status('Registering this device for notifications…');
    sub=await bounded(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64(publicKey)}),20000,'Notification registration did not finish. Check site permissions and try again.');created=true;
  }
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
