import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,save,restore,stats,menuAlerts,schoolWeapon,levelXP} from './progress.js';
import {activeDeck,artGrade} from './codex.js';
import {changeJourney,journeyModeOpen} from './journey.js';
import {learnedSignature,rivalsOpen,settleRival} from './rivals.js';
import {fieldFortune,hasFortune,openFortunes,receiveFortune} from './fortunes.js';
import {artForm,awakeningExample,chooseForm} from './awakening.js';
import {compareForms} from './training.js';
import {ranks} from './career.js';
import {chapterOrder,queueUnlock,setTour,recordExperience,experienceStep,unlockMessage,nextUnlock,accessible} from './chapter-unlocks.js';
import {mainJob,claim,record,resetPeriods,complete,rewardTicket} from './economy.js';
import {tourDetails,tourList} from './tour-ui.js';
import {levelSource,towerTip,resumeTraining,firstStep,guideCopy} from './activities.js';
import {inlineClaim} from './guidance.js';
import {village,dungeonNotice,enterDungeon} from './village.js';
import {bountyRun,finishBounty,wanted} from './bounty.js';

const yes=()=>true;
function stage(n){
  const p={...fresh(),round:n>100?2:1,step:n>100?n-100:Math.min(99,n),won:n===100};
  p.rank=ranks.filter(gate=>gate<=n).length-1;
  p.activities.lastTour=n-1;
  return p;
}
const rules=['rivals','fortunes','awakening','hunt','endless','stroll','relay','pass','asura'];
const gates=[60,70,90,100,105,110,120,130,150];
const schedule=['reports','mount','duet','setup','rivals','fortunes','awakening','hunt','endless','stroll','craft','relay','pass','forms','preview','asura','mirror','temper','second','reunion'];
const extraGates=[28,35,42,48,115,135,145,155,165,175,185];
const trip=(p,mode)=>changeJourney(p,'start',{mode,art:0},yes);
test('Core lessons precede one optional activity at a time across the two campaigns',()=>{
  const p=fresh();
  for(let n=1;n<=200;n++){
    const gate=(n-1)%100+1;
    Object.assign(p,{round:n>100?2:1,step:Math.min(99,gate),won:gate===100});
    p.rank=ranks.filter(gate=>gate<=n).length-1;
    const due=gates.includes(n);
    assert.equal(queueUnlock(p,gate),due||extraGates.includes(n));
    assert.equal(!!unlockMessage(p.round,gate,p),due);
    assert.equal(queueUnlock(p,gate),false);
    assert.deepEqual(rules.filter(key=>accessible(p,key)),rules.filter((_,i)=>n>=gates[i]));
    assert.equal(nextUnlock(p)?.gate,gates.find(gate=>gate>n));
  }
  assert.deepEqual(p.activities.chapterOrders.map(q=>q.key),schedule);
  p.round=3;p.step=0;p.won=false;
  assert.equal(queueUnlock(p,100),false);
  assert.equal(unlockMessage(3,50),'');
  assert.equal(nextUnlock(p),undefined);
  assert.ok(rules.every(k=>accessible(p,k)));
  // Existing records are recognized even when the player didn't follow the prompts.
  for(const key of schedule)recordExperience(p,key);
  const before=p.stones;
  for(const key of schedule){
    assert.equal(mainJob(p).unlock,key);
    assert.equal(claim(p,'main',0).unlock,key);
  }
  assert.equal(p.stones,before+schedule.length*100);
  assert.equal(mainJob(p).n,1);
  assert.equal(claim(p,'main',0),false);
});
test('Opening is not participation. Deferrals, failed saves, receipts and the original counter survive a reload',()=>{
  const p=stage(110),normal=mainJob(p);
  assert.ok(queueUnlock(p,10));
  assert.ok(!setTour(p,'pass',true,yes));
  assert.ok(!setTour(p,'stroll',false,()=>false));
  assert.equal(mainJob(p).unlock,'stroll');
  assert.match(tourDetails(p,'stroll'),/tour:later:stroll/);
  assert.ok(setTour(p,'stroll',true,yes));
  assert.equal(claim(p,'main',0),false);
  assert.ok(setTour(p,'stroll',false,yes));
  assert.deepEqual(mainJob(p),normal);
  assert.match(village(p),/tour:list/);
  assert.match(tourList(p),/tour:open:stroll/);
  withStorage(()=>{
    assert.ok(save(p));
    const q=restore();
    assert.deepEqual(mainJob(q),normal);
    assert.ok(setTour(q,'stroll',true,yes));
    assert.equal(mainJob(q).unlock,'stroll');
    record(q,normal.event,9);
    assert.deepEqual(mainJob(q),{...normal,count:9});
    assert.ok(trip(q,0));
    assert.equal(chapterOrder(q).count,0);
    recordExperience(q,'stroll');
    assert.ok(save(q));
    const restored=restore();
    assert.equal(chapterOrder(restored).count,1);
    assert.ok(claim(restored,'main',0));
    assert.equal(restored.stones,p.stones+100);
    assert.deepEqual(mainJob(restored),{...normal,count:9});
    assert.equal(claim(restored,'main',0),false);
    assert.equal(queueUnlock(restored,10),false);
  });
});
test('The old objective pays first and a new technique needs its own slot',()=>{
  const p=stage(60);
  record(p,'kill',20);
  assert.ok(queueUnlock(p,60));
  assert.equal(mainJob(p).event,'kill');
  assert.ok(claim(p,'main',0));
  assert.equal(chapterOrder(p).count,0);
  assert.ok(settleRival(p,0,yes));
  assert.equal(chapterOrder(p).phase,'equip');
  assert.match(tourDetails(p,'rivals'),/절기 고르기/);
  assert.equal(chapterOrder(p).count,0);
  p.signature=0;
  assert.equal(chapterOrder(p).count,1);
  assert.ok(inlineClaim(p,chapterOrder(p),'book'));
  assert.ok(!inlineClaim(p,chapterOrder(p),'character'));
});
test('An absent invitation, missing material or an empty keyring does not hold the campaign hostage',()=>{
  const p=stage(70),a=p.activities;
  assert.ok(queueUnlock(p,70));
  assert.equal(chapterOrder(p),null);
  p.step=90;p.owned[26]=1;p.insight=0;
  assert.ok(queueUnlock(p,90));
  assert.equal(chapterOrder(p).phase,'archive');
  assert.match(tourDetails(p,'awakening'),/장경각 열기/);
  const grade=artGrade(26);
  a.archives[grade]=1;a.keys.archive=0;
  assert.equal(chapterOrder(p),null);
  assert.match(tourList(p),/열쇠/);
  p.encounters.found=['doctor'];
  assert.equal(chapterOrder(p).unlock,'fortunes');
  assert.ok(receiveFortune(p,'doctor',yes));
  assert.equal(claim(p,'main',0).unlock,'fortunes');
  assert.equal(chapterOrder(p),null);
  p.step+=2;
  a.keys.archive=1;
  assert.equal(chapterOrder(p).phase,'archive');
  a.keys.archive=0;p.insight=2;
  assert.equal(chapterOrder(p).phase,'play');
  assert.equal(experienceStep(p,'temper'),'wait');
  p.owned[26]=15;p.cinders=3;
  assert.equal(chapterOrder(p).count,1);
  assert.equal(experienceStep(p,'temper'),'play');
  assert.equal(experienceStep(p,'craft'),'wait');
  assert.equal(experienceStep(p,'pass'),'wait');
});
test('A profession compares real inventory only and never swaps to a loaner',()=>{
  const p=fresh(),gear=p.wear.slice();
  p.career.levels[1]=1;
  assert.equal(schoolWeapon(p,2),undefined);
  p.bag[0][12]=1;
  const power=stats(p).strength;
  const compare=schoolWeapon(p,2);
  assert.equal(compare.id,12);
  assert.equal(compare.delta,stats({...p,wear:[12,...p.wear.slice(1)]}).strength-power);
  assert.deepEqual(p.wear,gear);
});
test('An older unfinished loss detour goes away on load, while a completed one still pays once',()=>{
  withStorage(()=>{
    for(const earned of [false,true]){
      const p=stage(59),a=p.activities;
      p.level=80;p.training[0]=earned?35:33;
      a.seals=7;a.best.xp=15;
      a.index=240;
      a.journey={event:'stage',cursor:180,goal:60,stones:1500,gold:900,xp:0};
      a.coach={goal:60,used:[],task:{event:'train',slot:0,goal:35,coach:true,stones:500,gold:500,xp:0}};
      assert.ok(save(p));
      const restored=restore();
      if(earned)assert.equal(claim(restored,'main',0).gold,500);
      assert.equal(restored.coins,p.coins+(earned?500:0));
      assert.equal(mainJob(restored).name,'6-10 돌파');
      assert.equal(claim(restored,'main',0),false);
      assert.equal(restored.activities.coach,undefined);
    }
  });
});
test('Second campaign training points to a payable sweep or free floor, then returns to the original level order',()=>{
  const p=stage(190);
  p.level=274;p.activities.best.xp=19;
  p.activities.journey={event:'level',goal:275,cursor:751};
  p.xp=levelXP(p)-1;
  assert.equal(levelSource(p,true),'jobs');
  assert.equal(levelSource(p,false),'tower');
  const order=mainJob(p),asked={requested:true};
  record(p,'kill',400);
  assert.equal(firstStep(p,order,'character','','0',asked),'#levelSource');
  assert.match(guideCopy(p,order,'levelSource')[0],/임무 경험치/);
  assert.equal(firstStep(p,order,'jobs','','0',asked),'[data-do^="claimAll:"]');
  p.activities.repeat.counts.kill=p.activities.daily.counts.kill=p.activities.weekly.counts.kill=0;
  assert.equal(firstStep(p,order,'jobs','','0',asked),'#close');
  assert.match(guideCopy(p,order,'levelSource')[0],/연무탑/);
  assert.match(towerTip(p),/19층 소탕/);
  p.activities.keys.xp=0;
  assert.match(towerTip(p),/다음 층/);
  assert.ok(!resumeTraining(p,'xp'));
  p.xp++;
  assert.equal(towerTip(p),'');
  assert.equal(resumeTraining(p,'xp').goal,275);
});
test('A second campaign experience replaces only one future routine review and leaves the active level order alone',()=>{
  const p=stage(155),a=p.activities;
  p.career.levels[0]=9;
  p.level=233;p.insight=50;p.owned.fill(1);p.talisman=2;
  p.decks[0]=[12,13,24,52,30,26,29,32];
  p.growth=[40,40,40,40,40,31];p.growthBreaks=3;
  a.learned={companion:true,fusion:true,archiveBook:true,pairGear:true,reroll:true,protect:true,bossTest:true};
  a.seals=8; // One entry at 2회차 6장.
  a.index=695;
  a.journey={event:'level',goal:235,cursor:611,stones:500,gold:0,xp:0};
  const before=mainJob(p);
  assert.ok(queueUnlock(p,55));
  assert.equal(claim(p,'main',0).unlock,'mirror');
  assert.deepEqual(mainJob(p),before);
  const without=structuredClone(p);
  delete without.activities.reviewUntil;
  const advance=q=>{
    q.level=235;
    assert.equal(claim(q,'main',0).event,'level');
    if(mainJob(q).event==='points'){
      q.growth[5]+=mainJob(q).goal-mainJob(q).count;
      assert.equal(claim(q,'main',0).event,'points');
    }
    return mainJob(q).event;
  };
  assert.equal(advance(without),'mastery');
  assert.equal(advance(p),'stage');
  assert.equal(p.activities.reviewUntil,undefined);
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
    assert.equal(/class="(?:placeName|formationPass|toHunt) notify"/.test(village(p)),expected);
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
  p.step=49;resetPeriods(p);check(false);
  const saved=p.activities.seals;
  p.activities.seals=0;check(true);
  p.activities.seals=saved;check(false);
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
