import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {unleash} from './trance.js';
import {startFieldEvent,stepField,fieldEvents} from './field-events.js';
import {bounds} from './terrain.js';
import {sourceName} from './damage-source.js';

function field(path=0){
  const p=Object.assign(fresh(),{auto:false,path});
  const g=new Battle(p);
  g.mobs=[];g.hunt.groups=[];g.hunt.refill=Infinity;
  g.pet=null;g.cooldown=Infinity;g.status.crit=0;
  Object.assign(g.hero,{x:960,y:1160,guard:Infinity});
  return g;
}
function run(g,span){
  for(let i=0;i<Math.round(120*span);i++)g.tick(1/120);
}
function target(g,dx,hp=1){
  const e=g.spawn({x:g.hero.x+dx,y:g.hero.y},0,false);
  e.hp=e.max=hp;e.next=Infinity;e.speed=0;
  return e;
}
for(const path of [0,1,2,3])test('Path '+path+' scatters the 150 real invaders from the inside out',()=>{
  const g=field(path),p=g.p;
  assert.ok(startFieldEvent(g,'raid'));
  const v=g.hunt.event;
  assert.equal(startFieldEvent(g,'storm'),false);
  assert.equal(v.troops.length,150);
  assert.equal(new Set(v.troops).size,150);
  assert.equal(g.mobs.length,150);
  assert.equal(g.trance.charge,100);
  run(g,1);
  for(const e of g.mobs)g.damage(e,1e6,2);
  assert.equal(v.kills,0);
  assert.ok(unleash(g));
  assert.ok(!unleash(g));
  const distant=target(g,620);
  run(g,.66);
  assert.ok(v.kills>0&&v.kills<150);
  assert.ok(g.fieldSlow>0);
  const range=e=>Math.hypot(e.x-v.wave.x,e.y-v.wave.y);
  const front=Math.max(...v.troops.filter(e=>!e.hp).map(range));
  assert.ok(v.troops.filter(e=>e.hp>0).every(e=>range(e)>front-8));
  run(g,1.4);
  assert.ok(v.result?.success);
  assert.equal(v.kills,150);
  assert.equal(v.wave.down,150);
  assert.equal(v.camp.live,0);
  assert.equal(g.mobs.length,1);
  assert.equal(distant.hp,1);
  assert.equal(p.kills,150);assert.equal(p.fieldKills,150);
  assert.equal(p.huntLoot.kills,150);
  assert.equal(p.huntLoot.stones,100);
  assert.equal(p.huntLoot.coins,450);
  run(g,3);
  assert.equal(g.hunt.event,null);
  assert.equal(p.huntLoot.stones,100);
});
test('field separation revisits neighboring bins without keeping the last pack',()=>{
  const g=field();
  const group=Array.from({length:60},(_,i)=>target(g,0));
  for(const [i,e] of group.entries()){
    e.x=220+i%10*100;e.y=360+Math.floor(i/10)*90;
  }
  const [a,b]=group;
  a.x=229;b.x=231;
  g.separate();
  assert.ok(Math.abs(b.x-a.x)>=a.r+b.r-.01);
  const grid=g.hunt.grid;
  for(const e of group)e.x+=420;
  g.separate();
  assert.equal(g.hunt.grid,grid);
  assert.equal(grid.used.flat().length,60);
  assert.deepEqual(grid.used.flat().sort((x,y)=>x-y),group.map((_,i)=>i));
});

