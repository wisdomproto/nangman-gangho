import assert from 'node:assert/strict';
import {test} from 'node:test';
import {drawRay} from './rays.js';
import {fingerRay} from './codex.js';
import {drawSpirit,flightLift,spiritSheet,spiritPose} from './technique-effects.js';
import {battleArt} from './practice.js';

const context=()=>({
  save(){},restore(){},scale(){},translate(){},rotate(){},fillRect(){},fill(){},
  moveTo(){},lineTo(){},beginPath(){},quadraticCurveTo(){},closePath(){}
});

test('the finger beam has a wide lit core with a single straight hit front',()=>{
  assert.deepEqual([fingerRay.pulses,fingerRay.width,fingerRay.reach,fingerRay.speed],[1,8,512,6400]);
  for(const reduced of [true,false])for(const angle of [0,-.75,1.57,3.14]){
    const c=context(),lines=[],sprites=[];
    c.fillRect=(x,y,w,h)=>lines.push({x,y,w,h});
    const f={id:26,ray:{length:480},view:{x:30,y:-22,a:angle,scale:1.06},duration:fingerRay.life,front:260};
    drawRay(c,f,.052,(_,x,y,w,h,key,n,row,frame,opacity,anchor)=>sprites.push({x,w,h,key,row,anchor}),reduced);
    assert.equal(lines.length,2);
    assert.ok(lines[1].h>=6&&lines[0].h>lines[1].h);
    assert.ok(lines.every(l=>l.w===f.front*f.view.scale&&l.x===0&&l.y===-l.h*.5));
    assert.equal(sprites[0].anchor,0);
    assert.equal(sprites[1].x,lines[1].w);
    assert.ok(sprites[0].h>=180);
  }
});

test('pounce and wing beats use all four poses in separate rows and finish in the landing pose',()=>{
  assert.ok(battleArt.includes(spiritSheet));
  assert.equal(spiritPose(49,.17,.5),undefined);
  for(const [row,id] of [[0,38],[2,39],[3,28]]){
    const seen=new Set(),spans=[.39,.35,.4,.58];
    const f={id,dir:0,size:150,sequence:0};
    for(let j=0;j<=40;j++){
      const u=j/40;
      assert.ok(drawSpirit(context(),f,spans[row]*u,u,(_,x,y,w,h,key,n,r,frame)=>{
        assert.equal(key,spiritSheet);assert.equal(r,row);assert.equal(n,4);
        assert.ok(frame>=0&&frame<=3);seen.add(Math.round(frame));
      },true));
    }
    assert.equal(seen.size,4);
  }
  assert.equal(spiritPose(38,.39,1),3);
  assert.notEqual(spiritPose(39,.12,.3,0),spiritPose(39,.12,.3,2));
  for(const id of [38,49]){
    const landing=id===49?15:38;
    assert.equal(flightLift(id,0),landing);assert.ok(flightLift(id,.5)>78);
    assert.ok(Math.abs(flightLift(id,1)-landing)<.001);
  }
});
