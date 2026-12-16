import assert from 'node:assert/strict';
import test from 'node:test';
import {fresh,save,restore,resetProgress,draw,drawLevel,drawProgress,drawLevelCost,maxDrawLevel} from './progress.js';

const memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)};

test('each equipment category levels at its own cumulative thresholds',()=>{
  const p=fresh(),thresholds=[0,20,50,100,180,300,500,800,1200,1800];
  assert.equal(maxDrawLevel,thresholds.length);
  for(const id of [1,2,3]){
    for(const [i,total] of thresholds.entries()){
      p.draws[id]=total;
      const {level,have,need}=drawProgress(p,id);
      assert.equal(level,i+1);
      assert.equal(have,0);
      assert.equal(need,i+1===maxDrawLevel?0:thresholds[i+1]-total);
      if(total){
        p.draws[id]--;
        assert.equal(drawLevel(p,id),i);
        assert.equal(drawProgress(p,id).have,drawLevelCost(i)-1);
      }
    }
  }
});

test('level progress carries across ten-pulls, with separate guarantee and training counters',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();
  p.stones=3000;
  const first=draw(p,1,10);
  assert.equal(first[9].grade,2);
  assert.deepEqual(drawProgress(p,1),{level:1,have:10,need:20,untilBonus:10,guaranteed:2});
  draw(p,2,1);
  draw(p,1,1);
  const next=draw(p,1,10);
  assert.equal(next.findIndex(item=>item.study),7);
  assert.equal(next.findIndex(item=>item.bonus),8);
  assert.equal(p.insight,2);
  assert.equal(p.stones,800);
  assert.deepEqual(p.draws,[22,21,1,0]);
  assert.deepEqual(drawProgress(restore(),1),{level:2,have:1,need:30,untilBonus:9,guaranteed:2});
  assert.equal(drawLevel(p,2),1);
  assert.equal(drawProgress(p,3).have,0);
});

test('legacy saves retain level, fractional progress and real counts including max level',()=>{
  const p=fresh();
  delete p.drawCredit;
  p.draws=[160,35,90,35];
  save(p);
  const migrated=restore();
  assert.deepEqual(migrated.draws,p.draws);
  assert.deepEqual(drawProgress(migrated,1),{level:4,have:40,need:80,untilBonus:5,guaranteed:3});
  assert.deepEqual(drawProgress(migrated,2),{level:10,have:0,need:0,untilBonus:10,guaranteed:4});
  draw(migrated,3,1);
  const resumed=restore();
  assert.deepEqual(resumed.drawCredit,migrated.drawCredit);
  assert.equal(drawProgress(resumed,3).have,41);
  assert.deepEqual(resumed.draws,[161,35,90,36]);
  assert.equal(resumed.insight,0);
  assert.ok(resetProgress(resumed));
  assert.deepEqual(restore().drawCredit,[0,0,0,0]);
});

test('guarantee preview uses the level at the start of the guaranteed draw',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();
  delete p.drawCredit;
  p.draws=[29,29,0,0];
  p.stones=1100;
  save(p);
  const player=restore();
  assert.equal(drawProgress(player,1).guaranteed,2);
  assert.equal(draw(player,1,1)[0].grade,2);
  assert.equal(drawLevel(player,1),3);
  assert.equal(drawProgress(player,1).guaranteed,3);
  assert.equal(draw(player,1,10)[9].grade,3);
  assert.equal(drawLevel(player,1),4);
  assert.equal(player.insight,2);
});
