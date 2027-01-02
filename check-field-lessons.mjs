import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,save,restore,roll,optionFee,selectOptions,combine,applyPairGear,gain,huntTarget,collectHunt} from './progress.js';
import {mainJob,record,claim,archiveRun,awardManual,claimGuidedOrder} from './economy.js';
import {choosePartner} from './companions.js';
import {fieldLessonOrder,canCombine,keepLine,learned,matchingGear,matchingPlan} from './field-lessons.js';
import {firstStep,guideCopy,firstChest,chestGold,resumeTraining,activities} from './activities.js';
import {inlineClaim,detailClaim} from './guidance.js';
import {prepareBossTest} from './training-ui.js';

const repeat={event:'train',slot:0,goal:3,stones:500,cursor:40};
const prev={event:'points',cursor:39};
const task=(p,order=repeat,previous=prev)=>fieldLessonOrder(p,p.step,order,previous);
const enter=(p,...args)=>{p.activities.journey=task(p,...args);return mainJob(p)};
const tap=(p,...args)=>firstStep(p,mainJob(p),...args,{requested:true});
const settle=p=>claim(p,'main',0);

test('a tapped repeat order teaches the field menu, tab and final action without spending',()=>{
  const p=fresh();p.step=8;p.level=7;p.challengeTaught=true;p.insight=5;
  p.activities.journey={...repeat,event:'points'};
  const before=structuredClone(p);
  assert.equal(firstStep(p,mainJob(p)),'');
  assert.equal(tap(p,'','','0'),'#nav [data-pane="character"]');
  assert.match(guideCopy(p,mainJob(p),'character')[0],/캐릭터 → 성장/);
  assert.equal(tap(p,'character','','0'),'[data-menu="char:1"]');
  assert.equal(tap(p,'character','','1'),'[data-menu^="point:"]');
  assert.deepEqual(p,before);
  for(const [event,pane,next] of [
    ['realm','character','[data-menu="char:2"]'],['career','character','[data-menu="char:3"]'],
    ['train','character','[data-menu="train:0"]'],['forge','gear','[data-menu="forge:0"]'],
    ['artLevel','book','[data-menu="detail:12"]'],['pair','book','.pairOpen']
  ]){
    p.activities.journey={...repeat,event,art:12};
    assert.equal(tap(p,'','','0'),'#nav [data-pane="'+pane+'"]');
    assert.equal(tap(p,pane,'','0'),next);
  }
  p.activities.journey={...repeat,event:'stage',goal:9};
  assert.equal(tap(p,'','','0'),'#challenge');
  p.activities.journey={...repeat,event:'gold'};
  assert.equal(tap(p,'','','0'),'#nav [data-pane="world"]');
  assert.equal(tap(p,'dungeons','','0'),'[data-do="trial:gold"]');
  p.showHints=false;
  assert.equal(tap(p,'','','0'),'');
});

test('one chest tip at the first real payout, with no change to the outstanding order',t=>{
  const p=fresh(),now=Date.now();
  const target=huntTarget(p);
  for(let i=0;i<target-1;i++)gain(p,false,true,now);
  assert.equal(firstChest(p),false);
  gain(p,false,true,now);
  const before=mainJob(p),coins=p.coins;
  assert.equal(firstChest(p),true);
  assert.equal(firstChest({...p,showHints:false}),false);
  assert.equal(firstChest({...p,fieldKills:target+1}),false);
  assert.equal(firstChest({...p,huntChestTaught:true}),false);
  assert.equal(chestGold(p),true);
  assert.equal(p.coins,coins);
  globalThis.localStorage={setItem(){throw new Error('storage full')}};
  t.after(()=>delete globalThis.localStorage);
  assert.equal(collectHunt(p,now),false);
  assert.equal(firstChest(p),true);
  globalThis.localStorage={setItem(){}};
  const reward=collectHunt(p,now);
  assert.equal(p.coins,coins+reward.coins);
  assert.equal(p.huntChestTaught,true);
  assert.deepEqual(mainJob(p),before);
  assert.equal(collectHunt(p,now),null);
  for(let i=0;i<target;i++)gain(p,false,true,now);
  assert.equal(firstChest(p),false);
  assert.equal(chestGold(p),true);
});

