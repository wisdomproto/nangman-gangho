import {test} from 'node:test';
import {pairs,activePairs,changePair,neededSlots,pairSpareSlots,artPracticeSlot} from './links.js';
import {careerWin} from './career.js';
import {queueGrowth,queueUnlock} from './chapter-unlocks.js';
import {tourDetails} from './tour-ui.js';
import {prepareExam,activeDeck,advanceForge,trainingMax} from './progress.js';
import {lossChoices} from './defeat.js';
import assert from 'node:assert/strict';
import {activities,firstStep,firstPrompt,guideCopy,resultOrder,orderButton,levelSource,levelHint} from './activities.js';
import {citadel} from './gate-passes.js';
import {finishCitadel,mainJob,record,claim,claimAll,dungeon,dungeonOrders,complete,coachGate,coachTower,migrateOrders,resetPeriods,campaignGate} from './economy.js';
import {applyBossPlan,equipTowerWeapon,equip,stats,fresh,levelXP,levelUp,huntTarget,reward,learn,nextLesson,requirements,save,restore,resetProgress,gain,fee,drawCost,forgeFee,train,investGrowth,advanceGrowth,refundGrowth,spare,put,enhance,createAutoSummon} from './progress.js';

const tip=(p,...args)=>firstStep(p,mainJob(p),...args);
function lesson(index){
  const p=fresh();
  Object.assign(p.activities,{index:2,lesson:index});
  return p;
}

test('field kills unlock the first two level-ups without opening a chest',()=>{
  const p=lesson(0),job=mainJob(p);
  for(let level=1;level<job.goal;level++){
    while(p.xp<levelXP(p)&&p.fieldKills<huntTarget(p)){
      assert.equal(tip(p),'');
      gain(p,false,true,1000);
    }
    assert.ok(p.fieldKills<huntTarget(p));
    assert.equal(p.huntLoot.xp,0);
    assert.equal(p.level,level);
    assert.equal(tip(p),'#nav [data-pane="character"]');
    assert.equal(tip(p,'character'),'[data-menu="levelUp"]');
    assert.equal(tip(p,'character','','3'),'[data-menu="char:0"]');
    assert.ok(guideCopy(p,job,'levelUp')[1].includes(String(levelXP(p))));
    assert.ok(levelUp(p));
    assert.equal(prepareExam(p,1),null);
  }
  assert.equal(tip(p),'#taskPay');
});

test('the chest detour still helps pay for training',()=>{
  const p=lesson(1);
  p.coins=0;
  for(let n=0;n<huntTarget(p);n++)gain(p,false,true,1000);
  assert.equal(tip(p),'#huntChest');
  assert.equal(tip(p,'hunt'),'#takeHunt');
  assert.match(guideCopy(p,mainJob(p),'takeHunt')[0],/금화/);
});

test('guide uses current costs, progress and trial payouts without spending',()=>{
  const p=lesson(1);
  p.training[0]=2;
  const before=JSON.stringify(p);
  const describe=key=>guideCopy(p,mainJob(p),key).join(' ');
  assert.ok(describe('train:0').includes(fee(p,0)+'냥'));
  assert.ok(describe('autoDraw').includes(drawCost+'개'));
  assert.ok(describe('strike').includes(forgeFee(p,0)+'개'));
  assert.ok(describe('trial:xp').includes(String(2*dungeon('xp',1).amount)));
  assert.equal(JSON.stringify(p),before);
  p.activities.best.gold=4;
  assert.ok(describe('trial:gold').includes(dungeon('gold',5).first.toLocaleString('ko-KR')));
});

test('opening orders teach one action at a time, including the gold vault after gate 4',()=>{
  const p=fresh();
  globalThis.localStorage={setItem(){}};
  const take=event=>{
    assert.equal(mainJob(p).event,event);
    assert.ok(claim(p,'main',0),event);
    assert.ok(!('guideAfterKills' in p.activities));
  };
  const gate=step=>{
    assert.equal(mainJob(p).goal,step);
    assert.equal(resultOrder(p),null);
    reward(p);p.step++;queueUnlock(p,step);
    const earned=resultOrder(p);
    assert.equal(earned.goal,step);
    assert.match(orderButton(earned),new RegExp('data-do="claimOrder:'+earned.n+':stage"'));
    assert.equal(resultOrder({...p,continuous:true}),null);
    take('stage');
    assert.equal(resultOrder(p),null);
  };
  for(let i=0;i<38;i++)gain(p,false,true);
  assert.equal(tip(p),'#taskPay');
  take('kill');
  assert.equal(tip(p),'#nav [data-pane="character"]');
  assert.ok(levelUp(p));take('level');
  assert.equal(mainJob(p).event,'attack');
  assert.equal(tip(p,'character'),'[data-menu="train:0"]');
  assert.ok(train(p,0));take('attack');
  assert.equal(tip(p),'#challenge');
  gate(1);
  assert.equal(tip(p,'character'),'[data-menu="char:1"]');
  assert.ok(investGrowth(p,0));take('points');
  assert.equal(tip(p),'');
  gate(2);
  while(p.xp<levelXP(p))gain(p,false,true);
  assert.ok(levelUp(p));take('level');
  assert.equal(tip(p,'book','art'),'[data-menu="learnNow:14"]');
  assert.ok(learn(p,14));
  assert.match(guideCopy(p,mainJob(p),'equip:14')[1],/3번 빈칸/);
  assert.equal(p.decks[p.preset][2],null);
  take('arts');
  assert.equal(tip(p,'book'),'[data-menu="equip:14"]');
  assert.ok(put(p,14,2));take('loadout');
  gate(3);
  assert.equal(tip(p,'gear','forge'),'[data-menu="strike"]');
  assert.ok(enhance(p,0));take('forge');
  assert.equal(tip(p),'#nav [data-pane="character"]');
  assert.equal(tip(p,'character'),'[data-menu="train:1"]');
  delete p.activities.journey.tutorial;
  assert.equal(tip(p,'character'),'[data-menu="train:1"]');
  for(let i=0;i<2;i++)assert.ok(train(p,1));
  take('health');gate(4);
  assert.equal(tip(p,'dungeons'),'[data-do="trial:gold"]');
  assert.ok(complete(p,'gold',1));take('gold');
  while(p.level<5){
    while(p.xp<levelXP(p))gain(p,false,true);
    assert.ok(levelUp(p));
  }
  take('level');gate(5);
  assert.equal(mainJob(p).unlock,'realm1');
  p.rank=1;queueGrowth(p);take('unlock');
  assert.equal(tip(p),'#shop');
  assert.equal(tip(p,'shop'),'[data-menu="autoDraw"]');
  const auto=createAutoSummon(p);
  assert.ok(auto.start());auto.step();take('draw');
  assert.equal(mainJob(p).event,'forge');
  assert.equal(mainJob(p).slot,1);
  assert.equal(tip(p),'#nav [data-pane="gear"]');
  assert.equal(tip(p,'gear'),'[data-menu="forge:1"]');
  delete p.activities.journey.tutorial;
  assert.equal(tip(p,'gear','forge'),'[data-menu="strike"]');
  assert.match(guideCopy(p,mainJob(p),'strike')[0],/방어구/);
  assert.ok(p.stones>=10000);
});

test('A new action is explained once, and a trance tip never changes the main order',()=>{
  const p=fresh();p.step=2;
  const order=mainJob(p),before=structuredClone(p);
  assert.match(guideCopy(p,order,'trance').join(' '),/무아지경 발동.*연속 처치/s);
  assert.match(guideCopy(p,order,'tranceCharge').join(' '),/기세 모으기.*100%/s);
  assert.deepEqual(p,before);
  for(const event of ['career','pair','artLevel','slotArt','realm','wear','companion','archiveBook','fusion']){
    const j={event,count:0,goal:1,discovery:['companion','archiveBook','fusion'].includes(event)};
    assert.equal(firstPrompt(p,j),event);
    assert.equal(firstPrompt({...p,orderHints:{[event]:true}},j),'');
    assert.equal(firstPrompt({...p,showHints:false},j),'');
    assert.equal(firstPrompt({...p,round:2},j),j.discovery?event:'');
    assert.equal(firstPrompt(p,{...j,count:1}),'');
  }
});

test('all four dungeon orders point to the right free floor and skip prior clears',()=>{
  for(const [step,kind] of [[4,'gold'],[6,'xp'],[8,'chase'],[10,'mine']]){
    const p=fresh();p.step=step;
    for(const [gate,key] of Object.entries(dungeonOrders))if(+gate<step)p.activities.best[key]=1;
    p.activities.journey={event:'stage',goal:step,cursor:30,stones:100};
    p.activities.keys[kind]=0;
    const ahead=structuredClone(p);
    assert.ok(complete(ahead,kind,1));claim(ahead,'main',0);
    assert.notEqual(mainJob(ahead).event,kind);
    assert.ok(claim(p,'main',0));
    const job=mainJob(p),d=dungeon(kind,1);
    assert.equal(job.name,d.name+' 1층');assert.equal(job.goal,1);
    assert.equal(tip(p),'#nav [data-pane="world"]');
    assert.equal(tip(p,'dungeons'),'[data-do="trial:'+kind+'"]');
    assert.ok(guideCopy(p,job,'trial:'+kind)[1].includes(d.reward));
    p.activities.journey.attempted=true;
    assert.equal(tip(p),'');
    assert.equal(claim(p,'main',0),false);
    assert.ok(complete(p,kind,1));
    assert.equal(claim(p,'main',0).event,kind);
    assert.deepEqual(mainJob(p).event,mainJob(ahead).event);
    assert.equal(p.activities.keys[kind],0);
  }
});

test('continuing past a gate before collecting its order does not skip the first dungeon visit',()=>{
  const p=fresh();p.step=7;
  p.activities.journey={event:'stage',goal:4,cursor:12,stones:100};
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).event,'gold');
  assert.ok(complete(p,'gold',1));
  assert.ok(claim(p,'main',0));
  assert.notEqual(mainJob(p).route,'dungeons');
});

test('a player who summoned early can collect the first draw mission without spending again',()=>{
  const p=fresh();
  Object.assign(p.activities,{index:1,lesson:3});
  p.step=5;p.draws=1;p.stones=0;
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claimAll(p).count,0);
  assert.equal(claim(p,'main',0).event,'stage');
  assert.equal(mainJob(p).event,'draw');
  assert.equal(tip(p),'');
  assert.equal(claimAll(p).count,0);
  assert.equal(claim(p,'main',0).event,'draw');
  assert.equal(p.stones,2000);
  assert.equal(p.draws,1);
  assert.equal(mainJob(p).event,'forge');
});

test('early play and already earned rewards survive the guide reorder',()=>{
  const p=fresh();
  record(p,'kill',20);claim(p,'main',0);
  p.level=3;
  assert.equal(tip(p),'');
  assert.equal(claim(p,'main',0).event,'level');
  assert.equal(mainJob(p).event,'attack');
  const old=fresh();
  Object.assign(old.activities,{index:1,progress:1});
  assert.equal(claim(old,'main',0).event,'draw');
  assert.equal(mainJob(old).event,'level');
  assert.equal(mainJob(old).n,3);
  assert.equal(old.stones,2000);
  assert.equal(claim(old,'main',0),false);
});

test('early orders can pay out in the menu or on the field without blocking prior completions',()=>{
  const p=fresh();
  record(p,'kill',20);claim(p,'main',0);
  p.xp=levelXP(p);
  assert.equal(tip(p,'character'),'[data-menu="levelUp"]');
  assert.ok(levelUp(p));
  assert.equal(tip(p,'character'),'#settle');
  assert.equal(tip(p),'');
  assert.equal(tip(p,'','','0',{walked:true,summoning:true}),'');
  assert.equal(tip(p,'','','0',{walked:true}),'#taskPay');
  p.showHints=false;
  assert.equal(tip(p,'','','0',{walked:true}),'');
});

test('an optional reminder still works during equipment comparison and respects the guide switch',()=>{
  const p=fresh();
  Object.assign(p.activities,{index:221,journey:{event:'points',cursor:80,goal:49}});
  p.level=50;p.growth=[10,10,10,10,7,0];
  p.summon.pending={slot:0,id:8};
  const before=structuredClone(p),mode={requested:true};
  assert.equal(mainJob(p).n,222);
  assert.equal(tip(p,'character','','1'),'');
  assert.equal(tip(p,'character','','1',mode),'[data-menu^="point:"]');
  assert.match(guideCopy(p,mainJob(p),'point:4')[1],/49점/);
  assert.deepEqual(p,before);
  p.showHints=false;
  assert.equal(tip(p,'character','','1',mode),'');
});

test('repeat orders use the actual stat, forge slot and enhancement payment',()=>{
  const p=fresh();
  p.ore=30;p.coins=999;p.insight=3;
  const mode={requested:true};
  const order=(event,slot)=>{p.activities.journey={event,cursor:84,slot,goal:1}};
  order('train',3);
  assert.equal(tip(p,'character','','0',mode),'[data-menu="train:3"]');
  order('forge',1);p.forge[0]=3;p.ore=forgeFee(p,1);
  assert.equal(tip(p,'gear','forge','0',mode),'[data-menu="strike"]');
  assert.match(guideCopy(p,mainJob(p),'strike')[0],/방어구/);
  order('mastery');
  assert.equal(tip(p,'book','art','0',mode),'[data-menu^="upgrade:"]');
  p.pages[12]=12;
  assert.match(guideCopy(p,mainJob(p),'upgrade:12')[1],/비급 2권/);
  order('draw');p.stones=drawCost;
  assert.equal(tip(p,'shop','','0',mode),'[data-menu="autoDraw"]');
  assert.equal(tip(p,'shop','','0',{...mode,summoning:true}),'');
  p.summon.pending={slot:0,id:1};
  assert.equal(tip(p,'shop','','0',mode),'');
  assert.match(guideCopy(p,mainJob(p),'shop')[1],/Lv.10에 자동 승급/);
});

test('an out-of-ore order offers a real source on request and resumes the same part',()=>{
  const p=fresh(),mode={requested:true};
  p.step=5;p.ore=0;
  p.activities.journey={event:'forge',cursor:15,slot:1,goal:1};
  const describe=key=>guideCopy(p,mainJob(p),key).join(' ');
  assert.equal(tip(p),'');
  assert.equal(tip(p,'gear','forge','0',mode),'');
  assert.equal(tip(p,'','','0',mode),'#challenge');
  assert.match(describe('challenge'),/방어구 강화석 .*부족.*관문/);
  p.step=10;
  assert.equal(tip(p,'','','0',mode),'#nav [data-pane="world"]');
  assert.equal(tip(p,'dungeons','','0',mode),'[data-do="trial:mine"]');
  assert.match(describe('trial:mine'),/천철광산/);
  Object.assign(p.huntLoot,{kills:300,target:300,ore:6});
  assert.equal(tip(p,'','','0',mode),'#huntChest');
  assert.equal(tip(p,'hunt','','0',mode),'#takeHunt');
  assert.match(describe('takeHunt'),/강화석 6개/);
  p.ore=forgeFee(p,1);
  assert.equal(tip(p,'gear'),'[data-menu="forge:1"]');
  assert.equal(tip(p,'gear','forge'),'[data-menu="strike"]');
});

