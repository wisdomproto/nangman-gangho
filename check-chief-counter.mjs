import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {relayFight,relayOutcome,recordRelay,crowned} from './relay.js';
import {rememberBattle,readHistory,totals} from './tactics.js';
import {fresh,reward} from './progress.js';
import {dashId} from './codex.js';
import {laneClear,remaining} from './challenge.js';
import {canFinish,perfectOpening} from './guard-break.js';
import {skipDefeat} from './boss-defeat.js';
import {threat} from './riposte.js';
import {counterInput,patterns,bonus,impactAt,beats,gold,offerCounter,showTime} from './chief-counter.js';

function gate(id,round=1,stage=10,live=true){
  const p=Object.assign(fresh(),{step:id*10+stage-1,path:1,round,auto:true});
  const g=new Battle(p,undefined,undefined,true,null,{live});
  for(let i=0;i<3;i++){g.mobs=[];laneClear(g)}
  const b=g.boss;
  g.time=g.lane.entry+.6;g.cooldown=Infinity;g.outfit=null;g.pet=null;
  g.hero.x=b.x-108;g.hero.y=b.y;
  b.hp=b.max=g.hero.hp=g.status.max=1000000;
  g.status.attack=1;g.status.crit=0;b.camp.awake=true;b.next=g.time+.1;
  advance(g,.31);
  return g;
}
function advance(g,seconds){
  for(let n=0;n<Math.ceil(seconds*120);n++)g.tick(1/120);
}
function at(g,time){advance(g,time-g.lane.parry.age)}
function solve(g){
  const q=g.lane.parry;
  const tap=n=>counterInput(g,'down',n);
  at(g,.6);
  switch(q.id){
    case 0:at(g,2.4);tap();break;
    case 1:counterInput(g,'move',q.dir*.62);break;
    case 2:tap();advance(g,.85);counterInput(g,'up');break;
    case 3:tap(q.answer);break;
    case 4:for(const beat of beats){at(g,beat-.3);tap()}break;
    case 5:for(let i=0;i<3;i++)tap(q.links.indexOf(i));break;
    case 6:counterInput(g,'move',q.safe);advance(g,.48);break;
    case 7:for(let i=0;i<5;i++)tap();break;
    case 8:at(g,showTime+.01);q.moons.forEach(tap);break;
    case 9:tap();advance(g,1.75);break;
  }
  assert.equal(q.result,'win',q.move.name);
}
test('the ten chapter counters cancel only the signature, then award poise exactly once on contact',()=>{
  for(const round of [1,2])for(const [i,move] of patterns.entries()){
    const g=gate(i,round),l=g.lane,q=l.parry,b=g.boss;
    assert.equal(q.move,move);assert.equal(threat(g),undefined);
    const before=[b.hp,g.hero.hp,g.time,remaining(g),g.cds[dashId]];
    const nextStrike=b.next;
    const other={boss:b,duel:{},impact:g.time+9};
    l.hazards.push(other);
    g.request(dashId);assert.ok(!g.hero.dash);
    solve(g);assert.ok(!b.cast);
    assert.deepEqual(l.hazards,[other]);
    advance(g,impactAt[i]-q.out-.03);
    assert.equal(l.poise.value,0);
    advance(g,.05);assert.equal(l.poise.value,bonus);
    assert.equal(counterInput(g,'down'),false);
    while(l.parry)g.tick(1/120);
    assert.deepEqual([b.hp,g.hero.hp,g.time,remaining(g),g.cds[dashId]],before);
    assert.equal(l.poise.value,bonus);
    assert.ok(!canFinish(g));
    assert.equal(b.next,round===2?Math.max(nextStrike,g.time+1.2):g.time+1.2);
    advance(g,3);
    assert.ok(!l.parry);
  }
});
test('a full meter after the counter gives the entire manual window, including with reduced motion',()=>{
  for(const quiet of [false,true]){
    const g=gate(9);
    g.lane.parry.quiet=quiet;
    g.lane.poise.value=.4;
    solve(g);
    while(g.lane.parry)g.tick(1/120);
    assert.ok(Math.abs(g.boss.brokenUntil-g.time-3)<1e-9);
    assert.ok(canFinish(g));g.request(dashId);
    assert.ok(g.lane.finishing);
    advance(g,1.57);
    assert.equal(g.boss.hp,880000);
  }
});
test('inactivity and skipping preserve every original impact, the deadline and dodge opportunity',()=>{
  for(let id=0;id<10;id++)for(const skip of [true,false]){
    const g=gate(id),l=g.lane,q=l.parry,cast=q.cast;
    const saved=[...l.hazards],t=g.time;
    if(skip)counterInput(g,'skip');
    else while(l.parry)g.tick(1/120);
    assert.equal(l.parry,null);assert.equal(g.time,t);
    assert.deepEqual(l.hazards,saved);
    assert.equal(g.boss.cast,cast);assert.equal(l.poise.value,0);
    assert.ok(cast.impact-g.time>.35);
    advance(g,.18);
    assert.ok(!l.parry);
    assert.equal(g.hero.hp,g.status.max);
    if(id===0)assert.equal(threat(g).duel,cast);
  }
});
test('bad or cancelled inputs cannot earn a win',()=>{
  for(let id=0;id<10;id++){
    const g=gate(id),q=g.lane.parry;
    at(g,.52);
    counterInput(g,'down',12);
    if(id===0||id===4){counterInput(g,'down');assert.equal(gold(q),false)}
    if(id===1)counterInput(g,'move',-q.dir*.73);
    if(id===2||id===9){
      counterInput(g,'down');advance(g,.83);counterInput(g,'cancel');counterInput(g,'up');
    }
    if(id===3)counterInput(g,'down',(q.answer+1)%5);
    if(id===5)for(const i of [2,0,0,2])counterInput(g,'down',q.links.indexOf(i));
    if(id===6){counterInput(g,'move',q.safe);advance(g,.2);counterInput(g,'move',.5)}
    if(id===7)for(let i=0;i<4;i++)counterInput(g,'down');
    if(id===8){
      counterInput(g,'down',q.moons[0]);assert.equal(q.hits,0);
      at(g,showTime+.02);counterInput(g,'down',(q.moons[0]+1)%3);
    }
    while(g.lane.parry)g.tick(1/120);
    assert.equal(q.result,'miss',id);assert.equal(g.lane.poise.value,0);
  }
});
test('midbosses, other trials, story seals and offline simulations cannot grant an opening',()=>{
  const g=gate(2);
  assert.ok(g.lane.parry);
  g.begin(true,false);
  assert.ok(!g.lane);
  const h=gate(9);
  h.boss.seal=h.time+2;advance(h,.02);
  assert.ok(!h.lane.parry);
  assert.equal(h.lane.poise.value,0);
  for(let i=0;i<10;i++){
    assert.ok(!gate(i,1,5).lane.parry);
    const offline=gate(i,1,10,false);
    assert.ok(!offline.lane.parry);
    offline.live=true;offline.trial={kind:'bounty'};
    offerCounter(offline,offline.boss);assert.ok(!offline.lane.parry);
  }
});

