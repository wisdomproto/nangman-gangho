import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {laneClear,resolve,challengeStats,chapterStats} from './challenge.js';
import {chapterBoss} from './chiefs.js';
import {castDuel} from './duel.js';
import {fieldHealth} from './hunt.js';
import {fresh,save,restore,reward} from './progress.js';
import {dungeon,gateXP,levelXP} from './economy.js';
import {lessonGear,combatLevel,temperArt,tempered} from './codex.js';
import {cursesFor,invasions,invasionCount,talismans,wearTalisman} from './invasion.js';

function road(step,round=2){
  return new Battle({...fresh(),round,step,invasionSeed:43},undefined,undefined,true);
}
function chief(step,round=2){
  const g=road(step,round);
  for(let i=0;i<3;i++){
    g.mobs.length=0;
    assert.equal(laneClear(g),false);
  }
  g.boss.x=g.hero.x+100;
  return g;
}
test('All ten corrupted chiefs open with distinct, telegraphed attacks and a second phase',()=>{
  const unique=new Set();
  for(let map=0;map<10;map++){
    const step=map*10+9,g=chief(step),e=g.boss;
    assert.ok(e.invaded);
    assert.equal(e.chief.arts.length,chapterBoss(map).arts.length+1);
    const a=castDuel(g,e);
    assert.equal(a.art.name,invasions[map][0]);
    assert.ok(a.beats.length>=4);
    const zones=g.lane.hazards;
    unique.add(JSON.stringify(zones.map(z=>[z.effect,z.impact,z.dir,z.x,z.ex])));
    assert.ok(zones.every((z,i)=>z.at<z.impact&&(!i||zones[i-1].impact<=z.impact)&&z.power>0));
    assert.equal(a.last,zones.at(-1).impact);
    g.time=a.impact-.001;
    resolve(g);
    assert.ok(!zones.some(z=>z.hit));
    g.time=a.impact;resolve(g);
    assert.ok(zones[0].hit);
    g.second=true;g.lane.turn=0;
    const revenge=castDuel(g,e);
    assert.ok(revenge.art.rage&&revenge.beats.length>a.beats.length);
    assert.ok(!chief(step,1).boss.invaded);
  }
  assert.equal(unique.size,10);
});
test('Curses add real attacks and stay fixed between retries in the same round',()=>{
  const pairs=new Set();
  for(let m=0;m<10;m++){
    const step=m*10+9,g=chief(step,3);
    const a=castDuel(g,g.boss);
    pairs.add(a.art.curses.join('/'));
    assert.deepEqual(cursesFor(g.p,m),chief(step,3).boss.chief.arts.at(-1).curses);
    assert.equal(new Set(a.art.curses).size,2);
    assert.equal(cursesFor({...g.p,round:4},m).length,3);
    const normal=chief(step);
    assert.equal(a.beats.length,castDuel(normal,normal.boss).beats.length+2);
  }
  assert.ok(pairs.size>2);
});
test('Four waves, one elite per pack, unchanged time limit and isolated trials',()=>{
  for(let map=0;map<10;map++){
    const step=map*10,g=road(step);
    assert.ok(g.total>180);
    assert.equal(g.total,invasionCount(map));
    assert.equal(g.lane.span,30);
    for(let i=0;i<4;i++){
      const elite=g.mobs.filter(e=>e.eliteKind!=null);
      assert.equal(elite.length,1);
      assert.equal(elite[0].eliteKind,(step+i)%3);
      g.mobs.length=0;
      assert.equal(laneClear(g),i===3);
    }
    assert.ok(chief(step+4).boss.invaded);
    assert.ok(!road(step,1).mobs.some(e=>e.eliteKind!=null));
    assert.ok(challengeStats(step,2).common<challengeStats(step+9,2).common);
    assert.ok(fieldHealth(step,2)[1]>fieldHealth(step,1)[1]);
  }
  const p={...fresh(),round:3,step:99};
  const hunt=new Battle(p);
  assert.ok(hunt.mobs.some(e=>e.eliteKind!=null));
  const run=dungeon('xp',18);
  const duel=new Battle(p,undefined,undefined,true,run);
  assert.deepEqual(duel.lane.groups,run.groups);
  assert.ok(duel.mobs.every(e=>e.eliteKind==null&&!e.invaded));
});
test('round two puts pressure on one captain per wave and scales its chief independently from curses',()=>{
  for(let map=0;map<10;map++){
    const step=10*map,normal=challengeStats(step,2),mid=challengeStats(step+4,2),last=challengeStats(step+9,2);
    assert.ok(normal.common<normal.captain&&normal.captain<mid.captain&&mid.captain<mid.boss);
    assert.ok(last.captain<last.boss&&mid.boss<last.boss);
    if(map)assert.ok(challengeStats(step-1,2).boss<last.boss);
    const g=road(step+9);
    for(let wave=0;wave<3;wave++){
      const elite=g.mobs.filter(m=>m.eliteKind!=null);
      assert.equal(elite.length,1);
      const c=elite[0];
      assert.equal(c.hp,Math.ceil(last.captain*(c.eliteKind===0?1.2:1)));
      assert.ok(g.mobs.some(m=>m.hp===last.common));
      g.mobs.length=0;laneClear(g);
    }
    assert.equal(g.boss.hp,last.boss);
    const cursed=challengeStats(step+9,3);
    assert.ok(last.boss<cursed.boss&&last.attack<cursed.attack&&last.common<cursed.common);
    assert.equal(cursed.captain,undefined);
  }
  assert.equal(challengeStats(99,2).boss,360000000);
  assert.equal(challengeStats(99,3).boss,363680000);
});

