import assert from 'node:assert/strict';
import {fresh,deck,restore,salvage,salvageValue,gearGrade,gain,levelXP,levelUp,fee,train,trainingMax,huntTarget} from './progress.js';
import {Battle} from './combat.js';
import {record,claim,claimAll,mainJob,listJobs,resetPeriods,available,rewardTicket,complete,dungeon,readyQuest,readyXPQuest} from './economy.js';
import {presentRewarded,isLocalTest} from './rewarded.js';

for(const hostname of ['127.0.0.1','[::1]','localhost','example.org','localhost.example.org']){
  assert.equal(isLocalTest({location:{hostname}}),!hostname.endsWith('.org'));
}
{
  const x=fresh(),a=x.activities;
  a.index=2;a.progress=27; // an unfinished 45-kill guide from an older save
  assert.equal(mainJob(x).count,27);
  record(x,'kill',18);assert.equal(claim(x,'main',0).goal,45);
  assert.equal(mainJob(x).route,'char');
  x.level=3;
  assert.ok(claim(x,'main',0));assert.equal(claim(x,'main',0),false);
  x.training[0]=3;x.growth[0]=2;
  assert.equal(claim(x,'main',0).event,'attack');
  x.step=1;
  for(const key of ['stage','points'])assert.equal(claim(x,'main',0).event,key);
  x.step=2;x.owned[14]=1;x.decks[0][2]=14;
  for(const key of ['stage','level','arts','loadout'])assert.equal(claim(x,'main',0).event,key);
  x.step=3;assert.equal(claim(x,'main',0).event,'stage');
  assert.equal(mainJob(x).route,'forge');
  x.forge[0]=4;
  assert.equal(claim(x,'main',0).goal,1);
  record(x,'kill',90);
  assert.equal(claim(x,'daily',0).xp,180);assert.equal(x.xp,180);assert.equal(x.level,3);
  assert.equal(claim(x,'daily',0),false);
  record(x,'train');
  const old=x.coins;
  assert.equal(claim(x,'daily',1).gold,500);assert.equal(x.coins,old+500);
}