function breakChief(g,parry=true){
  if(parry)solve(g);else counterInput(g,'skip');
  while(g.lane.parry)g.tick(1/120);
  g.damage(g.boss,660000,-1,{discipline:true});
  advance(g,.1);
  if(g.info.map===9&&g.p.round===1){
    assert.ok(g.ally&&g.boss.seal>g.time);
    assert.ok(!g.lane.defeat&&!perfectOpening(g));
    advance(g,2.13);
  }
  assert.ok(canFinish(g)&&!perfectOpening(g));
  g.damage(g.boss,220000,-1,{discipline:true});
}

test('all ten chiefs can fall to a perfect finisher; each cut preserves its clock, credit and rolled gear',()=>{
  for(const id of patterns.keys()){
    const g=gate(id),sounds=[];
    g.sound=s=>sounds.push(s);
    g.p.path=id%4;
    breakChief(g);
    assert.ok(perfectOpening(g));
    const bag=structuredClone(g.p.bag),time=remaining(g);
    g.request(dashId);
    advance(g,1.65);
    const cut=g.lane.defeat;
    assert.equal(cut.id,id);assert.ok(cut.perfect);
    assert.equal(cut.amount,120000);assert.equal(g.kills,1);
    assert.equal(g.state,'clear');
    assert.equal(g.phase.rows.get('finisher')[1],120000);
    advance(g,3);
    assert.equal(g.state,'won');assert.equal(remaining(g),time);
    assert.equal(sounds.filter(s=>s==='up').length,1);
    assert.deepEqual(g.p.bag,bag);
    const {slot,id:item}=cut.drop;
    const loot=reward(g.p,cut.drop);
    assert.deepEqual(loot[0],cut.drop);
    assert.equal(g.p.bag[slot][item],bag[slot][item]+1);
    assert.equal(loot.find(e=>e.kind==='coins').qty,150);
    g.begin(true,true);
    assert.ok(!g.lane.defeat&&!g.lane.counteredBoss);
  }
});

test('winning the prompt alone, skipping it, or a nonlethal finisher cannot award a perfect defeat',()=>{
  for(const method of ['ordinary','skip','survived']){
    const g=gate(4),b=g.boss;
    breakChief(g,method!=='skip');
    if(method==='skip'){
      assert.ok(!perfectOpening(g));g.request(dashId);
    }else{
      if(method==='survived'){
        b.hp++;assert.ok(!perfectOpening(g));
        g.request(dashId);advance(g,1.57);
        assert.equal(b.hp,1);assert.ok(!g.lane.defeat);
      }
      g.damage(b,120000,-1,{discipline:true});
    }
    advance(g,1.6);
    assert.equal(g.lane.defeat.perfect,false);
    assert.equal(g.kills,1);
  }
});

