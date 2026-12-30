import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {dashId} from './codex.js';
import {laneClear,remaining} from './challenge.js';
import {canFinish} from './guard-break.js';
import {threat} from './riposte.js';
import {counterInput,patterns,bonus,impactAt,beats,gold,offerCounter,showTime} from './chief-counter.js';

function gate(id,round=1,stage=10,live=true){
  const p=Object.assign(fresh(),{step:id*10+stage-1,path:1,round,auto:true});
  const g=new Battle(p,undefined,undefined,true,null,{live});
  for(let i=0;i<3;i++){g.mobs=[];laneClear(g)}
  const b=g.boss;
  g.time=g.lane.entry+.6;g.cooldown=Infinity;g.outfit=null;g.pet=null;
  g.hero.x=b.x-108;g.hero.y=b.y;
  b.hp=b.max=g.hero.hp=g.status.max=1000000;
  g.status.attack=1;g.status.crit=0;b.camp.awake=true;b.next=g.time+.1;
  advance(g,.31);
  return g;
}
function advance(g,seconds){
  for(let n=0;n<Math.ceil(seconds*120);n++)g.tick(1/120);
}
function at(g,time){advance(g,time-g.lane.parry.age)}
function solve(g){
  const q=g.lane.parry;
  const tap=n=>counterInput(g,'down',n);
  at(g,.6);
  switch(q.id){
    case 0:at(g,2.4);tap();break;
    case 1:counterInput(g,'move',q.dir*.62);break;
    case 2:tap();advance(g,.85);counterInput(g,'up');break;
    case 3:tap(q.answer);break;
    case 4:for(const beat of beats){at(g,beat-.3);tap()}break;
    case 5:for(let i=0;i<3;i++)tap(q.links.indexOf(i));break;
    case 6:counterInput(g,'move',q.safe);advance(g,.48);break;
    case 7:for(let i=0;i<5;i++)tap();break;
    case 8:at(g,showTime+.01);q.moons.forEach(tap);break;
    case 9:tap();advance(g,1.75);break;
  }
  assert.equal(q.result,'win',q.move.name);
}
test('the ten chapter counters cancel only the signature, then award poise exactly once on contact',()=>{
  for(const round of [1,2])for(const [i,move] of patterns.entries()){
    const g=gate(i,round),l=g.lane,q=l.parry,b=g.boss;
    assert.equal(q.move,move);assert.equal(threat(g),undefined);
    const before=[b.hp,g.hero.hp,g.time,remaining(g),g.cds[dashId]];
    const other={boss:b,duel:{},impact:g.time+9};
    l.hazards.push(other);
    g.request(dashId);assert.ok(!g.hero.dash);
    solve(g);assert.ok(!b.cast);
    assert.deepEqual(l.hazards,[other]);
    advance(g,impactAt[i]-q.out-.03);
    assert.equal(l.poise.value,0);
    advance(g,.05);assert.equal(l.poise.value,bonus);
    assert.equal(counterInput(g,'down'),false);
    while(l.parry)g.tick(1/120);
    assert.deepEqual([b.hp,g.hero.hp,g.time,remaining(g),g.cds[dashId]],before);
    assert.equal(l.poise.value,bonus);
    assert.ok(!canFinish(g));
    assert.ok(b.next>g.time);
    advance(g,3);
    assert.ok(!l.parry);
  }
});
test('a full meter after the counter gives the entire manual window, including with reduced motion',()=>{
  for(const quiet of [false,true]){
    const g=gate(9);
    g.lane.parry.quiet=quiet;
    g.lane.poise.value=.4;
    solve(g);
    while(g.lane.parry)g.tick(1/120);
    assert.ok(Math.abs(g.boss.brokenUntil-g.time-3)<1e-9);
    assert.ok(canFinish(g));g.request(dashId);
    assert.ok(g.lane.finishing);
    advance(g,1.57);
    assert.equal(g.boss.hp,880000);
  }
});
test('inactivity and skipping preserve every original impact, the deadline and dodge opportunity',()=>{
  for(let id=0;id<10;id++)for(const skip of [true,false]){
    const g=gate(id),l=g.lane,q=l.parry,cast=q.cast;
    const saved=[...l.hazards],t=g.time;
    if(skip)counterInput(g,'skip');
    else while(l.parry)g.tick(1/120);
    assert.equal(l.parry,null);assert.equal(g.time,t);
    assert.deepEqual(l.hazards,saved);
    assert.equal(g.boss.cast,cast);assert.equal(l.poise.value,0);
    assert.ok(cast.impact-g.time>.35);
    advance(g,.18);
    assert.ok(!l.parry);
    assert.equal(g.hero.hp,g.status.max);
    if(id===0)assert.equal(threat(g).duel,cast);
  }
});
test('bad or cancelled inputs cannot earn a win',()=>{
  for(let id=0;id<10;id++){
    const g=gate(id),q=g.lane.parry;
    at(g,.52);
    counterInput(g,'down',12);
    if(id===0||id===4){counterInput(g,'down');assert.equal(gold(q),false)}
    if(id===1)counterInput(g,'move',-q.dir*.73);
    if(id===2||id===9){
      counterInput(g,'down');advance(g,.83);counterInput(g,'cancel');counterInput(g,'up');
    }
    if(id===3)counterInput(g,'down',(q.answer+1)%5);
    if(id===5)for(const i of [2,0,0,2])counterInput(g,'down',q.links.indexOf(i));
    if(id===6){counterInput(g,'move',q.safe);advance(g,.2);counterInput(g,'move',.5)}
    if(id===7)for(let i=0;i<4;i++)counterInput(g,'down');
    if(id===8){
      counterInput(g,'down',q.moons[0]);assert.equal(q.hits,0);
      at(g,showTime+.02);counterInput(g,'down',(q.moons[0]+1)%3);
    }
    while(g.lane.parry)g.tick(1/120);
    assert.equal(q.result,'miss',id);assert.equal(g.lane.poise.value,0);
  }
});
test('only live story bosses get this opportunity, and it cannot cross an encounter or protected phase',()=>{
  const g=gate(2);
  assert.ok(g.lane.parry);
  g.begin(true,false);
  assert.ok(!g.lane);
  const h=gate(9);
  h.boss.seal=h.time+2;advance(h,.02);
  assert.ok(!h.lane.parry);
  assert.equal(h.lane.poise.value,0);
  for(let i=0;i<10;i++){
    assert.ok(!gate(i,1,5).lane.parry);
    const offline=gate(i,1,10,false);
    assert.ok(!offline.lane.parry);
    offline.live=true;offline.trial={kind:'bounty'};
    offerCounter(offline,offline.boss);assert.ok(!offline.lane.parry);
  }
});