test('the active training order points at its own funding shortcut inside the menu',()=>{
  const p=fresh(),mode={requested:true};
  p.coins=0;
  p.activities.journey={event:'train',slot:0,cursor:40,goal:2,stones:500};
  Object.assign(p.huntLoot,{kills:150,target:150,coins:300});
  const job=mainJob(p);
  assert.equal(firstStep(p,job,'character','','0',mode),'#goldRoute');
  assert.match(guideCopy(p,job,'goldRoute')[0],/300냥/);
  assert.equal(firstStep(p,job,'hunt','','0',mode),'#takeHunt');
  p.coins=300;
  assert.equal(firstStep(p,job,'character','','0',mode),'[data-menu="train:0"]');
});

test('the gold dungeon only offers to resume an affordable, unfinished training order',()=>{
  const p=fresh(),mode={requested:true};
  p.step=21;p.coins=75;p.training[0]=35;
  p.activities.journey={event:'train',slot:0,cursor:55,goal:36,stones:500};
  const job=mainJob(p);
  assert.ok(job.assist);
  assert.equal(firstStep(p,job,'','','0',mode),'#nav [data-pane="world"]');
  assert.match(guideCopy(p,job,'world')[1],/2,233냥/);
  assert.equal(firstStep(p,job,'dungeons','','0',mode),'[data-do="trial:gold"]');
  assert.equal(resumeTraining(p,'gold'),undefined);
  p.coins+=5320;
  assert.equal(mainJob(p).name,job.resume);
  assert.deepEqual(resumeTraining(p,'gold'),mainJob(p));
  assert.equal(resumeTraining(p,'xp'),undefined);
  p.training[0]++;
  assert.equal(resumeTraining(p,'gold'),undefined);
  p.activities.journey={event:'level',cursor:52,goal:2,stones:500};
  assert.equal(resumeTraining(p,'xp'),undefined);
  p.xp=63;
  assert.deepEqual(resumeTraining(p,'xp'),mainJob(p));
  assert.equal(resumeTraining({...p,showHints:false},'xp'),undefined);
});

test('settling the lesson also pays a pre-equipped art, once, and still requires the next gate',()=>{
  const p=fresh();
  p.step=2;p.level=3;p.owned[14]=1;p.decks[0][2]=14;
  p.activities.index=7;
  p.activities.journey={cursor:6,event:'arts',goal:3,stones:500,tutorial:true};
  const original=structuredClone(p);
  const preview=key=>guideCopy(p,mainJob(p),key)[1];
  for(const action of ['claimDetail','settle','guide'])assert.match(preview(action),/무공 3개 편성.*\n소환석 1,000개/);
  assert.deepEqual(p,original,'viewing the combined reward must not advance or pay an order');
  const fail=activities({p,save:()=>false,say:()=>{},refresh:()=>assert.fail('unsaved reward')});
  fail.claimMain();
  assert.deepEqual(p,original);
  const receipt=claimGuidedOrder(p);
  assert.deepEqual(receipt.alsoClaimed,['무공 3개 편성']);
  assert.equal(receipt.stones,1000);
  assert.equal(p.stones,original.stones+1000);
  assert.equal(mainJob(p).name,'1-3 돌파');
  assert.equal(claimGuidedOrder(p),false);
  original.decks[0][2]=null;
  assert.match(guideCopy(original,mainJob(original),'claimDetail')[1],/^소환석 500개/);
  assert.match(guideCopy(original,mainJob(original),'equip:14')[1],/나중에/);
  assert.equal(claimGuidedOrder(original).stones,500);
  assert.equal(mainJob(original).event,'loadout');
});

