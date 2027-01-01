import {hd,encounterHD,previewHD} from './hd-effects.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {atlas} from './actors.js';
import {impactArt} from './impact-art.js';
import {battleArt} from './practice.js';
import {tidalPalm,frostBreak,craneWings,goldenReprisal,dancingCuts,flyingArt,groundedArt,guardWave,innerArt,hammerFist,iceSpire} from './flow-art.js';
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
    for(const [id,key] of [[31,'qi-currents/1'],[41,'hand-forms/2'],[45,'bloom-fall/0']]){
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

test('painted attacks advance their own source cells even with particles disabled',()=>{
  for(const reduced of [true,false])for(const dir of [0,Math.PI]){
    for(const [draw,key,row,duration,count] of [
      [tidalPalm,'silk-bell',0,.64,8],[frostBreak,'frost-wing',2,.79,8],
      [craneWings,'frost-wing',0,.58,8],
      [dancingCuts,'sword-dance',0,1.6,16]
    ]){
      const cells=new Set();
      const f={dir,size:350,sequence:1,duration};
      sample((c,u)=>{
        const age=u*duration;
        const decal=(_,x,y,w,h,img,n,r,frame,alpha)=>{
          assert.equal(img,key);assert.equal(r,row);
          assert.ok([x,y,w,h,alpha,frame].every(Number.isFinite));
          assert.ok(frame>=0&&frame<count);
          cells.add(Math.floor(frame));if(frame%1>.01)cells.add(Math.ceil(frame)%count);
        };
        draw(c,f,age,u,reduced,decal);
      });
      assert.equal(cells.size,count,key);
    }
  }
});

test('golden reprisal animates both convergence and contact on the foe',()=>{
  for(const counter of [false,true])for(const reduced of [false,true]){
    const f={dir:1,size:376,counter,delay:counter?.085:.115};
    const check=sample((c,u)=>goldenReprisal(c,f,u*(f.delay+.42),reduced));
    check('impact-wisp/3');check('impact-wisp/0');
  }
});

test('HD effects keep native cells, blend neighbours and wrap the sword dance',()=>{
  const cells=[],c={globalAlpha:.8,drawImage(...args){cells.push(args)}};
  assert.equal(hd(c,'nova',0,0,0,624),false);
  atlas['hd-nova']={width:4096,height:2048};
  atlas['hd-dance']={width:2048,height:2048};
  try{
    hd(c,'nova',3.5/8,0,0,624);
    assert.deepEqual(cells.map(row=>row.slice(1,5)),[[3073,1,1022,1022],[1,1025,1022,1022]]);
    cells.length=0;
    hd(c,'nova',1,0,0,624);
    assert.equal(cells.length,0);
    hd(c,'dance',15.5/16,0,0,428);
    assert.deepEqual(cells.map(row=>row.slice(1,5)),[[1537,1537,510,510],[1,1,510,510]]);
    assert.equal(c.globalAlpha,.8);
  }finally{
    delete atlas['hd-nova'];delete atlas['hd-dance'];
  }
});

test('HD loops wrap and packed sheets preserve impact frames',()=>{
  const cells=[],c={globalAlpha:.75,drawImage(...args){cells.push(args.slice(1,5))}};
  for(const [name,n,size] of [['tide',12,832],['arc',18,704],['petals',18,640],['ridge',36,512],['blaze',20,512],['roar',6,512],['butterfly',6,512]]){
    const cols=n===6?3:name==='arc'?5:name==='blaze'||name==='tide'?4:6,key='hd-'+name;
    atlas[key]={width:size*cols,height:size*Math.ceil(n/cols)};
    try{
      cells.length=0;
      hd(c,name,(n-.5)/n,0,0,455);
      assert.deepEqual(cells[0],[((n-1)%cols)*size+1,Math.floor((n-1)/cols)*size+1,size-2,size-2]);
      assert.equal(cells.length,name==='tide'?2:1);
      assert.equal(c.globalAlpha,.75);
    }finally{delete atlas[key]}
  }
});

test('HD scenes share common art with a preview and release unused spirits',async()=>{
  const image=globalThis.Image;
  globalThis.Image=class {async decode(){}};
  try{
    await encounterHD({kind:'career',path:2});
    assert.ok(atlas['hd-tiger']&&atlas['hd-wyrm']);
    await previewHD(50);
    const shared=atlas['hd-wildfire'];
    assert.ok(shared&&atlas['hd-vent']);
    await encounterHD({kind:'mine'});
    assert.equal(atlas['hd-tiger'],undefined);
    assert.equal(atlas['hd-wildfire'],shared);
    await previewHD(null);
    assert.equal(atlas['hd-vent'],undefined);
    assert.equal(atlas['hd-wildfire'],shared);
    await encounterHD(null);
    assert.equal(atlas['hd-wildfire'],undefined);
  }finally{
    if(image)globalThis.Image=image;
    else delete globalThis.Image;
  }
});

test('wide effects keep eight independent frames and correct strip boundaries',()=>{
  const cells=[],c={globalAlpha:1,drawImage(...args){cells.push(args.slice(1,5))}};
  for(const name of ['party-lance','party-stream','inferno']){
    const key='hd-'+name;
    atlas[key]={width:1536,height:1024};
    try{
      cells.length=0;
      for(let n=0;n<8;n++)hd(c,name,n/8,0,0,350,115);
      assert.deepEqual(cells,Array.from({length:8},(_,i)=>[1+i%2*768,1+(i>>1)*256,766,254]));
      cells.length=0;
      hd(c,name,1.9375,0,0,350,115,1,true);
      assert.deepEqual(cells,[[769,769,766,254],[1,1,766,254]]);
    }finally{delete atlas[key]}
  }
});

test('closing previews releases only sheets no longer used in battle',async()=>{
  const image=globalThis.Image;
  globalThis.Image=class {async decode(){}};
  try{
    const g={p:{signature:22},pet:{id:6},outfit:{art:{id:7}},lane:null};
    await encounterHD(null,g);
    const lance=atlas['hd-party-lance'],dragon=atlas['hd-inferno'];
    assert.ok(lance&&dragon&&atlas['hd-tide']);
    await previewHD('ally4');
    assert.ok(atlas['hd-party-stream']&&atlas['hd-petals']);
    await previewHD(null);
    assert.equal(atlas['hd-party-stream'],undefined);
    assert.equal(atlas['hd-party-lance'],lance);
    g.outfit=g.pet=g.p.signature=null;
    await encounterHD({kind:'rival',rival:19},g);
    assert.equal(atlas['hd-inferno'],dragon);
    assert.equal(atlas['hd-tide'],undefined);
    assert.equal(atlas['hd-party-lance'],undefined);
    await encounterHD(null,{...g,lane:{},info:{map:8,stage:5}});
    assert.ok(atlas['hd-bolt']);
    assert.equal(atlas['hd-inferno'],undefined);
  }finally{
    await encounterHD(null);
    if(image)globalThis.Image=image;
    else delete globalThis.Image;
  }
});
