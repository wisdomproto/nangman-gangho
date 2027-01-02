import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,reward,restore,save} from './progress.js';
import {chapterStats,challengeStats} from './challenge.js';
import {passCost,passInterval,adWait,citadel,formationLevel} from './gate-passes.js';
import {finishCitadel,campaignGate,resetPeriods,claim,claimAll,record,complete,rewardTicket,gateXP,listJobs} from './economy.js';

const day=86400000,start=Date.parse('2031-01-06T10:00:00+09:00');
test('the second chapter allows for fewer training detours at the pass and the chief',()=>{
  for(const [step,hp] of [[14,26000],[19,80000]]){
    assert.deepEqual(challengeStats(step),{...chapterStats(step),boss:hp});
  }
  assert.equal(chapterStats(14).boss,20000);
  assert.equal(chapterStats(19).boss,55000);
});

test('early first-journey tuning never buffs the crowd, first chapter or field',()=>{
  for(let step=0;step<30;step++){
    const base=chapterStats(step),gate=challengeStats(step);
    if([14,19,24,29].includes(step)){
      assert.ok(gate.boss>base.boss);
      assert.deepEqual(gate,{...base,boss:gate.boss});
    }else if([23,25,27].includes(step)){
      assert.ok(gate.guard>base.guard);
      assert.deepEqual(gate,{...base,guard:gate.guard});
    }else assert.deepEqual(gate,base);
  }
});

