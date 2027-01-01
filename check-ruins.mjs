import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {laneClear} from './challenge.js';
import {castDuel} from './duel.js';
import {enterFury,furyMoves,furySheets,furies} from './fury.js';
import {atlas} from './actors.js';
import {trimHuntAssets} from './field-memory.js';
import {sceneSheets,floorSheet,fracture} from './breakage.js';
import {drawRuin,drawFaults} from './ruin-art.js';

const step=g=>g.tick(1/120);
function gate(map){
  const p=Object.assign(fresh(),{step:map*10+9,auto:false});
  const g=new Battle(p,undefined,undefined,true,null,{live:true});
  g.mobs=[];g.lane.group=g.lane.groups.length-2;laneClear(g);
  const b=g.boss,h=g.hero;
  g.time=g.lane.entry+.6;g.lane.sighted=g.time-1;g.lane.counterSeen=true;
  g.cooldown=Infinity;g.outfit=null;g.pet=null;g.second=true;
  b.max=100000;b.hp=30000;b.next=Infinity;b.speed=0;b.camp.awake=true;
  h.x=b.x-185;h.y=b.y;h.guard=0;
  h.hp=g.status.max=1000000;g.status.attack=1;g.status.resist=1;
  assert.ok(enterFury(g,true));
  return g;
}

test('ten arena swaps wait for the cut, both attacks shatter on the marked beats even on a miss',()=>{
  for(const i of furies.keys())for(const art of furyMoves(i)){
    const g=gate(i),l=g.lane,site=l.ruin;
    assert.ok(!drawRuin(null,g,0,0,500,1100)); // before strike
    while(l.fury)step(g);
    assert.ok(!drawRuin(null,g,0,0,500,1100)); // unavailable backdrop
    const a=castDuel(g,g.boss,art);
    g.hero.x=g.boss.x+355;
    g.boss.next=Infinity;
    const hp=g.hero.hp,zones=l.hazards.slice();
    while(g.time<a.last){
      const prev=g.time;step(g);
      if(g.time<a.impact)assert.equal(site.fall[1],Infinity);
      if(g.time<a.last)assert.equal(site.fall[2],Infinity);
      for(const z of zones)if(prev<z.impact&&g.time>=z.impact){
        assert.ok(z.hit);
        assert.ok(g.scars.some(m=>m.at===z.impact&&m.y===z.y&&m.x>=Math.min(z.x,z.ex)&&m.x<=Math.max(z.x,z.ex)),art.name);
      }
      assert.ok(g.scars.length<=6);
    }
    assert.equal(site.fall[1],a.impact+.045);
    assert.equal(site.fall[2],a.last+.11);
    assert.equal(g.hero.hp,hp);
    g.begin(true);assert.equal(g.scars,null);assert.ok(!g.lane);
  }
});

test('sealing the boss before impact leaves the flanking props intact',()=>{
  const g=gate(9);
  while(g.lane.fury)step(g);
  const a=castDuel(g,g.boss,furyMoves(9)[0]);
  g.boss.seal=g.time+5;
  while(g.time<a.last+.11)step(g);
  assert.equal(g.lane.ruin.fall[1],Infinity);
  assert.equal(g.lane.ruin.fall[2],Infinity);
  assert.ok(g.scars.every(m=>m.at<a.impact));
});

test('heavy player attacks mark the real landing and stamped foot, even outside the boss stage',()=>{
  for(const id of [44,50]){
    const p=Object.assign(fresh(),{auto:false,level:200});
    p.owned.fill(8);p.decks[0]=[id,...Array(7).fill(null)];
    const g=new Battle(p);g.preview=true;g.mobs=[];g.pet=null;
    Object.assign(g.hero,{x:980,y:835});
    const e=g.spawn({x:1106,y:835},0,false,10);
    e.hp=e.max=1e7;e.next=Infinity;e.camp={};
    g.cast(id,e);g.cooldown=Infinity;
    if(id===44)assert.ok(!g.scars);
    for(let n=0;n<200&&!g.scars;n++)step(g);
    assert.ok(g.scars?.length);
    assert.ok(Math.abs(g.scars[0].x-g.hero.x)<16&&Math.abs(g.scars[0].y-g.hero.y)<3);
    if(id===44)assert.ok(g.hero.x>1070);
  }
});

test('idle combat has bounded decals and a single still on reduced motion, then none',()=>{
  const g={time:2,live:true,info:{map:1}},pic={width:1256,height:628};
  atlas[floorSheet(1)]=pic;
  const draws=[];
  const ctx={globalAlpha:1,save(){},restore(){},translate(){},rotate(){},drawImage(...args){draws.push(args)}};
  for(let j=0;j<500;j++)fracture(g,10+(j%10)*39,50,129);
  assert.equal(g.scars.length,6);
  const sample=()=>{draws.length=0;drawFaults(ctx,g,0,0,480,900);return draws.length};
  g.time+=.15;
  assert.ok(sample()>6&&sample()<=20);
  g.renderTier=2;assert.ok(sample()<=2);
  g.renderTier=0;g.reducedMotion=true;assert.equal(sample(),1);
  g.time+=3.3;assert.equal(sample(),0);
  g.resting=true;fracture(g,270,50,170);assert.equal(sample(),0);
  delete atlas[floorSheet(1)];
});

test('returning to the field drops all arena sheets except terrain used by equipped attacks',()=>{
  const all=new Set(furies.flatMap((_,i)=>[...furySheets(i),...sceneSheets(i)]));
  const p=fresh();p.decks[0][0]=44;
  for(const key of all)atlas[key]={};
  trimHuntAssets({info:{map:7},p},0,[]);
  assert.deepEqual([...all].filter(key=>atlas[key]),[floorSheet(7)]);
  trimHuntAssets(null,-1,[]);
  assert.ok([...all].every(key=>!atlas[key]));
});
