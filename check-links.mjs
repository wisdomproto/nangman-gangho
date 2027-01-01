import test from 'node:test';
import assert from 'node:assert/strict';
import {pairs,activePairs,thunderChain,newPair,changePair,unlocked,neededSlots} from './links.js';
import {fresh,put,restore,stats,learn} from './progress.js';
import {lessonGear,books,combatLevel,requirements} from './codex.js';
import {Battle} from './combat.js';
import {bladePose,releasedBlade,galePoint} from './sword-gale.js';
import {slamPose} from './quake-rig.js';
import {firePath} from './link-embers.js';
import {sleetPath,wingJoint} from './link-frost.js';
import {moonPoint} from './link-blossoms.js';
import {shadowPose} from './link-shadows.js';
import {conductor} from './link-storm.js';
import {dragonPose,trackDragon} from './dragon-rig.js';

function scene(pair,enabled=true){
  const p=fresh();p.auto=false;p.level=200;p.owned.fill(10);
  p.decks[0]=[pair.id,enabled?pair.partner:null,...Array(6).fill(null)];
  if(enabled)assert.ok(changePair(p,pair,true,[],()=>true));
  const g=new Battle(p);
  g.preview=true;g.mobs=[];g.cooldown=Infinity;g.status.attack=1;g.status.crit=0;
  const camp={};
  Object.assign(g.hero,{x:980,y:835});
  for(const [x,y] of [[120,0],[195,24],[265,-18],[315,35],[410,-30],[180,-90]]){
    const e=g.spawn({x:g.hero.x+x,y:g.hero.y+y},0,false,10);
    e.camp=camp;e.hp=e.max=1e7;e.next=Infinity;
  }
  const hits=[],hit=g.damage.bind(g);
  g.damage=(e,n,id,impact)=>{
    // Only collect the secondary blasts and arcs here. The direct hits now
    // carry the same combination credit for the battle report.
    if((impact?.glance&&impact.link)||impact?.link==='storm')hits.push({e,n,id,tag:impact.link});
    hit(e,n,id,impact);
  };
  const advance=seconds=>{for(let i=0;i<seconds*120;i++)g.tick(1/120)};
  return {g,hits,advance};
}

test('Only known partners in open slots on the current preset activate',()=>{
  const p=fresh();p.owned.fill(10);p.level=1;
  p.decks[0]=[4,null,null,null,3,null,null,null];
  assert.equal(activePairs(p).length,0);
  p.level=200;assert.deepEqual(activePairs(p),[]);
  assert.ok(changePair(p,pairs.find(q=>q.id===4),true,[],()=>true));
  assert.equal(activePairs(p)[0].id,4);
  p.preset=1;assert.deepEqual(activePairs(p),[]);
  assert.ok(changePair(p,pairs[0],true,[],()=>true));
  assert.deepEqual(activePairs(p).map(q=>q.id),[12]);
  p.preset=0;p.owned[3]=0;assert.equal(activePairs(p).length,0);
});
for(const pair of pairs)test(pair.name+' changes real hits only when paired',()=>{
  for(const enabled of [false,true]){
    const {g,hits,advance}=scene(pair,enabled);
    const sounds=[];
    g.sound=(name,id)=>sounds.push([name,id]);
    g.cast(pair.id,g.mobs[0]);g.cooldown=Infinity;
    assert.equal(g.fx.some(f=>f.type==='linkFocus'),enabled);
    advance(4.5);
    assert.equal(hits.length>0,enabled);
    assert.equal(g.linkPulse?.pair,enabled?pair:undefined);
    assert.deepEqual(sounds.filter(([name])=>name==='linkCast'),enabled?[['linkCast',pair.id]]:[]);
    const impacts=sounds.filter(([name])=>name==='linkHit');
    assert.equal(impacts.length>0,enabled);
    assert.ok(impacts.every(([,id])=>id===pair.id));
    if(pair.id===2)assert.equal(new Set(hits.map(h=>h.e)).size,hits.length);
    if(pair.id===44)for(const e of g.mobs)assert.ok(hits.filter(h=>h.e===e).length<=5); // three fronts, one return, one final eruption
  }
});
function linkSequence(pair){
  const {g,advance}=scene(pair);
  const effects=[],visual=g.visual.bind(g);
  g.visual=(...args)=>{
    const f=visual(...args);
    effects.push(f);
    return f;
  };
  g.cast(pair.id,g.mobs[0]);advance(4.5);
  return effects;
}

