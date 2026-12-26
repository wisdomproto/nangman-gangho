import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {books,techniques} from './codex.js';
import {fresh,syllabus,requirements,learn,artGrade,grades,rankedArts,studyOrder} from './progress.js';

// Fixed grid. Activate each art once at level 1. No auto-casts or critical hits.
const results=[];
for (const id of books.keys()){
 const player=fresh();
 player.auto=false;player.owned.fill(1);
 const cues=[];
 const g=new Battle(player,undefined,(op,key)=>cues.push([op,key,g.time]));
 g.preview=true;g.reducedMotion=true;g.mobs=[];g.status.crit=0;g.cooldown=Infinity;
 const camp={},h=g.hero;
 Object.assign(h,{x:600,y:900});
 const enemy=(x,y)=>{
   const e=g.spawn({x:x+600,y:y+900},0,false,10);
   e.camp=camp;e.hp=e.max=10000;e.next=Infinity;
   return e;
 };
 const aim=enemy(120,0);
 const impacts=new Map(),damage=g.damage.bind(g);
 g.damage=(e,n,key,impact)=>{
   assert.equal(key,id);
   if(impact?.periodic)return damage(e,n,key,impact);
   const times=impacts.get(e)||[];times.push(g.time);impacts.set(e,times);
   damage(e,n,key,impact);
 };
 for (const x of [50,120,190,260,330,400,470,540,610])for(const y of [-140,-70,0,70,140])if(x!==120||y!==0)enemy(x,y);
 g.cast(id,aim);g.cooldown=Infinity;
 for(let i=0;i<420;i++)g.tick(1/120);
 const hit=g.mobs.filter(e=>e.hp<e.max);
 const times=Array.from(impacts.values()).flat();
 const maxHits=Math.max(0,...Array.from(impacts.values(),list=>list.length));
 assert.equal(hit.length>0,id!==8&&id!==9,books[id].name);
 if(id>=18)assert.ok(maxHits<=techniques[id].hits,books[id].name);
 const started=cues.find(([op,i])=>op==='cast'&&i===id);
 assert.ok(started,books[id].name+' release');
 const impact=cues.find(([op,i])=>op==='impact'&&i===id);
 if(times.length){
   assert.ok(impact,books[id].name+' impact');
   assert.equal(impact[2],Math.min(...times));
   assert.ok(impact[2]>=started[2]);
 }
 const ms=t=>times.length?Math.round(t*1000):null;
 results.push({id,skill:books[id].name,hit:hit.length,primary:aim.max-aim.hp,maxHits,
   firstMs:ms(Math.min(...times)),lastMs:ms(Math.max(...times)),total:hit.reduce((s,e)=>s+e.max-e.hp,0)});
}

