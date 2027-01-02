import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,save,resetProgress,levelUp,levelXP,train,menuAlerts,characterAlerts,investGrowth,
  learn,requirements,manualAlert,forgeAlerts,forgeFee,enhance} from './progress.js';
import {mainJob,record,claim,claimAll} from './economy.js';
import {fieldLesson,inlineClaim,introductory,simpleBook,showDungeon,trainingTarget,orderClaimLabel} from './guidance.js';
import {firstStep,activities,guideCopy} from './activities.js';
import {village} from './village.js';
import {accessible,queueUnlock,chapterOrder,requirement,setTour} from './chapter-unlocks.js';
import {changeJourney} from './journey.js';

function storage(t){
  let raw;
  globalThis.localStorage={getItem:()=>raw,setItem:(_,s)=>raw=s};
  t.after(()=>delete globalThis.localStorage);
}
const field=p=>fieldLesson(p,mainJob(p),p.xp>=levelXP(p));
const alerts=p=>menuAlerts(p,{guided:p.showHints});

test('the guided 1-4 field shows and clears each actionable growth badge independently',()=>{
  const p=Object.assign(fresh(),{step:3,level:2,coins:0,ore:0,rank:1,metFriends:2});
  investGrowth(p,0);
  const quiet={character:false,book:false,gear:false,world:false,shop:false};
  assert.ok(introductory(p));
  assert.deepEqual(alerts(p),{...quiet,book:true});
  p.xp=levelXP(p);
  p.ore=forgeFee(p,1);
  assert.deepEqual(alerts(p),{...quiet,character:true,book:true,gear:true});
  assert.equal(characterAlerts(p,{guided:true}).tabs[0],true);
  assert.ok(learn(p,14));
  assert.equal(alerts(p).book,false);
  assert.ok(enhance(p,1));
  assert.equal(alerts(p).gear,false);
  assert.ok(levelUp(p));
  assert.deepEqual(characterAlerts(p,{guided:true}).tabs,[false,true,false]);
  assert.ok(alerts(p).character);
  assert.ok(investGrowth(p,0));
  assert.deepEqual(alerts(p),quiet);
});

test('the first hunt marks affordable training, mixed manual costs and individual forge slots',()=>{
  const p=Object.assign(fresh(),{coins:35,ore:0});
  assert.ok(alerts(p).character);
  assert.ok(train(p,0));
  assert.ok(!alerts(p).character);
  p.pages[12]=1;
  assert.ok(!alerts(p).book);
  p.insight=1;
  assert.equal(requirements(p,12).fund,'insight');
  assert.ok(alerts(p).book&&manualAlert(p,12)&&!manualAlert(p,13));
  assert.ok(learn(p,12,'insight'));
  assert.ok(!manualAlert(p,12));
  assert.ok(alerts(p).book,'the upgrade also unlocked a new pair');
  p.seenPairs[12]=true;
  assert.ok(!alerts(p).book);
  p.forge.fill(1);p.forge[2]=0;
  p.ore=forgeFee(p,2);
  assert.ok(alerts(p).gear);
  assert.deepEqual(forgeAlerts(p).available,[false,false,true,false,false,false]);
  assert.ok(enhance(p,2));
  assert.ok(!alerts(p).gear);
  assert.ok(!field(p).summon&&!field(p).boosts);
});