test('level guidance uses the actual wallet even with unclaimed hunt XP',()=>{
  const p=lesson(0);
  p.huntLoot.xp=levelXP(p);
  p.huntLoot.target=p.huntLoot.kills=huntTarget(p);
  assert.equal(tip(p),'');
  assert.equal(tip(p,'hunt'),'');
  p.auto=false;
  assert.equal(tip(p),'#auto');
  p.xp=levelXP(p);
  assert.equal(tip(p,'character'),'[data-menu="levelUp"]');
});

test('intro follows character tabs, gear, learnable manuals and both dungeon keys',()=>{
  const attack=lesson(1);
  assert.equal(tip(attack,'character'),'[data-menu="train:0"]');
  attack.coins=0;
  assert.equal(tip(attack),'');
  const points=lesson(2);
  points.level=3;
  assert.equal(tip(points,'character'),'[data-menu="char:1"]');
  assert.equal(tip(points,'character','','1'),'[data-menu^="point:"]');
  const gear=lesson(4);
  assert.equal(tip(gear,'gear','forge'),'[data-menu="strike"]');
  gear.ore=0;
  assert.equal(tip(gear),'');
  const book=lesson(6);
  book.level=8;
  for(;book.step<5;book.step++)reward(book);
  assert.equal(mainJob(book).count,2);
  const presets=structuredClone(book.decks);
  for(const id of [14,15,18]){
    assert.equal(nextLesson(book),id);
    assert.equal(tip(book),'#nav [data-pane="book"]');
    assert.equal(tip(book,'book'),'[data-menu="detail:'+id+'"]');
    assert.equal(tip(book,'book','art'),'[data-menu="learnNow:'+id+'"]');
    assert.match(guideCopy(book,mainJob(book),'learnNow:'+id)[1],/직접 장착/);
    assert.ok(learn(book,id));
    assert.deepEqual(book.decks,presets);
  }
  assert.equal(mainJob(book).count,5);
  for(const [i,kind] of [[8,'gold'],[10,'xp']]){
    const p=lesson(i);
    assert.equal(tip(p,'world'),'[data-do="dungeons"]');
    assert.equal(tip(p,'dungeons'),'[data-do="trial:'+kind+'"]');
    p.activities.keys[kind]=0;
    assert.equal(tip(p,'dungeons'),'[data-do="trial:'+kind+'"]');
  }
});

test('mission shortcuts can preview a paid lesson without spending or forcing a guided purchase',()=>{
  const p=fresh(),id=42;
  p.owned.fill(1);p.owned[id]=0;p.step=75;p.level=127;p.pages[id]=1;
  const {slot,item}=requirements(p,id);
  p.wear[slot]=item;p.bag[slot][item]=1;
  assert.equal(nextLesson(p),undefined);
  p.bag[slot][item]++;
  const before=structuredClone(p);
  assert.equal(nextLesson(p),id);
  assert.equal(nextLesson(p,true),undefined);
  assert.deepEqual(p,before);
});

test('only daily, weekly and repeat rewards activate the mission menu',()=>{
  const p=fresh();
  let page;
  const ui=activities({p,show:(mode,title,html)=>{page={mode,title,html}}});
  ui.command('jobs');
  assert.equal(page.title,'임무');
  assert.deepEqual([...page.html.matchAll(/data-do="jobs:(\w+)"[^>]*>([^<]+)</g)].map(m=>m.slice(1)),
    [['daily','일일'],['weekly','주간'],['repeat','반복']]);
  assert.match(page.html,/data-list="daily"/);
  record(p,'kill',mainJob(p).goal);
  ui.command('jobs');
  assert.doesNotMatch(page.html,/지령|notify|jobs:main/);
  assert.match(page.html,/data-do="claimAll:daily"[^>]*disabled/);
  ui.command('claim:main:0');
  assert.equal(mainJob(p).n,1);
  record(p,'level');
  ui.command('jobs');
  assert.match(page.html,/data-list="repeat"/);
  assert.match(page.html,/data-do="jobs:repeat"[^>]*notify/);
  assert.match(page.html,/data-do="claimAll:repeat" class="go green" >모두 받기/);
});

test('Each mission tab counts the same payouts as Collect All, including repeat batches',()=>{
  const p=fresh();
  record(p,'kill',2050);
  record(p,'draw',250);
  let html;
  const ui=activities({p,show:(mode,title,content)=>{html=content}});
  ui.command('jobs:repeat');
  const badges=Array.from(html.matchAll(/class="claimCount"[^>]*>(\d+)</g),m=>Number(m[1]));
  assert.equal(badges.length,3);
  assert.match(html,/1회 받기/);
  const payout=claimAll(p);
  assert.equal(badges.reduce((a,b)=>a+b,0),payout.count);
  assert.ok(html.includes('모두 받기 · '+payout.count+'건'));
  ui.command('jobs:daily');
  assert.doesNotMatch(html,/claimCount/);
  assert.match(html,/data-do="claimAll:daily"[^>]*disabled/);
});

test('failed quest saves leave both claim paths available without a success cue',()=>{
  const p=fresh();record(p,'kill',300);
  const before=structuredClone(p),errors=[];
  const ui=activities({p,save:()=>false,say:m=>errors.push(m),show:(_,title,html)=>errors.push(html),
    sound:()=>assert.fail('success cue'),refresh:()=>assert.fail('balance changed')});
  assert.ok(ui.claimMain());
  ui.command('claim:daily:0');
  ui.command('claimAll:daily');
  assert.equal(errors.length,3);
  assert.ok(errors.every(s=>s.includes('저장 공간')));
  assert.deepEqual(p,before);
});

test('the hunting guide counts the current gate and distinguishes banked XP from player level',()=>{
  const p=fresh(),copy=()=>guideCopy(p,mainJob(p),'huntCap');
  p.level=2;p.xp=levelXP(p)-1;p.huntLoot.xp=1;
  assert.match(copy()[0],/Lv\.3/);
  assert.match(copy()[1],/아직 안 받은/);
  assert.match(copy()[1],/금화와 강화석/);
  assert.match(copy()[1],/임무와 연무탑/);
  assert.match(copy()[2],/1-2 돌파 시 한도 Lv\.4 · 2관문 남음/);
  p.step=1;p.huntLoot.xp=0;p.xp++;
  assert.match(copy()[1],/레벨업 전/);
  assert.match(copy()[2],/1-2 돌파 시 한도 Lv\.4 · 1관문 남음/);
  assert.ok(levelUp(p));
  assert.doesNotMatch(copy()[1],/레벨업 전|아직 안 받은/);
  p.step=2;
  assert.match(copy()[2],/1-4 돌파 시 한도 Lv\.5 · 2관문 남음/);
});
test('the hunting guide is remembered per save and cleared on a new game',()=>{
  let stored;
  globalThis.localStorage={setItem:(_,data)=>{stored=data},getItem:()=>stored};
  const p=restore();
  assert.equal(p.huntCapTaught,false);
  p.huntCapTaught=true;
  assert.ok(save(p));
  assert.equal(restore().huntCapTaught,true);
  assert.ok(resetProgress(p));
  assert.equal(restore().huntCapTaught,false);
});

test('first challenge is local, respects settings and never restarts on later missions',()=>{
  let stored;
  globalThis.localStorage={setItem:(_,data)=>{stored=data},getItem:()=>stored};
  const p=lesson(3);
  assert.equal(tip(p),'#challenge');
  p.challengeTaught=true;
  assert.ok(save(p));
  assert.equal(tip(restore()),'');
  assert.equal(tip(lesson(7)),'');
  assert.equal(tip(lesson(5)),'');
  stored=undefined;
  const other=restore();
  assert.equal(other.challengeTaught,false);
  assert.equal(mainJob(other).n,1);
  p.showHints=false;
  assert.ok(resetProgress(p));
  record(p,'kill',20);
  assert.equal(tip(p),'');
  assert.equal(p.challengeTaught,false);
});

test('first chapter gate payout saves once, before playing the field animation',()=>{
  const p=fresh();
  p.activities.journey={event:'stage',goal:5,cursor:13,gold:320,stones:500};
  p.step=5;
  const before=structuredClone(p),job=resultOrder(p);
  for(const change of [{step:6},{step:10},{round:2},{continuous:true}])
    assert.equal(resultOrder({...p,...change}),null);
  const final=resultOrder({...p,step:10,activities:{...p.activities,journey:{...job,goal:10}}});
  assert.match(orderButton(final),/받고 2장으로/);
  const second={...p,step:11,activities:{...p.activities,journey:{...job,goal:11}}};
  assert.equal(resultOrder(second)?.goal,11);
  assert.equal(resultOrder({...second,continuous:true}),null);
  assert.equal(resultOrder({...second,showHints:false}),null);
  assert.equal(resultOrder({...second,step:12}),null);
  let writes=0,success=0;
  const ui=activities({p,save:()=>++writes>1,say:()=>{},sound:()=>assert.fail('early payout'),refresh:()=>{}});
  const transition=play=>{
    assert.equal(typeof play,'function');
    assert.equal(p.coins,before.coins+320);
    assert.equal(p.stones,before.stones+500);
    assert.equal(resultOrder(p),null);
    success++;
  };
  ui.claimMain(transition);
  assert.deepEqual(p,before);
  assert.equal(success,0);
  ui.claimMain(transition);
  assert.equal(success,1);
  assert.equal(writes,2);
});

test('a level order points to available XP and stops as soon as the player can level',()=>{
  const p=fresh();
  p.level=4;p.step=4;
  p.huntLoot.xp=25;
  p.huntLoot.target=huntTarget(p);
  p.xp=levelXP(p)-25;
  assert.equal(levelSource(p,false),'');
  assert.equal(levelSource(p,true),'jobs');
  p.huntLoot.kills=p.huntLoot.target;
  assert.equal(levelSource(p,true),'hunt');
  p.xp=0;
  assert.equal(levelSource(p,true),'jobs');
  assert.equal(levelSource(p,false),'');
  p.xp=levelXP(p);
  assert.equal(levelSource(p,true),'');
  assert.equal(levelHint(p,false),'');
  p.xp-=127;
  assert.equal(levelHint(p,false),'경험치 127 더 필요');
});


test('after a summon the opening order follows the current weapon until any track qualifies',()=>{
  const p=fresh();
  p.activities.journey={event:'forge',goal:2,cursor:26,gold:240,stones:500};
  p.forge[0]=1;p.wear[0]=31;
  assert.equal(mainJob(p).name,'권갑 강화 +2');
  assert.equal(mainJob(p).count,0);
  p.forge[5]=1;
  assert.equal(mainJob(p).count,1);
  p.forge[5]=2;p.wear[0]=0;
  assert.equal(mainJob(p).count,2);
  assert.equal(mainJob(p).name,'권갑 강화 +2');
  assert.ok(claim(p,'main',0));
});

test('an active preparation order is visible on gate failure, with level-up still accessible',()=>{
  const p=fresh();
  p.step=14;p.level=8;p.xp=levelXP(p);
  p.activities.journey={event:'stage',goal:15,cursor:38,stones:1000};
  coachGate(p);
  const list=lossChoices(p,{kind:'gate',reason:'시간 초과',boss:true});
  assert.equal(list.length,3);
  assert.equal(list[0][0],'coach');
  assert.ok(list[0][1].includes(mainJob(p).name));
  assert.equal(list[1][0],'char');
  assert.equal(lossChoices(p,{kind:'mine'})[0][0],'char');
  const {goal}=mainJob(p);
  assert.ok(goal>1);
  for(let i=1;i<=goal;i++){
    assert.equal(lossChoices(p,{kind:'gate'})[0][0],'coach');
    assert.ok(enhance(p,0));
  }
  assert.ok(!lossChoices(p,{kind:'gate'}).some(([route])=>route==='coach'));
});

test('early setbacks use the equipped weapon for timeouts and armor for deaths, within the ore budget',()=>{
  for(const gate of [15,20,24,25]){
    for(const hurt of [false,true]){
      const p=atGate(gate),initial=structuredClone(p.activities.journey);
      p.wear[0]=12;p.bag[0][12]=1;
      const slot=hurt?1:5;
      p.ore=10; // Exactly two strikes, both guaranteed.
      coachGate(p,hurt?'체력 소진':'시간 초과');
      const j=mainJob(p);
      assert.deepEqual([j.event,j.slot,j.goal],['forge',slot,2]);
      assert.equal(j.retryGate,Math.ceil(gate/10)+'-'+(gate%10||10));
      assert.ok(guideCopy(p,j,'strike')[0].includes(j.name));
      const choices=lossChoices(p,{kind:'gate'});
      assert.equal(choices[0][1],j.name);
      assert.ok(!choices.some(([key])=>key==='forge'||key==='armor'));
      assert.ok(enhance(p,slot));
      assert.equal(claim(p,'main',0),false);
      assert.ok(enhance(p,slot));
      assert.equal(p.ore,0);
      assert.ok(claim(p,'main',0));
      assert.deepEqual(p.activities.journey,initial);
      assert.equal(claim(p,'main',0),false);
    }
  }
});

test('early retries release an unaffordable upgrade and offer a short training detour',()=>{
  const p=atGate(20);
  p.ore=80;p.coins=10000;p.forge[0]=5;
  coachGate(p,'시간 초과');
  assert.equal(mainJob(p).goal,8);
  p.ore=0;
  assert.equal(mainJob(p).event,'stage');
  coachGate(p,'시간 초과');
  const j=mainJob(p);
  assert.equal(j.event,'train');
  assert.equal(j.slot,2);
  assert.ok(j.goal>p.training[2]);
  p.coins=0;
  assert.equal(mainJob(p).event,'stage');
});

test('the guided attack drill quotes exactly the price for all missing ranks',()=>{
  const p=fresh();p.level=8;p.step=14;p.coins=22602;p.training[0]=7;
  p.activities.journey={event:'attack',goal:27,cursor:38,slot:0};
  const copy=guideCopy(p,mainJob(p),'train:0').join(' ');
  const gold=p.coins;
  while(p.training[0]<27)assert.ok(train(p,0));
  assert.ok(copy.includes((gold-p.coins).toLocaleString('ko-KR')));
  assert.ok(copy.includes('목표에서 멈춰요'));
});

