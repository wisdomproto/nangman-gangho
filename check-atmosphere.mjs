import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gainStep,reading,returnAura} from './power-rise.js';
import {brush,crest,comet,wings,orbit,eruption} from './rise-art.js';
import {atlas,releaseArt} from './actors.js';
import {trimHuntAssets} from './field-memory.js';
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

test('growth plays every painted cel, stays within each atlas and releases it after returning',t=>{
  const sheets={
    crests:[1536,1024,3],ink:[1536,1024,3],plumes:[1152,768,6],
    orbit:[1152,864,12],pearls:[960,640,12],gather:[1536,1024,6],burst:[1536,1024,6]
  };
  const keys=Object.keys(sheets).map(name=>'rise-'+name),closed=[];
  t.after(()=>releaseArt(keys));
  const manifest=JSON.parse(readFileSync(new URL('art/manifest.json',import.meta.url),'utf8'));
  let bytes=0;
  for(const key of keys){
    const [width,height]=sheets[key.slice(5)];
    bytes+=manifest[key+'.webp'].bytes;
    atlas[key]={width,height,seen:new Set(),close:()=>closed.push(key)};
  }
  assert.ok(bytes<3*1024*1024);
  const stack=[];
  const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
    translate(){},scale(){},rotate(){},beginPath(){},rect(){},clip(){},
    drawImage(pic,x,y,w,h,dx,dy,dw,dh){
      assert.ok(x>=0&&y>=0&&x+w<=pic.width&&y+h<=pic.height);
      assert.ok([dx,dy,dw,dh].every(Number.isFinite));
      assert.ok(this.globalAlpha>=0&&this.globalAlpha<=1);
      if(this.globalAlpha>0)pic.seen.add(x+':'+y);
    }};
  const g={hero:{x:30,y:270},time:10.4,growthAt:10,p:{ride:4}};
  for(const flag of ['peek','lane','reducedMotion'])returnAura(ctx,{...g,[flag]:true},false);
  assert.ok(keys.every(k=>!atlas[k].seen.size));
  for(let rank=0;rank<3;rank++)crest(ctx,rank);
  for(let i=0;i<=120;i++){
    const u=i/120;
    brush(ctx,u*2,540);
    wings(ctx,20,0,132,u*5);
    for(const jade of [true,false])comet(ctx,2,2,0,72,jade,u);
    orbit(ctx,0,0,115,115,11*u);
    eruption(ctx,0,0,232,241,u);
  }
  assert.equal(stack.length,0);
  assert.equal(ctx.globalAlpha,1);
  for(const key of keys)assert.equal(atlas[key].seen.size,sheets[key.slice(5)][2],key);
  trimHuntAssets(g,0,[]);
  assert.equal(closed.length,0);
  returnAura(ctx,g,false);returnAura(ctx,g,true);
  assert.equal(stack.length,0);
  trimHuntAssets({...g,time:12},0,[]);
  assert.deepEqual(closed.sort(),keys.sort());
});
