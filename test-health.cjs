const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const stage=fs.readFileSync(path.join(__dirname,'staging/index.html'),'utf8');
const health=fs.readFileSync(path.join(__dirname,'staging/health.js'),'utf8');
const enhancements=fs.readFileSync(path.join(__dirname,'staging/enhancements.js'),'utf8');
for(const match of stage.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
new vm.Script(health);
new vm.Script(enhancements);
const context={window:{},setInterval:()=>{},Intl,Date,localStorage:{getItem:()=>null}};
vm.createContext(context);vm.runInContext(health,context);
const runs=[
  ['run_number','date','distance_km','duration','challenge_eligible','activity_type','fastest_5k_time'],
  ['1','2026-01-01','5.1','30:00','TRUE','Running','29:30'],
  ['2','01/01/2026','5','40:00','TRUE','Hockey',''],
  ['3','2026-01-02','5','31:00','FALSE','Running','']
];
const model=context.window.dfHealth.parse(runs,'2026-01-01');
assert.equal(model.eligible,2);
assert.equal(model.distance,10.1);
assert.equal(model.best,1770);
assert.equal(model.todayRuns.length,2);
assert.throws(()=>context.window.dfHealth.parse([runs[0],runs[1],runs[1]],'2026-01-01'),/Duplicate/);
assert.ok(stage.includes('health.js?v=daily-training-1'));
assert.ok(stage.includes('enhancements.js?v=daily-score-1'));
assert.ok(health.includes('https://www.googleapis.com/auth/spreadsheets.readonly'));
assert.ok(health.includes("'Daily Foundations – Running Database'!A:P"));
assert.ok(!health.includes("'Daily Totals'"));
assert.ok(!/method\s*:\s*['"](?:POST|PUT|PATCH|DELETE)/i.test(health));
assert.ok(/Date\.now\(\)>=expires/.test(health));
assert.ok(!/localStorage\.setItem\([^,]*(token|access)/i.test(health));
for(const source of [stage,health,enhancements])assert.ok(!/docs\.google\.com\/spreadsheets\/d\//.test(source));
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
console.log('Running, daily training, score, water and read-only checks passed');
