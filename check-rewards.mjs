import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,gain,collectHunt,huntRoom} from './progress.js';
import {available,rewardTicket} from './economy.js';
import {remaining,reviveGate} from './challenge.js';
import {presentRewarded} from './rewarded.js';
import {activities} from './activities.js';

test('A failed ad save or a cancelled watch leaves the daily limit and wallet untouched',()=>{
  let tick,canSave=false;
  const p=fresh(),stones=p.stones;
  const element={style:{}};
  globalThis.document={hidden:false,getElementById:()=>element};
  globalThis.window={document,location:{hostname:'127.0.0.1'},
    requestAnimationFrame(fn){tick=fn;return 1},cancelAnimationFrame(){}};
  const events=activities({p,save:()=>canSave,show(){},refresh(){},sound(){},view:{querySelector:()=>null}});
  const finish=()=>{for(let n=1;n<45;n++)tick(n*100)};
  events.command('watch:stones');
  events.command('skip');finish();
  assert.equal(available(p,'stones'),5);
  events.command('watch:stones');finish();
  assert.equal(p.stones,stones);assert.equal(available(p,'stones'),5);
  canSave=true;
  events.command('watch:stones');finish();
  assert.equal(p.stones,stones+1000);assert.equal(available(p,'stones'),4);
});

import {Battle} from './combat.js';

test('Timed boosts extend duration and expire without changing the hunting limit',()=>{
  const p=fresh(),t=Date.now();
  for(const id of ['training','fortune','fortune'])assert.ok(rewardTicket(p,id,t).grant(t));
  assert.equal(available(p,'training',t),0);
  assert.equal(available(p,'fortune',t),1);
  assert.equal(p.activities.fortune,t+3600000);
  const room=huntRoom(p);
  gain(p,false,true,t);
  assert.equal(p.huntLoot.coins,4);
  assert.equal(p.xp,10);
  assert.equal(huntRoom(p),room-10);
  gain(p,false,true,t+1);
  assert.equal(p.huntLoot.coins,8);
  const before=p.coins;
  gain(p,false,false,t+3600000);
  assert.equal(p.coins,before+2);
  assert.equal(p.xp,22);
});

test('Double loot pays once, respects cap, and requires a chest',()=>{
  const p=fresh(),t=Date.now();
  assert.equal(rewardTicket(p,'double'),null);
  assert.equal(collectHunt(p,t,true),null);
  globalThis.localStorage={setItem(){}};
  Object.assign(p.huntLoot,{target:5,kills:5,xp:4,ore:3,coins:8,stones:2});
  p.xp+=huntRoom(p)-1;
  const ticket=rewardTicket(p,'double',t,true);
  assert.ok(ticket.grant(t));
  assert.deepEqual(collectHunt(p,t,true),{xp:5,ore:6,coins:16,stones:4});
  assert.equal(huntRoom(p),0);
  assert.equal(collectHunt(p,t,true),null);
  assert.equal(available(p,'double',t),2);
});

test('A single gate revive keeps enemies and wave for both timeout and death',()=>{
  for(const seconds of [0,9]){
    const g=new Battle(fresh(),undefined,undefined,true);
    assert.equal(reviveGate(g),false);
    const mobs=g.mobs,group=g.lane.group;
    g.lane.frozen=.125;g.time=g.lane.finish-seconds-g.lane.frozen;
    g.state='lost';g.hero.hp=0;g.lane.stop=g.time;
    g.trial={kind:'gold'};assert.equal(reviveGate(g),false);g.trial=null;
    assert.ok(reviveGate(g));
    assert.equal(remaining(g),seconds+10);
    assert.equal(g.hero.hp,g.status.max);
    assert.equal(g.hero.guard,g.time+2);
    assert.equal(g.mobs,mobs);assert.equal(g.lane.group,group);
    g.tick(1/120);assert.equal(g.state,'fight');
    g.state='lost';assert.equal(reviveGate(g),false);
  }
});

test('Local promo counts visible frames only and cancels without a grant',()=>{
  let tick,grants=0;
  const host={location:{hostname:'localhost'},document:{hidden:true},
    requestAnimationFrame:fn=>{tick=fn;return 1},cancelAnimationFrame(){}};
  const ended=[];
  const start=()=>presentRewarded('stones',{progress(){},grant(){grants++;return true},finish:s=>ended.push(s)},host);
  const cancel=start();
  for(let t=100;t<=5000;t+=100)tick(t);
  assert.equal(grants,0);
  cancel();tick(5100);
  assert.deepEqual(ended,['skipped']);
  host.document.hidden=false;start();
  for(let t=100;t<=4500;t+=100)tick(t);
  assert.equal(grants,1);
  assert.deepEqual(ended,['skipped','granted']);
});
