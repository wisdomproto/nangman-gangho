import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {dashId} from './codex.js';
import {laneClear,remaining} from './challenge.js';
import {canFinish,finishers} from './guard-break.js';
import {counterInput} from './chief-counter.js';
import {threat} from './riposte.js';
import {rememberBattle,readHistory} from './tactics.js';
import {sourceName} from './damage-source.js';

function gate(path=0,step=9,round=1){
  const p=Object.assign(fresh(),{step,path,round,auto:true});
  const g=new Battle(p,undefined,undefined,true,null,{live:true});
  for(let n=0;n<3;n++){g.mobs=[];laneClear(g)}
  const b=g.boss;
  g.time=g.lane.entry+.6;g.cooldown=Infinity;g.outfit=null;g.pet=null;
  g.hero.x=b.x-110;g.hero.y=b.y;
  b.hp=b.max=g.hero.hp=g.status.max=100000;
  g.status.attack=1;g.status.crit=0;b.camp.awake=true;b.next=g.time+.1;
  return g;
}
function frames(g,n=1){for(let i=0;i<n;i++)g.tick(1/120)}
function hit(g,n){g.damage(g.boss,n,-1,{discipline:true})}
function ready(g){
  hit(g,63000);frames(g,6);
  assert.ok(canFinish(g));
}

test('gate pressure depends on damage rather than number of attacks; automatic mode never spends the finish',()=>{
  const a=gate(),b=gate();
  hit(a,30000);
  for(let i=0;i<30;i++)hit(b,1000);
  assert.ok(Math.abs(a.lane.poise.value-b.lane.poise.value)<1e-8);
  assert.equal(a.lane.poise.value,.48);
  hit(a,32500);frames(a,4);
  assert.ok(canFinish(a));
  assert.ok(!a.boss.cast);
  frames(a,180);
  assert.equal(a.boss.hp,37500);
  assert.ok(!a.lane.finishing);
  hit(a,1000);
  assert.equal(a.lane.poise.value,0);
  frames(a,196);
  assert.ok(!canFinish(a));
  assert.ok(!a.phase.rows.has('finisher'));
  assert.ok(a.boss.cast||a.lane.hazards.length);
  // This is still the chief's first cast if the break came from the opening hit.
  if(a.lane.parry)counterInput(a,'skip');
  a.request(dashId);
  assert.ok(a.hero.dash);
});

test('perfect dodge grants one bonus even for the triple counter, then break interrupts the next attack',()=>{
  const g=gate(2);
  hit(g,38000);
  for(let i=0;i<320;i++){
    frames(g);
    if(g.lane.parry)counterInput(g,'skip');
    const z=threat(g);
    if(z&&z.impact-g.time<.1)break;
  }
  g.request(dashId);
  frames(g,19);
  assert.ok(g.lane.riposte);
  assert.equal(g.lane.poise.value,1);
  assert.ok(!canFinish(g));
  frames(g,70);
  assert.deepEqual(g.phase.rows.get('riposte'),['riposte',5000,3,0]);
  assert.ok(canFinish(g)&&g.cds[dashId]>g.time);
  g.request(dashId);
  assert.ok(g.lane.finishing);
});

test('every gate keeper and chief can be interrupted; only pending blows from the staggered enemy stop',()=>{
  for(const round of [1,2])for(let step=4;step<100;step+=5){
    const g=gate(1,step,round);
    if(round===1&&step===99)g.second=true; // first-life seal tested separately
    frames(g,22);
    assert.ok(g.boss.cast);
    const other={boss:{hp:1},impact:g.time+1.8};
    g.lane.hazards.push(other);
    ready(g);
    assert.deepEqual(g.lane.hazards,[other]);
    assert.ok(!g.boss.cast);
    assert.equal(threat(g),undefined);
  }
});

test('the four finishers deliver damage on their own beats with one shared budget, time and cooldown intact',()=>{
  for(const [path,{beats,span}] of finishers.entries()){
    const g=gate(path),b=g.boss;
    ready(g);
    g.status.crit=1;g.status.attack=200000;
    const t=g.time,left=remaining(g);
    g.cds[dashId]=g.time+2;
    g.request(dashId);
    const action=g.lane.finishing;
    g.request(dashId);
    assert.equal(action,g.lane.finishing);
    const start=b.hp;
    for(const [at,fraction] of beats){
      const before=b.hp;
      while(action.age+1/120<at-1e-8)frames(g);
      assert.equal(b.hp,before);
      frames(g);
      assert.equal(b.hp,start-Math.round(fraction*12000));
    }
    frames(g,Math.ceil((span-action.age)*120));
    assert.ok(!g.lane.finishing);
    assert.equal(g.time,t);
    assert.equal(remaining(g),left);
    assert.equal(g.cds[dashId],t+2);
    assert.ok(!canFinish(g));
    g.request(dashId);
    assert.ok(!g.lane.finishing);
    assert.equal(g.lane.poise.value,0);
    assert.deepEqual(g.phase.rows.get('finisher'),['finisher',12000,beats.length,0]);
    rememberBattle(g,false);
    assert.equal(readHistory(g.p.battleLog).length,1);
    assert.equal(sourceName('finisher',g.p),'마무리 일격');
  }
});

test('a last-second lethal finisher grants one kill and only credits remaining HP; reduced motion is equivalent',()=>{
  for(const quiet of [false,true]){
    const g=gate(2);
    ready(g);
    g.reducedMotion=quiet;
    g.boss.hp=500;
    g.lane.finish=g.time+g.lane.frozen+.01;
    g.request(dashId);
    frames(g,quiet?60:120);
    assert.equal(g.boss.hp,1);
    frames(g,quiet?32:63);
    assert.equal(g.state,'clear');
    assert.ok(!g.lane.finishing);
    assert.equal(g.kills,1);
    assert.equal(g.phase.rows.get('finisher')[1],500);
    g.begin(true,false);
    assert.ok(!canFinish(g));
    g.request(dashId);
    assert.ok(g.hero.dash);
  }
});

test('the 10-10 story seal stops a finisher and cannot be bypassed',()=>{
  const delayed=gate(1,99);
  hit(delayed,63000);
  frames(delayed,8);
  assert.ok(delayed.boss.seal>delayed.time&&!canFinish(delayed));
  frames(delayed,250);
  assert.ok(canFinish(delayed));
  const g=gate(2,99);
  hit(g,42000);
  g.lane.poise.value=1;
  frames(g,6);
  g.request(dashId);
  frames(g,180);
  assert.ok(g.ally&&g.boss.seal>g.time&&g.boss.hp>0);
  assert.ok(!g.lane.finishing&&!canFinish(g));
  assert.ok(g.phase.rows.get('finisher')[1]<12000);
});
