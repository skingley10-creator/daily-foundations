(function(){
'use strict';
function mergeRecords(live,staging){
  const result=JSON.parse(JSON.stringify(live));
  result.days=result.days||{};result.logs=result.logs||[];result.waterEntries=result.waterEntries||[];
  result.habits=[...new Set([...(result.habits||[]),...(staging.habits||[])])];
  for(const [date,source] of Object.entries(staging.days||{})){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!source||typeof source!=='object')continue;
    if(!result.days[date]){result.days[date]=JSON.parse(JSON.stringify(source));continue}
    const target=result.days[date];target.stretch=!!(target.stretch||source.stretch);
    if(source.stretchFraction!=null||target.stretchFraction!=null){
      target.stretchFraction=Math.max(target.stretch?1:0,Number(target.stretchFraction)||0,Number(source.stretchFraction)||0);
    }
    for(const group of ['checks','training','evening']){
      if(!source[group])continue;
      target[group]=target[group]||{};
      for(const [key,value] of Object.entries(source[group]))if(value)target[group][key]=value;
    }
  }
  const logKey=x=>JSON.stringify([x.date,x.workout,x.rounds,x.extra||[],x.reps]);
  const logs=new Set(result.logs.map(logKey));
  for(const x of staging.logs||[]){const key=logKey(x);if(!logs.has(key)){result.logs.push(x);logs.add(key)}}
  const waterKey=x=>x.id?'id:'+x.id:JSON.stringify([x.date,x.ml,x.at]);
  const water=new Set(result.waterEntries.map(waterKey));
  for(const x of staging.waterEntries||[]){const key=waterKey(x);if(!water.has(key)){result.waterEntries.push(x);water.add(key)}}
  for(const key of ['trainingStart','eveningScoreStart']){
    if(staging[key]&&(!result[key]||staging[key]<result[key]))result[key]=staging[key];
  }
  return result;
}
if(typeof module!=='undefined'&&module.exports){module.exports=mergeRecords;return}
const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
function addImport(){
  const staging=read('df-staging-v1'),live=read('df-v1');
  if(!staging||!live||document.querySelector('#staging-import'))return;
  const merged=mergeRecords(live,staging);
  const panel=document.createElement('section');panel.id='staging-import';
  const newLogs=merged.logs.length-(live.logs||[]).length,newWater=merged.waterEntries.length-(live.waterEntries||[]).length;
  panel.innerHTML='<h2>Import staging records</h2><p>Copy staging habits and sessions into this app. Completed habits are combined, matching sessions and water entries are skipped. Staging stays untouched.</p><p>'+newLogs+' additional workout sessions · '+newWater+' additional water entries</p><button class="primary" type="button">Import staging records</button>';
  panel.querySelector('button').onclick=()=>{
    if(!confirm('Import staging records into the live app? A backup of the live records will be kept in this browser.'))return;
    try{
      const current=localStorage.getItem('df-v1');
      if(!current)throw Error('Live records unavailable');
      const latest=mergeRecords(JSON.parse(current),read('df-staging-v1')||{});
      if(!localStorage.getItem('df-v1-pre-staging-import'))localStorage.setItem('df-v1-pre-staging-import',current);
      localStorage.setItem('df-v1',JSON.stringify(latest));location.reload();
    }catch{alert('Import could not be completed. Your existing records have been kept.')}
  };
  document.querySelector('#main').append(panel);
}
const show=window.show;
window.show=function(view){show(view);if(view==='Settings'&&document.querySelector('#heading')?.textContent==='Settings')addImport()};
})();
