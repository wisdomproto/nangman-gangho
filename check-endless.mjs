import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh,save,restore,resetProgress} from './progress.js';
import {battleReport,rememberBattle,readHistory} from './tactics.js';
import {village} from './village.js';
import {sourceName} from './damage-source.js';
import {remaining} from './challenge.js';
import {endlessTrial,chargeCost,crowdLimit,waveSize,finishEndless,readBest} from './endless.js';

const run=p=>new Battle(p,undefined,undefined,true,endlessTrial,{live:true});
function seeded(t){
  let v=523;
  t.mock.method(Math,'random',()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296));
}
function tick(g,count){
  for(let i=0;i<count;i++)g.tick(1/120);
}

test('solo survival opens in town and advances without a clock, a clean-up pause or a gate reward',t=>{
  seeded(t);
  const p=fresh();
  assert.doesNotMatch(village(p),/data-do="endless"/);
  p.round=2;p.step=5;
  assert.match(village(p),/data-do="endless">무한 연무대/);
  p.routes.endless=1;
  const before=structuredClone(p),g=run(p);
  assert.equal(g.loadout.preset,1);
  assert.equal(g.mobs.length,64);
  const {x,y}=g.hero;
  assert.equal(new Set(g.mobs.map(e=>Math.round(Math.atan2(e.y-y,e.x-x)*4/Math.PI)&7)).size,8);
  g.time=g.lane.entry+200;g.cooldown=Infinity;
  assert.equal(g.elapsed(),200);
  assert.equal(remaining(g),Infinity);
  for(const e of g.mobs)g.damage(e,1e4,-1);
  tick(g,1);
  assert.equal(g.state,'fight');
  assert.ok(g.mobs.length>=36);
  assert.equal(g.kills,64);
  assert.equal(g.endless.bursts,1);
  assert.deepEqual(p,before);
  g.begin(true);
  assert.ok(g.hunt&&!g.endless&&!g.lane);
  assert.equal(g.kills,0);
  assert.equal(g.loadout.preset,0);
  assert.ok(!g.fx.length);
});

test('tempest follows the expanding wave, hits once and cannot recharge itself',t=>{
  seeded(t);
  const g=run(fresh());
  // Isolate the shock wave from the starter set's eighth-hit crosscut.
  g.outfit=null;g.time=g.lane.entry;g.status.crit=0;g.cooldown=Infinity;
  const [near,far,...pack]=g.mobs;
  for(const [e,offset] of [[near,85],[far,325]]){
    e.x=g.hero.x+offset;e.y=g.hero.y;e.hp=e.max=500;e.speed=0;e.next=Infinity;
  }
  for(const e of pack.slice(0,chargeCost-1))g.damage(e,1e4,12);
  tick(g,1);assert.equal(g.endless.bursts,0);
  g.damage(pack[chargeCost-1],1e4,12);
  tick(g,17);
  assert.equal(g.endless.bursts,1);
  assert.ok(near.hp<500);
  const after=near.hp;
  assert.equal(far.hp,500);
  tick(g,36);
  assert.equal(far.hp,after);
  assert.equal(near.hp,after);
  assert.ok(g.kills>chargeCost);
  assert.equal(g.endless.charge,0);
  const r=battleReport(g);
  assert.equal(r.counters,1);
  assert.equal(r.phases.length,1);
  assert.ok(r.phases[0].rows.some(row=>row[0]==='tempest'));
  assert.equal(sourceName('tempest',r),'폭풍진');
  assert.deepEqual(readHistory([r]),[r]);
});

test('crowd grows to the cap, pressure rises and a full starter run saves only local records',t=>{
  seeded(t);
  const p=fresh(),base=structuredClone(p);
  const g=run(p);
  let peak=0;
  for(let i=0;i<120*110&&g.state==='fight';i++){
    tick(g,1);
    peak=Math.max(peak,g.mobs.length);
    assert.ok(g.mobs.length<=crowdLimit&&g.mobs.length>0);
  }
  assert.equal(g.state,'lost');
  assert.equal(g.reason,'체력 소진');
  assert.equal(peak,crowdLimit);
  assert.ok(g.kills>=waveSize*3);
  assert.equal(g.endless.wave,1+Math.floor(g.kills/waveSize));
  assert.ok(g.endless.peak>=50);
  assert.deepEqual(p,base);
  const result=finishEndless(g);
  assert.ok(result.record);
  assert.equal(p.endlessBest.kills,g.kills);
  rememberBattle(g,false);
  assert.equal(p.battleLog[0].kills,g.kills);
  assert.equal(p.battleLog[0].time,result.time);
  const {endlessBest}=p;
  g.begin(true,true,endlessTrial);
  assert.equal(g.endless.bursts,0);
  assert.equal(g.hero.hp,g.status.max);
  assert.equal(finishEndless(g).record,false);
  assert.deepEqual(p.endlessBest,endlessBest);
  const store=new Map();
  const old=globalThis.localStorage;
  globalThis.localStorage={getItem:key=>store.get(key),setItem:(key,data)=>store.set(key,data)};
  try{
    assert.ok(save(p));
    const loaded=restore();
    assert.deepEqual(loaded.endlessBest,endlessBest);
    assert.equal(loaded.battleLog[0].route,'endless');
    resetProgress(loaded);
    assert.equal(loaded.endlessBest,null);
  }finally{globalThis.localStorage=old}
  for(const bad of [undefined,{kills:8,time:Infinity,peak:3},{kills:45,time:3,peak:50},'invalid']){
    assert.equal(readBest(bad),null);
  }
});
