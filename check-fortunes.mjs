import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,gain,stats,restore,friendAvailable} from './progress.js';
import {fieldFortune,receiveFortune,fortunes,huntInterval,guaranteedRoll,discoveryChance,nextFortune} from './fortunes.js';
import {aidFromCave,moonPower,moonCadence,moonDelay,healingRate,healingDelay} from './fortune-combat.js';
import {Battle} from './combat.js';
import {rivals,hermitLesson,chooseForm,signatureForm,rivalRun} from './rivals.js';
import {castSignature,signatureStats,stepSignature} from './signature.js';

const eligible=()=>({...fresh(),step:70});
function profile(...done){
  const p=eligible();
  p.encounters.found=[...fortunes];p.encounters.done=done;
  return p;
}
const ok=()=>true;
test('Field only after 7-10, no previous kill credit, previews, gates or trials',()=>{
  const p=eligible();
  p.step=69;p.fieldKills=500000;
  const s=p.encounters;
  gain(p,false,true);
  assert.equal(s.kills,0);
  p.step=70;
  gain(p,false,false);
  assert.equal(s.kills,0);
  const g=new Battle(p);
  g.preview=true;
  g.damage(g.mobs[0],1e8);
  g.preview=false;g.begin(true,true,rivalRun(0),0);
  g.damage(g.boss,1e8);
  assert.equal(s.kills,0);
  g.begin(true);
  g.damage(g.mobs[0],1e8);
  assert.equal(s.kills,1);
  p.step=0;p.round=2;
  gain(p,false,true);
  assert.equal(s.kills,2);
});

test('One roll per hunting interval, bounded drought, no duplicate and no blocking an unfinished duel',()=>{
  const p=eligible(),s=p.encounters;
  const before=structuredClone(p);
  const fail=()=>discoveryChance;
  for(let i=1;i<huntInterval*guaranteedRoll;i++)assert.equal(fieldFortune(p,fail),undefined);
  assert.equal(s.misses,guaranteedRoll-1);
  assert.equal(fieldFortune(p,()=>.6),'hermit');
  assert.equal(s.misses,0);
  for(const expected of ['cave','doctor','spirit']){
    for(let i=1;i<huntInterval;i++)fieldFortune(p,()=>0);
    assert.equal(fieldFortune(p,()=>0),expected);
  }
  assert.equal(nextFortune(p),'spirit');
  for(let i=0;i<2*huntInterval;i++)fieldFortune(p,()=>assert.fail('roll after completion'));
  assert.equal(s.kills,0);
  for(const id of s.found){
    assert.equal(receiveFortune(p,id,()=>false,true),false);
    assert.equal(receiveFortune(p,id,ok,true),true);
    assert.equal(receiveFortune(p,id,ok,true),false);
  }
  assert.equal(nextFortune(p),undefined);
  assert.deepEqual({...p,encounters:before.encounters},before);
});

test('Save migration recovers discoveries, rejects unearned forms and friends, and keeps bad data local',t=>{
  const p=eligible();
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(p),setItem(){}}});
  t.after(()=>{if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage});
  delete p.encounters;
  assert.deepEqual(restore().encounters,fresh().encounters);
  p.rivalWins=1;p.friend=5;p.signatureForms={0:'pursuit'};
  p.encounters={found:['cave','cave','bad','doctor'],done:['spirit','doctor','hermit'],kills:37,misses:4};
  const r=restore();
  assert.deepEqual(r.encounters,{found:['cave','doctor'],done:['doctor'],kills:37,misses:4});
  assert.equal(r.friend,0);assert.deepEqual(r.signatureForms,{});
  p.encounters.found=fortunes;
  assert.equal(restore().friend,5);assert.equal(restore().signatureForms[0],'pursuit');
});

test('Hermit lesson is free, replayable until won, separate from the roster and optional even before learning a signature',()=>{
  const p=eligible();
  assert.equal(hermitLesson(p),null);
  p.encounters.found=['hermit'];
  const before=structuredClone(p);
  const g=new Battle(p);
  const run=hermitLesson(p);
  // The hermit uses chapter strength, independent of first-run boss tuning.
  assert.equal(run.hp*640,Math.round(7080000*.42));
  g.begin(true,true,run,0);
  assert.equal(g.mobs.length,1);assert.equal(g.boss.rival,28);
  assert.equal(receiveFortune(p,'hermit',ok),false);
  g.begin(true,true,hermitLesson(p),0);
  g.damage(g.boss,1e8);
  for(let tick=0;tick<300&&g.state!=='won';tick++)g.tick(1/120);
  assert.equal(g.state,'won');
  assert.ok(receiveFortune(p,'hermit',ok,true));
  assert.equal(hermitLesson(p),null);
  assert.deepEqual({...p,encounters:before.encounters},before);
  assert.equal(chooseForm(p,0,'pursuit',ok),false);
  p.rivalWins=1;
  assert.equal(chooseForm(p,0,'pursuit',ok),true);
});