const p=fresh();
const mon=Date.parse('2030-01-07T00:00:00+09:00'),hour=3600e3,day=24*hour;
// One receipt covers all three mission tabs. Completed field orders stay available.
{
  const x=fresh();
  x.level=155;x.activities.index=2;x.training[0]=3;
  for(const [event,n] of Object.entries({kill:2707,stage:11,draw:31,level:4,train:1,xp:2}))record(x,event,n,mon);
  assert.ok(claim(x,'daily',0,mon));
  assert.ok(claim(x,'repeat',0,mon));
  const single=structuredClone(x),pending=mainJob(x);
  let count=0;
  for(const key of ['daily','weekly','repeat']){
    for(const i of listJobs(single,key,mon).keys())while(claim(single,key,i,mon))count++;
  }
  const expected={count,gold:single.coins-x.coins,xp:single.xp-x.xp,stones:single.stones-x.stones};
  assert.equal(readyQuest(x,mon),'daily');
  assert.deepEqual(claimAll(x,mon),expected);
  assert.deepEqual(x,single);
  assert.deepEqual(mainJob(x),pending);
  assert.equal(x.level,155);
  assert.equal(x.activities.repeat.counts.kill,7);
  assert.equal(x.activities.repeat.claimed.kill,9);
  assert.equal(available(x,'stones',mon),5);
  assert.equal(readyQuest(x,mon),undefined);
  assert.deepEqual(claimAll(x,mon),{count:0,gold:0,xp:0,stones:0});
  assert.deepEqual(x,single);
  assert.deepEqual(claim(x,'main',0,mon),pending);
  assert.equal(claim(x,'main',0,mon).event,'attack');
  assert.equal(mainJob(x).event,'stage');
}
{
  const x=fresh();
  record(x,'kill',2501,mon-1);
  assert.equal(claimAll(x,mon).count,8); // eight repeats, no expired daily or weekly
  assert.equal(readyQuest(x,mon),undefined);
  assert.equal(claim(x,'main',0,mon).event,'kill');
  assert.equal(mainJob(x).event,'level');
  assert.equal(x.activities.repeat.counts.kill,101);
  record(x,'train',1,mon);
  assert.equal(readyQuest(x,mon),'daily');
  assert.equal(readyXPQuest(x,mon),undefined);
  assert.deepEqual(claimAll(x,mon),{count:1,gold:500,xp:0,stones:500});
}
// A high-level player sees the same numbers in the mission list and the
// receipt. Leveling remains manual and a paid daily keeps its original value.
{
  for(const [level,cost] of [[1,63],[2,245],[12,3300],[20,14150],[40,111000],[49,261000],[50,470000]])
    assert.equal(levelXP({level}),cost);
  for(const level of [20,40,50])
    assert.ok(levelXP({level})>1.7*levelXP({level:level-1}));
  for(let level=2;level<=500;level++)
    assert.ok(levelXP({level})>=levelXP({level:level-1}));
  const x=fresh();x.level=200;x.round=2;x.step=23;x.owned.fill(1);
  const need=levelXP(x);
  for(let i=0;i<300;i++)gain(x,false,true,mon);
  const fieldXP=300*3*210/100;
  assert.equal(x.xp,fieldXP);assert.ok(x.xp<need/100);
  assert.equal(x.huntLoot.xp,0);
  assert.equal(readyXPQuest(x,mon),'daily');
  const first=listJobs(x,'daily',mon)[0].xp;
  assert.ok(first>need*.25&&first<need);
  assert.equal(claim(x,'daily',0,mon).xp,first);
  assert.equal(claim(x,'daily',0,mon),false);
  assert.equal(readyXPQuest(x,mon),'repeat');
  const extra=claim(x,'repeat',0,mon).xp;
  assert.ok(extra>fieldXP&&extra<first);
  assert.equal(readyXPQuest(x,mon),undefined);
  record(x,'stage',10,mon);
  const daily=claim(x,'daily',3,mon);
  assert.equal(readyXPQuest(x,mon),'weekly');
  const weekly=claim(x,'weekly',1,mon);
  assert.ok(weekly.xp>daily.xp&&daily.xp>first);
  assert.equal(x.xp,fieldXP+first+extra+daily.xp+weekly.xp);
  assert.equal(x.level,200);assert.ok(levelUp(x));
  assert.equal(listJobs(x,'daily',mon)[0].xp,first);
  assert.ok(listJobs(x,'daily',mon+day)[0].xp>first);
  assert.equal(claim(x,'daily',0,mon+day),false);
  assert.equal(claim(x,'repeat',1,mon+day).xp,0);
  const y=fresh();y.level=155;y.step=90;
  Object.assign(y.activities,{index:2,lesson:31});
  const goal=mainJob(y);assert.equal(goal.event,'stage');assert.equal(goal.goal,90);
  assert.equal(goal.xp,0); // paid at the gate, independent of this order
  assert.equal(claim(y,'main',0).xp,goal.xp);assert.equal(y.xp,goal.xp);
  assert.equal(claim(y,'main',0),false);
  const floor=14,run=dungeon('xp',floor);
  y.activities.best.xp=floor-1;
  assert.equal(complete(y,'xp',floor),run.amount*2);
  assert.equal(complete(y,'xp',floor,true),run.amount);
  assert.equal(y.xp,goal.xp+3*run.amount);
}
const a=resetPeriods(p,mon-1);
assert.deepEqual(deck(p),[12,13,null,null,null,null,null,null]);
assert.equal(a.keys.gold,2);
a.keys.gold=1;
record(p,'kill',605,mon-1);
assert.equal(claim(p,'daily',0,mon-1).stones,500);
assert.equal(claim(p,'daily',0,mon-1),false);
assert.ok(claim(p,'main',0,mon-1));
assert.equal(claim(p,'main',0,mon-1),false);
assert.equal(mainJob(p).event,'level');
const past=rewardTicket(p,'stones',mon-1);
assert.equal(past.grant(mon),false);
assert.equal(listJobs(p,'daily',mon)[0].count,0);
assert.equal(listJobs(p,'weekly',mon)[0].count,0);
assert.equal(a.keys.gold,2);
for(let i=0;i<2;i++)assert.ok(claim(p,'repeat',0,mon));
assert.equal(claim(p,'repeat',0,mon),false);
assert.equal(listJobs(p,'repeat',mon)[0].count,5);
const start=p.stones,dismiss=rewardTicket(p,'stones',mon);
dismiss.close();assert.equal(dismiss.grant(mon),false);
const t=rewardTicket(p,'stones',mon),other=rewardTicket(p,'stones',mon);
assert.equal(t.grant(mon),true);
assert.equal(t.grant(mon),false);assert.equal(other.grant(mon),false);
assert.equal(p.stones,start+1000);
assert.equal(rewardTicket(p,'stones',mon).grant(mon),true);
assert.equal(available(p,'stones',mon),3);
for(let i=0;i<3;i++)assert.ok(rewardTicket(p,'stones',mon).grant(mon));
assert.equal(available(p,'stones',mon),0);
assert.equal(rewardTicket(p,'stones',mon),null);
const daily=listJobs(p,'daily',mon),ad=daily.findIndex(j=>j.event==='ad');
assert.equal(claim(p,'daily',ad,mon).stones,1000);
assert.equal(claim(p,'daily',ad,mon),false);
assert.equal(p.stones,start+6000);
assert.equal(available(p,'gold',mon+hour),2);
assert.equal(rewardTicket(p,'gold',mon).grant(mon),true);
assert.equal(a.keys.gold,3);
assert.equal(available(p,'gold',mon),1);
assert.ok(rewardTicket(p,'gold',mon).grant(mon));
assert.equal(a.keys.gold,4);
assert.equal(available(p,'gold',mon),0);
assert.equal(available(p,'gold',mon),0);
assert.equal(available(p,'stones',mon+day),5);
assert.equal(a.keys.gold,2);
assert.equal(listJobs(p,'daily',mon+day)[ad].count,0);
record(p,'kill',2500,mon+day);
assert.ok(claim(p,'weekly',0,mon+day*6));
assert.equal(claim(p,'weekly',0,mon+day*6),false);
assert.equal(listJobs(p,'weekly',mon+day*7)[0].paid,false);
assert.equal(listJobs(p,'weekly',mon+day*7)[0].count,0);
assert.equal(available(p,'gold',mon+day*7),2);
assert.equal(a.keys.gold,2);
{
  const x=fresh(),a=x.activities;
  a.keys={gold:0,xp:1};a.best={gold:4,xp:2};
  resetPeriods(x);
  assert.deepEqual(a.keys,{gold:0,xp:1,chase:2,mine:2,archive:2});
  assert.deepEqual(a.best,{gold:4,xp:2,chase:0,mine:0});
}
for(const kind of ['xp','gold','chase','mine']){
  const run=fresh(),g=new Battle(run);
  const d=dungeon(kind,1),before=structuredClone(run);
  assert.equal(complete(run,kind,1,true),0);
  g.begin(true,true,d);
  for(let i=0;i<34*120&&g.state==='fight';i++)g.tick(1/120);
  assert.ok(['clear','won'].includes(g.state));
  assert.deepEqual(run,before);
  assert.equal(complete(run,kind,1),d.amount*2);
  assert.equal(run.activities.keys[kind],2);
  assert.equal(complete(run,kind,1),0);
  assert.equal(complete(run,kind,1,true),d.amount);
  assert.equal(complete(run,kind,1,true),d.amount);
  assert.equal(complete(run,kind,1,true),0);
  assert.equal(run.level,1);assert.equal(run.step,0);
  assert.equal(run.activities.keys[kind],0);
  assert.equal(run.activities.best[kind],1);
  assert.equal(run.xp,kind==='xp'?1900:0);
  assert.equal(run.coins,kind==='gold'?6500:500);
  assert.equal(run.stones,before.stones+(kind==='chase'?4000:0));
  assert.equal(run.ore,before.ore+(kind==='mine'?32:0));
  assert.equal(run.activities.daily.counts[kind],3);
  assert.equal(complete(run,kind,2),dungeon(kind,2).first);
  assert.equal(complete(run,kind,3),dungeon(kind,3).first);
  assert.equal(run.activities.keys[kind],0);
  assert.equal(complete(run,kind,3,true),0);
  const ad=rewardTicket(run,kind);
  assert.ok(ad.grant());assert.equal(ad.grant(),false);
  assert.equal(run.activities.keys[kind],1);
  assert.equal(complete(run,kind,4,true),0);
  assert.equal(complete(run,kind,1,true),d.amount);
  assert.equal(run.activities.keys[kind],0);
  assert.equal(run.activities.best[kind],3);
}
// Later training outgrows ordinary hunting, even on the shorter stat tracks.
{
  const x=fresh();
  for(const [i,max] of trainingMax.entries()){
    let last=0;
    for(let k=0;k<max;k++){
      x.training[i]=k;
      const price=fee(x,i);
      assert.ok(price>last);
      if(k/Math.min(max,100)<=.21)assert.equal(price,Math.floor((35+5*i)*(1+k*.36)**1.45));
      last=price;
    }
    assert.ok(last>500000);
  }
  x.training[0]=70;
  for(let i=0;i<huntTarget(x);i++)gain(x,false,true,mon);
  assert.ok(fee(x,0)>100*x.huntLoot.coins);
  assert.ok(!train(x,0));
  const a=resetPeriods(x,mon);
  a.keys.gold=2;a.best.gold=9;
  const floor=dungeon('gold',10),initial=x.coins;
  assert.equal(complete(x,'gold',11,false,mon),0);
  assert.equal(complete(x,'gold',10,true,mon),0);
  assert.equal(complete(x,'gold',10,false,mon),floor.first);
  assert.equal(complete(x,'gold',10,false,mon),0);
  assert.equal(complete(x,'gold',10,true,mon),floor.amount);
  assert.equal(a.keys.gold,1);
  const price=fee(x,0);
  assert.ok(floor.first>=price&&floor.amount<price);
  assert.ok(train(x,0));
  assert.equal(x.coins,initial+floor.first+floor.amount-price);
  assert.equal(x.training[0],71);
}
{
  for(let i=2;i<=100;i++){
    const prev=dungeon('gold',i-1),next=dungeon('gold',i);
    assert.ok(next.hp>prev.hp&&next.attack>prev.attack&&next.amount>prev.amount);
    assert.equal(next.first,next.amount*(i%5===0?3:2));
  }
  // A loss at a higher floor leaves both the next attempt and the sweep available.
  const x=fresh(),a=resetPeriods(x,mon);
  a.keys.gold=1;a.best.gold=4;
  const g=new Battle(x),before=structuredClone(x);
  g.begin(true,true,dungeon('gold',5));
  for(let i=0;i<34*120&&g.state!=='lost';i++)g.tick(1/120);
  assert.equal(g.state,'lost');assert.deepEqual(x,before);
  assert.equal(complete(x,'gold',4,true,mon),dungeon('gold',4).amount);
  assert.equal(a.best.gold,4);assert.equal(a.keys.gold,0);
}
for(const scenario of ['deny','unsupported','cancel','empty','skipped','granted','throw']){
  const handlers=new Map(),slot={addService(){}},messages=[];
  const svc={
    addEventListener:(event,fn)=>handlers.set(event,fn),
    removeEventListener:(event,fn)=>{assert.equal(handlers.get(event),fn);handlers.delete(event)}
  };
  const host={location:{hostname:'game.invalid'},ganghoAdUnits:{stones:'/test'},googletag:{
    apiReady:scenario!=='deny',enums:{OutOfPageFormat:{REWARDED:1}},
    defineOutOfPageSlot:()=>scenario==='unsupported'?null:slot,
    destroySlots:slots=>assert.deepEqual(slots,[slot]),pubads:()=>svc,display(){}
  }};
  let grants=0;
  const cancel=presentRewarded('stones',{grant:()=>++grants,finish:s=>messages.push(s)},host);
  const send=(name,e={})=>handlers.get(name)?.({slot,...e});
  send('rewardedSlotGranted');
  send('rewardedSlotReady',{slot:{}});
  if(scenario==='cancel')cancel();
  if(scenario==='empty')send('slotRenderEnded',{isEmpty:true});
  if(scenario==='throw')send('rewardedSlotReady',{makeRewardedVisible(){throw Error('unavailable')}});
  send('rewardedSlotReady',{makeRewardedVisible:()=>true});
  send('rewardedSlotVideoCompleted');
  assert.equal(grants,0);
  if(scenario==='granted'){send('rewardedSlotGranted');send('rewardedSlotGranted')}
  send('rewardedSlotClosed');send('rewardedSlotGranted');cancel();
  assert.equal(grants,Number(scenario==='granted'));
  assert.equal(handlers.size,0);
  assert.deepEqual(messages,[scenario==='granted'?'granted':['cancel','skipped'].includes(scenario)?'skipped':'unavailable']);
}
{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const memory=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)
  }});
  try{
    const p=fresh();
    for(const [slot,items] of p.bag.entries())for(const id of items.keys()){
      items[id]=2;p.wear[slot]=id;
      const ore=p.ore,reward=gearGrade(id)+1;
      assert.equal(salvageValue(p,slot,id),reward);
      assert.equal(salvage(p,slot,id),reward);
      assert.equal(salvage(p,slot,id),0);
      assert.equal(p.ore,ore+reward);
      assert.equal(p.bag[slot][id],1);assert.equal(p.wear[slot],id);
    }
    assert.equal(salvage(p,4,0),0);assert.equal(salvage(p,0,36),0);
    assert.deepEqual(restore().bag,p.bag);assert.equal(restore().ore,p.ore);
    p.bag[1][1]=3;const old=structuredClone(p);
    globalThis.localStorage.setItem=()=>{throw Error('quota')};
    assert.equal(salvage(p,1,1),0);assert.deepEqual(p,old);
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
}
console.log('Seoul rollover, repeating claims, ad events, caps, key accounting, dungeons and 144 spare-item checks OK');
