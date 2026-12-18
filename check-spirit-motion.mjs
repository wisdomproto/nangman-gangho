import assert from 'node:assert/strict';
import {test} from 'node:test';
import {atlas} from './actors.js';
import {raidPreview} from './foe-preview.js';
import {raidStrike} from './raid-effects.js';
import {jadeFlight} from './spirit-flight.js';
import {startPair,advancePair} from './twin-flight.js';
import {impactArt} from './impact-art.js';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {battleArt} from './practice.js';
import {raidFiles} from './raiders.js';

// Capture which source pose is actually drawn, independent of its screen size.
function recorder(){
  const draws=[],stack=[];
  let state={x:0,y:0,d:1};
  const c={
    globalAlpha:1,
    save(){stack.push({...state,alpha:this.globalAlpha})},
    restore(){state=stack.pop();this.globalAlpha=state.alpha},
    translate(x,y){state.x+=x;state.y+=y},scale(d){state.d*=d},rotate(){},
    drawImage(img,sx,sy,sw,sh,dx,dy,w,h){
      assert.ok([sx,sy,sw,sh,dx,dy,w,h,state.x,state.y,this.globalAlpha].every(Number.isFinite));
      draws.push({...state,img,col:Math.floor(sx/200),row:Math.floor(sy/200),w});
    },
    beginPath(){},lineTo(){},closePath(){},fill(){}
  };
  return {c,draws};
}

test('tower phoenix uses 16 poses and dives to the marked spot on the actual damage tick',t=>{
  const bird=atlas['jade-dive']={width:800};
  const bolt=atlas['storm-strokes']={width:1200},plume=atlas['impact-bloom']={width:1200};
  t.after(()=>{delete atlas['jade-dive'];delete atlas['storm-strokes'];delete atlas['impact-bloom']});
  assert.ok(raidFiles('xp').includes('jade-dive'));
  for(const sweep of [false,true]){
    const {g,seek,beats:[hit]}=raidPreview('xp',3,{sweep});
    const z=g.boss.cast.zone,mark=g.hero.x;
    const seen=new Set(),sizes=new Set();
    for(let i=1;i<100;i++){
      const {c,draws}=recorder();
      const now=hit*i/100;
      seek(now);
      raidStrike(c,z,now,true);
      assert.equal(draws.length,1);
      const d=draws[0];assert.equal(d.img,bird);
      seen.add(d.row*4+d.col);sizes.add(d.w);
    }
    assert.deepEqual([...seen],Array.from({length:16},(_,i)=>i));
    assert.equal(sizes.size,1);
    assert.equal(g.hero.hp,g.status.max);
    assert.ok(jadeFlight(z,.6).y<jadeFlight(z,0).y-70);
    assert.deepEqual(jadeFlight(z,1),{x:mark,y:z.y-18,frame:15});
    seek(hit+.001);assert.ok(g.hero.hp<g.status.max);
    const {c,draws}=recorder();raidStrike(c,z,g.time,true);
    assert.ok(draws.some(d=>d.img===bolt&&d.row===0));
    assert.ok(draws.some(d=>d.img===plume&&d.row===0));
    const strokes=new Set(),feathers=new Set();
    for(let i=1;i<=55;i++){
      draws.length=0;raidStrike(c,z,hit+i*.01,false);
      for(const d of draws){
        if(d.img===bolt)strokes.add(d.col);
        if(d.img===plume)feathers.add(d.col);
        if(i>10)assert.notEqual(d.img,bird);
        if(i>32)assert.notEqual(d.img,bolt);
      }
    }
    assert.equal(strokes.size,6);assert.equal(feathers.size,6);
  }
});

test('the grounded tiger and diving dragon take separate paths to the same moving enemy',()=>{
  for(const file of [...impactArt,'wingbeats','twin-spirits','body-arts','tiger-leap','ink-blades'])assert.ok(battleArt.includes(file));
  for(const reduced of [false,true])for(const side of [-1,1])for(const sequence of [0,1,2,3]){
    const f={sequence,x:0,y:0,aim:{x:sequence?0:side*320,y:0},at:0,start:0,flight:.566};
    startPair(f,side);
    const {tiger,dragon}=f.pair;
    for(let i=1;i<=60;i++){
      f.aim.x+=side*Math.sin(i/5);f.aim.y+=.21;
      advancePair(f,f.flight*i/60,reduced);
      assert.equal(tiger.side,side);
      assert.equal(dragon.mirror,sequence?-side:side);
      if(i===30)assert.ok(tiger.pawY-dragon.y>50);
    }
    assert.ok(dragon.path.length>6);
    assert.ok(Math.hypot(dragon.x-f.aim.x,dragon.y+36-f.aim.y)<.001);
    assert.ok(Math.hypot(tiger.pawX-f.aim.x,tiger.pawY+29-f.aim.y)<.001);
  }
});

test('ink cuts, twin contacts and six lightning vertices follow their distinct attack clocks',()=>{
  for(const id of [1,15,51,53]){
    const p=fresh();p.auto=false;p.owned.fill(1);
    const g=new Battle(p);g.preview=true;g.mobs=[];g.cooldown=Infinity;
    const target=g.spawn({x:g.hero.x+190,y:g.hero.y},0,false,10);
    target.hp=target.max=999999;target.next=Infinity;
    const seen=new Set();g.cast(id,target);
    for(let i=0;i<440;i++){
      g.tick(1/120);
      for(const f of g.fx)seen.add(f);
    }
    const all=type=>[...seen].filter(f=>f.type===type);
    if(id===1){
      assert.deepEqual(all('inkCut').map(f=>f.beat),[0,1,2]);
      assert.equal(all('plum').length+all('flower').length,0);
    }
    if(id===15)assert.equal(all('plum').length,5);
    if(id===51)assert.deepEqual(all('twinHit').map(f=>f.last),[false,false,false,true]);
    if(id===53){
      const bolts=all('bolt'),cages=all('thunderCage');
      assert.equal(bolts.length,9);assert.equal(cages.length,1);
      assert.equal(cages[0].at,bolts.at(-1).at);
      assert.deepEqual(cages[0].vertices,bolts.slice(0,6).map(({x,y})=>({x,y})));
      assert.equal(all('rite').filter(f=>f.id===53).length,0);
    }
  }
});
