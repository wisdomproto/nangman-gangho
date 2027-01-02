import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {activeDeck,dashId} from './codex.js';
import {laneClear} from './challenge.js';
import {damageZone,dodgeSignal,threat,onBeat,counterSpeed,windowSeconds,opening} from './riposte.js';
import {sourceName} from './damage-source.js';

const tick=g=>g.tick(1/120);
function advance(g,seconds){
  const target=g.time+seconds;
  for(let i=0;i<600&&g.state==='fight'&&g.time<target;i++)tick(g);
}

// Skip the first three packs, then use the actual keeper and chief scripts.
// Disable ordinary attacks to isolate the damage from the manual input.
function warning(path=0,step=9,lead=.1,round=1){
  const p=Object.assign(fresh(),{path,step,round,auto:true});
  const g=new Battle(p,undefined,undefined,true,null,{live:true});
  for(let i=0;i<3;i++){g.mobs=[];laneClear(g)}
  const b=g.boss,h=g.hero;
  g.time=g.lane.entry+.5;
  b.camp.awake=true;b.next=g.time+.12;
  h.x=b.x-108;h.y=b.y;
  g.cooldown=Infinity;g.pet=null;g.outfit=null;
  h.hp=g.status.max=b.hp=b.max=100000;
  for(let i=0;i<1800;i++){
    tick(g);
    const z=threat(g);
    if(z&&z.impact-g.time<=lead)return g;
  }
  throw new Error('Missing telegraph for '+step);
}

test('auto battle still takes the normal hit, and an early dodge only gives ordinary protection',()=>{
  const auto=warning();
  advance(auto,.5);
  assert.ok(auto.hero.hp<100000);
  assert.equal(auto.boss.hp,100000);
  const g=warning(0,9,windowSeconds+.06);
  assert.ok(!onBeat(g,threat(g)));
  g.input.x=-1;
  g.request(dashId);
  assert.ok(!g.lane.dodge);
  assert.ok(g.hero.guard>g.time);
  advance(g,.55);
  assert.equal(g.hero.hp,100000);
  assert.equal(g.boss.hp,100000);
  assert.ok(!g.boss.openUntil);
});

test('the gold window lasts 450ms, only before impact with a ready dash',()=>{
  const g=warning(),z=threat(g);
  assert.equal(windowSeconds,.45);
  assert.ok(onBeat(g,{impact:g.time+windowSeconds}));
  assert.ok(!onBeat(g,{impact:g.time+windowSeconds+.0001}));
  assert.ok(!onBeat(g,{impact:g.time}));
  const x=g.hero.x;
  g.hero.x-=550;
  assert.equal(threat(g),undefined);
  g.hero.x=x;g.trial={kind:'xp'};
  assert.equal(threat(g),undefined);
  g.trial=null;
  assert.equal(threat(g),z);
  g.cds[dashId]=g.time+.2;
  g.request(dashId);
  assert.ok(!g.lane.dodge);
  g.cds[dashId]=0;
  g.request(dashId);
  assert.equal(g.lane.dodge.zone,z);
  g.boss.seal=g.time+1;
  advance(g,.6);
  assert.ok(!g.lane.dodge&&!g.lane.riposte&&!g.boss.openUntil);
  assert.equal(g.boss.hp,100000);
});

test('30 fps: a tap nine frames after the signal counters each keeper and chapter chief',()=>{
  for(const round of [1,2])for(let step=4;step<100;step+=5){
    const g=warning(step%4,step,.6,round);
    const frame=()=>{for(let i=0;i<4;i++)tick(g)};
    for(let i=0;i<30&&!g.lane.goldZone;i++)frame();
    const z=dodgeSignal(g);
    assert.ok(z&&onBeat(g,z),'missing signal at '+step);
    for(let i=0;i<9;i++)frame();
    assert.equal(dodgeSignal(g),z);
    g.request(dashId,false);
    assert.equal(g.lane.dodge?.zone,z);
    advance(g,.75);
    assert.equal(g.hero.hp,100000);
    assert.equal(g.boss.hp,95000);
  }
});

test('the first gold frame protects the impact and does not spend a queued art before the counter',()=>{
  const g=warning(1,34,windowSeconds),z=dodgeSignal(g);
  assert.ok(z&&z.impact-g.time>.44);
  g.request(dashId,false);
  g.cooldown=0;
  const [id]=activeDeck(g.loadout);
  g.request(id);
  assert.equal(g.pending,id);
  advance(g,.31);
  assert.equal(g.cds[id],0);
  assert.equal(g.boss.hp,100000);
  advance(g,.18);
  assert.equal(g.hero.hp,100000);
  assert.ok(g.lane.riposte);
});

test('a last-instant cooldown never flashes an unreadable cue or grants a late counter',()=>{
  const g=warning(0,34,.6),z=threat(g);
  g.cds[dashId]=z.impact-.09;
  advance(g,.54);
  assert.equal(threat(g),z);
  assert.equal(dodgeSignal(g),undefined);
  advance(g,.1);
  g.request(dashId,false);
  assert.ok(!g.lane.dodge);
});