function atGate(goal){
  const p=fresh();
  Object.assign(p,{step:goal-1,level:19,insight:35,rank:3,ore:0});
  resetPeriods(p);
  p.training[0]=38;p.training[2]=16;
  Object.assign(p.activities,{index:97,journey:{event:'stage',goal,cursor:82,stones:1000,gold:480,xp:0}});
  p.owned.fill(1,12,23);
  p.decks[0]=[12,13,14,15,21,null,null,null];
  return p;
}
test('a player stuck on 3-4 can follow both careers and pairs without losing the original gate',()=>{
  for(const path of [1,2,3]){
    const p=atGate(24),a=p.activities,original=structuredClone(a.journey);
    migrateOrders(p);
    const seen=[],mode={requested:true};
    queueGrowth(p);
    for(const rank of [1,2]){
      const j=mainJob(p);
      assert.equal(j.unlock,'career'+rank);
      assert.equal(claim(p,'main',0),false);
      const exam=prepareExam(p,path);
      assert.equal(exam.rank,rank);
      Object.assign(p,careerWin(p,exam));
      seen.push(claim(p,'main',0).name);
    }
    for(let n=98;n<=120;n++){
      const j=mainJob(p);
      assert.equal(j.n,n);assert.equal(claim(p,'main',0),false);
      if(j.event==='stage')break;
      assert.ok(j.practice);
      coachGate(p);
      assert.deepEqual(mainJob(p),j);
      assert.equal(lossChoices(p,{kind:'gate'})[0][0],'coach');
      switch(j.event){
        case 'artLevel':{
          assert.equal(tip(p,'book','art','0',mode),'[data-menu="upgrade:'+j.art+'"]');
          while(mainJob(p).count<j.goal)assert.ok(learn(p,j.art,requirements(p,j.art).fund));
          break;
        }
        case 'pair':{
          const q=pairs.find(q=>q.id===j.art),index=pairs.indexOf(q);
          assert.equal(tip(p,'book','links','0',mode),'[data-menu="pairEquip:'+index+'"]');
          const slots=activeDeck(p),prior=activePairs(p);
          const out=pairSpareSlots(p,q).slice(0,neededSlots(p,q)).map(i=>slots[i]);
          assert.ok(changePair(p,q,true,out,()=>true));
          assert.ok(prior.every(link=>activePairs(p).includes(link)));
          seen.push(q.name);break;
        }
        default:assert.fail(j.event);
      }
      const complete=mainJob(p);
      assert.equal(complete.count,j.goal);
      migrateOrders(p);
      assert.deepEqual(mainJob(p),complete);
      assert.equal(claim(p,'main',0).event,j.event);
    }
    assert.deepEqual(seen,['첫 전직','2단 승급','파천권','귀영살']);
    assert.equal(p.path,path);
    assert.equal(activePairs(p).length,2);
    assert.deepEqual(a.journey,original);
    assert.equal(mainJob(p).event,'stage');
    p.step++;
    assert.equal(claim(p,'main',0).stones,1000);
    assert.notEqual(mainJob(p).name,'3-4 돌파');
  }
});
test('practice respects a finished gate, a pending lesson and players who push ahead on their own',()=>{
  const p=atGate(15);
  migrateOrders(p);queueGrowth(p);
  assert.equal(mainJob(p).unlock,'career1');
  p.step++;
  migrateOrders(p);
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claim(p,'main',0).gold,480);
  assert.equal(mainJob(p).unlock,'career1');
  assert.equal(p.activities.practice,undefined);
  const early=atGate(15);
  early.career.levels[1]=1;early.path=2;
  migrateOrders(early);queueGrowth(early);
  assert.equal(mainJob(early).unlock,undefined);
  assert.equal(prepareExam(early,2),null);
  early.step=20;
  queueUnlock(early,20);
  assert.equal(claim(early,'main',0).event,'stage');
  assert.equal(mainJob(early).unlock,'career2');
  const after=atGate(25);
  migrateOrders(after);queueGrowth(after);
  assert.equal(mainJob(after).unlock,'career1');
});
test('a different eligible combo counts and the guide never asks for unavailable manuals',()=>{
  const p=atGate(18);
  p.career.levels[0]=1;p.path=1;p.insight=0;
  p.owned[12]=3;
  migrateOrders(p);
  assert.equal(mainJob(p).event,'pair');
  assert.equal(mainJob(p).art,12);
  p.owned[14]=3;
  assert.ok(changePair(p,pairs[1],true,[],()=>true));
  assert.ok(claim(p,'main',0));
  assert.ok(changePair(p,pairs[1],false,[],()=>true));
  migrateOrders(p);
  assert.equal(mainJob(p).event,'stage');
  const low=atGate(18);
  low.career.levels[0]=1;low.path=1;low.insight=0;low.stones=0;
  migrateOrders(low);
  assert.equal(mainJob(low).event,'stage');
});

test('3-10 budgets for both accessories, respects a saved order, and pays the gate once',()=>{
  const p=atGate(30),a=p.activities,gate=structuredClone(a.journey);
  p.forge=[9,3,2,2,0,0];p.ore=600;
  const mode={requested:true};
  migrateOrders(p);
  for(const slot of [3,2]){
    const j=mainJob(p);
    assert.equal(j.event,'forge');assert.equal(j.slot,slot);assert.equal(j.goal,8);
    assert.equal(tip(p,'gear','','0',mode),'[data-menu="forge:'+slot+'"]');
    assert.match(guideCopy(p,j,'strike')[1],slot===3?/치명타 피해/:/자주/);
    assert.ok(!claim(p,'main',0));
    for(let tries=0;p.forge[slot]<8;tries++){
      assert.ok(tries<30);
      const action=tip(p,'gear','forge','0',mode);
      if(advanceForge(p))assert.equal(action,'[data-menu="breakForge"]');
      else{
        assert.equal(action,'[data-menu="strike"]');
        assert.ok(enhance(p,slot));
      }
    }
    migrateOrders(p);
    assert.equal(claim(p,'main',0).slot,slot);
  }
  assert.deepEqual(a.journey,gate);
  assert.equal(mainJob(p).name,'3-10 돌파');
  p.step++;migrateOrders(p);
  assert.equal(claim(p,'main',0).stones,gate.stones);
  assert.notEqual(mainJob(p).name,'3-10 돌파');
  const low=atGate(30);
  low.activities.best.mine=2;low.forge[2]=low.forge[3]=2;
  migrateOrders(low);
  assert.equal(mainJob(low).name,'천철광산 3층');
  assert.ok(complete(low,'mine',3));
  assert.equal(claim(low,'main',0).event,'mine');
  assert.equal(mainJob(low).goal,3);
  assert.equal(mainJob(low).slot,3);
  const ready=atGate(30);
  ready.forge[2]=ready.forge[3]=8;ready.activities.best.mine=2;
  migrateOrders(ready);
  assert.equal(mainJob(ready).event,'stage');
});

function beforeFourthWave(){
  const p=atGate(36);
  p.level=27;p.xp=140000;p.activities.best.xp=4;
  p.bag[0][1]=p.bag[3][1]=1;
  p.decks[0]=[22,20,17,19,18,null,null,null];
  p.linkedArts[0]=[17,22];
  p.owned[17]=p.owned[22]=p.owned[52]=3;p.owned[24]=6;
  p.activities.pairLesson=2;
  return p;
}
test('4-6 teaches the new slot, finger ray, and the named combo without breaking 귀영살',()=>{
  const p=beforeFourthWave(),a=p.activities,mode={requested:true};
  migrateOrders(p);
  for(const lv of [30,31]){
    assert.equal(mainJob(p).name,'캐릭터 Lv.'+lv);
    assert.match(guideCopy(p,mainJob(p),'levelUp')[1],lv===30?/여섯 번째/:/탄지신통/);
    while(p.level<lv)assert.ok(levelUp(p));
    assert.ok(claim(p,'main',0));
  }
  assert.equal(mainJob(p).name,'탄지신통 장착');
  assert.equal(tip(p,'book','art','0',mode),'[data-menu="equip:26"]');
  assert.equal(artPracticeSlot(p),5);
  assert.ok(put(p,26,artPracticeSlot(p)));
  assert.equal(claim(p,'main',0).event,'slotArt');
  const j=mainJob(p),q=pairs.find(q=>q.id===24),index=pairs.indexOf(q);
  assert.equal(j.name,'뇌광십자 조합');
  assert.equal(j.count,0);assert.equal(activePairs(p).length,2);
  assert.equal(claim(p,'main',0),false);
  const before=activeDeck(p),ids=pairSpareSlots(p,q).slice(0,neededSlots(p,q));
  assert.deepEqual(ids.map(i=>before[i]),[18,17]);
  assert.equal(tip(p,'book','pairPick','0',mode),'[data-menu="pairConfirm:'+index+'"]');
  assert.match(guideCopy(p,j,'pairSwap:'+index+':'+ids[1])[1],/파천권/);
  assert.ok(changePair(p,q,true,ids.map(i=>before[i]),()=>true));
  assert.deepEqual(activePairs(p).map(q=>q.name).sort(),['귀영살','뇌광십자']);
  assert.ok(activeDeck(p).includes(26));
  assert.equal(claim(p,'main',0).name,j.name);
  assert.equal(a.pairLesson,2);
  assert.ok(changePair(p,q,false,[],()=>true));
  migrateOrders(p);
  assert.equal(mainJob(p).name,'4-6 돌파');
});

test('4-6 offers attainable preparation for missing XP, prerequisites, slots and manuals on older saves',()=>{
  const p=beforeFourthWave();
  p.xp=0;migrateOrders(p);
  assert.equal(mainJob(p).name,'연무탑 5층');
  const old=beforeFourthWave();
  old.level=31;old.owned[20]=0;old.owned[52]=1;old.decks[0][5]=15;
  migrateOrders(old);
  for(const name of ['호조수 습득','탄지신통 습득']){
    const j=mainJob(old);
    assert.equal(j.name,name);
    assert.ok(learn(old,j.art));
    assert.equal(claim(old,'main',0).name,name);
  }
  assert.equal(mainJob(old).event,'slotArt');
  const i=artPracticeSlot(old);
  assert.equal(i,5);
  assert.equal(tip(old,'book','place','0',{requested:true}),'[data-menu="put:26:5"]');
  assert.ok(put(old,26,i));
  assert.ok(claim(old,'main',0));
  const j=mainJob(old);
  assert.equal(j.name,'섬전보 강화');assert.equal(j.goal,2);
  assert.ok(learn(old,j.art,requirements(old,j.art).fund));
  assert.ok(claim(old,'main',0));
  assert.equal(mainJob(old).name,'뇌광십자 조합');
  const complete=beforeFourthWave();
  complete.step=36;migrateOrders(complete);
  assert.equal(mainJob(complete).count,36);
  assert.ok(claim(complete,'main',0));
});


test('the 4-6 guide recognises an existing thunder pair and warns before replacing a paired art',()=>{
  const p=beforeFourthWave();
  p.level=31;p.owned[26]=1;
  p.decks[0]=[22,20,17,19,24,52,null,null];p.linkedArts[0]=[22,17,24];
  migrateOrders(p);
  const j=mainJob(p);
  assert.equal(j.name,'탄지신통 장착');
  assert.equal(artPracticeSlot(p),2);
  assert.match(guideCopy(p,j,'put:26:2')[1],/파천권 조합이 풀려요/);
  assert.ok(put(p,26,2));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'4-6 돌파');
  assert.equal(activePairs(p).length,2);
  const ready=beforeFourthWave();
  ready.level=31;ready.owned[26]=1;
  ready.decks[0]=activeDeck(p).concat(null,null);ready.linkedArts[0]=[22,24];
  migrateOrders(ready);
  assert.equal(mainJob(ready).name,'4-6 돌파');
  assert.equal(ready.activities.practice,undefined);
});

test('a shortfall follows two daily rewards and immediately restores the same gate without paying another order',()=>{
  const p=atGate(41),a=p.activities,mode={requested:true},gate={...a.journey};
  a.seals=1;a.best.xp=6;a.citadel=1;
  migrateOrders(p);
  const before=mainJob(p),keys=a.keys.xp;
  assert.equal(before.event,'seal');
  assert.equal(before.shortage,2);
  assert.equal(before.kind,'citadel');
  assert.equal(tip(p,'dungeons','','0',mode),'[data-do="citadel:2"]');
  assert.equal(a.keys.xp,keys);
  assert.ok(complete(p,'xp',6,true));
  assert.equal(a.keys.xp,keys-1);
  const first=mainJob(p);
  assert.equal(first.status,'0/2');
  assert.equal(tip(p,'jobs','','0',mode),'[data-do="claim:daily:5"]');
  assert.ok(claim(p,'daily',first.daily));
  assert.equal(mainJob(p).route,'citadel');
  record(p,'kill',100);
  assert.equal(mainJob(p).status,'1/2');
  assert.equal(claim(p,'main',0),false);
  assert.ok(claim(p,'daily',mainJob(p).daily));
  assert.equal(a.seals,16);
  assert.equal(mainJob(p).n,before.n);
  assert.equal(campaignGate(p).locked,false);
  assert.deepEqual(a.journey,gate);
  assert.equal(mainJob(p).name,'5-1 돌파');
  assert.equal(claim(p,'main',0),false);
  assert.equal(a.seals,16);
});
test('the tower is required first, then players can earn passes with no keys, no ads and no wait',()=>{
  const p=atGate(41),a=p.activities;
  a.seals=0;a.best.xp=5;a.daily.seal=true;
  migrateOrders(p);
  assert.equal(mainJob(p).name,'연무탑 6층');
  assert.ok(complete(p,'xp',6));
  assert.ok(claim(p,'main',0));
  for(const k in a.keys)a.keys[k]=0;
  const j=mainJob(p);
  assert.equal(j.route,'citadel');
  assert.equal(j.shortage,3);
  assert.equal(j.amount,8);
  assert.match(guideCopy(p,j,'citadel:1').join(' '),/파진/);
  assert.equal(finishCitadel(p,citadel(p)),8);
  assert.equal(mainJob(p).name,'5-1 돌파');
  assert.equal(mainJob(p).n,j.n);
  assert.equal(a.seals,8);
});
test('an away receipt takes the player back to the original order without stealing an earned reward',()=>{
  const p=atGate(3),a=p.activities;
  const job=mainJob(p);
  p.gifts={away:{coins:300,xp:73,stones:8,ore:1}};
  assert.equal(mainJob(p).route,'away');
  assert.equal(claim(p,'main',0),false);
  p.gifts.away=null;
  assert.deepEqual(mainJob(p),job);
  p.step=3;p.gifts.away={coins:45};
  assert.equal(mainJob(p).event,'stage');
  assert.ok(claim(p,'main',0));
  assert.ok(a.index);
});

test('before chapter six the current career advances to rank three only once',()=>{
  for(const path of [1,2,3]){
    const p=atGate(45),a=p.activities;
    Object.assign(p,{level:37,path,coins:200000});
    a.seals=3;a.best.xp=6;p.career.levels[path-1]=2;
    migrateOrders(p);queueGrowth(p);
    assert.equal(mainJob(p).unlock,'realm4');
    assert.match(tourDetails(p,'realm4'),/절정 고수/);
    p.rank=4;
    assert.ok(claim(p,'main',0));
    assert.equal(mainJob(p).name,'3단 승급');
    assert.equal(claim(p,'main',0),false);
    const exam=prepareExam(p,path);
    assert.equal(exam.rank,3);
    Object.assign(p,careerWin(p,exam));
    assert.ok(claim(p,'main',0));
    assert.equal(mainJob(p).slot,3);
    while(p.training[3]<16)assert.ok(train(p,3));
    assert.ok(claim(p,'main',0));
    migrateOrders(p);
    assert.equal(mainJob(p).name,'5-5 돌파');
  }
});

test('chapter six guides level and growth, then a swap that keeps both pairs and 탄지신통',()=>{
  const p=atGate(51),a=p.activities;
  Object.assign(p,{path:1,level:43,rank:4,xp:2000000,growth:[10,10,10,10,2,0]});
  a.seals=3;a.best.xp=9;p.training[3]=16;p.career.levels[0]=3;
  p.bag[0][1]=1;p.owned[24]=6;p.owned[17]=p.owned[22]=p.owned[52]=3;p.owned[26]=1;
  p.decks[0]=[22,20,24,52,19,26,null,null];p.linkedArts[0]=[22,24];
  migrateOrders(p);
  assert.equal(mainJob(p).name,'캐릭터 Lv.47');
  while(p.level<47)assert.ok(levelUp(p));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).event,'points');
  assert.equal(mainJob(p).goal,46);
  for(let i=0;i<4;i++)assert.ok(investGrowth(p,4));
  assert.ok(claim(p,'main',0));
  if(mainJob(p).event==='artLevel'){
    assert.ok(learn(p,0));
    assert.ok(claim(p,'main',0));
  }
  assert.equal(mainJob(p).name,'태극검법 장착');
  assert.equal(tip(p,'book','place','0',{requested:true}),'[data-menu="put:0:4"]');
  assert.ok(put(p,0,4));
  assert.ok(claim(p,'main',0));
  assert.deepEqual(activeDeck(p),[22,20,24,52,0,26]);
  assert.equal(activePairs(p).length,2);
  assert.ok(put(p,19,4));
  migrateOrders(p);
  assert.equal(mainJob(p).name,'6-1 돌파');
});