test('auto-learned and already summoned milestones keep their full payouts without additional taps',()=>{
  const p=fresh();p.level=6;p.step=6;
  p.owned[14]=p.owned[15]=1;
  p.activities.journey={cursor:17,event:'level',goal:6,stones:500,gold:240};
  assert.match(guideCopy(p,mainJob(p),'claimDetail')[1],/무공 4종 습득.*\n금화 240냥 · 소환석 1,000개/);
  const award=claimGuidedOrder(p);
  assert.deepEqual(award.alsoClaimed,['무공 4종 습득']);
  assert.equal(award.gold,240);
  assert.equal(mainJob(p).event,'loadout');
  p.step=7;p.training[3]=1;p.draws=20;
  p.activities.journey={cursor:21,event:'train',goal:1,slot:3,stones:500};
  assert.match(guideCopy(p,mainJob(p),'settle')[1],/장비 5회 소환.*\n소환석 1,500개/);
  const reward=claimGuidedOrder(p);
  assert.deepEqual(reward.alsoClaimed,['장비 5회 소환']);
  assert.equal(reward.stones,1500);
  assert.equal(p.draws,20);
});

test('only the matching result popup offers the single order receipt',()=>{
  const p=fresh();
  const job={event:'forge',goal:1,count:1};
  assert.ok(detailClaim(p,job,'gear','forge'));
  assert.ok(!detailClaim(p,job,'gear','merge'));
  assert.ok(!detailClaim(p,job,'book','forge'));
  assert.ok(!detailClaim(p,{...job,count:0},'gear','forge'));
  assert.ok(!detailClaim({...p,showHints:false},job,'gear','forge'));
  assert.ok(detailClaim(p,{...job,event:'mastery'},'book','art'));
});

test('a new companion follows the first armor upgrade without skipping 1-6 or duplicating rewards',t=>{
  let raw;
  globalThis.localStorage={getItem:()=>raw,setItem:(_,s)=>raw=s};
  t.after(()=>delete globalThis.localStorage);
  const p=fresh();p.step=5;p.level=5;p.forge[1]=1;
  p.activities.journey={event:'forge',goal:1,slot:1,cursor:15,stones:500};
  assert.equal(settle(p).event,'forge');
  const job=mainJob(p);
  assert.equal(job.event,'companion');
  assert.equal(tap(p,'gear','','0'),'[data-menu="allySet"]');
  assert.equal(settle(p),false);
  assert.ok(save(p));
  const loaded=restore();
  assert.deepEqual(mainJob(loaded),job);
  assert.ok(choosePartner(loaded,job.ally));
  assert.equal(inlineClaim(loaded,mainJob(loaded),'gear'),true);
  const before=loaded.stones;
  assert.ok(settle(loaded));
  assert.equal(loaded.stones-before,500);
  assert.equal(mainJob(loaded).event,'stage');
  assert.equal(mainJob(loaded).goal,6);
  assert.equal(settle(loaded),false);
  assert.ok(choosePartner(loaded,1));
  assert.equal(task(loaded,{event:'stage',goal:6,cursor:16}).event,'stage');
});

test('only spare copies allow the one-time batch lesson, which preserves the regular cursor',()=>{
  const p=fresh();p.step=9;
  p.bag[0][1]=3;
  p.presetGear[1]=[1,0,0,0];
  assert.equal(canCombine(p),false);
  assert.equal(task(p),repeat);
  p.bag[0][1]++;
  assert.equal(canCombine(p),false);
  assert.equal(task(p),repeat);
  p.level=15;
  assert.equal(enter(p).event,'fusion');
  assert.equal(tap(p,'gear','','0'),'[data-menu="merge"]');
  assert.equal(tap(p,'gear','merge','0'),'[data-menu="combine"]');
  assert.equal(combine(p),1);
  assert.equal(p.bag[0][1],1);
  assert.equal(tap(p,'gear','fused','0'),'#claimDetail');
  assert.match(guideCopy(p,mainJob(p),'claimDetail')[0],/합성 완료/);
  assert.equal(mainJob(p).count,1);
  p.bag[0][1]=5;
  assert.equal(task(p),repeat);
  assert.equal(p.activities.journey.cursor,repeat.cursor);
});

test('the archive at 2-2 suggests a learned common manual and pays only on a real first clear',()=>{
  const p=fresh();p.step=11;
  assert.equal(task(p),repeat);
  p.step=12;
  const key=p.activities.keys.archive;
  const j=enter(p),d=archiveRun(p,j.art);
  assert.equal(j.event,'archiveBook');
  assert.equal(d.level,1);
  assert.match(tap(p,'trialInfo','','0'),/archiveFight/);
  assert.equal(settle(p),false);
  assert.equal(awardManual(p,d),2);
  assert.equal(awardManual(p,d),0);
  assert.equal(p.pages[j.art],2);
  assert.equal(p.activities.keys.archive,key);
  assert.match(tap(p,'trialClear','','0'),/claimOrder/);
  assert.ok(settle(p));
  assert.equal(task(p),repeat);
});

