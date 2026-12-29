import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,stats,restore} from './progress.js';
import {choosePartner,friendAvailable,partnerNotice,bondLevel,partners,partnerPower} from './companions.js';
import {planAttack,advancePlay,queueDuet,summonPartner,followPartner,duetDelay} from './companion-combat.js';
import {pose} from './companion-art.js';
import {partnerScene} from './companion-demo.js';
import {Battle} from './combat.js';
import {rivalRun} from './rivals.js';
import {trainingMatch,hz,sourceName} from './training.js';
import {battleReport,readHistory} from './tactics.js';

function complete(){
  const p=fresh();
  p.level=100;p.step=80;
  p.encounters.found=['spirit'];p.encounters.done=['spirit'];
  return p;
}

test('One companion slot, first gate hint, late unlocks and saved bonds',t=>{
  const p=fresh();
  assert.equal(partnerNotice(p),false);
  for(const [id,gate] of [[1,1],[2,5],[3,10],[4,60],[6,80]]){
    p.step=gate-1;
    assert.equal(choosePartner(p,id),false);
    p.step++;
    assert.equal(partnerNotice(p),true);
    assert.ok(choosePartner(p,id));
    assert.equal(p.friend,id);
    assert.equal(partnerNotice(p),false);
  }
  assert.equal(friendAvailable(p,5),false);
  assert.equal(choosePartner(p,99),false);
  assert.equal(p.friend,6);
  const spear=stats(p);
  choosePartner(p,0);
  const base=stats(p);
  assert.equal(spear.attack,base.attack);
  assert.equal(spear.crit,base.crit+.04);
  p.friend=1;p.step=5;p.bonds=[12,55,1000,5,20,100,11];
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(p),setItem(){}}});
  t.after(()=>{if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage});
  const saved=restore();
  assert.equal(saved.friend,1);
  assert.deepEqual(saved.bonds,[0,55,100,0,0,0,0]);
  assert.equal(bondLevel(saved,1),4);
  delete p.bonds;delete p.metFriends;
  assert.deepEqual(restore().bonds,fresh().bonds);
});

test('Every preview has six distinct attack poses, normal and combined damage, and no profile edits',()=>{
  const p=fresh(),before=structuredClone(p);
  for(let id=1;id<partners.length;id++)for(const combined of [false,true]){
    const {match}=partnerScene(p,id,combined),g=match.game;
    const frames=new Set(),motion=new Set();
    for(let frame=0;frame<hz*2.4;frame++){
      match.step(1);
      const q=pose(g.pet,g.time);
      assert.ok(Number.isFinite(q.x+q.y+q.up+q.tilt));
      if(q.frame>=6)frames.add(q.frame);
      if(g.time<.48)motion.add(q.frame);
    }
    assert.equal(frames.size,6,'attack poses for '+id);
    assert.ok(motion.size>=3,'run / wing cycle for '+id);
    const key=(combined?'duet:':'friend:')+id;
    assert.ok(match.report.rows[key]?.damage>0,'missing '+key);
    assert.equal(Object.hasOwn(match.report.rows,(combined?'friend:':'duet:')+id),false);
    assert.ok(sourceName(key,p).includes(combined?partners[id].team:partners[id].art));
    assert.equal(g.p.bonds[id],combined?100:0);
  }
  assert.deepEqual(p,before);
});

test('A successful cast earns a single point even on a crowd, and a miss earns none',()=>{
  const p=complete();choosePartner(p,3);p.bonds[3]=99;
  const lines=[],g=new Battle(p,text=>lines.push(text),undefined,false,null,{live:true});
  const enemy=(x,y)=>({x,y,r:14,hp:50000});
  g.mobs=[enemy(250,240),enemy(266,242),enemy(283,245)];
  g.damage=(e,power)=>{e.hp-=power};
  const cast=()=>planAttack(3,{x:160,y:242},{x:205,y:250},g.mobs[0],false,g.time);
  const a=cast();
  g.time+=.15;advancePlay(g,a);
  assert.equal(p.bonds[3],99);
  for(const delta of [.25,.07,.28]){g.time+=delta;advancePlay(g,a)}
  assert.equal(p.bonds[3],100);assert.equal(lines.length,1);
  assert.ok(g.mobs.every(e=>e.hp<50000));
  const b=cast();g.time+=1;advancePlay(g,b);
  assert.equal(p.bonds[3],100);
  p.bonds[3]=0;
  const c=cast();
  for(const e of g.mobs)e.y+=500;
  g.time+=1;advancePlay(g,c);assert.equal(p.bonds[3],0);
  const d=cast();
  for(const [i,tag] of ['ore','seal','wake'].entries())g.mobs[i][tag]=100;
  g.time+=1;advancePlay(g,d);
  assert.equal(p.bonds[3],0);
});