test('level, train, then challenge, with one receipt in the right menu per order',t=>{
  storage(t);
  const p=fresh();
  assert.deepEqual(field(p),{active:true,target:'',gift:false,summon:false,boosts:false,challenge:false,cue:'자동 사냥 중'});
  record(p,'kill',20);
  assert.equal(field(p).cue,'');
  assert.ok(claim(p,'main',0));
  assert.equal(field(p).target,'');
  p.xp=levelXP(p);
  assert.equal(field(p).target,'character');
  assert.equal(field(p).gift,true);
  assert.ok(levelUp(p));
  assert.equal(firstStep(p,mainJob(p),'character'),'#settle');
  assert.equal(orderClaimLabel(p,mainJob(p)),'지령 2 완료 · 보상 받고 닫기');
  assert.match(guideCopy(p,mainJob(p),'settle')[1],/전장으로 돌아가요/);
  assert.equal(orderClaimLabel({...p,step:10},mainJob(p)),'지령 2 완료 · 보상 받기 ›');
  assert.equal(inlineClaim(p,mainJob(p),'gear'),false);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).unlock,'career1');
  assert.ok(setTour(p,'career1',false,()=>true));
  assert.equal(firstStep(p,mainJob(p)),'#nav [data-pane="character"]');
  assert.equal(guideCopy(p,mainJob(p),'character')[0],'지령 3 · 공격력 수련');
  assert.equal(trainingTarget(mainJob(p)),0);
  assert.equal(inlineClaim(p,mainJob(p),'character'),false);
  assert.equal(claim(p,'main',0),false);
  assert.ok(train(p,0));
  assert.equal(inlineClaim(p,mainJob(p),'character'),true);
  assert.ok(claim(p,'main',0));
  assert.equal(field(p).challenge,true);
  assert.equal(field(p).cue,'관문에 도전하기');
  assert.equal(field(p).summon,false);
  assert.equal(field(p).boosts,false);
});

test('the summon and ad controls appear separately and never hide an existing comparison',()=>{
  const p=fresh();p.step=4;
  assert.equal(field(p).summon,false);
  p.summon.pending={slot:0,id:1};
  assert.ok(field(p).summon);
  assert.ok(menuAlerts(p,{guided:true}).shop);
  p.summon.pending=null;
  assert.ok(!menuAlerts(p,{guided:true}).shop);
  p.step=5;
  assert.ok(field(p).summon&&!field(p).boosts);
  p.step=6;assert.ok(field(p).boosts);
  assert.ok(simpleBook(p));
  p.preset=1;assert.ok(!simpleBook(p));
  p.step=10;p.preset=0;assert.ok(!introductory(p)&&simpleBook(p));
  p.step=15;assert.ok(!simpleBook(p));
  p.step=0;p.round=2;assert.ok(!introductory(p));
  p.round=1;p.showHints=false;
  assert.ok(!introductory(p)&&field(p).summon&&field(p).boosts&&field(p).challenge);
  assert.ok(!inlineClaim(p,{count:1,goal:1,event:'forge'},'gear'));
});

test('an XP detour continues from mission rewards straight back to the unfinished level order',()=>{
  const p=Object.assign(fresh(),{step:6,level:5,xp:0,auto:true});
  p.activities.index=21;
  p.activities.journey={cursor:17,event:'level',goal:6,stones:500,gold:240};
  const tip=modal=>firstStep(p,mainJob(p),modal,'','0',{requested:true});
  assert.equal(tip('character'),'#close');
  assert.match(guideCopy(p,mainJob(p),'close')[0],/Lv\.6.*경험치/);
  p.xp=levelXP(p)-171;
  record(p,'xp');
  assert.equal(tip('character'),'#levelSource');
  assert.match(guideCopy(p,mainJob(p),'levelSource')[0],/Lv\.6.*171/);
  assert.equal(tip('jobs'),'[data-do^="claimAll:"]');
  assert.ok(claimAll(p).xp>=171);
  assert.equal(tip('jobs'),'#nav [data-pane="character"]');
  assert.equal(tip('character'),'[data-menu="levelUp"]');
  assert.equal(mainJob(p).n,22);
  assert.equal(p.level,5);
  assert.ok(levelUp(p));
  assert.equal(tip('character'),'#settle');
});

test('guided menu claims continue after the first boss and only in the matching section',()=>{
  const p=fresh();
  p.step=14;
  const job={count:1,goal:1,event:'forge'};
  assert.ok(inlineClaim(p,job,'gear'));
  assert.ok(!inlineClaim(p,job,'character'));
  assert.ok(!inlineClaim(p,{...job,paid:true},'gear'));
  assert.ok(!inlineClaim(p,{...job,count:0},'gear'));
  assert.ok(inlineClaim({...p,round:2},job,'gear'));
  assert.ok(!inlineClaim({...p,round:2},job,'book'));
});

