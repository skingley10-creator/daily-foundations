const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function loadHealth(source){
  const context={window:{},setInterval:()=>{},Intl,Date,localStorage:{getItem:()=>null}};
  vm.createContext(context);
  vm.runInContext(source,context);
  return context.window.dfHealth;
}

const rh=['run_number','date','distance_km','duration','challenge_eligible','activity_type','fastest_5k_time'];
const runs=[rh,['1','2026-01-01','5.1','30:00','TRUE','Running','29:30'],['2','01/01/2026','5','40:00','TRUE','Hockey',''],['3','2026-01-02','5','31:00','FALSE','Running','']];
const nutrition=[
  [['Date'],['01/01/2026'],['2026-01-02']],
  [['Calories (kcal)'],['1000'],['0']],
  [['Fat (g)'],['30'],['0']],
  [['Protein (g)'],['70'],['']]
];

const root=__dirname;
const stage=fs.readFileSync(path.join(root,'staging','index.html'),'utf8');
const health=fs.readFileSync(path.join(root,'staging','health.js'),'utf8');
const enhancements=fs.readFileSync(path.join(root,'staging','enhancements.js'),'utf8');

for(const match of stage.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
new vm.Script(health);
new vm.Script(enhancements);

const api=loadHealth(health);
const model=api.parse(runs,nutrition,'2026-01-01');
assert.equal(model.eligible,2);
assert.equal(model.distance,10.1);
assert.equal(model.best,1770);
assert.equal(model.todayRuns.length,2);
assert.equal(model.nutrition['Protein (g)'],'70');
assert.equal(model.nutrition['Fat (g)'],'30');
assert.equal(model.nutrition['Fibre (g)'],'');
assert.equal(model.nutrition['Last updated'],'');
assert.equal(Object.hasOwn(model.nutrition,'Carbohydrates (g)'),false);
assert.equal(Object.hasOwn(model.nutrition,'Other fluids (ml)'),false);
assert.equal(Object.hasOwn(model.nutrition,'Fluids (ml)'),false);
const zeroDay=api.parse(runs,nutrition,'2026-01-02').nutrition;
assert.equal(zeroDay['Calories (kcal)'],'0');
assert.equal(zeroDay['Protein (g)'],'');
assert.equal(zeroDay['Fat (g)'],'0');
assert.equal(api.parse(runs,nutrition,'2026-03-01').nutrition,null);
const wrongHeaders=api.parse(runs,[
  [['Date'],['2026-01-01']],
  [['Wrong'],['1']],
  [['Fat (g)'],['2']],
  [['Protein (g)'],['20']]
],'2026-01-01');
assert.equal(wrongHeaders.runs.length,3);
assert.equal(wrongHeaders.nutrition,null);
assert.match(wrongHeaders.nutritionError,/headers/);
const duplicateTotals=api.parse(runs,[
  [['Date'],['2026-01-01'],['01/01/2026']],
  [['Calories (kcal)'],['100'],['200']],
  [['Fat (g)'],['1'],['3']],
  [['Protein (g)'],['20'],['30']]
],'2026-01-01');
assert.equal(duplicateTotals.runs.length,3);
assert.equal(duplicateTotals.nutrition,null);
assert.match(duplicateTotals.nutritionError,/Duplicate daily nutrition/);

assert.ok(stage.includes("localStorage.getItem('df-staging-v1')"));
assert.ok(stage.includes('health.js?v=df010-8'));
assert.ok(stage.includes('enhancements.js?v=df010-5'));
assert.ok(health.includes('https://www.googleapis.com/auth/spreadsheets.readonly'));
assert.ok(health.includes("'Daily Foundations – Running Database'!A:P"));
for(const range of ["'Daily Totals'!A:A","'Daily Totals'!B:B","'Daily Totals'!H:H","'Daily Totals'!K:K"])assert.ok(health.includes(range));
for(const excluded of ["'Daily Totals'!A:Z","'Daily Totals'!C:C","'Daily Totals'!D:D","'Daily Totals'!E:E","'Daily Totals'!F:F","'Daily Totals'!G:G","'Daily Totals'!I:I","'Daily Totals'!J:J","'Daily Totals'!L:L","'Daily Totals'!M:M","'Daily Totals'!N:N","Other fluids (ml)","Fluids (ml)","Carbohydrates (g)"])assert.equal(health.includes(excluded),false);
assert.ok(health.includes('Nutrition update time unavailable'));
assert.ok(health.includes('Promise.allSettled'));
assert.ok(health.includes("Nutrition source unavailable ('+model.nutritionError+'). Check the Sheet setting in Settings."));
assert.ok(health.includes("'Running refreshed; nutrition error: '+model.nutritionError+'.':'Records refreshed.'"));
assert.ok(!/method\s*:\s*['"](?:POST|PUT|PATCH|DELETE)/i.test(health));
assert.ok(/Date\.now\(\)>=expires/.test(health));
assert.ok(health.includes('Duplicate daily nutrition totals'));
assert.ok(health.includes("token='';expires=0;model=null"));
assert.ok(!/localStorage\.setItem\([^,]*(token|access)/i.test(health));
for(const source of [stage,health,enhancements])assert.ok(!/docs\.google\.com\/spreadsheets\/d\//.test(source));
assert.ok(enhancements.includes('function toleranceFraction'));
assert.ok(enhancements.includes('function ratioFraction'));
const tolerance=vm.runInNewContext('('+enhancements.match(/function toleranceFraction\([^}]+\}/)[0]+')');
const ratio=vm.runInNewContext('('+enhancements.match(/function ratioFraction\([^}]+\}/)[0]+')');
const numberValue=vm.runInNewContext('('+enhancements.match(/const numberValue=([^;]+);/)[1]+')');
assert.equal(numberValue(''),null);
assert.equal(numberValue('0'),0);
assert.equal(tolerance(2600,2600),1);
assert.equal(tolerance(2340,2600),1);
assert.equal(tolerance(1300,2600),0);
assert.ok(Math.abs(tolerance(1820,2600)-0.5)<1e-9);
assert.ok(Math.abs(tolerance(3380,2600)-0.5)<1e-9);
assert.equal(tolerance(3900,2600),0);
assert.equal(ratio(87.5,175),0.5);
assert.equal(ratio(350,175),1);
assert.ok(enhancements.includes('Scheduled rest day'));
assert.ok(enhancements.includes('function hydrationFor(dateStr)'));
assert.ok(enhancements.includes("return {water,total:water}"));
assert.equal(enhancements.includes('Other fluids (ml)'),false);
assert.equal(enhancements.includes('Fluids (ml)'),false);
assert.ok(enhancements.includes("add('Hydration','💧',10,ratioFraction(water,3000)"));
assert.ok(enhancements.includes('function periodHydration(start,end)'));
assert.ok(enhancements.includes('App-recorded plain water'));
assert.ok(enhancements.includes('window.addWater=addWater'));
assert.ok(enhancements.includes('window.undoWater=undoWater'));
assert.ok(enhancements.includes('window.removeWater=removeWater'));
assert.ok(enhancements.includes('state.waterEntries'));
assert.ok(enhancements.includes('exercise-demo'));

const calcSource=enhancements.slice(enhancements.indexOf('function calcScore('),enhancements.indexOf('function scoreCard('));
const parseLocalDate=s=>{const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?new Date(+m[1],+m[2]-1,+m[3],12):null};
function scoreFor(date,nutrition,restDays=[]){
  const saved={checks:{'Vitamin D3':true,'Omega-3':true,'Huel + creatine':true,'Magnesium':true},stretch:true};
  const scoreState={days:{[date]:saved},logs:[{date,workout:0}],habits:['Vitamin D3','Omega-3','Huel + creatine','Magnesium'],scoreConfig:{restDays},waterEntries:[{id:'water',date,ml:3000}]};
  const context={
    state:scoreState,
    window:{dfHealth:{nutritionFor:()=>nutrition}},weekdays:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
    parseDate:parseLocalDate,numberValue:v=>v==null||String(v).trim()===''?null:Number(v),
    ratioFraction:(v,t)=>v==null?null:Math.max(0,Math.min(1,Number(v)/t)),
    toleranceFraction:(v,t)=>{if(v==null)return null;const r=Number(v)/t;if(r>=.9&&r<=1.1)return 1;if(r<.9)return Math.max(0,(r-.5)/.4);if(r<=1.5)return Math.max(0,(1.5-r)/.4);return 0},
    supplementMeta:{'Vitamin D3':{},'Omega-3':{},'Huel + creatine':{},'Magnesium':{}},ICON:{},
    waterFor:k=>scoreState.waterEntries.filter(x=>x.date===k).reduce((a,x)=>a+Number(x.ml||0),0)
  };
  vm.createContext(context);vm.runInContext(calcSource+';this.result=calcScore('+JSON.stringify(date)+');',context);return context.result;
}
const fullNutrition={'Calories (kcal)':2600,'Protein (g)':175,'Fat (g)':80,'Fibre (g)':24};
const noCarbs=scoreFor('2026-12-21',fullNutrition);
assert.equal(noCarbs.score,100);
assert.equal(noCarbs.possible,95);
assert.equal(noCarbs.provisional,true);
assert.ok(noCarbs.missing.includes('Carbohydrates'));
const carbsZero=scoreFor('2026-12-21',{...fullNutrition,'Carbohydrates (g)':0});
assert.equal(carbsZero.score,100);
assert.equal(carbsZero.possible,95);
const restScore=scoreFor('2026-12-20',fullNutrition,['Sunday']);
assert.equal(restScore.score,100);
assert.equal(restScore.possible,75);
assert.equal(restScore.restDay,true);

const dayKeyLine=enhancements.match(/const dayKey=.*?;\n/)[0];
const dateContext={Intl,Date,parseDate:parseLocalDate};vm.createContext(dateContext);vm.runInContext(dayKeyLine+';this.dayKey=dayKey;',dateContext);
assert.equal(dateContext.dayKey(new Date('2026-03-29T22:30:00Z')),'2026-03-29');
assert.equal(dateContext.dayKey(new Date('2026-03-29T23:30:00Z')),'2026-03-30');

const waterSource=enhancements.slice(enhancements.indexOf('function waterFor('),enhancements.indexOf('function scoreCard('));
let currentDate='2026-12-21',savedJson='';let generatedId=0;
const waterContext={state:{waterEntries:[{id:'prior',date:'2026-12-20',ml:500,at:1}]},dayKey:()=>currentDate,saveAll:()=>{savedJson=JSON.stringify(waterContext.state)},mainToday:()=>{},crypto:{randomUUID:()=>`test-${++generatedId}`},Date,Math,Number};
vm.createContext(waterContext);vm.runInContext(waterSource,waterContext);
waterContext.addWater(250);waterContext.addWater(568);
assert.equal(generatedId,2);
assert.equal(waterContext.waterFor('2026-12-21'),818);
const restoredState=JSON.parse(savedJson);
assert.equal(restoredState.waterEntries.length,3);
assert.equal(restoredState.waterEntries[0].id,'prior');
waterContext.state=restoredState;
currentDate='2026-12-22';
assert.equal(waterContext.waterFor('2026-12-22'),0);
assert.equal(waterContext.waterFor('2026-12-20'),500);
waterContext.addWater(500);waterContext.undoWater();
assert.equal(waterContext.waterFor('2026-12-22'),0);
assert.equal(waterContext.waterFor('2026-12-20'),500);
waterContext.removeWater('test-1');
assert.equal(waterContext.waterFor('2026-12-21'),568);

console.log('Nutrition range/date/blank-zero checks, unavailable-carbohydrate scoring, rest-day normalization, London date rollover, water persistence/undo/deletion, read-only scope, and privacy checks passed');