test('The moons share their collision front while their trailing horns fold independently',()=>{
  const fx=linkSequence(pairs.find(q=>q.id===16)).filter(f=>f.kind==='moon');
  assert.equal(fx.length,2);
  assert.deepEqual(fx[0].path(0),fx[1].path(0));
  for(const f of fx){
    for(const t of [0,.25,.5,.75,1]){
      assert.deepEqual(moonPoint(f.path,f.index,t,f.dir,0),f.path(t));
    }
    const span=t=>{
      const a=moonPoint(f.path,f.index,t,f.dir,1),b=moonPoint(f.path,f.index,t,f.dir,-1);
      return Math.hypot(a.x-b.x,a.y-b.y);
    };
    assert.ok(span(.5)>span(1));
  }
});

test('Each claw has its own attack pose at contact, independent of the original windup',()=>{
  const attacks=linkSequence(pairs.find(q=>q.id===22)).filter(f=>f.kind==='claw');
  assert.equal(attacks.length,3);
  const frames=new Set();
  for(const f of attacks){
    const poses=[.012,.058,.08,.16,.235].map(t=>shadowPose(f.index,t,f.dir));
    assert.equal(new Set(poses.map(p=>p.frame)).size,5);
    assert.ok(poses.every(p=>p.facing===f.dir));
    frames.add(poses[2].frame);
  }
  assert.equal(frames.size,3);
});

test('Distinct sky paths meet the original marks, with hot contact only on linked stars',()=>{
  for(const [path,count,y] of [[firePath,7,-13],[sleetPath,4,-23]]){
    const starts=new Set();
    for(let i=0;i<count;i++){
      starts.add(path(i,0).x);
      assert.ok(Math.abs(path(i,1).x)<1e-6);
      assert.ok(Math.abs(path(i,1).y-y)<1e-6);
      assert.ok(path(i,1).y-path(i,.75).y>path(i,.25).y-path(i,0).y);
    }
    assert.equal(starts.size,count);
  }
  for(const enabled of [true,false]){
    const pair=pairs.find(q=>q.id===36),{g,advance}=scene(pair,enabled);
    const contacts=[],visual=g.visual.bind(g);
    g.visual=(...args)=>{
      const f=visual(...args);
      if(f.type==='contact'&&f.kind===36)contacts.push(f);
      return f;
    };
    g.cast(36,g.mobs[0]);advance(2);
    assert.ok(contacts.length);
    assert.ok(contacts.every(f=>!!f.ignited===enabled));
  }
});

test('Wings bend from the shoulder outward and arc endpoints never move with the flicker',()=>{
  for(let j=1;j<5;j++){
    const a=wingJoint(j,.31,1),b=wingJoint(j,.31,-1);
    assert.equal(a.x,b.x);
    assert.equal(a.y,-b.y);
    assert.ok(wingJoint(j,.04,1).y<wingJoint(j,.4,1).y);
  }
  const loops=[0,.34,1].map(t=>conductor(243,29,3,t));
  assert.equal(new Set(loops.map(path=>path(.42).y)).size,3);
  for(const path of loops){
    assert.equal(path(0).x,0);
    assert.equal(path(1).x,243);
    assert.ok(Math.abs(path(0).y)+Math.abs(path(1).y)<1e-8);
  }
});

