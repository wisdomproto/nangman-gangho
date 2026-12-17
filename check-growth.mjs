// Deterministic, headless progression runs. All items come from the live reward functions.
// node murim/check-growth.mjs [idle levels guide training study summon forge gold xp trials] [--json]
// node murim/check-growth.mjs --arts [--json]
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh,stats,studyOrder,syllabus,deck,reward,gearGrade,huntLevel,openSlots,grades,artGrade} from './progress.js';
import {mainJob,resetPeriods} from './economy.js';
import {fight,grow,trials,followLessons} from './tools/route.mjs';
import {books,isSupport,techniques} from './codex.js';
import {pathRanks} from './masters.js';

globalThis.localStorage={setItem(){}};
let rng;
Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
const seed=Number(process.env.SEED||81);
const modes=['idle','levels','guide','training','study','summon','forge','gold','xp','trials'];
const day=86400000,epoch=Date.parse('2031-01-06T10:00:00+09:00');
let today;
Date.now=()=>epoch+day*today;
const fmt=n=>Math.round(n*10)/10;
const policies=process.argv.slice(2).filter(k=>modes.includes(k));
const campaign=n=>(1+Math.floor(n/10))+'-'+(1+n%10);
function measure(id,boss,level){
  rng=seed;today=0;
  const p=fresh();p.auto=false;p.owned[id]=level*(level+1)/2;
  const g=new Battle(p),camp={};
  g.preview=true;g.mobs=[];g.status.crit=0;g.status.attack=1;
  Object.assign(g.hero,{x:600,y:900});
  const add=(x,y)=>{
    const e=g.spawn({x:600+x,y:900+y},boss?3:0,boss,10);
    e.camp=camp;e.hp=e.max=100000;e.next=Infinity;
    if(boss)e.r=40;
    return e;
  };
  const target=add(120,0);
  if(!boss)for(let i=0;i<15;i++)if(i!==6)add(120+38*(i%5-1),34*(Math.floor(i/5)-1));
  g.cast(id,target);g.cooldown=Infinity;
  for(let i=0;i<480;i++)g.tick(1/120);
  const hit=g.mobs.filter(e=>e.hp<e.max);
  return {targets:hit.length,damage:hit.reduce((n,e)=>n+e.max-e.hp,0)};
}
if(process.argv.includes('--arts')){
  const rows=studyOrder.map(id=>{
    const [rank,level,,,gate]=syllabus[id],cd=techniques[id].cd;
    const solo=measure(id,true,1),pack=measure(id,false,1);
    const up=measure(id,true,4);
    // Existing offline comparisons group the nine school steps by "grade".
    return {id,name:books[id].name,grade:pathRanks[rank],artGrade:grades[artGrade(id)],level,gate,cd,support:isSupport(id),solo:solo.damage,
      upgraded:up.damage,pack:pack.damage,targets:pack.targets,rate:fmt(solo.damage/cd),packRate:fmt(pack.damage/cd)};
  });
  // Check both the public grade and the school step. Support skills trade
  // damage for healing, movement or protection and are measured separately.
  for(const [field,labels] of [['artGrade',grades],['grade',pathRanks]])for(const metric of ['rate','packRate']){
    let last=0;
    for(const rank of labels){
      const attacks=rows.filter(a=>a[field]===rank&&!a.support);
      const mean=attacks.reduce((sum,a)=>sum+a[metric],0)/attacks.length;
      assert.ok(mean>last,rank+' '+metric);last=mean;
    }
  }
  for(const row of rows)if(!row.support)assert.ok(row.upgraded>row.solo,row.name);
  if(process.argv.includes('--json'))console.log(JSON.stringify(rows));else console.table(rows);
  process.exit();
}
function run(label){
  rng=seed;today=0;
  const p=fresh(),log=[],runs=[];
  const keys=label==='trials'?['gold','xp']:['gold','xp'].includes(label)?[label]:[];
  let failures=0;
  while(!p.won){
    if(label==='guide')followLessons(p,runs);
    else grow(p,label);
    const s=stats(p);
    const row={stage:campaign(p.step),day:today+1,lv:p.level,strength:s.strength,attack:fmt(s.attack),max:s.max,
      training:p.training[0],guide:mainJob(p).n-1,arts:p.owned.filter(Boolean).length,slots:deck(p).slice(),
      huntLevel:huntLevel(p),openSlots:openSlots(p),
      grade:p.wear.map(gearGrade).join(''),forge:p.forge.slice(),trials:runs.length};
    rng=seed+p.step*65497+failures*257;
    const result=fight(p);
    log.push({...row,...result});
    if(!result.win){
      if(!keys.length)break;
      if(!keys.some(k=>p.activities.keys[k])){
        if(today>=Number(process.env.DAYS||4)-1)break;
        today++;resetPeriods(p);
      }
      const before=runs.length;
      trials(p,runs,keys);failures++;
      if(before===runs.length)break;
      continue;
    }
    reward(p);
    if(p.step===99)p.won=true;
    else p.step++;
  }
  const clears=log.filter(r=>r.win).length;
  assert.equal(clears,p.won?100:p.step);
  assert.ok(log.every(r=>r.seconds<=30&&r.slots.length===8));
  assert.ok(log.every(r=>r.slots.slice(r.openSlots).every(id=>id===null)));
  assert.ok(runs.filter(r=>r.sweep).length<=(today+1)*4);
  return {label,seed,clears,log,runs};
}
const results=(policies.length?policies:modes).map(run);
if(process.argv.includes('--json'))console.log(JSON.stringify(results));
else for(const {label,log,clears,runs} of results){
  console.log(label,clears,'cleared,',runs.length,'dungeons');
  for(const r of log)if(!r.win||r.stage.endsWith('-10')||process.argv.includes('--all'))
    console.log(r.stage,'day'+r.day,'Lv'+r.lv,'atk'+r.attack,'HP'+r.max,'arts'+r.arts,'gear'+r.grade+'+'+r.forge[0],r.seconds+'s',r.hp+'%',r.reason||'OK',r.win?'':r.remainingBoss??r.left);
}