function seventhGate(stage){
  const p=atGate(stage);
  Object.assign(p,{level:57,xp:8000000,rank:4,insight:2,draws:665,stones:9500,ore:4500,coins:300000});
  p.activities.best.xp=11;p.activities.seals=4;
  p.bag[0][1]=1;p.owned[27]=1;
  p.owned[0]=10;p.pages[0]=2;p.pages[11]=2;
  p.owned[22]=p.owned[52]=p.owned[26]=3;p.owned[24]=6;
  p.decks[0]=[22,20,24,52,0,26,null,null];p.linkedArts[0]=[22,24];
  p.training[1]=29;p.forge=[13,7,11,11,0,0];p.forgeBreaks=1;
  return p;
}

test('7-4 unlocks a seventh slot, uses existing pages and calls for the exact remaining draws once',t=>{
  const previous=globalThis.localStorage;
  globalThis.localStorage={setItem(){}};
  t.after(()=>{globalThis.localStorage=previous});
  const p=seventhGate(64),mode={requested:true};
  migrateOrders(p);
  for(const lv of [60,68]){
    assert.equal(mainJob(p).name,'캐릭터 Lv.'+lv);
    while(p.level<lv)assert.ok(levelUp(p));
    assert.ok(claim(p,'main',0));
    if(lv===60){
      assert.equal(mainJob(p).name,'설영비검 장착');
      assert.equal(tip(p,'book','art','0',mode),'[data-menu="equip:11"]');
      assert.equal(artPracticeSlot(p),6);
      assert.ok(put(p,11,6));
      assert.ok(claim(p,'main',0));
    }
  }
  const j=mainJob(p);
  assert.deepEqual([j.event,j.goal,j.count,j.manuals],['draw',35,0,4]);
  assert.match(guideCopy(p,j,'autoDraw')[1],/3,500개/);
  const auto=createAutoSummon(p);
  assert.ok(auto.start());
  for(let n=1;n<=35;n++){
    if(auto.step()==='compare')assert.ok(auto.decide('keep'));
    migrateOrders(p);
    assert.equal(mainJob(p).count,n);
    if(n<35)assert.equal(claim(p,'main',0),false);
  }
  auto.stop();
  assert.equal(p.insight,6);
  assert.ok(claim(p,'main',0));
  for(const [art,goal] of [[0,5],[11,3]]){
    assert.equal(mainJob(p).art,art);
    assert.equal(mainJob(p).goal,goal);
    assert.equal(tip(p,'book','art','0',mode),'[data-menu="upgrade:'+art+'"]');
    while(mainJob(p).count<goal)assert.ok(learn(p,art,requirements(p,art).fund));
    assert.ok(claim(p,'main',0));
  }
  assert.equal(p.insight,0);
  assert.equal(activePairs(p).length,2);
  assert.deepEqual(activeDeck(p),[22,20,24,52,0,26,11]);
  assert.equal(mainJob(p).name,'7-4 돌파');
  p.step++;
  assert.equal(claim(p,'main',0).stones,1000);
});

test('7-4 keeps custom decks and skips completed or unaffordable study',()=>{
  const p=seventhGate(64);
  p.level=70;p.stones=0;p.insight=0;
  p.owned[28]=10;p.pages[28]=5;
  p.decks[0]=[22,20,24,52,28,26,19,null];
  const before=activeDeck(p);
  migrateOrders(p);
  assert.equal(mainJob(p).art,28);
  assert.ok(learn(p,28));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'7-4 돌파');
  assert.deepEqual(activeDeck(p),before);
  const old=seventhGate(64);
  old.level=68;old.stones=0;old.insight=0;
  old.owned[11]=1;old.pages[11]=0;old.decks[0][6]=11;
  migrateOrders(old);
  assert.equal(mainJob(old).name,'7-4 돌파');
  const ready=seventhGate(64);
  ready.level=68;ready.owned[0]=15;ready.owned[11]=6;ready.decks[0][6]=11;
  migrateOrders(ready);
  assert.equal(mainJob(ready).name,'7-4 돌파');
});

test('7-5 uses armor and health, including a forge breakthrough, then restores the original gate',()=>{
  const p=seventhGate(65),gate={...p.activities.journey},mode={requested:true};
  migrateOrders(p);
  assert.equal(mainJob(p).name,'방어구 강화 +14');
  assert.equal(tip(p,'gear','','0',mode),'[data-menu="forge:1"]');
  assert.match(guideCopy(p,mainJob(p),'strike')[1],/최대 체력/);
  let attempts=0;
  while(p.forge[1]<14){
    assert.ok(++attempts<=29);
    if(advanceForge(p))continue;
    assert.ok(enhance(p,1));
  }
  assert.ok(p.forgeBreaks>=2);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'체력 수련 Lv.44');
  assert.equal(tip(p,'character','','0',mode),'[data-menu="train:1"]');
  while(p.training[1]<44)assert.ok(train(p,1));
  assert.ok(claim(p,'main',0));
  assert.deepEqual(p.activities.journey,gate);
  assert.equal(mainJob(p).name,'7-5 돌파');
  assert.equal(claim(p,'main',0),false);
});

test('7-5 caps targets at attainable ranks without trapping a returning player',()=>{
  const p=seventhGate(65);
  p.ore=4*forgeFee(p,1);p.coins=fee(p,1);
  migrateOrders(p);
  assert.equal(mainJob(p).goal,8);
  while(p.forge[1]<8)assert.ok(enhance(p,1));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'체력 수련 Lv.30');
  assert.ok(train(p,1));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'7-5 돌파');
  const done=seventhGate(65);
  done.forge[1]=14;done.training[1]=45;
  migrateOrders(done);
  assert.equal(mainJob(done).event,'stage');
});

function beforeSeventhBoss(){
  const p=seventhGate(70);
  p.level=72;p.growthBreaks=1;p.growth=[14,10,10,10,10,10];
  p.activities.journey.stones=1500;
  return p;
}

test('7-10 spends existing XP and guides attack then critical damage with the right growth buttons',()=>{
  const p=beforeSeventhBoss(),a=p.activities,mode={requested:true};
  const {coins,stones}=p,training=[...p.training],cursor=a.journey.cursor;
  migrateOrders(p);
  assert.equal(mainJob(p).name,'캐릭터 Lv.80');
  assert.match(guideCopy(p,mainJob(p),'levelUp')[1],/힘과 내력/);
  while(p.level<80)assert.ok(levelUp(p));
  assert.ok(claim(p,'main',0));
  assert.equal(spare(p),15);
  for(const [id,name,count,goal] of [[0,'공격력 성장',4,10],[2,'치명타 피해 성장',0,9]]){
    const j=mainJob(p);
    assert.deepEqual([j.name,j.attribute,j.count,j.goal],[name,id,count,goal]);
    assert.equal(j.route,'points');
    assert.equal(tip(p,'character','','0',mode),'[data-menu="char:1"]');
    assert.equal(tip(p,'character','','1',mode),'[data-menu="point:'+id+'"]');
    assert.match(guideCopy(p,j,'point:'+id)[1],id===0?/보너스 \+42% → \+60%/:/보너스 \+50% → \+95%/);
    for(let n=count;n<goal;n++){
      assert.equal(claim(p,'main',0),false);
      assert.equal(investGrowth(p,id),1);
      migrateOrders(p);
      assert.equal(mainJob(p).count,n+1);
    }
    assert.equal(claim(p,'main',0).attribute,id);
  }
  assert.equal(spare(p),0);
  assert.deepEqual(p.growth,[20,10,19,10,10,10]);
  assert.deepEqual(p.training,training);
  assert.equal(p.coins,coins);
  assert.equal(p.stones,stones+1500);
  assert.equal(mainJob(p).name,'7-10 돌파');
  assert.equal(a.journey.cursor,cursor);
  assert.equal(claim(p,'main',0),false);
  p.step++;
  assert.equal(claim(p,'main',0).stones,1500);
  assert.notEqual(mainJob(p).name,'7-10 돌파');
});

test('7-10 honours prior spending, counts only the targeted stat, and never requires a reset',()=>{
  const p=beforeSeventhBoss();
  p.level=80;p.growth=[20,12,14,10,10,10];p.coins=0;
  migrateOrders(p);
  const j=mainJob(p);
  assert.deepEqual([j.name,j.count,j.goal],['치명타 피해 성장',4,7]);
  assert.equal(tip(p,'character','','1',{requested:true}),'[data-menu="point:2"]');
  assert.equal(investGrowth(p,3),1);
  assert.equal(mainJob(p).count,4);
  assert.equal(investGrowth(p,2,true),2);
  assert.equal(mainJob(p).name,'7-10 돌파');
  assert.equal(claim(p,'main',0),false);
  coachGate(p);
  assert.ok(mainJob(p).coach);
  const done=beforeSeventhBoss();
  done.level=82;done.growth=[20,10,19,10,10,10];
  migrateOrders(done);
  assert.equal(mainJob(done).name,'7-10 돌파');
  assert.equal(done.activities.practice,undefined);
});

test('7-10 can finish a prior growth band and resume an existing gate without replaying paid growth',()=>{
  const p=beforeSeventhBoss();
  p.level=80;p.growthBreaks=0;p.growth=[10,10,10,10,10,9];
  migrateOrders(p);
  assert.equal(mainJob(p).goal,60);
  assert.ok(investGrowth(p,5));
  assert.ok(claim(p,'main',0));
  assert.equal(tip(p,'character','','1',{requested:true}),'[data-menu="advanceGrowth"]');
  assert.ok(advanceGrowth(p));
  assert.equal(mainJob(p).attribute,0);
  assert.equal(investGrowth(p,0,true),10);
  assert.ok(claim(p,'main',0));
  assert.equal(investGrowth(p,2,true),9);
  assert.ok(claim(p,'main',0));
  refundGrowth(p);
  migrateOrders(p);
  assert.equal(mainJob(p).name,'7-10 돌파');
  const advanced=beforeSeventhBoss();
  migrateOrders(advanced);
  advanced.step++;
  assert.equal(claim(advanced,'main',0).event,'stage');
  assert.equal(advanced.activities.practice,undefined);
});

function beforeEighthBoss(){
  const p=atGate(80);
  Object.assign(p,{level:92,xp:7465034,growthBreaks:1,growth:[20,20,20,11,10,10]});
  p.activities.best.xp=14;p.activities.seals=5;
  return p;
}

test('8-10 guides Lv.101 then the nine remaining points of critical chance before the boss',()=>{
  const p=beforeEighthBoss(),mode={requested:true};
  const {coins,stones}=p,training=[...p.training],gate=structuredClone(p.activities.journey);
  migrateOrders(p);
  const level=mainJob(p);
  assert.equal(level.name,'캐릭터 Lv.101');
  assert.match(guideCopy(p,level,'levelUp')[0],/8-10.*Lv\.101/);
  assert.equal(claim(p,'main',0),false);
  while(p.level<101)assert.ok(levelUp(p));
  assert.ok(claim(p,'main',0));
  assert.equal(spare(p),9);
  const j=mainJob(p);
  assert.deepEqual([j.name,j.attribute,j.count,j.goal],['치명타 확률 성장',3,1,10]);
  assert.equal(tip(p,'character','','0',mode),'[data-menu="char:1"]');
  assert.match(guideCopy(p,j,'char:1')[1],/감각.*\n8-10/);
  assert.equal(tip(p,'character','','1',mode),'[data-menu="point:3"]');
  assert.match(guideCopy(p,j,'point:3')[1],/\+11%p → \+20%p/);
  for(let n=1;n<10;n++){
    assert.equal(claim(p,'main',0),false);
    assert.equal(investGrowth(p,3),1);
    migrateOrders(p);
    assert.equal(mainJob(p).count,n+1);
  }
  assert.equal(claim(p,'main',0).attribute,3);
  assert.equal(spare(p),0);
  assert.deepEqual(p.growth,[20,20,20,20,10,10]);
  assert.deepEqual(p.training,training);
  assert.equal(p.coins,coins);
  assert.equal(p.stones,stones+1000);
  assert.equal(mainJob(p).name,'8-10 돌파');
  assert.equal(p.activities.journey.cursor,gate.cursor);
  assert.equal(claim(p,'main',0),false);
  p.step++;
  assert.equal(claim(p,'main',0).stones,gate.stones);
});

test('8-10 keeps tower and seal prerequisites and respects previous critical chance investment',()=>{
  const p=beforeEighthBoss();
  p.activities.best.xp=13;p.activities.seals=4;
  migrateOrders(p);
  assert.equal(mainJob(p).name,'연무탑 14층');
  p.activities.best.xp=14;
  assert.ok(claim(p,'main',0));
  assert.equal(campaignGate(p).need,4);
  assert.equal(mainJob(p).goal,101);
  const partial=beforeEighthBoss();
  partial.level=101;partial.growth=[20,20,20,15,13,10];
  migrateOrders(partial);
  const j=mainJob(partial);
  assert.deepEqual([j.attribute,j.count,j.goal],[3,5,7]);
  assert.equal(investGrowth(partial,3,true),2);
  assert.ok(claim(partial,'main',0));
  refundGrowth(partial);
  migrateOrders(partial);
  assert.equal(mainJob(partial).name,'8-10 돌파');
  const done=beforeEighthBoss();
  done.level=103;done.growth[3]=20;
  migrateOrders(done);
  assert.equal(mainJob(done).name,'8-10 돌파');
});

function beforeNinthBoss(){
  const p=atGate(90);
  Object.assign(p,{level:113,xp:32000000,coins:0,ore:9000,growthBreaks:1,
    growth:[20,20,20,20,20,12],forge:[18,16,11,14,0,0],forgeBreaks:2});
  p.activities.best.xp=16;p.activities.seals=6;
  return p;
}

test('9-10 requires an actual third growth stage before investing seven points in critical chance',()=>{
  const p=beforeNinthBoss(),mode={requested:true},stones=p.stones;
  migrateOrders(p);
  assert.equal(mainJob(p).name,'캐릭터 Lv.128');
  assert.match(guideCopy(p,mainJob(p),'levelUp')[0],/9-10.*Lv\.128/);
  while(p.level<128)assert.ok(levelUp(p));
  assert.ok(claim(p,'main',0));
  assert.equal(spare(p),15);
  const promote=mainJob(p);
  assert.deepEqual([promote.name,promote.count,promote.goal],['성장 3단계 승급',2,3]);
  assert.match(guideCopy(p,promote,'point:5')[1],/8점/);
  assert.equal(investGrowth(p,5,true),8);
  migrateOrders(p);
  assert.equal(claim(p,'main',0),false);
  assert.equal(tip(p,'character','','1',mode),'[data-menu="advanceGrowth"]');
  assert.ok(advanceGrowth(p));
  assert.ok(claim(p,'main',0));
  const j=mainJob(p);
  assert.deepEqual([j.name,j.attribute,j.count,j.goal],['치명타 확률 성장',3,0,7]);
  assert.equal(tip(p,'character','','1',mode),'[data-menu="point:3"]');
  assert.match(guideCopy(p,j,'char:1')[1],/9-10/);
  assert.match(guideCopy(p,j,'point:3')[1],/\+20%p → \+27%p/);
  for(let i=1;i<=7;i++){
    assert.equal(claim(p,'main',0),false);
    assert.ok(investGrowth(p,3));
    migrateOrders(p);
    assert.equal(mainJob(p).count,i);
  }
  assert.ok(claim(p,'main',0));
  assert.equal(p.stones,stones+1500);
  assert.equal(spare(p),0);
  assert.equal(p.coins,0);
  assert.equal(mainJob(p).name,'반지 강화 +18');
});

