import test from 'node:test';
import assert from 'node:assert/strict';
import {unlockedSheets,sharedArt,growthSheets} from './field-memory.js';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {forgeIndex} from './codex.js';
import {edgeTier,temperHint,weaponTier} from './temper.js';
import {releasedBlade} from './sword-gale.js';
import {pairs,solarBite,bladeSpeed} from './links.js';
import {reactionInfo} from './resonance.js';

test('Cold start defers every new sheet and unlocks only the needed families',()=>{
  const p=fresh();
  assert.deepEqual(unlockedSheets(p),[]);
  assert.ok(growthSheets.every(key=>!sharedArt(key)));
  p.forge[4]=22;
  assert.deepEqual(unlockedSheets(p),['temper-steel','chain-cinder']);
  p.forge[0]=8;p.owned[27]=p.owned[32]=1;
  assert.deepEqual(new Set(unlockedSheets(p)),new Set(growthSheets));
});

function arena(pairId,quiet=false){
  const p=fresh();
  p.auto=false;p.level=200;p.owned.fill(12);
  const pair=pairs.find(q=>q.id===pairId);
  if(pair){
    p.decks[0]=[pair.id,pair.partner,...Array(6).fill(null)];
    p.linkedArts[0]=[pair.id];
  }
  const g=new Battle(p);
  g.mobs=[];g.preview=true;g.reducedMotion=quiet;g.pet=null;
  g.status.attack=1;g.status.crit=0;g.cooldown=Infinity;
  const h=g.hero,log=[],fx=[],camp={};
  h.x=980;h.y=835;
  const enemy=(x,y=0,boss=false)=>{
    const e=g.spawn({x:h.x+x,y:h.y+y},0,boss,10);
    e.hp=e.max=1e7;e.next=Infinity;e.camp=camp;
    return e;
  };
  const hit=g.damage.bind(g),visual=g.visual.bind(g);
  g.damage=(e,n,id,impact)=>{
    const hp=e.hp;
    hit(e,n,id,impact);
    if(e.hp<hp)log.push({e,id,n,impact,at:g.time,loss:hp-e.hp});
  };
  g.visual=(...args)=>{
    const f=visual(...args);fx.push(f);return f;
  };
  const play=seconds=>{for(let i=0;i<Math.round(120*seconds);i++)g.tick(1/120)};
  const cast=e=>{g.cast(pairId,e);g.cooldown=Infinity};
  const reactions=kind=>log.filter(l=>l.impact?.reaction===kind);
  return {g,enemy,play,cast,h,log,reactions,fx};
}

test('Weapon look follows the active weapon family, not the highest forge level',()=>{
  assert.deepEqual([0,2,3,7,8,14,15,21,22,30].map(edgeTier),[0,0,1,1,2,2,3,3,4,4]);
  assert.match(temperHint(14),/\+15/);
  const p=fresh();p.forge=[3,30,30,30,15,22];
  for(const id of [0,6,12,18,24,30]){
    p.wear[0]=id;
    assert.equal(weaponTier(p),({0:1,4:3,5:4})[forgeIndex(0,id)]);
  }
  assert.equal(weaponTier(null),0);
});

test('Lightning shatters a frozen target, jumps to three distinct neighbours and does not freeze bosses',()=>{
  const {g,enemy,play,reactions}=arena();
  const e=enemy(60),a=enemy(168),b=enemy(273),c=enemy(370),d=enemy(479),boss=enemy(800,0,true);
  g.damage(boss,10,27);g.damage(boss,10,32);
  g.damage(e,10,27);g.damage(e,10,32);
  assert.equal(e.frozen,0);
  play(.42);
  assert.deepEqual(reactions('ice').map(h=>h.e),[e,a,b,c]);
  assert.ok(!boss.frozen&&!d.shocked);
  assert.ok(reactions('ice').every(l=>l.id===32));
});