test('A late activation finishes only the survivors, even near a corner in reduced motion',()=>{
  const g=field();
  g.reducedMotion=true;
  g.hero.x=bounds.r;g.hero.y=bounds.b;
  startFieldEvent(g,'raid');
  const v=g.hunt.event;
  run(g,3.2);
  for(const e of v.troops){
    assert.ok(e.x>=bounds.x&&e.x<=bounds.r&&e.y>=bounds.y&&e.y<=bounds.b);
  }
  for(const e of v.troops.slice(0,18))g.damage(e,999,0);
  assert.equal(v.kills,18);
  v.end=g.time+.12;
  assert.ok(unleash(g));
  run(g,2);
  assert.equal(v.wave.down,132);
  assert.ok(v.result.success);assert.equal(g.kills,150);
  assert.equal(g.fieldSlow,0);
});
test('An expired raid retreats without giving any kill or reward, then a gate clears the scene',()=>{
  const g=field();
  startFieldEvent(g,'raid');
  const v=g.hunt.event;
  v.end=g.time+.06;run(g,.3);
  assert.equal(g.mobs.length,0);
  assert.ok(!v.result.success);
  assert.equal(g.p.kills,0);assert.equal(g.p.huntLoot.stones,0);
  g.begin(true,true);
  assert.equal(g.hunt,null);assert.equal(g.trance.charge,0);
  assert.equal(startFieldEvent(g,'raid'),false);
});
test('Only visible live hunting schedules encounters, once per type in each cycle',()=>{
  const g=field();
  stepField(g,40);
  assert.ok(!g.hunt.event);
  g.live=true;g.browsing=true;stepField(g,40);
  assert.ok(!g.hunt.event);
  g.browsing=false;
  const seen=new Set();
  for(let i=0;i<5;i++){
    stepField(g,130);
    const v=g.hunt.event;
    if(i===0)assert.equal(v.kind,'raid');
    assert.ok(!seen.has(v.kind));seen.add(v.kind);
    g.begin(true,false);
  }
  assert.deepEqual(seen,new Set(Object.keys(fieldEvents)));
});
test('A late chapter keeps its regular patrols and the opening second protects the caster',()=>{
  const p=Object.assign(fresh(),{level:166,step:99,path:2,auto:true});
  const g=new Battle(p);
  const regular=g.mobs.slice();
  assert.ok(startFieldEvent(g,'raid'));
  assert.equal(g.mobs.length,regular.length+150);
  assert.ok(regular.every(e=>g.mobs.includes(e)));
  g.hero.guard=0;
  assert.ok(unleash(g));
  const hp=g.hero.hp;
  g.hurtHero(300,regular[0]);assert.equal(g.hero.hp,hp);
  run(g,2.18);
  assert.equal(g.hunt.event.wave.down,150);
  assert.equal(g.hunt.event.camp.live,0);
  assert.equal(p.huntLoot.stones,190);
  assert.ok(g.mobs.some(e=>regular.includes(e)));
});
test('The toad pays once per contact, not per unit of damage',()=>{
  const g=field();startFieldEvent(g,'toad');
  const v=g.hunt.event,e=v.troops[0];
  g.damage(e,999,3);assert.equal(v.coins,0);
  run(g,.5);
  for(let i=0;i<19;i++)g.damage(e,1e6,-1);
  assert.equal(e.hp,1);assert.equal(v.coins,342);
  g.damage(e,1e6,-1);g.damage(e,1e6,-1);
  assert.equal(v.coins,360);
  assert.equal(g.p.huntLoot.coins,362);
  assert.ok(v.result.success);
});
test('Thief and master pay their own loot once. A committed palm strike can be dodged.',()=>{
  for(const kind of ['thief','master']){
    const g=field();startFieldEvent(g,kind);g.hero.guard=0;
    const v=g.hunt.event,e=v.troops[0];
    run(g,.74);
    if(kind==='master'){
      assert.ok(v.warning);g.hero.x-=155;run(g,.85);
      assert.equal(g.hero.hp,g.status.max);
      assert.ok(g.fx.some(f=>f.kind==='palm'));
    }else assert.ok(e.moving);
    g.damage(e,1e5,2);
    assert.ok(v.result.success);
    assert.equal(g.p.huntLoot.coins,kind==='thief'?382:2);
    assert.equal(g.p.huntLoot.ore,kind==='master'?3:0);
  }
});
test('Storm alternates lightning and fire, rewards survival and fails on recovery',()=>{
  const g=field();startFieldEvent(g,'storm');
  const v=g.hunt.event;
  run(g,.6);assert.equal(v.warning.kind,'thunder');
  run(g,1.7);assert.equal(v.warning.kind,'fire');
  run(g,12);assert.ok(v.result.success);
  assert.equal(g.p.huntLoot.stones,110);
  assert.equal(sourceName('weather',g.p),'천지이변');
  const other=field();startFieldEvent(other,'storm');
  other.hero.hp=0;run(other,.01);
  assert.equal(other.hunt.event.result.success,false);
  assert.equal(other.p.huntLoot.stones,0);
});
test('A heavy defeat shoves a survivor without damage. Frost and fire have separate finishes.',()=>{
  const g=field();
  const a=target(g,85),b=target(g,144,1000),x=b.x;
  g.damage(a,999,4);
  assert.ok(g.fx.some(f=>f.type==='crater'));
  run(g,.26);
  assert.ok(b.x>x);assert.equal(b.hp,1000);
  g.damage(target(g,-56),999,27);
  g.damage(target(g,24),999,37);
  assert.ok(g.fx.some(f=>f.type==='shatter'&&f.defeated));
  assert.ok(g.fx.some(f=>f.type==='ashes'));
});
