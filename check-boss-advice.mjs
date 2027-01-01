import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {activeDeck} from './codex.js';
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
