import {artGrade,grades} from './codex.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {activities} from './activities.js';
import {fresh} from './progress.js';
import {archiveRun,awardManual,resetPeriods,complete, dungeon, rewardTicket, trials} from './economy.js';

// This test file runs in its own process. Treat ads as local previews throughout.
globalThis.window={location:{hostname:'127.0.0.1'}};
function board(saved=true){
  const p=fresh(),screen={},runs=[],button={isConnected:true};
  const ui=activities({p,save:()=>saved,sound(){},refresh(){},
    show:(mode,title,html)=>Object.assign(screen,{mode,title,html}),
    view:{append(){},querySelector:selector=>selector.includes('climb:')?button:null},
    launch:d=>runs.push(d)});
  return {p,screen,runs,ui};
}

test('Gangho shows one ad and one free challenge per dungeon with no global controls',()=>{
  const {p,screen,ui}=board();
  p.round=2;p.step=10;
  ui.dungeons();
  assert.doesNotMatch(screen.html,/wallet|연속 도전|trialJumps|sweep:|payout/);
  const map=screen.html;
  assert.doesNotMatch(map,/class="chamber|extraKey:/);
  assert.equal(map.match(/class="landmark/g).length,8);
  for(const kind of Object.keys(trials)){
    assert.ok(map.includes('data-do="dungeons:'+kind+'"'));
    ui.command('dungeons:'+kind);
    const card=screen.html;
    assert.equal(card.match(/class="chamber /g).length,1);
    assert.match(card,/class="trialMove"/);
    assert.equal(card.includes('class="meterSample"'),kind==='gold'||kind==='xp');
    assert.match(card,/>도전<\/button>/);
    assert.doesNotMatch(card,/무료/);
    for(const action of ['trial','extraKey','trialInfo'])assert.ok(card.includes('data-do="'+action+':'+kind+'"'));
    assert.match(card,/<svg class="adClip"/);
    assert.match(card,/열쇠 \+1/);
    ui.command('extraKey:'+kind);
    assert.equal(screen.mode,'offer');
    assert.ok(screen.html.includes('data-do="dungeons:'+kind+'"'));
    ui.backToList();
    assert.equal(screen.mode,'dungeons');
    assert.equal(p.activities.keys[kind],2);
  }
  rewardTicket(p,'chase').grant();
  ui.dungeons();
  assert.equal(p.activities.keys.chase,3);
  rewardTicket(p,'chase').grant();
  ui.command('dungeons:chase');
  assert.equal(p.activities.keys.chase,4);
  assert.equal((screen.html.match(/오늘 완료<\/span>/g)||[]).length,1);
  assert.match(screen.html,/흑풍채 광고 오늘 완료" disabled/);
});

test('Sweep shows its own reward before spending and leaves no receipt on other cards',()=>{
  const {p,screen,ui}=board();
  complete(p,'chase',1);
  const before=p.stones;
  ui.command('dungeons:chase');
  assert.match(screen.html,/흑풍채 1층 소탕 · 열쇠 1개 · 소환석 1,000개/);
  ui.command('sweep:chase');
  assert.equal(p.stones-before,dungeon('chase',1).amount);
  assert.deepEqual(p.activities.keys,{gold:2,xp:2,chase:1,mine:2,archive:2});
  const receipts=screen.html.split('</section>').filter(card=>card.includes('role="status"'));
  assert.equal(receipts.length,1);
  assert.match(receipts[0],/chamber-chase[\s\S]*소탕 완료 · 소환석 1,000개 획득/);
  ui.command('dungeons:mine');
  assert.doesNotMatch(screen.html,/소탕 완료|payout/);
  ui.command('sweep:chase');
  assert.match(screen.html,/data-do="sweep:chase" disabled/);
  ui.command('trial:chase');
  assert.equal(p.activities.keys.chase,0);
});

test('An unsaved sweep keeps the key and the previous balance',()=>{
  const {p,screen,ui}=board(false);
  complete(p,'mine',1);
  const before=structuredClone(p);
  ui.command('sweep:mine');
  assert.deepEqual(p,before);
  assert.match(screen.html,/저장 공간/);
  assert.doesNotMatch(screen.html,/소탕 완료/);
});

test('Early dungeon HP rises through the transition and archive guards keep their own difficulty',()=>{
  for(const kind of Object.keys(trials)){
    for(let n=1;n<6;n++)assert.ok(dungeon(kind,n+1).hp>dungeon(kind,n).hp);
  }
  const p=fresh();
  assert.equal(archiveRun(p,12).hp,.54);
});

test('The result identifies the next floor, the timed hits and the remaining keys',()=>{
  const {ui,screen}=board();
  ui.result(dungeon('xp',1),{counters:2,perfect:2},'5.7');
  assert.match(screen.html,/완벽 반격 2회/);
  assert.match(screen.html,/소탕 열쇠 2개/);
  assert.match(screen.html,/2층 도전/);
});

test('Only a victory can start a streak and returning to the list cancels its countdown',()=>{
  const {p,screen,runs,ui}=board();
  const win=()=>ui.result(runs.at(-1),{counters:0},'12.0');
  ui.command('trial:xp');win();
  assert.match(screen.html,/data-do="climb:xp"/);
  ui.tickClear(4);
  assert.equal(runs.length,1);
  ui.command('climb:xp');win();
  assert.match(screen.html,/연속 중단/);
  ui.tickClear(3.1);win();
  ui.command('dungeons:xp');
  ui.tickClear(4);
  ui.command('trial:mine');win();
  assert.doesNotMatch(screen.html,/연속 중단/);
  ui.tickClear(4);
  assert.deepEqual(runs.map(d=>[d.kind,d.level]),[['xp',1],['xp',2],['xp',3],['mine',1]]);
  assert.deepEqual(p.activities.keys,{gold:2,xp:2,chase:2,mine:2,archive:2});
});

test('a blocked chapter links to the tower, repeatable formation and optional ad independently of training',()=>{
  const {p,ui,screen}=board();
  p.step=40;
  ui.command('entry');
  assert.match(screen.html,/연무탑 6층/);
  assert.match(screen.html,/data-do="sealTrain"/);
  assert.match(screen.html,/data-do="dungeons:xp"/);
  assert.match(screen.html,/data-do="offer:seal"[\s\S]*광고로 \+15개/);
  assert.match(screen.html,/data-do="dungeons:citadel"/);
  assert.match(screen.html,/4시간/);
  p.activities.daily.claimed={kill:1,draw:1};
  p.activities.citadel=1;
  complete(p,'xp',1);
  ui.command('entry');
  assert.match(screen.html,/보유 30개/);
  assert.match(screen.html,/data-do="offer:seal"/);
  ui.command('entry:wallet');
  assert.match(screen.html,/보유 30개/);
  assert.match(screen.html,/5-1 · 강호패 3개/);
  assert.match(screen.html,/data-do="offer:seal"/);
  assert.doesNotMatch(screen.html,/data-do="challenge"/);
  ui.command('offer:seal');
  assert.match(screen.html,/data-do="watch:seal"/);
  assert.match(screen.html,/data-do="entry"/);
});

test('The 4-10 prompt opens the next playable tower floor without spending a key',()=>{
  const {p,ui,screen,runs}=board();
  p.step=39;
  p.activities.seals=1;
  p.activities.best.xp=2;
  ui.command('entry');
  assert.equal(screen.title,'4-10 도전 조건');
  assert.match(screen.html,/연무탑 4층을 먼저 돌파하세요/);
  assert.match(screen.html,/2층까지 돌파/);
  assert.match(screen.html,/연무탑 가기.*다음 3층/);
  assert.ok(screen.html.indexOf('dungeons:xp')<screen.html.indexOf('offer:seal'));
  assert.match(screen.html,/오늘 접속 · 강호패 \+10개/);
  ui.command('dungeons:xp');
  assert.match(screen.html,/연무탑 · 3층/);
  assert.equal(runs.length,0);
  assert.equal(p.activities.keys.xp,2);
  ui.command('trial:xp');
  assert.equal(runs[0].level,3);
  assert.equal(runs[0].kind,'xp');
  p.activities.best.xp=4;
  ui.command('entry');
  assert.doesNotMatch(screen.html,/연무탑 가기/);
});

test('Gate prompt prioritizes missing seals only once the tower goal is met',()=>{
  const {p,ui,screen}=board();
  p.step=90;
  ui.command('entry');
  p.activities.citadel=1;
  p.activities.seals=4;
  p.activities.best.xp=18;
  p.activities.daily.counts.dungeon=1;
  ui.command('entry');
  assert.equal(screen.title,'10-1 도전 조건');
  assert.match(screen.html,/1개 부족/);
  assert.match(screen.html,/보유 4개/);
  assert.match(screen.html,/일일 임무 보상/);
  assert.doesNotMatch(screen.html,/연무탑 가기|던전 가기/);
  p.activities.daily={...p.activities.daily,counts:{},claimed:{kill:1,train:1}};
  ui.command('entry');
  assert.match(screen.html,/던전 가기/);
  assert.doesNotMatch(screen.html,/일일 임무 보상/);
});

test('Daily rewards are claimed in the gate without consuming a third job or weekly rewards',t=>{
  const {p,ui,screen}=board();
  t.mock.method(globalThis,'setTimeout',()=>0);
  const layer={setAttribute(){},remove(){}};
  const doc={createElement:()=>layer};
  const before=[globalThis.document,globalThis.matchMedia];
  globalThis.document=doc;globalThis.matchMedia=()=>({matches:true});
  t.after(()=>{[globalThis.document,globalThis.matchMedia]=before});
  p.step=40;p.activities.best.xp=6;p.activities.citadel=1;ui.command('entry');p.activities.seals=0;
  Object.assign(p.activities.daily.counts,{dungeon:1,kill:102,train:1,draw:3});
  p.activities.weekly.counts.stage=10;
  ui.command('entry');
  assert.match(screen.html,/적 처치 보상 받기/);
  assert.match(screen.html,/수련 보상 받기/);
  ui.command('sealClaim:0');
  assert.equal(screen.mode,'entry');assert.equal(p.activities.seals,0);
  assert.match(screen.html,/일일 임무 보상 1개/);
  assert.doesNotMatch(screen.html,/적 처치 보상 받기/);
  ui.command('sealClaim:1');
  assert.match(screen.html,/5-1 도전하기/);
  assert.doesNotMatch(screen.html,/sealClaim:|jobs:daily/);
  assert.match(layer.innerHTML,/강호패 \+15/);
  const w=structuredClone(p);
  ui.command('sealClaim:2');
  assert.deepEqual(p,w);assert.equal(p.activities.seals,15);
  assert.equal(p.activities.daily.claimed.draw,undefined);
  assert.equal(p.activities.weekly.claimed.stage,undefined);
});

test('Missing daily rewards show specific goals and a failed save does not mark them claimed',()=>{
  const {p,ui,screen}=board(false);
  p.step=39;p.activities.daily.counts.kill=76;
  ui.command('entry');
  assert.match(screen.html,/적 처치 76\/100명/);
  assert.match(screen.html,/수련 가기/);
  p.activities.daily.counts.kill=101;
  const before=structuredClone(p);
  ui.command('sealClaim:0');
  assert.deepEqual(p,before);
  assert.match(screen.html,/저장 공간/);
  assert.match(screen.html,/적 처치 보상 받기/);
});

test('Archive first win and sweeps pay only the chosen learned art and share a daily key pool',()=>{
  const {ui,runs,p,screen}=board();
  ui.dungeons();
  ui.command('trial:archive');
  ui.command('archiveFight:14');
  assert.equal(runs.length,0);
  ui.command('archiveFight:12');
  assert.equal(runs[0].manual,12);
  assert.equal(p.pages[12],0);
  ui.result(runs[0],{counters:1},'10');
  assert.equal(p.pages[12],2);
  assert.equal(p.activities.best.xp,0);assert.equal(p.xp,0);
  assert.equal(p.activities.keys.archive,2);
  ui.result(runs[0],{},'10');
  assert.equal(p.pages[12],2);
  ui.command('archive:0:13');
  assert.match(screen.html,/소탕 · 열쇠 1개/);
  for(let i=0;i<3;i++)ui.command('archiveSweep:13');
  assert.equal(p.pages[13],2);assert.equal(p.activities.keys.archive,0);
  assert.equal(p.activities.keys.xp,2);
  assert.ok(rewardTicket(p,'archive').grant());
  assert.equal(p.activities.keys.archive,1);
  assert.ok(rewardTicket(p,'archive').grant());
  assert.equal(rewardTicket(p,'archive'),null);
});
test('Archive save failure keeps the key and the original page count',()=>{
  const {ui,p}=board(false);
  ui.dungeons();p.activities.archives[0]=true;
  ui.command('archive:0:12');ui.command('archiveSweep:12');
  assert.equal(p.activities.keys.archive,2);assert.equal(p.pages[12],0);
});

test('Archive grades get harder and each pays once regardless of chosen book or day',()=>{
  const p=fresh(),today=Date.now();
  p.owned.fill(1);
  let hp=0,attack=0;
  for(const grade of grades.keys()){
    const ids=p.owned.map((_,id)=>id).filter(id=>artGrade(id)===grade);
    const d=archiveRun(p,ids[0]);
    assert.ok(d.hp>hp&&d.attack>attack);
    hp=d.hp;attack=d.attack;
    assert.equal(awardManual(p,d,true,today),0);
    assert.equal(awardManual(p,d,false,today),2);
    assert.equal(awardManual(p,archiveRun(p,ids[1]),false,today),0);
  }
  assert.equal(p.activities.keys.archive,2);
  const run=archiveRun(p,12);
  assert.equal(awardManual(p,run,true,today),1);
  assert.equal(p.activities.keys.archive,1);
  resetPeriods(p,today+86400000);
  assert.equal(p.activities.keys.archive,2);
  assert.equal(awardManual(p,run,false,today+86400000),0);
});

test('a later dungeon order can be paid directly on the matching floor',()=>{
  const {p,screen,runs,ui}=board();
  p.step=14;
  p.activities.best.gold=1;
  p.activities.journey={event:'gold',cursor:10,goal:2,stones:500};
  ui.command('trial:gold');
  ui.result(runs.at(-1),{counters:2,vault:{hp:2,max:3}},'12.0');
  assert.match(screen.html,/data-do="claimOrder:[0-9]+:gold"/);
  ui.command('trial:gold');
  ui.result(runs.at(-1),{counters:2,vault:{hp:2,max:3}},'12.0');
  assert.doesNotMatch(screen.html,/claimOrder:/);
});

test('only the first matching dungeon victory offers the order payout',()=>{
  for(const [step,kind] of [[4,'gold'],[6,'xp'],[8,'chase'],[10,'mine']]){
    const {p,screen,runs,ui}=board();
    p.step=step;
    p.activities.journey={event:kind,cursor:10,goal:1,stones:500};
    const clear=()=>{
      ui.command('trial:'+kind);
      ui.result(runs.at(-1),{counters:1,vault:kind==='gold'?{hp:2,max:3}:null},'12.0');
    };
    clear();
    assert.match(screen.html,new RegExp('data-do="claimOrder:[0-9]+:'+kind+'"'));
    assert.doesNotMatch(screen.html,/연속 도전/);
    assert.ok(screen.html.includes('다음 층 도전'));
    clear();
    assert.doesNotMatch(screen.html,/claimOrder:/);
  }
});
