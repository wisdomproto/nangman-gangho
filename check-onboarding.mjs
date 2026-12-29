import {test} from 'node:test';
import {lossChoices} from './defeat.js';
import assert from 'node:assert/strict';
import {activities,firstStep,guideCopy,resultOrder,orderButton,levelSource,levelHint} from './activities.js';
import {mainJob,record,claim,claimAll,dungeon,complete,coachGate} from './economy.js';
import {fresh,levelXP,levelUp,huntTarget,reward,learn,nextLesson,requirements,save,restore,resetProgress,gain,fee,drawCost,forgeFee,train,investGrowth,put,enhance,createAutoSummon} from './progress.js';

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
    reward(p);p.step++;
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
  for(let i=0;i<2;i++)assert.ok(train(p,1));
  take('health');gate(4);
  assert.equal(tip(p,'dungeons'),'[data-do="trial:gold"]');
  assert.ok(complete(p,'gold',1));take('gold');
  while(p.level<5){
    while(p.xp<levelXP(p))gain(p,false,true);
    assert.ok(levelUp(p));
  }
  take('level');gate(5);
  assert.equal(tip(p),'#shop');
  assert.equal(tip(p,'shop'),'[data-menu="autoDraw"]');
  const auto=createAutoSummon(p);
  assert.ok(auto.start());auto.step();take('draw');
  assert.equal(mainJob(p).event,'forge');
  assert.equal(mainJob(p).slot,1);
  assert.ok(p.stones>=10000);
});

test('all four dungeon orders point to the right free floor and skip prior clears',()=>{
  for(const [step,kind] of [[4,'gold'],[6,'xp'],[8,'chase'],[10,'mine']]){
    const p=fresh();p.step=step;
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

test('guided actions lead back to the field reward but prior completions do not lock the field',()=>{
  const p=fresh();
  record(p,'kill',20);claim(p,'main',0);
  p.xp=levelXP(p);
  assert.equal(tip(p,'character'),'[data-menu="levelUp"]');
  assert.ok(levelUp(p));
  assert.equal(tip(p,'character'),'#close');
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
  let stored='{}';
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
  assert.equal(resultOrder({...p,step:11,activities:{...p.activities,journey:{...job,goal:11}}}),null);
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
  p.forge[0]++;
  assert.ok(!lossChoices(p,{kind:'gate'}).some(([route])=>route==='coach'));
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