test('a set comparison excludes starter equipment and commits a real owned pair atomically',()=>{
  const p=fresh();p.step=16;
  assert.equal(matchingGear(p.wear),false);
  learned(p,'archiveBook');
  p.bag[0][1]=1;
  assert.equal(task(p),repeat);
  p.bag[1][1]=1;
  assert.equal(enter(p).event,'pairGear');
  const q=matchingPlan(p);
  assert.deepEqual(q.wear,[1,1,0,0]);
  assert.equal(applyPairGear(p,[2,2,0,0],()=>true),false);
  assert.equal(applyPairGear(p,q.wear,()=>false),false);
  assert.deepEqual(p.wear,q.from);
  assert.equal(mainJob(p).count,0);
  assert.ok(applyPairGear(p,q.wear,()=>true));
  assert.deepEqual(p.wear,q.wear);
  assert.equal(mainJob(p).count,1);
  assert.equal(task(p),repeat);
});

test('one affordable roll, conditional high-grade lock, then resume from the same cursor',t=>{
  const p=fresh();p.step=21;p.rank=1;p.options.fill(2);p.coins=39;
  assert.notEqual(task(p).event,'reroll');
  p.coins=40;
  const change=enter(p);
  assert.equal(change.event,'reroll');
  assert.equal(tap(p,'character','','2'),'[data-menu="roll"]');
  t.mock.method(Math,'random',()=>.15);
  assert.ok(roll(p));
  assert.equal(p.coins,0);
  assert.equal(mainJob(p).count,1);
  const lock=enter(p,{...repeat,cursor:41},change);
  assert.equal(lock.event,'protect');
  assert.equal(lock.cursor,40);
  assert.equal(lock.line,0);
  assert.equal(tap(p,'character','','2'),'[data-menu="lock:0"]');
  p.locks[0]=true;
  assert.equal(mainJob(p).count,1);
  assert.equal(optionFee(p),60);
  assert.notEqual(task(p).event,'protect');
});

test('a low roll never requires paying again to earn a B; keep the best unlocked line',()=>{
  const p=fresh();p.step=21;p.rank=1;p.options.fill(4);
  const before={event:'reroll',cursor:40};
  assert.equal(keepLine(p),-1);
  assert.equal(task(p,repeat,before),repeat);
  p.options=[5,6,7,9,8];
  assert.equal(keepLine(p),3);
  p.locks[3]=true;
  assert.equal(keepLine(p),2);
});

test('a switched option page or missing material does not block a counted fallback order',()=>{
  const p=fresh();p.step=21;p.rank=1;p.options[2]=7;
  assert.equal(enter(p,repeat,{event:'reroll',cursor:39}).event,'protect');
  assert.ok(selectOptions(p,1));
  assert.equal(mainJob(p).event,'kill');
  record(p,'kill',20);
  assert.equal(mainJob(p).count,20);
  assert.ok(settle(p));
  const q=fresh();q.step=17;q.draws=80;q.bag[1][0]=3;
  learned(q,'archiveBook');
  assert.equal(enter(q,{event:'draw',cursor:37,goal:10,stones:1000}).event,'fusion');
  q.bag[1][0]=2;
  assert.equal(mainJob(q).event,'draw');
  record(q,'draw',10);
  assert.equal(mainJob(q).count,10);
  assert.ok(settle(q));
});

