import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {appearance,aspectArt,autoLook,collection,jobLook,originals,wearLook,unlockedLook,greatRealm} from './attire.js';
import {fresh,restore,save,stats,titles} from './progress.js';
import {pins} from './hairpins.js';
import {drawForm} from './forms.js';
import {skins} from './codex.js';
import {rider,atlas} from './actors.js';
import {frames} from './frames.js';

test('the active school and realm select distinct outfits, including the pre-trial path',()=>{
  const p=fresh(),seen=new Set();
  for(const path of [0,1,2,3]){
    p.path=path;
    for(const [rank] of titles.entries()){
      p.rank=rank;
      const look=appearance(p);
      assert.equal(look,jobLook(path,rank));
      assert.equal(appearance(look),look);
      assert.equal(greatRealm(look),rank===6);
      assert.ok(unlockedLook(p,look));
      assert.ok(!seen.has(look.id));seen.add(look.id);
      assert.equal(collection[look.id],look);
    }
  }
  assert.equal(seen.size,28);
});

test('unearned forms cannot be worn and a failed write never changes the character',()=>{
  const p=Object.assign(fresh(),{path:1,rank:3});
  p.career.levels=[1,0,0];
  const before=structuredClone(p);
  for(const id of [-1,99,jobLook(2,0).id,jobLook(1,4).id]){
    assert.equal(wearLook(p,id,()=>assert.fail('locked outfit should not write')),false);
  }
  assert.equal(wearLook(p,jobLook(0,1).id,()=>false),false);
  assert.deepEqual(p,before);
});

test('a pinned look survives changing school, breakthrough, and reload, without stat changes',t=>{
  let json;
  const old=globalThis.localStorage;
  globalThis.localStorage={getItem:()=>json,setItem:(_,s)=>{json=s}};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  const p=Object.assign(fresh(),{path:1,rank:4,step:39,level:65});
  p.career.levels=[2,1,0];p.career.legacy=3;
  const pinned=jobLook(3,2),before=stats(p);
  assert.ok(wearLook(p,pinned.id,save));
  assert.deepEqual(stats(p),before);
  p.rank=5;p.path=2;save(p);
  const q=restore();
  assert.equal(appearance(q),pinned);
  assert.equal(q.path,2);
  assert.ok(unlockedLook(q,jobLook(1,5)));
  assert.ok(wearLook(q,autoLook,save));
  assert.equal(appearance(restore()),jobLook(2,5));
  for(const skin of [0,1,2]){
    delete q.look;q.skin=skin;save(q);
    assert.equal(appearance(restore()),skin?originals[skin]:jobLook(2,5));
  }
  q.look=jobLook(1,6).id;save(q);
  assert.equal(restore().look,autoLook);
});

test('every locomotion and casting cel has an attachment point on each base sheet',()=>{
  const manifest=JSON.parse(readFileSync(new URL('./art/manifest.json',import.meta.url)));
  for(const art of aspectArt)assert.ok(manifest[art+'.webp']?.versioned);
  const c={save(){},restore(){},translate(){},scale(){},rotate(){}};
  for(const [skin,{id}] of skins.entries()){
    const sheet={width:1536,height:1024};
    const atlas={['pose-'+id]:{width:2800,height:3080},['slam-'+id]:sheet,['stomp-'+id]:sheet,
      ['point-'+id]:sheet,'dragon-palm':sheet,'slam-peak':sheet,'wind-kick':sheet};
    const visit=new Set(Array.from({length:30},(_,i)=>i));
    for(let dir=0;dir<8;dir++){
      for(const [name,n] of Object.entries({pose:20,palm:2,stomp:6,point:6,slam:7,kick:1})){
        for(let frame=0;frame<n;frame++)for(const planted of [false,true]){
          const m={sheet:name,frame,up:1,fall:1,after:0,planted,facing:dir*Math.PI/4};
          assert.ok(drawForm(c,atlas,skin,0,0,69,dir,1,m,(cell,src,...rect)=>{
            assert.ok(rect.every(Number.isFinite));
            assert.ok(pins[skin].slice(2*cell,2*cell+2).every(v=>v>0&&v<100));
            visit.add(cell);
          }));
        }
      }
    }
    assert.equal(visit.size,223);
    assert.equal(pins[skin].length,visit.size*2);
  }
});

test('gauntlets replace only the idle and running sprites in every direction',t=>{
  const saved={...atlas};
  t.after(()=>{for(const key of Object.keys(atlas))delete atlas[key];Object.assign(atlas,saved)});
  Object.assign(atlas,{gauntlets:{},lord:{}});
  const c={save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(src,...args){
    this.last=src;assert.ok(args.every(Number.isFinite));
  }};
  for(let d=0;d<8;d++){
    const a=d*Math.PI/4,hero=jobLook(2,1);
    for(const step of [-.01,0,.35,.6,.9]){
      rider(c,hero,4,0,a,step,step!==0);
      assert.equal(c.last,atlas.gauntlets);
    }
    for(const frame of [4,5]){
      rider(c,hero,4,0,a,0,false,{frame});
      assert.equal(c.last,atlas.lord);
    }
    rider(c,originals[2],4,0,a);
    assert.equal(c.last,atlas.lord);
  }
  assert.equal(frames.gauntlets.flat().length,20);
});