test('A combined attack owns one wind-up and only its own formation',()=>{
  const forms={
    12:{leaf:3},14:{petals:5},16:{moon:2},17:{earth:6,breaker:1},22:{claw:3},
    24:{spark:2,bolt:1},27:{wing:10},30:{sleet:5,ice:5},31:{needle:15,nova:1},36:{meteor:7,flare:7}
  };
  const finish={26:'linkIce',4:'linkSun',40:'linkFan',44:'linkRift',2:'linkArc'};
  for(const pair of pairs){
    const fx=linkSequence(pair),focus=fx.filter(f=>f.type==='linkFocus');
    assert.equal(focus.length,1,pair.name);
    assert.equal(focus[0].action.link,pair);
    if(finish[pair.id]){
      assert.ok(fx.some(f=>f.type===finish[pair.id]),pair.name);
      continue;
    }
    const counts={};
    for(const f of fx.filter(f=>f.type==='linkForm')){
      assert.ok(f.paired);
      counts[f.kind]=(counts[f.kind]||0)+1;
      if(f.path){
        assert.ok(f.flight>0&&f.flight<f.duration);
        for(const t of [0,.5,1]){
          const {x,y}=f.path(t);
          assert.ok(Number.isFinite(x)&&Number.isFinite(y));
        }
      }
    }
    assert.deepEqual(counts,forms[pair.id],pair.name);
  }
});

test('The orbit hands off once and all three rift waves join at the landing',()=>{
  const fx=linkSequence(pairs.find(p=>p.id===40));
  const wind=fx.find(f=>f.type==='whirlwind'),fans=fx.filter(f=>f.type==='linkFan');
  assert.equal(fans.length,1);
  assert.equal(wind.swords,false);
  assert.equal(wind.swordStorm,true);
  assert.equal(fans[0].age,fans[0].at-wind.at);
  assert.equal(fans[0].period,wind.period);
  const slam=linkSequence(pairs.find(p=>p.id===44));
  const floor=slam.find(f=>f.type==='rite'&&f.ground);
  const fault=slam.find(f=>f.type==='linkFault');
  assert.equal(fault.at,floor.at);
  let previous=Array(6).fill(floor);
  for(let beat=0;beat<3;beat++){
    const rifts=slam.filter(f=>f.type==='linkRift'&&f.beat===beat);
    assert.equal(rifts.length,6);
    rifts.forEach(({x,y,dx,dy,at,branch},i)=>{
      assert.equal(branch,i);
      const {contact,cracks}=fault.faults[beat];
      assert.ok(Math.abs(at-fault.at-contact)<1/120+1e-6);
      assert.equal(cracks[i].x,x);
      assert.equal(cracks[i].y,y);
      assert.ok(at>previous[i].at);
      assert.ok(Math.hypot(x-dx-previous[i].x,y-dy-previous[i].y)<1e-6);
    });
    previous=rifts;
  }
});

test('Swords follow a rising current without snapping on edge-on turns or the final fan',()=>{
  const period=.31,release=.087+4*period,radius=224;
  for(let j=0;j<8;j++){
    const dir=j*Math.PI/4;
    const p=bladePose(j,release,period,dir);
    assert.deepEqual(releasedBlade(j,release,period,dir,radius,0),p);
    const end=releasedBlade(j,release,period,dir,radius,1);
    assert.ok(Math.abs(Math.hypot(end.x,end.y)-radius)<1e-6);
    let prev=bladePose(j,0,period,dir);
    for(let n=1;n<=104;n++){
      const t=n/60;
      const next=t<release?bladePose(j,t,period,dir):releasedBlade(j,release,period,dir,radius,(t-release)/.4);
      const d=next.angle-prev.angle;
      assert.ok(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<Math.PI/6);
      prev=next;
    }
    const foot=galePoint(0,dir,.1,dir,0),tip=galePoint(1,dir,.1,dir,0);
    assert.deepEqual(foot,galePoint(0,dir,.4,dir,0));
    assert.ok(Math.abs(tip.x-galePoint(1,dir,.4,dir,0).x)>1);
  }
});