test('the hall makes a throwaway boss variant without splitting a linked art or editing the save',()=>{
  const p=fresh();p.step=21;p.level=16;
  p.owned[12]=2;p.owned[14]=p.owned[15]=p.owned[17]=1;
  p.decks[0].splice(2,2,15,17);p.linkedArts[0]=[12];
  const job=enter(p);
  assert.equal(job.event,'bossTest');
  assert.equal(tap(p,'book','','0'),'#openHall');
  assert.equal(tap(p,'sparring','','0'),'[data-hall="boss"]');
  const old=structuredClone(p),temp=structuredClone(p);
  const variant=prepareBossTest(temp,0);
  assert.equal(variant,1);
  assert.deepEqual(temp.decks[variant].slice(0,4),[12,13,14,17]);
  assert.deepEqual(temp.linkedArts[variant],[12]);
  assert.deepEqual(temp.decks[0],old.decks[0]);
  assert.deepEqual(p,old);
  learned(p,'bossTest');
  assert.equal(tap(p,'sparring','','0'),'#close');
});

test('no replay on later rounds, legacy handoff, milestones, first forge or dungeon unlocks',()=>{
  const p=fresh();p.bag[1][0]=3;p.step=23;
  for(const event of ['points','stage','level','career','gold','artLevel','forge','draw']){
    const order={...repeat,event};
    assert.equal(task(p,order),order);
  }
  assert.equal(fieldLessonOrder(p,p.step,repeat,{}),repeat);
  p.round=2;
  assert.equal(task(p),repeat);
});

test('the first midboss follows Lv.4 and the tower still precedes Lv.6',()=>{
  const p=fresh();p.level=4;p.step=4;
  Object.assign(p.activities,{index:13,journey:{cursor:11,event:'stage',goal:4,stones:1000}});
  assert.equal(settle(p).event,'stage');
  p.activities.best.gold=1;
  assert.equal(settle(p).event,'gold');
  assert.equal(mainJob(p).goal,4);
  assert.equal(settle(p).event,'level');
  assert.equal(mainJob(p).goal,5);
  p.step=5;
  assert.ok(choosePartner(p,2));
  p.draws=1;p.forge[1]=1;
  assert.equal(settle(p).event,'stage');
  assert.equal(settle(p).event,'draw');
  assert.equal(settle(p).event,'forge');
  assert.equal(mainJob(p).goal,6);
  p.step=6;
  assert.equal(settle(p).event,'stage');
  p.activities.best.xp=1;
  assert.equal(settle(p).event,'xp');
  assert.equal(mainJob(p).goal,6);
  assert.equal(mainJob(p).event,'level');
});

test('an already equipped pair does not force a sidegrade or replace a preparatory objective',()=>{
  const p=fresh();p.step=16;p.draws=90;
  p.wear=[2,1,2,7];
  for(const [slot,id] of p.wear.entries())p.bag[slot][id]=1;
  p.bag[3][1]=1;
  learned(p,'archiveBook');
  assert.ok(matchingPlan(p));
  assert.ok(matchingGear(p.wear));
  assert.equal(task(p),repeat);
  p.step=41;
  assert.equal(task(p),repeat);
});

test('locking the wrong row is not enough, even with a good option on the same page',()=>{
  const p=fresh();p.step=21;p.rank=2;
  p.options=[3,6,8,6,7];p.optionLevels.fill(2);
  const job=enter(p,repeat,{event:'reroll',cursor:39});
  assert.equal(job.event,'protect');
  assert.equal(job.line,2);
  p.locks[0]=true;
  assert.equal(mainJob(p).count,0);
  assert.equal(settle(p),false);
  p.locks[2]=true;
  assert.equal(mainJob(p).count,1);
  assert.ok(selectOptions(p,1));
  assert.equal(mainJob(p).count,1);
  assert.equal(settle(p).event,'protect');
});

test('2-9 skips duplicate health training while short on gold and restores Lv.16 after sales',()=>{
  const p=fresh();p.step=19;p.level=12;p.stones=7000;p.draws=300;
  p.training[0]=34;p.training[1]=4;p.forge[0]=5;p.coins=4182;
  learned(p,'archiveBook');
  p.activities.journey={event:'forge',slot:0,cursor:66,goal:5,stones:500};
  assert.equal(settle(p).event,'forge');
  assert.equal(mainJob(p).event,'draw');
  record(p,'draw',10);
  p.coins+=100;
  assert.equal(settle(p).event,'draw');
  assert.equal(mainJob(p).event,'health');
  assert.equal(mainJob(p).goal,16);
  p.training[1]=16;
  assert.equal(settle(p).event,'health');
  assert.notEqual(mainJob(p).slot,1);
});
