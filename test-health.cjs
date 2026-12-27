const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const stage=fs.readFileSync(path.join(__dirname,'staging/index.html'),'utf8');
const enhancements=fs.readFileSync(path.join(__dirname,'staging/enhancements.js'),'utf8');
for(const match of stage.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
new vm.Script(enhancements);
assert.ok(stage.includes('artwork.js?v=habits-1'));
assert.ok(stage.includes('enhancements.js?v=stretch-progress-2'));
assert.ok(!stage.includes('health.js'));
assert.ok(!stage.includes('accounts.google.com'));
assert.ok(!enhancements.includes('dfHealth'));
for(const source of [stage,enhancements])assert.ok(!/docs\.google\.com\/spreadsheets\/d\//.test(source));
const parseLocalDate=s=>{const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?new Date(+m[1],+m[2]-1,+m[3],12):null};
const calcSource=enhancements.slice(enhancements.indexOf('function calcScore('),enhancements.indexOf('function scoreCard('));
const scoreState={days:{'2026-12-24':{checks:{'Vitamin D3':true,'Omega-3':true,'Huel + creatine':true,'Magnesium':true},stretch:true,training:{swings:true,kettlebell:true},evening:{moisturising:true,teeth:true}}},logs:[],habits:['Vitamin D3','Omega-3','Huel + creatine','Magnesium'],scoreConfig:{restDays:[]},trainingStart:'2026-12-24',eveningScoreStart:'2026-12-24',waterEntries:[{date:'2026-12-24',ml:3000}]};
const scoreContext={state:scoreState,weekdays:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],parseDate:parseLocalDate,waterFor:k=>scoreState.waterEntries.filter(x=>x.date===k).reduce((a,x)=>a+x.ml,0),ratioFraction:(v,t)=>Math.max(0,Math.min(1,v/t))};
vm.createContext(scoreContext);
vm.runInContext(calcSource+";this.result=calcScore('2026-12-24')",scoreContext);
assert.equal(scoreContext.result.score,100);
assert.equal(scoreContext.result.possible,75);
scoreState.days['2026-12-24'].training.swings=false;
vm.runInContext(calcSource+";this.result=calcScore('2026-12-24')",scoreContext);
assert.equal(scoreContext.result.earned,65);
assert.ok(enhancements.includes('function waterFor('));
assert.ok(enhancements.includes('window.undoWater=undoWater'));
assert.ok(enhancements.includes('window.removeWater=removeWater'));
console.log('Daily habits, score and water checks passed');

const merge=require('./migration.js');
const live={habits:['Vitamin D3'],days:{'2026-12-25':{checks:{'Vitamin D3':true},stretch:false}},logs:[{date:'2026-12-25',workout:0,rounds:1,extra:[],reps:50}],waterEntries:[{id:'a',date:'2026-12-25',ml:250}]};
const stageData={habits:['Magnesium'],days:{'2026-12-25':{checks:{Magnesium:true},stretch:true,evening:{teeth:true}}},logs:live.logs.slice(),waterEntries:[...live.waterEntries,{id:'b',date:'2026-12-25',ml:500}]};
const merged=merge(live,stageData);
assert.equal(merged.logs.length,1);
assert.equal(merged.waterEntries.length,2);
assert.equal(merged.days['2026-12-25'].stretch,true);
assert.equal(merged.days['2026-12-25'].checks['Vitamin D3'],true);
assert.equal(merged.days['2026-12-25'].checks.Magnesium,true);
assert.equal(live.days['2026-12-25'].stretch,false);
assert.deepEqual(merge(merged,stageData),merged);
const production=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
assert.ok(production.includes("localStorage.getItem('df-v1')"));
assert.ok(!production.includes("localStorage.getItem('df-staging-v1')"));
for(const match of production.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
for(const name of ['enhancements.js','artwork.js','migration.js','sw.js'])new vm.Script(fs.readFileSync(path.join(__dirname,name),'utf8'));
console.log('Production storage and migration checks passed');
const skipSource=fs.readFileSync(path.join(__dirname,'enhancements.js'),'utf8').split('function finishStretch(t){')[1].split('window.finishStretch=finishStretch')[0];
const savedDay={stretch:false};let drawn=0,shown=0;
const skipContext={stretch:Array.from({length:8},()=>[]),timer:{w:null,i:0,left:5,running:false,steps:Array.from({length:16},()=>['move',5])},window:{show:()=>shown++},day:()=>savedDay,saveAll:()=>{},draw:()=>drawn++,releaseAwake:()=>{},clearInterval:()=>{},speak:()=>{}};
vm.createContext(skipContext);
vm.runInContext('function finishStretch(t){'+skipSource,skipContext);
vm.runInContext('skipStretch()',skipContext);
assert.equal(skipContext.timer.i,2);
assert.equal(skipContext.timer.skipped.size,1);
assert.equal(drawn,1);
vm.runInContext('finishStretch(timer)',skipContext);
assert.equal(savedDay.stretch,false);
assert.equal(savedDay.stretchFraction,7/8);
assert.equal(shown,1);
scoreState.days['2026-12-24'].stretch=false;
scoreState.days['2026-12-24'].stretchFraction=7/8;
const productionScoreSource=fs.readFileSync(path.join(__dirname,'enhancements.js'),'utf8').split('function calcScore(')[1].split('function scoreCard(')[0];
vm.runInContext('function calcScore('+productionScoreSource+";this.result=calcScore('2026-12-24')",scoreContext);
assert.equal(scoreContext.result.rows.find(r=>r.name==='Stretching').earned,17.5);
console.log('Stretch skip and partial-score checks passed');
const movementSource=fs.readFileSync(path.join(__dirname,'enhancements.js'),'utf8').split('const trainingItems=')[1].split('function eveningRoutine(')[0];
const movementDay={training:{swings:true}},movementContext={day:()=>movementDay,saveAll:()=>{},window:{dfArt:()=>'',show:()=>{}}};
vm.createContext(movementContext);
vm.runInContext('const trainingItems='+movementSource,movementContext);
for(const key of ['tRaises','birdDogs','towelPasses','legsWall']){
  vm.runInContext("window.toggleTraining('"+key+"')",movementContext);
  assert.equal(movementDay.training[key],true);
  vm.runInContext("window.toggleTraining('"+key+"')",movementContext);
  assert.equal(movementDay.training[key],false);
}
assert.equal(movementDay.training.swings,true);
console.log('Daily movement check-in checks passed');
scoreState.scoreV2Start='2026-12-24';
const scoringDay=scoreState.days['2026-12-24'];
scoringDay.stretch=true;
scoringDay.training={swings:true,kettlebell:true,tRaises:true,birdDogs:true,towelPasses:true,legsWall:true};
scoreState.waterEntries=[{date:'2026-12-24',ml:2999}];
const scoreRun=()=>{vm.runInContext('function calcScore('+productionScoreSource+";this.result=calcScore('2026-12-24')",scoreContext);return scoreContext.result};
let q=scoreRun();
assert.equal(q.possible,80);
assert.equal(q.earned,70);
assert.equal(q.rows.find(r=>r.name==='Hydration').earned,0);
assert.equal(q.rows.find(r=>r.name==='Strength & mobility').earned,20);
scoreState.waterEntries[0].ml=3000;
assert.equal(scoreRun().earned,80);
scoringDay.training={swings:true,kettlebell:true,tRaises:true};
assert.equal(scoreRun().earned,75);
scoreState.scoreV2Start='2026-12-25';
assert.equal(scoreRun().version,undefined);
console.log('New score weights, activity cap, hydration threshold and historical rules passed');
const dayBoundarySource=production.slice(production.indexOf('function foundationDayKey('),production.indexOf('let state;'));
const boundaryContext={Intl,Date};vm.createContext(boundaryContext);vm.runInContext(dayBoundarySource,boundaryContext);
for(const [instant,expected] of [
  ['2026-12-27T00:15:00Z','2026-12-26'],
  ['2026-12-27T05:59:59Z','2026-12-26'],
  ['2026-12-27T06:00:00Z','2026-12-27'],
  ['2026-03-29T01:30:00Z','2026-03-28'],
  ['2026-03-29T04:59:59Z','2026-03-28'],
  ['2026-03-29T05:00:00Z','2026-03-29'],
  ['2026-10-25T05:59:59Z','2026-10-24'],
  ['2026-10-25T06:00:00Z','2026-10-25'],
  ['2027-01-01T03:00:00Z','2026-12-31']
])assert.equal(boundaryContext.foundationDayKey(new Date(instant)),expected);
console.log('6 am day boundary, DST and year rollover checks passed');
new vm.Script(fs.readFileSync(path.join(__dirname,'app-update.js'),'utf8'));
(async()=>{
  const handlers={},events=[],cache={addAll:async()=>events.push('cached')};
  const worker={
    addEventListener:(name,fn)=>handlers[name]=fn,
    skipWaiting:async()=>events.push('skipWaiting'),
    clients:{claim:async()=>events.push('claim')}
  };
  const caches={open:async()=>cache,keys:async()=>['df-release-9','df-release-10','df-release-11','df-release-12','df-release-13','df-release-14','other-app'],delete:async key=>events.push('delete:'+key)};
  const ctx={self:worker,caches,URL};vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'sw.js'),'utf8'),ctx);
  let task;handlers.install({waitUntil:p=>task=p});await task;
  assert.deepEqual(events,['cached','skipWaiting']);
  handlers.activate({waitUntil:p=>task=p});await task;
  assert.deepEqual(events,['cached','skipWaiting','claim','delete:df-release-9','delete:df-release-10','delete:df-release-11','delete:df-release-12','delete:df-release-13']);
  let release;handlers.message({data:{type:'DF_GET_RELEASE'},ports:[{postMessage:x=>release=x.release}]});
  assert.equal(release,14);
  console.log('Installed app update lifecycle checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
