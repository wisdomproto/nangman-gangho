import test from 'node:test';
import assert from 'node:assert/strict';
import {drawDamage,damagePulse} from './damage-art.js';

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
  paint(group);assert.equal(draws,4*'3,000,000'.length+4);
});

function scene(t){
  const noop=()=>{};
  const ctx={scale:noop,clearRect:noop,strokeText:noop,fillText:noop,drawImage:noop,
    createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:36})};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document});
  const g={time:0,info:{},hero:{x:64,y:500},p:{},boss:{size:137}};
  const rect={x:0,y:0,vw:530,vh:1147};
  const poses=[];
  const c={save:noop,restore:noop,drawImage:noop,transform(scale,b,d,e,x,y){
    if(scale>0)poses.push({x,y,scale});
  }};
  function paint(time,hits){
    poses.length=0;
    g.time=time;
    drawDamage(c,hits,g,rect,1);
    return poses;
  }
  return {g,rect,paint};
}

const label=opts=>({x:270,y:385,txt:'314610',style:'crit',critical:true,
  recent:0,at:0,duration:.54,dx:0,...opts});

test('boss totals leave the body, HP bar and warning clear even on the first critical',t=>{
  const {g,paint}=scene(t);
  const feet=580;
  const f=label({boss:true,y:feet-g.boss.size*.76-13});
  const base=feet-g.boss.size;
  for(const time of [0,.016,.035,.052,.09]){
    const [pose]=paint(time,[f]);
    assert.ok(pose.y+36*pose.scale<base-15);
  }
  g.boss.size=196;
  const [last]=paint(.145,[f]);
  assert.ok(last.y>base-100);
  const [clamped]=paint(.17,[label({boss:true,y:10})]);
  assert.ok(clamped.y>0);
});

test('fast hits keep a single expanding total until the final blow starts a new accent',t=>{
  const {g,rect,paint}=scene(t);
  rect.vw=1040;
  const f=label({boss:true,x:480});
  const start=paint(0,[f])[0].scale;
  f.txt='629220';f.recent=.045;
  const [next]=paint(.052,[f]);
  assert.ok(Math.abs(next.scale/start-damagePulse(.052,true,false,false))<1e-8);
  f.txt='943830';f.recent=f.finishAt=.099;
  const [final]=paint(.151,[f]);
  assert.ok(final.scale>next.scale*1.4);
  g.reducedMotion=true;
  assert.equal(paint(.21,[f])[0].scale,paint(.31,[f])[0].scale);
});

test('a dense beam keeps its leading number through the pop and clears the strike area',t=>{
  const {rect,paint}=scene(t);
  const first=label({x:244,txt:'314612390',finishAt:0});
  const pack=[first,...Array.from({length:7},()=>label({x:254,at:.035,recent:.035,finishAt:.035}))];
  const [lead]=paint(.052,pack);
  assert.equal(lead.x,first.x);
  assert.ok(lead.y<first.y-35);
  // Eight numerals advancing 39 units each and the smaller Korean units.
  assert.ok(lead.scale*(39*(8+.83*2)+14)<=rect.vw*.31+.001);
  assert.equal(paint(.074,pack)[0].x,first.x);
});
