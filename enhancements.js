(()=>{
'use strict';
const baseShowBase=window.showBase;
const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
state.scoreConfig=state.scoreConfig||{restDays:['Saturday','Sunday']};
state.waterEntries=Array.isArray(state.waterEntries)?state.waterEntries:[];
const saveAll=()=>{save();};
const dayKey=(d)=>{if(d===undefined)return foundationDayKey();if(typeof d==='string')d=parseDate(d)||new Date(d);const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).reduce((o,x)=>(o[x.type]=x.value,o),{});return `${parts.year}-${parts.month}-${parts.day}`};
let selectedReportDate=dayKey();
const numberValue=v=>v==null||String(v).trim()===''?null:Number.isFinite(Number(v))?Number(v):null;
const parseDate=s=>{let m=String(s||'').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return new Date(+m[1],+m[2]-1,+m[3],12);m=String(s||'').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m?new Date(+m[3],+m[2]-1,+m[1],12):null};
state.trainingStart=state.trainingStart||dayKey();
state.eveningScoreStart=state.eveningScoreStart||dayKey();
state.scoreV2Start=state.scoreV2Start||dayKey();
if(!state.dayBoundaryV1){
  const civil=dayKey(new Date()),active=dayKey();
  for(const key of ['trainingStart','eveningScoreStart','scoreV2Start']){
    if(state[key]===civil&&active!==civil)state[key]=active;
  }
  state.dayBoundaryV1=true;
}
saveAll();
const escape=s=>esc(s);
const supplementMeta={
 'Vitamin D3':{icon:'☀️',qty:'1 tablet',score:3},
 'Omega-3':{icon:'🐟',qty:'1 capsule',score:3},
 'Huel + creatine':{icon:'🥛',qty:'1 serving · 6g creatine',score:5},
 'Magnesium':{icon:'🌙',qty:'200 mg',score:4}
};
const ICON={stretch:'🧘',strength:'🏋️',creatine:'🥛',vitd:'☀️',omega:'🐟',magnesium:'🌙',water:'💧',heart:'♥',clock:'◷',pace:'⌁',rpe:'◉'};
const h=s=>`<span aria-hidden="true">${s}</span>`;
function iconFor(name){const x=String(name).toLowerCase();if(x.includes('couch')||x.includes('pigeon')||x.includes('lunge')||x.includes('squat')||x.includes('hip bridge'))return '🧘';if(x.includes('press'))return '🏋️';if(x.includes('row'))return '↔';if(x.includes('hinge'))return '↘';if(x.includes('pullover'))return '↗';if(x.includes('push'))return '⬇';if(x.includes('roller'))return '◎';if(x.includes('halo'))return '◌';if(x.includes('glute bridge'))return '⬆';return '●'}
function instructionsFor(name){const x=String(name).toLowerCase();if(x.includes('couch'))return 'Kneel beside support, place the rear foot up, keep ribs stacked and gently bring hips forward.';if(x.includes('pigeon'))return 'Set front shin comfortably across the body, extend the other leg behind and keep hips level.';if(x.includes('runner'))return 'Use a low lunge, brace gently and rotate the chest toward the front leg without forcing range.';if(x.includes('squat hold'))return 'Sit between the hips with heels grounded, chest tall and knees tracking over toes.';if(x.includes('hip bridges'))return 'Lie on your back, feet planted; brace and lift hips until shoulders, hips and knees align.';if(x.includes('glute bridge'))return 'Lie back with feet planted and load across hips; squeeze glutes to lift without arching the back.';if(x.includes('row'))return 'Brace one hand on the floor or thigh; pull the bell toward the hip, keeping shoulder away from ear.';if(x.includes('shoulder press')||x.includes('half-kneeling press'))return 'Kneel tall, brace ribs over pelvis and press the bell overhead without leaning back.';if(x.includes('hinge'))return 'Push hips back with a soft knee bend; keep spine long and bell close, then stand by driving hips forward.';if(x.includes('pullover'))return 'Lie or kneel tall, hold the bell securely and move it behind the head only within comfortable shoulder range.';if(x.includes('push-up'))return 'Keep a straight line from head to hips; lower chest under control and press the floor away.';if(x.includes('halo'))return 'Hold the bell by its horns and circle it slowly around the head while keeping ribs down.';if(x.includes('floor press'))return 'Lie on the floor, keep wrists stacked and elbows around 45 degrees; press bells above the chest.';if(x.includes('ab roller'))return 'Kneel, brace and roll forward only as far as you can keep the lower back controlled; return with abs.';return 'Move slowly, keep a steady breath and stay within a comfortable range.'}
function stretchArt(name){
  const x=String(name).toLowerCase();
  const pose=x.includes('couch stretch')?'couch':x.includes('hip bridges')?'bridge':x.includes('pigeon')?'pigeon':x.includes('runner')&&x.includes('lunge')?'lunge':x.includes('squat hold')?'squat':null;
  if(!pose)return '';
  return `<img class="stretch-illustration ${x.includes('right')?'mirror':''}" src="assets/stretches/${pose}.webp" alt="Illustrated position for ${escape(name)}">`;
}
function demoSvg(name){const art=stretchArt(name);if(art)return art;const x=String(name).toLowerCase();let pose='stand';if(x.includes('couch'))pose='couch';else if(x.includes('pigeon'))pose='pigeon';else if(x.includes('lunge'))pose='lunge';else if(x.includes('squat'))pose='squat';else if(x.includes('bridge'))pose='bridge';else if(x.includes('row'))pose='row';else if(x.includes('press'))pose='press';else if(x.includes('hinge'))pose='hinge';else if(x.includes('pullover'))pose='pullover';else if(x.includes('push'))pose='pushup';else if(x.includes('halo'))pose='halo';else if(x.includes('roller'))pose='roller';
const common='<rect x="7" y="7" width="126" height="74" rx="14" fill="#17211b"/><path d="M19 69h100" stroke="#52665a" stroke-width="3" stroke-linecap="round"/>';
const figures={
 couch:'<path d="M103 32v37M103 35h17" stroke="#60a5fa" stroke-width="5" stroke-linecap="round"/><circle cx="53" cy="34" r="7" fill="#65dba1"/><path d="M53 42v17l17 5 12-7M53 57l-9 11m26-5 4 7m8-17 7 15" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/>',
 pigeon:'<circle cx="62" cy="27" r="7" fill="#65dba1"/><path d="M62 35v17m0 0-25 8 16 8m9-16 20 4 17 11m-42-15 13 16" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/>',
 lunge:'<circle cx="62" cy="21" r="7" fill="#65dba1"/><path d="M62 29v23m0 0-27 3-13 12m40-15 25 4 17 10m-42-14 11 16" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M60 39l21-10m-21 10-15-8" stroke="#60a5fa" stroke-width="4" stroke-linecap="round"/>',
 squat:'<circle cx="61" cy="20" r="7" fill="#65dba1"/><path d="M61 28l-8 18 17 8m-17-8-18 9-5 13m23-14 13 10 15-1m-28-27 14 4 13 11" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/>',
 bridge:'<circle cx="40" cy="57" r="6" fill="#65dba1"/><path d="M46 57l24-16 20 2 19 16m-43-18 13 20m-43-4h-9" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/>',
 row:'<circle cx="57" cy="22" r="7" fill="#65dba1"/><path d="M57 30l-9 20 25 7m-25-7-21 3m21 4-8 13m33-13 12 14" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M84 42v14m-5-10h10" stroke="#e3b65d" stroke-width="4" stroke-linecap="round"/>',
 press:'<circle cx="59" cy="43" r="7" fill="#65dba1"/><path d="M59 51v16m0-9-13 5m13-5 14 5M59 48l-9-17m9 17 13-23" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M72 14v11m-5-8h10" stroke="#e3b65d" stroke-width="4" stroke-linecap="round"/>',
 hinge:'<circle cx="70" cy="25" r="7" fill="#65dba1"/><path d="M65 33l-18 17 16 8m-16-8-10 17m26-9 13 15m-29-23 23-3" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M42 50v11m-5-8h10" stroke="#e3b65d" stroke-width="4"/>',
 pullover:'<circle cx="39" cy="52" r="6" fill="#65dba1"/><path d="M45 52h27m-17 0-12 16m29-16 16 13m-30-13-4-17 14-14m-14 14 19-8" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M88 15v10m-5-7h10" stroke="#e3b65d" stroke-width="4"/>',
 pushup:'<circle cx="34" cy="40" r="6" fill="#65dba1"/><path d="M40 43l35 4 22-9m-49 7-10 17m31-15 9 17m16-26 13 13" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/>',
 halo:'<circle cx="62" cy="38" r="7" fill="#65dba1"/><path d="M62 46v20m0-13-16 10m16-10 14 10m-13-18-13-14m13 14 14-16" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M63 10a24 24 0 0 1 24 20" stroke="#e3b65d" stroke-width="4" fill="none" stroke-dasharray="4 4"/>',
 roller:'<circle cx="28" cy="41" r="6" fill="#65dba1"/><path d="M34 44l31 6 28-13m-48 11-8 17m29-15 9 16m19-29 13 9" stroke="#65dba1" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="104" cy="58" r="7" fill="none" stroke="#60a5fa" stroke-width="4"/>'
};return `<svg class="exercise-demo" viewBox="0 0 140 88" role="img" aria-label="Illustration: ${escape(name)}">${common}${figures[pose]}</svg>`}
function exerciseCard(e){return `<details class="exercise"><summary><span class="exercise-icon">${iconFor(e[0])}</span><span><b>${escape(e[0])}</b><small>${escape(e[1])} · ${e[2]} reps</small></span><span class="chev">⌄</span></summary><div class="exercise-body">${demoSvg(e[0])}<p>${instructionsFor(e[0])}</p></div></details>`}
function previousWorkout(i){const logs=state.logs.filter(x=>x.workout===i);if(!logs.length)return '<p class="muted">No previous session recorded yet.</p>';const prev=logs[logs.length-1],same=logs.filter(x=>x.config&&JSON.stringify(x.config)===JSON.stringify(workouts[i]));if(same.length){const x=same[same.length-1],pb=Math.max(...same.map(y=>y.reps||0));return `<p class="previous">Last equivalent: ${escape(x.date)} · ${x.rounds||0} rounds · ${x.reps||0} reps · PB ${pb} reps</p>`}const setup=prev.config?prev.config.map(x=>escape(x[1])).join(', '):'legacy setup not captured';return `<p class="previous">Last recorded: ${escape(prev.date)} · ${prev.rounds||0} rounds · ${prev.reps||0} reps <small>(${setup}; not comparable with current setup)</small></p>`}
function category(name,icon,value,max,colour,missing=false){const pct=missing?0:Math.max(0,Math.min(100,max>0?value/max*100:0));return `<div class="score-row"><div class="score-label"><span class="score-art">${window.dfArt(name)}</span><span>${name}</span><b>${missing?'Unavailable':`${value.toFixed(1)} / ${max}`}</b></div>${missing?'<div class="data-missing">No record for this category</div>':`<div class="score-track ${colour}"><i style="width:${pct}%"></i></div>`}</div>`}
function ratioFraction(value,target){if(value==null||!Number.isFinite(Number(value)))return null;return Math.max(0,Math.min(1,Number(value)/target))}
function waterFor(dateStr){return state.waterEntries.filter(x=>x.date===dateStr).reduce((a,x)=>a+(Number(x.ml)||0),0)}
function addWater(ml){const n=Number(ml);if(!Number.isFinite(n)||n<1||n>5000)return;state.waterEntries.push({id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,date:dayKey(),ml:Math.round(n),at:Date.now()});saveAll();window.show('Today')}
function removeWater(id){state.waterEntries=state.waterEntries.filter(x=>x.id!==id);saveAll();window.show('Today')}
function undoWater(){const today=dayKey(),last=state.waterEntries.filter(x=>x.date===today).sort((a,b)=>b.at-a.at)[0];if(last)removeWater(last.id)}
function hydrationFor(dateStr){const water=waterFor(dateStr);return {water,total:water}}
function waterCard(dateStr=dayKey()){const entries=state.waterEntries.filter(x=>x.date===dateStr).sort((a,b)=>a.at-b.at),hdata=hydrationFor(dateStr),water=hdata.water,total=hdata.total,target=3000,shown=total;return `<section class="report-card water-log"><div class="row-between"><div class="water-title"><span class="water-art">${window.dfArt('water')}</span><div><span class="section-kicker">HYDRATION</span><h2>Hydration · ${total.toLocaleString('en-GB')} ml</h2></div></div><b>${Math.min(100,Math.round(total/target*100))}%</b></div><p>App-recorded plain water: ${water.toLocaleString('en-GB')} ml</p><div class="water-drops">${Array.from({length:6},(_,i)=>{const fill=Math.max(0,Math.min(100,(shown-i*500)/500*100));return `<span class="water-drop" style="--fill:${fill}%" aria-label="${Math.max(0,Math.min(500,shown-i*500))} ml of ${i+1} x 500 ml">💧</span>`}).join('')}</div><small>Daily target 3,000 ml · ${Math.max(0,target-total).toLocaleString('en-GB')} ml remaining</small><div class="water-buttons"><button onclick="window.addWater(250)">+250 ml</button><button onclick="window.addWater(500)">+500 ml</button><button onclick="window.addWater(568)">+Pint</button></div><form class="water-custom" onsubmit="event.preventDefault();window.addWater(this.elements.ml.value);this.reset()"><label>Custom ml <input name="ml" type="number" min="1" max="5000" step="1" required></label><button class="primary">Add</button><button type="button" onclick="window.undoWater()" ${entries.length?'':'disabled'}>Undo</button></form><details><summary>Water history · ${entries.length} entries</summary>${entries.length?entries.slice().reverse().map(x=>`<div class="score-history-row"><span>${new Date(x.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</span><b>${x.ml} ml</b><button class="icon-btn" aria-label="Delete ${x.ml} ml entry" onclick="window.removeWater('${escape(x.id)}')">×</button></div>`).join(''):'<p>No water entries for this day.</p>'}</details></section>`}
function calcScore(dateStr){
  if(!state.scoreV2Start||dateStr<state.scoreV2Start)return legacyScore(dateStr);
  const saved=state.days[dateStr],checks=saved?.checks||{},training=saved?.training||{};
  const logs=state.logs.some(x=>x.date===dateStr),water=waterFor(dateStr);
  if(!saved&&!logs&&!state.waterEntries.some(x=>x.date===dateStr))
    return {date:dateStr,score:null,earned:0,possible:0,provisional:true,missing:['No daily record'],restDay:false,rows:[],version:2};
  const rows=[],missing=[];let earned=0,possible=0;
  function add(name,icon,points,fraction,colour){
    if(fraction==null){missing.push(name);rows.push({name,icon,points,earned:null,colour,missing:true});return}
    const value=points*Math.max(0,Math.min(1,fraction));
    possible+=points;earned+=value;rows.push({name,icon,points,earned:value,colour});
  }
  add('Stretching','🧘',20,saved?(saved.stretch?1:Math.max(0,Math.min(1,Number(saved.stretchFraction)||0))):null,'mint');
  const trainingCount=['swings','kettlebell','tRaises','birdDogs','towelPasses','legsWall'].filter(key=>training[key]).length;
  add('Strength & mobility','🏋️',20,saved?Math.min(4,trainingCount)/4:null,'mint');
  for(const key of state.habits){
    const icon=({'Vitamin D3':'☀️','Omega-3':'🐟','Huel + creatine':'🥛','Magnesium':'🌙'})[key]||'✓';
    add(key,icon,5,saved?(checks[key]?1:0):null,'mint');
  }
  add('Moisturising','🧴',5,saved?(saved.evening?.moisturising?1:0):null,'mint');
  add('Brushing teeth','🪥',5,saved?(saved.evening?.teeth?1:0):null,'mint');
  add('Hydration','💧',10,water>=3000?1:0,'blue');
  return {date:dateStr,score:possible?Math.round(earned/possible*100):null,earned,possible,provisional:missing.length>0,missing,restDay:false,rows,trainingCount,version:2};
}
function legacyScore(dateStr){
  const saved=state.days[dateStr],checks=saved?.checks||{},training=saved?.training||{};
  const logs=state.logs.filter(x=>x.date===dateStr),water=waterFor(dateStr);
  if(!saved&&!logs.length&&!state.waterEntries.some(x=>x.date===dateStr))
    return {date:dateStr,score:null,earned:0,possible:0,provisional:true,missing:['No daily record'],restDay:false,rows:[]};
  let possible=0,earned=0,missing=[],rows=[];
  function add(name,icon,points,fraction,colour){
    if(fraction==null){missing.push(name);rows.push({name,icon,points,earned:null,colour,missing:true});return}
    possible+=points;const p=points*Math.max(0,Math.min(1,fraction));earned+=p;
    rows.push({name,icon,points,earned:p,colour});
  }
  add('Stretching','🧘',20,saved?(saved.stretch?1:Math.max(0,Math.min(1,Number(saved.stretchFraction)||0))):null,'mint');
  const legacy=dateStr<state.trainingStart;
  const rest=legacy&&(state.scoreConfig.restDays||[]).includes(weekdays[(parseDate(dateStr)||new Date()).getDay()]);
  if(legacy){
    if(!rest)add('Kettlebell workout','🏋️',20,logs.length?1:saved?0:null,'mint');
  }else{
    add('50 kettlebell swings','🏋️',10,saved?(training.swings?1:0):null,'mint');
    add('5-minute kettlebell workout','⏱️',10,saved?(training.kettlebell?1:0):null,'mint');
  }
  for(const [key,icon,points] of [['Vitamin D3','☀️',3],['Omega-3','🐟',3],['Magnesium','🌙',4],['Huel + creatine','🥛',5]]){
    if(state.habits.includes(key))add(key,icon,points,saved?(checks[key]?1:0):null,'mint');
  }
  add('Hydration','💧',10,ratioFraction(water,3000),'blue');
  if(dateStr>=state.eveningScoreStart){
    add('Moisturising','🧴',5,saved?(saved.evening?.moisturising?1:0):null,'mint');
    add('Brushing teeth','🪥',5,saved?(saved.evening?.teeth?1:0):null,'mint');
  }
  return {date:dateStr,score:possible?Math.round(earned/possible*100):null,earned,possible,provisional:missing.length>0,missing,restDay:rest,rows};
}
function scoreCard(dateStr){
  const q=calcScore(dateStr),val=q.version===2&&q.score!=null?Number(q.earned.toFixed(1)):q.score==null?'—':q.score;
  const denominator=q.version===2?(q.possible||'—'):100;
  const note=q.version===2
    ? `Stretching earns up to 20 points. Strength and mobility earns 5 points per activity, capped at 20 (${Math.min(q.trainingCount||0,4)} of 4). Each supplement, moisturising and brushing teeth earns 5. Hydration earns 10 only when you reach 3,000 ml.`
    : 'This date uses the previous scoring rules.';
  return `<section class="score-card"><div class="score-head"><div><h2>Daily score</h2><small>${q.provisional?'Provisional score':q.score==null?'No score yet':q.score+'% of available points'}</small></div><div class="score-wheel" style="--score:${q.score||0}"><b>${val}</b><small>/${denominator}</small></div></div><details class="score-breakdown"><summary>Score breakdown</summary>${q.rows.map(r=>category(r.name,r.icon,r.earned??0,r.points,r.colour,r.missing)).join('')}<p class="formula-note">${note} Historical scores retain their original rules.</p></details></section>`;
}
const trainingItems=[
  ['swings','50 kettlebell swings','50 reps','swings'],
  ['kettlebell','Kettlebell workout','5 minutes','workout'],
  ['tRaises','T-raises','100 reps','tRaise'],
  ['birdDogs','Bird dogs','100 reps','birdDog'],
  ['towelPasses','Towel passes','100 reps','towelPass'],
  ['legsWall','Legs against the wall','5 minutes','legsWall']
];
function trainingTiles(){
  const training=day().training||{},doneCount=trainingItems.filter(([key])=>training[key]).length;
  return `<section class="essentials-section"><div class="row-between"><div><span class="section-kicker">DAILY TRAINING</span><h2>Strength & mobility</h2></div><b>${doneCount}/${trainingItems.length}</b></div><div class="tile-grid training-grid">${trainingItems.map(([key,label,detail,art])=>{
    const done=!!training[key];
    return `<button class="essential-tile ${done?'taken':''}" aria-pressed="${done}" onclick="window.toggleTraining('${key}')"><span class="tile-icon">${window.dfArt(art)}</span><span class="tile-copy"><b>${label}</b><small>${detail}</small><em>${done?'Completed':'Mark complete'}</em></span><span class="tile-check">${done?'✓':'+'}</span></button>`;
  }).join('')}</div></section>`;
}
window.toggleTraining=key=>{
  if(!trainingItems.some(([id])=>id===key))return;
  const d=day();d.training=d.training||{};d.training[key]=!d.training[key];saveAll();
  window.show('Today');
};
function eveningRoutine(){
  const evening=day().evening||{},items=[['moisturising','Moisturising','🧴'],['teeth','Brushing teeth','🪥']];
  const complete=items.filter(([key])=>evening[key]).length;
  return `<section class="essentials-section"><div class="row-between"><div><span class="section-kicker">EVENING ROUTINE</span><h2>Evening routine</h2></div><b>${complete}/${items.length}</b></div><div class="tile-grid">${items.map(([key,label,icon])=>{
    const done=!!evening[key];
    return `<button class="essential-tile ${done?'taken':''}" aria-pressed="${done}" onclick="window.toggleEvening('${key}')"><span class="tile-icon">${window.dfArt(key)}</span><span class="tile-copy"><b>${label}</b><em>${done?'Completed':'Mark complete'}</em></span><span class="tile-check">${done?'✓':'+'}</span></button>`;
  }).join('')}</div><div class="score-track mint"><i style="width:${complete/items.length*100}%"></i></div></section>`;
}
window.toggleEvening=key=>{
  if(!['moisturising','teeth'].includes(key))return;
  const d=day();d.evening=d.evening||{};d.evening[key]=!d.evening[key];saveAll();
  window.show(document.querySelector('#heading').textContent==='Habits'?'Workouts':'Today');
};
function dailyEssentials(){const d=day(),checks=d.checks||{},n=state.habits.filter(x=>checks[x]).length,total=state.habits.length;const tiles=state.habits.map((key,i)=>{const m=supplementMeta[key]||{icon:'✓',qty:'Daily habit',score:0},done=!!checks[key];return `<button class="essential-tile ${done?'taken':''}" aria-pressed="${done}" onclick="check(${i},${!done})"><span class="tile-icon">${window.dfArt(key)}</span><span class="tile-copy"><b>${escape(key)}</b><small>${escape(m.qty)}</small><em>${done?'Taken':'Mark as taken'}</em></span><span class="tile-check">${done?'✓':'+'}</span></button>`}).join('');return `<section class="essentials-section"><div class="row-between"><div><span class="section-kicker">DAILY ESSENTIALS</span><h2>Supplements & habits</h2></div><b>${n}/${total}</b></div><div class="tile-grid">${tiles}</div><div class="score-track mint"><i style="width:${total?n/total*100:0}%"></i></div></section>`}
function routineCard(title,kind,icon,detail,points,onclick,completed){return `<section class="routine-card enhanced"><div class="routine-art">${title==='Stretching'?'<img class="routine-stretch-thumb" src="assets/stretches/couch.webp" alt="Couch stretch illustration">':window.dfArt(title)}</div><div class="routine-copy"><span class="section-kicker">${kind}</span><h2>${title}</h2><p>${detail}</p><small>${points} score points${completed?' · Completed':''}</small></div><button class="play-circle" onclick="${onclick}" aria-label="Start ${title}">▶</button></section>`}
function mainToday(){
  const d=day(),now=parseDate(dayKey())||new Date();
  const notice=window.lastStretchSummary;window.lastStretchSummary='';
  main.innerHTML=`${notice?'<section role="status">'+escape(notice)+'</section>':''}<section class="hero-date"><div><p>${now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div></section>${scoreCard(dayKey())}${dailyEssentials()}${routineCard('Stretching','10 min 40 sec','🧘',d.stretchFraction>0&&!d.stretch?'Partial session saved':'Daily mobility routine',20,'startStretch()',d.stretch)}${trainingTiles()}${eveningRoutine()}${waterCard()}`;
}
function historyDates(){
  const keys=new Set(Object.keys(state.days||{}));
  for(const l of state.logs||[])if(l.date)keys.add(l.date);
  for(const w of state.waterEntries||[])if(w.date)keys.add(w.date);
  return [...keys].filter(k=>parseDate(k)).sort();
}
function renderWeekChart(){
  const end=parseDate(dayKey())||new Date(),start=new Date(end);start.setDate(end.getDate()-6);
  const bars=[];
  for(let i=0;i<7;i++){
    const d=new Date(start);d.setDate(start.getDate()+i);
    const key=dayKey(d),record=state.days[key],training=record?.training||{};
    const values=[!!record?.stretch,!!training.swings,!!training.kettlebell];
    bars.push(`<div class="bar-col" aria-label="${escape(key)}: stretching ${values[0]?'complete':'not recorded'}, swings ${values[1]?'complete':'not recorded'}, five-minute workout ${values[2]?'complete':'not recorded'}"><div class="week-bars">${values.map((v,j)=>`<i class="bar ${j===0?'mint':j===1?'blue-bar':'gold-bar'}" style="height:${v?100:3}%"></i>`).join('')}</div><small>${d.toLocaleDateString('en-GB',{weekday:'short'})}</small></div>`);
  }
  return `<section class="report-card"><div class="row-between"><h2>Routine consistency · last 7 days</h2></div><small>Stretching · Swings · 5-minute workout</small><div class="chart-bars week-chart">${bars.join('')}</div></section>`;
}
function periodHydration(start,end){const dates=new Set((state.waterEntries||[]).map(x=>x.date)),days=[...dates].filter(k=>{const d=parseDate(k);return d&&d>=start&&d<=end}),water=days.reduce((a,k)=>a+waterFor(k),0);return `<section class="report-card"><h2>Hydration · period totals</h2><p>App-recorded plain water: ${water.toLocaleString('en-GB')} ml</p><small>${days.length} days with app water entries in this period.</small></section>`}
function rollingWeeksCard(){
  const today=parseDate(dayKey()),keys=historyDates().filter(k=>{
    const d=state.days[k];
    return !!(d?.stretch||d?.stretchFraction>0||Object.values(d?.checks||{}).some(Boolean)||Object.values(d?.training||{}).some(Boolean)||Object.values(d?.evening||{}).some(Boolean)||state.logs.some(x=>x.date===k)||state.waterEntries.some(x=>x.date===k));
  }),weeks=[];
  for(let i=3;i>=0;i--){
    const end=new Date(today);end.setDate(today.getDate()-7*i);
    const start=new Date(end);start.setDate(end.getDate()-6);
    const first=dayKey(start),last=dayKey(end),dates=keys.filter(k=>k>=first&&k<=last);
    const scores=dates.map(k=>calcScore(k)).filter(q=>q.score!=null);
    const average=scores.length?Math.round(scores.reduce((a,q)=>a+q.score,0)/scores.length):null;
    const records=dates.map(k=>state.days[k]).filter(Boolean);
    const count=fn=>records.filter(fn).length;
    weeks.push({start,end,average,days:dates.length,stretch:count(d=>d.stretch||d.stretchFraction>0),swings:count(d=>d.training?.swings),workout:count(d=>d.training?.kettlebell),tRaises:count(d=>d.training?.tRaises),birdDogs:count(d=>d.training?.birdDogs),towelPasses:count(d=>d.training?.towelPasses),legsWall:count(d=>d.training?.legsWall),evening:count(d=>d.evening?.moisturising&&d.evening?.teeth),water:dates.reduce((a,k)=>a+waterFor(k),0)});
  }
  const label=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  return `<section class="report-card rolling-report"><span class="section-kicker">LAST FOUR ROLLING WEEKS</span><h2>Score progression</h2><p class="muted">Four consecutive 7-day periods ending today. Averages use days with logged activity only and show the percentage of available points.</p>
  <div class="rolling-chart">${weeks.map((w,i)=>`<div class="rolling-column"><div class="rolling-track">${w.average==null?'<span class="rolling-empty">—</span>':`<div class="rolling-bar" style="height:${w.average}%"><b>${w.average}</b></div>`}</div><b>${i===3?'Latest':'Week '+(i+1)}</b><small>${label(w.start)}–${label(w.end)}</small></div>`).join('')}</div>
  <div class="rolling-details">${weeks.slice().reverse().map((w,i)=>`<details ${i===0?'open':''}><summary><span>${label(w.start)} – ${label(w.end)}</span><b>${w.average==null?'No score':w.average+'%'}</b></summary><p class="muted">${w.days} of 7 days with activity</p><div class="rolling-stats">${[['Stretching',w.stretch],['50 swings',w.swings],['5-minute workout',w.workout],['100 T-raises',w.tRaises],['100 bird dogs',w.birdDogs],['100 towel passes',w.towelPasses],['Legs against the wall',w.legsWall],['Evening routine',w.evening]].map(([name,n])=>`<div><span>${name}</span><b>${w.days?n+' days':'Unavailable'}</b></div>`).join('')}<div><span>Water logged</span><b>${w.days?w.water.toLocaleString('en-GB')+' ml':'Unavailable'}</b></div></div></details>`).join('')}</div></section>`;
}
function renderProgress(){const selected=document.querySelector('#period')?.value||'week';const now=parseDate(selectedReportDate)||new Date(),start=new Date(now),end=new Date(now);if(selected==='week'){const monday=(now.getDay()+6)%7;start.setDate(now.getDate()-monday);end.setDate(start.getDate()+6)}else if(selected==='rolling'){start.setDate(now.getDate()-27)}else{start.setFullYear(2000,0,1);end.setFullYear(2099,11,31)}const dates=historyDates().filter(k=>{const d=parseDate(k);return d>=start&&d<=end}),scores=dates.map(k=>calcScore(k)).filter(x=>x.score!=null),avg=scores.length?Math.round(scores.reduce((a,x)=>a+x.score,0)/scores.length):null,logs=state.logs.filter(x=>{const d=parseDate(x.date);return d&&d>=start&&d<=end});const byDay=dates.map(k=>state.days[k]).filter(Boolean),supps=state.habits.map(h=>{const total=byDay.length,done=byDay.filter(d=>d.checks?.[h]).length;return `<p>${supplementMeta[h]?.icon||'✓'} ${escape(h)} <b>${total?Math.round(done/total*100)+'%':'Unavailable'}</b> <small>${done}/${total} tracked days</small></p>`}).join('');const stretchDays=byDay.filter(d=>d.stretch).length,mins=stretchDays*10+Math.round(stretchDays*40/60),strength=logs.length+byDay.filter(d=>d.training?.kettlebell).length,strMin=logs.length*15+byDay.filter(d=>d.training?.kettlebell).length*5;const historicalScore=historyDates().map(k=>calcScore(k)).filter(x=>x.score!=null),chart=historicalScore.slice(-14).map(s=>`<div class="mini-bar-wrap" title="${escape(s.date)} · ${s.score}/100"><div class="mini-bar" style="height:${Math.max(5,s.score)}%">${s.score}</div><small>${escape(s.date.slice(5))}</small></div>`).join('');const coverage=scores.length;const span=Math.max(1,Math.round((end-start)/86400000)+1),prevEnd=new Date(start);prevEnd.setDate(prevEnd.getDate()-1);const prevStart=new Date(prevEnd);prevStart.setDate(prevEnd.getDate()-span+1);const prev=historyDates().filter(k=>{const d=parseDate(k);return d>=prevStart&&d<=prevEnd}).map(k=>calcScore(k)).filter(x=>x.score!=null);const prevAvg=prev.length?Math.round(prev.reduce((a,x)=>a+x.score,0)/prev.length):null;const change=avg!=null&&prevAvg!=null?`${avg-prevAvg>=0?'+':''}${avg-prevAvg} pts`:'Not enough prior data';
main.innerHTML=`${rollingWeeksCard()}<section class="report-card"><div class="row-between"><div><span class="section-kicker">PROGRESS REPORT</span><h2>Consistency & performance</h2></div><select id="period" onchange="window.renderProgress()"><option value="week" ${selected==='week'?'selected':''}>This week</option><option value="rolling" ${selected==='rolling'?'selected':''}>Last 28 days</option><option value="all" ${selected==='all'?'selected':''}>All time</option></select><input type="date" aria-label="Choose report date" value="${selectedReportDate}" onchange="window.setPeriodDate(this.value)"></div><p>${start.toLocaleDateString('en-GB')} – ${end.toLocaleDateString('en-GB')} · ${change} vs previous period</p><div class="report-kpis"><div><b>${avg==null?'—':avg}</b><small>Average score</small></div><div><b>${logs.length}</b><small>Strength sessions · ${strMin} min</small></div><div><b>${byDay.filter(d=>d.stretch).length}</b><small>Stretching days</small></div></div><p class="coverage">Score coverage: ${coverage} tracked days${scores.some(x=>x.provisional)?' · some scores provisional':''}</p></section>${periodHydration(start,end)}<section class="report-card"><h2>Score trend</h2><div class="mini-chart">${chart||'<p>No saved score history yet.</p>'}</div></section><section class="report-card"><h2>Supplement adherence</h2>${supps||'<p>No supplements configured.</p>'}</section><section class="report-card"><h2>Routine consistency</h2><div class="report-kpis"><div><b>${byDay.filter(d=>d.evening?.moisturising).length}</b><small>Moisturising days</small></div><div><b>${byDay.filter(d=>d.evening?.teeth).length}</b><small>Teeth brushing days</small></div><div><b>${byDay.filter(d=>d.training?.swings).length}</b><small>50-swing days</small></div><div><b>${byDay.filter(d=>d.training?.kettlebell).length}</b><small>5-minute workout days</small></div><div><b>${byDay.filter(d=>d.training?.tRaises).length}</b><small>T-raise days</small></div><div><b>${byDay.filter(d=>d.training?.birdDogs).length}</b><small>Bird dog days</small></div><div><b>${byDay.filter(d=>d.training?.towelPasses).length}</b><small>Towel pass days</small></div><div><b>${byDay.filter(d=>d.training?.legsWall).length}</b><small>Legs against wall days</small></div><div><b>${stretchDays}</b><small>Stretch days · ${mins} min</small></div><div><b>${strength}</b><small>Strength days · ${strMin} min</small></div><div><b>${(state.scoreConfig.restDays||[]).length}</b><small>Scheduled rest days/week</small></div></div><details><summary>Daily routine record</summary>${dates.map(k=>{const d=state.days[k],rest=(state.scoreConfig.restDays||[]).includes(weekdays[(parseDate(k)||new Date()).getDay()]),st=logs.some(x=>x.date===k)?'✓':rest?'Rest day':'—';return `<p>${escape(k)} · ${d?'Stretch '+(d.stretch?'✓':'—')+' · Swings '+(d.training?.swings?'✓':'—')+' · 5 min '+(d.training?.kettlebell?'✓':'—')+' · T-raises '+(d.training?.tRaises?'✓':'—')+' · Bird dogs '+(d.training?.birdDogs?'✓':'—')+' · Towel passes '+(d.training?.towelPasses?'✓':'—')+' · Legs against wall '+(d.training?.legsWall?'✓':'—')+' · Previous strength '+st:'Routine tracking unavailable'}</p>`}).join('')}}</details></section><section class="report-card"><h2>Workout progression</h2>${workouts.map((w,i)=>{const inPeriod=state.logs.filter(x=>x.workout===i&&parseDate(x.date)>=start&&parseDate(x.date)<=end),all=state.logs.filter(x=>x.workout===i),comparable=all.filter(x=>x.config&&JSON.stringify(x.config)===JSON.stringify(w)),pb=comparable.length?Math.max(...comparable.map(x=>x.reps||0)):null,trend=comparable.slice(-8),max=Math.max(1,...trend.map(x=>x.reps||0));const chart=trend.length?'<div class="chart-bars">'+trend.map(x=>'<div class="bar-col"><div class="bar" title="'+escape(x.date)+' · '+x.reps+' reps" style="height:'+Math.max(4,x.reps/max*100)+'%"></div><small>'+escape(x.date.slice(5))+'</small></div>').join('')+'</div>':'<p>No comparable configuration chart yet. New sessions save a configuration snapshot.</p>';return `<details><summary>Workout ${letter(i)} · ${all.length} sessions · PB ${pb==null?'Unavailable':pb+' reps'}</summary><p>Current setup: ${w.map(e=>escape(e[1])).join(', ')}</p>${chart}<p>${inPeriod.length} session(s) in selected period.</p>${all.slice().reverse().map(x=>`<div class="score-history-row"><span>${escape(x.date)} · ${x.rounds||0} rounds + ${x.extra?.reduce((a,b)=>a+b,0)||0} extra${x.config?'':' · legacy setup unknown'}</span><b>${x.reps||0} reps</b></div>`).join('')||'<p>No saved sessions.</p>'}</details>`}).join('')}</section>`}
window.addWater=addWater;window.removeWater=removeWater;window.undoWater=undoWater;window.renderProgress=renderProgress;window.setPeriodDate=v=>{if(parseDate(v)){selectedReportDate=v;renderProgress()}};
function renderSettings(){baseShowBase.call(window,'Settings')}
function renderToday(){mainToday()}
function enhancedShowBase(v){
  if(timer&&v!=='Session'&&!confirm('Leave this session? Unsaved progress will be lost.'))return;
  if(timer&&v!=='Session'){clearInterval(timer.id);timer=null;releaseAwake();if('speechSynthesis'in window)speechSynthesis.cancel()}
  document.querySelector('#heading').textContent=v==='Workouts'?'Habits':v;
  if(v==='Today')renderToday();
  else if(v==='Workouts'){
    const d=day();
    main.innerHTML=`<section class="train-intro"><span class="section-kicker">TODAY’S HABITS</span><h2>Daily habits</h2><p>Stretching and kettlebell check-ins</p></section>${routineCard('Daily stretching','MOBILITY · 10:40','🧘',stretch.length+' guided positions',20,'startStretch()',d.stretch)}${trainingTiles()}${eveningRoutine()}`;
  }else if(v==='Progress'){
    main.innerHTML=`<section class="progress-hero"><span class="section-kicker">YOUR HEALTH JOURNEY</span><h2>Progress</h2><p>Training and consistency</p></section>${renderWeekChart()}<section class="report-card"><h2>Period reports</h2><div class="row-between"><label for="period">Period</label><select id="period" onchange="window.renderProgress()"><option value="week">This week</option><option value="rolling">Last 28 days</option><option value="all">All time</option></select></div></section><div id="period-report"></div><section class="report-card"><details><summary>Score history · ${historyDates().length} days</summary>${historyDates().slice().reverse().map(k=>{const q=calcScore(k);return `<p>${escape(k)} · ${q.score==null?'Provisional':q.score+'%'+(q.provisional?' · provisional':'')}</p>`}).join('')}</details></section>`;
    renderProgress();
  }else if(v==='Settings')renderSettings();
  else baseShowBase.call(window,v);
}
window.showBase=enhancedShowBase;
window.addWater=addWater;window.removeWater=removeWater;window.undoWater=undoWater;window.renderProgress=renderProgress;window.setPeriodDate=v=>{if(parseDate(v)){selectedReportDate=v;renderProgress()}};
window.showBase=enhancedShowBase;
window.guide=(name,detail)=>`<details class="exercise"><summary><span class="exercise-icon">${iconFor(name)}</span><span><b>${escape(name)}</b><small>${escape(detail)}</small></span><span class="chev">⌄</span></summary><div class="exercise-body">${demoSvg(name)}<p>${instructionsFor(name)}</p></div></details>`;
const oldStartWorkout=window.startWorkout;window.startWorkout=function(i){oldStartWorkout(i);appendTimerDemos(workouts[i].map(e=>e[0]))};
const oldStartStretch=window.startStretch;window.startStretch=function(){
  oldStartStretch();
  timer.skipped=new Set();
  const skip=document.createElement('button');skip.type='button';skip.textContent='Skip stretch';
  skip.className='stretch-skip';skip.onclick=skipStretch;
  const move=document.querySelector('#move');if(!move)return;
  const panel=document.createElement('div');panel.id='active-stretch-art';panel.className='active-stretch-art';move.after(panel);panel.after(skip);
  updateStretchArt();
  const guide=document.createElement('details');guide.className='timer-instructions';
  guide.innerHTML=`<summary>All stretch instructions</summary>${stretch.map(e=>`<div class="timer-exercise">${demoSvg(e[0])}<div><b>${escape(e[0])}</b><p>${instructionsFor(e[0])}</p></div></div>`).join('')}`;
  document.querySelector('#main').append(guide);
};
function finishStretch(t){
  const skipped=t.skipped?.size||0,completed=stretch.length-skipped;
  if(completed>0){
    const d=day(),prior=d.stretch?1:Number(d.stretchFraction)||0;
    d.stretchFraction=Math.max(prior,completed/stretch.length);
    d.stretch=d.stretchFraction>=1;saveAll();
  }
  if(skipped)window.lastStretchSummary=completed
    ? `Stretching saved · ${completed} of ${stretch.length} stretches completed, ${skipped} skipped.`
    : 'All stretches skipped. No stretching credit was recorded.';
  window.show('Today');
}
function skipStretch(){
  const t=timer;if(!t||t.w!==null)return;
  t.skipped=t.skipped||new Set();
  t.skipped.add(Math.floor(t.i/2));
  const next=(Math.floor(t.i/2)+1)*2;
  if(next>=t.steps.length){
    clearInterval(t.id);timer=null;releaseAwake();
    if('speechSynthesis' in window)speechSynthesis.cancel();
    finishStretch(t);return;
  }
  t.i=next;t.left=t.steps[next][1];
  if(t.running){t.end=Date.now()+t.left*1000;speak(t.steps[next][0])}
  draw();
}
window.finishStretch=finishStretch;
function updateStretchArt(){
  const panel=document.querySelector('#active-stretch-art');if(!panel||!timer||timer.w!==null)return;
  const name=timer.steps[timer.i][0].replace(/^Get ready: /,'');
  if(panel.dataset.move===name)return;
  panel.dataset.move=name;panel.innerHTML=`${stretchArt(name)}<p>${instructionsFor(name)}</p>`;
}
const oldDraw=window.draw;window.draw=function(){oldDraw();updateStretchArt()};
function appendTimerDemos(names){const main=document.querySelector('#main');const panel=document.createElement('section');panel.className='timer-instructions';panel.innerHTML=`<h2>Movement guide</h2>${names.map(n=>`<div class="timer-exercise">${demoSvg(n)}<div><b>${escape(n)}</b><p>${instructionsFor(n)}</p></div></div>`).join('')}`;main.append(panel)}
const oldRecord=window.record;window.record=function(i){const before=state.logs.length;oldRecord(i);if(state.logs.length>before){const log=state.logs[state.logs.length-1];log.config=workouts[i].map(e=>e.slice());saveAll();window.show('Progress')}};
const oldShow=window.show;window.show=function(v){oldShow(v);if(v==='Progress'&&document.querySelector('#period-report'))window.renderProgress()};
let activeDay=dayKey();
function checkDayRollover(){
  const next=dayKey();if(next===activeDay)return;
  if(selectedReportDate===activeDay)selectedReportDate=next;
  activeDay=next;
  if(!timer&&document.querySelector('#heading')?.textContent==='Today')window.show('Today');
}
setInterval(checkDayRollover,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDayRollover()});
window.dfScore={calculate:calcScore,ratioFraction};
window.show('Today');
})();

