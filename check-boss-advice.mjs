import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {activeDeck} from './codex.js';
import {artRole} from './masters.js';
import {laneClear,reviveGate} from './challenge.js';
import {dungeon} from './economy.js';
import {battleReport,trackDamage} from './tactics.js';
import {bossDiagnosis,retryPlan} from './boss-advice.js';
import {compareRetries} from './boss-replay.js';
import {adviceCard,showAdvice} from './boss-advice-ui.js';

function setup(){
  const p=fresh();
  p.step=59;p.round=2;p.level=218;p.owned.fill(15);p.auto=true;
  p.preset=0;p.routes={hunt:0,gate:1,boss:2};
  p.decks[1]=[12,13,15,21,23,25,29,42];
  p.decks[2]=[17,19,22,20,4,3,2,47];
  p.linkedArts=[[],[12],[17,22]];
  return p;
}
const gate=(p,retry)=>new Battle(p,undefined,undefined,true,null,{live:true,retry});
function finalWave(g){
  trackDamage(g.phase,2,999999,{},false);
  for(let i=1;i<=3;i++){
    g.time=g.lane.entry+4*i;
    g.mobs.length=0;laneClear(g);
  }
  assert.ok(g.boss);
  trackDamage(g.phase,2,200,{},false);
  trackDamage(g.phase,47,100,{},false);
  trackDamage(g.phase,-1,700,{},false);
}
function lose(g,reason='시간 초과'){
  g.state='lost';g.time=g.lane.finish;g.reason=reason;
  return bossDiagnosis(g);
}
test('Only the failed boss phase contributes and both halves of existing combos stay put',()=>{
  const p=setup(),g=gate(p);
  assert.equal(bossDiagnosis(g),null);
  finalWave(g);
  const review=lose(g);
  assert.equal(review.preset,2);
  assert.equal(review.route,'boss');
  assert.equal(review.shares[6],.2);
  assert.equal(review.shares[7],.1);
  assert.ok(review.options.length>1);
  for(const option of review.options){
    assert.deepEqual(option.slice(0,4),[17,19,22,20]);
    assert.equal(new Set(option).size,8);
  }
  const retry=retryPlan(p,review,0);
  assert.deepEqual(retry.deck.slice(6),[26,6]);
  const html=adviceCard(review,{count:3,before:0,after:2},retry);
  assert.match(html,/7·8번 칸.*30%/);
  assert.match(html,/탄지신통/);assert.match(html,/쌍룡연환장/);
  assert.match(html,/기존 0승 → 추천 2승/);
  assert.doesNotMatch(adviceCard(review,{index:-1},null),/data-do="retryArts"/);
});

test('Show just the missed input from this fight and retain it after the replay returns',()=>{
  const g=gate(setup());finalWave(g);
  assert.equal(lose(g).opening,null);
  g.lane.counterSeen=true;
  const counter=lose(g);
  assert.equal(counter.opening.move,'counter');
  assert.match(adviceCard(counter),/사슬을 1 → 2 → 3/);
  g.boss.brokenUntil=g.time-1;
  const finish=lose(g);
  assert.equal(finish.opening.move,'finish');
  const html=adviceCard(finish,{count:3,before:0,after:2},retryPlan(g.p,finish,0));
  assert.match(html,/마무리.*12%/);
  assert.doesNotMatch(html,/사슬을/);
  g.lane.usedFinish=true;g.lane.counteredBoss=g.boss;
  assert.equal(lose(g).opening,null);
});

test('On the second campaign a trained duel art gets two different slots tested within the existing budget',()=>{
  const p=setup();
  p.owned[30]=231; // Lv.21, ahead of the new high-rarity arts.
  p.autoArts[51]=false;
  const g=gate(p);finalWave(g);
  const plan=lose(g);
  assert.ok(plan.options.length<=7);
  assert.ok(plan.options.every(row=>!row.includes(51)));
  const used=plan.options.map(row=>row.indexOf(30)).filter(i=>i>=0);
  assert.ok(new Set(used).size>=2);
  for(const i of plan.options.keys())assert.ok(retryPlan(p,plan,i));
});

test('A slow escort phase can borrow a sweep, then hands the unchanged deck back at the boss',()=>{
  const p=setup();p.step=79;p.routes.gate=2;
  p.decks[2]=[17,19,22,20,51,53,48,4];
  p.owned[45]=66;p.owned[41]=78;
  const g=gate(p);finalWave(g);
  const before=structuredClone(p);
  assert.equal(lose(g).packStart,null);
  g.phase.at=17;
  const review=lose(g);
  assert.ok(review.packStart>0&&review.options.length<=7);
  const pack=retryPlan(p,review,review.packStart);
  assert.equal(pack.route,'gate');
  assert.deepEqual(pack.deck.slice(0,4),p.decks[2].slice(0,4));
  assert.equal(artRole(pack.changes[0].after),'소탕');
  const html=adviceCard(review,{count:3,before:0,after:2},pack);
  assert.match(html,/앞 무리 소탕에 17\.0초/);
  assert.match(html,/이번 소탕전만/);
  assert.doesNotMatch(html,/보스전 직접 피해/);
  const retry=gate(p,pack);
  assert.deepEqual(activeDeck(retry.loadout),pack.deck);
  finalWave(retry);
  assert.deepEqual(activeDeck(retry.loadout),p.decks[2]);
  assert.deepEqual(p,before);
  p.routes.boss=1;assert.equal(retryPlan(p,review,review.packStart),null);
  p.routes.boss=2;p.routes.gate=0;assert.equal(retryPlan(p,review,review.packStart),null);
  assert.equal(lose(g).packStart,null);
});