test('Soaked enemies receive one bolt each, even in a crowd. A dry target and expired marks are ignored',()=>{
  const {g,enemy,play,reactions,fx}=arena();
  const wet=Array.from({length:36},(_,i)=>enemy(60+(i%6)*49,Math.floor(i/6)*53));
  const dry=enemy(575);
  for(const v of wet)g.damage(v,1,25);
  for(const v of wet)g.damage(v,1,42);
  play(.3);
  const bolts=reactions('rain');
  assert.equal(bolts.length,wet.length);
  assert.equal(new Set(bolts.map(l=>l.e)).size,wet.length);
  assert.ok(!bolts.some(l=>l.e===dry));
  assert.equal(fx.filter(f=>f.kind==='rain').length,7);
  assert.equal(fx.filter(f=>f.kind==='rain'&&f.lead).length,1);
  g.damage(dry,1,33);play(3.2);g.damage(dry,1,52);play(.31);
  assert.equal(reactions('rain').length,36);
});

test('Fire wind deals five moving pulses and pulls normal enemies, not bosses',()=>{
  const {g,enemy,play,reactions}=arena();
  const e=enemy(95),v=enemy(190,43),boss=enemy(188,-43,true);
  const start=v.x,anchor=boss.x;
  g.damage(e,5,37);g.damage(e,7,12);play(.22);
  assert.ok(v.x<start);assert.equal(boss.x,anchor);
  play(.94);
  assert.equal(reactions('gust').filter(l=>l.e===e).length,5);
  assert.equal(reactions('gust').filter(l=>l.e===boss).length,5);
});

test('Venom jumps to actual poisoned targets and its blasts do not seed further reactions',()=>{
  const {g,enemy,play,fx,reactions}=arena();
  const victims=[enemy(66),enemy(200),enemy(335)];
  for(const v of victims)g.damage(v,4,39);
  g.damage(victims[0],5,37);play(.7);
  assert.equal(fx.filter(f=>f.kind==='venom').length,3);
  assert.deepEqual(reactions('venom').map(l=>l.e),victims);
  assert.ok(!victims[1].burn&&!victims[2].burn);
  assert.ok(victims.every(v=>!v.venom));
});

test('A sword consumes up to three bleeding stacks in one directional cut. Render detail cannot change damage',()=>{
  for(const quiet of [false,true]){
    const {g,enemy,play,reactions}=arena(null,quiet);
    const e=enemy(103),across=enemy(105,126),beyond=enemy(237);
    for(let i=0;i<5;i++)g.damage(e,10,20);
    assert.equal(e.bleedStacks,3);
    g.damage(e,11,0);g.damage(e,11,0);play(.19);
    assert.deepEqual(reactions('rend').map(l=>l.e),[e,across]);
    assert.equal(reactions('rend')[0].n,196);
    assert.equal(e.bleedStacks,0);assert.equal(beyond.hp,beyond.max);
  }
});

test('A passive, burn tick, or wave change cannot start or carry a chain',()=>{
  const {g,enemy,play,reactions}=arena();
  const e=enemy(140);
  g.damage(e,2,39);
  for(const marker of [{periodic:true},{discipline:true},{setArt:0},{partner:1}])g.damage(e,1,37,marker);
  assert.ok(!g.reactionReady.venom);
  g.damage(e,2,37);
  assert.ok(g.reactionReady.venom);
  g.begin(true,false);play(.64);
  assert.equal(reactions('venom').length,0);
  assert.deepEqual(g.reactionReady,{});
  for(const id of [20,25,27,32,37,39,40,42,48,52])assert.ok(reactionInfo(id));
});

test('Lightning Cross uses one cast, an actual protected dash, two intersecting strokes, reverse current and a bolt',()=>{
  const {g,enemy,cast,h,play,log,fx}=arena(24);
  const v=enemy(141,0,true),start=h.x;
  cast(v);play(.23);
  assert.ok(h.x>start&&h.guard>g.time);
  play(.56);
  assert.ok(h.x>v.x);
  const hits=log.filter(l=>l.e===v),cuts=hits.filter(l=>l.id===24),steps=hits.filter(l=>l.id===52);
  assert.equal(cuts.length,2);
  assert.equal(steps.length,3);
  assert.equal(cuts[1].n,cuts[0].n*1.5);
  const echo=steps.find(l=>l.impact.echo);
  assert.equal(echo.n,steps[0].n*1.5);
  assert.ok(echo.at>cuts[1].at);
  assert.ok(hits.every(l=>l.impact.link==='뇌광십자'));
  assert.equal(g.cds[24],g.cds[52]);
  assert.equal(fx.filter(f=>f.type==='linkFocus').length,1);
  assert.equal(fx.filter(f=>f.flashStep).length,2);
});

