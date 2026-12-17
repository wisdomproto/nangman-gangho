import assert from 'node:assert/strict';
import test from 'node:test';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {dungeon,complete} from './economy.js';
import {remaining} from './challenge.js';
import {arenaReady,arenaAction} from './arena.js';

function enter(kind,level=1,auto=false){
  const p=fresh();p.auto=auto;
  const g=new Battle(p);
  g.begin(true,true,dungeon(kind,level));
  g.status.crit=0;
  return g;
}
function until(g,predicate){
  for(let i=0;i<120*36;i++){
    if(predicate())return;
    if(!['fight','clear'].includes(g.state))break;
    g.tick(1/120);
  }
  assert.fail(`Condition missed at ${g.time}s (${g.state}, ${g.reason})`);
}
test('Vault raids approach from four sides, ring interrupts and repels them, then recharges',()=>{
  const g=enter('gold'),a=g.arena,v=a.vault,before=structuredClone(g.p);
  assert.equal(remaining(g),30);
  assert.equal(arenaAction(g),false);
  assert.equal(g.mobs.length,9);
  assert.equal(new Set(g.mobs.map(e=>Math.sign(e.x-a.x)+2*Math.sign(e.y-a.y))).size,4);
  g.input={x:0,y:-1};
  until(g,()=>g.mobs.some(e=>e.cast&&!e.cast.done));
  const raider=g.mobs.find(e=>e.cast),distance=()=>Math.hypot(raider.x-v.x,raider.y-v.y),start=distance();
  assert.ok(g.hero.y<v.y-150);
  assert.equal(arenaAction(g),true);
  assert.equal(arenaAction(g),false);
  assert.ok(g.mobs.every(e=>!e.cast&&e.stun>g.time));
  until(g,()=>g.time>a.ring+.38);
  assert.ok(distance()>start+40);
  assert.equal(v.hp,v.max);
  assert.equal(arenaReady(g),false);
  until(g,()=>arenaReady(g));
  assert.ok(g.time>=a.ring+5&&g.time<a.ring+5.01);
  assert.ok(a.wave>=2&&g.mobs.length>9);
  assert.deepEqual(g.p,before);
});
test('A broken vault ends the trial with the hero still alive, without spending a key',()=>{
  const g=enter('gold',5),before=structuredClone(g.p);
  until(g,()=>g.state==='lost');
  assert.equal(g.reason,'금고 파괴');
  assert.equal(g.hero.hp,g.status.max);
  assert.equal(g.arena.vault.hp,0);
  assert.deepEqual(g.p,before);
  g.begin(true,true,null,.84);
  assert.equal(g.arena,null);
  assert.equal(arenaAction(g),false);
  until(g,()=>g.time>=g.lane.opened+.75);
  assert.equal(remaining(g),30);
  assert.equal(g.lane.groups.length,4);
});
test('Duel counters require timing, remove the pending hit and amplify damage during stagger only',()=>{
  const g=enter('xp'),boss=g.boss,hp=g.hero.hp;
  assert.equal(g.total,1);
  until(g,()=>boss.cast);
  assert.equal(arenaAction(g),false);
  const first=boss.cast;
  until(g,()=>g.time>=first.impact);
  assert.ok(g.hero.hp<hp);
  assert.equal(arenaAction(g),false);
  until(g,()=>arenaReady(g));
  const hit=boss.cast.zone,health=g.hero.hp;
  assert.notEqual(hit.id,first.zone.id);
  assert.equal(arenaAction(g),true);
  assert.equal(arenaAction(g),false);
  assert.equal(g.arena.counters,1);
  assert.ok(!g.lane.hazards.includes(hit));
  assert.equal(boss.cast,null);
  const damage=()=>{
    const previous=boss.hp;
    g.damage(boss,20,-1);
    return previous-boss.hp;
  };
  assert.equal(damage(),33);
  until(g,()=>g.time>=g.arena.counterAt+1.8);
  assert.equal(g.hero.hp,health);
  assert.equal(damage(),20);
  g.begin(true);
  assert.equal(g.arena,null);
  assert.equal(g.boss,null);
});
test('A finishing counter just before timeout locks in the clear immediately',()=>{
  const g=enter('xp');
  until(g,()=>arenaReady(g));
  g.lane.finish=g.time+1/240;
  g.boss.hp=1;
  assert.equal(arenaAction(g),true);
  assert.equal(g.state,'clear');
  assert.equal(arenaAction(g),false);
  until(g,()=>g.state==='won');
  assert.equal(g.kills,1);
  assert.ok(remaining(g)>0);
});
test('A moving thief can be bound, taking more damage, before the next thief arrives',()=>{
  for(const timed of [false,true]){
    const g=enter('chase'),a=g.arena,e=a.target;
    until(g,()=>arenaReady(g)&&(!timed||g.time>=e.flight?.at));
    if(timed)assert.ok(e.moving);
    assert.equal(arenaAction(g),true);
    assert.equal(arenaAction(g),false);
    const {x,y,hp}=e;
    assert.ok(Math.abs(e.bound-g.time-(timed?3:1.65))<.01);
    g.damage(e,20);
    assert.equal(hp-e.hp,29);
    until(g,()=>g.time>=e.boundAt+.3);
    assert.deepEqual([e.x,e.y],[x,y]);
    g.damage(e,5000);
    until(g,()=>a.wave===2);
    assert.equal(g.state,'fight');
    assert.equal(g.mobs.length,1);
    assert.notEqual(e,a.target);
    assert.equal(g.kills,1);
    assert.equal(a.wave,2);
  }
});
test('A boulder targets the old position. Moving away, staying and smashing have distinct outcomes',()=>{
  for(const action of ['move','stay','smash']){
    const g=enter('mine'),a=g.arena,hp=g.hero.hp;
    g.cooldown=100;
    until(g,()=>!!a.rock);
    const r=a.rock;
    assert.equal(arenaAction(g),false);
    if(action==='move')g.input.x=1;
    until(g,()=>arenaReady(g));
    if(action==='smash'){
      assert.equal(arenaAction(g),true);
      assert.equal(arenaAction(g),false);
    }
    until(g,()=>g.time>r.impact+.1);
    assert.equal(g.hero.hp<hp,action==='stay');
    assert.equal(a.counters,action==='smash'?1:0);
    for(const e of g.mobs)assert.equal(e.max-e.hp,action==='smash'?68:0);
  }
});
test('Smashing the last veins settles once. Failing to mine spends no keys',()=>{
  const g=enter('mine'),before=structuredClone(g.p);
  until(g,()=>arenaReady(g));
  for(const e of g.mobs)e.hp=1;
  assert.ok(arenaAction(g));
  assert.equal(g.state,'clear');
  assert.equal(g.kills,4);
  assert.equal(arenaAction(g),false);
  assert.deepEqual(g.p,before);
  const loss=enter('mine',3);
  until(loss,()=>loss.state==='lost');
  assert.deepEqual(loss.p,before);
});
test('All first floors can be cleared on auto, with one payout and no campaign progression',()=>{
  for(const kind of ['gold','xp','chase','mine']){
    const g=enter(kind,1,true),p=g.p,before=structuredClone(p);
    until(g,()=>g.state==='won');
    assert.equal(g.kills,g.total);
    assert.ok(remaining(g)>0);
    assert.deepEqual(p,before);
    assert.equal(complete(p,kind,1),g.trial.first);
    assert.equal(complete(p,kind,1),0);
    assert.equal(p.activities.keys[kind],before.activities.keys[kind]);
    assert.equal(p.step,before.step);
  }
});
