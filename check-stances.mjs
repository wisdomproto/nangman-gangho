import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {masterArts,castDuel} from './duel.js';
import {chapterBoss} from './chiefs.js';
import {raidPreview,foePreview} from './foe-preview.js';
import {raidFiles} from './raiders.js';
import {masterStance,chiefStance,keeperStance,duelStance,regionalStance,drawStance} from './stances.js';

const manifest=JSON.parse(readFileSync(new URL('./art/manifest.json',import.meta.url)));
const art={};
function register(key,rows){
  assert.ok(manifest[key+'.webp']?.sha256,key);
  art[key]={width:1980,height:rows*270};
}
for(let i=0;i<3;i++)register(masterStance(i+1),4);
for(let map=0;map<10;map++){
  register(chiefStance(map),map<4?2:4);
  register(keeperStance(map),1);
}
for(const kind of ['xp','gold','chase']){
  const key=kind==='xp'?'stance-tower':'stance-'+kind;
  assert.ok(raidFiles(kind).includes(key));register(key,kind==='xp'?4:1);
}

function track(key,start,end,pose,frames){
  const sequence=[];
  for(let i=0;i<(end-start)*60;i++){
    const m=pose(start+i/60);
    if(!m||m.idle)continue;
    assert.ok([m.x,m.lean,m.air].every(Number.isFinite),key);
    if(!m.sheet)continue;
    assert.equal(m.sheet,key);
    assert.ok(Number.isInteger(m.cell));
    const side=i%2?1:-1;
    drawStance({save(){},restore(){},scale(x,y){
      assert.ok(y>0&&Number.isFinite(y));assert.equal(x,side*y);
    },drawImage(img,x,y,w,h){
      assert.equal(img,art[key]);
      assert.ok(x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height,key);
      assert.equal(m.cell,y/h*6+x/w);
    }},art,m,92,side);
    if(sequence.at(-1)!==m.cell)sequence.push(m.cell);
    frames.add(key+'/'+m.cell);
  }
  assert.ok(sequence.length,key);
  return sequence.join(',');
}

test('all 30 master arts and 82 gate casts follow their own strikes, including the enraged finishers',()=>{
  const frames=new Set(),seen=new Map();
  let count=0;
  function run(book,artMove,second,key){
    const e={x:610,y:112,size:105,chief:book.map==null?null:book};
    const g={lane:{turn:0,left:10,end:960,hazards:[]},hero:{x:421,y:112},
      trial:book,second,time:4.25,sound(){}};
    const a=castDuel(g,e,artMove),pose=t=>duelStance(a,t,art);
    assert.equal(duelStance(a,a.impact,{}),null);
    for(const beat of a.beats){
      const m=pose(beat);
      assert.ok(Number.isInteger(m.cell),artMove.name);
      if(m.sheet)assert.ok(m.hand?.length===2&&m.hand.every(Number.isFinite));
      assert.equal(pose(beat+.022).cell,m.cell,artMove.name);
      if(a.jump&&beat===a.impact)assert.equal(m.air,0);
    }
    assert.equal(pose(a.until).sheet,undefined);
    const signature=key+'/'+track(key,a.at,a.until,pose,frames);
    if(seen.has(signature))assert.equal(seen.get(signature),artMove.name);
    seen.set(signature,artMove.name);
    count++;
  }
  for(let path=1;path<=3;path++){
    for(const move of masterArts(path,9))run({path,rank:9,arts:[move]},move,false,masterStance(path));
  }
  for(let i=0;i<10;i++){
    const book=chapterBoss(i);
    for(const second of [false,true]){
      for(const move of second?book.awakened:book.arts)run(book,move,second,chiefStance(i));
    }
  }
  assert.equal(count,112);assert.equal(seen.size,81);
  assert.equal(frames.size,264);
});

test('keepers and dungeon leaders use distinct swings and cancel immediately on interruption',()=>{
  const frames=new Set(),sequences=new Set();
  function examine(e,key){
    const a=e.cast,pose=t=>regionalStance(e,t,art);
    const start=a.at,end=a.until??e.flight?.at??a.impact+.36;
    const seq=track(key,start,end,pose,frames);
    assert.ok(!sequences.has(key+'/'+seq));sequences.add(key+'/'+seq);
    for(const time of a.gestures??a.beats??[a.signature==='throw'?a.release:a.impact]){
      assert.equal(pose(time).sheet,key);
    }
    e.cast=null;assert.equal(pose(start+.14),null);
  }
  for(let map=0;map<10;map++)for(let i=3;i<=4;i++){
    const {g}=foePreview(map,i);
    for(const z of g.lane.hazards)if(z.launch!=null){
      assert.ok(z.at<z.launch&&z.launch<z.impact);
      assert.ok(g.boss.cast.gestures.includes(z.launch));
    }
    examine(g.boss,keeperStance(map));
  }
  for(let row=0;row<4;row++)for(const sweep of [false,true]){
    examine(raidPreview('xp',row,{sweep}).g.boss,'stance-tower');
  }
  for(const kind of ['gold','chase'])examine(raidPreview(kind,3).g.mobs[0],'stance-'+kind);
  assert.equal(sequences.size,30);assert.equal(frames.size,96);
});
