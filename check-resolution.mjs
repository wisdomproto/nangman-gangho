import test from 'node:test';
import {paintShaft} from './prism.js';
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

test('recover from repeated 200 ms hunting frames, but ignore pauses and isolated hitches',()=>{
  const sample=fieldResolution();
  for(let i=0;i<5;i++){
    assert.equal(sample(.2),0);
    assert.equal(sample(.4),0);
  }
  for(let i=1;i<=12;i++)assert.equal(sample(.2),Math.floor(i/4));
  for(let i=0;i<60*40;i++)sample(1/60);
  assert.equal(sample(0),0);
});
test('touch devices cap field work without stretching tall displays or upscaling',()=>{
  const [w,h]=fieldPixels(412,915,3,0,true);
  assert.ok(w*h<=1502000&&Math.abs(w/h-412/915)<.001);
  assert.deepEqual(fieldPixels(375,800,3,0,true),[825,1760]);
  assert.deepEqual(fieldPixels(390,844,1,3,true),[390,844]);
  assert.ok(fieldPixels(412,915,3,3,true)[0]<w);
});

test('Long prism beams preserve the fingertip, painted density and the exact moving hit front',()=>{
  for(const width of [254.25,381,508,629.3,655]){
    let origin=0,sign=1,front=-11;
    const ctx={
      save(){},restore(){},translate(x){origin+=sign*x},scale(x){sign*=x},
      drawImage(src,sx,sy,sw,sh,x,y,w,h){
        const a=origin+sign*x,b=origin+sign*(x+w);
        assert.ok(Math.abs(Math.min(a,b)-front)<1e-6);
        assert.ok(sx>=0&&sx+sw<=309&&w/sw<=1);
        front=Math.max(a,b);
      }
    };
    paintShaft(ctx,null,0,0,309,140,-11,0,width,98);
    assert.ok(Math.abs(front-(-11+width))<1e-6);
  }
});
