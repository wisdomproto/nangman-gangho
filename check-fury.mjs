import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {laneClear,remaining} from './challenge.js';
import {castDuel} from './duel.js';
import {dashId} from './codex.js';
import {canFinish} from './guard-break.js';
import {furies,furyMoves,enterFury} from './fury.js';
import {chiefView,furyPose} from './fury-art.js';

function gate(map=0,live=true){
  const p=Object.assign(fresh(),{step:map*10+9,auto:false,screenShake:false});
  const g=new Battle(p,undefined,undefined,true,null,{live});
  g.mobs=[];g.lane.group=g.lane.groups.length-2;laneClear(g);
  const b=g.boss,h=g.hero;
  g.time=g.lane.entry+.6;g.lane.sighted=g.time-1;g.lane.counterSeen=true;
  g.cooldown=Infinity;g.outfit=null;g.pet=null;g.second=true;
  b.max=100000;b.hp=31000;b.next=Infinity;b.speed=0;b.camp.awake=true;
  h.x=b.x-185;h.y=b.y;h.guard=0;
  h.hp=g.status.max=1000000;g.status.attack=1;g.status.resist=1;g.status.crit=0;
  return g;
}
function step(g){g.tick(1/120)}
function hit(g,n){g.damage(g.boss,n,-1,{periodic:true,riposte:n})}

test('the 30% cut replaces the previous cast once, freezing all combat clocks and controls',()=>{
  assert.equal(furies.length,10);
  for(const i of furies.keys()){
    const g=gate(i),b=g.boss,h=g.hero,l=g.lane;
    const old=castDuel(g,b);
    hit(g,999);step(g);assert.equal(b.cast,old);assert.ok(!l.fury);
    hit(g,1);h.guard=g.time+.4;
    const clocks=()=>[g.time,remaining(g),h.guard,h.hp,b.hp,g.cds[dashId]];
    const before=clocks(),sounds=[];
    g.sound=id=>sounds.push(id);
    step(g);
    assert.ok(l.fury&&b.fury);assert.equal(b.cast,null);
    assert.ok(!l.hazards.some(z=>z.duel===old));
    g.request(dashId);assert.ok(!h.dash);
    let n=1;
    while(l.fury&&n<240){step(g);n++}
    assert.equal(n,224);
    assert.deepEqual(clocks(),before);
    assert.deepEqual(sounds,['windup','awaken','cast','rupture']);
    hit(g,1);
    for(let i=0;i<10;i++)step(g);
    assert.ok(!l.fury);
    assert.equal(b.cast.art.fury,0);
    assert.equal(b.cast.transformed,true);
  }
});

test('two signatures per chapter precede the previous rotation and have distinct patterns',()=>{
  const names=new Set(),patterns=new Set();
  for(const i of furies.keys()){
    const g=gate(i,false);
    hit(g,1000);step(g);
    assert.ok(g.boss.fury&&!g.lane.fury);
    for(const m of [0,1,undefined,0]){
      g.lane.hazards=[];
      const a=castDuel(g,g.boss);
      assert.equal(a.art.fury,m);
      if(m==null)assert.ok(g.boss.chief.awakened.includes(a.art));
      else{
        names.add(a.art.name);
        patterns.add(JSON.stringify(g.lane.hazards.map(z=>[z.effect,z.x-a.x,z.ex-a.x,z.r,z.impact-a.impact])));
      }
    }
  }
  assert.equal(names.size,20);assert.equal(patterns.size,20);
});

test('all 20 moves connect on the marked ticks, can be evaded, and frame the duel on a phone',()=>{
  for(const i of furies.keys())for(const art of furyMoves(i))for(const evade of [false,true]){
    const g=gate(i),b=g.boss,h=g.hero;
    enterFury(g,false);
    const a=castDuel(g,b,art);
    b.next=Infinity;
    const zones=g.lane.hazards.slice(),hp=h.hp;
    assert.deepEqual(a.beats,[...new Set(zones.map(z=>z.impact))]);
    assert.ok(zones.every(z=>z.impact-z.at>=.5&&z.power>0));
    if(evade)h.x=b.x+355;
    const r={x:b.x-380,y:b.y-650,vw:598,vh:1300};
    let last=chiefView(g,r);
    const frames=new Set();
    for(let n=0;n<720&&g.time<a.until+.65;n++){
      step(g);
      if(g.time<a.impact)assert.equal(h.hp,hp,art.name);
      for(const z of zones)assert.equal(z.hit,g.time>=z.impact,art.name);
      if(b.cast){
        const m=furyPose(a,g.time);
        assert.ok([m.x,m.lean,m.air,...m.hand].every(Number.isFinite));
        assert.ok(Number.isInteger(m.furyFrame)&&m.furyFrame>=0&&m.furyFrame<8);
        frames.add(m.furyFrame);
      }
      const view=chiefView(g,r);
      assert.ok(view.x<=Math.min(b.x,h.x)-38&&view.x+view.vw>=Math.max(b.x,h.x)+38,art.name);
      if(!evade){
        const shift=Math.abs(view.x+view.vw/2-last.x-last.vw/2);
        assert.ok(shift<10,art.name+' camera shift '+shift);
        for(const z of zones)if(g.time>=z.at&&g.time<z.impact){
          assert.ok(view.x<=Math.min(z.x,z.ex)-z.r&&view.x+view.vw>=Math.max(z.x,z.ex)+z.r,art.name);
        }
      }
      last=view;
    }
    assert.ok(frames.size>=4);
    assert.equal(!!b.cast,false);
    assert.equal(h.hp<hp,!evade,art.name);
  }
});

test('no revival, no time taken from a dodge or finisher and no zoom in reduced motion',()=>{
  const g=gate(),b=g.boss,l=g.lane;
  for(const field of ['parry','dodge','riposte','finishing']){
    l[field]={};assert.ok(!enterFury(g));delete l[field];
  }
  b.seal=g.time+1;assert.ok(!enterFury(g));b.seal=0;
  b.brokenUntil=g.time+2;
  hit(g,21000);step(g);assert.ok(canFinish(g)&&!b.fury&&!l.fury);
  hit(g,30000);assert.ok(!enterFury(g)&&!b.fury&&b.hp<=0);
  const quiet=gate(2);
  quiet.reducedMotion=true;hit(quiet,1500);step(quiet);
  assert.ok(quiet.lane.fury.quiet&&quiet.lane.fury.span<1);
  const rect={x:80,y:80,vw:560,vh:990};
  assert.equal(chiefView(quiet,rect),rect);
});
