import assert from 'node:assert/strict';
import test from 'node:test';
import {gearArts,firstRelic,fullSet,setOwned} from './gear-arts.js';
import {Battle} from './combat.js';
import {battleReport,readHistory} from './tactics.js';
import {sourceName} from './damage-source.js';
import {bountyRun,wanted,readBounty,finishBounty} from './bounty.js';
import {journeyWeek} from './journey.js';
import {resetPeriods} from './economy.js';
import {fresh,save,restore,saveKey,gear,equipment,inventoryOrder,craftRelic,equipSet,equip,gearGrade,gearLine,canFuse,draw,stats} from './progress.js';
import {trainingMatch} from './training.js';
import {setScene} from './set-demo.js';

const commit=()=>true;
function player(id){
  const p=fresh();
  p.round=2;
  if(id>=firstRelic)p.bounty.souls=4;
  for(let s=0;s<4;s++){
    if(id>=firstRelic)assert.ok(craftRelic(p,s,id,commit));
    else p.bag[s][id]=1;
  }
  if(id)assert.ok(equipSet(p,id));
  return p;
}
function dummy(id,mode='boss'){
  const m=trainingMatch(player(id),0,mode);
  const g=m.game;
  g.cooldown=Infinity;g.p.auto=false;g.status.crit=0;
  for(const e of g.mobs){e.hp=e.max=1e9;e.speed=0}
  return m;
}
test('All 42 sets have distinct names, legal weapons, a four-piece trigger and a working isolated reel',()=>{
  assert.equal(gear.flat().length,144);
  assert.equal(new Set(equipment.flat()).size,168);
  assert.equal(new Set(gearArts.map(a=>a.name)).size,42);
  assert.equal(new Set(gearArts.map(a=>a.set)).size,42);
  for(const art of gearArts){
    const p=player(art.id),before=structuredClone(p);
    assert.ok([0,1,2].includes(gearLine(art.id)));
    assert.ok(Number.isFinite(stats(p).strength));
    assert.equal(fullSet(p.wear),art);
    assert.equal(fullSet([art.id,art.id,art.id]),null);
    assert.equal(fullSet([art.id,art.id,art.id,(art.id+1)%36]),null);
    const {match}=setScene(p,art.id);
    const report=match.step(315),key='set:'+art.id;
    assert.ok(report.rows[key]?.damage>0,art.name);
    assert.equal(sourceName(key,p),art.name);
    assert.deepEqual(p,before);
  }
});
test('A pending spirit cannot move to another outfit or wave, and normal refresh preserves its progress',()=>{
  const m=dummy(2),g=m.game;
  g.cast(12,g.boss);g.cooldown=Infinity;
  m.step(32);
  const dragon=g.fx.find(f=>f.rig);
  assert.ok(dragon&&dragon.rig.path.length>2);
  assert.ok(Number.isFinite(dragon.rig.path.at(-1).x));
  const active=g.outfit;
  g.refresh();
  assert.equal(g.outfit,active);
  equip(g.p,1,0);g.refresh();
  assert.equal(g.outfit,null);assert.ok(!g.fx.some(f=>f.rig));
  equip(g.p,1,2);g.refresh();m.step(90);
  assert.equal(m.report.rows['set:2'],undefined);
  const next=dummy(2);
  next.game.cast(12,next.game.boss);next.game.cooldown=Infinity;
  next.step(32);next.game.lane.group++;
  assert.equal(next.step(90).rows['set:2'],undefined);
});
test('A lone boss takes three bolts, a group takes five, and secondary hits never count toward the next volley',()=>{
  for(const mode of ['boss','pack']){
    const m=dummy(28,mode),g=m.game;
    for(let i=0;i<5;i++)g.damage(g.mobs[0],3);
    g.refresh();
    assert.equal(g.outfit.hits,5);
    g.damage(g.mobs[0],5,-1,{credit:'career',discipline:true});
    g.damage(g.mobs[0],5,3,{periodic:true});
    assert.equal(g.outfit.hits,5);
    g.damage(g.mobs[0],3);
    assert.equal(m.step(120).rows['set:28'].hits,mode==='boss'?3:5);
    assert.equal(g.outfit.hits,0);
  }
});
test('Inferno drops one meteor and exactly three aftershocks, separate from bear tremors',()=>{
  const m=dummy(35),g=m.game;
  g.outfit.hits=1;g.cast(12,g.boss);g.cooldown=Infinity;
  assert.equal(m.step(210).rows['set:35'].hits,4);
});
test('Frost immobilizes only ordinary enemies and violet qi shortens running timers only',()=>{
  for(const mode of ['boss','pack']){
    const m=dummy(8,mode),g=m.game,e=g.mobs[0];
    g.setSeed=0;g.damage(e,1);m.step(2);
    assert.equal(e.frozen>g.time,mode==='pack');
    assert.equal(m.report.rows['set:8'].hits>0,true);
  }
  const m=dummy(3),g=m.game;
  g.cds[0]=5;g.cds[3]=.5;
  g.damage(g.boss,1);m.step(1);
  assert.equal(g.cds[0],4.2);
  assert.equal(g.cds[3],g.time);
  assert.equal(g.cds[2],0);
  g.damage(g.boss,1);m.step(1);
  assert.equal(g.cds[0],4.2);
});
test('Set damage keeps its own row through the live battle report and history validator',()=>{
  const g=new Battle(player(3),undefined,undefined,false,null,{live:true});
  g.cooldown=Infinity;
  const e=g.spawn({x:g.hero.x+48,y:g.hero.y},0,false);
  e.hp=e.max=1e5;g.damage(e,1);g.tick(1/120);
  const report=battleReport(g);
  assert.ok(report.phases[0].rows.find(([key,n])=>key==='set:3'&&n>0));
  assert.deepEqual(readHistory([report]),[report]);
});
test('Crafting unlocks at the ending, is atomic, cannot duplicate or spend on failure and survives round changes',()=>{
  const p=fresh();p.step=99;p.bounty.souls=4;
  assert.equal(inventoryOrder(p).length,36);
  assert.equal(craftRelic(p,0,41,commit),false);
  p.won=true;
  assert.equal(inventoryOrder(p).length,42);
  for(const id of [35,42,37.5,'36'])assert.equal(craftRelic(p,0,id,commit),false);
  assert.equal(craftRelic(p,4,41,commit),false);
  assert.equal(craftRelic(p,0,41,()=>false),false);
  assert.equal(setOwned(p,41),0);
  for(let s=0;s<4;s++){
    assert.equal(equipSet(p,41),false);
    assert.ok(craftRelic(p,s,41,commit));
    assert.equal(craftRelic(p,s,41,commit),false);
    assert.equal(p.bounty.souls,3-s);
    assert.equal(setOwned(p,41),s+1);
  }
  assert.equal(craftRelic(p,0,40,commit),false);
  assert.deepEqual(p.wear,[0,0,0,0]);
  assert.ok(equipSet(p,41));assert.equal(canFuse(41,3,200),false);
  assert.equal(gearGrade(41),5);
  p.round++;p.step=0;p.won=false;
  const store=new Map();
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  assert.ok(save(p));const next=restore();
  assert.deepEqual(next.wear,p.wear);assert.deepEqual(next.bag,p.bag);
  assert.equal(next.bounty.souls,0);
  const old=JSON.parse(store.get(saveKey));
  old.bag=old.bag.map(row=>row.slice(0,36));old.wear.fill(0);delete old.bounty.souls;
  save(old);assert.equal(restore().bounty.souls,0);
  delete globalThis.localStorage;
});
test('Weekly sweep pays 1+1+2 exactly once with carried crafting stones and old-save credit',()=>{
  const monday=Date.parse('2031-01-06T10:00:00+09:00'),later=monday+7*86400000;
  const p=player(0);p.bounty=readBounty({},monday);
  const runs=wanted(journeyWeek(monday)).map(id=>bountyRun(p,id,monday));
  assert.equal(finishBounty(p,runs[0],22,()=>false,monday),null);
  assert.equal(p.bounty.souls,0);
  for(const [i,run] of runs.entries()){
    assert.equal(finishBounty(p,run,22,commit,monday).earned,i===2?2:1);
    assert.equal(finishBounty(p,run,21,commit,monday).earned,0);
  }
  assert.equal(p.bounty.souls,4);
  const legacy=structuredClone(p.bounty);delete legacy.souls;
  assert.equal(readBounty(legacy,monday).souls,4);
  assert.equal(readBounty(legacy,later).souls,0);
  assert.ok(craftRelic(p,3,39,commit));
  resetPeriods(p,later);
  assert.deepEqual(p.bounty.best,{});assert.equal(p.bounty.souls,3);
  assert.deepEqual(p.bounty,readBounty(p.bounty,later));
});
test('The workshop never enters the summon pool even at the top roll in round two',t=>{
  const p=player(41);p.level=200;p.stones=100000;
  const previous=globalThis.localStorage;
  globalThis.localStorage={setItem(){}};
  t.after(()=>{if(previous)globalThis.localStorage=previous;else delete globalThis.localStorage;});
  t.mock.method(Math,'random',()=>.999999);
  const items=draw(p,10);
  assert.equal(items.length,10);
  assert.ok(items.every(r=>r.grade===5&&r.id===firstRelic-1));
  assert.equal(setOwned(p,41),4);
});
