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