test('The quake slams both hands into the floor before the shoulders settle',()=>{
  const left=slamPose(-.245,-1),right=slamPose(-.245,1);
  assert.ok(Math.abs(left.y-right.y)>20);
  for(const side of [-1,1]){
    const top=slamPose(-.13,side),contact=slamPose(0,side),low=slamPose(.055,side);
    assert.ok(top.y<top.ey&&top.ey<top.sy);
    assert.ok(contact.y>contact.ey&&contact.ey>contact.sy);
    assert.equal(contact.y,low.y);
    assert.ok(low.sy-contact.sy>28);
    assert.equal(contact.y,slamPose(.2,side).y);
  }
});

test('A solar dragon has a travelling stroke, keeps its tail on the route and pins the bite',()=>{
  const f={solar:true,face:0,at:0,wing:0,lift:23,palm:{x:0,y:0},mirror:1,
    path:[{s:0,x:0,y:0}]};
  for(let n=1;n<=120;n++){
    f.x=f.travel=n*5;f.y=0;f.progress=n/120;
    if(n===120)f.biteAt=1;
    trackDragon(f,n/120,false);
  }
  const pose=dragonPose(f,1),{jaw,spine}=pose;
  assert.equal(jaw.x,f.x);
  assert.equal(jaw.y,f.y-f.lift);
  assert.ok(spine.length>=25);
  assert.ok(spine.some(p=>p.y>14)&&spine.some(p=>p.y< -14));
  for(let i=1;i<spine.length;i++){
    const a=spine[i-1],b=spine[i];
    assert.ok(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<=pose.step+.001);
    assert.ok(b.phase<a.phase);
  }
  // A change to the jaw frame alone must not swing the tail around it.
  f.face=Math.PI/2;
  const tip=spine.at(-1),next=dragonPose(f,1).spine.at(-1);
  assert.ok(Math.hypot(tip.x+next.y,tip.y-next.x)<.001);
});

test('Shattering doubles the shard damage only once',()=>{
  const power=[false,true].map(frozen=>{
    const {g,hits,advance}=scene(pairs.find(q=>q.id===26));
    const e=g.mobs[0];
    if(frozen)e.stun=e.frozen=1;
    g.cast(26,e);g.cooldown=Infinity;advance(.32);
    assert.ok(!e.frozen);
    return hits[0].n;
  });
  assert.equal(power[1],2*power[0]);
});
test('The last short lightning arc finishes on the last hit even below the jump limit',()=>{
  const {g,advance,hits}=scene(pairs.find(q=>q.id===2));
  g.mobs.length=3;
  thunderChain(g,g.mobs[0],100);
  advance(.26);
  const arcs=g.fx.filter(f=>f.type==='linkArc');
  assert.equal(hits.length,2);
  assert.deepEqual(arcs.map(f=>f.final),[false,true]);
  assert.ok(arcs[1].stopAt>arcs[1].at);
});

test('A chain cannot jump into a later gate wave',()=>{
  const {g,hits,advance}=scene(pairs.find(q=>q.id===2));
  thunderChain(g,g.mobs[0],100);
  g.begin(true,true);
  advance(.25);assert.equal(hits.length,0);
});

test('Removing a member disables the next cast without affecting other pairs',()=>{
  const {g}=scene(pairs.find(q=>q.id===26));
  g.p.decks[0].splice(2,2,2,32);
  assert.ok(changePair(g.p,pairs.find(q=>q.id===2),true,[],()=>true));
  g.refresh();
  assert.deepEqual(g.links.map(q=>q.id),[26,2]);
  g.p.decks[0][1]=null;
  g.refresh();
  assert.deepEqual(g.links.map(q=>q.id),[2]);
  g.cast(26,g.mobs[0]);
  assert.equal(g.hero.state.link,undefined);
});