test('9-10 guides equipped weapon families, forge breakthrough and ring without repeating the gate reward',()=>{
  for(const [item,slot] of [[0,0],[6,4],[12,5]]){
    const p=beforeNinthBoss(),gate={...p.activities.journey},mode={requested:true};
    p.level=128;p.growthBreaks=2;p.growth=[20,20,20,27,20,20];p.wear[0]=item;
    p.forge[0]=0;p.forge[slot]=18;
    migrateOrders(p);
    for(const [id,target] of [[3,18],[2,18],[1,18],[slot,22],[3,22]]){
      const j=mainJob(p);
      assert.deepEqual([j.event,j.slot,j.goal],['forge',id,target]);
      assert.equal(tip(p,'gear','','0',mode),'[data-menu="forge:'+id+'"]');
      if(id===slot){
        assert.equal(tip(p,'gear','forge','0',mode),'[data-menu="breakForge"]');
        assert.equal(claim(p,'main',0),false);
        assert.ok(advanceForge(p));
      }
      assert.equal(tip(p,'gear','forge','0',mode),'[data-menu="strike"]');
      assert.doesNotMatch(guideCopy(p,j,'strike')[1],/7-5/);
      while(p.forge[id]<target){
        assert.equal(claim(p,'main',0),false);
        assert.ok(enhance(p,id));
      }
      assert.ok(claim(p,'main',0));
    }
    assert.equal(p.forgeBreaks,3);
    assert.equal(p.forge[slot],22);
    if(slot!==0)assert.equal(p.forge[0],0);
    assert.equal(mainJob(p).name,'9-10 돌파');
    assert.equal(claim(p,'main',0),false);
    p.step++;
    assert.equal(claim(p,'main',0).stones,gate.stones);
    assert.notEqual(mainJob(p).name,'9-10 돌파');
  }
});

test('9-10 counts partial growth, preserves paid steps, and skips unaffordable or completed upgrades',()=>{
  const p=beforeNinthBoss();
  p.level=128;p.ore=0;p.growthBreaks=2;p.growth=[21,20,20,24,20,20];
  migrateOrders(p);
  const j=mainJob(p);
  assert.deepEqual([j.name,j.count,j.goal],['치명타 확률 성장',4,6]);
  assert.equal(investGrowth(p,3,true),2);
  assert.ok(claim(p,'main',0));
  refundGrowth(p);
  migrateOrders(p);
  assert.equal(mainJob(p).name,'9-10 돌파');
  const q=beforeNinthBoss();
  q.level=131;q.growthBreaks=2;q.growth=[20,20,20,27,20,20];
  q.forgeBreaks=3;q.forge=[18,18,18,22,20,0];
  migrateOrders(q);
  assert.equal(mainJob(q).name,'검 강화 +22');
  q.wear[0]=6;
  assert.deepEqual([mainJob(q).slot,mainJob(q).count,mainJob(q).goal],[4,20,22]);
  while(q.forge[4]<22)assert.ok(enhance(q,4));
  assert.ok(claim(q,'main',0));
  assert.equal(mainJob(q).name,'9-10 돌파');
});

function beforeTower18(){
  const p=atGate(91);
  Object.assign(p,{level:131,xp:14000000,coins:250000,growthBreaks:2,growth:[23,20,20,27,20,20]});
  p.training[3]=19;
  p.activities.best.xp=16;
  p.activities.seals=6;
  return p;
}

test('17th floor leads through Lv.133, two points of 감각 and critical drills before the 18th counter',()=>{
  const p=beforeTower18(),a=p.activities,mode={requested:true};
  a.seals=4;
  migrateOrders(p);
  assert.equal(mainJob(p).goal,17);
  assert.equal(resultOrder(p,'xp'),null);
  assert.ok(complete(p,'xp',17));
  assert.match(orderButton(resultOrder(p,'xp')),/18층 준비/);
  assert.ok(claim(p,'main',0));
  assert.equal(resultOrder(p,'xp'),null);
  assert.equal(mainJob(p).goal,133);
  assert.match(guideCopy(p,mainJob(p),'levelUp')[0],/18층.*133/);
  for(let i=0;i<2;i++)assert.ok(levelUp(p));
  assert.ok(claim(p,'main',0));
  let j=mainJob(p);
  assert.deepEqual([j.attribute,j.count,j.goal],[3,7,9]);
  assert.match(guideCopy(p,j,'char:1')[1],/감각.*\n18층/);
  assert.equal(tip(p,'character','','1',mode),'[data-menu="point:3"]');
  assert.equal(investGrowth(p,3,true),2);
  assert.ok(claim(p,'main',0));
  j=mainJob(p);
  assert.deepEqual([j.event,j.slot,j.count,j.goal],['train',3,19,21]);
  assert.equal(tip(p,'character','','0',mode),'[data-menu="train:3"]');
  assert.match(guideCopy(p,j,'train:3')[0],/치명타 확률.*21/);
  assert.ok(train(p,3));
  assert.equal(claim(p,'main',0),false);
  assert.ok(train(p,3));
  assert.ok(claim(p,'main',0));
  j=mainJob(p);
  assert.deepEqual([j.event,j.goal,j.count],['xp',18,17]);
  assert.match(guideCopy(p,j,'trial:xp')[1],/지금.*\n.*돌아올/);
  assert.ok(complete(p,'xp',18));
  migrateOrders(p);
  assert.equal(mainJob(p).count,18);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).event,'seal');
  assert.equal(a.journey.goal,91);
});

test('existing 18th floor orders get missing lessons once, preserving higher stats and a completed reward',()=>{
  const p=beforeTower18(),a=p.activities;
  a.practice={event:'xp',goal:18,practice:true,stones:500};
  a.best.xp=17;
  migrateOrders(p);
  assert.equal(mainJob(p).goal,133);
  p.level=135;
  p.growth[3]=29;
  p.training[3]=23;
  assert.ok(claim(p,'main',0));
  migrateOrders(p);
  assert.equal(mainJob(p).goal,18);
  a.best.xp=18;
  a.seals=7;
  migrateOrders(p);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'10-1 돌파');
  assert.equal(claim(p,'main',0),false);
});

test('pass assistance never hijacks a required tower fight or consumes a main reward',()=>{
  for(const gate of [80,91]){
    const p=gate===80?atGate(gate):beforeTower18(),a=resetPeriods(p);
    a.best.xp=gate===80?16:17;
    a.seals=0;a.citadel=1;
    if(gate===80)a.coach={goal:gate,used:['forge']};
    else {
      p.level=133;p.growth[3]=29;p.training[3]=21;
      migrateOrders(p);
      assert.equal(mainJob(p).event,'xp');
      a.daily.entered={xp:true};
    }
    const before=structuredClone(a.journey),original=a.practice,keys=a.keys.xp,n=a.index,st=p.stones;
    const j=mainJob(p);
    if(gate===91){
      assert.equal(j.event,'xp');
      assert.equal(j.goal,18);
      assert.ok(!j.dailyReminder);
      assert.deepEqual(a.journey,before);
      assert.equal(a.keys.xp,keys);
      continue;
    }
    assert.equal(j.kind,'citadel');
    assert.equal(j.shortage,4);
    assert.equal(claim(p,'main',0),false);
    assert.equal(p.stones,st);
    assert.equal(a.keys.xp,keys);
    assert.ok(complete(p,'xp',a.best.xp,true));
    record(p,'kill',100);
    claimAll(p);
    assert.equal(a.seals,20);
    assert.equal(a.keys.xp,keys-1);
    assert.equal(mainJob(p).event,gate===80?'stage':'xp');
    assert.equal(a.index,n);
    assert.deepEqual(a.journey,before);
    assert.deepEqual(a.practice,original);
    claimAll(p);
    assert.equal(a.seals,20);
  }
});

function towerLoadout(){
  const p=beforeTower18(),a=p.activities;
  p.level=133;p.growth[3]=29;p.training[3]=21;
  a.best.xp=17;a.seals=7;
  p.decks[0]=[22,20,24,52,0,26,11,32];
  for(const id of [...p.decks[0],30,38])p.owned[id]=6;
  p.linkedArts[0]=[22,24];
  migrateOrders(p);
  return p;
}

test('losing floor 18 offers one single-target swap, keeping both pairs, the original reward and the retry',()=>{
  const p=towerLoadout(),a=p.activities,mode={requested:true};
  const before=structuredClone(p.decks),stones=p.stones,loss=dungeon('xp',18);
  assert.equal(mainJob(p).goal,18);
  for(const d of [dungeon('xp',17),dungeon('gold',18),dungeon('xp',19)])coachTower(p,d);
  assert.equal(mainJob(p).event,'xp');
  coachTower(p,loss);
  const j=mainJob(p);
  assert.deepEqual(p.decks,before);
  assert.deepEqual([j.towerSwap,j.art,j.replace,j.count],[true,30,4,0]);
  assert.equal(lossChoices(p,{kind:'xp',reason:'시간 초과'})[0][0],'coach');
  assert.equal(tip(p,'book','art','0',mode),'[data-menu="equip:30"]');
  assert.equal(tip(p,'book','place','0',mode),'[data-menu="put:30:4"]');
  assert.match(guideCopy(p,j,'put:30:4')[0],/태극검법.*어검술/);
  assert.equal(claim(p,'main',0),false);
  assert.ok(put(p,j.art,j.replace));
  migrateOrders(p);
  assert.deepEqual(activePairs(p).map(q=>q.id),[22,24]);
  assert.deepEqual(activeDeck(p),[22,20,24,52,30,26,11,32]);
  assert.equal(tip(p,'book','','0',mode),'#settle');
  assert.ok(claim(p,'main',0));
  assert.equal(p.stones,stones+500);
  coachTower(p,loss);
  migrateOrders(p);
  assert.equal(mainJob(p).name,'연무탑 18층');
  assert.equal(claim(p,'main',0),false);
  assert.ok(complete(p,'xp',18));
  assert.ok(resultOrder(p,'xp'));
  assert.ok(claim(p,'main',0));
  assert.equal(p.stones,stones+1000);
  assert.equal(mainJob(p).name,'10-1 돌파');
});

test('floor 18 uses the actual tower preset, chooses learned arts and skips unsafe replacements',()=>{
  const p=towerLoadout(),d=dungeon('xp',18),mode={requested:true};
  p.preset=1;p.routes.xp=0;p.autoArts[30]=false;
  const backup=structuredClone(p.decks[1]);
  coachTower(p,d);
  const j=mainJob(p);
  assert.deepEqual([j.art,j.replace,j.preset],[38,4,0]);
  assert.equal(tip(p,'book','','0',mode),'[data-menu="preset:0"]');
  assert.ok(put(p,j.art,3));
  assert.equal(claim(p,'main',0),false);
  p.decks[1]=backup;
  p.preset=0;
  assert.equal(tip(p,'book','','0',mode),'[data-menu="detail:38"]');
  assert.ok(put(p,j.art,j.replace));
  assert.ok(claim(p,'main',0));
  assert.deepEqual(p.decks[1],backup);
  const empty=towerLoadout();
  empty.decks[0][7]=null;
  empty.owned[30]=0;
  coachTower(empty,d);
  assert.deepEqual([mainJob(empty).replace,mainJob(empty).art],[7,38]);
  const paired=towerLoadout();
  paired.decks[0]=[22,20,24,52,26,43,27,28];
  paired.linkedArts[0]=[22,24,26,27];
  for(const id of paired.decks[0])paired.owned[id]=10;
  assert.equal(activePairs(paired).length,4);
  coachTower(paired,d);
  assert.equal(mainJob(paired).event,'xp');
  const none=towerLoadout();
  none.owned[30]=none.owned[38]=none.owned[14]=0;
  coachTower(none,d);
  assert.equal(mainJob(none).event,'xp');
});

test('loading a tower defeat never replaces the challenge with another order',()=>{
  const p=towerLoadout();
  const challenge=mainJob(p);
  p.battleLog=[{route:'xp',won:false}];
  migrateOrders(p);
  assert.deepEqual(mainJob(p),challenge);
  assert.equal(challenge.event,'xp');
  assert.equal(challenge.goal,18);
  assert.ok(!p.activities.practice.retry);
  assert.ok(complete(p,'xp',18));
  migrateOrders(p);
  assert.equal(mainJob(p).event,'xp');
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'10-1 돌파');
});

test('19th floor precedes the last boss without adding a permanent gate, repeating the floor or charging keys',()=>{
  const p=atGate(100),a=p.activities,j=structuredClone(a.journey);
  a.best.xp=18;a.seals=7;
  p.level=166;p.growthBreaks=2;p.growth=[30,22,30,30,20,20];
  p.owned[26]=p.owned[30]=1;p.decks[0]=[26,30,14,15,21,null,null,null];
  migrateOrders(p);
  assert.equal(campaignGate(p).locked,false);
  const floor=mainJob(p),keys=a.keys.xp;
  assert.deepEqual([floor.event,floor.goal,floor.count],['xp',19,18]);
  assert.match(guideCopy(p,floor,'trial:xp')[0],/10-10.*19층/);
  assert.equal(tip(p,'dungeons','','0',{requested:true}),'[data-do="trial:xp"]');
  assert.equal(claim(p,'main',0),false);
  coachTower(p,dungeon('xp',19));
  assert.equal(resultOrder(p,'xp'),null);
  const xp=p.xp;
  assert.ok(complete(p,'xp',19));
  migrateOrders(p);
  assert.equal(p.xp,xp+dungeon('xp',19).first);
  assert.equal(a.keys.xp,keys);
  assert.match(orderButton(resultOrder(p,'xp')),/받고 10-10 준비/);
  assert.ok(claim(p,'main',0));
  migrateOrders(p);
  assert.equal(mainJob(p).name,'10-10 돌파');
  assert.deepEqual(a.journey,j);
  assert.equal(claim(p,'main',0),false);
  assert.equal(resultOrder(p,'xp'),null);
  const earlier=atGate(99);
  earlier.activities.best.xp=18;earlier.activities.seals=7;
  migrateOrders(earlier);
  assert.equal(mainJob(earlier).name,'10-9 돌파');
});

function beforeTower19(){
  const p=atGate(100),a=p.activities;
  Object.assign(p,{level:142,xp:139458007,growthBreaks:2,growth:[30,22,20,29,20,20]});
  a.seals=7;a.best.xp=18;
  p.decks[0]=[22,20,24,52,0,26,11,32];
  for(const id of [...p.decks[0],30,38])p.owned[id]=6;
  p.linkedArts[0]=[22,24];
  p.wear=[0,22,20,21];p.forge=[22,19,18,22,0,1];
  for(const [s,id] of p.wear.entries())p.bag[s][id]=1;
  p.bag[0][20]=2;
  return p;
}

