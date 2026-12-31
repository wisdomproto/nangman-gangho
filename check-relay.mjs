import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh,restore} from './progress.js';
import {relayOpen,relayFight,readRelay,recordRelay,relayOutcome,crowned,wearRelay} from './relay.js';
import {equipBounty} from './bounty.js';
import {wearHonor} from './endless-season.js';
import {village} from './village.js';

const ok=()=>true;
const fail=()=>false;
const veteran=()=>Object.assign(fresh(),{round:2,step:20});
const win=(n,ms,miss=-1)=>({won:true,marks:Array.from({length:n},(_,i)=>i!==miss),ms});

test('relay opens after the second campaign’s chapter 2 and follows future rounds',()=>{
  const p=Object.assign(fresh(),{step:99});
  assert.equal(relayFight(p),null);
  assert.doesNotMatch(village(p),/relay:home/);
  assert.equal(recordRelay(p,win(10,9500),ok),null);
  p.won=true;
  assert.ok(!relayOpen(p));
  Object.assign(p,{round:2,step:19,won:false});
  assert.equal(relayFight(p),null);
  p.step++;
  assert.ok(relayOpen(p));
  assert.match(village(p),/relay:home/);
  Object.assign(p,{round:3,step:0,won:false});
  assert.equal(relayFight(p).level,1);
  assert.match(village(p),/relay:home/);
});

test('a title needs a single perfect clear; a faster time cannot displace more seals',()=>{
  const p=veteran();
  assert.equal(recordRelay(p,win(10,91000),fail),null);
  assert.deepEqual(p.relay,readRelay());
  assert.equal(recordRelay(p,win(9,66000),ok).record,true);
  for(const miss of [0,1,4]){
    assert.equal(recordRelay(p,win(10,81000,miss),ok).unlocked,false);
    assert.equal(wearRelay(p,'title',ok),false);
  }
  assert.equal(recordRelay(p,win(10,94000),ok).unlocked,true);
  assert.equal(recordRelay(p,win(10,91000),ok).unlocked,false);
  assert.equal(recordRelay(p,win(10,74000,1),ok).fast,true);
  assert.equal(p.relay.best.ms,91000);
  assert.equal(p.relay.fastest,74000);
  assert.ok(crowned(p.relay));
});

test('cosmetics survive restoration, replace only matching slots and respect save failure',()=>{
  const p=veteran();
  p.endlessSeason.high=5000;
  p.bounty.clears=2;p.bounty.titles=[0,1];
  assert.ok(equipBounty(p,'title',0,ok));
  assert.ok(equipBounty(p,'aura',1,ok));
  recordRelay(p,win(10,90000),ok);
  assert.equal(wearRelay(p,'title',fail),false);
  assert.equal(p.bounty.title,0);
  assert.ok(wearRelay(p,'title',ok));
  assert.equal(p.bounty.title,null);
  assert.equal(p.bounty.aura,1);
  assert.ok(wearRelay(p,'aura',ok));
  assert.equal(p.bounty.aura,null);
  const prior=globalThis.localStorage;
  try{
    globalThis.localStorage={getItem:()=>JSON.stringify(p)};
    const loaded=restore();
    assert.deepEqual(loaded.relay,p.relay);
    assert.ok(wearHonor(loaded,1,ok));
    assert.ok(loaded.relay.aura&&!loaded.relay.title);
    assert.ok(wearRelay(loaded,'title',ok));
    assert.equal(loaded.endlessSeason.title,null);
    assert.ok(equipBounty(loaded,'aura',0,ok));
    assert.ok(!loaded.relay.aura&&loaded.relay.title);
    assert.ok(equipBounty(loaded,'title',1,ok));
    assert.equal(loaded.relay.title,false);
  }finally{
    if(prior===undefined)delete globalThis.localStorage;else globalThis.localStorage=prior;
  }
});

test('malformed, partial and timed out runs never award the crown',()=>{
  for(const best of [win(11,34000),win(10,-1),win(10,300001),{marks:Array(10).fill(1),ms:90000}]){
    assert.deepEqual(readRelay({title:true,aura:true,best}),readRelay());
  }
  const p=veteran(),run={...win(9,79000),life:.45};
  const g=new Battle(p,undefined,undefined,true,relayFight(p,run),{live:true});
  g.time=g.lane.finish;
  g.tick(1/120);
  const result=relayOutcome(g);
  assert.equal(result.reason,'시간 초과');
  assert.ok(!result.won&&!result.complete);
  assert.equal(result.marks.length,9);
  assert.equal(recordRelay(p,result,ok),null);
  assert.ok(!crowned(p.relay));
});
