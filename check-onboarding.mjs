import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activities,firstStep,guideCopy} from './activities.js';
import {mainJob,record,claim,claimAll,dungeon,guideKillGap} from './economy.js';
import {fresh,levelXP,levelUp,huntTarget,reward,learn,nextLesson,requirements,save,restore,resetProgress,gain,fee,drawCost,forgeFee} from './progress.js';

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
  assert.ok(describe('draw:1').includes(drawCost+'개'));
  assert.ok(describe('strike').includes(forgeFee(p,0)+'개'));
  assert.ok(describe('trial:xp').includes(String(2*dungeon('xp',1).amount)));
  assert.equal(JSON.stringify(p),before);
  p.activities.best.gold=4;
  assert.ok(describe('trial:gold').includes(dungeon('gold',5).first.toLocaleString('ko-KR')));
});

test('opening missions leave real combat between prompts and introduce summoning after 1-5',()=>{
  const p=fresh();
  const hunt=n=>{for(let i=0;i<n;i++)gain(p,false,true,1000)};
  const collect=event=>{
    assert.equal(mainJob(p).event,event);
    assert.equal(tip(p),'#taskPay');
    assert.ok(claim(p,'main',0));
    assert.equal(tip(p),'');
    hunt(guideKillGap-1);
    assert.equal(tip(p),'');
    hunt(1);
  };
  assert.equal(tip(p),'');
  hunt(20);
  assert.equal(tip(p,'menu'),'');
  collect('kill');
  assert.equal(mainJob(p).event,'level');
  assert.equal(tip(p),'#nav [data-pane="character"]');
  assert.ok(levelUp(p));
  hunt(30);
  assert.ok(levelUp(p));
  collect('level');
  assert.equal(tip(p,'character'),'[data-menu="train:0"]');
  p.training[0]=1;
  collect('attack');
  assert.equal(tip(p,'character'),'[data-menu="char:1"]');
  p.growth[0]=1;
  collect('points');
  assert.equal(tip(p),'#challenge');
  assert.equal(p.draws,0);
  for(;p.step<5;p.step++){
    assert.equal(mainJob(p).event,'stage');
    reward(p);
  }
  collect('stage');
  assert.equal(mainJob(p).n,6);
  assert.equal(tip(p),'#shop');
  assert.equal(tip(p,'shop'),'[data-menu="draw:1"]');
  p.stones=0;
  assert.equal(tip(p),'');
  record(p,'draw');
  assert.equal(tip(p,'shop'),'#close');
  collect('draw');
  assert.equal(mainJob(p).event,'forge');
  assert.equal(tip(p),'#nav [data-pane="gear"]');
});

test('a player who summoned early can collect the first draw mission without spending again',()=>{
  const p=fresh();
  Object.assign(p.activities,{index:1,lesson:3});
  p.step=5;p.draws=1;p.stones=0;
  assert.equal(mainJob(p).event,'stage');
  const copy=structuredClone(p);
  assert.equal(claim(p,'main',0).event,'stage');
  p.kills+=guideKillGap;
  assert.equal(mainJob(p).event,'draw');
  assert.equal(tip(p),'#taskPay');
  assert.equal(claim(p,'main',0).event,'draw');
  assert.equal(claimAll(copy).count,2);
  for(const player of [p,copy]){
    assert.equal(player.stones,2000);
    assert.equal(player.draws,1);
    assert.equal(mainJob(player).event,'forge');
  }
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
    assert.equal(tip(p),'');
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
