import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {pairs} from './links.js';
import {trainingMatch,planMatches,duration,hz,targets,targetHealth,modes,sourceName} from './training.js';

function setup(...ids){
  const p=fresh();
  p.level=200;p.step=89;p.owned.fill(21);
  p.decks[0]=[...ids,...Array(8-ids.length).fill(null)];
  return p;
}

test('Only active slots and active connections distinguish non-empty training presets',()=>{
  const p=fresh();
  p.decks[2].fill(null);
  p.decks[2][7]=12; // Dormant until the eighth slot opens.
  assert.deepEqual(planMatches(p),modes.map(mode=>({mode,presets:[0,1]})));
  p.decks[2].fill(null);
  p.owned[12]=3;
  p.linkedArts[1]=[12];
  assert.deepEqual(planMatches(p),modes.flatMap(mode=>[0,1].map(i=>({mode,presets:[i]}))));
  p.decks.forEach(row=>row.fill(null));
  assert.deepEqual(planMatches(p),[]);
});

for(const mode of modes)test('Training '+mode+' replay matches precomputation and actual HP lost without changing the player',()=>{
  const p=setup(26,43,4,3,2,32,40,48);
  p.auto=false;p.preset=1;p.linkedArts[0]=[26,4,2,40];
  p.path=1;p.career.levels[0]=4;
  p.rivalWins=1;p.signature=0;p.encounters.found=['cave'];p.encounters.done=['cave'];
  const before=structuredClone(p);
  const a=trainingMatch(p,0,mode),b=trainingMatch(p,0,mode);
  for(const key of ['basic','career','moon','signature'])assert.equal(a.report.rows[key].damage,0);
  const r=a.step(duration*hz);
  while(!b.finished)b.step(17);
  assert.deepEqual(b.report,r);
  assert.equal(b.elapsed,30);
  assert.equal(a.game.state,'fight');
  assert.equal(a.game.hero.hp,a.game.status.max);
  const rows=Object.values(r.rows);
  assert.equal(r.total,rows.reduce((n,row)=>n+row.damage,0));
  assert.equal(r.hits,rows.reduce((n,row)=>n+row.hits,0));
  assert.equal(a.game.mobs.length,mode==='boss'?1:targets);
  assert.equal(r.total,r.kills*targetHealth(p)+a.game.mobs.reduce((n,e)=>n+e.max-e.hp,0));
  if(mode==='boss'){
    assert.equal(r.kills,0);
    for(const key of ['career','moon','signature','pair:4'])assert.ok(r.rows[key]?.damage>0,key);
  }else assert.ok(r.kills>0);
  for(const key in r.rows)assert.ok(sourceName(key,p,a.game.style),key);
  assert.deepEqual(p,before);
});

test('Training credits only remaining health, and dead targets cannot be counted twice',()=>{
  const p=setup(12,13),match=trainingMatch(p,0,'pack');
  const victim=match.game.mobs[0],hp=victim.hp;
  match.game.damage(victim,hp*100,12);
  match.game.damage(victim,hp*100,12);
  const r=match.step(1);
  assert.equal(r.total,hp);
  assert.equal(r.kills,1);
  assert.equal(r.hits,1);
  assert.equal(match.game.mobs.length,targets);
});

test('Combination burn belongs to its source even after the direct strike has ended',()=>{
  const p=setup(4,3);
  p.linkedArts[0]=[4];
  const m=trainingMatch(p,0,'boss');
  m.game.cooldown=Infinity;
  m.game.damage(m.game.boss,200,3,{link:'sun'});
  const r=m.step(hz*2);
  assert.equal(r.rows['pair:4'].hits,4);
  assert.equal(r.rows['pair:4'].damage,r.total);
  assert.equal(r.rows['art:3'],undefined);
});

test('Disabled and defensive techniques remain visible with zero direct damage',()=>{
  const p=setup(12,8,9);
  p.autoArts[12]=false;
  const r=trainingMatch(p,0,'boss').step(duration*hz);
  assert.ok(r.rows.basic.damage>0);
  for(const id of [12,8,9])assert.deepEqual(r.rows['art:'+id],{damage:0,hits:0});
});

test('The shared auto toggle controls both slots while linked',()=>{
  const p=setup(26,43);
  p.linkedArts[0]=[26];
  p.autoArts[26]=false;
  const off=trainingMatch(p,0,'boss').step(10*hz);
  assert.equal(off.rows['pair:26'].hits,0);
  assert.equal(off.rows['art:43'],undefined);
  p.autoArts[26]=true;p.autoArts[43]=false;
  const on=trainingMatch(p,0,'boss').step(10*hz);
  assert.ok(on.rows['pair:26'].hits>0);
  assert.equal(on.rows['art:43'],undefined);
});

test('Four simultaneous combinations share their timers through Taoist echoes',()=>{
  const p=setup(12,13,40,48,26,43,44,50);
  p.linkedArts[0]=[12,40,26,44];
  p.path=3;p.career.levels[2]=9;
  const m=trainingMatch(p,0,'boss'),g=m.game,stance=g.stance.bind(g);
  let echoes=0;
  g.stance=(id,...args)=>{
    if(g.style?.repeating)echoes++;
    if(id>=0)assert.ok(p.linkedArts[0].includes(id));
    return stance(id,...args);
  };
  const r=m.step(duration*hz);
  assert.ok(echoes>0);
  assert.equal(g.links.length,4);
  for(const q of g.links){
    assert.ok(r.rows['pair:'+q.id].damage>0);
    assert.equal(g.cds[q.id],g.cds[q.partner]);
  }
  assert.ok(!Object.keys(r.rows).some(k=>k.startsWith('art:')));
});

test('All martial combinations are credited as one technique',()=>{
  for(const q of pairs){
    const p=setup(q.id,q.partner);
    p.linkedArts[0]=[q.id];
    const m=trainingMatch(p,0,'boss'),casts=new Set(),stance=m.game.stance.bind(m.game);
    m.game.stance=(id,...args)=>{
      if(id>=0)casts.add(id);
      return stance(id,...args);
    };
    const r=m.step(duration*hz);
    assert.deepEqual([...casts],[q.id],q.name);
    p.linkedArts[0]=[];
    const solo=trainingMatch(p,0,'boss').step(duration*hz);
    const separate=solo.rows['art:'+q.id].damage+solo.rows['art:'+q.partner].damage;
    assert.ok(r.rows['pair:'+q.id]?.damage>1.5*separate,q.name);
    assert.equal(sourceName('pair:'+q.id,p),q.name);
    assert.deepEqual(Object.keys(r.rows).filter(k=>k.startsWith('art:')),[]);
  }
});
