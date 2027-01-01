import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gainStep,reading} from './power-rise.js';
import {weatherLevel} from './atmosphere.js';
import {acts} from './codex.js';
import {fresh,stats,train,investGrowth} from './progress.js';

test('a held drill counts actual gains and its score settles at the saved rating',()=>{
  const p=fresh();p.coins=2000000;
  const base=stats(p).strength;
  let s,now=0;
  for(let i=0;i<15;i++){
    const before=stats(p).strength;
    assert.ok(train(p,0));
    const after=stats(p).strength;
    now+=i<5?175:93;
    const current=s?reading(s,now):base;
    s=gainStep(s,'train:0',before,after,now,true);
    assert.equal(s.base,base);
    assert.equal(s.count,i+1);
    assert.equal(reading(s,now),current);
    assert.ok(reading(s,now+28)>=current);
    assert.equal(reading(s,now+180),after);
  }
  assert.equal(s.to-s.base,stats(p).strength-base);
  assert.equal(s.release,Infinity);
  s.held=false;s.released=true;
  assert.equal(gainStep(s,'train:0',s.to,s.to+1,now+22).count,1);
});
test('no phantom gains, cross-stat accumulation or carry over from a different loadout',()=>{
  const p=fresh();p.level=17;
  const base=stats(p).strength;
  investGrowth(p,0);
  const score=stats(p).strength;
  const gain=gainStep(null,'point:0',base,score,0);
  assert.equal(gainStep(gain,'point:0',score,score,1),null);
  assert.equal(gainStep(gain,'wear:1',score,base,2),null);
  assert.equal(gainStep(gain,'point:0',score,score+1,80).count,2);
  assert.equal(gainStep(gain,'point:0',score,score+1,620).count,1);
  assert.equal(gainStep(gain,'point:1',score,score+1,80).base,score);
  assert.equal(gainStep(gain,'point:0',score+8,score+9,80).base,score+8);
});
test('live fields and gates keep motion in dense waves, while rest and reduced motion retain only still lighting',()=>{
  const g={live:true};
  assert.equal(weatherLevel(g),0);
  assert.equal(weatherLevel({...g,lane:{},renderTier:1}),1);
  assert.equal(weatherLevel({...g,visualLevel:3}),3);
  assert.equal(weatherLevel({...g,trance:{active:{}}}),2);
  assert.equal(weatherLevel({...g,reducedMotion:true}),4);
  assert.equal(weatherLevel({...g,resting:true}),4);
  for(const extra of [{live:false},{preview:true},{trial:{}},{arena:{}},{endless:{}},{peek:301},{lane:{parry:{}}},{lane:{finishing:{}}},{lane:{defeat:{}}}]){
    assert.equal(weatherLevel({...g,...extra}),-1);
  }
});
test('all chapter beds and the growth samples stay under a megabyte together',()=>{
  const beds=acts.map((_,i)=>readFileSync(new URL('air-'+i+'.mp3',import.meta.url)));
  const rise=readFileSync(new URL('rise.mp3',import.meta.url));
  for(const b of beds)assert.ok(b.length>60000);
  assert.ok(rise.length>30000);
  assert.ok(beds.reduce((sum,b)=>sum+b.length,rise.length)<1000000);
  assert.equal(new Set(beds.map(b=>b.subarray(3000,3300).toString('hex'))).size,acts.length);
});