test('old 19th-floor saves spend existing XP, cap both stats, compare the bag and guide a boss art before the counter',()=>{
  const p=beforeTower19(),a=p.activities,mode={requested:true};
  const coins=p.coins,stones=p.stones,keys=a.keys.xp;
  a.practice={event:'xp',goal:19,practice:true,stones:500};
  migrateOrders(p);
  assert.equal(mainJob(p).goal,160);
  assert.match(guideCopy(p,mainJob(p),'levelUp')[0],/19층.*160/);
  while(p.level<160)assert.ok(levelUp(p));
  assert.ok(claim(p,'main',0));
  for(const [attribute,remaining,name] of [[3,1,'감각'],[2,10,'내력']]){
    const j=mainJob(p);
    assert.deepEqual([j.name,j.attribute,j.goal-j.count,j.growthStage],[name+' 성장',attribute,remaining,3]);
    assert.equal(tip(p,'character','','1',mode),'[data-menu="point:'+attribute+'"]');
    assert.match(guideCopy(p,j,'char:1')[0],/19층/);
    assert.equal(investGrowth(p,attribute,true),remaining);
    migrateOrders(p);
    assert.ok(claim(p,'main',0));
  }
  assert.deepEqual(p.growth,[30,22,30,30,20,20]);
  const job=mainJob(p),old=stats(p).strength;
  assert.equal(job.name,'청학검 장착');
  assert.equal(tip(p,'gear','towerWeapon','0',mode),'[data-menu="useTowerWeapon:20"]');
  assert.ok(!claim(p,'main',0));
  assert.ok(equipTowerWeapon(p,job));
  assert.ok(stats(p).strength>old);
  assert.equal(p.wear[0],20);
  assert.ok(!equipTowerWeapon(p,job));
  assert.ok(claim(p,'main',0));
  const swap=mainJob(p);
  assert.deepEqual([swap.towerFloor,swap.art,swap.replace],[19,30,4]);
  assert.match(guideCopy(p,swap,'equip:30')[0],/19층/);
  assert.equal(tip(p,'book','place','0',mode),'[data-menu="put:30:4"]');
  assert.ok(put(p,swap.art,swap.replace));
  assert.deepEqual(activePairs(p).map(q=>q.id),[22,24]);
  migrateOrders(p);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'연무탑 19층');
  const copy=guideCopy(p,mainJob(p),'trial:xp');
  assert.match(copy[1],/곧!.*지금!.*\n.*돌아올/);
  assert.match(copy[2],/2\.25초.*135%/);
  assert.deepEqual([p.coins,p.stones,a.keys.xp],[coins,stones+2500,keys]);
  assert.ok(complete(p,'xp',19));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'캐릭터 Lv.166');
});

function readyFor19(){
  const p=beforeTower19();
  p.level=160;p.growth[2]=30;p.growth[3]=30;
  p.decks[0][4]=30;
  return p;
}

test('tower gear is equipped only in the requested preset and cannot consume or overwrite another preset',()=>{
  const p=readyFor19();
  p.routes.xp=2;p.decks[2]=p.decks[0].slice();p.linkedArts[2]=[22,24];
  p.presetGear[2]=p.wear.slice();p.presetGear[1]=p.wear.slice();
  const original=structuredClone(p.wear),bag=structuredClone(p.bag);
  migrateOrders(p);
  const j=mainJob(p);
  assert.deepEqual([j.fixed,j.preset,j.weapon],[true,2,20]);
  assert.ok(equip(p,0,20));
  assert.equal(claim(p,'main',0),false);
  assert.ok(equip(p,0,0));
  assert.ok(equipTowerWeapon(p,j));
  assert.deepEqual(p.presetGear[2],[20,22,20,21]);
  assert.deepEqual(p.wear,original);
  assert.equal(p.preset,0);
  assert.deepEqual(p.presetGear[1],original);
  assert.deepEqual(p.bag,bag);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'연무탑 19층');
});

test('the tower skips unsuitable or unavailable replacements and accepts a floor cleared manually',()=>{
  for(const mutate of [
    p=>{p.wear=[0,0,0,0]},
    p=>{p.bag[0][20]=0;p.bag[0][7]=1},
    p=>{assert.ok(equip(p,0,20))},
    p=>{p.bag[0][20]=0;p.autoArts[30]=false;p.decks[0][4]=0}
  ]){
    const p=readyFor19();mutate(p);migrateOrders(p);
    assert.equal(mainJob(p).name,'연무탑 19층');
  }
  const p=readyFor19();
  migrateOrders(p);
  const j=mainJob(p);
  p.bag[0][20]=0;
  assert.equal(equipTowerWeapon(p,j),false);
  assert.equal(mainJob(p).name,'연무탑 19층');
  const q=readyFor19();
  migrateOrders(q);
  assert.equal(mainJob(q).event,'towerWeapon');
  assert.ok(complete(q,'xp',19));
  assert.equal(resultOrder(q,'xp').goal,19);
  assert.ok(claim(q,'main',0));
  assert.equal(mainJob(q).name,'캐릭터 Lv.166');
  const r=beforeTower19();
  r.level=166;
  r.activities.best.xp=19;
  migrateOrders(r);
  assert.equal(mainJob(r).name,'설화검우 조합');
  assert.equal(campaignGate(r).locked,false);
});

test('a repeated defeat earlier in chapter ten can also lead to the 19th-floor preparation',()=>{
  const p=beforeTower19(),a=p.activities;
  p.step=94;a.journey.goal=95;
  a.coach={goal:95,used:['forge','attack','draw','health']};
  coachGate(p);
  assert.equal(mainJob(p).goal,160);
  assert.ok(mainJob(p).earlyTower);
  assert.doesNotMatch(orderButton({event:'xp',goal:19,earlyTower:true}),/10-10/);
});

test('an early floor 19 detour can only spend current XP, then releases the original gate',()=>{
  const p=beforeTower19(),a=p.activities;
  p.step=94;a.journey.goal=95;
  a.coach={goal:95,used:['forge','attack','draw','health']};
  const cost=levelXP(p)+levelXP({level:p.level+1});
  p.xp=cost;
  coachGate(p);
  const j=mainJob(p);
  assert.equal(j.goal,144);
  assert.equal(j.earlyTower,true);
  assert.match(guideCopy(p,j,'levelUp')[0],/10-5.*144/);
  assert.ok(levelUp(p));
  migrateOrders(p);
  assert.equal(mainJob(p).goal,144);
  assert.ok(levelUp(p));
  assert.equal(p.xp,0);
  assert.equal(claim(p,'main',0).event,'level');
  assert.equal(mainJob(p).name,'10-5 돌파');
  p.xp=levelXP(p);
  coachGate(p);
  assert.equal(mainJob(p).name,'10-5 돌파');
  assert.equal(claim(p,'main',0),false);
  p.xp=140000000;
  coachGate(p);
  assert.equal(mainJob(p).goal,160);
  assert.equal(a.best.xp,18);
});

test('existing early 19th-floor prompts leave a playable gate if the player has no more XP',()=>{
  const p=beforeTower19(),a=p.activities;
  p.step=94;a.journey.goal=95;p.xp=levelXP(p)-1;
  a.practice={event:'level',goal:160,towerFloor:19,earlyTower:true,practice:true,stones:500};
  const stones=p.stones;
  migrateOrders(p);
  assert.equal(mainJob(p).name,'10-5 돌파');
  assert.equal(p.stones,stones);
  p.step=99;a.journey.goal=100;
  migrateOrders(p);
  assert.equal(mainJob(p).goal,160);
  assert.equal(mainJob(p).earlyTower,false);
});

test('clearing 19 during a level order or spending points elsewhere leaves a payable floor without a reset',()=>{
  const p=beforeTower19();
  migrateOrders(p);
  const stones=p.stones;
  assert.equal(mainJob(p).goal,160);
  assert.ok(complete(p,'xp',19));
  assert.equal(resultOrder(p,'xp').goal,19);
  assert.equal(claim(p,'main',0).event,'xp');
  assert.equal(p.stones,stones+500);
  assert.equal(mainJob(p).name,'캐릭터 Lv.166');
  const q=beforeTower19();
  q.level=160;
  migrateOrders(q);
  assert.equal(mainJob(q).attribute,3);
  for(const i of [1,5])investGrowth(q,i,true);
  assert.equal(spare(q),0);
  assert.equal(mainJob(q).name,'연무탑 19층');
  assert.equal(claim(q,'main',0),false);
  assert.ok(complete(q,'xp',19));
  assert.equal(claim(q,'main',0).event,'xp');
  assert.equal(q.growth[3],29);
});

test('a better draw while the comparison is open refreshes the target without equipping it silently',()=>{
  const p=readyFor19();
  migrateOrders(p);
  const j=mainJob(p);
  p.bag[0][21]=1;
  assert.equal(equipTowerWeapon(p,j),false);
  assert.equal(p.wear[0],0);
  assert.equal(mainJob(p).weapon,21);
  assert.ok(equipTowerWeapon(p,mainJob(p)));
  assert.equal(p.wear[0],21);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).goal,19);
});

function afterFloor19(){
  const p=readyFor19();
  p.activities.best.xp=19;
  p.forgeBreaks=3;p.ore=10000;
  p.training[2]=21;p.coins=228531;
  return p;
}

test('floor 19 leads to jade +22 and Lv.166 while keeping 10-10, its payout and the manual choice to challenge',()=>{
  const p=afterFloor19(),a=p.activities,stage=structuredClone(a.journey),mode={requested:true};
  a.best.xp=18;p.forgeBreaks=2;
  migrateOrders(p);
  assert.ok(complete(p,'xp',19));
  assert.ok(claim(p,'main',0));
  const xp=p.xp,stones=p.stones,ore=p.ore;
  migrateOrders(p);
  const jade=mainJob(p);
  assert.deepEqual([jade.event,jade.slot,jade.goal,jade.count,jade.finalBoss],['forge',2,22,18,true]);
  assert.equal(campaignGate(p).locked,false);
  assert.equal(tip(p,'gear','forge','0',mode),'[data-menu="breakForge"]');
  assert.equal(claim(p,'main',0),false);
  assert.ok(advanceForge(p));
  assert.equal(tip(p,'gear','forge','0',mode),'[data-menu="strike"]');
  assert.match(guideCopy(p,jade,'strike')[0],/10-10.*옥패.*22/);
  assert.deepEqual([p.ore,p.xp,p.level],[ore,xp,160]);
  for(let i=0;i<16&&p.forge[2]<22;i++)assert.ok(enhance(p,2));
  assert.equal(mainJob(p).count,22);
  assert.equal(claim(p,'main',0).event,'forge');
  migrateOrders(p);
  assert.equal(mainJob(p).name,'캐릭터 Lv.166');
  assert.match(guideCopy(p,mainJob(p),'levelUp')[0],/10-10.*166/);
  assert.equal(tip(p,'character','','0',mode),'[data-menu="levelUp"]');
  for(let i=0;i<6;i++)assert.ok(levelUp(p));
  assert.equal(claim(p,'main',0).event,'level');
  migrateOrders(p);
  assert.equal(p.stones,stones+1000);
  const j=mainJob(p);
  assert.equal(j.name,'설화검우 조합');
  assert.equal(tip(p,'book','bossPair','0',mode),'[data-menu="useBossPlan:'+j.n+'"]');
  assert.equal(claim(p,'main',0),false);
  assert.ok(changePair(p,pairs.find(q=>q.id===30),true,[],()=>true));
  assert.equal(claim(p,'main',0).event,'bossPair');
  assert.equal(mainJob(p).name,'10-10 돌파');
  assert.deepEqual(a.journey,{...stage,bossPairDone:true});
  assert.equal(claim(p,'main',0),false);
});

test('only obsolete, unearned floor 20 coaching is retired on load',()=>{
  for(const best of [19,20]){
    const p=afterFloor19(),a=p.activities;
    a.best.xp=best;
    a.coach={goal:100,used:['attack'],task:{coach:true,event:'xp',goal:20,stones:500,gold:500,xp:0}};
    migrateOrders(p);migrateOrders(p);
    if(best===20){
      const stones=p.stones;
      assert.equal(claim(p,'main',0).event,'xp');
      assert.equal(p.stones,stones+500);
    }
    assert.equal(mainJob(p).name,'옥패 강화 +22');
    assert.equal(claim(p,'main',0),false);
    assert.equal(a.best.xp,best);
  }
});

test('10-10 coaching uses crit damage for timeouts, HP for deaths and stops before extra tower floors',()=>{
  const p=afterFloor19();
  p.activities.journey.bossPairDone=true;
  const stage=structuredClone(p.activities.journey);
  p.level=166;p.forge[2]=22;
  migrateOrders(p);
  for(const [reason,slot,steps] of [['시간 초과',2,3],['시간 초과',2,2],['체력 소진',1,3]]){
    const from=p.training[slot],before=p.coins;
    coachGate(p,reason);coachGate(p,reason);migrateOrders(p);
    const j=mainJob(p);
    assert.deepEqual([j.event,j.slot,j.goal,j.count,j.coach],['train',slot,from+steps,from,true]);
    assert.equal(lossChoices(p,{kind:'gate',reason,boss:true})[0][0],'coach');
    assert.equal(tip(p,'character','','0',{requested:true}),'[data-menu="train:'+slot+'"]');
    assert.match(guideCopy(p,j,'train:'+slot)[0],slot===2?/치명타 피해/:/체력/);
    assert.equal(claim(p,'main',0),false);
    for(let i=0;i<steps;i++)assert.ok(train(p,slot));
    if(from===21)assert.equal(before-p.coins,20522);
    assert.equal(claim(p,'main',0).event,'train');
    assert.deepEqual(p.activities.journey,stage);
    assert.equal(mainJob(p).name,'10-10 돌파');
  }
  coachGate(p,'시간 초과');
  assert.equal(mainJob(p).name,'10-10 돌파');
  assert.equal(p.activities.best.xp,19);
});

test('a short wallet never creates an unaffordable 10-10 training order or sends the player up to 20',()=>{
  const p=afterFloor19();
  p.level=166;p.ore=0;p.coins=0;
  p.autoArts[30]=false;
  migrateOrders(p);coachGate(p,'시간 초과');
  assert.equal(mainJob(p).name,'10-10 돌파');
  p.coins=fee(p,2);
  coachGate(p,'시간 초과');
  assert.equal(mainJob(p).goal,22);
  assert.ok(train(p,2));
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'10-10 돌파');
  const q=afterFloor19();
  q.step=98;q.activities.journey.goal=99;
  q.activities.coach={goal:99,used:['attack','forge','health','draw']};
  coachGate(q,'시간 초과');
  assert.equal(mainJob(q).name,'10-9 돌파');
});

test('10-10 counts previous misses toward a guaranteed last jade strike and skips the tower even at max attack',()=>{
  const p=afterFloor19();
  p.forge[2]=21;p.miss[2]=3;p.level=166;
  p.activities.journey.bossPairDone=true;
  p.ore=forgeFee(p,2);
  migrateOrders(p);
  assert.equal(mainJob(p).name,'옥패 강화 +22');
  assert.ok(enhance(p,2));
  assert.equal(p.ore,0);
  assert.equal(claim(p,'main',0).event,'forge');
  p.training[0]=trainingMax[0];p.training[2]=trainingMax[2];p.coins=p.xp=0;
  coachGate(p,'시간 초과');
  assert.equal(mainJob(p).name,'10-10 돌파');
  assert.ok(!lossChoices(p,{kind:'gate',reason:'시간 초과',boss:true}).some(([k])=>k==='dungeons:xp'));
});

