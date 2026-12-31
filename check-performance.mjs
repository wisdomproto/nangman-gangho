import test from 'node:test';
import assert from 'node:assert/strict';
import {menuPacer,huntPacer,restDelay,detailLevel,limits,simplifyEffects,skipped} from './field-performance.js';
import {atlas,releaseArt} from './actors.js';
import {sharedArt,dungeonArt,trimHuntAssets,releaseOtherMaps} from './field-memory.js';
import {equipHD,previewHD,releaseHD} from './hd-effects.js';
import {fresh,restore,resetProgress} from './progress.js';
import {formSheets} from './forms.js';

test('only the strip behind a menu slows down, without delayed return or catch-up',()=>{
  for(const hz of [60,90,120,144,165]){
    const due=menuPacer();
    let count=0;
    for(let i=0;i<hz*10;i++)if(due(i*1000/hz,true))count++;
    assert.equal(count,300);
    assert.ok(due(16000,true));
    assert.equal(due(16001,true),false);
    assert.ok(due(16002,false));
    assert.ok(due(16003,true));
  }
});

test('quiet auto hunts present at 30 fps on common phone refresh rates',()=>{
  for(const hz of [60,90,120,144]){
    const h=huntPacer();
    h.wake(0);
    assert.ok(h.due(59999,true));
    assert.equal(h.saving,false);
    let count=0;
    for(let i=0;i<10*hz;i++)if(h.due(restDelay+i*1000/hz,true))count++;
    assert.equal(count,300);
    assert.equal(h.saving,true);
    // A slow frame or a sleeping tab must not create a debt of queued draws.
    assert.ok(h.due(95000,true));
    assert.equal(h.due(95002,true),false);
  }
});

test('touch, manual controls, menus and special encounters restore every frame',()=>{
  const h=huntPacer();
  h.due(0,true);
  h.due(restDelay,true);
  assert.equal(h.due(restDelay+2,true),false);
  assert.equal(h.due(restDelay+3,true,true),true);
  assert.equal(h.saving,false);
  assert.ok(h.due(restDelay+4,true));
  assert.equal(h.saving,true);
  h.wake(restDelay+5);
  assert.equal(h.saving,false);
  assert.ok(h.due(119999,true));
  assert.equal(h.saving,false);
  for(const t of [200000,300000,400000])assert.ok(h.due(t,false));
  h.due(401000,true);
  assert.equal(h.saving,false);
  h.due(460000,true);
  assert.equal(h.saving,true);
});

test('density and frame pressure degrade in steps and recover without toggling',()=>{
  const state={level:0,until:0};
  assert.equal(detailLevel(state,0,9,12,0),0);
  assert.equal(detailLevel(state,.1,25,12,0),1);
  assert.equal(detailLevel(state,.2,5,96,0),2);
  assert.equal(detailLevel(state,.3,150,20,0),3);
  assert.equal(detailLevel(state,.6,9,12,0),3);
  assert.equal(detailLevel(state,1,9,12,0),2);
  assert.equal(detailLevel(state,1.4,9,12,0),1);
  assert.equal(detailLevel(state,1.8,9,12,0),0);
  assert.equal(detailLevel(state,2,9,12,0,true),1);
  assert.equal(detailLevel(state,2.1,9,12,2),2);
  for(const key of ['lights','numbers','accents','ghosts']){
    for(let i=1;i<=3;i++)assert.ok(limits(i)[key]<=limits(i-1)[key]);
  }
});

test('cosmetic limits preserve boss hits, warnings, casts and all death trajectories',()=>{
  const visible=f=>!f.hidden;
  const fx=type=>Object.freeze({type});
  for(const level of [1,2,3]){
    for(const type of ['coin','shatter','spark','crater','mist','contact']){
      const list=Array.from({length:30},()=>fx(type));
      const keep=[{type,hidden:true},{type,boss:true},{type,essential:true},{type,actor:{boss:true}}];
      const core=['fade','ashes','volley','wave','prism','alert','bolt','whirlwind'].map(fx);
      const items=Object.freeze([...keep,...list,...core]);
      simplifyEffects(items,level,visible);
      assert.equal(list.filter(f=>!skipped(f)).length,limits(level)[type]);
      assert.ok(!keep.some(skipped)&&!core.some(skipped));
      simplifyEffects(items,0,visible);
      assert.ok(skipped(list.at(-1)));
      assert.ok(!skipped(fx(type)));
    }
  }
});

test('hunt retains its map, own stances, equipped ascents and companion, closes old bitmaps once',t=>{
  const keep=['tales','night','groundA','foe-arts-04','foes-04','party-jade','party-effects','rivals-1',
    ...formSheets(0),'ascension-dragon-back','ascension-dragon','trance-sword','hd-icebreak','raid-waves'];
  const discard=['bamboo','summit','foes-02','foe-arts-02',...dungeonArt('xp'),...dungeonArt('chase'),
    'rivals-0','stance-chief-5','party-wild','trance-storm','transcendent-lord-side','ascension-eclipse',...formSheets(1)];
  const closed=[];
  for(const k of [...keep,...discard])atlas[k]={close:()=>closed.push(k)};
  t.after(()=>releaseArt([...keep,...discard]));
  const hunt={p:{signature:8,path:1},info:{map:3},pet:{id:6}};
  trimHuntAssets(hunt,0,[4]);
  trimHuntAssets(hunt,0,[4]);
  assert.deepEqual(closed.sort(),discard.sort());
  assert.ok(keep.every(k=>atlas[k]));
  // Chapters 3 and 4 use separate crops of the same file.
  releaseOtherMaps(2);
  assert.ok(atlas.tales&&!atlas['foes-04']);
  trimHuntAssets({...hunt,pet:null,p:{path:0,signature:null}},0,[]);
  assert.ok(!atlas['party-effects']&&!atlas['rivals-1']&&!atlas['ascension-dragon-back']);
  trimHuntAssets(null,-1,[]);
  assert.ok(!atlas.tales&&!atlas[formSheets(0)[0]]);
  assert.equal(sharedArt('bamboo'),false);
  assert.equal(sharedArt('night'),true);
  assert.ok(dungeonArt('gold').includes('arenas'));
  assert.ok(dungeonArt('mine').includes('expeditions'));
  assert.deepEqual(dungeonArt('archive'),['foes-02','foe-arts-02']);
});

test('returning to the title releases all HD art and allows an identical loadout to reload',async t=>{
  const original=globalThis.Image;
  const closed=new Set();
  globalThis.Image=class {async decode(){} close(){closed.add(this)}};
  t.after(()=>{
    releaseHD();
    if(original)globalThis.Image=original;
    else delete globalThis.Image;
  });
  await equipHD([50]);
  const sheet=atlas['hd-wildfire'];
  assert.ok(sheet);
  const pending=previewHD(48);
  releaseHD();
  await pending;
  assert.ok(closed.has(sheet));
  assert.ok(!Object.keys(atlas).some(key=>key.startsWith('hd-')));
  await equipHD([50]);
  assert.ok(atlas['hd-wildfire']&&atlas['hd-wildfire']!==sheet);
});

test('old profiles default to idle saving and reset keeps the chosen device option',t=>{
  const p=fresh();
  delete p.batterySaver;
  let profile=JSON.stringify(p);
  const prior=globalThis.localStorage;
  globalThis.localStorage={getItem:()=>profile,setItem:(_,value)=>{profile=value}};
  t.after(()=>{globalThis.localStorage=prior});
  const old=restore();
  assert.equal(old.batterySaver,true);
  old.batterySaver=false;
  assert.ok(resetProgress(old));
  assert.equal(restore().batterySaver,false);
});
