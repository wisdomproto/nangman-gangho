import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {dashId} from './codex.js';
import {handForm} from './forms.js';
import {stepDragon} from './dragon.js';
import {dragonPose,releaseTime} from './dragon-rig.js';

function scene(ride=4){
  const p=fresh();
  p.owned.fill(1);p.auto=false;p.ride=ride;
  const g=new Battle(p),h=g.hero,camp={};
  Object.assign(h,{x:980,y:835});
  g.preview=true;g.mobs=[];g.cooldown=Infinity;g.status.crit=0;g.status.attack=1;
  const add=(dx,dy,boss=false)=>{
    const e=g.spawn({x:h.x+dx,y:h.y+dy},0,boss,10);
    e.camp=camp;e.hp=e.max=1e6;return e;
  };
  const hits=[],damage=g.damage.bind(g);
  g.damage=(e,power,id,impact)=>{
    hits.push({e,power,id,t:g.time,at:impact?.origin,wing:impact.wing,pass:impact.pass,direct:impact.dir!==undefined});
    damage(e,power,id,impact);
  };
  const cast=target=>{g.cast(4,target);g.cooldown=Infinity};
  const tick=(n=1)=>{for(let i=0;i<n;i++)g.tick(1/120)};
  const dragon=()=>g.fx.find(f=>f.type==='dragon');
  return {g,h,add,cast,tick,dragon,hits};
}

