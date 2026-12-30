import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fresh,activeDeck} from './progress.js';
import {acts,books,enemies,requirements} from './codex.js';
import {dungeon,mainJob} from './economy.js';
import {Battle} from './combat.js';
import {laneClear} from './challenge.js';
import {foeFrame,foeNames,foeSheet,drawFoe,drawPatrol} from './foes.js';
import {lossReport,lossChoices,defeatBody} from './defeat.js';
import {regionSkills,foeArt} from './keepers.js';
import {foePreview} from './foe-preview.js';

test('crowded patrols keep all chapter crops, run frames and foot pivots',()=>{
  const widths=[2112,1920,1984,2048,2048,2368,1984,2112,2112,2048];
  const crops=[];
  const brush={beginPath(){},ellipse(){},fill(){},drawImage(...args){crops.push(args)}};
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  try{
    for(const [region,width] of widths.entries()){
      const image={width,height:896};
      for(let kind=0;kind<3;kind++)for(let frame=0;frame<5;frame++){
        const e={region,kind,size:52,x:3,y:8,moving:frame>0,stride:(frame-1)*.25,angle:0};
        const draws=[];
        const c={save(){},restore(){},scale(){},rotate(){},translate(){},transform(){},
          drawImage(...args){draws.push(args)}};
        drawFoe(c,image,e,1);
        drawPatrol(c,image,e,1);
        const [original,,cached]=draws;
        assert.deepEqual(cached.slice(5),original.slice(5));
        const [sheet,x,y,w,h]=cached;
        assert.deepEqual([x,y,w*5,h*3],[frame*w,kind*h,sheet.width,sheet.height]);
      }
      assert.deepEqual(crops[region].slice(0,5),[image,0,0,width*5/8,672]);
    }
    assert.equal(crops.length,widths.length);
  }finally{delete globalThis.document}
});

test('each chapter has three regional attacks and two distinct keeper combos with evadable hit windows',()=>{
  const manifest=JSON.parse(readFileSync(new URL('./art/manifest.json',import.meta.url)));
  const sheets=new Set(),names=new Set(),sequences=new Set();
  for(let region=0;region<acts.length;region++){
    sheets.add(manifest[foeArt(region)+'.webp'].sha256);
    for(let slot=0;slot<5;slot++){
      const viewer=foePreview(region,slot,true),{g,beats,seek}=viewer;
      const zones=g.lane.hazards.slice(),caster=g.mobs[0],a=caster.cast;
      const skill=regionSkills[region][slot];
      assert.equal(caster.region,region);
      if(slot>=3){
        assert.equal(g.lane.spell,skill[0]);
        assert.deepEqual([...new Set(zones.map(z=>z.impact))],beats);
        assert.ok(zones.every(z=>z.keeper===a&&z.at<z.impact&&z.power>0&&z.row>=0&&z.row<=3));
        names.add(g.lane.spell);
        sequences.add(JSON.stringify(zones.map(z=>[z.style,z.row,z.x,z.y,z.ex,z.r,z.impact-a.impact])));
      }else names.add(skill);
      seek(beats[0]-.001);
      assert.equal(g.hero.hp,g.status.max);
      for(const t of beats){
        seek(t+.001);
        assert.equal(foeFrame(caster,g.time),slot===1?0:6);
        for(const z of zones)assert.equal(z.hit,z.impact<=g.time);
      }
      if(slot<3){
        const f=g.fx.find(f=>f.type==='danger');
        assert.deepEqual([f.region,f.kind,f.x,f.y],[region,slot,a.x,a.y]);
      }
      assert.ok(g.hero.hp<g.status.max);
      seek(viewer.duration);
      assert.equal(g.lane.hazards.length,0);
      seek(.01);
      Object.assign(g.hero,{x:105,y:890});
      seek(viewer.duration);
      assert.equal(g.hero.hp,g.status.max);
    }
  }
  assert.equal(sheets.size,10);assert.equal(names.size,50);assert.equal(sequences.size,20);
});

test('keepers alternate in real battles, land the two rushes on target and cancel attacks on defeat',()=>{
  for(let region=0;region<acts.length;region++){
    const {g,seek}=foePreview(region,3),e=g.boss;
    const first=e.cast;
    seek(first.last+.4);e.next=0;g.second=true;
    g.tick(.01);
    const second=e.cast;
    assert.equal(second.name,regionSkills[region][4][0]);
    assert.ok(second.impact-second.at<regionSkills[region][4][1]);
    if(region===9)for(const t of second.beats.slice(0,2)){
      seek(t);
      assert.ok(Math.abs(e.x-second.x)<.001);
    }
    e.hp=0;seek(g.time+.01);
    assert.equal(g.lane.hazards.some(z=>!z.hit),false,'Region '+region+' at '+g.time+'s');
  }
});

