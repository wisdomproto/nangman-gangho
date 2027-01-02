// Stress the guide state machine independently of combat difficulty and item drop rates.
import assert from 'node:assert/strict';
import {fresh,levelUp,learn,enhance,train,draw,save,restore,reward,trainingMax,forgeMax,spare,advanceGrowth,investGrowth,advanceForge,best,put,openSlots} from './progress.js';
import {citadel} from './gate-passes.js';
import {finishCitadel,mainJob,claim,record,complete,resetPeriods,listJobs} from './economy.js';
import {stats as combatStats,trainingLimits} from './battle-stats.js';

const memory=new Map();
globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
let seed=81;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const take=p=>claim(p,'main',0);
const x=fresh();
record(x,'kill',20);
assert.equal(take(x).n,1);
assert.equal(mainJob(x).event,'level');
// Start with a real pre-update end-of-story save. Every new goal must be
// actionable, stable across saves and independent of the dungeon keys.
Object.assign(x,{step:99,level:181,xp:1e15,coins:1e12,ore:1e6,insight:1e6});
x.training=[34,27,18,29,10,9];x.forge=[13,11,7,4,0,0];x.owned.fill(1);x.growth.fill(30);x.growthBreaks=3;
delete x.activities.journey;
// Exercise the endless rotation after the single-use discoveries.
x.activities.learned={companion:true,fusion:true,archiveBook:true,pairGear:true,reroll:true,protect:true,bossTest:true,pair:true};
Object.assign(x.activities,{index:2,lesson:33,best:{gold:4,xp:3},keys:{gold:0,xp:0}});
assert.equal(take(x),false);
x.won=true;
assert.equal(take(x).n,36);
const first=mainJob(x);
Object.assign(x,{won:false,step:0,round:2});
assert.deepEqual(mainJob(x),first);
assert.ok(train(x,1)); // unrelated actions don't move the goal
assert.deepEqual(mainJob(x),first);
const events=new Set(),slots=new Set(),stats=new Set();
let p=x,lastStage=36;
for(let n=37;n<=10000;n++){
  advanceForge(p);
  while(mainJob(p).event==='seal'){
    const help=mainJob(p);
    assert.equal(help.n,n);
    if(help.route==='daily')assert.ok(claim(p,'daily',help.daily));
    else {
      assert.equal(help.route,'citadel');
      assert.ok(finishCitadel(p,citadel(p)));
    }
  }
  const job=mainJob(p),{event,goal,count,slot}=job;
  assert.equal(job.n,n);assert.ok(goal>count,job.name);
  assert.deepEqual(listJobs(p,'main'),[job]);
  assert.equal(take(p),false);
  events.add(event);
  assert.ok(n-lastStage<=5);
  switch(event){
    case 'kill':{
      record(p,'kill',5);
      const partial=mainJob(p);
      assert.equal(partial.count,5);
      resetPeriods(p,Date.now()+8*86400000);
      save(p);p=restore();
      assert.deepEqual(mainJob(p),partial);
      record(p,'kill',goal-5);
      break;
    }
    case 'draw':
      assert.ok(p.stones>=goal*100);
      for(let i=0;i<goal;i++)assert.equal(draw(p,1).length,1);
      break;
    case 'gold':case 'xp':case 'chase':case 'mine':{
      const keys=p.activities.keys[event];
      assert.equal(job.route,'dungeons');
      assert.equal(goal,count+1);
      assert.ok(complete(p,event,goal));
      assert.equal(p.activities.keys[event],keys);
      break;
    }
    case 'wear':assert.ok(best(p));break;
    case 'loadout':{
      const deck=p.decks[p.preset].slice(0,openSlots(p));
      assert.ok(put(p,p.owned.findIndex((v,i)=>v&&!deck.includes(i)),deck.indexOf(null)));
      break;
    }
    case 'level':
      for(let i=count;i<goal;i++)assert.ok(levelUp(p));
      break;
    case 'points':
      assert.ok(spare(p)>=goal-count);
      for(let i=count;i<goal;i++){
        advanceGrowth(p);
        assert.ok(p.growth.some((_,j)=>investGrowth(p,j)));
      }
      break;
    case 'train':
      assert.ok(goal<=trainingMax[slot]);stats.add(slot);
      for(let i=count;i<goal;i++)assert.ok(train(p,slot));
      break;
    case 'forge':
      assert.ok(goal<=forgeMax);slots.add(slot);
      for(let i=0;i<4&&p.forge[slot]<goal;i++)assert.ok(enhance(p,slot));
      break;
    case 'stage':
      assert.equal(goal,(p.round-1)*100+p.step+1);
      lastStage=n;
      reward(p);
      if(++p.step===100){p.step=0;p.round++}
      break;
    case 'mastery':{
      const id=n%p.owned.length;
      assert.ok(learn(p,id)||learn(p,id,'insight'));
      break;
    }
    default:assert.fail(event);
  }
  assert.equal(mainJob(p).count,goal);
  const {stones,coins,xp}=p;
  assert.equal(take(p).n,n);
  assert.equal(take(p),false);
  assert.equal(p.stones-stones,job.stones);
  assert.equal(p.coins-coins,job.gold);
  assert.equal(p.xp-xp,job.xp);
  if(n%99===0){save(p);assert.deepEqual(mainJob(restore()),mainJob(p))}
}
assert.equal(mainJob(p).n,10001);
// In the endless loop growth and gear can cap mitigation before training +25.
assert.deepEqual(p.training,trainingLimits(p));
assert.ok(trainingMax.every((max,i)=>p.training[i]===max||
  i===3&&combatStats(p).crit===.85||i===4&&combatStats(p).resist<=.25));
for(const i of trainingMax.keys())assert.equal(train(p,i),false);
assert.ok(p.forge.every(v=>v===forgeMax));
assert.equal(slots.size,6);assert.equal(stats.size,6);
for(const kind of ['train','draw','wear','level','points','loadout','forge','stage','kill','mastery'])assert.ok(events.has(kind),kind);
assert.ok(!events.has('dungeon'));
for(const kind of ['gold','xp','chase','mine'])assert.ok(events.has(kind),kind);
// An older post-story save keeps the displayed task, its count and reward.
const legacy=fresh();
Object.assign(legacy.activities,{index:52,lesson:34,progress:121});
assert.equal(mainJob(legacy).goal,125);
record(legacy,'kill',4);
assert.equal(take(legacy).n,87);
assert.equal(mainJob(legacy).n,88);
assert.ok(legacy.activities.journey);
// A remote milestone or unclaimed dungeon on an existing device is not a hard gate.
for(const lesson of [8,10,16,22]){
  const old=fresh();old.step=11;old.level=14;
  Object.assign(old.activities,{index:2,lesson,guideAfterKills:100000});
  const n=mainJob(old).n;
  save(old);
  const converted=restore(),job=mainJob(converted);
  assert.equal(job.n,n);assert.ok(!('guideAfterKills' in converted.activities));
  assert.notEqual(job.route,'dungeons');
  if(job.event==='stage')assert.equal(job.goal,12);
}
console.log('10,001st order active. Rollover, partial saves, all caps, gear upgrades and free first-clear orders OK.');
