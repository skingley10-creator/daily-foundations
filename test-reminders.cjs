const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('reminders.js','utf8');
function setup(permission='default',answer='granted'){
 const elements={},storage=new Map(),calls=[];
 const make=()=>({textContent:'',value:'',disabled:false,innerHTML:'',querySelector:s=>elements[s]});
 for(const id of ['#main','#push-status','#push-controls','#push-code','#push-on','#push-test','#push-off','#push-settings','#heading'])elements[id]=make();
 elements['#push-code'].value='x'.repeat(32);
 const main=elements['#main'];main.append=()=>{};
 const document={querySelector:s=>elements[s]||null,createElement:()=>make()};
 const Notification={permission,requestPermission:async()=>answer};
 const sub={endpoint:'https://fcm.googleapis.com/test',unsubscribe:async()=>true};
 const navigator={onLine:true,serviceWorker:{ready:Promise.resolve({pushManager:{getSubscription:async()=>null,subscribe:async()=>sub}})}};
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const window={isSecureContext:true,Notification,PushManager:function(){},show:()=>{},addEventListener:()=>{}};
 const fetch=async(url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>url.endsWith('/pair')?{publicKey:'BA'}:{ok:true}}};
 const ctx={window,document,navigator,Notification,localStorage,fetch,crypto:require('node:crypto').webcrypto,AbortController,setTimeout,clearTimeout,btoa,atob,Uint8Array,Promise};
 vm.runInNewContext(source,ctx);
 elements['#push-settings']=null;
 elements['#heading'].textContent='Settings';
 window.show('Settings');
 return {elements,storage,calls};
}
(async()=>{
 let t=setup('denied');await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/blocked/);assert.equal(t.calls.length,0);
 t=setup('default','denied');await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/not allowed/);assert.equal(t.calls.length,0);
 t=setup('granted');await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/enabled/);assert.equal(t.calls.length,2);assert.equal(t.storage.size,1);
 t=setup();t.elements['#push-code'].value='short';await t.elements['#push-on'].onclick();
 assert.match(t.elements['#push-status'].textContent,/pairing code/);assert.equal(t.calls.length,0);
 console.log('Reminder permission, validation, registration and feedback checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
