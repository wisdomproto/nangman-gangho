import test from 'node:test';
import assert from 'node:assert/strict';
import {createScreenWake} from './screen-wake.js';

class Lock extends EventTarget {
  released=false;
  async release(){
    this.released=true;
    this.dispatchEvent(new Event('release'));
  }
}

test('An active auto battle holds one screen lock and reacquires it after a pause',async()=>{
  const locks=[],states=[];
  const wake=createScreenWake({async request(type){
    assert.equal(type,'screen');
    const lock=new Lock();
    locks.push(lock);
    return lock;
  }},on=>states.push(on));
  await Promise.all([wake.set(true),wake.set(true)]);
  await wake.set(true);
  assert.equal(locks.length,1);
  await wake.set(false);
  assert.ok(locks[0].released);
  assert.equal(wake.blocked,false);
  await wake.set(true);
  assert.equal(locks.length,2);
  await locks[1].release(); // Platform revocation while the game is visible.
  assert.deepEqual(states,[true,false,true,false]);
  assert.equal(wake.blocked,true);
  await wake.set(true);
  assert.equal(locks.length,3);
  assert.equal(wake.blocked,false);
});

test('A request completing after hide and resume cannot replace the new lock',async()=>{
  const states=[],pending=[];
  const wake=createScreenWake({request:()=>new Promise(resolve=>pending.push(resolve))},on=>states.push(on));
  const old=new Lock(),current=new Lock();
  const first=wake.set(true);
  await wake.set(false);
  const second=wake.set(true);
  pending[1](current);await second;
  pending[0](old);await first;
  assert.ok(old.released);
  assert.ok(!current.released);
  assert.deepEqual(states,[true]);
  await wake.set(false);
  assert.ok(current.released);
  assert.deepEqual(states,[true,false]);
});

test('A missing API or a power denial never shows an active lock',async()=>{
  const states=[];
  const missing=createScreenWake(undefined,on=>states.push(on));
  assert.equal(missing.supported,false);
  await missing.set(true);
  const denied=createScreenWake({async request(){throw new Error('power saver')}},on=>states.push(on));
  await denied.set(true);
  assert.equal(denied.blocked,true);
  assert.deepEqual(states,[]);
});