test('Pursuit follows a single enemy until death then spends only the remaining hits, for every signature',()=>{
  const p=profile();p.rivalWins=30;
  assert.equal(chooseForm(p,0,'pursuit',ok),false);
  p.encounters.done=['hermit'];
  for(const {id} of rivals){
    p.signature=id;
    assert.ok(chooseForm(p,id,'pursuit',ok));
    assert.equal(signatureForm(p,id),'pursuit');
    const g=new Battle(p);g.begin(true,true,rivalRun(0),0);
    g.hero.x=340;g.boss.x=510;
    for(let i=0;i<6;i++)g.spawn({x:394+i*21,y:g.hero.y+18},0,false);
    const hits=[];g.damage=(e,power)=>{hits.push({e,power});if(hits.length===1)e.hp=0};
    assert.ok(castSignature(g));
    const s=g.signatureCast,{power,cd}=signatureStats(p,id);
    assert.equal(s.targets.length,5);
    while(g.time<s.finish+.02){g.time+=1/120;stepSignature(g)}
    assert.equal(hits[0].e,g.boss);
    for(const hit of hits.slice(1))assert.equal(hit.e,s.targets[1]);
    assert.equal(hits.length,s.zones.length);
    assert.ok(Math.abs(hits.reduce((sum,h)=>sum+h.power,0)-power)<1e-6);
    assert.equal(g.signatureReady,cd);
  }
});

test('Hidden sword respects release, cooldown, cast origin and wave boundaries',()=>{
  const g=new Battle(profile('cave'));
  g.begin(true,true,rivalRun(0),0);
  g.hero.x=g.boss.x-100;
  const hits=[];
  g.damage=(e,n)=>hits.push([e,n]);
  const release=(cancelled=false)=>{
    aidFromCave(g,{id:0,wind:.1,cancelled});
    const t=g.tickets.shift();if(t){g.time=t.when;t.fn()}
  };
  release(true);g.preview=true;release();g.preview=false;
  g.style={repeating:true};release();g.style=null;
  assert.equal(g.moonCount,0);
  for(let i=0;i<moonCadence;i++)release();
  assert.equal(hits.length,0);
  const first=g.tickets.shift();
  g.time=first.when;first.fn();
  assert.deepEqual(hits,[[g.boss,moonPower]]);
  for(let i=0;i<moonCadence;i++)release();
  assert.equal(g.tickets.length,0);
  g.time+=moonDelay;release();
  const next=g.tickets.shift();
  g.lane.group++;g.time=next.when;next.fn();
  assert.equal(hits.length,1);
});

test('An airborne sword can turn to a live neighbour but only deals damage once',()=>{
  const g=new Battle(profile('cave'));
  g.begin(true,true,rivalRun(0),0);
  g.hero.x=g.boss.x-100;
  const second=g.spawn({x:g.boss.x+50,y:g.boss.y},1,false);
  g.spawn({x:g.boss.x+80,y:g.boss.y},2,false);
  g.moonCount=moonCadence-1;
  const hits=[];
  g.damage=(e,n)=>hits.push([e,n]);
  aidFromCave(g,{id:0,wind:.1});
  function next(){const task=g.tickets.shift();g.time=task.when;task.fn()}
  next();
  g.boss.hp=0;
  next();assert.equal(hits.length,0);
  next();assert.deepEqual(hits,[[second,moonPower]]);
  assert.equal(g.tickets.length,0);
});

test('Constitution cannot revive and triggers only once per trial. Field cooldown survives a second hit',()=>{
  const g=new Battle(profile('doctor'));
  function hit(hp){
    g.hero.guard=0;g.hero.hp=hp;g.time++;
    g.hurtHero(1,g.mobs[0]);
    return g.fx.filter(f=>f.type==='jadePulse').length;
  }
  assert.equal(hit(g.status.max),0);
  assert.equal(hit(1),0);
  assert.equal(hit(50),1);
  assert.equal(g.hero.hp,50-Math.ceil((.59+.069*6+.045*70)*g.status.resist)+Math.round(g.status.max*healingRate/100));
  assert.equal(hit(50),1);
  g.time+=healingDelay;assert.equal(hit(50),2);
  g.begin(true,true,rivalRun(0),0);
  assert.equal(hit(50),1);
  g.time+=healingDelay;assert.equal(hit(50),1);
});

test('Companion occupies the normal slot, never stacks, and remains a sidegrade',()=>{
  const p=profile();const base=stats(p);
  p.friend=5;assert.equal(friendAvailable(p,5),false);assert.deepEqual(stats(p),base);
  assert.ok(receiveFortune(p,'spirit',ok));
  const dragon=stats(p);
  assert.ok(dragon.attack>base.attack&&dragon.attack<stats({...p,friend:1}).attack);
  assert.ok(dragon.max>base.max&&dragon.max<stats({...p,friend:3}).max);
  const g=new Battle(p);g.tick(.02);assert.ok(g.pet);
  p.friend=0;g.refresh();g.tick(.02);assert.equal(g.pet,null);
  assert.deepEqual(g.status,base);
});