test('skipping the celebration hands the same item to settlement and never repeats the victory sound',()=>{
  const g=gate(1,2),sounds=[];
  g.sound=s=>sounds.push(s);
  breakChief(g);
  g.request(dashId);advance(g,1.52);
  const cut=g.lane.defeat;
  assert.ok(cut.perfect&&!skipDefeat(g));
  advance(g,.55);
  assert.ok(skipDefeat(g));advance(g,.03);
  assert.equal(g.state,'won');assert.equal(g.kills,1);
  assert.ok(!skipDefeat(g));advance(g,4);
  assert.equal(sounds.filter(s=>s==='up').length,1);
  assert.deepEqual(reward(g.p,cut.drop)[0],cut.drop);
});

test('reduced motion keeps the result; midboss and simulation clears keep their original timing',()=>{
  const g=gate(2);
  g.reducedMotion=true;breakChief(g);g.request(dashId);
  advance(g,.87);
  assert.ok(g.lane.defeat.quiet&&g.lane.defeat.perfect);
  advance(g,.82);assert.equal(g.state,'won');
  for(const h of [gate(0,1,5),gate(0,1,10,false)]){
    h.damage(h.boss,1e8,-1,{discipline:true});advance(h,.12);
    assert.ok(!h.lane.defeat);
    assert.equal(h.finish,h.lane.stop+.75);
  }
});

function nextRelay(p,run){
  const g=new Battle(p,undefined,undefined,true,relayFight(p,run),{live:true});
  g.cooldown=Infinity;
  advance(g,2);
  assert.ok(g.lane.parry);
  return g;
}
test('one ten-chief relay carries health and temporary attack, stores one report and pays no campaign drops',()=>{
  const p=Object.assign(fresh(),{round:2,step:20,level:170,path:1});
  const snapshot=structuredClone(p);
  let run,attack,damage=0;
  for(let i=0;i<10;i++){
    const g=nextRelay(p,run),b=g.boss;
    assert.equal(g.mobs.length,1);
    assert.equal(g.route,'boss');
    assert.equal(g.info.map,i);
    assert.equal(g.lane.parry.id,i);
    assert.equal(b.chief.map,i);
    assert.equal(g.hero.hp,Math.round(g.status.max*(run?.life??1)));
    attack??=g.status.attack;
    g.refresh();
    assert.equal(g.status.attack,attack*(1+i*.08));
    g.hero.hp=Math.round(g.status.max*.5);
    solve(g);
    while(g.lane.parry)g.tick(1/120);
    const hp=g.hero.hp;
    g.damage(b,1e10,0);
    g.damage(b,1e10,0,{periodic:true});
    g.damage(b,1e10,0,{partner:1});
    advance(g,.4);
    assert.ok(perfectOpening(g));
    assert.equal(b.hp,b.max*.12);
    g.request(dashId);
    advance(g,5);
    assert.equal(g.state,'won');
    assert.ok(g.lane.defeat.perfect);
    assert.equal(g.lane.defeat.drop,null);
    damage+=b.max;
    rememberBattle(g,true);
    run={...relayOutcome(g),report:g.lastReport};
    assert.equal(run.recovered,i===9?0:Math.round(g.status.max*.15));
    assert.equal(run.life,(hp+run.recovered)/g.status.max);
    assert.equal(recordRelay(p,run,()=>true).unlocked,i===9);
    assert.equal(crowned(p.relay),i===9);
    assert.equal(p.battleLog.length,1);
    assert.equal(p.battleLog[0].phases.length,i+1);
    if(i===9){
      g.begin(true);
      assert.equal(g.status.attack,attack);
      assert.equal(g.relay,false);
    }
  }
  assert.equal(relayFight(p,run),null);
  const [report]=readHistory(JSON.parse(JSON.stringify(p.battleLog)));
  assert.ok(report.won);
  assert.equal(totals(report.phases).damage,damage);
  assert.equal(report.counters,10);
  assert.ok(report.phases.every(f=>f.perfect));
  for(const key of ['step','round','bag','coins','stones','xp','activities','wear','kills'])
    assert.deepEqual(p[key],snapshot[key]);
});

test('relay overkill protection expires after one manual window and a skipped parry cannot earn perfect',()=>{
  const p=Object.assign(fresh(),{round:2,step:20});
  for(const read of [true,false]){
    const g=nextRelay(p),b=g.boss;
    if(read)solve(g);else counterInput(g,'skip');
    while(g.lane.parry)g.tick(1/120);
    g.hero.hp=100;
    g.damage(b,1e10,0);
    if(read){
      advance(g,1.88);
      assert.ok(perfectOpening(g));
      advance(g,.45);
      assert.ok(!canFinish(g));
      g.damage(b,1e10,0);
    }
    advance(g,3);
    assert.equal(g.state,'won');
    const run=relayOutcome(g);
    assert.deepEqual(run.marks,[false]);
    assert.equal(run.recovered,0);
    assert.equal(nextRelay(p,run).hero.hp,100);
  }
});