test('only the twenty second-journey bosses get tougher, with the same escorts and curse curve',()=>{
  const oldChief=[44,61,81,108,130,156,192,238,282,350];
  const captains={49:14500000,59:17600000,69:26000000};
  for(let step=0;step<100;step++){
    const base=chapterStats(step,2),gate=challengeStats(step,2);
    assert.deepEqual(challengeStats(step,3),chapterStats(step,3));
    if(step%5!==4){
      assert.deepEqual(gate,base);
      continue;
    }
    const {boss,bossPower,...escort}=gate;
    const {boss:original,...pack}=base;
    assert.deepEqual(escort,{...pack,captain:captains[step]??pack.captain});
    const mid=step%10===4;
    assert.ok(boss>(mid?original:oldChief[Math.floor(step/10)]*1e6));
    assert.ok(boss<challengeStats(step,3).boss);
    assert.ok(bossPower>1);
    if(mid)assert.ok(bossPower<challengeStats(step+5,2).bossPower);
    assert.equal(chief(step).boss.max,boss);
  }
});

test('round two multiplies the boss hit once, with the original impact time and dodge area',()=>{
  for(const round of [1,2,3])for(const step of [4,9,54,59,94,99]){
    const g=chief(step,round),b=g.boss,h=g.hero;
    const powers=[];
    g.hurtHero=power=>powers.push(power);
    const zone={boss:b,at:0,impact:2,duration:.3,x:h.x,ex:h.x,y:h.y,r:35,power:.5};
    g.lane.hazards=[{...zone},{...zone,boss:{hp:100}},{...zone,y:h.y+200}];
    g.time=1.99;resolve(g);
    assert.deepEqual(powers,[]);
    g.time=2;resolve(g);resolve(g);
    const multiplier=round===2?challengeStats(step,round).bossPower:1;
    assert.deepEqual(powers,[14*multiplier,14]);
  }
});

test('Drops, first auto equip, subsequent selection, and tempering survive reload without duplicate rewards',()=>{
  let data;
  globalThis.localStorage={setItem:(_,s)=>data=s,getItem:()=>data};
  const p={...fresh(),round:2,step:0};
  assert.equal(wearTalisman(p,1),false);
  for(let i=0;i<100;i++){
    p.step=i;
    const drops=reward(p);
    assert.equal(drops.filter(d=>d.kind==='coins').length,1);
    assert.equal(drops.find(d=>d.kind==='xp').qty,gateXP(101+i));
    assert.equal(drops.filter(d=>d.kind==='talisman').length,Number([19,49,79].includes(i)));
    assert.ok(!reward(p).some(d=>['xp','talisman','cinders'].includes(d.kind)));
  }
  p.won=true;
  assert.equal(p.cinders,30);assert.equal(p.talisman,1);
  assert.equal(wearTalisman(p,3),true);
  assert.equal(wearTalisman(p,talismans.length+1),false);
  const id=lessonGear.findIndex(v=>v!=null);
  p.owned[id]=0;
  assert.equal(temperArt(p,id),false);
  assert.equal(temperArt(p,0),false);
  p.owned[id]=10;
  assert.equal(temperArt(p,id),false);
  p.owned[id]=15;
  assert.equal(temperArt({...p,cinders:2},id),false);
  assert.equal(temperArt({...p,round:1},id),false);
  assert.ok(temperArt(p,id));
  assert.equal(temperArt(p,id),false);
  save(p);
  const q=restore();
  assert.equal(q.talisman,3);
  assert.equal(q.cinders,27);
  assert.ok(tempered(q,id));assert.equal(combatLevel(q,id,5),7);
});
test('The gate curve cannot pay for an entire following chapter on its own',()=>{
  for(const step of [181,191,201,261,351]){
    let reward=0,cost=0;
    for(let i=step;i<step+10;i++){
      reward+=gateXP(i);cost+=levelXP({level:i+84});
    }
    assert.ok(reward<cost);
  }
});

test('Legacy saves recover the earned charms and stones once, and spent stones stay spent',()=>{
  let data;
  globalThis.localStorage={setItem:(_,s)=>data=s,getItem:()=>data};
  const old={...fresh(),round:2,step:55};
  delete old.cinders;delete old.talisman;delete old.temper;
  save(old);
  const p=restore();
  assert.equal(p.cinders,16);
  assert.equal(p.talisman,1);
  assert.ok(wearTalisman(p,2));
  assert.equal(wearTalisman(p,3),false);
  p.cinders=1;save(p);
  assert.equal(restore().cinders,1);
  assert.equal(restore().talisman,2);
});
test('Talisman damage follows the actual target and protection does not leak into dungeons',()=>{
  const g=chief(99);
  g.status.attack=100;g.status.crit=0;g.status.resist=1;
  const e=g.spawn({x:g.hero.x+30,y:g.hero.y},0,false);
  const damage=(id,enemy)=>{
    const before=enemy.hp;
    g.p.talisman=id;
    g.damage(enemy,1,0,{periodic:true});
    return before-enemy.hp;
  };
  assert.equal(damage(1,e),118);assert.equal(damage(1,g.boss),100);
  assert.equal(damage(2,e),100);assert.equal(damage(2,g.boss),114);
  const hit=id=>{
    g.p.talisman=id;
    g.hero.hp=1e5;g.hero.guard=-1;g.lane.stats.attack=1;
    g.hurtHero(100,e);return 1e5-g.hero.hp;
  };
  assert.equal(hit(1),100);assert.equal(hit(3),80);
  g.trial={attack:1,kind:'gold'};
  assert.equal(hit(3),100);assert.equal(damage(1,e),100);assert.equal(damage(2,g.boss),100);
});
