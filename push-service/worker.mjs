// Daily Foundations push sender. Bind a private KV namespace as PUSH_KV
// and set PAIRING_CODE as a secret. No health data is accepted.
const APP_ORIGIN = 'https://skingley10-creator.github.io';
const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
const hash = async s => b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const equal = (a,b) => {let n=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0};
const reply = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':APP_ORIGIN,'Vary':'Origin','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, PUT, DELETE, OPTIONS'}});
const bearer = req => (req.headers.get('Authorization')||'').replace(/^Bearer /,'');
const paired = (req,env) => typeof env.PAIRING_CODE==='string' && env.PAIRING_CODE.length>=24 && equal(bearer(req),env.PAIRING_CODE);
const validToken = s => typeof s==='string' && /^[A-Za-z0-9_-]{43}$/.test(s);
function validEndpoint(s){
  try {const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname.length>1&&
    (u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname==='web.push.apple.com'||u.hostname.endsWith('.push.apple.com')||u.hostname==='android.googleapis.com')&&s.length<2048;
  }catch{return false}
}
function ukSlot(ms){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
  const time=p.hour+':'+p.minute;
  return ['09:15','13:00','21:30'].includes(time)?p.year+'-'+p.month+'-'+p.day+'T'+time:null;
}
async function getKeys(kv,create=false){
  let k=await kv.get('vapid:v1','json');
  if(!k&&create){
    const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    k={private:await crypto.subtle.exportKey('jwk',pair.privateKey),public:b64(await crypto.subtle.exportKey('raw',pair.publicKey))};
    await kv.put('vapid:v1',JSON.stringify(k));
  }
  return k;
}
async function vapid(endpoint,keys,now=Date.now()){
  const header=b64(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const claims=b64(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+3600,sub:'https://skingley10-creator.github.io/daily-foundations/'})));
  const key=await crypto.subtle.importKey('jwk',keys.private,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(header+'.'+claims));
  return 'vapid t='+header+'.'+claims+'.'+b64(sig)+', k='+keys.public;
}
async function send(endpoint,keys){
  if(!validEndpoint(endpoint))return 400;
  const res=await fetch(endpoint,{method:'POST',redirect:'error',headers:{Authorization:await vapid(endpoint,keys),TTL:'3600',Urgency:'normal'}});
  return res.status;
}
async function handler(req,env){
  if(req.headers.get('Origin')!==APP_ORIGIN)return reply({error:'Origin not allowed'},403);
  if(req.method==='OPTIONS')return reply({},200);
  if(!env.PUSH_KV)return reply({error:'Storage binding missing'},503);
  if(!env.PAIRING_CODE)return reply({error:'Pairing secret missing'},503);
  if(env.PAIRING_CODE.length<24)return reply({error:'Pairing secret must contain at least 24 characters'},503);
  const path=new URL(req.url).pathname;
  if(path==='/pair'&&req.method==='POST'){
    if(!paired(req,env))return reply({error:'Invalid pairing code'},401);
    return reply({publicKey:(await getKeys(env.PUSH_KV,true)).public});
  }
  if(path==='/subscriptions'&&req.method==='POST'){
    if(!paired(req,env))return reply({error:'Invalid pairing code'},401);
    let body;try{body=await req.json()}catch{return reply({error:'Invalid request'},400)}
    if(!validToken(body.token)||!validEndpoint(body.endpoint))return reply({error:'Invalid subscription'},400);
    const id=await hash(body.token);
    await env.PUSH_KV.put('sub:'+id,JSON.stringify({endpoint:body.endpoint}));
    return reply({ok:true});
  }
  if(path==='/subscriptions'&&req.method==='PUT'){
    const token=bearer(req);
    if(!validToken(token))return reply({error:'Invalid device token'},401);
    const key='sub:'+await hash(token);
    if(!await env.PUSH_KV.get(key))return reply({error:'Subscription not found'},404);
    let body;try{body=await req.json()}catch{return reply({error:'Invalid request'},400)}
    if(!validEndpoint(body.endpoint))return reply({error:'Invalid subscription'},400);
    await env.PUSH_KV.put(key,JSON.stringify({endpoint:body.endpoint}));
    return reply({ok:true});
  }
  if((path==='/subscriptions'&&req.method==='DELETE')||(path==='/test'&&req.method==='POST')){
    const token=bearer(req);
    if(!validToken(token))return reply({error:'Invalid device token'},401);
    const id=await hash(token), key='sub:'+id, sub=await env.PUSH_KV.get(key,'json');
    if(!sub)return reply({error:'Subscription not found'},404);
    if(req.method==='DELETE'){await env.PUSH_KV.delete(key);return reply({ok:true})}
    const keys=await getKeys(env.PUSH_KV);
    if(!keys)return reply({error:'Sender unavailable'},503);
    const status=await send(sub.endpoint,keys);
    if(status===404||status===410)await env.PUSH_KV.delete(key);
    return reply({ok:status>=200&&status<300},status>=200&&status<300?200:502);
  }
  return reply({error:'Not found'},404);
}
async function scheduled(event,env){
  const slot=ukSlot(event.scheduledTime);
  if(!slot||!env.PUSH_KV)return;
  const keys=await getKeys(env.PUSH_KV);if(!keys)return;
  let cursor;
  do{
    const page=await env.PUSH_KV.list({prefix:'sub:',...(cursor?{cursor}:{})});
    for(const item of page.keys){
      const marker='sent:'+item.name+':'+slot;
      if(await env.PUSH_KV.get(marker))continue;
      const sub=await env.PUSH_KV.get(item.name,'json');if(!sub)continue;
      // Mark before delivery to reduce duplicates on retried cron invocations.
      await env.PUSH_KV.put(marker,'1',{expirationTtl:172800});
      try{const status=await send(sub.endpoint,keys);if(status===404||status===410)await env.PUSH_KV.delete(item.name)}catch{/* Delivery is best effort. */}
    }
    cursor=page.list_complete?undefined:page.cursor;
  }while(cursor);
}
export {ukSlot,validEndpoint,validToken,vapid,handler,scheduled};
export default {
  async fetch(req,env){try{return await handler(req,env)}catch{return reply({error:'Sender unavailable'},503)}},
  async scheduled(event,env,ctx){ctx.waitUntil(scheduled(event,env))}
};