test('Either slot queues the same cast, one cooldown survives splitting and rejoining',()=>{
  for(const q of pairs){
    const {g}=scene(q),{id,partner}=q;
    g.request(partner);assert.equal(g.pending,id,q.name);
    g.request(id);assert.equal(g.pending,id,q.name);
    g.cooldown=0;
    g.moveHero(1/120);
    const action=g.hero.state,ready=g.cds[id];
    assert.equal(action?.link,q,q.name);
    assert.equal(g.pending,-1);
    assert.equal(ready,g.time+q.cd*g.status.cooldown);
    assert.equal(g.cds[partner],ready);
    assert.equal(g.artDelay(id),g.artDelay(partner));
    g.request(partner);assert.equal(g.pending,-1);
    g.cast(partner,g.mobs[0]);
    assert.equal(g.hero.state,action);
    assert.ok(changePair(g.p,q,false,[],()=>true));g.refresh();
    assert.equal(g.paired[id],undefined);
    assert.equal(g.cds[partner],ready);
    g.cds[id]=0;
    g.request(id);assert.equal(g.pending,id);
    assert.ok(changePair(g.p,q,true,[],()=>true));g.refresh();
    assert.equal(g.pending,-1);
    assert.equal(g.cds[id],ready);
  }
});

test('Either rank strengthens the shared attack and a cancelled link restores the partner',()=>{
  const q=pairs.find(q=>q.id===26),{g}=scene(q);
  const fire=()=>{
    g.cds.fill(0);g.cast(q.partner,g.mobs[0]);
    return g.hero.state;
  };
  const base=fire();
  assert.equal(base.link,q);
  g.p.owned[q.partner]=21;g.refresh();
  const stronger=fire();assert.ok(stronger.scale>base.scale);
  g.p.owned[q.id]=21;g.refresh();
  assert.ok(fire().scale>stronger.scale);
  assert.ok(changePair(g.p,q,false,[],()=>true));g.refresh();
  const solo=fire();
  assert.equal(solo.id,q.partner);
  assert.equal(solo.link,undefined);
  assert.equal(g.cds[q.id],0);
  assert.ok(g.cds[q.partner]>0);
});

test('Every pair unlocks exactly at its combined art level, either member can lead',()=>{
  const p=fresh();p.level=200;
  assert.equal(pairs.length,15);
  for(const [i,q] of pairs.entries()){
    p.decks[0]=[q.id,q.partner,...Array(6).fill(null)];
    const need=[3,5,7][Math.floor(i/5)];
    for(const id of [q.id,q.partner]){
      p.linkedArts[0]=[];p.owned.fill(1);
      p.owned[id]=(need-2)*(need-1)/2;
      assert.deepEqual(activePairs(p),[]);
      p.owned[id]=(need-1)*need/2;
      assert.equal(unlocked(p,q),true);
      assert.deepEqual(activePairs(p),[]);
      assert.ok(changePair(p,q,true,[],()=>true));
      assert.deepEqual(activePairs(p),[q]);
    }
  }
});

test('Reading one combination clears only its discovery alert, without changing activation',()=>{
  const p=fresh(),[first,second]=pairs;
  assert.equal(newPair(p,first),false);
  p.owned[12]=3;p.owned[14]=3;p.owned[15]=1;
  assert.equal(newPair(p,first),true);
  p.seenPairs[first.id]=true;
  assert.equal(newPair(p,first),false);
  assert.equal(newPair(p,second),true);
  assert.ok(unlocked(p,first));
  assert.deepEqual(activePairs(p),[]);
});

test('Joining is explicit, stable within each row, reversible and transactional',()=>{
  const p=fresh(),q=pairs[0],always=()=>true;
  p.owned.fill(10);p.level=200;
  p.decks[0]=[17,16,15,13,12,14,18,19];
  const original=structuredClone(p.decks);
  assert.ok(!changePair(p,q,true,[],()=>false));
  assert.deepEqual(p.decks,original);
  assert.deepEqual(activePairs(p),[]);
  assert.ok(changePair(p,q,true,[],always));
  const first=p.decks[0].indexOf(q.id);
  assert.notEqual(first%4,3);
  assert.equal(p.decks[0][first+1],q.partner);
  assert.deepEqual(p.decks[0].filter(id=>![12,13].includes(id)),[17,16,15,14,18,19]);
  assert.deepEqual(p.decks.slice(1),original.slice(1));
  assert.ok(!changePair(p,q,true,[],always));
  assert.ok(!changePair(p,q,false,[],()=>false));
  assert.ok(put(p,12,7));
  assert.deepEqual(p.decks[0].slice(6),[12,13]);
  const joined=structuredClone(p.decks);
  assert.ok(changePair(p,q,false,[],always));
  assert.deepEqual(joined,p.decks);
  assert.deepEqual(activePairs(p),[]);
  assert.equal(p.owned[12],10);
  assert.ok(changePair(p,q,true,[],always));
  assert.ok(put(p,22,6));
  assert.deepEqual(activePairs(p),[]);
  assert.ok(put(p,12,6));
  assert.deepEqual(activePairs(p),[]);
});

