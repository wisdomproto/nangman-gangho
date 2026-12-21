import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldPixels,fieldResolution} from './field-resolution.js';

test('slow frames reduce field pixels only after sustained pressure and recover gradually',()=>{
  const sample=fieldResolution();
  function run(seconds,fps){
    let tier;
    for(let i=0;i<seconds*fps;i++)tier=sample(1/fps);
    return tier;
  }
  assert.equal(run(4,60),0);
  assert.equal(sample(.2),0);
  assert.equal(run(1,30),0);
  sample(0);
  assert.equal(run(1,30),0);
  assert.equal(run(1,30),1);
  assert.equal(run(3,30),2);
  assert.equal(sample(0),2);
  assert.equal(run(10,60),2);
  assert.equal(run(3,60),1);
  assert.equal(run(14,60),0);
});
test('field preserves aspect and never upscales low density screens',()=>{
  assert.deepEqual(fieldPixels(360,800,3,0),[900,2000]);
  assert.deepEqual(fieldPixels(360,800,3,2),[612,1360]);
  assert.deepEqual(fieldPixels(360,800,1,2),[360,800]);
});