test('each currency destination appears on its gate and only the next locked entrance is labelled',()=>{
  const p=fresh(),keys=['gold','xp','chase','mine','archive'],gates=[4,6,8,10,12];
  for(p.step=0;p.step<=12;p.step++){
    const map=village(p);
    keys.forEach((k,i)=>assert.equal(map.includes('data-do="dungeons:'+k+'"'),p.step>=gates[i]));
    assert.equal((map.match(/class="landmark sealed"/g)||[]).length,p.step<12?1:0);
    assert.doesNotMatch(map,/무한 연무대|십대고수 연전|강호행/);
  }
  p.step=0;p.activities.best.gold=1;
  assert.ok(showDungeon(p,'gold'));
  p.activities.journey={event:'xp',cursor:10,goal:1,stones:500};
  assert.ok(showDungeon(p,'xp'));
  p.showHints=false;
  assert.ok(keys.every(k=>showDungeon(p,k)));
  assert.doesNotMatch(village(p),/무한 연무대|십대고수 연전|강호행/);
});

test('ready missions keep the original claim index, and every batch uses the real payout count',()=>{
  const p=fresh();
  record(p,'stage',3);record(p,'level',3);record(p,'train');record(p,'kill',605);
  let html;
  const menu=activities({p,show:(_,title,page)=>html=page});
  menu.jobs('daily');
  assert.doesNotMatch(html,/data-do="shop"/);
  assert.ok(html.indexOf('data-do="claim:daily:3"')<html.indexOf('장비 소환'));
  assert.match(html,/일일 3 · 반복 5/);
  assert.equal(claim(p,'daily',3).event,'stage');
  menu.jobs('daily');
  assert.ok(html.indexOf('장비 소환')<html.indexOf('관문 돌파'));
  assert.match(html,/일일 2 · 반복 5/);
  assert.ok(html.includes('모두 받기 · '+claimAll(p).count+'건'));
  assert.equal(claimAll(p).count,0);
});

test('saves keep previously available activities and a live journey, without unlocking future content early',t=>{
  storage(t);
  const old=fresh();delete old.legacyRoutes;
  old.step=50;
  save(old);
  const p=restore();
  assert.ok(accessible(p,'endless')&&accessible(p,'stroll'));
  assert.ok(showDungeon({...p,step:0},'archive'));
  assert.ok(!accessible(p,'pass'));
  assert.ok(changeJourney(p,'start',{mode:0,art:0},save));
  assert.ok(restore().journey.run);
  p.step=80;save(p);
  assert.ok(!accessible(restore(),'pass'));
  p.step=10;p.round=2;
  assert.ok(queueUnlock(p,10));
  assert.equal(queueUnlock(p,10),false);
  assert.ok(p.activities.chapterOrders.some(q=>q.key==='stroll'));
  assert.ok(!p.activities.chapterOrders.some(q=>q.key==='pass'));
  assert.ok(resetProgress(p));
  assert.ok(!accessible(restore(),'endless'));
  p.step=80;save(p);
  assert.ok(!accessible(restore(),'stroll'));
  assert.equal(requirement('endless'),'2회차 1-5 돌파');
});

test('a pre-update ending keeps the bounty receipt and previously open relay and roads',t=>{
  storage(t);
  const p=fresh();delete p.legacyRoutes;
  p.round=2;
  p.activities.chapterOrders=[{key:'asura',seen:true}];
  save(p);
  const q=restore();
  assert.ok(accessible(q,'relay')&&accessible(q,'pass')&&accessible(q,'asura'));
  assert.equal(chapterOrder(q).unlock,'hunt');
  assert.equal(claim(q,'main',0).unlock,'hunt');
  assert.equal(chapterOrder(q),null);
  save(q);
  assert.equal(chapterOrder(restore()),null);
});
