import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {resetPeriods} from './economy.js';
import {dashId} from './codex.js';
import {equipBounty} from './bounty.js';
import {village} from './village.js';
import {endlessTrial,weeklyTrial,finishEndless,refillEndless,advanceEndless} from './endless.js';
import {ascendedCast,stepIntruder} from './endless-powers.js';
import {seasonFor,claimPrize,wearHonor,weekAt,weeklyNotice,prizes} from './endless-season.js';
import {battleReport,readHistory} from './tactics.js';
import {sourceName} from './damage-source.js';
import {scoreCard} from './endless-ui.js';

const day=86400000,mon=Date.parse('2026-01-05T00:00:00+09:00');
const ok=()=>true,fail=()=>false;
function battle(p=fresh(),trial=endlessTrial){
  const g=new Battle(p,undefined,undefined,true,trial,{live:true});
  g.time=g.lane.entry+4;
  g.outfit=null;g.cooldown=Infinity;
  return g;
}
function record(p,trial,kills,now){
  const g=battle(p,trial);
  g.kills=kills;g.endless.peak=45;
  return finishEndless(g,now);
}
function tick(g,n){
  for(let i=0;i<n;i++)g.tick(1/120);
}

test('rage needs a continuous streak and reduces both remaining and future art delays for 8 seconds',()=>{
  const g=battle(),s=g.endless,t=g.time;
  const delay=g.artDelay(12);
  s.chain=399;g.combo=399;g.chain=t-2.21;
  g.damage(g.mobs[0],1e5,-1);
  assert.equal(s.chain,1);
  assert.equal(s.rages,0);
  s.chain=399;g.combo=399;g.cds[13]=t+5;g.cds[dashId]=t+3;
  g.damage(g.mobs[1],1e5,-1);
  assert.equal(s.raging,t+8);
  assert.equal(g.cds[13],t+1.5);
  assert.equal(g.cds[dashId],t+3);
  g.stance(12,g.mobs[3],0,.2,.1);
  assert.equal(g.cds[12],t+delay*.3);
  g.damage(g.mobs[2],1e5,-1);
  assert.equal(s.chain,0);
  assert.equal(s.rages,1);
  g.time=t+8;
  assert.equal(g.artDelay(12),delay);
  g.damage(g.mobs[3],1e5,-1);
  assert.equal(s.chain,1);
  g.begin(true);
  assert.equal(g.endless,null);
  assert.equal(g.artDelay(12),delay);
});

test('one intruder per thousand with locked telegraphs, swept dash hit and single damage per pattern',()=>{
  const g=battle(),s=g.endless;
  let hits=0;
  g.hurtHero=()=>hits++;
  for(let n=1;n<=4;n++){
    g.kills=n*1000-1;refillEndless(g);
    assert.equal(s.arrivals,n-1);
    g.kills++;refillEndless(g);refillEndless(g);
    assert.equal(s.arrivals,n);
    const e=g.mobs.find(e=>e.intruder&&!e.intruder.round);
    const mode=(n-1)%3;
    assert.equal(e.intruder.id,mode);
    stepIntruder(g,e,0);
    const zones=e.intruder.pattern.zones;
    assert.equal(zones.length,[1,3,7][mode]);
    g.time=zones[0].impact-.01;stepIntruder(g,e,.01);
    assert.equal(hits,n-1);
    g.time=zones[0].impact+.2;stepIntruder(g,e,.21);
    if(mode===0)assert.equal(e.x,zones[0].ex);
    assert.equal(hits,n);
    g.time=zones.at(-1).impact+.3;stepIntruder(g,e,.1);
    assert.equal(hits,n);
    g.damage(e,1e7,12);
    assert.equal(s.defeated,n);
    assert.equal(s.ascended,g.time+5);
  }
  assert.ok(g.mobs.some(e=>!e.intruder&&e.hp>0));
});

test('transcendent crosscut lands after release, uses a fixed center and records its damage separately',()=>{
  const g=battle(),t=g.time;
  g.endless.ascended=t+1;
  const [a,b]=g.mobs;
  const mark={x:g.hero.x,y:g.hero.y};
  for(const [e,dx] of [[a,100],[b,220]]){
    e.x=mark.x+dx;e.y=mark.y;e.speed=0;e.hp=e.max=10000;e.next=Infinity;
  }
  const opts={wind:.1,id:12,target:mark,a:0};
  ascendedCast(g,{...opts,id:5});
  ascendedCast(g,{...opts,cancelled:true});
  ascendedCast(g,opts);
  tick(g,16);
  assert.equal(g.fx.filter(f=>f.type==='starCut').length,1);
  mark.x+=220;
  tick(g,14);assert.equal(a.hp,10000);
  tick(g,5);assert.ok(a.hp<10000);assert.equal(b.hp,10000);
  const r=battleReport(g);
  assert.ok(r.phases[0].rows.some(row=>row[0]==='ascend'));
  assert.equal(sourceName('ascend',r),'초월검기');
  assert.deepEqual(readHistory([r]),[r]);
  g.time=t+1;
  const pending=g.tickets.length;
  ascendedCast(g,opts);
  assert.equal(g.tickets.length,pending);
});

