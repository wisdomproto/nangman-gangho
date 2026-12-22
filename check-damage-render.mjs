import test from 'node:test';
import assert from 'node:assert/strict';
import {drawDamage} from './damage-art.js';

test('dense volleys reuse labels, update combo totals and bound cache churn',t=>{
  let writes=0,draws=0;
  const noop=()=>{};
  const ctx={scale:noop,clearRect:noop,strokeText:noop,fillText:noop,
    createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:36}),
    drawImage(){writes++}};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document});
  const c={save:noop,restore:noop,transform:noop,drawImage(){draws++}};
  const g={time:.05,info:{},hero:{x:0,y:0},p:{}};
  const hits=Array.from({length:48},(_,i)=>({x:200+i%6*380,y:200+Math.floor(i/6)*140,
    txt:'1234',style:'normal',recent:0,at:0,duration:.54,dx:0,finishAt:0}));
  function paint(list){
    writes=draws=0;
    drawDamage(c,list,g,{x:0,y:0,vw:2400,vh:1500},1);
  }
  const group=hits.slice(0,8);
  paint(group);assert.equal(draws,8);assert.ok(writes>8);
  paint(group);assert.equal(writes,0);
  group[0].txt='2468';paint(group);assert.ok(writes>0);
  paint(hits);paint(hits);assert.equal(writes,0);assert.ok(draws>48);
  for(const f of group){f.critical=true;f.txt='3000'}
  paint(group);assert.equal(draws,4*'3,000,000!'.length+4);
});
