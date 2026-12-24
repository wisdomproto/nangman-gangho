import test from 'node:test';
import assert from 'node:assert/strict';
import {activities} from './activities.js';
import {fresh} from './progress.js';
import {complete, dungeon, rewardTicket, trials} from './economy.js';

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
  const cards=screen.html.match(/<section\b[^>]*>[\s\S]*?<\/section>/g);
  assert.equal(cards.length,Object.keys(trials).length);
  for(const [i,kind] of Object.keys(trials).entries()){
    const card=cards[i];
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
  ui.dungeons();
  assert.equal(p.activities.keys.chase,4);
  assert.equal((screen.html.match(/오늘 완료<\/span>/g)||[]).length,1);
  assert.match(screen.html,/흑풍채 광고 오늘 완료" disabled/);
});

test('Sweep shows its own reward before spending and leaves no receipt on other cards',()=>{
  const {p,screen,ui}=board();
  complete(p,'chase',1);
  const before=p.stones;
  ui.dungeons();
  assert.match(screen.html,/흑풍채 1층 소탕 · 열쇠 1개 · 소환석 1,000개/);
  ui.command('sweep:chase');
  assert.equal(p.stones-before,dungeon('chase',1).amount);
  assert.deepEqual(p.activities.keys,{gold:2,xp:2,chase:1,mine:2});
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
  assert.deepEqual(p.activities.keys,{gold:2,xp:2,chase:2,mine:2});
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
