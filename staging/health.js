(()=>{
'use strict';
const scope='https://www.googleapis.com/auth/spreadsheets.readonly';
const clientId='1095172060171-vso1mjj98c07scrfrdvl0m5p39qhrhp4.apps.googleusercontent.com';
const configKey='df-staging-health-config';
let token='',expires=0,epoch=0,model=null,busy=false,currentView='Today';
let status='Connect Google to view your private running records.',lastSync='Not connected';
function getConfig(){
  try {
    const saved=JSON.parse(localStorage.getItem(configKey))||{};
    if(Object.keys(saved).some(key=>key!=='running')){
      localStorage.setItem(configKey,JSON.stringify({running:saved.running||''}));
    }
    return {running:saved.running||''};
  } catch {return {running:''}}
}
function dateKey(v){
  const s=String(v??'').trim();
  let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):'';
}
function dayKey(){
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'})
    .formatToParts(new Date()).reduce((o,x)=>(o[x.type]=x.value,o),{});
  return p.year+'-'+p.month+'-'+p.day;
}
function num(v){return v==null||String(v).trim()===''?null:Number.isFinite(Number(v))?Number(v):null}
function secs(v){
  const s=String(v??'');
  if(!/^\d+:\d{2}(:\d{2})?$/.test(s))return null;
  const p=s.split(':').map(Number);
  return p.slice(1).some(x=>x>=60)?null:p.reduce((a,b)=>a*60+b,0);
}
function fmt(s){return s==null?'—':Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function parse(values,key=dayKey()){
  const [head=[],...body]=values;
  for(const k of ['date','distance_km','duration','challenge_eligible','activity_type','fastest_5k_time'])
    if(!head.includes(k))throw Error('Unexpected running spreadsheet headers');
  const runs=body.filter(r=>r.some(v=>v!=null&&v!==''))
    .map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]??''])))
    .filter(x=>dateKey(x.date)).sort((a,b)=>dateKey(b.date).localeCompare(dateKey(a.date)));
  const ids=runs.map(x=>String(x.run_number||'').trim()).filter(Boolean);
  if(new Set(ids).size!==ids.length)throw Error('Duplicate running activity identifier');
  const running=runs.filter(x=>String(x.activity_type).toLowerCase()==='running');
  const best=running.map(x=>secs(x.fastest_5k_time)).filter(x=>x!==null&&x>0);
  const activityTimes=running.filter(x=>Math.abs((num(x.distance_km)??0)-5)<=0.05).map(x=>secs(x.duration)).filter(x=>x!=null);
  return {runs,running,eligible:runs.filter(x=>String(x.challenge_eligible).toUpperCase()==='TRUE').length,
    distance:running.reduce((a,x)=>a+(num(x.distance_km)??0),0),
    best:best.length?Math.min(...best):null,bestActivity5k:activityTimes.length?Math.min(...activityTimes):null,
    todayRuns:runs.filter(x=>dateKey(x.date)===key)};
}
async function read(id,range){
  const res=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(id)+'/values/'+encodeURIComponent(range)+'?valueRenderOption=FORMATTED_VALUE',
    {headers:{Authorization:'Bearer '+token},cache:'no-store'});
  if(!res.ok)throw Error('Google Sheets access failed ('+res.status+')');
  return (await res.json()).values||[];
}
function el(tag,text,parent){
  const e=document.createElement(tag);
  if(text!=null)e.textContent=text;
  if(parent)parent.append(e);
  return e;
}
function button(parent,label,fn){const b=el('button',label,parent);b.onclick=fn;return b}
function recordRow(parent,r){
  const text=[r.date,r.activity_type,r.distance_km?Number(r.distance_km).toFixed(2)+' km':'Distance unavailable',
    r.duration||'Duration unavailable',r.average_pace_min_per_km?r.average_pace_min_per_km+'/km':'Pace unavailable',
    r.average_heart_rate_bpm?'HR '+r.average_heart_rate_bpm:'HR unavailable',r.rpe?'RPE '+r.rpe:'RPE unavailable'].join(' · ');
  el('p',text,parent).className='history-row';
}
function render(){
  const p=document.querySelector('#health-panel');
  if(!p)return;
  p.replaceChildren();
  if(currentView==='Settings'){
    el('h2','Private running database',p);
    el('p','Google sign-in provides read-only access to running records.',p);
    el('p','Running spreadsheet ID',p);
    const input=el('input',null,p);input.value=getConfig().running;input.style.width='100%';
    button(p,'Save running setting',()=>{
      const running=input.value.trim();
      if(!/^[-\w]+$/.test(running)){alert('Enter the spreadsheet ID only.');return}
      disconnect();localStorage.setItem(configKey,JSON.stringify({running}));
      status='Running setting saved on this device.';render();
    });
    el('p',status,p);
    if(token&&Date.now()<expires){
      button(p,'Refresh records',refresh);button(p,'Disconnect Google',disconnect);
    }else button(p,'Connect Google',connect);
    el('p','Access tokens stay in memory and expire automatically.',p);
    return;
  }
  if(currentView==='Progress'){
    el('h2','Running history',p);
    if(!model){el('p',status,p);return}
    el('p',model.running.length+' runs · '+model.distance.toFixed(2)+' km total',p);
    el('p','Fastest recorded 5K activity: '+fmt(model.bestActivity5k)+' · fastest 5K segment: '+fmt(model.best),p);
    for(const r of model.runs)recordRow(p,r);
    return;
  }
  const runCard=el('section',null,p);runCard.className='card';
  const runHead=el('div',null,runCard);runHead.className='run-heading';
  const runArt=el('span',null,runHead);runArt.className='run-art';runArt.innerHTML=window.dfArt('running');
  const runTitle=el('div',null,runHead);el('div','TODAY’S RUN',runTitle).className='section-kicker';el('h2','Running',runTitle);
  if(!token||!model)el('p',status,runCard);
  else if(!model.todayRuns.length)el('p','No activity recorded today.',runCard);
  else for(const r of model.todayRuns){
    const grid=el('div',null,runCard);grid.className='essentials';
    for(const [label,value] of [['Distance',r.distance_km?Number(r.distance_km).toFixed(2)+' km':'Unavailable'],
      ['Duration',r.duration||'Unavailable'],['Pace',r.average_pace_min_per_km?r.average_pace_min_per_km+'/km':'Unavailable'],
      ['Heart rate',r.average_heart_rate_bpm?r.average_heart_rate_bpm+' bpm':'Unavailable'],['RPE',r.rpe||'Unavailable']]){
      const item=el('p',null,grid);item.className='run-stat';el('small',label,item);el('strong',value,item);
    }
  }
  const challenge=el('div',null,runCard);challenge.className='challenge-inline';
  el('div','RUNNING CHALLENGE',challenge).className='section-kicker';
  el('h2','50-run challenge',challenge);
  el('strong',model?model.eligible+' / 50':'Unavailable / 50',challenge);
  if(model){
    const bar=el('progress',null,challenge);bar.max=50;bar.value=Math.min(50,model.eligible);
    el('p',model.distance.toFixed(2)+' km running · '+model.running.length+' runs',challenge);
    el('p','Fastest recorded 5K activity: '+fmt(model.bestActivity5k)+' · fastest 5K segment: '+fmt(model.best),challenge);
  }
  const sync=el('section',null,p);sync.className='card';
  el('div','DATA SYNC',sync).className='section-kicker';
  el('p',(token?'Connected · ':'Not connected · ')+status,sync);el('small',lastSync,sync);
  if(model){
    const hist=el('details',null,sync);
    el('summary','Historical running performance · '+model.runs.length+' activities',hist);
    for(const r of model.runs)recordRow(hist,r);
  }
}
function disconnect(){
  epoch++;const old=token;token='';expires=0;model=null;busy=false;lastSync='Not connected';status='Disconnected.';
  if(old&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(old,()=>{});
  render();
}
function connect(){
  if(!window.google?.accounts?.oauth2){status='Google sign-in did not load. Check your connection and reload.';render();return}
  if(!getConfig().running){status='Set the running spreadsheet ID in Settings first.';render();return}
  const client=google.accounts.oauth2.initTokenClient({client_id:clientId,scope,include_granted_scopes:false,
    callback:r=>{
      if(r.error||!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,scope)){status='Read-only access was not granted.';render();return}
      token=r.access_token;expires=Date.now()+Number(r.expires_in||3600)*1000;refresh();
    },error_callback:()=>{status='Google sign-in was closed or blocked.';render()}});
  client.requestAccessToken({prompt:'consent'});
}
async function refresh(){
  if(busy)return;
  if(!token||Date.now()>=expires){disconnect();return}
  const e=++epoch;busy=true;status='Refreshing private running records…';render();
  try{
    const values=await read(getConfig().running,"'Daily Foundations – Running Database'!A:P");
    if(e!==epoch)return;
    model=parse(values);lastSync='Last sync: '+new Date().toLocaleTimeString('en-GB');status='Running records refreshed.';
  }catch(err){if(e!==epoch)return;status=String(err.message||'Running records unavailable.');model=null}
  finally{if(e===epoch){busy=false;render()}}
}
function mount(view){
  currentView=view;
  if(view==='Today'||view==='Progress'||view==='Settings'){
    const main=document.querySelector('#main');
    if(!main)return;
    if(!document.querySelector('#health-panel')){
      const p=el('section',null,main);p.id='health-panel';
    }
    render();
  }
}
window.dfHealth={mount,parse,getModel:()=>model};
setInterval(()=>{
  if(token&&Date.now()>=expires){
    epoch++;token='';expires=0;model=null;busy=false;lastSync='Not connected';
    status='Google access expired. Reconnect in Settings.';render();
  }
},15000);
})();
