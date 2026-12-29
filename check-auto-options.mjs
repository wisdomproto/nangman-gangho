import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,optionGrade,optionPlan,startOptionRoll,selectOptions,save,restore} from './progress.js';

const ok=()=>true;
function player(coins=500){
  return Object.assign(fresh(),{rank:2,coins,optionLevels:[1,1,2,2,2],options:[2,9,9,7,4],
    locks:[true,false,false,false,false]});
}

test('Target preview preserves manual locks and evaluates each line at its original level',()=>{
  const p=player();
  assert.deepEqual(optionPlan(p),{locks:[true,true,true,false,false],open:2,fee:100});
  assert.deepEqual(optionPlan(p,'S'),{locks:[true,true,false,false,false],open:3,fee:80});
  assert.deepEqual(p.locks,[true,false,false,false,false]);
  assert.equal(p.coins,500);
  const run=startOptionRoll(p,ok);
  assert.deepEqual(p.locks,[true,true,true,false,false]);
  assert.equal(run.spent,0);
  assert.equal(run.count,0);
  assert.equal(p.coins,500);
});

test('All qualifying lines from a single roll lock before another roll can spend gold',t=>{
  const p=player(500);
  const draws=[.001,0,.1,.6]; // S and A, at Lv.2
  t.mock.method(Math,'random',()=>draws.shift());
  const run=startOptionRoll(p,ok);
  run.step(8);
  assert.deepEqual(p.locks,[true,true,true,true,true]);
  assert.deepEqual(p.options,[2,9,9,11,10]);
  assert.deepEqual(p.optionLevels,[1,1,2,2,2]);
  assert.equal(optionGrade(p,1),'S');
  assert.equal(run.reason,'locked');
  run.step(8);
  assert.equal(run.count,1);
  assert.equal(run.spent,100);
  assert.equal(p.coins,400);
});

test('Batches stop at new locks and charge the higher fee only for subsequent rolls',t=>{
  const p=player(439),draws=[.9,0,.9,0,.1,0,.6,0];
  t.mock.method(Math,'random',()=>draws.shift()??.9);
  const run=startOptionRoll(p,ok);
  run.step(8);
  assert.equal(run.count,2);
  assert.equal(run.spent,200);
  assert.equal(optionPlan(p).fee,120);
  assert.equal(run.reason,'');
  run.step(8);
  assert.deepEqual(p.options,[2,9,9,9,4]);
  assert.equal(run.count,3);
  assert.equal(p.coins,119);
  assert.equal(run.spent,320);
  assert.equal(run.reason,'gold');
  p.coins+=1000;
  run.step();
  assert.equal(p.coins,1119);
});

test('Already eligible options lock for free even without enough gold for a reroll',()=>{
  const p=player(99);
  assert.equal(startOptionRoll(p,ok).reason,'gold');
  assert.deepEqual(p.locks,[true,true,true,false,false]);
  assert.equal(p.coins,99);
  p.optionTarget='C';
  p.options[4]=6;
  const run=startOptionRoll(p,ok);
  assert.ok(p.locks.every(Boolean));
  assert.equal(run.reason,'locked');
  assert.equal(run.spent,0);
  assert.equal(p.coins,99);
  assert.equal(startOptionRoll(p,ok),null);
});

test('Cancelling, switching option presets or changing the goal never spends more gold',()=>{
  for(const action of ['stop','preset','goal']){
    const p=player(),run=startOptionRoll(p,ok);
    if(action==='stop')run.stop();
    if(action==='preset')selectOptions(p,1);
    if(action==='goal')p.optionTarget='B';
    run.step(8);
    assert.equal(run.reason,'stopped');
    assert.equal(p.coins,500);
    if(action==='preset'){
      assert.ok(!p.locks.some(Boolean));
      selectOptions(p,0);
    }
    assert.deepEqual(p.locks,[true,true,true,false,false]);
  }
});

test('A failed save cannot partially apply a lock or a paid roll',t=>{
  const p=player();
  assert.equal(startOptionRoll(p,()=>false).reason,'save');
  assert.deepEqual(p.locks,[true,false,false,false,false]);
  p.optionLevels.fill(1);
  p.options.fill(2);
  t.mock.method(Math,'random',()=>.001);
  const run=startOptionRoll(p,()=>false);
  run.step();
  assert.equal(run.reason,'save');
  assert.equal(run.spent,0);
  assert.deepEqual(p.locks,[true,false,false,false,false]);
  assert.deepEqual(p.optionLevels,[1,1,1,1,1]);
  assert.deepEqual(p.options,[2,2,2,2,2]);
  assert.equal(p.coins,500);
});

test('Saves retain the selected goal and locks, with a safe default for earlier players',()=>{
  const db=new Map();
  globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
  const p=player();
  delete p.optionTarget;
  assert.ok(save(p));
  assert.equal(restore().optionTarget,'A');
  p.optionTarget='invalid';
  assert.equal(startOptionRoll(p,ok),null);
  assert.ok(save(p));
  assert.equal(restore().optionTarget,'A');
  p.optionTarget='S';
  startOptionRoll(p);
  const saved=restore();
  assert.equal(saved.optionTarget,'S');
  assert.deepEqual(saved.locks,[true,true,false,false,false]);
  assert.equal(saved.coins,500);
  assert.equal(startOptionRoll(fresh(),ok),null);
});
