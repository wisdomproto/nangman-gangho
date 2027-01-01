import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,reward,restore,save} from './progress.js';
import {chapterStats,challengeStats} from './challenge.js';
import {campaignGate,resetPeriods,claim,claimAll,record,complete,rewardTicket,gateXP,listJobs} from './economy.js';

const day=86400000,start=Date.parse('2031-01-06T10:00:00+09:00');
test('the second chapter allows for fewer training detours at the pass and the chief',()=>{
  for(const [step,hp] of [[14,26000],[19,80000]]){
    assert.deepEqual(challengeStats(step),{...chapterStats(step),boss:hp});
  }
  assert.equal(chapterStats(14).boss,20000);
  assert.equal(chapterStats(19).boss,55000);
});

test('early gate tuning never buffs the crowd, first chapter, field or second journey',()=>{
  for(let step=0;step<30;step++){
    const base=chapterStats(step),gate=challengeStats(step);
    assert.deepEqual(challengeStats(step,2),chapterStats(step,2));
    if([14,19,24].includes(step)){
      assert.ok(gate.boss>base.boss);
      assert.deepEqual(gate,{...base,boss:gate.boss});
    }else if(step===23){
      assert.ok(gate.guard>base.guard);
      assert.deepEqual(gate,{...base,guard:gate.guard});
    }else assert.deepEqual(gate,base);
  }
});

test('mid and final bosses grant a 20% premium over the preceding gate',()=>{
  for(let step=15;step<=100;step+=5)assert.equal(gateXP(step),gateXP(step-1)*1.2);
  assert.equal(gateXP(95),13200000);
  assert.ok(gateXP(101)>0&&gateXP(101)<gateXP(100));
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
test('daily credit needs two receipts and a dungeon in either order, without skipping the tower',()=>{
  for(const ads of [false,true]){
    const p=fresh();p.step=90;
    for(let i=0;i<(ads?4:7);i++){
      const t=start+i*day;
      resetPeriods(p,t);
      assert.equal(rewardTicket(p,'seal',t),null);
      if(i%2)missions(p,t);
      assert.ok(complete(p,'gold',1,i>0,t));
      if(!(i%2))missions(p,t);
      const count=p.activities.seals;
      assert.ok(complete(p,'gold',1,true,t));
      assert.equal(p.activities.seals,count);
      assert.ok(campaignGate(p).today);
      if(ads&&i<3){
        const skip=rewardTicket(p,'seal',t);skip.close();assert.ok(!skip.grant(t));
        const ad=rewardTicket(p,'seal',t);
        assert.ok(ad.grant(t));assert.ok(!ad.grant(t));
        assert.equal(rewardTicket(p,'seal',t),null);
      }
      assert.equal(p.activities.seals,Math.min(7,(i+1)*(ads?2:1)));
      assert.ok(campaignGate(p).locked);
    }
    const last=start+7*day;
    for(let n=1;n<=18;n++)assert.ok(complete(p,'xp',n,false,last));
    assert.ok(!campaignGate(p).locked);
    assert.equal(rewardTicket(p,'seal',last),null);
  }
});
test('even a perfect first run that clears the tower immediately stops at the daily seal gates',()=>{
  for(const ads of [false,true]){
    const p=fresh(),last=[];
    for(let i=0;i<(ads?4:7);i++){
      const now=start+day*i;
      resetPeriods(p,now);
      // Give the player every fight, including floors above the requirement.
      if(i===0)for(let floor=1;floor<=20;floor++)assert.ok(complete(p,'xp',floor,false,now));
      else assert.ok(complete(p,'xp',20,true,now));
      missions(p,now);
      if(ads)rewardTicket(p,'seal',now)?.grant(now);
      if(ads)assert.equal(rewardTicket(p,'seal',now),null);
      while(p.step<100&&!campaignGate(p).locked)p.step++;
      last.push(p.step);
    }
    assert.deepEqual(last,ads?[50,70,90,100]:[40,50,60,70,80,90,100]);
  }
});
test('one day of grinding cannot replace tomorrow, even when claiming all at once',()=>{
  const p=fresh();p.step=40;p.level=85;
  record(p,'kill',300*100,start);
  claim(p,'daily',0,start);claim(p,'weekly',0,start);
  const job=listJobs(p,'repeat',start)[0];
  assert.ok(job.xp>0);
  const pay=claimAll(p,start);
  assert.equal(pay.xp,job.xp*10);
  assert.equal(pay.stones,job.stones*100);
  assert.equal(listJobs(p,'repeat',start)[0].xp,0);
  missions(p,start);complete(p,'xp',1,false,start);
  assert.equal(campaignGate(p).seals,1);
  assert.ok(campaignGate(p).locked);
  const ad=rewardTicket(p,'seal',start);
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
