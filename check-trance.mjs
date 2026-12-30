import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {sourceName} from './damage-source.js';
import {endlessTrial} from './endless.js';
import {trancePose,tranceView} from './trance-art.js';
import {stepTrance,tranceAllowed,unleash} from './trance.js';

function field(path=1){
  const p=Object.assign(fresh(),{auto:false,path});
  p.career.levels.fill(3);
  const g=new Battle(p,undefined,undefined,false,null,{live:true});
  g.mobs=[];g.pet=null;g.hero.guard=Infinity;
  g.status.crit=0;g.cooldown=Infinity;
  return g;
}
function add(g,dx,dy,hp=1e8,boss=false){
  const e=g.spawn({x:g.hero.x+dx,y:g.hero.y+dy},0,boss);
  e.speed=0;e.next=Infinity;e.hp=e.max=hp;
  return e;
}
test('Kills build momentum, a broken chain keeps its balance, only a manual cast spends it',()=>{
  const g=field();
  const kill=()=>g.damage(add(g,83,0,1),200,-1);
  assert.equal(unleash(g),false);
  for(let i=0;i<10;i++)kill();
  assert.equal(g.trance.charge,3*2+6*3+4);
  g.time+=2.3;kill();
  assert.equal(g.trance.charge,30);
  for(let i=0;i<25;i++)kill();
  assert.deepEqual(g.trance,{charge:100,active:null});
  assert.equal(unleash(g),true);assert.equal(unleash(g),false);
  kill();
  assert.equal(g.trance.charge,0);
  g.begin(true,true);
  assert.deepEqual(g.trance,{charge:0,active:null});
});

for(const path of [0,1,2,3])test('Attacks, hit times, score and seven second expiry on path '+path,()=>{
  const g=field(path),target=add(g,110,1),sealed=add(g,-44,-80);
  sealed.seal=10;
  g.trance.charge=100;
  assert.ok(unleash(g));
  const a=g.trance.active;
  const frames=new Set();
  for(let i=0;i<=32;i++){
    const m=trancePose(g,i/100);
    frames.add(m.sheet+':'+m.frame);
  }
  assert.ok(frames.size>=3);
  g.time=.29;stepTrance(g);
  assert.equal(a.shots.length,[2,4,2,3][path]);
  const z=a.shots[0];
  g.time=z.hit-.001;stepTrance(g);
  assert.equal(target.hp,target.max);
  g.time=z.hit;stepTrance(g);
  assert.ok(z.done&&target.hp<target.max);
  assert.equal(g.phase.rows.get('trance')[1],target.max-target.hp);
  assert.equal(sourceName('trance',g.p),'무아지경');
  for(let i=Math.ceil(g.time*120)+1;i<840;i++){g.time=i/120;stepTrance(g)}
  assert.ok(a.finale>=5.95&&a.shots.every(s=>s.done));
  assert.equal(sealed.hp,sealed.max);
  assert.ok(g.trance.active);
  const life=target.hp;
  g.time=7;stepTrance(g);assert.equal(g.trance.active,null);
  g.time=10;stepTrance(g);assert.equal(target.hp,life);
});

test('Each early boss can be reached with a full gauge even between separated packs',()=>{
  for(const step of [4,9,14,19,29]){
    const g=new Battle({...fresh(),step,auto:false},undefined,undefined,true);
    g.time=g.lane.entry+.5;
    for(let k=0;k<3;k++){
      for(const e of g.mobs)g.damage(e,1e7,-1);
      g.tick(1/120);g.time+=2.3;
    }
    assert.ok(g.boss);
    assert.equal(g.trance.charge,100);
    assert.ok(unleash(g));
  }
});
test('Swords spread, replace dead targets early and never hit a new pack with an old shot',()=>{
  const g=field(1);
  const e=add(g,65,0),near=add(g,80,0),far=add(g,-220,0);
  add(g,0,145);add(g,0,-136);
  g.trance.charge=100;unleash(g);g.time=.3;stepTrance(g);
  const a=g.trance.active;
  assert.equal(a.shots[0].target,e);
  assert.equal(a.shots[1].target,far);
  e.hp=0;g.time=.33;stepTrance(g);assert.equal(a.shots[0].target,near);
  g.lane={group:1};g.time=.57;stepTrance(g);
  assert.equal(near.hp,near.max);assert.equal(a.shots.length,0);
});
test('Endless supports the input. Trials, preview and boss counters protect their own timing',()=>{
  const g=field();
  g.preview=true;assert.equal(tranceAllowed(g),false);g.preview=false;
  g.trial={kind:'training'};assert.equal(tranceAllowed(g),false);
  g.begin(true,true,endlessTrial,0);
  assert.ok(tranceAllowed(g));
  g.trance.charge=100;g.lane.parry={};assert.equal(unleash(g),false);
  g.lane.parry=null;g.lane.finishing={};assert.equal(unleash(g),false);
  g.lane.finishing=null;
  g.reducedMotion=true;
  assert.ok(unleash(g));assert.equal(g.hold,0);
  g.time+=.18;
  const r={x:100,y:0,vw:530,vh:900};
  assert.deepEqual(tranceView(g,r),r);
  g.reducedMotion=false;assert.ok(tranceView(g,r).vw<r.vw);
});