test('One suggested rematch keeps packs, saved decks, links, route settings and the next battle unchanged',()=>{
  const p=setup(),g=gate(p);
  finalWave(g);
  const review=lose(g),retry=retryPlan(p,review,0);
  const before=structuredClone(p);
  g.begin(true,true,null,undefined,retry);
  assert.deepEqual(activeDeck(g.loadout),p.decks[1]);
  finalWave(g);
  assert.deepEqual(activeDeck(g.loadout),retry.deck);
  assert.deepEqual(g.links.map(q=>q.id),[17,22]);
  assert.deepEqual(battleReport(g).phases.at(-1).arts,retry.deck);
  const next=lose(g);
  assert.ok(next.options.every(ids=>ids.join()!==retry.deck.join()));
  assert.ok(reviveGate(g));g.refresh();
  assert.deepEqual(activeDeck(g.loadout),retry.deck);
  g.begin(true,true);
  finalWave(g);
  assert.deepEqual(activeDeck(g.loadout),p.decks[2]);
  g.begin(true);
  assert.deepEqual(activeDeck(g.loadout),p.decks[0]);
  assert.deepEqual(p,before);
});

test('A pack timeout uses the gate preset only, mid-boss deaths use survival and ordinary fights stay untouched',()=>{
  const p=setup();p.step=54;
  const review=lose(gate(p));
  assert.equal(review.focus,'무리 소탕');
  const retry=retryPlan(p,review,0);
  assert.equal(retry.route,'gate');
  const g=gate(p,retry);
  assert.deepEqual(activeDeck(g.loadout),retry.deck);
  finalWave(g);
  assert.deepEqual(activeDeck(g.loadout),p.decks[2]);
  const survival=lose(g,'체력 소진');
  assert.equal(survival.focus,'생존');
  assert.ok(survival.options[0].includes(8));
  p.step=51;
  assert.equal(lose(gate(p)),null);
  assert.equal(lose(new Battle(p,undefined,undefined,true,dungeon('xp',5),{live:true})),null);
});

test('No unlearned, disabled, dormant or newly locked art and no stale offers',()=>{
  const p=setup();p.level=15;
  p.decks[2]=[17,19,22,20,null,26,42,47];
  p.owned.fill(0);for(const i of [17,19,22,20,26,42,47,6])p.owned[i]=6;
  p.autoArts[6]=false;
  let g=gate(p);finalWave(g);
  assert.deepEqual(lose(g).options,[]);
  p.autoArts[6]=true;
  const a=lose(g),plan=retryPlan(p,a,0);
  assert.deepEqual(plan.deck,[17,19,22,20,6,26,42,47]);
  p.autoArts[6]=false;assert.equal(retryPlan(p,a,0),null);
  p.autoArts[6]=true;p.step++;assert.equal(retryPlan(p,a,0),null);
  p.step--;p.routes.boss=1;assert.equal(retryPlan(p,a,0),null);
  p.routes.boss=2;p.decks[2][4]=12;assert.equal(retryPlan(p,a,0),null);
});

test('Rehearsals are repeatable, isolated and do not spend or save any progress',()=>{
  const p=setup(),g=gate(p);
  finalWave(g);const review=lose(g),before=structuredClone(p),random=Math.random;
  review.options=review.options.slice(0,1);
  const a=compareRetries(p,review);
  assert.deepEqual(compareRetries(p,review),a);
  assert.equal(a.count,3);
  assert.equal(Math.random,random);
  assert.deepEqual(p,before);
  assert.equal(compareRetries(p,{...review,options:[]}).index,-1);
});

test('Closing the sheet cancels work and ignores late replies',()=>{
  const p=setup(),g=gate(p);finalWave(g);
  let w;
  const old=globalThis.Worker;
  globalThis.Worker=class{
    constructor(){w=this}
    postMessage(data){this.data=data}
    terminate(){this.done=true}
  };
  try{
    const host={isConnected:true},advice=showAdvice(host,p,lose(g));
    const loading=host.innerHTML;
    assert.equal(advice.take(),null);
    advice.dismiss();
    assert.ok(w.done);
    w.onmessage({data:{index:0,count:3,before:0,after:3}});
    assert.equal(host.innerHTML,loading);
    assert.equal(advice.take(),null);
  }finally{if(old)globalThis.Worker=old;else delete globalThis.Worker}
});