test('Duet needs a ready partner and an offensive cast in the same wave, and respects its cooldown',()=>{
  const p=complete();choosePartner(p,1);
  const g=trainingMatch(p,0,'boss').game,pet=g.pet;
  const q=id=>queueDuet(g,{id,wind:.1,target:g.mobs[0]});
  pet.duetAt=0;g.tickets.length=0;
  g.p.bonds[1]=99;q(12);
  assert.equal(g.tickets.length,0);
  g.p.bonds[1]=100;q(-1);q(8);
  assert.equal(g.tickets.length,0);
  q(12);g.lane.group++;g.tickets.pop().fn();assert.equal(pet.play,null);
  q(12);g.tickets.pop().fn();assert.ok(pet.play?.duet);
  assert.equal(pet.duetAt,g.time+duetDelay);
  pet.play=null;q(12);assert.equal(g.tickets.length,0);
  g.p.friend=0;followPartner(g,.01);assert.equal(g.pet,null);
  g.p.friend=3;followPartner(g,.01);
  assert.equal(g.pet.duetAt,pet.duetAt);
});

test('Homing feathers retarget continuously, and the final blast stays local',()=>{
  const p=complete();choosePartner(p,2);
  const g=new Battle(p),foe=(x,y)=>({x,y,hp:1000,r:8});
  const old=foe(224,195),next=foe(220,184),far=foe(500,380);
  g.mobs=[old,next,far];g.damage=(e,power)=>{e.hp-=power};
  const a=planAttack(2,{x:105,y:211},g.hero,old,false,g.time);
  g.time=.35;advancePlay(g,a);
  const head=a.strikes[0],prev=head.pos;
  old.hp=0;g.time+=.01;advancePlay(g,a);
  assert.equal(head.target,next);
  assert.ok(Math.hypot(prev.x-head.pos.x,prev.y-head.pos.y)<1);
  g.time=1;advancePlay(g,a);
  assert.ok(next.hp<1000);assert.equal(far.hp,1000);
});

test('Bonded allies contribute to real reports and training, stay out of duels and leave on dismissal',()=>{
  for(let i=1;i<partners.length;i++){
    const p=complete();choosePartner(p,i);p.bonds[i]=100;
    const m=trainingMatch(p,0,'boss');
    const report=m.step(hz*30);
    assert.ok(report.rows['friend:'+i].hits>0);
    assert.ok(report.rows['duet:'+i].hits>0);
  }
  const p=complete();choosePartner(p,6);
  const g=new Battle(p,undefined,undefined,false,null,{live:true});
  g.phase.rows.set('duet:6',['duet:6',15,1,1]);
  const log=battleReport(g);
  assert.equal(readHistory([log]).length,1);
  log.phases[0].rows[0][0]='duet:7';assert.equal(readHistory([log]).length,0);
  choosePartner(p,0);g.refresh();assert.equal(g.pet,null);
  choosePartner(p,6);g.refresh();assert.equal(g.pet.id,6);
  g.begin(true,true,rivalRun(0),0);g.tick(1/hz);
  assert.equal(g.pet,null);
  for(const trial of [{kind:'career'},{kind:'journey',encounter:'duel'}]){
    g.trial=trial;summonPartner(g);assert.equal(g.pet,null);
  }
  assert.equal(partnerPower({...p,level:1},6),1);
  assert.equal(partnerPower({...p,level:190},6),partnerPower({...p,level:500},6));
});

test('Partners enter alongside the hero, respect the entry timer and drop strikes at a wave boundary',()=>{
  const p=fresh();p.step=1;choosePartner(p,1);
  const g=new Battle(p,undefined,undefined,true,null,{live:true});
  const start=g.pet.x;
  while(g.time+1/hz<g.lane.entry){
    g.tick(1/hz);
    assert.equal(g.pet.play,null);
  }
  assert.ok(g.pet.x>start);
  const expired=planAttack(1,g.pet,g.hero,{x:g.hero.x+50,y:g.hero.y},true,g.time-.84);
  g.pet.play=expired;expired.group=g.lane.group-1;
  followPartner(g,1/hz);
  assert.equal(g.pet.play,null);
  assert.ok(expired.strikes.every(z=>!z.done));
  assert.equal(p.bonds[1],0);
});
