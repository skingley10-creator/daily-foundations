const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function loadHealth(source){
  const context={window:{},setInterval:()=>{},Intl,Date,localStorage:{getItem:()=>null}};
  vm.createContext(context);
  vm.runInContext(source,context);
  return context.window.dfHealth;
}

const rh=['run_number','date','distance_km','duration','challenge_eligible','activity_type','fastest_5k_time'];
const nh=['Date','Calories (kcal)','Protein (g)','Carbohydrates (g)','Fat (g)','Fluids (ml)','Other fluids (ml)'];
const th=['Metric','Target','Unit'];
const runs=[rh,['1','2026-01-01','5.1','30:00','TRUE','Running','29:30'],['2','01/01/2026','5','40:00','TRUE','Hockey',''],['3','2026-01-02','5','31:00','FALSE','Running','']];
const nutrition=[nh,['01/01/2026','1000','70','100','30','500','250'],['2026-01-02','0','','0','0','0','0']];
const targets=[th,['Calories','2600','kcal']];

for(const sourceName of ['health.js','staging-health.js']){
  const api=loadHealth(fs.readFileSync(sourceName,'utf8'));
  const model=api.parse(runs,nutrition,targets,'2026-01-01');
  assert.equal(model.eligible,2);
  assert.equal(model.distance,10.1);
  assert.equal(model.best,1770);
  assert.equal(model.todayRuns.length,2);
  assert.equal(model.nutrition['Protein (g)'],'70');
  assert.equal(model.nutrition['Other fluids (ml)'],'250');
  const zeroDay=api.parse(runs,nutrition,targets,'2026-01-02').nutrition;
  assert.equal(zeroDay['Calories (kcal)'],'0');
  assert.equal(zeroDay['Protein (g)'],'');
  assert.equal(zeroDay['Other fluids (ml)'],'0');
  assert.equal(model.targets.Calories,2600);
  assert.equal(api.parse(runs,[nh],targets,'2026-01-01').nutrition,null);
  assert.throws(()=>api.parse([['wrong']],nutrition,targets,'2026-01-01'),/headers/);
  if(sourceName==='staging-health.js'){
    assert.throws(()=>api.parse([rh,runs[1],runs[1]],nutrition,targets,'2026-01-01'),/Duplicate running activity/);
    assert.throws(()=>api.parse(runs,[...nutrition,nutrition[1]],targets,'2026-01-01'),/Duplicate daily nutrition/);
  }
}

const html=fs.readFileSync('index.html','utf8');
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
assert.ok(html.includes("localStorage.getItem('df-v1')"));
assert.ok(html.includes('10:40'));

const stage=fs.readFileSync('staging-index.html','utf8');
const health=fs.readFileSync('staging-health.js','utf8');
const enhancements=fs.readFileSync('staging-enhancements.js','utf8');
for(const match of stage.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
new vm.Script(enhancements);
assert.ok(stage.includes("localStorage.getItem('df-staging-v1')"));
assert.ok(health.includes('https://www.googleapis.com/auth/spreadsheets.readonly'));
assert.ok(health.includes("'Daily Foundations – Running Database'!A:P"));
assert.ok(health.includes("'Daily Totals'!A:J"));
assert.ok(health.includes("'Other fluids (ml)'"));
assert.ok(health.includes("'Daily Targets'!A:C"));
assert.ok(!/method\s*:\s*['\"](?:POST|PUT|PATCH|DELETE)/i.test(health));
assert.ok(/Date\.now\(\)>=expires/.test(health));
assert.ok(health.includes('Duplicate daily nutrition totals'));
assert.ok(health.includes('token=\'\';expires=0;model=null'));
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
assert.ok(enhancements.includes('function combineHydration(water,other)'));
const combine=vm.runInNewContext('('+enhancements.match(/function combineHydration\([^}]+return \{[^}]+\}\}/)[0]+')');
assert.deepEqual(JSON.parse(JSON.stringify(combine(500,300))),{water:500,other:300,total:800,provisional:false});
assert.equal(combine(500,null).total,null);
assert.equal(combine(500,null).provisional,true);
assert.ok(enhancements.includes('function periodHydration(start,end)'));
assert.ok(enhancements.includes('Other fluids (ml)'));
assert.ok(enhancements.includes('window.addWater=addWater'));
assert.ok(enhancements.includes('window.undoWater=undoWater'));
assert.ok(enhancements.includes('window.removeWater=removeWater'));
assert.ok(enhancements.includes('state.waterEntries'));
assert.ok(stage.includes('water-buttons'));
assert.ok(enhancements.includes('exercise-demo'));
console.log('Parser, duplicate detection, date formats, staging namespace, read-only scope, expiry, and privacy checks passed');
