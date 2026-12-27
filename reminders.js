(()=>{
'use strict';
const SENDER='https://daily-foundations-reminders.skingley10.workers.dev';
const STORE='df-push-device-v1';
let busy=false,pending=null;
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
  if(!response.ok){
    const detail=await response.json().catch(()=>null);
    const configErrors=['Storage binding missing','Pairing secret missing','Pairing secret must contain at least 24 characters'];
    const message=response.status===503&&configErrors.includes(detail?.error)?detail.error+'. Check the Cloudflare Worker settings.':
      response.status===401?'Code rejected. Use the PAIRING_CODE saved in Cloudflare.':
      response.status===404?'Device registration was not found. Try again shortly.':
      'Reminder service error (HTTP '+response.status+'). Please try again.';
    const e=new Error(message);e.status=response.status;throw e;
  }
  return response.json();
}
function status(message,attention=false){
  const el=document.querySelector('#push-status');if(!el)return;
  el.textContent=message;el.style.color=attention?'#E3B65D':'#65DBA1';
  if(attention)el.scrollIntoView?.({block:'center'});
}
function panel(){
  if(document.querySelector('#push-settings'))return;
  const main=document.querySelector('#main');if(!main)return;
  const section=document.createElement('section');section.id='push-settings';
  section.innerHTML='<h2>Daily reminders</h2><p>Push notifications at 09:15, 13:00 and 21:30 UK time.</p><div id="push-controls"></div><p id="push-status" role="status" aria-live="polite" tabindex="-1"></p>';
  main.append(section);controls();
}
function controls(){
  const c=document.querySelector('#push-controls');if(!c)return;
  if(!supported()){c.textContent='Push is unavailable in this browser. Open the installed app in a browser that supports notifications.';return}
  if(read()){
    c.innerHTML='<button type="button" id="push-test">Send test notification</button> <button type="button" id="push-off">Disable reminders</button>';
    c.querySelector('#push-test').onclick=()=>run(test,'push-test');
    c.querySelector('#push-off').onclick=()=>run(disable,'push-off');
    status(Notification.permission==='granted'?'Reminders registered on this device.':'Notification permission is off. Check browser settings.',Notification.permission!=='granted');
  }else if(pending){
    c.innerHTML='<button type="button" id="push-allow">Allow notifications and finish</button> <button type="button" id="push-back">Use a different code</button>';
    c.querySelector('#push-allow').onclick=()=>run(enable,'push-allow');
    c.querySelector('#push-back').onclick=()=>{pending=null;controls();status('Enter your private pairing code.')};
    status('Code accepted. Tap Allow notifications and finish.');
  }else{
    c.innerHTML='<label>Private pairing code <input id="push-code" type="password" autocomplete="off" spellcheck="false"></label><p>Use the PAIRING_CODE saved in Cloudflare, at least 24 characters. Keep your account password private.</p><button type="button" id="push-on">Check code</button>';
    c.querySelector('#push-on').onclick=()=>run(checkCode,'push-on');
  }
}
async function run(fn,id){
  if(busy)return;
  busy=true;
  const button=document.getElementById(id),label=button?.textContent;
  if(button){button.textContent='Working…';button.disabled=true}
  try{await fn()}catch(e){status(e.message||'Could not update reminders.',true)}
  finally{busy=false;if(button){button.textContent=label;button.disabled=false}}
}
function bounded(promise,ms,message){
  let timeout;
  return Promise.race([promise,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error(message)),ms)})]).finally(()=>clearTimeout(timeout));
}
async function checkCode(){
  const input=document.querySelector('#push-code'),code=input?.value.trim();
  if(!code||code.length<24){status('Enter the Cloudflare PAIRING_CODE, at least 24 characters.',true);return}
  status('Checking the code with the reminder service…');
  const {publicKey}=await api('/pair','POST',code);
  pending={code,publicKey};input.value='';controls();
}
async function enable(){
  if(!pending)return;
  if(Notification.permission==='denied'){
    status('Notifications are blocked. Allow them in this site’s browser or app settings, then try again.',true);return;
  }
  status('Waiting for notification permission. Tap Allow if prompted.');
  const permission=Notification.permission==='granted'?'granted':await bounded(
    Notification.requestPermission(),20000,'No permission response. Check this site’s notification settings and try again.'
  );
  if(permission!=='granted'){status('Notifications were not allowed. Check this site’s notification permissions.',true);return}
  status('Registering this device…');
  const reg=await bounded(navigator.serviceWorker.ready,15000,'The app worker is not ready. Close and reopen Daily Foundations, then try again.');
  let sub=await reg.pushManager.getSubscription(),created=false;
  if(!sub){
    sub=await bounded(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64(pending.publicKey)}),20000,'Notification registration did not finish. Check site permissions and try again.');created=true;
  }else{
    const actual=sub.options.applicationServerKey;
    if(!actual||b64(new Uint8Array(actual))!==pending.publicKey)throw new Error('An older push subscription exists. Remove it in browser settings and try again.');
  }
  const token=b64(crypto.getRandomValues(new Uint8Array(32)));
  try{await api('/subscriptions','POST',pending.code,{token,endpoint:sub.endpoint})}
  catch(e){if(created)await sub.unsubscribe().catch(()=>{});throw e}
  save({token});pending=null;controls();status('Reminders enabled. Send a test to check delivery.');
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
window.show=function(view){if(view!=='Settings')pending=null;show(view);if(view==='Settings'&&document.querySelector('#heading')?.textContent==='Settings')panel()};
async function reconcile(){
  const d=read();if(!d||!supported()||!navigator.onLine)return;
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub)await api('/subscriptions','PUT',d.token,{endpoint:sub.endpoint});}
  catch{/* Settings provides explicit retry controls. */}
}
window.addEventListener('online',reconcile);reconcile();
})();