for(let d=0;d<8;d++){
  const a=d*Math.PI/4,ux=Math.cos(a),uy=Math.sin(a);
  const {g,h,add,cast,tick,dragon,hits}=scene();
  const along=(r,l=0)=>add(r*ux-l*uy,r*uy+l*ux);
  const main=along(378),side=along(378,320),miss=along(378,-370);
  const point={x:main.x,y:main.y};
  cast(main);tick(19);
  const pose=()=>handForm(h.state,g.time);
  assert.equal(pose().sheet,'palm');assert.equal(pose().frame,0);
  assert.equal(dragon(),undefined);assert.equal(hits.length,0);
  tick(16);
  const f=dragon();
  assert.equal(f.at,h.state.releaseAt);assert.equal(pose().frame,1);
  assert.ok(f.progress>0&&f.progress<.1);
  tick(34);assert.equal(hits.length,0);
  while(!hits.length&&g.time<.7)tick();
  assert.equal(f.progress,1);assert.equal(hits.length,2);
  assert.equal(f.team.length,3);
  assert.ok(hits.every(hit=>hit.id===4&&hit.t===f.biteAt&&hit.at.x===f.x&&hit.at.y===f.y));
  assert.equal(new Set(f.team.map(o=>o.path)).size,3);
  assert.ok(Math.abs(f.biteAt-.6167)<.009);
  assert.deepEqual({x:f.x,y:f.y},point);
  assert.equal(main.max-main.hp,1440);assert.equal(side.max-side.hp,878);
  assert.equal(miss.max,miss.hp);
  assert.ok(Math.abs(main.slide.x*ux+main.slide.y*uy-123)<.001);
  assert.ok(Math.abs(side.slide.y*ux-side.slide.x*uy-123)<.001);
  assert.equal(g.fx.filter(e=>e.type==='dragonWave').length,1);
  const bite=dragonPose(f,g.time);
  assert.ok(Math.hypot(bite.jaw.x-point.x,bite.jaw.y-point.y+f.lift)<.001);
  assert.ok(bite.spine.length>20);
  assert.ok(bite.spine.some(j=>j.y>12)&&bite.spine.some(j=>j.y< -12));
  assert.ok(bite.spine.every(j=>Number.isFinite(j.x+j.y+j.z+j.r+j.a)));
  // Rendering twice without advancing the clock must not move the tail.
  const pathLength=f.path.length;
  assert.equal(g.hold,0);assert.equal(f.path.length,pathLength);
  assert.deepEqual(dragonPose(f,g.time),bite);
  const late=along(542);
  tick(448);
  const direct=hits.filter(x=>x.direct);
  assert.equal(direct.length,9);
  assert.ok(direct.some(hit=>hit.e===late),'surviving dragons pick up new targets');
  for(const wing of [-1,0,1]){
    const events=direct.filter(x=>x.wing===wing);
    assert.deepEqual(events.map(x=>x.pass),[0,1,2]);assert.ok(events[2].t-events[0].t>1.32);
    assert.ok(new Set(events.map(x=>x.e)).size>=2);
  }
  assert.equal(dragon(),undefined);
}
// Measure one travelling trough in screen space on a horizontal cast.
// Use actual positions (skipping the hit stop), not the phase parameter.
{
  const {g,add,cast,tick,dragon}=scene();
  // The foe retreats during the wind-up, leaving a long straight approach.
  const e=add(379,0);cast(e);tick(28);e.x+=225;tick(11);
  const tracks=[[],[],[],[],[]];
  let lengthError=0,lastTime=-1;
  for(let frame=0;frame<58;frame++){
    if(g.time===lastTime){tick();continue}
    lastTime=g.time;
    const {jaw,spine,step}=dragonPose(dragon(),g.time);
    tracks[0].push(jaw.y);
    // The first visible joint is number four on the 32-link rig.
    for(let i=1;i<tracks.length;i++)tracks[i].push(jaw.y+spine[i*8-4].y);
    for(let i=1;i<spine.length;i++){
      const a=spine[i-1],b=spine[i];
      const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
      lengthError=Math.max(lengthError,Math.abs(1-d/step));
    }
    tick();
  }
  assert.ok(lengthError<.05,'a link stretched or collapsed during the stroke');
  // Track the same bend as it reaches successive quarters of the body.
  let previous=-1;
  for(const track of tracks){
    const trough=track.findIndex((y,i)=>i>previous&&y>track[i-1]&&y>track[i+1]);
    assert.ok(trough>=previous+4&&trough<=previous+17,'bend must travel from head to tail');
    assert.ok(Math.max(...track)-Math.min(...track)>35,'each section must visibly undulate');
    previous=trough;
  }
}
// The priority target may change before the palms open or in flight.
for(const when of [16,47]){
  const {g,add,cast,tick,hits}=scene();
  const first=add(345,0),near=add(89,0),boss=add(316,-82,true);
  cast(first);tick(when);first.hp=0;
  assert.ok(g.target(4)===boss);
  tick(6);boss.y-=39;
  tick(75);
  assert.equal(first.hp,0);assert.ok(boss.max-boss.hp>=1440);
  assert.ok(near.max-near.hp>=878);assert.equal(boss.slide,null);
  const hit=hits.find(x=>x.e===boss);
  assert.equal(hit.at.y,boss.y);assert.equal(hit.at.x,boss.x);
}
for(const when of [15,40]){
  const {g,add,cast,tick,hits}=scene();
  cast(add(355,0));tick(when);g.request(dashId);tick(100);
  assert.equal(hits.length,when<34?0:3);
}
{
  const {g,add,cast,tick,dragon,hits}=scene();
  cast(add(340,0));tick(42);
  const f=dragon();
  g.lane={group:1};
  stepDragon(g,f,1/120,()=>22);
  assert.equal(f.done,true);assert.equal(hits.length,0);
}
// If another attack clears the camp during takeoff, every head still
// needs a valid atlas frame through the entire withdrawal.
for(const reduced of [false,true]){
  const {g,add,cast,tick,dragon,hits}=scene();
  g.reducedMotion=reduced;
  const last=add(355,0);
  cast(last);tick(35);
  const trio=dragon().team;
  assert.equal(trio.length,3);
  assert.ok(trio.every(f=>f.progress>0&&f.progress<.1));
  last.hp=0;tick();
  assert.ok(trio.every(f=>f.withdraw&&!f.biteAt));
  for(let i=0;i<42;i++){
    for(const f of trio){
      const {frame}=dragonPose(f,g.time,reduced);
      assert.ok(frame>=0&&frame<=7,'invalid dragon withdrawal frame '+frame);
    }
    tick();
  }
  tick(4);
  assert.equal(dragon(),undefined);
  assert.equal(hits.length,0);
}
// The mouth closes after the bite and re-opens on the short-range rise.
// Exercise both the normal and reduced-motion paths.
for(const reduced of [false,true]){
  const {g,add,cast,tick,dragon,hits}=scene();
  g.reducedMotion=reduced;
  cast(add(94,0));tick(44);
  const f=dragon();
  assert.ok(f.biteAt&&releaseTime(f)>.32);
  const first=f.path[0],s=f.path.at(-1).s;
  const peaks=[];
  for(let i=0;i<40;i++){
    const pose=dragonPose(f,g.time,reduced);
    assert.ok(pose.spine.every(j=>Number.isFinite(j.x+j.y+j.a)&&j.r>=0));
    peaks.push(pose.frame);
    tick();
  }
  assert.ok(Math.max(...peaks)>6.9&&peaks.at(-1)<4.1);
  assert.ok(f.path[0]===first&&f.path.at(-1).s>s);
  assert.equal(hits.length,1);
}
for(let ride=0;ride<5;ride++){
  const {add,cast,tick,dragon,hits}=scene(ride);
  cast(add(58,0));tick(41);
  const f=dragon();assert.ok(f.biteAt);
  assert.ok(Number.isFinite(f.start.x+f.start.y));
  assert.equal(hits.length,1);
}
{
  const {g,add,cast,tick,hits,dragon}=scene();
  const boss=add(240,12,true),outside=add(241,11);
  outside.camp={};
  cast(boss);tick(52);
  const trio=dragon().team;
  let spread=0;
  for(let i=0;i<438;i++){
    if(i<203)boss.y+=.22;
    tick();
    if(i===124)spread=Math.max(...trio.map(f=>Math.hypot(f.x-boss.x,f.y-boss.y)));
  }
  assert.ok(spread>100);
  assert.equal(outside.hp,outside.max);
  assert.equal(hits.length,9);assert.ok(hits.every(x=>x.direct&&x.e===boss));
  assert.equal(boss.max-boss.hp,1440+8*360);
  assert.ok(hits.at(-1).t-hits[0].t>1.85);
}
console.log('Dragon palm · 3 hunters, 9 hits, travelling wave, link continuity, 8 directions, direct and radial knockback, retarget, dodge, wave boundary, 5 rides passed');