test('100 gates and all field mobs use the right chapter art, with chiefs kept separate',()=>{
  const p=fresh(),g=new Battle(p),names=new Set();
  const manifest=JSON.parse(readFileSync(new URL('./art/manifest.json',import.meta.url)));
  for(const [map,act] of acts.entries()){
    assert.ok(manifest[foeSheet(map)+'.webp']);
    for(const name of [...foeNames[map],act.mid])names.add(name);
    for(let stage=1;stage<=10;stage++){
      p.step=map*10+stage-1;
      g.begin(true);
      assert.ok(g.mobs.length&&g.mobs.every(e=>e.region===map));
      g.begin(true,true);
      do{
        for(const e of g.mobs){
          if(e.boss&&stage===10){assert.ok(e.chief);assert.equal(e.region,undefined)}
          else assert.equal(e.region,map);
        }
        g.mobs=[];
      }while(!laneClear(g));
      if(stage===5){
        assert.equal(g.name,act.mid);
        assert.equal(g.boss.region,map);
        assert.equal(g.boss.size,95);
      }else if(stage===10)assert.ok(g.boss.chief);
      else assert.equal(g.boss,null);
    }
  }
  assert.equal(names.size,40);
  assert.ok(manifest['defeat.webp']);
});

test('all 320 poses use distinct cells and strike on release, including missiles and rushes',()=>{
  const cells=new Set();
  for(let region=0;region<acts.length;region++)for(let kind=0;kind<4;kind++){
    const e={region,kind,boss:kind===3,angle:0,stride:0,size:54};
    const check=(t,frame)=>{
      assert.equal(foeFrame(e,t),frame);
      drawFoe({save(){},translate(){},scale(){},rotate(){},restore(){},drawImage(_,x,y,w,h){
        assert.equal(x/w,frame);assert.equal(y/h,kind);cells.add([region,x,y].join('/'));
      }},{width:1920,height:896},e,t);
    };
    check(0,0);
    e.moving=true;
    for(let i=0;i<4;i++){e.stride=i/4;check(0,i+1)}
    const impact=enemies[kind].charge;
    e.cast={at:0,impact,signature:e.boss?0:undefined};
    const release=kind===1?impact*.30:impact-(e.boss?.11:.065);
    check(release-.01,5);check(release+.01,6);check(release+.28,7);
    e.frozen=1;check(release,0);
  }
  assert.equal(cells.size,320);
});

for(const [kind,title,record] of [
  ['gold','방어 실패','금고 내구도'],['xp','대련 패배','받아치기'],
  ['chase','추격 실패','포박'],['mine','채굴 실패','낙석 격파']
])test(kind+' loss records the actual encounter without consuming keys or granting a clear',()=>{
  const p=fresh(),g=new Battle(p);
  p.auto=false;p.activities.best[kind]=4;p.activities.keys[kind]=0;
  p.activities.journey={cursor:12,event:kind,goal:5,stones:500};
  const before=structuredClone(p.activities),trial=dungeon(kind,5);
  g.begin(true,true,trial);
  assert.ok(g.mobs.every(e=>e.region==null));
  for(let i=0;i<36*120&&g.state==='fight';i++)g.tick(1/120);
  assert.equal(g.state,'lost');
  const r=lossReport(g),links=lossChoices(p,r);
  assert.equal(r.title,title);
  assert.equal(r.heading,trial.name+' · 5층');
  assert.equal(r.reason,g.reason);
  assert.ok(r.record.startsWith(record));
  assert.ok(+r.elapsed>0&&+r.elapsed<=g.lane.span);
  if(g.reason==='시간 초과')assert.equal(r.elapsed,'30.0');
  if(kind==='xp')assert.equal(r.meter.label,g.name+' 남은 체력');
  else assert.ok(r.meter.value.startsWith(g.kills+' / '+g.total));
  g.begin(true);
  const html=defeatBody(r,2,links);
  assert.equal(links.length,3);
  assert.ok(html.includes('data-do="trial:'+kind+'"')&&html.includes('data-do="dungeons:'+kind+'"'));
  assert.ok(html.includes('열쇠 소모 없음'));
  assert.deepEqual(p.activities,before);
  assert.equal(mainJob(p).count,4);
});

test('normal gates, mid-bosses and chiefs distinguish remaining waves from actual boss HP',()=>{
  const p=fresh(),g=new Battle(p);
  for(const [step,title] of [[0,'도전 실패'],[4,'중간 보스전 실패'],[9,'보스전 실패']]){
    p.step=step;g.begin(true,true);
    assert.equal(lossReport(g).boss,false);
    if(g.elite){
      while(!g.boss){g.kills+=g.mobs.length;g.mobs=[];laneClear(g)}
      g.boss.hp=g.boss.max*.25;
    }
    g.time=g.lane.finish;g.tick(1/120);
    const r=lossReport(g),links=lossChoices(p,r);
    assert.equal(r.title,title);
    assert.equal(r.reason,'시간 초과');assert.equal(r.elapsed,'30.0');
    assert.equal(r.meter.value,g.elite?'25%':'0 / 60명');
    const html=defeatBody(r,0,links);
    assert.ok(html.includes('data-do="challenge"')&&html.includes('data-do="field"'));
    assert.equal(html.includes('열쇠'),false);
    const id=Number(links[1][0].split(':')[1]);
    assert.ok(books[id]&&!activeDeck(p).includes(id));
    if(!requirements(p,id).ready)assert.ok(links[1][1].endsWith('습득 조건 보기'));
    const hurt=lossChoices(p,{...r,reason:'체력 소진'});
    assert.equal(hurt[2][0],'armor');
  }
});
