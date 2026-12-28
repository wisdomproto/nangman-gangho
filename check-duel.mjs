// Exercise the same cast, movement, guard, damage and timing as an actual fight.
import assert from 'node:assert/strict';
import {fresh,prepareExam} from './progress.js';
import {Battle} from './combat.js';
import {bossStep,laneClear} from './challenge.js';
import {castDuel} from './duel.js';
import {masterPose} from './duel-art.js';
import {heroHeight,duelistHeight} from './codex.js';

function match(step,path=0){
  const p=fresh();p.step=step;p.level=200;p.auto=false;p.career.levels.fill(8);
  const g=new Battle(p);
  g.preview=true;
  g.begin(true,true,path?prepareExam(p,path):null,.01);
  if(!path){
    g.mobs=[];g.lane.group=g.lane.groups.length-2;
    laneClear(g);
  }
  g.lane.entry=0;g.cooldown=Infinity;
  Object.assign(g.hero,{x:358,guard:0,hp:50000});
  g.status.max=50000;g.status.resist=1;
  Object.assign(g.boss,{x:548,next:Infinity,speed:0});
  g.boss.camp.awake=true;
  return g;
}
function simulate(g,art,evade){
  const e=g.boss,h=g.hero,before=h.hp;
  const a=castDuel(g,e,art);
  e.next=Infinity;
  const zones=g.lane.hazards.slice();
  assert.deepEqual(a.beats,[...new Set(zones.map(z=>z.impact))]);
  assert.equal(a.impact,a.beats[0]);
  for(const z of zones){
    assert.ok(z.at<z.impact&&z.power>0&&z.r>0);
    assert.ok(z.x>=g.lane.left&&z.x<=g.lane.end&&z.ex>=g.lane.left&&z.ex<=g.lane.end);
  }
  if(evade)h.x=969;
  for(let i=0;i<720&&g.time<a.until+.7;i++){
    g.tick(1/120);
    if(g.time<a.impact)assert.equal(h.hp,before,art.name+' early hit');
    assert.ok([e.x,e.y,e.angle].every(Number.isFinite));
    assert.ok(e.x>=g.lane.left&&e.x<=g.lane.end);
    if(e.cast){
      const m=masterPose(e.cast,g.time);
      assert.ok([m.air,m.lean,m.x].every(Number.isFinite)&&m.frame>=0&&m.frame<6);
    }
    for(const z of zones)assert.equal(z.hit,g.time>=z.impact,art.name+' contact');
  }
  assert.equal(e.cast,null);assert.equal(g.lane.hazards.length,0);
  if(evade)assert.equal(h.hp,before,art.name+' should not follow a dodge');
  else assert.ok(h.hp<before,art.name+' missed a stationary target');
  return before-h.hp;
}

assert.ok(duelistHeight>=heroHeight&&duelistHeight<=heroHeight*1.15);
let moves=0;
for(let path=1;path<=3;path++){
  const {trial:run,boss}=match(95,path);
  assert.equal(boss.size,duelistHeight);
  assert.equal(run.arts.length,10);
  for(const art of run.arts){
    for(const evade of [false,true])simulate(match(95,path),art,evade);
    moves++;
  }
}
const signatures=new Set();
let count=0;
for(let map=0;map<10;map++){
  const step=map*10+9;
  const mid=match(step-5);
  assert.equal(mid.boss.chief,undefined);assert.equal(mid.boss.master,undefined);
  const g=match(step),e=g.boss;
  assert.equal(e.chief.map,map);
  assert.equal(e.size,map<5?114+map*3:duelistHeight);
  if(mid.boss.sheet==='cast')assert.equal(mid.boss.size,duelistHeight);
  assert.equal(g.lane.span,30);
  assert.equal(e.chief.arts.length,[2,2,3,3,4,4,5,5,6,7][map]);
  for(const [i,book] of [e.chief.arts,e.chief.awakened].entries()){
    signatures.add(book.at(-1).name);
    for(const art of book){
      for(const evade of [false,true]){
        const trial=match(step);trial.second=Boolean(i);
        simulate(trial,art,evade);
      }
      count++;
    }
  }
  // Cross half health with the normal damage code and verify next cast,
  // including the story intervention in the final chapter.
  e.next=0;bossStep(g,e,1/120);
  assert.equal(e.cast.art.name,e.chief.arts.at(-1).name);
  g.damage(e,e.max*.47/g.status.attack,0,{periodic:true});
  assert.ok(g.second);assert.equal(g.ally,map===9);
  const stop=g.time+5;
  for(let i=0;i<800&&g.time<stop&&!e.cast?.art.rage;i++)g.tick(1/120);
  assert.equal(e.cast?.art.name,e.chief.awakened.at(-1).name);
}
assert.equal(signatures.size,20);
console.log(moves,'master techniques and',count,'chapter move/phase combinations. Timings, dodges, phase changes, ten midbosses and final rescue passed.');
