import assert from 'node:assert/strict';
import test from 'node:test';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {fieldHealth} from './hunt.js';
import {bounds} from './terrain.js';
import {viewRect} from './render.js';
import {constrain,remaining} from './challenge.js';

function seed(t){
  let state=179;
  t.mock.method(Math,'random',()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296));
}

test('an elite replaces one enemy at each pass without changing the wave or field population',t=>{
  seed(t);
  const passes=[24,26,28,32,34,36,38,42,44,46,48,49,52,53,56,64];
  for(let step=0;step<100;step++){
    const p=fresh();p.step=step;
    const g=new Battle(p,undefined,undefined,true);
    const group=g.mobs.filter(e=>e.guardCaptain);
    assert.equal(group.length,Number(passes.includes(step+1)));
    if(group.length){
      assert.equal(g.mobs.length,g.lane.groups[0]);
      assert.equal(group[0].max,g.lane.stats.guard);
      assert.ok(group[0].max>g.lane.stats.common*10);
      g.begin(true);
      assert.ok(!g.mobs.some(e=>e.guardCaptain));
    }
  }
});

test('closer campaign camera still shows the back row, keeps the hero in frame and allows sidesteps',t=>{
  seed(t);
  for(let step=0;step<100;step++){
    const p=fresh();p.step=step;
    const g=new Battle(p,undefined,undefined,true);
    while(g.time+1/120<g.lane.entry)g.tick(1/120);
    assert.equal(remaining(g),30);
    const {x,vw,y,vh}=viewRect(g,390,844);
    // 20% closer across all ten chapters, with the same room for lateral movement.
    assert.ok(Math.abs(vw-(840+8*Math.floor(step/10))/1.2)<.1);
    const start=(g.hero.x-x)/vw;
    assert.ok(start>.15&&start<.22);
    assert.ok(g.mobs.every(e=>e.x+e.r<x+vw&&e.x-e.r>x));
    assert.ok(g.mobs.every(e=>e.y-e.size>y&&e.y<y+vh));
    for(const sign of [-1,1]){
      g.hero.y=g.lane.midY+sign*200;
      constrain(g,g.hero);
      assert.equal(g.hero.y,g.lane.midY+sign*112);
      g.camera.x=g.hero.x+sign*1200;
      for(const [w,h] of [[320,568],[390,844],[844,390]]){
        const rect=viewRect(g,w,h);
        assert.ok(g.hero.x-65>rect.x&&g.hero.x+65<rect.x+rect.vw);
        assert.ok(g.hero.y-115>rect.y&&g.hero.y+20<rect.y+rect.vh);
      }
    }
  }
});

test('the starter field stays small and later chapters send bigger real packs',t=>{
  seed(t);
  for(let chapter=0;chapter<10;chapter++){
    const p=fresh();
    p.step=chapter*10;
    const g=new Battle(p);
    const counts=g.hunt.groups.map(c=>c.live);
    assert.equal(counts.length,11);
    assert.equal(counts.reduce((a,b)=>a+b),g.mobs.length);
    if(!chapter)assert.ok(counts.every(n=>n>=7&&n<=10));
    if(chapter===9){
      assert.ok(counts.every(n=>n>=33&&n<=48));
      assert.equal(counts.filter(n=>n>=45).length,2);
    }
    for(const c of g.hunt.groups){
      const pack=g.mobs.filter(e=>e.camp===c);
      assert.equal(pack.length,c.live);
      assert.ok(pack.filter(e=>!e.footSoldier).length<=12);
      assert.ok(pack.every(e=>!e.footSoldier||e.kind===0));
    }
  }
});