test('mid and final bosses grant a 20% premium over the preceding gate',()=>{
  for(let step=15;step<=100;step+=5)assert.equal(gateXP(step),gateXP(step-1)*1.2);
  assert.equal(gateXP(95),6468000);
  assert.ok(gateXP(101)>0&&gateXP(101)<gateXP(100));
});
test('chapter three spreads XP between hunts and clears and moves guard pressure to the second half',()=>{
  assert.equal(gateXP(20),1440);
  const awards=Array.from({length:10},(_,i)=>gateXP(21+i));
  assert.ok(awards.every((n,i)=>n>0&&(!i||n>=awards[i-1])));
  assert.ok(awards[5]>=2*awards[3]);
  assert.ok(awards.at(-1)<gateXP(31));
  assert.ok(challengeStats(23).guard<65000);
  assert.ok(challengeStats(27).guard>challengeStats(25).guard);
  assert.ok(challengeStats(29).boss>challengeStats(24).boss);
});
function missions(p,t){
  record(p,'kill',100,t);
  record(p,'train',1,t);
  claimAll(p,t);
}
test('a first clear pays XP regardless of the order, including an upgrade from an old save',()=>{
  let data;
  globalThis.localStorage={setItem:(_,s)=>data=s,getItem:()=>data};
  for(const event of ['stage','train']){
    const old=fresh();old.step=89;
    old.activities.journey={event,slot:0,cursor:49,goal:90,xp:event==='stage'?18500000:0,stones:500};
    save(old);
    const p=restore();
    const drops=reward(p);
    assert.equal(drops.find(d=>d.kind==='xp').qty,gateXP(90));
    assert.ok(gateXP(90)>0);
    save(p);
    const copy=restore();
    assert.ok(!reward(copy).some(d=>d.kind==='xp'));
    copy.step++;
    if(event==='stage')assert.equal(claim(copy,'main',0).xp,0);
    assert.equal(copy.xp,gateXP(90));
  }
  const p=fresh();p.step=90;
  p.activities.journey={event:'stage',cursor:49,goal:90,xp:18500000,stones:500};
  save(p);
  assert.equal(claim(restore(),'main',0).xp,18500000);
  p.round=2;
  assert.equal(reward(p).find(d=>d.kind==='xp').qty,gateXP(191));
  assert.ok(!reward(p).some(d=>d.kind==='xp'));
});
test('the first two chapters are free, then five entries per active day with no backfill',()=>{
  const p=fresh(),a=p.activities;
  assert.equal(a.seals,0);
  const midnight=(a.daily.id+1)*day-9*3600000;
  p.step=19;
  missions(p,midnight-1);
  complete(p,'gold',1,false,midnight-1);
  assert.equal(a.seals,0);
  assert.equal(rewardTicket(p,'seal',midnight-1),null);
  assert.equal(citadel(p),null);
  p.step=20;
  resetPeriods(p,midnight-1);
  assert.equal(a.seals,10);
  resetPeriods(p,midnight-1);
  assert.equal(a.seals,10);
  p.step=80;
  resetPeriods(p,midnight);
  assert.equal(a.seals,35);
  p.round=2;
  resetPeriods(p,midnight+20000);
  assert.equal(a.seals,35);
  assert.equal(a.daily.loginPasses,25);
  resetPeriods(p,midnight+4*day);
  assert.equal(a.seals,85);
  resetPeriods(p,midnight);
  assert.equal(a.seals,85);
});
test('daily training pays five current gate prices, in either order, once per Korean day',()=>{
  const p=fresh();p.step=90;p.activities.citadel=1;
  for(let i=0;i<3;i++){
    const t=start+i*day;
    resetPeriods(p,t);
    const before=p.activities.seals;
    if(i%2)missions(p,t);
    assert.ok(complete(p,'gold',1,i>0,t));
    if(!(i%2))missions(p,t);
    assert.equal(p.activities.seals,before+25);
    assert.ok(complete(p,'gold',1,true,t));
    assert.equal(p.activities.seals,before+25);
    assert.ok(campaignGate(p).today);
    assert.ok(campaignGate(p).locked);
  }
  for(let n=1;n<=18;n++)assert.ok(complete(p,'xp',n,false,start+2*day));
  assert.ok(!campaignGate(p).locked);
});
test('a rewarded pass ad covers five gates every four hours, even across midnight',()=>{
  for(const [round,step,qty] of [[1,40,15],[1,98,25],[2,0,30],[2,99,50]]){
    const p=fresh(),t=start+14*3600000-5000;
    Object.assign(p,{round,step});
    const before=resetPeriods(p,t).seals;
    const skip=rewardTicket(p,'seal',t);skip.close();
    assert.ok(!skip.grant(t));
    const ad=rewardTicket(p,'seal',t),duplicate=rewardTicket(p,'seal',t),granted=t+12000;
    assert.ok(ad.grant(granted));
    assert.ok(!ad.grant(granted));
    assert.equal(p.activities.daily.loginPasses,qty);
    assert.equal(p.activities.seals,before+qty*2);
    assert.equal(adWait(p,granted),14400000);
    assert.equal(rewardTicket(p,'seal',granted+passInterval-1),null);
    const next=granted+passInterval;
    assert.ok(!duplicate.grant(next));
    assert.ok(rewardTicket(p,'seal',next).grant(next));
    assert.equal(p.activities.seals,before+qty*3);
    resetPeriods(p,next+day);
    assert.equal(p.activities.seals,before+qty*4);
    assert.equal(adWait(p,next+day),0);
  }
});
test('all 200 gates check funds without consuming on entry and settle each first clear only once',()=>{
  const p=fresh(),a=p.activities;
  a.best.xp=18;
  for(let i=0;i<200;i++){
    p.round=1+Math.floor(i/100);p.step=i%100;
    const cost=i<20?0:Math.floor(i/20)+1;
    resetPeriods(p);
    assert.equal(passCost(p),cost);
    a.seals=Math.max(0,cost-1);
    assert.equal(campaignGate(p).locked,cost>0);
    a.seals=cost+2;
    for(let attempt=0;attempt<3;attempt++)assert.ok(!campaignGate(p).locked);
    assert.equal(a.seals,cost+2);
    reward(p);assert.equal(a.seals,2);
    reward(p);assert.equal(a.seals,2);
  }
});
test('a zero wallet can fight eighteen progressively harder formations, repeat or fall back without keys',()=>{
  const p=fresh(),a=p.activities;
  let hp=0;
  resetPeriods(p,start);
  for(const k in a.keys)a.keys[k]=0;
  for(let i=1;i<=18;i++){
    p.round=i>8?2:1;p.step=(i+1)%10*10;
    resetPeriods(p,start);
    a.seals=0;
    assert.equal(formationLevel(p),i);
    assert.equal(citadel(p,i+1),null);
    a.failedFormation=i;
    assert.equal(citadel(p).level,Math.max(1,i-1));
    const run=citadel(p,i);
    assert.ok(run.hp>hp);hp=run.hp;
    assert.equal(finishCitadel(p,run,start),passCost(p)*4);
    assert.equal(finishCitadel(p,run,start),0);
    assert.equal(finishCitadel(p,citadel(p),start),passCost(p)*2);
    assert.equal(a.seals,6*passCost(p));
    assert.ok(Object.values(a.keys).every(n=>!n));
  }
});
test('legacy stamps convert exactly once without removing permanent tower progress',()=>{
  const p=fresh(),a=p.activities;
  p.step=90;delete a.passVersion;
  Object.assign(a,{seals:7,practice:{event:'seal'}});
  a.best.xp=18;resetPeriods(p,start);
  assert.deepEqual([a.seals,a.best.xp,a.citadel,a.practice],[70,18,7,undefined]);
  a.seals=0;resetPeriods(p,start);
  assert.equal(a.seals,0);
  resetPeriods(p,start+day);
  assert.equal(a.seals,25);
});
test('repeat mission payout cap and daily training are independent of ad refills',()=>{
  const p=fresh();p.step=40;p.level=85;p.activities.citadel=1;
  const initial=resetPeriods(p,start).seals;
  record(p,'kill',300*100,start);
  claim(p,'daily',0,start);claim(p,'weekly',0,start);
  const job=listJobs(p,'repeat',start)[0];
  assert.ok(job.xp>0);
  const pay=claimAll(p,start);
  assert.equal(pay.xp,job.xp*10);
  assert.equal(pay.stones,job.stones*100);
  assert.equal(listJobs(p,'repeat',start)[0].xp,0);
  missions(p,start);complete(p,'xp',1,false,start);
  assert.equal(campaignGate(p).seals,initial+15);
  assert.ok(campaignGate(p).locked);
  const ad=rewardTicket(p,'stones',start);
  assert.ok(!ad.grant(start+day));
  assert.equal(listJobs(p,'repeat',start+day)[0].xp,job.xp);
});

test('coaching gives one receipt and keeps the original gate reward intact',async()=>{
  const {coachGate,mainJob}=await import('./economy.js');
  const p=fresh();
  p.step=22;p.ore=100;
  const a=resetPeriods(p,start);
  a.journey={cursor:44,event:'stage',goal:23,stones:1000,gold:100,xp:0};
  const original=structuredClone(a.journey);
  coachGate(p);
  const j=mainJob(p);
  assert.equal(j.event,'forge');
  p.forge[j.slot]=j.goal;
  assert.ok(claim(p,'main',0,start));
  assert.deepEqual(a.journey,original);
  assert.equal(claim(p,'main',0,start),false);
  coachGate(p);
  assert.notEqual(mainJob(p).event,j.event);
  p.step++;
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claim(p,'main',0,start).stones,1000);
  assert.equal(a.coach,undefined);
});
