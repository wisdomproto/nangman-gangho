import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const source=await readFile(new URL('./hd-worker.js',import.meta.url),'utf8');
const {pack,bounds}=runInNewContext(source+'\n;({pack,bounds})',{self:{}});

test('transparent margins keep filtered texels and fractional frame registration',()=>{
  const width=161,height=80,buffer=new Uint8ClampedArray(width*height*4);
  for(const [x,y] of [[5,6],[30,33],[54,12],[75,16],[87,35],[144,55],[149,76]]){
    buffer[(width*y+x)*4+3]=1;
  }
  const cells=bounds({getImageData:()=>({data:buffer})},width,height,4,8);
  assert.equal(cells.length,8);
  assert.equal(cells.filter(Boolean).length,4);
  const layout=pack(cells);
  assert.ok(layout.w*layout.h<width*height);
  const filled=new Set();
  for(const [j,cell] of layout.sorted.entries()){
    const [dx,dy]=layout.positions[j];
    const i=cells.indexOf(cell);
    const x=i%4*width/4+1,y=Math.floor(i/4)*40+1;
    assert.equal(cell.l+cell.sx,x+cell.ox*(width/4-2));
    assert.equal(cell.t+cell.sy,y+cell.oy*38);
    assert.ok(dx+cell.width<=layout.w&&dy+cell.height<=layout.h);
    for(let row=0;row<cell.height;row++)for(let col=0;col<cell.width;col++){
      const index=(dy+row)*layout.w+dx+col;
      assert.ok(!filled.has(index));
      filled.add(index);
    }
  }
  for(let i=0;i<buffer.length;i+=4){
    if(!buffer[i+3])continue;
    const x=i/4%width,y=Math.floor(i/4/width);
    const cell=cells[Math.floor(y/40)*4+Math.floor(x*4/width)];
    assert.ok(x>=cell.l&&x<cell.l+cell.width&&y>=cell.t&&y<cell.t+cell.height);
  }
});

test('a late decode cannot replace a new selection or leak its bitmap',async()=>{
  const {previewHD}=await import('./hd-effects.js');
  const {atlas}=await import('./actors.js');
  const posted=[];
  const {Worker,OffscreenCanvas,createImageBitmap,Image}=globalThis;
  let worker;
  globalThis.Worker=class {
    constructor(){worker=this}
    postMessage(job){posted.push(job)}
  };
  globalThis.OffscreenCanvas=globalThis.Image=class {};
  globalThis.createImageBitmap=()=>{};
  let closes=0;
  const bitmap=()=>({close(){closes++}});
  try{
    const first=previewHD(4);
    await previewHD(null);
    const second=previewHD(4);
    const latest=bitmap();
    worker.onmessage({data:{id:posted[1].id,image:latest}});
    await second;
    worker.onmessage({data:{id:posted[0].id,image:bitmap()}});
    await first;
    assert.equal(atlas['hd-dragonwave'],latest);
    assert.equal(closes,1);
    await previewHD(null);
    assert.equal(closes,2);
  }finally{
    for(const [key,value] of Object.entries({Worker,OffscreenCanvas,createImageBitmap,Image})){
      if(value===undefined)delete globalThis[key];
      else globalThis[key]=value;
    }
  }
});

test('six-pose hits and paired streaks interpolate within one attack only',async()=>{
  const {hdRow,hdStream,sheetColumns,sheetCount}=await import('./hd-effects.js');
  const {atlas}=await import('./actors.js');
  const calls=[];
  const c={globalAlpha:.8,drawImage(im,x,y){calls.push([x,y,Math.round(this.globalAlpha*100)])}};
  assert.equal(hdRow(c,'field2',1,2,0,0,150,130,1),false);
  atlas['hd-field2']={width:2304,height:768};
  atlas['hd-jets']={width:1536,height:1024};
  try{
    for(const name of ['field0','field9','lord2','talons','omen','duet','volts0','embers','flurry','splinters']){
      assert.equal(sheetCount(name),12);
      assert.equal(sheetColumns(name,sheetCount(name)),6);
    }
    hdRow(c,'field2',0,5.8,0,0,155,120,1);
    hdRow(c,'field2',1,2.25,0,0,155,120,1);
    assert.deepEqual(calls.splice(0),[[1921,1,80],[769,385,60],[1153,385,20]]);
    hdStream(c,'jets',true,.5,0,0,700,105,1);
    hdStream(c,'jets',false,1,0,0,700,105,1);
    assert.deepEqual(calls,[[769,257,40],[769,513,40],[1,769,80]]);
    assert.equal(c.globalAlpha,.8);
  }finally{
    delete atlas['hd-field2'];delete atlas['hd-jets'];
  }
});

test('the active field stays loaded through a keeper and is released on dungeon entry',async()=>{
  const {encounterHD}=await import('./hd-effects.js');
  const {atlas}=await import('./actors.js');
  const Image=globalThis.Image;
  globalThis.Image=class {async decode(){}};
  try{
    const g={info:{map:5,stage:4}};
    await encounterHD(null,g);
    const field=atlas['hd-field5'];
    assert.ok(field&&atlas['hd-splinters']);
    assert.equal(atlas['hd-lord2'],undefined);
    g.info.stage=5;g.lane={};
    await encounterHD(null,g);
    assert.equal(atlas['hd-field5'],field);
    assert.ok(atlas['hd-lord2']);
    await encounterHD({kind:'gold'},g);
    assert.ok(atlas['hd-embers']);
    assert.equal(atlas['hd-field5'],undefined);
    assert.equal(atlas['hd-lord2'],undefined);
    await encounterHD({kind:'journey',encounter:'raid',map:3},g);
    assert.ok(atlas['hd-field3']&&atlas['hd-embers']);
    await encounterHD({kind:'journey',encounter:'chief',map:9},g);
    assert.ok(atlas['hd-omen']&&atlas['hd-jets']&&atlas['hd-glint']);
    assert.equal(atlas['hd-field3'],undefined);
    await encounterHD({kind:'bounty',map:8},g);
    assert.ok(atlas['hd-omen']&&atlas['hd-splinters']&&atlas['hd-glint']);
    assert.equal(atlas['hd-jets'],undefined);
  }finally{
    await encounterHD(null);
    if(Image===undefined)delete globalThis.Image;
    else globalThis.Image=Image;
  }
});
