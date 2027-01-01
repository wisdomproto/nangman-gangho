import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,save,restore,stats,menuAlerts} from './progress.js';
import {activeDeck,artGrade} from './codex.js';
import {changeJourney,journeyModeOpen} from './journey.js';
import {learnedSignature,rivalsOpen,settleRival} from './rivals.js';
import {fieldFortune,hasFortune,openFortunes,receiveFortune} from './fortunes.js';
import {artForm,awakeningExample,chooseForm} from './awakening.js';
import {compareForms} from './training.js';
import {chapterOrder,queueUnlock,readTour,unlockMessage,nextUnlock,accessible} from './chapter-unlocks.js';
import {mainJob,claim,record,resetPeriods,complete,rewardTicket} from './economy.js';
import {village,dungeonNotice,enterDungeon} from './village.js';
import {bountyRun,finishBounty,wanted} from './bounty.js';

const yes=()=>true;
function stage(n){
  return {...fresh(),round:n>100?2:1,step:n>100?n-100:Math.min(99,n),won:n===100};
}
const rules=['rivals','fortunes','awakening','hunt','endless','stroll','relay','pass','asura'];
const gates=[60,70,90,100,105,110,120,130,150];
const trip=(p,mode)=>changeJourney(p,'start',{mode,art:0},yes);
test('Core lessons precede one optional activity at a time across the two campaigns',()=>{
  const p=fresh();
  for(let n=1;n<=200;n++){
    const gate=(n-1)%100+1;
    Object.assign(p,{round:n>100?2:1,step:Math.min(99,gate),won:gate===100});
    const due=gates.includes(n);
    assert.equal(queueUnlock(p,gate),due);
    assert.equal(!!unlockMessage(p.round,gate,p),due);
    assert.equal(queueUnlock(p,gate),false);
    assert.deepEqual(rules.filter(key=>accessible(p,key)),rules.filter((_,i)=>n>=gates[i]));
    assert.equal(nextUnlock(p)?.gate,gates.find(gate=>gate>n));
  }
  assert.deepEqual(p.activities.chapterOrders.map(q=>q.key),rules);
  p.round=3;p.step=0;p.won=false;
  assert.equal(queueUnlock(p,100),false);
  assert.equal(unlockMessage(3,50),'');
  assert.equal(nextUnlock(p),undefined);
  assert.ok(rules.every(k=>accessible(p,k)));
  for(const key of rules){
    assert.equal(mainJob(p).unlock,key);
    assert.ok(readTour(p,key,yes));
    assert.equal(claim(p,'main',0).unlock,key);
  }
  assert.equal(mainJob(p).n,1);
});
test('The training order stays live behind a new introduction, including reload and failed save',()=>{
  const p=stage(110);
  const normal=mainJob(p);
  record(p,normal.event,6);
  assert.ok(queueUnlock(p,10));
  assert.ok(!readTour(p,'pass',yes));
  assert.ok(!readTour(p,'stroll',()=>false));
  assert.equal(claim(p,'main',0),false);
  record(p,normal.event,3);
  assert.ok(readTour(p,'stroll',yes));
  withStorage(()=>{
    save(p);
    const restored=restore();
    assert.equal(chapterOrder(restored).count,1);
    assert.ok(claim(restored,'main',0));
    assert.equal(restored.stones,p.stones+100);
    assert.deepEqual(mainJob(restored),{...normal,count:9});
    assert.equal(claim(restored,'main',0),false);
    assert.equal(queueUnlock(restored,10),false);
  });
});
function withStorage(fn){
  let data;
  globalThis.localStorage={getItem:()=>data,setItem:(_,v)=>data=v};
  try{fn()}finally{delete globalThis.localStorage}
}
test('Travel difficulty requires the actual last win, and an existing run can still be finished',()=>{
  for(const [mode,n] of [110,130,150].entries()){
    assert.ok(!journeyModeOpen(stage(n-1),mode));
    assert.ok(!trip(stage(n-1),mode));
    assert.ok(trip(stage(n),mode));
  }
  const p=stage(150);
  assert.ok(trip(p,2));
  p.step=11;p.won=false;
  assert.ok(changeJourney(p,'enter',0,yes));
  assert.ok(changeJourney(p,'abandon',null,yes));
  assert.ok(!trip(p,2));
});
test('Previous techniques and discoveries remain usable without granting further rewards early',()=>{
  const p=stage(51);
  p.rivalWins=1;
  assert.ok(learnedSignature(p,0));
  assert.ok(!rivalsOpen(p));
  assert.ok(!settleRival(p,1,yes));
  p.encounters.found=['doctor'];
  assert.ok(receiveFortune(p,'doctor',yes));
  assert.ok(hasFortune(p,'doctor'));
  assert.ok(!openFortunes(p));
  fieldFortune(p,()=>0);
  assert.equal(p.encounters.kills,0);
  assert.doesNotMatch(village(p),/data-do="rivals"/);
  assert.match(village(p),/data-do="fortune:book"/);
  p.step=60;
  assert.ok(rivalsOpen(p));
  assert.ok(!openFortunes(p));
  p.step=70;assert.ok(openFortunes(p));
});
test('Advanced arts use the same awakening gate for damage, presets and training, including migrated saves',()=>{
  withStorage(()=>{
    const p=stage(89);
    p.level=200;p.owned[4]=15;p.decks[0][0]=4;
    assert.ok(activeDeck(p).includes(4));
    save(p);
    const live=restore();
    assert.equal(stats(live).points[4],5);
    assert.equal(awakeningExample(live),undefined);
    assert.equal(compareForms(live,0,4),null);
    assert.ok(!chooseForm(live,4,'focus'));
    live.step=90;
    assert.equal(stats(live).points[4],6);
    assert.equal(awakeningExample(live),4);
    assert.ok(compareForms(live,0,4));
    assert.ok(chooseForm(live,4,'focus'));
    delete p.legacyAwakened;
    p.artForms[0][4]='focus';
    save(p);
    const migrated=restore();
    assert.equal(artForm(migrated,4),'focus');
    assert.equal(stats(migrated).points[4],6);
    migrated.owned[48]=15;
    save(migrated);
    const again=restore();
    assert.equal(stats(again).points[4],6);
    assert.equal(stats(again).points[48],5);
  });
});
test('Village badges follow the first visit, sweep keys, ads, archive eligibility and the daily reset',()=>{
  const p=fresh();
  assert.ok(dungeonNotice(p,'gold'));
  enterDungeon(p,{kind:'gold',level:1});
  assert.ok(!dungeonNotice(p,'gold'));
  assert.ok(dungeonNotice(p,'xp'));
  assert.ok(complete(p,'gold',1));
  assert.ok(dungeonNotice(p,'gold'));
  for(let i=0;i<2;i++)assert.ok(complete(p,'gold',1,true));
  assert.ok(!dungeonNotice(p,'gold'));
  assert.ok(rewardTicket(p,'gold').grant());
  assert.ok(dungeonNotice(p,'gold'));
  assert.ok(dungeonNotice(p,'archive'));
  enterDungeon(p,{kind:'archive',level:1});
  assert.ok(!dungeonNotice(p,'archive'));
  p.activities.archives[artGrade(12)]=true;
  p.activities.keys.archive=0;
  assert.ok(!dungeonNotice(p,'archive'));
  p.owned[4]=1;
  assert.ok(dungeonNotice(p,'archive'));
  complete(p,'gold',1,true);
  resetPeriods(p,Date.now()+86400000);
  assert.ok(dungeonNotice(p,'gold'));
  assert.ok(!p.showMap);
  withStorage(()=>{p.showMap=true;save(p);assert.ok(restore().showMap)});
});

