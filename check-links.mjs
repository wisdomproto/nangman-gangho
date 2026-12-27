import test from 'node:test';
import assert from 'node:assert/strict';
import {pairs,activePairs,thunderChain,newPair} from './links.js';
import {fresh} from './progress.js';
import {Battle} from './combat.js';

function scene(pair,enabled=true){
  const p=fresh();p.auto=false;p.level=200;p.owned.fill(10);
  p.decks[0]=[pair.id,enabled?pair.partner:null,...Array(6).fill(null)];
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
    if(impact?.link)hits.push({e,n,id,tag:impact.link});
    hit(e,n,id,impact);
  };
  const advance=seconds=>{for(let i=0;i<seconds*120;i++)g.tick(1/120)};
  return {g,hits,advance};
}

test('Only known partners in open slots on the current preset activate',()=>{
  const p=fresh();p.owned.fill(10);p.level=1;
  p.decks[0]=[4,null,null,null,3,null,null,null];
  assert.equal(activePairs(p).length,0);
  p.level=200;assert.equal(activePairs(p)[0].id,4);
  p.preset=1;assert.deepEqual(activePairs(p).map(q=>q.id),[12]);
  p.preset=0;p.owned[3]=0;assert.equal(activePairs(p).length,0);
});
for(const pair of pairs)test(pair.name+' changes real hits only when paired',()=>{
  for(const enabled of [false,true]){
    const {g,hits,advance}=scene(pair,enabled);
    g.cast(pair.id,g.mobs[0]);g.cooldown=Infinity;advance(4.5);
    assert.equal(hits.length>0,enabled);
    if(pair.id===2)assert.equal(new Set(hits.map(h=>h.e)).size,hits.length);
    if(pair.id===44)for(const e of g.mobs)assert.ok(hits.filter(h=>h.e===e).length<=3);
  }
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
test('A chain cannot jump into a later gate wave',()=>{
  const {g,hits,advance}=scene(pairs.find(q=>q.id===2));
  thunderChain(g,g.mobs[0],100);
  g.begin(true,true);
  advance(.25);assert.equal(hits.length,0);
});

test('Removing a member disables the next cast without affecting other pairs',()=>{
  const {g}=scene(pairs.find(q=>q.id===26));
  g.p.decks[0].splice(2,2,2,32);
  g.refresh();
  assert.deepEqual(g.links.map(q=>q.id),[26,2]);
  g.p.decks[0][1]=null;
  g.refresh();
  assert.deepEqual(g.links.map(q=>q.id),[2]);
  g.cast(26,g.mobs[0]);
  assert.equal(g.hero.state.link,undefined);
});

test('Every pair unlocks exactly at its combined art level, either member can lead',()=>{
  const p=fresh();p.level=200;
  assert.equal(pairs.length,15);
  for(const [i,q] of pairs.entries()){
    p.decks[0]=[q.id,q.partner,...Array(6).fill(null)];
    const need=[3,5,7][Math.floor(i/5)];
    for(const id of [q.id,q.partner]){
      p.owned.fill(1);
      p.owned[id]=(need-2)*(need-1)/2;
      assert.deepEqual(activePairs(p),[]);
      p.owned[id]=(need-1)*need/2;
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
  assert.deepEqual(activePairs(p),[first]);
});