if(process.argv.includes('--json'))console.log(JSON.stringify(results));
else console.table(results);
assert.equal(results.length,55);
for(const [id,n,power] of [[0,20,225],[1,30,1218],[2,25,1164],[3,25,674],[4,45,1660],[15,12,155],
   [26,1,0],[30,4,243],[32,8,454],[41,26,722],[44,26,1142],[48,45,3010],[49,35,4530],[50,35,6258],[51,35,5440],[52,3,237],[53,31,6910],[54,8,448]]){
  assert.equal(results[id].hit,n);
  assert.equal(results[id].primary,power);
}
// The near target takes heat + three burn ticks, while an overlap
// elsewhere on the same grid takes heat and two direct explosions.
assert.equal(results[26].total,1260);
assert.equal(results[3].maxHits,3);
assert.ok(results[37].lastMs-results[37].firstMs>=1750);
assert.equal(results[48].maxHits,37);
assert.equal(results[51].maxHits,4);
for(const id of [4,48,49,50,51,53]){
  const {lastMs,firstMs}=results[id];
  assert.ok(lastMs-firstMs>1800&&lastMs<3300,books[id].name);
  assert.ok(results[id].maxHits<=techniques[id].hits);
}
for(const [early,late] of [[12,48],[13,49],[14,50],[17,51]]){
  assert.ok(results[late].hit>results[early].hit);
  assert.ok(results[late].primary>results[early].primary);
}
// Traverse six complete paths with no pre-owned gear or prerequisite shortcuts.
const branches=syllabus.flatMap(([group],id)=>group===0?[id]:[]);
assert.equal(branches.length,6);
const visited=new Set(branches),lengths=[];
for(const start of branches){
  const p=fresh();
  let before=start,rank=0;
  for(;;){
    const next=syllabus.findIndex(s=>s[5]===before);
    if(next<0)break;
    assert.ok(!visited.has(next));visited.add(next);
    const [group,lv,slot,grade,step]=syllabus[next];
    assert.equal(group,++rank);
    p.bag[slot].fill(0);p.bag[slot][grade]=1;
    p.level=lv;p.step=Math.min(step,99);p.won=step===100;
    p.owned[before]=0;assert.equal(requirements(p,next).ready,false);
    p.owned[before]=1;
    if(step===100)p.won=false;else p.step--;
    assert.equal(learn(p,next),false);
    if(step===100)p.won=true;else p.step++;
    p.level--;assert.equal(learn(p,next),false);p.level++;
    if(grade){
      p.bag[slot][grade]=0;p.bag[slot][grade-1]=1;
      assert.equal(learn(p,next),false);
      p.bag[slot][grade]=1;
    }
    const beforeCoins=p.coins;
    const {advanced,item,fund}=requirements(p,next);
    if(advanced){
      p.pages[next]=1;p.bag[slot][item]=1;
      assert.equal(fund,'materials');
      p.wear[slot]=item;
      assert.ok(!requirements(p,next).ready);assert.ok(!learn(p,next,fund));
      assert.equal(p.pages[next],1);assert.equal(p.bag[slot][item],1);
      p.bag[slot][item]++;
      assert.ok(requirements(p,next).ready);
      assert.ok(!learn(p,next));assert.ok(learn(p,next,fund));
      assert.equal(p.pages[next],0);assert.equal(p.bag[slot][item],1);
      assert.equal(p.wear[slot],item);
    }else{
      assert.equal(fund,'');assert.ok(learn(p,next,fund));assert.equal(p.bag[slot][grade],1);
    }
    assert.equal(p.coins,beforeCoins);
    before=next;
  }
  lengths.push(rank+1);
}
assert.deepEqual(lengths.sort(),[9,9,9,9,9,9]);assert.equal(visited.size,54);
assert.deepEqual(syllabus[54],[3,36,0,1,23,24]);
{
  const p=fresh();p.level=36;p.step=23;p.bag[0][1]=1;
  assert.ok(!requirements(p,54).ready);
  p.owned[24]=1;assert.ok(learn(p,54));
  const g=new Battle(p),h=g.hero;
  g.preview=true;g.mobs=[];g.status.crit=0;g.status.attack=1;
  const target=g.spawn({x:h.x+135,y:h.y},0,false,10);
  target.hp=target.max=1e6;target.next=Infinity;
  const start=h.x;
  g.cast(54,target);
  for(let i=0;i<90;i++)g.tick(1/120);
  const spin=g.fx.find(f=>f.type==='rite'&&f.id===54);
  assert.ok(h.x>start+50&&Math.abs(spin.x-h.x)<4);
  assert.ok(target.hp<target.max&&g.hold===0);
  for(const boss of [false,true]){
    const e=g.spawn({x:h.x+32,y:h.y},0,boss,10);
    e.hp=e.max=10000;
    for(const [id,n] of [[14,boss?130:100],[54,boss?100:120],[12,100]]){
      const hp=e.hp;g.damage(e,100,id);assert.equal(hp-e.hp,n);
    }
  }
}
// A manual's fixed grade is independent of its training and equipment cost.
{
  const p=fresh(),order=studyOrder.slice();
  assert.deepEqual(grades.map((_,g)=>order.filter(id=>artGrade(id)===g).length),[6,6,14,10,12,7]);
  assert.equal(grades[artGrade(12)],'일반');
  assert.equal(grades[artGrade(2)],'전설');
  assert.equal(grades[artGrade(4)],'신화');
  p.owned[12]=210;
  p.owned[48]=1;p.owned[4]=6;p.owned[49]=3;
  const before=structuredClone(p);
  assert.deepEqual(rankedArts(p),[4,49,48,12,13]);
  assert.deepEqual(studyOrder,order);
  assert.deepEqual(p,before);
  p.owned[48]=10;
  assert.equal(rankedArts(p)[0],48);
  p.owned[49]=10;
  assert.equal(rankedArts(p)[0],49);
  assert.equal(artGrade(12),0);
}
// Redirect flying attacks when their target dies. Stay in the current camp,
// continue from the previous position and hit the new target, even if it moves.
for(const id of [21,30,38,39,51]){
 const p=fresh();p.auto=false;p.owned.fill(1);
 const g=new Battle(p);g.preview=true;g.status.crit=0;g.mobs=[];
 const camp={},h=g.hero;
 const spawn=(x,y,c=camp)=>{
   const e=g.spawn({x:h.x+x,y:h.y+y},0,false,10);
   e.camp=c;e.hp=e.max=50000;return e;
 };
 const first=spawn(307,7),other=spawn(180,60),outside=spawn(-120,-90,{});
 g.cast(id,first);g.cooldown=Infinity;
 const tick=()=>g.tick(1/120);
 for(let n=0;n<Math.ceil(techniques[id].wind*120)+7;n++)tick();
 const f=g.fx.find(f=>f.id===id&&f.aim);assert.ok(f);
 assert.equal(f.aim,first);
 const {x,y}=f;first.hp=0;tick();
 assert.equal(f.aim,other);assert.ok(Math.hypot(x-f.x,y-f.y)<16);
 for(let n=0;n<300;n++){
   if(n<45)other.y+=.4;
   tick();
 }
 assert.ok(other.hp<other.max,books[id].name);assert.ok(f.done);
 // Splash is allowed to hit another camp. A projectile may never select it.
 assert.notEqual(f.aim,outside);
}
{
 const p=fresh();p.insight=1;p.pages[12]=1;
 const before=structuredClone(p);
 assert.equal(learn(p,12),false);assert.deepEqual(p,before);
 const mixed=requirements(p,12);
 assert.ok(mixed.ready);assert.equal(mixed.fund,'insight');assert.equal(mixed.left,1);
 assert.equal(learn(p,12,mixed.fund),true);assert.equal(p.insight,0);assert.equal(p.coins,500);
 assert.equal(p.pages[12],0);assert.equal(p.owned[12],3);
 const after=structuredClone(p);
 assert.equal(learn(p,12,requirements(p,12).fund),false);assert.deepEqual(p,after);
 assert.equal(learn(p,12,'coins'),false);assert.deepEqual(p,after);
 assert.equal(requirements(p,12).ready,false);
 p.insight=3;assert.equal(requirements(p,12).ready,true);
 assert.ok(learn(p,12,'insight'));assert.equal(p.owned[12],6);assert.equal(p.insight,0);
 p.pages[12]=5;p.insight=12;
 const manuals=requirements(p,12);
 assert.equal(manuals.fund,'');assert.equal(learn(p,12,'coins'),false);assert.ok(learn(p,12,manuals.fund));
 assert.equal(p.pages[12],1);assert.equal(p.insight,12);assert.equal(p.coins,500);
 p.owned[13]=2;p.insight=1;assert.ok(learn(p,13,'insight'));assert.equal(p.pages[13],0);assert.equal(p.owned[13],3);
}
if(!process.argv.includes('--json'))console.log('55 casts, hit windows, homing and all six paths OK');
