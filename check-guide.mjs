// Stress the guide state machine independently of combat difficulty and item drop rates.
import assert from 'node:assert/strict';
import {fresh,levelUp,learn,enhance,train,draw,save,restore,reward,trainingMax,forgeMax,spare,advanceGrowth,investGrowth,advanceForge} from './progress.js';
import {mainJob,claim,record,complete,resetPeriods,listJobs} from './economy.js';

const memory=new Map();
globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
let seed=81;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const take=p=>claim(p,'main',0);
const x=fresh();
record(x,'kill',20);
assert.equal(take(x).n,1);
assert.equal(mainJob(x).event,'level');
// Prefund thousands of post-story levels to isolate quest rotation from pacing.
Object.assign(x,{step:99,level:181,xp:1e13,coins:1e9,ore:1e6,insight:1e6});
x.training=[34,27,18,29,10,9];x.forge=[13,11,7,4];x.owned.fill(1);x.growth.fill(30);x.growthBreaks=3;
x.activities.best={gold:4,xp:3};
for(let i=2;i<36;i++){
  if(i===6){assert.equal(mainJob(x).event,'draw');draw(x,1)}
  assert.equal(take(x).n,i);
}
assert.equal(take(x),false);
x.won=true;
assert.equal(take(x).n,36);
assert.equal(mainJob(x).name,'치명타 확률 수련');
assert.equal(mainJob(x).goal,30);
const first=mainJob(x);
Object.assign(x,{won:false,step:0,round:2});
assert.deepEqual(mainJob(x),first);
assert.ok(train(x,1)); // other stats don't count
assert.deepEqual(mainJob(x),first);
assert.ok(train(x,3));
assert.equal(take(x).n,37);
record(x,'kill',33);
const partial=mainJob(x);
assert.equal(partial.count,33);
resetPeriods(x,Date.now()+8*86400000);
save(x);
const p=restore();
assert.deepEqual(mainJob(p),partial);
assert.equal(take(p),false);
const events=new Set(['train']),slots=new Set(),stats=new Set([3]);
for(let n=38;n<=10000;n++){
  advanceForge(p);
  const job=mainJob(p),{event,goal,count,slot}=job;
  assert.equal(job.n,n);assert.ok(goal>count,job.name);
  assert.deepEqual(listJobs(p,'main'),[job]);
  assert.equal(take(p),false);
  events.add(event);
  switch(event){
    case 'kill':record(p,'kill',goal-count);break;
    case 'draw':
      assert.ok(p.stones>=goal*100);
      for(let i=0;i<goal;i++)assert.equal(draw(p,1).length,1);
      break;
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
      reward(p);
      if(++p.step===100){p.step=0;p.round++}
      break;
    case 'mastery':{
      const id=n%p.owned.length;
      assert.ok(learn(p,id)||learn(p,id,'insight'));
      break;
    }
    case 'dungeon':{
      const key=p.activities.keys.gold?'gold':'xp';
      assert.ok(complete(p,key,p.activities.best[key],true));break;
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
assert.deepEqual(p.training,trainingMax);
assert.ok(p.forge.every(v=>v===forgeMax));
assert.equal(slots.size,6);assert.equal(stats.size,6);assert.equal(events.size,9);
assert.deepEqual(p.activities.keys,{gold:0,xp:0});
// An older post-story save keeps the displayed task, its count and reward.
const legacy=fresh();
Object.assign(legacy.activities,{index:52,lesson:34,progress:121});
assert.equal(mainJob(legacy).goal,125);
record(legacy,'kill',4);
assert.equal(take(legacy).n,87);
assert.equal(mainJob(legacy).n,88);
assert.ok(legacy.activities.journey);
// A player with no manuals or training points can't spend gold on mastery.
for(const insight of [0,2]){
  const guide=fresh();
  guide.insight=insight;guide.coins=999999;
  Object.assign(guide.activities,{index:10,lesson:34,journey:{event:'kill',goal:1},progress:1});
  assert.ok(take(guide));assert.equal(mainJob(guide).event,insight?'mastery':'kill');
}
console.log('Guide 1–10,000 paid once each, 10,001 active. Rollover, restored partial tasks, all caps and exhausted keys OK.');
