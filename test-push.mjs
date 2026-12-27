import assert from 'node:assert/strict';
import {ukSlot,validEndpoint,handler,scheduled,vapid} from './push-service/worker.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const cases=[
 ['2026-12-27T09:15:00Z','2026-12-27T09:15'],
 ['2026-06-27T08:15:00Z','2026-06-27T09:15'],
 ['2026-06-27T12:00:00Z','2026-06-27T13:00'],
 ['2026-12-27T21:30:00Z','2026-12-27T21:30'],
 ['2026-06-27T20:30:00Z','2026-06-27T21:30'],
 ['2026-06-27T09:15:00Z',null]
];
for(const [date,expected] of cases)assert.equal(ukSlot(Date.parse(date)),expected);
for(const url of ['http://fcm.googleapis.com/a','https://fcm.googleapis.com.evil.test/a','https://127.0.0.1/a','https://user@fcm.googleapis.com/a','https://fcm.googleapis.com:444/a'])assert.equal(validEndpoint(url),false);
assert.equal(validEndpoint('https://fcm.googleapis.com/test'),true);
class KV {
  data=new Map();
  async get(k,type){const v=this.data.get(k);return v==null?null:type==='json'?JSON.parse(v):v}
  async put(k,v){this.data.set(k,v)}
  async delete(k){this.data.delete(k)}
  async list({prefix}){return {keys:[...this.data.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}}
}
const env={PUSH_KV:new KV(),PAIRING_CODE:'a'.repeat(32)},origin='https://skingley10-creator.github.io';
function req(path,method,token,body,from=origin){return new Request('https://sender.example'+path,{method,headers:{Origin:from,Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})})}
assert.equal((await handler(req('/pair','POST','bad'),env)).status,401);
assert.equal((await handler(req('/pair','POST',env.PAIRING_CODE,undefined,'https://evil.test'),env)).status,403);
const pair=await (await handler(req('/pair','POST',env.PAIRING_CODE),env)).json();
assert.equal(pair.publicKey.length,87);
const token='B'.repeat(43),endpoint='https://fcm.googleapis.com/test';
assert.equal((await handler(req('/subscriptions','POST',env.PAIRING_CODE,{token,endpoint}),env)).status,200);
assert.equal((await handler(req('/subscriptions','PUT',token,{endpoint:'https://fcm.googleapis.com/updated'}),env)).status,200);
const keys=await env.PUSH_KV.get('vapid:v1','json');
const auth=await vapid(endpoint,keys,Date.parse('2026-12-27T09:15:00Z'));
const jwt=auth.match(/t=([^,]+)/)[1], [h,p,s]=jwt.split('.');
const key=await crypto.subtle.importKey('jwk',{...keys.private,d:undefined,key_ops:['verify']},{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
assert.equal(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Buffer.from(s,'base64url'),new TextEncoder().encode(h+'.'+p)),true);
assert.equal(JSON.parse(Buffer.from(p,'base64url')).aud,'https://fcm.googleapis.com');
let sends=0;const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,opts)=>{assert.equal(opts.method,'POST');assert.match(opts.headers.Authorization,/^vapid t=/);assert.equal(opts.body,undefined);sends++;return new Response(null,{status:201})};
try{
 const event={scheduledTime:Date.parse('2026-12-27T09:15:00Z')};
 await scheduled(event,env);await scheduled(event,env);assert.equal(sends,1);
 assert.equal((await handler(req('/test','POST',token),env)).status,200);assert.equal(sends,2);
 assert.equal((await handler(req('/subscriptions','DELETE',token),env)).status,200);
 await scheduled({scheduledTime:Date.parse('2026-12-27T13:00:00Z')},env);assert.equal(sends,2);
}finally{globalThis.fetch=originalFetch}
const events={},shown=[],opened=[];
const self={registration:{scope:origin+'/daily-foundations/',showNotification:async(...args)=>shown.push(args)},clients:{matchAll:async()=>[],openWindow:async url=>opened.push(url)},addEventListener:(n,f)=>events[n]=f};
vm.runInNewContext(readFileSync('sw.js','utf8'),{self,URL});
let task;events.push({waitUntil:p=>task=p});await task;assert.equal(shown[0][0],'Daily Foundations');
events.notificationclick({notification:{close(){}},waitUntil:p=>task=p});await task;assert.equal(opened[0],self.registration.scope);
console.log('Push scheduling, DST, authorization, signing, subscription lifecycle and service worker checks passed');