test('Up to four simultaneous links, replacements require all explicit choices, preserving other pairs',()=>{
  const p=fresh(),ok=()=>true;
  p.level=200;p.owned.fill(10);
  p.decks[0]=[12,17,15,13,26,43,19,14];
  for(const k of [0,1,3,10])assert.ok(changePair(p,pairs[k],true,[],ok));
  assert.equal(activePairs(p).length,4);
  const q=pairs[4],before=structuredClone(p.decks);
  assert.equal(neededSlots(p,q),2);
  for(const invalid of [[],[26],[26,26],[null,26],[1,2]])assert.ok(!changePair(p,q,true,invalid,ok));
  assert.deepEqual(p.decks,before);
  assert.ok(changePair(p,q,true,[26,43],ok));
  assert.equal(activePairs(p).length,4);
  for(const [n,pair] of activePairs(p).entries()){
    assert.deepEqual(p.decks[0].slice(n*2,n*2+2),[pair.id,pair.partner]);
  }
  assert.ok(!activePairs(p).includes(pairs[10]));
  assert.ok(activePairs(p).includes(q));
  p.preset=1;
  assert.deepEqual(activePairs(p),[]);
});

test('Filling free slots does not open locked slots and does not require another copy',()=>{
  for(const level of [1,3,6,15,30,60,90]){
    const p=fresh();p.level=level;p.owned.fill(3);
    p.decks[0]=[null,12,null,null,null,null,null,44];
    assert.ok(changePair(p,pairs[0],true,[],()=>true));
    assert.deepEqual(p.decks[0],[12,13,null,null,null,null,null,44]);
  }
});

test('Saving and reopening remembers confirmations separately from seeing a suggestion',t=>{
  const p=fresh();p.owned.fill(10);p.level=200;
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(p),setItem(){}}});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage});
  p.seenPairs[12]=true;
  assert.deepEqual(activePairs(restore()),[]);
  assert.ok(changePair(p,pairs[0],true,[],()=>true));
  assert.deepEqual(activePairs(restore()),[pairs[0]]);
  assert.ok(changePair(p,pairs[0],false,[],()=>true));
  assert.deepEqual(activePairs(restore()),[]);
  delete p.linkedArts;
  assert.deepEqual(activePairs(restore()),[]);
});

test('The 18 advanced arts and the Lv.31 finger ray awaken without changing their lesson requirements',()=>{
  const p=fresh();p.level=200;p.step=90;
  const eligible=books.map((_,id)=>id).filter(id=>lessonGear[id]!==undefined);
  assert.equal(eligible.length,18);
  assert.ok(!eligible.includes(26));
  eligible.push(26);
  for(const id of books.keys()){
    assert.equal(combatLevel(p,id,4),4);
    assert.equal(combatLevel(p,id,5),eligible.includes(id)?6:5);
  }
  p.decks[0]=[26,43,8,null,null,null,null,null];
  p.owned[8]=15;p.owned[9]=15;p.owned[26]=1;p.owned[43]=10;p.pages[43]=5;
  assert.equal(stats(p).points[43],4);
  assert.ok(learn(p,43));
  assert.equal(stats(p).points[43],6);
  assert.equal(stats(p).points[8],7);
  assert.equal(stats(p).points[9],0);
  assert.equal(requirements(p,43).need,6);
  assert.ok(!unlocked(p,pairs.find(q=>q.partner===43)));
});