test('The Gangho tab follows the last visible badge, including resets and chapter unlocks',()=>{
  const p=fresh();
  const check=expected=>{
    assert.equal(menuAlerts(p).world,expected);
    assert.equal(/class="(?:placeName|toHunt) notify"/.test(village(p)),expected);
  };
  check(false);
  p.step=12;check(true);
  for(const kind of ['gold','xp','chase','mine'])enterDungeon(p,{kind,level:1});
  check(true); // Only the archive remains.
  enterDungeon(p,{kind:'archive',level:1});
  check(false);
  assert.ok(complete(p,'gold',1));
  check(true);
  assert.ok(complete(p,'gold',1,true));
  check(true);
  assert.ok(complete(p,'gold',1,true));
  check(false);
  p.step=49;check(false);
  p.step=50;check(false);
  p.step=60;check(true);
  p.rivalWins=1;check(false);
  p.step=70;p.encounters.found.push('doctor');check(true);
  assert.ok(receiveFortune(p,'doctor',yes));check(false);
  p.step=99;p.won=true;check(true);
  for(const id of wanted(p.bounty.week))assert.ok(finishBounty(p,bountyRun(p,id),22,yes));
  check(false);
  p.round=2;p.won=false;p.step=10;check(true);
  p.journey.claimed=true;check(true);
  p.journey.daily.clears=3;check(false);
  p.journey.boxes=1;check(true);
  p.journey.boxes=0;check(false);
  resetPeriods(p,Date.now()+86400000);
  check(true);
});
