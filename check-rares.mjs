import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {startFieldEvent,stepField,lostField} from './field-events.js';
import {rares,rareFrame,rareHeading,canRiposte,touchRare} from './rare-events.js';

function setup(kind,dir=0){
  const cues=[],p=Object.assign(fresh(),{step:2,auto:false});
  const g=new Battle(p,undefined,(...args)=>cues.push(args));
  g.mobs=[];g.hunt.groups=[];g.hunt.refill=Infinity;g.cooldown=Infinity;g.pet=null;
  Object.assign(g.hero,{x:960,y:1100,guard:0});
  if(!kind)return g;
  assert.ok(startFieldEvent(g,kind));
  assert.equal(startFieldEvent(g,'thief'),false);
  const v=g.hunt.event,e=v.troops[0];
  const r=v.rare.reach+50;
  e.x=g.hero.x-r*Math.cos(dir);e.y=g.hero.y-r*Math.sin(dir);
  v.next=.4;
  return {g,e,v,cues};
}
function advance(g,t){
  for(let i=0;i<Math.round(120*t);i++)g.tick(1/120);
}
for(const [kind,spec] of Object.entries(rares)){
  test(spec.name+' approaches, commits, strikes and recovers facing all eight ways',()=>{
    const headings=new Set();
    for(let j=0;j<8;j++){
      const dir=j*Math.PI/4,{g,e,v,cues}=setup(kind,dir);
      advance(g,.45);
      assert.ok(e.moving);
      assert.ok(rareFrame(e,g.time)<4);
      for(let i=0;i<140&&!v.warning;i++)g.tick(1/120);
      assert.ok(v.warning);
      const heading=rareHeading(v.warning.dir);
      assert.deepEqual(heading,rareHeading(dir));
      headings.add(JSON.stringify(heading));
      const frames=new Set();
      for(let i=0;i<235;i++){
        if(e.tell)frames.add(rareFrame(e,g.time));
        g.tick(1/120);
      }
      assert.deepEqual([...frames],[4,5,6,7,8,9]);
      assert.equal(cues.filter(([name])=>name==='rareAttack').length,1);
      assert.equal(cues.filter(([name])=>name==='hurt').length,1);
      assert.ok(g.hero.hp<g.status.max);
    }
    assert.equal(headings.size,8);
  });
  test(spec.name+' can be dodged and never tracks after the warning',()=>{
    const {g,e,v}=setup(kind);
    advance(g,1.06);
    assert.ok(canRiposte(e,g.time));
    g.hero.y+=185;
    advance(g,.37);
    assert.equal(v.warning.dir,0);
    advance(g,.95);
    assert.equal(g.hero.hp,g.status.max);
    assert.equal(touchRare(g,e.x,e.y),false);
  });
  test(spec.name+' counters are local and one-shot, prize delivered once',()=>{
    const {g,e,v,cues}=setup(kind);
    assert.equal(touchRare(g,e.x,e.y),false);
    advance(g,1.08);
    assert.equal(touchRare(g,e.x+150,e.y),false);
    assert.ok(touchRare(g,e.x,e.y-e.size-22));
    assert.equal(v.warning,null);
    assert.equal(touchRare(g,e.x,e.y),false);
    assert.equal(e.hp,e.max-Math.ceil(.32*e.max));
    advance(g,1.26);
    assert.equal(g.hero.hp,g.status.max);
    assert.ok(!cues.some(([name])=>name==='rareAttack'));
    const [resource,value]=spec.loot,before=g.p.huntLoot[resource];
    g.damage(e,1,-1,{riposte:e.max});g.damage(e,1,-1,{riposte:e.max});
    lostField(g);
    assert.equal(v.result.success,true);
    assert.equal(g.p.huntLoot[resource]-before,value+(resource==='coins'?2:0));
    assert.equal(cues.filter(([name])=>name==='rareLoot').length,1);
    assert.equal(v.camp.live,0);
    advance(g,2.4);
    assert.equal(g.hunt.event,null);
  });
  test(spec.name+' timer expires without loot or a delayed attack',()=>{
    const {g,e,v,cues}=setup(kind);
    advance(g,1.08);v.end=g.time+.02;
    advance(g,1.92);
    assert.equal(v.result.success,false);
    assert.equal(e.hp,0);
    assert.equal(e.tell,null);
    assert.equal(g.p.huntLoot[spec.loot[0]],0);
    assert.equal(g.hero.hp,g.status.max);
    assert.ok(!cues.some(([name])=>name==='rareAttack'));
  });
}
test('Rare guests wait for a visible field and a single decoded sheet between normal events',async()=>{
  const g=setup();g.live=true;
  const loads=[];let complete;
  g.prepareRare=key=>new Promise(resolve=>{loads.push(key);complete=resolve});
  g.fieldClock={last:'raid',left:48,rollAt:49,misses:2,bag:['master'],previous:'gold'};
  g.p.step=1;stepField(g,1);
  g.browsing=true;g.p.step=2;stepField(g,1);
  assert.equal(loads.length,0);
  g.browsing=false;stepField(g,2);stepField(g,6);
  assert.equal(loads.length,1);
  assert.equal(g.hunt.event,undefined);
  complete();await Promise.resolve();stepField(g,.01);
  assert.ok(g.hunt.event.rare);
  assert.equal(loads[0],'rare-'+g.hunt.event.kind);
  assert.notEqual(g.hunt.event.kind,'gold');
  assert.deepEqual(g.fieldClock.bag,['master']);
  g.begin(true,true);assert.equal(startFieldEvent(g,'mask'),false);
});
test('Critical strikes and true boss deaths each emit their own cues, with no defeat at phase two',()=>{
  const p=Object.assign(fresh(),{step:99});
  const cues=[],g=new Battle(p,undefined,name=>cues.push(name),true);
  const boss=g.spawn(g.hero,0,true);boss.hp=boss.max=500;
  g.status.crit=1;g.damage(boss,1e6,12);
  assert.ok(boss.hp>0);
  assert.equal(cues.filter(n=>n==='critical').length,1);
  assert.ok(!cues.includes('bossDown'));
  g.time+=3;g.damage(boss,1e6,12);g.damage(boss,1e6,12);
  assert.equal(cues.filter(n=>n==='bossDown').length,1);
});