test('field health rises by stage, with light reinforcements and fixed targets independent of equipment',t=>{
  seed(t);
  for(let step=0;step<100;step++){
    const hp=fieldHealth(step,1);
    const [normal,light,heavy]=hp;
    assert.ok(light<normal&&normal<heavy);
    assert.ok(hp.every((v,i)=>v<fieldHealth(step,2)[i]));
    if(step)assert.ok(hp.every((v,i)=>v>fieldHealth(step-1,1)[i]));
  }
  const p=fresh();p.step=99;
  const g=new Battle(p),hp=fieldHealth(99,1);
  for(const e of g.mobs)assert.equal(e.max,hp[e.footSoldier?1:e.kind]);
  p.level=174;p.wear.fill(5);g.refresh();
  const e=g.mobs.find(e=>e.kind===2);
  assert.equal(e.max,hp[2]);
  g.status.crit=0;g.status.attack=1;
  g.damage(e,28,-1);
  assert.equal(e.max-e.hp,28);
  g.damage(e,100,12);
  assert.equal(e.max-e.hp,248);
  g.begin(true,true);
  const guard=g.mobs[0];
  g.status.crit=0;g.status.attack=1;
  g.damage(guard,100,12);
  assert.equal(guard.max-guard.hp,100);
});

test('even a starter weapon can sweep the outer rank with a late-game deck',t=>{
  seed(t);
  const p=fresh();
  p.step=98;p.level=174;p.owned.fill(1);p.decks[0]=[1,3,2,46,45,44,43,42];
  const g=new Battle(p);
  let best=0;
  for(let i=0;i<120*24;i++){
    g.tick(1/120);
    best=Math.max(best,g.sweep?.count||0);
  }
  assert.ok(best>=25);
  assert.ok(g.kills>0&&g.kills===p.fieldKills);
});

test('automatic sweeps keep moving, respawning and crediting every kill once',t=>{
  seed(t);
  const p=fresh();
  p.step=98;p.level=174;p.decks[0]=[1,3,2,46,45,44,43,42];
  // Chapter 10 gear and training with rank 4 attacks.
  for(const id of p.decks[0])p.owned[id]=10;
  p.wear=[35,11,29,35];p.forge=[19,20,17,18,16,20];p.rank=5;
  p.training=[71,48,22,23,19,1];p.growth=[30,30,26,30,28,25];p.growthBreaks=2;
  const g=new Battle(p),start={...g.hero};
  let best=0,distance=0;
  for(let tick=0;tick<120*24;tick++){
    g.tick(1/120);
    best=Math.max(best,g.sweep?.count||0);
    distance=Math.max(distance,Math.hypot(g.hero.x-start.x,g.hero.y-start.y));
    if(tick%60)continue;
    assert.ok(g.hunt.groups.length<=11&&g.mobs.length<=11*48);
    assert.equal(g.total-g.kills,g.hunt.groups.reduce((n,c)=>n+c.live,0));
    assert.ok(g.mobs.every(e=>e.x>=bounds.x&&e.x<=bounds.r&&e.y>=bounds.y&&e.y<=bounds.b));
  }
  assert.ok(best>=25);
  assert.ok(distance>350);
  assert.ok(g.kills>g.startCount);
  assert.equal(p.kills,g.kills);
  assert.equal(p.huntLoot.kills,g.kills);
  assert.equal(p.activities.daily.counts.kill,g.kills);
  assert.equal(p.huntLoot.ore,Math.floor(g.kills/30));
  assert.equal(p.coins,500);
});

test('late ranks fit the road and close in before automatic attacks without delaying manual casts',t=>{
  seed(t);
  const p=fresh();
  p.step=97;p.level=174;p.owned[1]=1;p.decks[0]=[1,null,null,null,null,null,null,null];
  const g=new Battle(p,undefined,undefined,true);
  assert.deepEqual(g.lane.groups,[45,45,45,45]);
  assert.equal(g.mobs.filter(e=>e.footSoldier).length,30);
  assert.ok(g.mobs.every(e=>Math.abs(e.y-g.lane.midY)<=g.lane.halfDepth));
  assert.ok(g.mobs.some(e=>Math.abs(e.y-g.lane.midY)>74));
  g.time=g.lane.entry;g.cooldown=0;g.hero.x=192;
  g.tick(1/120);
  assert.equal(g.hero.state,null);
  g.request(1);g.tick(1/120);
  assert.equal(g.hero.state.id,1);
  p.round=2;p.step=4;
  g.begin(true,true);
  assert.deepEqual(g.lane.groups,[23,23,22,1]);
});
