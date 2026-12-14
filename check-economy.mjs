import assert from 'node:assert/strict';
import {fresh,deck,restore,salvage,salvageValue,gearGrade} from './progress.js';
import {Battle} from './combat.js';
import {record,claim,mainJob,listJobs,resetPeriods,available,rewardTicket,complete,dungeon} from './economy.js';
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
  x.training[0]=3;x.growth[0]=2;x.step=5;
  for(const key of ['attack','points','stage'])assert.equal(claim(x,'main',0).event,key);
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
const a=resetPeriods(p,mon-1);
assert.deepEqual(deck(p),[12,13,null,null,null,null,null,null]);
assert.equal(a.keys.gold,10);
a.keys.gold=1;
record(p,'kill',605,mon-1);
assert.equal(claim(p,'daily',0,mon-1).stones,120);
assert.equal(claim(p,'daily',0,mon-1),false);
assert.ok(claim(p,'main',0,mon-1));
assert.equal(claim(p,'main',0,mon-1),false);
assert.equal(mainJob(p).event,'draw');
const past=rewardTicket(p,'stones',mon-1);
assert.equal(past.grant(mon),false);
assert.equal(listJobs(p,'daily',mon)[0].count,0);
assert.equal(listJobs(p,'weekly',mon)[0].count,0);
assert.equal(a.keys.gold,3);
for(let i=0;i<2;i++)assert.ok(claim(p,'repeat',0,mon));
assert.equal(claim(p,'repeat',0,mon),false);
assert.equal(listJobs(p,'repeat',mon)[0].count,5);
const start=p.stones,dismiss=rewardTicket(p,'stones',mon);
dismiss.close();assert.equal(dismiss.grant(mon),false);
const t=rewardTicket(p,'stones',mon),other=rewardTicket(p,'stones',mon);
assert.equal(t.grant(mon),true);
assert.equal(t.grant(mon),false);assert.equal(other.grant(mon),false);
assert.equal(p.stones,start+300);
assert.equal(rewardTicket(p,'stones',mon).grant(mon),true);
assert.equal(available(p,'stones',mon),0);
assert.equal(rewardTicket(p,'stones',mon),null);
const daily=listJobs(p,'daily',mon),ad=daily.findIndex(j=>j.event==='ad');
assert.equal(claim(p,'daily',ad,mon).stones,300);
assert.equal(claim(p,'daily',ad,mon),false);
assert.equal(p.stones,start+900);
assert.equal(available(p,'gold',mon+hour),1);
assert.equal(rewardTicket(p,'gold',mon).grant(mon),true);
assert.equal(a.keys.gold,4);
assert.equal(available(p,'gold',mon),0);
assert.equal(available(p,'stones',mon+day),2);
assert.equal(a.keys.gold,6);
assert.equal(listJobs(p,'daily',mon+day)[ad].count,0);
record(p,'kill',2500,mon+day);
assert.ok(claim(p,'weekly',0,mon+day*6));
assert.equal(claim(p,'weekly',0,mon+day*6),false);
assert.equal(listJobs(p,'weekly',mon+day*7)[0].paid,false);
assert.equal(listJobs(p,'weekly',mon+day*7)[0].count,0);
assert.equal(available(p,'gold',mon+day*7),0);
for(const kind of ['xp','gold']){
  const run=fresh(),g=new Battle(run);
  const d=dungeon(kind,1),before=structuredClone(run);
  assert.equal(complete(run,kind,1,true),0);
  g.begin(true,true,d);
  for(let i=0;i<34*120&&g.state==='fight';i++)g.tick(1/120);
  assert.ok(['clear','won'].includes(g.state));
  assert.deepEqual(run,before);
  assert.equal(complete(run,kind,1),d.amount*2);
  assert.equal(complete(run,kind,1),0);
  assert.equal(complete(run,kind,1,true),d.amount);
  assert.equal(complete(run,kind,1,true),0);
  assert.equal(complete(run,kind,2),0);
  assert.equal(run.level,1);assert.equal(run.step,0);
  assert.equal(run.activities.keys[kind],0);
  assert.equal(run.activities.best[kind],1);
  assert.equal(run.xp,kind==='xp'?1425:0);
  assert.equal(run.coins,kind==='gold'?5000:500);
  assert.equal(run.activities.daily.counts[kind],2);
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
    assert.equal(salvage(p,4,0),0);assert.equal(salvage(p,0,18),0);
    assert.deepEqual(restore().bag,p.bag);assert.equal(restore().ore,p.ore);
    p.bag[1][1]=3;const old=structuredClone(p);
    globalThis.localStorage.setItem=()=>{throw Error('quota')};
    assert.equal(salvage(p,1,1),0);assert.deepEqual(p,old);
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
}
console.log('Seoul rollover, repeating claims, ad events, caps, key accounting, dungeons and 72 spare-item checks OK');