function retryPlayer(floor){
  const p=floor===18?towerLoadout():readyFor19();
  p.training[2]=floor===18?20:21;
  p.coins=180000;
  if(floor===18){
    p.activities.journey.towerDone=true;
    p.decks[0][4]=30;
  }else p.bag[0][20]=0;
  migrateOrders(p);
  assert.equal(mainJob(p).event,'xp');
  return p;
}
function towerLoss(p,left,reason='시간 초과'){
  const floor=p.activities.best.xp+1;
  const info={route:'xp',floor,left,reason,won:false,counters:8,perfect:6,missed:1,title:'연무탑 '+floor+'층'};
  p.battleLog=[info];
  coachTower(p,dungeon('xp',floor),info);
  return mainJob(p);
}

test('both late floors offer one close retry, then a paid drill and the same floor with no key spent',()=>{
  for(const floor of [18,19]){
    const p=retryPlayer(floor),a=p.activities,mode={requested:true};
    const before=structuredClone(a.journey),keys=a.keys.xp,st=p.stones;
    const retry=towerLoss(p,5);
    assert.ok(retry.retry.suggest);
    assert.equal(retry.name,'연무탑 '+floor+'층 재도전');
    assert.equal(tip(p,'dungeons','','0',mode),'[data-do="trial:xp"]');
    assert.match(guideCopy(p,retry,'trial:xp').join(' '),/곧!.*지금!.*\n.*1회.*5%/);
    migrateOrders(p);migrateOrders(p);
    assert.deepEqual(mainJob(p),retry);
    assert.equal(claim(p,'main',0),false);
    const j=towerLoss(p,4);
    assert.deepEqual([j.event,j.slot,j.towerFloor,j.goal-j.count],['train',2,floor,3]);
    assert.ok(j.towerLesson);
    assert.equal(lossChoices(p,{kind:'xp',tower:floor,reason:'시간 초과'})[0][0],'coach');
    assert.equal(tip(p,'character','','0',mode),'[data-menu="train:2"]');
    assert.match(guideCopy(p,j,'train:2')[0],new RegExp(floor+'층'));
    assert.ok(train(p,2));
    assert.equal(towerLoss(p,9).goal,j.goal);
    migrateOrders(p);
    assert.equal(claim(p,'main',0),false);
    while(p.training[2]<j.goal)assert.ok(train(p,2));
    assert.equal(claim(p,'main',0).event,'train');
    assert.equal(mainJob(p).goal,floor);
    assert.equal(claim(p,'main',0),false);
    assert.deepEqual(a.journey,before);
    assert.ok(complete(p,'xp',floor));
    assert.equal(resultOrder(p,'xp').goal,floor);
    assert.equal(claim(p,'main',0).event,'xp');
    assert.equal(a.keys.xp,keys);
    assert.equal(p.stones,st+1000);
    assert.equal(claim(p,'main',0),false);
    assert.equal(mainJob(p).name,floor===18?'10-1 돌파':'캐릭터 Lv.166');
  }
});

test('floor 18 levels and spends earned points on inner force without losing the original growth cursor',()=>{
  const p=retryPlayer(18),a=p.activities;
  a.journey.growthStep=2;p.coins=0;
  const j=towerLoss(p,17);
  assert.deepEqual([j.event,j.goal],['level',136]);
  assert.match(guideCopy(p,j,'levelUp')[0],/18층.*136/);
  for(let i=0;i<3;i++)assert.ok(levelUp(p));
  assert.equal(claim(p,'main',0).event,'level');
  const next=mainJob(p);
  assert.deepEqual([next.event,next.attribute,next.goal,next.name],['points',2,3,'내력 성장']);
  assert.equal(tip(p,'character','','1',{requested:true}),'[data-menu="point:2"]');
  assert.ok(investGrowth(p,2));migrateOrders(p);
  assert.equal(mainJob(p).count,1);
  assert.equal(investGrowth(p,2,true),2);
  assert.equal(claim(p,'main',0).event,'points');
  assert.equal(mainJob(p).goal,18);
  assert.equal(a.journey.growthStep,2);
  assert.equal(towerLoss(p,33).event,'xp');
});

test('floor 19 uses a level target the wallet can cover and does not touch a completed receipt',()=>{
  const p=retryPlayer(19);
  p.coins=0;p.xp=levelXP(p);
  const j=towerLoss(p,7);
  assert.equal(j.goal,161);
  assert.match(guideCopy(p,j,'levelUp')[0],/19층.*161/);
  assert.ok(levelUp(p));
  migrateOrders(p);
  assert.equal(claim(p,'main',0).event,'level');
  assert.equal(mainJob(p).goal,19);
  assert.equal(towerLoss(p,11).event,'xp');
  assert.ok(complete(p,'xp',19));migrateOrders(p);
  assert.equal(mainJob(p).count,19);
  coachTower(p,dungeon('xp',19),{floor:19,left:50,won:false});
  assert.equal(claim(p,'main',0).goal,19);
  assert.equal(mainJob(p).goal,166);
});

test('tower coaching stays affordable and manual victories skip unfinished lessons without paying twice',()=>{
  for(const floor of [18,19]){
    const p=retryPlayer(floor),a=p.activities,keys=a.keys.xp,stones=p.stones;
    p.coins=fee(p,1);
    const j=towerLoss(p,3,'체력 소진');
    assert.deepEqual([j.event,j.slot,j.goal-j.count],['train',1,1]);
    const gold=p.coins;
    p.coins=0;
    assert.equal(mainJob(p).event,'xp');
    p.coins=gold;
    assert.equal(mainJob(p).name,'체력 수련');
    assert.ok(complete(p,'xp',floor));
    assert.equal(resultOrder(p,'xp').goal,floor);
    migrateOrders(p);
    assert.equal(claim(p,'main',0).event,'xp');
    assert.equal(claim(p,'main',0),false);
    assert.deepEqual([p.coins,p.stones,a.keys.xp],[gold,stones+500,keys]);
  }
});

test('a floor retry has a finite number of rewards and ignores losses from other floors',()=>{
  const p=retryPlayer(19),d=dungeon('xp',19);
  const st=p.stones;
  for(const report of [{floor:18,left:10},{won:true,left:0}]){
    coachTower(p,d,report);
    assert.equal(mainJob(p).retry,undefined);
  }
  for(const event of ['train','level','train']){
    const job=towerLoss(p,15);
    assert.equal(job.event,event);
    for(let i=job.count;i<job.goal;i++)assert.ok(event==='train'?train(p,job.slot):levelUp(p));
    assert.equal(claim(p,'main',0).event,event);
  }
  for(let i=0;i<3;i++){
    assert.equal(towerLoss(p,14).event,'xp');
    assert.equal(claim(p,'main',0),false);
    migrateOrders(p);
  }
  assert.equal(p.stones,st+1500);
});

function finalPrep(t){
  const original=globalThis.localStorage;
  let data;
  globalThis.localStorage={setItem:(_,v)=>{data=v},getItem:()=>data};
  t.after(()=>{globalThis.localStorage=original});
  const p=afterFloor19();
  p.level=166;p.forge[2]=22;
  p.wear=[21,10,21,10];
  for(const [slot,id] of p.wear.entries())p.bag[slot][id]=1;
  // One missing ring needs two rare copies plus three uncommon copies.
  for(const row of p.bag)row[20]=3;
  p.bag[3][21]=0;p.bag[3][20]=2;p.bag[3][19]=3;
  p.owned[30]=1;p.pages[30]=1;p.insight=1;
  return p;
}

test('10-10 uses only missing pieces, itemizes the final manual and persists each lesson once',t=>{
  const p=finalPrep(t),stones=p.stones;
  migrateOrders(p);
  const set=mainJob(p);
  assert.equal(set.name,'월영 세트 맞추기');
  assert.equal(campaignGate(p).locked,false);
  assert.equal(tip(p,'gear','bossSet','0',{requested:true}),'[data-menu="useBossPlan:'+set.n+'"]');
  assert.equal(claim(p,'main',0),false);
  assert.deepEqual(set.plan.cost,[{slot:1,id:20,count:3},{slot:3,id:20,count:2},{slot:3,id:19,count:3}]);
  const before=stats(p).strength;
  assert.ok(applyBossPlan(p,set));
  assert.ok(stats(p).strength>=before);
  assert.deepEqual(p.wear,[21,21,21,21]);
  assert.deepEqual(p.bag.map(row=>row[20]),[3,0,3,0]);
  assert.equal(p.bag[3][19],0);
  assert.equal(p.bag[1][22],1);
  assert.equal(applyBossPlan(p,set),false);
  assert.equal(mainJob(restore()).count,1);
  assert.equal(claim(p,'main',0).event,'bossSet');
  const pair=mainJob(p);
  assert.equal(pair.name,'설화검우 조합');
  assert.deepEqual(pair.plan.upgrade,{art:30,level:1,have:1,left:1,fund:'insight'});
  assert.equal(applyBossPlan(p,set),false);
  assert.ok(applyBossPlan(p,pair));
  assert.deepEqual([p.pages[30],p.insight,p.owned[30]],[0,0,3]);
  const next=restore();
  assert.deepEqual(activePairs(next).map(q=>q.id),[22,24,30]);
  assert.equal(claim(next,'main',0).event,'bossPair');
  assert.equal(next.stones,stones+1000);
  assert.equal(mainJob(next).name,'10-10 돌파');
  assert.equal(claim(next,'main',0),false);
  assert.ok(changePair(next,pairs.find(q=>q.id===30),false,[],()=>true));
  migrateOrders(next);
  assert.equal(mainJob(next).name,'10-10 돌파');
});

test('boss lessons follow a pinned boss preset without switching tabs or breaking links',t=>{
  const p=finalPrep(t);
  p.routes.boss=2;p.decks[2]=p.decks[0].slice();p.linkedArts[2]=[22,24];
  p.presetGear[2]=p.wear.slice();
  p.owned[43]=28;p.owned[32]=36;
  const wear=p.wear.slice(),deck=p.decks[0].slice();
  migrateOrders(p);
  const j=mainJob(p);
  assert.equal(j.plan.fixed,true);
  assert.ok(applyBossPlan(p,j));
  assert.deepEqual(p.wear,wear);
  assert.deepEqual(p.presetGear[2],[21,21,21,21]);
  assert.ok(claim(p,'main',0));
  const pair=mainJob(p);
  assert.equal(pair.name,'빙화쇄성 조합');
  assert.deepEqual(pair.plan.removed,[30]);
  assert.equal(lossChoices(p,{kind:'gate',reason:'시간 초과',boss:true})[0][2],'book');
  assert.ok(applyBossPlan(p,pair));
  assert.deepEqual(activePairs({...p,preset:2}).map(q=>q.id),[22,24,26]);
  assert.deepEqual(p.decks[0],deck);
  assert.equal(p.preset,0);
  assert.equal(p.insight,1);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'10-10 돌파');
});

test('10-10 respects reserved copies, low inventory, changed offers and storage failure',t=>{
  const p=finalPrep(t);
  migrateOrders(p);
  const offer=mainJob(p);
  p.bag[0][19]=1;p.bag[1][19]=1;p.bag[2][19]=1;
  p.presetGear[1]=[19,19,19,19];
  const bag=structuredClone(p.bag);
  assert.equal(applyBossPlan(p,offer),false);
  migrateOrders(p);
  assert.deepEqual(p.bag,bag);
  const j=mainJob(p);
  assert.equal(j.event,'bossPair');
  const before=structuredClone(p);
  globalThis.localStorage.setItem=()=>{throw Error('full')};
  assert.equal(applyBossPlan(p,j),false);
  assert.deepEqual(p,before);
  p.insight=0;
  assert.equal(applyBossPlan(p,j),false);
  migrateOrders(p);
  assert.equal(mainJob(p).name,'10-10 돌파');
  assert.deepEqual(p.decks,before.decks);
  assert.deepEqual(p.pages,before.pages);
  const q=structuredClone(before);
  q.presetGear[1]=null;delete q.activities.practice;
  migrateOrders(q);
  const s=mainJob(q),snap=structuredClone(q);
  globalThis.localStorage.setItem=()=>{throw Error('full')};
  assert.equal(applyBossPlan(q,s),false);
  assert.deepEqual(q,snap);
});

test('a manual 10-10 victory bypasses unclaimed preparations and keeps the stage reward',t=>{
  const p=finalPrep(t),stones=p.stones;
  migrateOrders(p);
  assert.equal(mainJob(p).event,'bossSet');
  const original=p.activities.journey.stones;
  p.won=true;
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claim(p,'main',0).goal,100);
  assert.equal(p.stones,stones+original);
  assert.equal(p.activities.practice,undefined);
});

function bossRetry(gate){
  const p=atGate(gate);
  Object.assign(p,{level:101,stones:135000,draws:1278,coins:450000,training:[61,46,20,18,4,3]});
  p.activities.seals=7;p.activities.best.xp=16;p.growthBreaks=1;p.growth=[20,10,19,20,10,10];
  p.activities.coach={goal:gate,used:['forge','attack']};
  return p;
}

test('6-10 and 8-10 respond to the third loss and keep the original stage receipt',t=>{
  const previous=globalThis.localStorage;
  globalThis.localStorage={setItem(){}};
  t.after(()=>{globalThis.localStorage=previous});
  t.mock.method(Math,'random',()=>0);
  for(const gate of [60,80]){
    const p=bossRetry(gate),initial=structuredClone(p.activities.journey);
    const mode={requested:true};
    coachGate(p,'시간 초과');
    const j=mainJob(p);
    assert.deepEqual([j.event,j.slot,j.count,j.goal,j.retryGate],['train',2,20,26,gate/10+'-10']);
    assert.equal(tip(p,'character','','0',mode),'[data-menu="train:2"]');
    assert.match(guideCopy(p,j,'train:2')[1],/총 .*냥/);
    assert.match(lossChoices(p,{kind:'gate',reason:'시간 초과'})[0][1],/치명타 피해 수련 Lv.26/);
    const gold=p.coins;
    for(let k=0;k<6;k++){
      assert.equal(claim(p,'main',0),false);
      assert.ok(train(p,2));
      migrateOrders(p);coachGate(p,'체력 소진');
      assert.equal(mainJob(p).goal,26);
    }
    assert.ok(gold>p.coins&&p.coins>=gold*.6);
    assert.ok(claim(p,'main',0));
    assert.equal(mainJob(p).event,'stage');
    coachGate(p,'시간 초과');
    const job=mainJob(p),total=gate===60?60:100;
    assert.deepEqual([job.event,job.count,job.goal],['draw',0,total]);
    assert.equal(tip(p,'shop','','0',mode),'[data-menu="autoDraw"]');
    assert.match(guideCopy(p,job,'autoDraw')[1],/자동으로 멈춰요/);
    assert.equal(lossChoices(p,{kind:'gate'})[0][1],'장비 '+total+'회 소환');
    const stones=p.stones;
    p.summon.batch=6;
    const auto=createAutoSummon(p);
    assert.ok(auto.start(total));
    auto.step();auto.stop();
    migrateOrders(p);
    assert.equal(mainJob(p).count,6);
    assert.equal(claim(p,'main',0),false);
    assert.ok(auto.start(total-6));
    while(auto.run.active)auto.step();
    assert.equal(p.draws,1278+total);
    assert.equal(p.stones,stones-total*drawCost);
    assert.ok(claim(p,'main',0));
    assert.equal(claim(p,'main',0),false);
    assert.deepEqual(p.activities.journey,initial);
    p.step++;
    assert.equal(claim(p,'main',0).stones,initial.stones);
    assert.equal(p.activities.coach,undefined);
  }
});

