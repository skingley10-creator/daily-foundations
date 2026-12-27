const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('reminders.js','utf8');
function setup(permission='default',answer='granted',response=200){
 const elements={},storage=new Map(),calls=[];
 const make=()=>({textContent:'',value:'',disabled:false,innerHTML:'',style:{},scrollIntoView(){},querySelector:s=>elements[s]});
 for(const id of ['#main','#push-status','#push-controls','#push-code','#push-on','#push-allow','#push-back','#push-test','#push-off','#heading'])elements[id]=make();
 elements['#push-code'].value='x'.repeat(32);
 elements['#main'].append=()=>{};
 const document={querySelector:s=>elements[s]||null,getElementById:id=>elements['#'+id],createElement:()=>make()};
 const Notification={permission,requestPermission:async()=>answer};
 const sub={endpoint:'https://fcm.googleapis.com/test',unsubscribe:async()=>true};
 const navigator={onLine:true,serviceWorker:{ready:Promise.resolve({pushManager:{getSubscription:async()=>null,subscribe:async()=>sub}})}};
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const window={isSecureContext:true,Notification,PushManager:function(){},show:()=>{},addEventListener:()=>{}};
 const fetch=async(url,opts)=>{calls.push({url,opts});return {ok:response===200,status:response,json:async()=>url.endsWith('/pair')?{publicKey:'BA'}:{ok:true}}};
 const ctx={window,document,navigator,Notification,localStorage,fetch,crypto:require('node:crypto').webcrypto,AbortController,setTimeout,clearTimeout,btoa,atob,Uint8Array,Promise};
 vm.runInNewContext(source,ctx);
 elements['#heading'].textContent='Settings';window.show('Settings');
 return {elements,storage,calls};
}
(async()=>{
 let t=setup('denied');await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/accepted/);assert.equal(t.calls.length,1);
 await t.elements['#push-allow'].onclick();assert.match(t.elements['#push-status'].textContent,/blocked/);assert.equal(t.storage.size,0);
 t=setup('default','denied');await t.elements['#push-on'].onclick();await t.elements['#push-allow'].onclick();
 assert.match(t.elements['#push-status'].textContent,/not allowed/);
 t=setup('granted');await t.elements['#push-on'].onclick();await t.elements['#push-allow'].onclick();
 assert.match(t.elements['#push-status'].textContent,/enabled/);assert.equal(t.calls.length,2);assert.equal(t.storage.size,1);
 t=setup();t.elements['#push-code'].value='short';await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/24 characters/);assert.equal(t.calls.length,0);
 t=setup('default','granted',401);await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/Code rejected/);assert.equal(t.storage.size,0);
 console.log('Two-step pairing, permission, registration and error feedback checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