test('weekly modifiers rotate on Monday midnight KST and apply to live combat',()=>{
  assert.equal(weekAt(mon-1)+1,weekAt(mon));
  const names=new Set();
  for(let k=0;k<4;k++){
    const g=battle(fresh(),weeklyTrial(mon+k*7*day)),s=g.endless;
    names.add(s.rule.name);
    assert.ok(battleReport(g).title.includes(s.rule.name));
    if(s.rule.charge){
      s.charge=35;advanceEndless(g);
      assert.equal(s.bursts,1);
    }else if(s.rule.ascend){
      g.kills=1000;refillEndless(g);g.time++;
      g.damage(g.mobs.find(e=>e.intruder),1e7,12);
      assert.equal(s.ascended,g.time+8);
    }else{
      g.chain=g.time;g.combo=s.chain=(s.rule.chain||400)-1;
      g.damage(g.mobs[0],1e5,-1);
      assert.equal(s.raging,g.time+(s.rule.rage||8));
    }
  }
  assert.equal(names.size,4);
});

test('weekly and standard records stay separate, with single, atomic claims and no late score carryover',()=>{
  const p=fresh(),a=weeklyTrial(mon),week=a.week,coins=p.stones;
  const general=record(p,endlessTrial,11000,mon);
  assert.equal(general.unlocked.length,3);
  assert.equal(claimPrize(p,week,0,ok,mon),null);
  record(p,a,3000,mon);
  const before=structuredClone(p);
  assert.equal(claimPrize(p,week,0,fail,mon),null);
  assert.deepEqual(before,p);
  assert.equal(claimPrize(p,week,0,ok,mon),500);
  assert.equal(claimPrize(p,week,0,ok,mon),null);
  assert.equal(claimPrize(p,week,2,ok,mon),null);
  assert.equal(record(p,a,1800,mon).record,false);
  record(p,a,8000,mon);
  for(const i of [1,2,3])assert.equal(claimPrize(p,week,i,ok,mon),prizes[i].stones);
  assert.equal(p.stones,coins+5000);
  assert.equal(p.endlessBest.kills,11000);
  const next=mon+7*day;
  assert.equal(record(p,a,9900,next).expired,true);
  assert.equal(p.endlessSeason.best,null);
  assert.equal(p.endlessSeason.high,11000);
  assert.equal(claimPrize(p,week,0,ok,next),null);
  record(p,weeklyTrial(next),1000,next);
  assert.equal(claimPrize(p,week,0,ok,next),null);
  assert.equal(claimPrize(p,week+1,0,ok,next),500);
});

test('claim indicators match the buttons and old records count towards mutually exclusive titles',()=>{
  const p=fresh();
  p.round=2;p.step=5;
  p.endlessBest={kills:10100,time:42,peak:158};
  assert.equal(seasonFor(p).high,10100);
  assert.equal(wearHonor(p,3,ok),false);
  assert.equal(wearHonor(p,2,fail),false);
  assert.equal(wearHonor(p,2,ok),true);
  assert.equal(p.endlessSeason.title,2);
  p.bounty.titles.push(0);
  assert.ok(equipBounty(p,'title',0,ok));
  assert.equal(p.endlessSeason.title,null);
  assert.ok(wearHonor(p,1,ok));
  assert.equal(p.bounty.title,null);
  const now=Date.now();
  record(p,weeklyTrial(now),1000,now);
  assert.ok(weeklyNotice(p));
  assert.match(village(p),/toEndless notify/);
  assert.match(scoreCard(p,null,'weekly'),/arenaGift:0" class="notify"/);
  assert.equal(claimPrize(p,weekAt(now),0,ok,now),500);
  assert.equal(weeklyNotice(p),false);
  assert.doesNotMatch(village(p),/toEndless notify/);
  const rollover=seasonFor(p,now+7*day);
  assert.equal(rollover.title,1);
  const running=structuredClone(p);
  resetPeriods(running,now+7*day);
  assert.deepEqual(running.endlessSeason,rollover);
  assert.deepEqual(running.endlessBest,p.endlessBest);
  assert.ok(wearHonor(p,1,ok));
  assert.equal(p.endlessSeason.title,null);
});
