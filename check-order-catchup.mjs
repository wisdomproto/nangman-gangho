import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,save,restore,levelXP,levelUp,commitCareer,prepareExam} from './progress.js';
import {careerWin,exams,examPath,ranks,titles} from './career.js';
import {claim,mainJob,migrateOrders,record} from './economy.js';
import {chapterOrder,experienceStep,queueGrowth,queueUnlock,recordExperience,restoreLessons,setTour} from './chapter-unlocks.js';
import {tourDetails,tourList} from './tour-ui.js';
import {detailClaim} from './guidance.js';
import {firstPrompt,firstStep,guideCopy} from './activities.js';
import {formLesson} from './training.js';
import {changePair,pairs} from './links.js';
import {applyPlans} from './tactics.js';
import {fieldLessonOrder} from './field-lessons.js';

const ok=()=>true;
function storage(t){
  const data=new Map();
  globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  t.after(()=>{delete globalThis.localStorage});
}
function reload(p){
  assert.ok(save(p));
  const copy=restore();
  restoreLessons(copy);
  return copy;
}
test('early chapters alternate breakthroughs with an informed choice of school',()=>{
  assert.deepEqual(ranks.slice(1),[5,15,25,40,70,100]);
  assert.deepEqual(exams[0].slice(0,2),[6,10]);
  const p=fresh();
  p.step=5;p.level=4;
  queueUnlock(p,5);
  assert.equal(mainJob(p).unlock,'realm1');
  assert.match(tourDetails(p,'realm1'),/이류 무사.*2-5/);
  p.rank=1;
  assert.ok(claim(p,'main',0));
  p.step=9;p.level=6;
  queueUnlock(p,9);
  assert.equal(chapterOrder(p),null);
  p.step=10;queueUnlock(p,10);
  assert.equal(mainJob(p).unlock,'career1');
  assert.match(tourDetails(p,'career1'),/검객, 권사, 도사/);
  assert.ok([1,2,3].every(id=>prepareExam(p,id)?.rank===1));
});
test('every growth order gets a dismissible field prompt and can be followed to its real action',()=>{
  const ask={requested:true};
  for(const kind of ['realm','career']){
    const career=kind==='career';
    const p=Object.assign(fresh(),{level:200,step:1,round:2,rank:career?6:0,orderHints:{}});
    if(!career)p.career.levels[0]=9;
    for(let rank=1;rank<=(career?exams.length:ranks.length-1);rank++){
      queueGrowth(p);
      const j=mainJob(p);
      assert.equal(firstPrompt(p,j),kind+rank);
      assert.equal(firstPrompt({...p,showHints:false},j),'');
      p.orderHints[j.unlock]=true;
      assert.equal(firstPrompt(p,j),'');
      assert.equal(firstStep(p,j,'','','0',ask),'#guide');
      assert.match(guideCopy(p,j,'guide')[0],new RegExp(j.name));
      assert.equal(firstStep(p,j,'chapterOrder','','0',ask),'');
      assert.equal(firstStep(p,j,'character','',career?'3':'2',ask),career?'[data-menu="exam"]':'[data-menu="ascend"]');
      if(career){
        assert.equal(firstStep(p,j,'character','exam','3',ask),'[data-menu="beginExam"]');
        Object.assign(p,careerWin(p,prepareExam(p,2)));
      }else p.rank++;
      const done=mainJob(p);
      assert.equal(firstPrompt(p,done),'');
      assert.equal(firstStep(p,done,'character',career?'examEnd':'ascended','0',ask),'#claimDetail');
      assert.ok(claim(p,'main',0));
    }
  }
});
test('moving early gates preserves previously earned rewards, not premature invitations',t=>{
  storage(t);
  let p=Object.assign(fresh(),{step:2,level:2,path:1,rank:1});
  p.career.levels[0]=1;
  p.activities.chapterOrders=[{key:'career1'},{key:'realm1'},{key:'realm2'},{key:'career2'}];
  p=reload(p);
  assert.equal(p.path,1);
  assert.equal(p.rank,1);
  assert.equal(claim(p,'main',0).unlock,'career1');
  assert.equal(claim(p,'main',0).unlock,'realm1');
  p=reload(p);
  assert.equal(chapterOrder(p),null);
  p.step=15;queueUnlock(p,15);
  assert.equal(chapterOrder(p).unlock,'realm2');
});
test('all nine exams wait for both gates and level, regardless of which came first',()=>{
  for(const [i,[level,gate]] of exams.entries())for(const gateFirst of [false,true]){
    const p=fresh();
    Object.assign(p,{level:level-1,step:gateFirst?gate:Math.max(0,gate-1),rank:6});
    p.career.levels[0]=i;
    p.activities.lastTour=gate;
    assert.equal(queueGrowth(p),false);
    p.xp=levelXP(p);
    assert.ok(levelUp(p));
    if(!gateFirst&&gate){
      assert.equal(chapterOrder(p),null);
      p.step=gate;
      assert.ok(queueUnlock(p,gate));
    }
    const j=mainJob(p);
    assert.equal(j.unlock,'career'+(i+1));
    assert.equal(j.rank,i+1);
    assert.equal(j.count,0);
    assert.equal(queueGrowth(p),false);
    assert.equal(claim(p,'main',0),false);
    assert.ok(setTour(p,j.unlock,true,ok));
    assert.equal(claim(p,'main',0),false);
    Object.assign(p,careerWin(p,prepareExam(p,1)));
    assert.ok(detailClaim(p,mainJob(p),'character','examEnd'));
    assert.equal(claim(p,'main',0).unlock,j.unlock);
    assert.equal(claim(p,'main',0),false);
    assert.equal(queueGrowth(p),false);
  }
});
test('an overlevelled veteran can finish all stages on any one path and changing paths never recharges a rank',t=>{
  storage(t);
  for(const path of [1,2,3]){
    let p=fresh();
    Object.assign(p,{round:2,step:96,level:220,rank:6});
    restoreLessons(p);
    const ids=new Set();
    for(let i=1;i<=9;i++){
      const job=mainJob(p);
      assert.equal(job.unlock,'career'+i);
      ids.add(job.n);
      assert.equal(examPath(p,i),i>1?path:1);
      assert.ok(commitCareer(p,careerWin(p,prepareExam(p,path))));
      p=reload(p);
      assert.equal(claim(p,'main',0).unlock,job.unlock);
    }
    assert.equal(ids.size,9);
    assert.equal(p.path,path);
    p.path=path===1?2:1;p.career.levels[p.path-1]=1;
    p=reload(p);
    assert.ok(!p.activities.chapterOrders.some(q=>q.key.startsWith('career')));
  }
});
test('every realm appears on clearing its exact gate including the ending, and missed realms return in order',t=>{
  storage(t);
  for(let i=1;i<ranks.length;i++){
    const p=fresh(),gate=ranks[i];
    p.step=gate-1;p.rank=i-1;
    assert.equal(queueGrowth(p),false);
    if(gate===100)p.won=true;else p.step++;
    queueUnlock(p,gate);
    assert.equal(mainJob(p).unlock,'realm'+i);
    assert.match(tourDetails(p,'realm'+i),new RegExp(titles[i]+' 돌파'));
    assert.equal(claim(p,'main',0),false);
  }
  let p=fresh();
  p.round=2;p.step=10;
  for(let i=1;i<ranks.length;i++){
    p=reload(p);
    assert.equal(mainJob(p).unlock,'realm'+i);
    p.rank=i;
    queueGrowth(p);
    assert.ok(detailClaim(p,mainJob(p),'character','ascended'));
    assert.equal(claim(p,'main',0).unlock,'realm'+i);
  }
  assert.ok(!reload(p).activities.chapterOrders.some(q=>q.key.startsWith('realm')));
});
test('a lost trial gives room to play and resumes by level or gate. Manual retry also works',t=>{
  storage(t);
  for(const method of ['level','gate','manual']){
    let p=fresh();
    Object.assign(p,{rank:6,step:96,level:185,path:2});
    p.career.levels=[8,2,0];
    queueGrowth(p);
    assert.equal(examPath(p,9),1);
    assert.match(tourDetails(p,'career9'),/현재 직업 유지/);
    assert.ok(setTour(p,'career9',true,ok));
    assert.ok(setTour(p,'career9',false,save,.7));
    p=reload(p);
    const job=p.activities.chapterOrders.find(t=>t.key==='career9');
    assert.ok(job.resumeGate>p.step+3);
    assert.match(tourList(p),/9단 승급/);
    assert.notEqual(mainJob(p).unlock,'career9');
    if(method==='level')p.level=job.resumeLevel;
    if(method==='gate'){p.round=2;p.step=job.resumeGate-100}
    if(method==='manual')assert.ok(setTour(p,'career9',true,ok));
    assert.equal(mainJob(p).unlock,'career9');
    assert.ok(commitCareer(p,careerWin(p,prepareExam(p,1))));
    assert.equal(p.path,2);
    assert.equal(claim(p,'main',0).unlock,'career9');
  }
});
test('legacy exams and unsatisfied preparations converge without dropping a receipt or replaying a duplicate',t=>{
  storage(t);
  let p=fresh();
  Object.assign(p,{step:85,level:99,rank:5,path:1});
  p.career.levels[0]=4;
  p.activities.chapterOrders=[{key:'promotion',seen:true},{key:'career4'},{key:'master'}];
  p.activities.journey={event:'stage',goal:86,cursor:300,stones:1000};
  p.activities.practice={event:'career',goal:5,stones:500,practice:true};
  p=reload(p);
  assert.equal(p.activities.chapterOrders.filter(x=>x.key==='career4').length,1);
  assert.equal(p.activities.practice?.event==='career',false);
  assert.equal(claim(p,'main',0).unlock,'career4');
  assert.equal(mainJob(p).unlock,'career5');
  assert.equal(reload(p).activities.chapterOrders.filter(t=>t.key==='career5').length,1);
  const q=fresh();
  q.step=15;q.rank=3;
  q.activities.journey={event:'stage',goal:16,cursor:33,stones:1000};
  q.activities.practice={event:'realm',goal:3,practice:true,stones:500,gold:0,xp:0};
  migrateOrders(q);
  assert.equal(claim(q,'main',0).event,'realm');
});
test('crossed lessons recover on old saves without disturbing a partial counter or replacing a paid lesson',t=>{
  storage(t);
  const p=fresh();p.round=2;p.step=90;p.rank=6;p.career.levels[0]=9;
  p.activities.lastTour=185;
  record(p,'kill',8);
  recordExperience(p,'reports');
  const q=reload(p);
  restoreLessons(q);
  assert.equal(mainJob(q).count,8);
  const keys=q.activities.chapterOrders.map(q=>q.key);
  assert.equal(new Set(keys).size,keys.length);
  assert.ok(keys.includes('mount')&&keys.includes('setup')&&keys.includes('reunion'));
  assert.ok(!keys.includes('reports'));
  record(q,'kill',12);
  assert.equal(claim(q,'main',0).event,'kill');
  assert.equal(mainJob(q).unlock,'mount');
  q.ride=0;
  assert.equal(claim(q,'main',0).unlock,'mount');
  q.ride=4;
  assert.ok(!reload(q).activities.chapterOrders.some(q=>q.key==='mount'));
});
test('a missed first dungeon takes precedence over a repeat floor',()=>{
  const p=fresh();p.step=18;
  p.activities.best.gold=1;
  p.activities.journey={event:'stage',goal:18,cursor:37,stones:1000};
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).event,'xp');
  assert.equal(mainJob(p).goal,1);
});
test('a late discovery waits for material and preserves the next gate even on a second campaign',()=>{
  const p=fresh();p.step=62;p.round=2;
  const gate={event:'stage',goal:163,cursor:518},previous={event:'points',cursor:517};
  const next=()=>fieldLessonOrder(p,162,gate,previous);
  const first=next();
  assert.equal(first.event,'companion');
  assert.equal(first.cursor,previous.cursor);
  assert.equal(fieldLessonOrder(p,162,gate,first),gate);
  p.activities.learned={companion:true,archiveBook:true,pairGear:true,reroll:true,protect:true,bossTest:true,pair:true};
  assert.equal(next(),gate);
  p.bag[1][0]=4;
  assert.equal(next().event,'fusion');
  p.activities.lastDiscovery=162;
  assert.equal(next(),gate);
});
test('linking and undoing a pair keeps the late discovery paid only once, even after a reload',t=>{
  storage(t);
  const p=fresh();p.round=2;p.level=40;p.step=13;
  p.owned[12]=p.owned[13]=10;
  const previous={event:'points',cursor:100};
  const gate={event:'stage',cursor:101,goal:114};
  p.activities.learned={companion:true,archiveBook:true,pairGear:true,reroll:true,protect:true,bossTest:true};
  p.activities.journey=fieldLessonOrder(p,113,gate,previous);
  assert.equal(mainJob(p).event,'pair');
  assert.equal(changePair(p,pairs[0],true,[],()=>false),false);
  assert.equal(mainJob(p).count,0);
  assert.ok(changePair(p,pairs[0],true,[],save));
  assert.ok(changePair(p,pairs[0],false,[],save));
  const copy=restore();
  assert.equal(claim(copy,'main',0).event,'pair');
  assert.equal(fieldLessonOrder(copy,114,{...gate,goal:115},previous).event,'stage');
});
test('tactics and preview credit real choices, failed saves and missing prerequisites stay unclaimed',()=>{
  const p=fresh();
  for(const k of ['duet','reports','preview'])assert.equal(experienceStep(p,k),'wait');
  p.friend=2;p.round=2;
  assert.equal(p.owned[4],0);
  assert.match(tourDetails(p,'preview'),/항룡십팔장.*빌려요/);
  p.battleLog=[{route:'gate',phases:[{},{}]}];
  for(const k of ['duet','reports','preview','setup'])assert.equal(experienceStep(p,k),'play');
  assert.ok(!applyPlans(p,{hunt:0},p.presetGear,()=>false));
  assert.equal(experienceStep(p,'setup'),'play');
  assert.ok(applyPlans(p,{hunt:0},p.presetGear,ok));
  assert.ok(applyPlans(p,{},p.presetGear,ok));
  assert.equal(experienceStep(p,'setup'),'done');
});
test('an awakening sample on a loaner changes no real arts, equipment, forms or resources',()=>{
  const p=fresh();
  assert.equal(formLesson(p),null);
  p.round=2;p.step=35;p.preset=2;
  const original=structuredClone(p),sample=formLesson(p);
  assert.equal(sample.study.level,5);
  assert.deepEqual(sample.artForms.map(a=>a[4]??'base'),['base','focus','sweep']);
  assert.deepEqual(p,original);
});