test('an overlapping, earlier blast cannot steal an advertised beat in the 4-5 flurry',()=>{
  const g=warning(1,34,windowSeconds),z=dodgeSignal(g);
  const earlier={...z,impact:g.time+.18};
  g.lane.hazards.unshift(earlier);
  tick(g);
  assert.equal(dodgeSignal(g),z);
  advance(g,.3);
  assert.ok(earlier.hit);
  assert.equal(dodgeSignal(g),z);
  g.request(dashId,false);
  assert.equal(g.lane.dodge.zone,z);
  advance(g,.7);
  assert.equal(g.boss.hp,95000);
});

test('only auto movement gets leeway on a live, already lit zone, without enlarging the damage area',()=>{
  const g=warning(1,34,windowSeconds),z=dodgeSignal(g);
  g.hero.y=z.y+z.r+g.hero.r*.32+12;
  assert.ok(!damageZone(z,g.hero));
  assert.equal(dodgeSignal(g),z);
  g.input.y=1;
  assert.equal(threat(g),undefined);
  g.input.y=0;g.p.auto=false;
  assert.equal(threat(g),undefined);
  g.p.auto=true;
  g.lane.hazards=g.lane.hazards.filter(h=>h!==z);
  assert.equal(threat(g),undefined);
  g.request(dashId,false);
  assert.ok(!g.lane.dodge);
});

test('all four paths share a fixed damage budget and strike count even at 100% crit',()=>{
  for(const step of [4,9])for(const path of [0,1,2,3]){
    const g=warning(path,step),b=g.boss;
    g.status.crit=1;
    g.request(dashId);
    advance(g,.12);
    const a=g.lane.riposte;
    assert.equal(a.path,path);
    const x=b.x;
    assert.equal(b.hp,b.max);
    assert.ok(counterSpeed(g)<.5);
    advance(g,.36);
    assert.equal(g.hero.hp,100000);
    assert.equal(b.hp,95000);
    assert.equal(b.x,x);
    if(path===1)assert.ok((g.hero.x-b.x)*Math.cos(b.angle)<0);
    if(path===3)assert.ok(Math.abs(g.hero.x-b.x)>145);
    assert.deepEqual(g.phase.rows.get('riposte'),['riposte',5000,path===2?3:1,0]);
    assert.equal(sourceName('riposte',g.p),'완벽 회피 · 반격');
    assert.ok(g.cds[dashId]>g.time);
    advance(g,.3);
    assert.ok(!g.lane.riposte);
  }
});

test('only one counter per cast, only its remaining blows are interrupted, opening expires',()=>{
  const g=warning(),z=threat(g),b=g.boss;
  const next={...z,impact:z.impact+1.8,duel:{...z.duel}};
  const later={...z,impact:z.impact+.24};
  g.lane.hazards.push({...z},later,next);
  g.status.attack=100;g.status.crit=0;
  g.reducedMotion=true;
  g.request(dashId);
  advance(g,.18);
  assert.ok(g.lane.riposte);
  assert.equal(counterSpeed(g),1);
  assert.ok(g.lane.hazards.includes(next)&&!g.lane.hazards.includes(later));
  advance(g,.45);
  assert.equal(b.hp,95000);
  g.damage(b,1,-1,{discipline:true});
  assert.equal(b.hp,94865);
  advance(g,opening-.5);
  assert.ok(g.time>b.openUntil);
  g.damage(b,1,-1,{discipline:true});
  assert.equal(b.hp,94765);
});

test('a lethal riposte ends the gate, no action survives into the next fight',()=>{
  const g=warning(2);
  g.boss.hp=900;g.second=true;
  g.request(dashId);
  advance(g,.5);
  assert.equal(g.state,'clear');
  assert.deepEqual(g.phase.rows.get('riposte'),['riposte',900,1,0]);
  assert.ok(!g.lane.riposte);
  g.begin(true,false);
  assert.equal(threat(g),undefined);
  assert.equal(counterSpeed(g),1);
});

test('first contact of each chapter boss and keeper is playable on both journeys',()=>{
  for(const round of [1,2])for(let map=0;map<10;map++)for(const stage of [4,9]){
    const g=warning(map%4,10*map+stage,.1,round);
    g.request(dashId);
    advance(g,.8);
    assert.equal(g.hero.hp,100000);
    assert.equal(g.boss.hp,95000);
  }
});

test('a flurry cannot bypass the protected phase transition at 10-10',()=>{
  const g=warning(2,99),b=g.boss;
  b.hp=55000;
  g.request(dashId);
  advance(g,.9);
  assert.ok(g.second&&g.ally&&b.seal>g.time);
  assert.equal(b.hp,55000-Math.round(5000/3));
  assert.ok(!g.lane.riposte);
  assert.deepEqual(g.phase.rows.get('riposte'),['riposte',1667,1,0]);
});