test('The linked moons really return. Three claw strikes on a solo target reward the last hit',()=>{
  for(const id of [16,22]){
    const {enemy,cast,play,log}=arena(id);
    cast(enemy(123,0,true));play(1.2);
    const hits=log.filter(l=>l.id===(id===16?18:20));
    if(id===16)assert.ok(hits.some(l=>l.impact.pull)&&hits.some(l=>!l.impact.pull));
    else {assert.equal(hits.length,3);assert.equal(hits[2].n,hits[0].n*1.5)}
  }
});

test('The fan bends back, releases eight tracked blades and lands on actual target positions',()=>{
  const {enemy,cast,play,log,fx}=arena(40);
  const boss=enemy(290,0,true);
  cast(boss);play(2.4);
  const fan=fx.find(f=>f.type==='linkFan');
  assert.equal(fan.aims.length,8);
  assert.ok(fan.aims.every(a=>a?.enemy===boss&&a.landed));
  const hits=log.filter(l=>l.id===48);
  assert.equal(hits.length,8);
  assert.equal(new Set(hits.map(l=>l.at)).size,4);
  for(const [i,aim] of fan.aims.entries()){
    const p=releasedBlade(i,fan.age,fan.period,fan.dir,fan.radius,1/bladeSpeed(i),aim);
    assert.ok(Math.abs(p.x+fan.x-boss.x)<.01);
    assert.ok(Math.abs(p.y+fan.y-boss.y+23)<.01);
    assert.ok(Number.isFinite(p.angle));
    assert.ok(Math.abs(hits.find(l=>l.impact.index===i).at-fan.at-fan.duration/bladeSpeed(i))<.018);
  }
});

test('A dying target redirects the same falling sword within its camp',()=>{
  const {g,enemy,cast,play,fx}=arena(30);
  const first=enemy(132),next=enemy(206),stranger=enemy(130,43);
  stranger.camp={};
  cast(first);play(.39);
  const shot=fx.find(f=>f.kind==='sleet');
  assert.equal(shot.mark,first);first.hp=0;
  play(.32);
  assert.equal(shot.mark,next);
  assert.ok(Math.abs(shot.x-next.x)<25);
  assert.equal(g.state,'fight');
});

test('The fifth petal, third needle volley, sixth bonfire pulse and returning faults are real hits',()=>{
  for(const [id,part,count] of [[14,15,5],[31,33,4],[36,37,6],[44,50,1]]){
    const {enemy,cast,play,log}=arena(id);
    cast(enemy(119,0,true));play(3.5);
    const hits=log.filter(h=>h.id===part&&!h.impact?.periodic);
    assert.ok(hits.length>=count,id+' '+hits.length);
    if(id===31)assert.equal(hits.filter(h=>h.impact.needleBurst).length,1);
    if(id===36)assert.equal(hits.filter(h=>h.impact.last!==undefined).length,6);
    if(id===44)assert.ok(hits.some(h=>h.impact.last));
  }
});

test('Each solar blast has its own hit area, with one heal for the school of dragons',()=>{
  const {g,h,enemy,play}=arena();
  const e=enemy(150),east=enemy(303),outside=enemy(450);
  h.hp=1;
  const hit=[],f={dir:0,camp:e.camp,team:[],hit:v=>hit.push(v)};
  solarBite(g,e,f);play(.31);
  assert.equal(hit.filter(v=>v===e).length,3);
  assert.equal(hit.filter(v=>v===east).length,1);
  assert.ok(!hit.includes(outside));
  const hp=h.hp;
  solarBite(g,e,f);play(.31);
  assert.ok(hp>1);assert.equal(h.hp,hp);
});