test('retry lessons stay optional when funds change, training caps out or the gate is cleared by hand',()=>{
  const p=bossRetry(60),a=p.activities;
  coachGate(p,'체력 소진');
  assert.equal(mainJob(p).slot,1);
  assert.equal(mainJob(p).goal,p.training[1]+5);
  p.coins=0;
  migrateOrders(p);
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claim(p,'main',0),false);
  p.stones=11999;
  coachGate(p,'시간 초과');
  const j=mainJob(p);
  assert.equal(j.event,'draw');
  assert.equal(j.goal,20);
  p.stones=0;
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claim(p,'main',0),false);
  p.stones=10000;
  assert.equal(mainJob(p).goal,20);
  p.step++;
  assert.equal(mainJob(p).name,'6-10 돌파');
  assert.equal(claim(p,'main',0).stones,1000);
  assert.equal(a.coach,undefined);
  const q=bossRetry(80);
  q.training=trainingMax.slice();q.stones=0;
  coachGate(q,'체력 소진');
  assert.equal(mainJob(q).event,'stage');
  assert.equal(claim(q,'main',0),false);
});

test('only repeated losses on the two first-round bosses offer bounded training and draw receipts',()=>{
  const p=bossRetry(80);
  delete p.activities.coach;
  p.coins=2500000;
  const sequence=[];
  for(let i=0;i<14;i++){
    coachGate(p,'시간 초과');
    const task=mainJob(p);
    if(i<2)assert.equal(task.retryGate,undefined);
    if(task.event==='stage')break;
    if(task.retryGate)sequence.push(task.event);
    if(task.event==='draw')p.draws+=task.goal-task.count;
    else p.training[task.slot]=task.goal;
    assert.ok(claim(p,'main',0));
  }
  assert.deepEqual(sequence,['train','draw','train','draw','train']);
  assert.equal(mainJob(p).name,'8-10 돌파');
  for(const gate of [59,70,81,160,180]){
    const q=bossRetry(gate);
    q.round=Math.ceil(gate/100);
    q.step=(gate-1)%100;
    coachGate(q,'체력 소진');
    assert.equal(mainJob(q).retryGate,undefined);
  }
});

function earlyTower17(){
  const p=atGate(85),a=p.activities;
  Object.assign(p,{level:107,xp:25103020,rank:4,coins:210000,stones:421000});
  a.seals=6;
  a.best.xp=16;
  a.coach={goal:85,used:['attack','draw','health']};
  return p;
}
test('9-5 presents Lv.125 before the floor 17 counter lesson and pays each order once',()=>{
  const p=earlyTower17(),a=p.activities;
  a.seals=0;a.citadel=1;
  const gate=structuredClone(a.journey),keys=a.keys.xp,xp=p.xp,manual={requested:true};
  coachGate(p,'체력 소진');
  const start=mainJob(p);
  assert.deepEqual([start.event,start.goal,start.count,start.towerFloor],['level',125,107,17]);
  assert.equal(tip(p,'character','','0',manual),'[data-menu="levelUp"]');
  const speech=guideCopy(p,start,'levelUp');
  assert.match(speech[0],/17층.*125/);
  assert.match(speech[1],/18회.*\n.*24,738,500/);
  assert.equal(lossChoices(p,{kind:'gate'})[0][0],'coach');
  for(let n=0;n<18;n++){
    assert.equal(claim(p,'main',0),false);
    assert.ok(levelUp(p));
    migrateOrders(p);
    assert.equal(mainJob(p).goal,125);
  }
  assert.equal(xp-p.xp,24738500);
  assert.match(guideCopy(p,mainJob(p),'close')[0],/17층 준비 완료/);
  assert.equal(claim(p,'main',0).event,'level');
  migrateOrders(p);
  assert.equal(claim(p,'main',0),false);
  const floor=mainJob(p);
  assert.deepEqual([floor.event,floor.goal,floor.count,floor.coach],['xp',17,16,true]);
  assert.equal(tip(p,'dungeons','','0',manual),'[data-do="trial:xp"]');
  assert.match(guideCopy(p,floor,'trial:xp')[1],/곧!.*지금!.*한 번.*\n.*돌아올/);
  assert.match(guideCopy(p,floor,'trial:xp')[2],/2.25초.*135%/);
  assert.equal(resultOrder(p,'xp'),null);
  assert.ok(complete(p,'xp',17));
  const ready=resultOrder(p,'xp');
  assert.match(orderButton(ready),/전장 복귀/);
  assert.equal(ready.n,start.n+1);
  assert.equal(claim(p,'main',0).gold,500);
  assert.equal(claim(p,'main',0),false);
  assert.equal(resultOrder(p,'xp'),null);
  assert.equal(a.keys.xp,keys);
  assert.deepEqual(a.journey,gate);
  assert.ok(mainJob(p).dailyReminder);
  assert.ok(claim(p,'daily',mainJob(p).daily));
  record(p,'kill',100);
  assert.ok(claim(p,'daily',mainJob(p).daily));
  assert.equal(a.seals,25);
  assert.equal(mainJob(p).name,'9-5 돌파');
  coachGate(p,'시간 초과');
  assert.notEqual(mainJob(p).event,'xp');
});
test('floor 17 preparation covers old coaching saves and the chapter entrance without blocking either victory',()=>{
  for(const late of [false,true]){
    const p=late?beforeTower18():earlyTower17(),a=p.activities;
    p.level=124;p.xp=levelXP(p);
    a.seals=7;
    if(late)a.practice={event:'xp',goal:17,practice:true,stones:500};
    else a.coach.task={event:'xp',goal:17,coach:true,stones:500,gold:500};
    migrateOrders(p);migrateOrders(p);
    assert.equal(mainJob(p).goal,125);
    assert.ok(complete(p,'xp',17));
    migrateOrders(p);
    const earned=resultOrder(p,'xp');
    assert.equal(earned.goal,17);
    assert.equal(claim(p,'main',0).event,'xp');
    assert.equal(mainJob(p).name,late?'캐릭터 Lv.133':'9-5 돌파');
    assert.equal(claim(p,'main',0),false);
  }
  const p=earlyTower17();
  coachGate(p);
  p.step++;
  migrateOrders(p);
  assert.equal(mainJob(p).event,'stage');
  assert.equal(claim(p,'main',0).stones,1000);
});
test('floor 17 keeps the tower accessible on low XP and skips an already earned level',()=>{
  for(const level of [124,125,131]){
    const p=earlyTower17();
    p.level=level;
    p.xp=level===124?levelXP(p)-1:26000000;
    coachGate(p);
    migrateOrders(p);
    assert.equal(mainJob(p).name,'연무탑 17층');
    if(level===124){
      const before=p.activities.keys.xp;
      assert.ok(complete(p,'xp',16,true));
      assert.equal(mainJob(p).goal,125);
      assert.equal(p.activities.keys.xp,before-1);
    }
  }
  const p=beforeTower18();
  p.level=124;p.xp=levelXP(p);
  migrateOrders(p);
  assert.equal(mainJob(p).event,'level');
  assert.ok(levelUp(p));assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).name,'연무탑 17층');
  assert.equal(dungeon('xp',17).goal,'Lv.125 권장 · 금빛 반격');
  assert.match(dungeon('xp',17).help,/곧!.*지금!.*돌아와/);
});

function lateTraining(t,coins=68563){
  const previous=globalThis.localStorage;
  let data;
  globalThis.localStorage={setItem:(_,v)=>{data=v},getItem:()=>data};
  t.after(()=>{globalThis.localStorage=previous});
  t.mock.method(Math,'random',()=>0);
  const p=fresh();
  Object.assign(p,{step:97,level:143,coins,stones:479764,draws:1605});
  p.activities.index=504;
  p.activities.seals=7;
  p.activities.best.gold=10;
  p.activities.best.xp=18;
  p.activities.journey={event:'train',slot:0,goal:73,cursor:380,stones:500,gold:0,xp:0};
  p.training[0]=71;
  p.summon.batch=6;
  p.bag[0][0]=8;
  return p;
}

test('10-7 checks the whole training bill and returns to the original unpaid order after finding enough gold',t=>{
  const p=lateTraining(t,180000),mode={requested:true};
  assert.ok(fee(p,0)<p.coins);
  p.step=96;
  assert.equal(mainJob(p).event,'train');
  p.step=97;p.round=2;
  assert.equal(mainJob(p).event,'train');
  p.round=1;migrateOrders(p);
  const j=mainJob(p);
  assert.deepEqual([j.name,j.shortage,j.amount],['황금전 10층 소탕',88516,71610]);
  assert.equal(tip(p,'dungeons','','0',mode),'[data-do="sweep:gold"]');
  assert.match(guideCopy(p,j,'sweep:gold')[1],/88,516냥.*\n.*71,610냥/);
  assert.equal(claim(p,'main',0),false);
  const keys=p.activities.keys.gold;
  assert.equal(complete(p,'mine',1)>0,true);
  assert.deepEqual(mainJob(p),j);
  assert.ok(complete(p,'gold',11));
  assert.equal(p.activities.keys.gold,keys);
  assert.equal(resultOrder(p,'gold').floor,11);
  assert.ok(claim(p,'main',0));
  assert.equal(claim(p,'main',0),false);
  assert.deepEqual([mainJob(p).name,mainJob(p).goal],['공격력 수련',73]);
  assert.ok(train(p,0));
  assert.equal(mainJob(p).count,72);
  assert.ok(train(p,0));
  assert.equal(claim(p,'main',0).cursor,380);
  assert.ok(p.activities.journey.cursor>380);
});

test('a sweep, saved sale progress and the next first clear each pay once before 10-8',t=>{
  let p=lateTraining(t);
  const mode={requested:true};
  assert.equal(complete(p,'gold',10,true),71610);
  assert.equal(p.activities.keys.gold,1);
  assert.equal(tip(p,'dungeons','','0',mode),'[data-do="claimOrder:505:gold"]');
  assert.ok(save(p));p=restore();
  assert.equal(claim(p,'main',0).amount,71610);
  assert.equal(claim(p,'main',0),false);
  const j=mainJob(p);
  assert.deepEqual([j.event,j.goal,j.drawsLeft,j.shortage],['draw',50,100,128343]);
  assert.equal(tip(p,'shop','','0',mode),'[data-menu="autoDraw"]');
  assert.match(guideCopy(p,j,'autoDraw')[2],/100회.*10,000개/);
  let auto=createAutoSummon(p);
  assert.ok(auto.startOrder());
  auto.step();auto.stop();
  p=restore();
  assert.equal(mainJob(p).count,6);
  assert.equal(mainJob(p).drawsLeft,94);
  auto=createAutoSummon(p);
  assert.ok(auto.startOrder());
  while(auto.run.active)auto.step();
  assert.equal(p.draws,1655);
  assert.equal(p.bag[0][0],8);
  assert.equal(p.coins,68563+71610+1000);
  assert.equal(claim(p,'main',0).amount,1000);
  assert.equal(mainJob(p).floor,11);
  assert.equal(tip(p,'dungeons','','0',mode),'[data-do="trial:gold"]');
  assert.equal(complete(p,'gold',11),213000);
  assert.equal(p.activities.keys.gold,1);
  assert.equal(claim(p,'main',0).amount,213000);
  assert.equal(mainJob(p).goal,73);
  assert.equal(mainJob(p).count,71);
  assert.equal(claim(p,'main',0),false);
});

test('a funded training stops a sale order mid-batch, ordinary summons remain unlimited',t=>{
  const p=lateTraining(t,268516-71610-1000);
  assert.ok(complete(p,'gold',10,true));claim(p,'main',0);
  assert.equal(mainJob(p).goal,50);
  const auto=createAutoSummon(p);
  assert.ok(auto.startOrder());
  p.coins+=980;
  assert.equal(auto.step(),'end');
  assert.equal(auto.run.sold,1);
  assert.equal(auto.run.count,1);
  assert.equal(claim(p,'main',0).amount,20);
  assert.equal(mainJob(p).event,'train');
  assert.equal(auto.startOrder(),false);
  assert.ok(auto.start());
  assert.equal(auto.step(),'running');
  assert.equal(auto.run.count,6);
  auto.stop();
});

test('no forced sales, no paid rerolls and no dead end on an empty key ring or protected drops',t=>{
  const p=lateTraining(t);
  p.activities.keys.gold=0;
  assert.equal(mainJob(p).sweep,false);
  assert.equal(mainJob(p).floor,11);
  assert.equal(complete(p,'gold',10,true),0);
  assert.equal(claim(p,'main',0),false);
  p.activities.keys.gold=2;p.summon.sell=false;
  complete(p,'gold',10,true);
  const q=structuredClone(p);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).event,'gold');
  assert.equal(createAutoSummon(p).startOrder(),false);
  q.summon.sell=true;q.stones=300;q.bag[0][0]=1;
  claim(q,'main',0);
  const auto=createAutoSummon(q);
  assert.equal(mainJob(q).drawsLeft,2);
  assert.ok(auto.startOrder());
  assert.equal(auto.step(),'end');
  assert.equal(auto.run.sold,0);
  assert.equal(q.bag[0][0],3);
  assert.equal(q.stones,600);
  assert.equal(mainJob(q).event,'gold');
  assert.equal(claim(q,'main',0),false);
  q.coins=268516;
  assert.equal(mainJob(q).event,'train');
});

test('a sale order accepts the alternative vault clear without spending stones or double paying',t=>{
  const p=lateTraining(t);
  complete(p,'gold',10,true);
  claim(p,'main',0);
  assert.equal(mainJob(p).event,'draw');
  const {stones,draws}=p;
  assert.equal(complete(p,'gold',11),213000);
  assert.equal(resultOrder(p,'gold').floor,11);
  assert.equal(createAutoSummon(p).startOrder(),false);
  assert.ok(claim(p,'main',0));
  assert.equal(claim(p,'main',0),false);
  assert.deepEqual([p.stones,p.draws],[stones+500,draws]);
  assert.equal(mainJob(p).event,'train');
});

test('a comparison pays the sale order only on a successful sale and cannot resume after the target',t=>{
  const p=lateTraining(t,268516-71610-15);
  complete(p,'gold',10,true);
  claim(p,'main',0);
  // Watch a common sword for the comparison even though a better one is equipped.
  p.wear[0]=1;p.bag[0][1]=1;p.summon.watch=0;
  const auto=createAutoSummon(p);
  assert.ok(auto.startOrder());
  assert.equal(auto.step(),'compare');
  assert.ok(auto.decide('keep'));
  assert.equal(mainJob(p).count,0);
  assert.equal(auto.step(),'compare');
  const before=structuredClone(p);
  const saveItem=localStorage.setItem;
  localStorage.setItem=()=>{throw Error('full')};
  assert.equal(auto.decide('sell'),false);
  assert.deepEqual(p,before);
  localStorage.setItem=saveItem;
  assert.ok(auto.decide('sell'));
  assert.equal(auto.run.active,false);
  assert.equal(auto.run.sold,1);
  assert.equal(mainJob(p).amount,20);
  assert.ok(claim(p,'main',0));
  assert.equal(mainJob(p).event,'train');
});
