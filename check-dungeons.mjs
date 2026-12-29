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
    view:{querySelector:selector=>selector.includes('climb:')?button:null},
    launch:d=>runs.push(d)});
  return {p,screen,runs,ui};
}

test('Gangho shows one ad and one free challenge per dungeon with no global controls',()=>{
  const {p,screen,ui}=board();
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

test('a blocked chapter links to both requirements and shows the optional ad after training',()=>{
  const {p,ui,screen}=board();
  p.step=40;
  ui.command('entry');
  assert.match(screen.html,/연무탑 6층/);
  assert.match(screen.html,/data-do="jobs:daily"/);
  assert.match(screen.html,/data-do="dungeons:xp"/);
  assert.doesNotMatch(screen.html,/offer:seal/);
  p.activities.daily.claimed={kill:1,draw:1};
  complete(p,'xp',1);
  ui.command('entry');
  assert.match(screen.html,/강호패 1 \/ 7/);
  assert.match(screen.html,/data-do="offer:seal"/);
  ui.command('offer:seal');
  assert.match(screen.html,/data-do="watch:seal"/);
  assert.match(screen.html,/data-do="entry"/);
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
    clear();
    assert.doesNotMatch(screen.html,/claimOrder:/);
  }
});
