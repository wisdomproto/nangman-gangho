import assert from 'node:assert/strict';
import {test} from 'node:test';
import {atlas} from './actors.js';
import {impactArt} from './impact-art.js';
import {battleArt} from './practice.js';
import {flyingArt,groundedArt,guardWave,innerArt,hammerFist,iceSpire} from './flow-art.js';
import {duelStrike} from './duel-art.js';

// Record source cells, independent of destination transforms and alpha.
// A growing or rotating still will consequently fail this test.
function sample(draw){
  const cells=new Map();
  const c={globalAlpha:1,save(){},restore(){},translate(){},scale(){},rotate(){},
    createRadialGradient(){return {addColorStop(){}}},fillRect(){},
    drawImage(image,x,y,w,h,...dest){
      assert.ok([x,y,w,h,...dest,this.globalAlpha].every(Number.isFinite));
      assert.ok(x>=0&&y>=0&&x+w<=image.width&&y+h<=image.height);
      const id=image.key+'/'+Math.floor(y/200);
      if(!cells.has(id))cells.set(id,new Set());
      cells.get(id).add(Math.floor(x/200));
    }
  };
  for(let i=0;i<60;i++)draw(c,i/60);
  return (key,min=6)=>assert.ok(cells.get(key)?.size>=min,key+' needs '+min+' poses, got '+[...(cells.get(key)||[])]);
}
for(const key of impactArt)atlas[key]={key,width:1200,height:800};

test('the shell, fists, hand and falling ice animate on a stationary target',()=>{
  for(const key of impactArt)assert.ok(battleArt.includes(key));
  for(const reduced of [false,true]){
    sample((c,u)=>guardWave(c,0,0,156,u*2,.8,reduced))('qi-currents/2');
    sample((c,u)=>hammerFist(c,196,Math.min(1,u*2),Math.max(0,u*2-1),reduced))('hand-forms/1');
    for(const kind of [6,14])sample((c,u)=>innerArt(c,{row:1,kind,dir:.6,size:163},u*.32,u,{reducedMotion:reduced}))('hand-forms/'+(kind===6?3:0),5);
    sample((c,u)=>iceSpire(c,0,0,173,u,1))('bloom-fall/1');
  }
});

test('held projectiles and sustained fields change the primary source, including reduced motion',()=>{
  for(const reduced of [true,false]){
    for(const [id,key] of [[19,'hand-forms/2'],[30,'edge-flow/3'],[33,'edge-flow/2'],[44,'bloom-fall/2']]){
      sample((c,u)=>assert.ok(flyingArt(c,{id,dir:0,size:125,sequence:1},.55*u,u,reduced)))(key,id===19?5:6);
    }
    for(const [id,key] of [[25,'qi-currents/0'],[31,'qi-currents/1'],[41,'hand-forms/2'],[45,'bloom-fall/0']]){
      sample((c,u)=>assert.ok(groundedArt(c,{id,dir:0,size:170,duration:.84,sequence:1,period:.46,turn:.6},u*.84,u,reduced)))(key);
    }
  }
});

test('mace, mask, whirlpool, wave, eclipse and falling blades change pose in both directions',()=>{
  for(const dir of [-1,1])for(const [map,key] of [[1,'qi-currents/3'],[2,'relic-break/1'],[3,'relic-break/2'],[5,'qi-currents/0'],[8,'relic-break/3'],[7,'edge-flow/3']]){
    const duel={map,dir:1,sx:60,rank:map+1,x:160,art:{rage:true},path:1};
    const z={duel,x:190,y:105,r:62,dir,at:0,impact:.9,duration:.59,effect:map===7?'blade':'emblem'};
    sample((c,u)=>duelStrike(c,z,1.49*u,true,()=>{}))(key);
  }
});
