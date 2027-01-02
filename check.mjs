// Run with node murim/check.mjs. This fixture never touches the browser save.
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {bounds} from './terrain.js';
import {recoilPose} from './reactions.js';
import {lamps} from './lighting.js';
import {fresh,draw,stats,levelXP,levelUp,gain,spare,combine,reward,restore,save,resetProgress,train,learn,cleared,equip,enhance,deck,put,requirements,roll,forgeOdds,optionFee,saveKey,selectOptions,gear as catalog,gearGrade,gearOrder,gearLine,gearPercent,sets,best,canFuse,studyOrder,advanceForge,forgeDisplay,forgeState,forgeValue} from './progress.js';
import {remaining,damageZone} from './challenge.js';
import {resetPeriods} from './economy.js';
import {grow,trials} from './tools/route.mjs';
import {growthState,investGrowth,advanceGrowth,refundGrowth,fusionPlan,growthBonus} from './progress.js';
import {optionLevel,optionGrade,optionTables,fee,trainingMax,setName,setSkill} from './progress.js';
import {characterAlerts,accrueHunt,collectHunt,canCollect,huntLimit,huntTarget,huntRoom,slotLevels,drawOdds,gradeOpensAt} from './progress.js';
import {menuAlerts,forgeAlerts,canDraw,drawCost,forgeFee,xpBonus} from './progress.js';
import {acts,dashId,techniques,blinkId,seekerId,isSupport,steeds} from './codex.js';

const seed=Number(process.argv[2]||81);
const study=process.argv.includes('--study');
let state=seed;
Math.random=()=>((state=1664525*state+1013904223>>>0)/4294967296);
const memory=new Map();
globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
const inside=({x,y})=>x>=bounds.x&&x<=bounds.r&&y>=bounds.y&&y<=bounds.b;
{
  const p=fresh();p.coins=882;p.training[0]=21;
  assert.equal(fee(p,0),787);
  assert.ok(train(p,0));assert.ok(!train(p,0));assert.equal(p.coins,95);
  p.coins=2e7;
  for(const [i,max] of trainingMax.entries()){
    p.training[i]=max-1;
    const balance=p.coins,cost=fee(p,i);
    assert.ok(train(p,i));assert.ok(!train(p,i));
    assert.equal(p.training[i],max);assert.equal(p.coins,balance-cost);
  }
}
{
  const random=Math.random;
  const p=fresh();p.coins=1e6;p.locks=[false,true,true,true,true];
  for(const rank of [1,2]){
    p.rank=rank;
    assert.equal(optionLevel(p),rank);
    let cumulative=0;
    for(const [grade,rate,min,max] of optionTables[rank]){
      for(const edge of [0,1]){
        let draw=0;
        Math.random=()=>draw++ ? edge*.99999 : (cumulative+(edge?rate-.001:.001))/100;
        assert.ok(roll(p));assert.equal(p.options[0],edge?max:min);assert.equal(optionGrade(p,0),grade);
      }
      cumulative+=rate;
    }
    assert.equal(cumulative,100);
  }
  Math.random=random;
  p.rank=6;p.options=[9,8,4,2,1];delete p.optionLevels;p.locks=[true,false,false,false,true];
  save(p);
  const old=restore();
  assert.deepEqual(old.options,[9,8,4,2,1]);assert.equal(optionGrade(old,0),'S');
  assert.ok(roll(old));assert.deepEqual(old.optionLevels,[1,2,2,2,1]);
  assert.equal(old.options[4],1);assert.equal(old.options[0],9);
  assert.ok(selectOptions(old,1));save(old);
  const back=restore();assert.ok(selectOptions(back,0));
  assert.deepEqual(back.optionLevels,[1,2,2,2,1]);assert.equal(optionGrade(back,0),'S');
  back.locks.fill(true);const balance=back.coins;
  assert.ok(!roll(back));assert.equal(back.coins,balance);
  memory.clear();state=seed;
}
{
  const p=fresh();
  assert.equal(investGrowth(p,0),0);
  assert.equal(investGrowth(p,-1),0);
  p.level=60;
  for(let i=0;i<6;i++)assert.equal(investGrowth(p,i,true),i===5?9:10);
  assert.equal(advanceGrowth(p),false);
  assert.equal(investGrowth(p,5),0);
  p.xp=levelXP(p);assert.ok(levelUp(p));
  assert.equal(investGrowth(p,0),0);
  assert.equal(investGrowth(p,5),1);
  assert.equal(growthState(p).stage,1);
  assert.equal(growthState(p).filled,60);
  assert.equal(spare(p),0);
  save(p);
  const full=restore(),before=stats(full);
  assert.ok(growthState(full).ready);
  assert.ok(advanceGrowth(full));assert.equal(advanceGrowth(full),false);
  assert.deepEqual(full.growth,Array(6).fill(10));
  assert.equal(growthState(full).bonus,growthBonus);
  assert.equal(growthState(full).filled,0);
  assert.equal(spare(full),0);
  assert.ok(stats(full).attack>before.attack&&stats(full).max>before.max);
  full.level=121;
  for(let i=0;i<6;i++)assert.equal(investGrowth(full,i,true),10);
  assert.ok(advanceGrowth(full));
  save(full);assert.equal(growthState(restore()).stage,3);
  const legacy=fresh();legacy.level=141;legacy.growth=[112,0,0,1,0,0];
  const strength=stats(legacy).strength;
  delete legacy.growthBreaks;save(legacy);
  const migrated=restore();
  assert.equal(stats(migrated).strength,strength);
  assert.equal(spare(migrated),27);assert.equal(growthState(migrated).carry,102);
  assert.equal(investGrowth(migrated,0),0);
  assert.equal(investGrowth(migrated,3,true),9);
  refundGrowth(migrated);assert.equal(spare(migrated),140);
  refundGrowth(full);assert.equal(growthState(full).stage,1);assert.equal(spare(full),120);
  memory.delete(saveKey);
}
{
  const p=fresh();p.level=15;p.bag[0][0]=9;
  const before=structuredClone(p),plan=fusionPlan(p);
  assert.deepEqual(p,before);
  assert.deepEqual(plan.steps,[{slot:0,id:0,n:3,fromPrevious:0},{slot:0,id:1,n:1,fromPrevious:3}]);
  assert.equal(plan.list.length,1);
  assert.equal(plan.list[0].id,2);
  assert.equal(plan.list[0].qty,1);
  assert.equal(combine(p,plan),4);assert.deepEqual(p.wear,plan.wear);
  assert.equal(p.bag[0][2],1);assert.equal(p.bag[0][1],0);
  assert.equal(combine(p),0);
  memory.delete(saveKey);
}
console.log('Growth caps, manual promotions, old allocations, reset and fusion previews OK');
// Start on foot, but keep every saved choice, including mount ID zero.
{
  const player=restore();
  assert.equal(steeds[player.ride],'걸어가기');
  for(const ride of steeds.keys()){
    player.ride=ride;save(player);
    assert.equal(restore().ride,ride);
  }
  memory.delete(saveKey);
}
// A reset survives the outgoing page's final save and preserves unrelated data.
{
  const player=fresh(),settings={sound:false,music:true,effects:false,damageNumbers:false,screenShake:false,keepAwake:false};
  Object.assign(player,settings,{level:117,step:60,skin:2,ride:0,kills:1251,coins:71,stones:20,legacy:true});
  // Establish the chapter 7 daily grant before checking that a failed reset
  // preserves the save and a reload does not pay the same passes twice.
  resetPeriods(player);
  assert.equal(player.activities.seals,20);
  player.owned[3]=4;player.bag[0][6]=5;player.activities.keys.gold=1;
  const before=structuredClone(player);
  memory.set('other-game','keep');save(player);
  const original=memory.get(saveKey);
  const write=localStorage.setItem;
  localStorage.setItem=()=>{throw Error('storage full')};
  assert.equal(resetProgress(player),false);
  assert.deepEqual(player,before);
  assert.equal(memory.get(saveKey),original);
  assert.deepEqual(restore(),before);
  localStorage.setItem=write;
  assert.equal(resetProgress(player),true);
  const initial={...fresh(),...settings};
  assert.deepEqual(restore(),initial);
  save(player);
  assert.deepEqual(restore(),initial);
  assert.equal(memory.get('other-game'),'keep');
  memory.delete(saveKey);memory.delete('other-game');
}
// The field repeats without awarding stage completion. Opening and leaving a
// trial also must not change the campaign cursor, even on a boss stage.
{
  const x=fresh();x.step=4;
  const quota=huntRoom(x);
  const g=new Battle(x);
  for(let i=0;i<120*85;i++)g.tick(1/120);
  assert.equal(x.step,4);assert.equal(g.lane,null);assert.ok(!g.boss);
  assert.ok(x.fieldKills>=30);assert.equal(x.ore,20);assert.equal(x.xp,Math.min(quota,Math.floor(x.fieldKills*208/100)));assert.equal(x.coins,500);
  assert.equal(x.huntLoot.ore,Math.floor(x.fieldKills/30));
  assert.equal(canCollect(x.huntLoot),x.fieldKills>=huntTarget(x));
  for(let i=0;i<120*360&&x.fieldKills<huntTarget(x);i++)g.tick(1/120);
  assert.ok(collectHunt(x));assert.equal(x.ore,20+Math.floor(x.fieldKills/30));
  assert.equal(collectHunt(x),null);
  g.begin(true,true);assert.deepEqual(g.lane.groups,[7,7,6,1]);
  g.begin(true);assert.equal(g.lane,null);assert.equal(g.info.stage,5);
}
// Clock starts at the end of the entry shot and stops precisely at the deadline.
{
  const x=fresh();x.auto=false;
  const g=new Battle(x,undefined,undefined,true);
  assert.deepEqual(g.lane.groups,[15,15,15,15]);
  assert.equal(remaining(g),30);
  g.request(dashId);assert.equal(g.hero.dash,null);
  for(let i=0;i<120;i++)g.tick(1/120);
  assert.equal(remaining(g),30);
  g.cooldown=Infinity;g.hero.guard=Infinity;
  while(g.time+1/120<g.lane.finish)g.tick(1/120);
  assert.equal(g.state,'fight');assert.ok(remaining(g)>0);
  g.tick(1/120);assert.equal(remaining(g),0);assert.equal(g.state,'lost');
  assert.equal(g.reason,'시간 초과');assert.equal(x.step,0);
  x.step=1;g.begin(true,true);assert.deepEqual(g.lane.groups,[15,15,15,15]);
  while(g.time<g.lane.entry)g.tick(1/120);
  g.hero.hp=0;g.tick(1/120);assert.equal(g.reason,'체력 소진');
}
{
  const x=fresh();x.level=slotLevels.at(-1);x.auto=false;x.owned.fill(1);
  for(let id=0;id<8;id++)assert.ok(put(x,id,id));
  assert.deepEqual(deck(x),[0,1,2,3,4,5,6,7]);
  for(let id=0;id<techniques.length;id++){
    if(id>=8)put(x,id,7);
    const g=new Battle(x);g.mobs=[];g.cooldown=0;
    const e=g.spawn({x:g.hero.x+106,y:g.hero.y},0,false,7);e.hp=e.max=9999;
    g.request(id);g.tick(1/120);
    assert.equal(g.hero.state?.id,id);assert.ok(g.cds[id]>0);
    for(let i=0;i<33;i++)g.tick(1/120);
    if(id===blinkId)assert.ok(g.fx.some(f=>f.type==='blinkCut'));
    if(id===seekerId)assert.ok(g.fx.some(f=>f.type==='seeker'));
    if(isSupport(id))assert.ok(g.fx.some(f=>f.type==='inner'&&f.row===id-5));
    if(id===8)assert.ok(g.hero.guard>g.time+1);
  }
}
{
  const z={x:220,y:1000,ex:60,r:36};
  assert.ok(damageZone(z,{x:80,y:1000,r:17}));
  assert.ok(!damageZone(z,{x:80,y:1050,r:17}));
  assert.ok(!damageZone(z,{x:15,y:1000,r:17}));
}
console.log('Repeating field, 30 s deadline, defeat, eight slots, all 55 casts and dodge zones OK');

const realTime=Date.now;
let campaignTime=Date.parse('2031-01-06T10:00:00+09:00');
Date.now=()=>campaignTime;
const p=fresh(),spans=[],bossArts=new Set();
let g,ally=0,elites=0,loX,loY,hiX,hiY,firstStall=null,days=1;
const supplies=[];
// The 100-gate regression models a short first hunt and 15 minutes of
// hunting on return days. The full field simulation is in tools/play50.mjs.
function fieldSession(seconds,killsPerSecond){
  for(let i=0;i<seconds;i++){
    campaignTime+=1000;
    for(let j=0;j<killsPerSecond;j++)gain(p,false,true);
    if(canCollect(p.huntLoot))assert.ok(collectHunt(p));
  }
}
for(let step=0;step<100;step++){
  p.step=step;
  if(firstStall===null)fieldSession(35,4);
  grow(p,firstStall!==null?'trials':study?'study':'forge');
  if(step%10===0){loX=loY=Infinity;hiX=hiY=-Infinity}
  if(!step)g=new Battle(p,undefined,undefined,true);else g.begin(true,true);
  const startLevel=p.level;
  const {map,stage,act}=g.info;
  assert.equal(act,acts[Math.floor(step/10)]);
  assert.equal(g.elite,stage===5||stage===10);
  assert.equal(g.boss,null);
  const onPath=a=>a.x>=g.lane.left&&a.x<=g.lane.end&&Math.abs(a.y-g.lane.midY)<=g.lane.halfDepth;
  const crowd=[60,72,84,96,108,120,132,144,156,180][map];
  assert.equal(g.lane.groups.length,4);
  assert.equal(g.total,g.elite?crowd/3+1:crowd);
  assert.equal(g.name,stage===10?act.boss:stage===5?act.mid:'');
  for(let t=0;t<33*120;t++){
    const {x,y}=g.hero;
    loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);
    g.tick(1/120);
    for(const z of g.lane.hazards)if(z.hit)bossArts.add(z.id);
    assert.ok(onPath(g.hero)&&g.mobs.every(onPath),'Out of bounds at '+(step+1));
    if(g.state==='won'||g.state==='lost')break;
  }
  if(g.state==='lost'){
    assert.equal(p.level,startLevel);
    assert.equal(p.step,step);
    if(firstStall===null){
      firstStall=step;
    }else{
      if(!p.activities.keys.gold&&!p.activities.keys.xp){
        assert.ok(++days<=9,'Campaign stalled at '+(step+1)+' Lv.'+p.level+' power '+stats(p).strength);
        campaignTime+=86400000;
        fieldSession(900,8);
        grow(p,'trials');
      }
      const before=supplies.length;
      trials(p,supplies,['gold','xp','chase','mine']);
      assert.ok(supplies.length>before,'No dungeon payout at '+(step+1));
    }
    step--;continue;
  }
  assert.equal(g.state,'won','Chapter '+(map+1)+' stage '+stage);
  assert.equal(g.kills,g.total);
  assert.equal(!!g.boss,g.elite);assert.equal(g.lane.group,g.lane.groups.length-1);
  assert.ok(remaining(g)>0);assert.ok(Math.abs(g.lane.stop+.75-g.finish)<1e-8);
  if(g.ally)ally++;
  const insight=p.insight,known=p.owned.slice(),presets=structuredClone(p.decks);
  const receipt=reward(p);
  assert.equal(receipt[0].kind,'gear');assert.equal(receipt[0].qty,1);
  assert.equal(receipt.find(r=>r.kind==='coins').qty,g.elite?150:38);
  assert.equal(receipt.find(r=>r.kind==='stones')?.qty,stage===10?1000:stage===5?500:undefined);
  if(step===0)assert.deepEqual(receipt.map(r=>r.kind),['gear','ore','coins']);
  assert.ok(!receipt.some(r=>r.kind==='art'));
  assert.deepEqual(p.owned,known);
  assert.deepEqual(p.decks,presets);
  assert.equal(p.insight-insight,Number(g.elite));
  assert.equal(p.level,startLevel,'No automatic level in a trial or its rewards');
  if(g.elite)elites++;
  save(p);  // The campaign saves even when there was no gear to fuse.
  if(step<19)assert.ok(p.owned.slice(0,12).every(n=>!n));
  if(stage===10)spans.push([act.name,Math.round(hiX-loX),Math.round(hiY-loY)]);
}
assert.equal(bossArts.size,5);assert.equal(ally,1);assert.equal(elites,20);
assert.ok(firstStall>=(study?10:19)&&firstStall<35,'First stall at '+(firstStall+1));
const learned=p.owned.filter(Boolean).length,eligible=studyOrder.filter(id=>requirements(p,id).lv<=p.level);
// A low-equipment start can finish below the 37th manual's Lv.121 gate.
// In that case require every level-eligible lesson instead.
assert.ok(supplies.length>0&&p.forge[0]>0&&p.level>=100);
assert.ok(learned>=Math.min(37,eligible.length),'Final level '+p.level+', learned '+learned);
assert.ok(studyOrder.filter(id=>p.owned[id]).every(id=>eligible.includes(id)));
assert.deepEqual(restore(),p);
Date.now=realTime;
console.log('100 stages cleared, 20 bosses, final ally OK. Seed',seed,study?'study':'forge','first stall',firstStall+1,'days',days);
console.log('After 100 gates, Lv.',p.level,'known',p.owned.filter(Boolean).length);
console.table(spans);
const second=fresh();second.round=2;
assert.ok(new Battle(second).mobs[0].max>new Battle(fresh()).mobs[0].max);
{
  const player=fresh();
  player.stones=999;
  assert.deepEqual(draw(player,10),[]);
  assert.equal(player.stones,999);
  player.stones=1000;
  const awards=draw(player,10);
  assert.deepEqual(player.wear,[0,0,0,0]);
  assert.equal(awards.length,10);assert.equal(awards.filter(a=>a.study).length,1);
  assert.equal(player.insight,1);assert.ok(awards[9].study);
  for(const a of awards)assert.equal(a.text,catalog[a.slot][a.id]);
  assert.equal(player.coins,500);assert.equal(player.stones,0);
  assert.deepEqual(draw(player,1),[]);
  save(player);assert.deepEqual(restore(),player);
}
// The original six IDs retain their meaning. Grade comparisons must never
// promote an ordinary accessory just because it belongs to the third family.
{
  assert.equal(new Set(catalog.flat()).size,144);
  const p=fresh();
  for(const slot of catalog.keys()){
    assert.equal(p.bag[slot].length,36);
    for(const [i,id] of gearOrder.entries()){
      assert.equal(gearGrade(id),Math.floor(i/6));
      assert.equal(gearLine(id),i%3);
      assert.equal(gearPercent(slot,id,p),gearPercent(slot,gearGrade(id),p));
      assert.equal(canFuse(id,3,140),gearGrade(id)!==5);
    }
  }
  p.bag[0].fill(0);p.bag[0][12]=3;p.bag[0][6]=2;
  assert.ok(!requirements(p,0).equipment);
  assert.equal(combine(p),1);
  assert.equal(p.wear[0],13);assert.equal(p.bag[0][6],2);
  assert.ok(requirements(p,0).equipment);
  assert.ok(!requirements(p,1).equipment);
  p.bag[0][2]=1;p.bag[0][8]=1;
  assert.ok(equip(p,0,8));best(p);
  assert.equal(p.wear[0],8);
  assert.equal(sets([12,8,4,15]).pair,3);
  assert.equal(sets([12,8,4,15]).full,0);
  assert.equal(new Set(gearOrder.map(setName)).size,36);
  for(const id of gearOrder){
    const other=(id+6)%18;
    assert.equal(gearGrade(id),gearGrade(other));
    const pair=setSkill(id,[id,other,id,other]);
    assert.equal(pair.name,setName(id));assert.notEqual(pair.name,setName(other));
    assert.equal(pair.count,2);assert.equal(pair.value,pair.steps[1]);
  }
  const base=stats(p);
  assert.ok(equip(p,0,2));assert.ok(stats(p).resist>base.resist);
  assert.ok(stats(p).critPower>base.critPower);
  assert.ok(!equip(p,0,14));
  for(const id of [5,11,17])p.bag[1][id]=6;
  assert.equal(combine(p),0);
  p.bag[1][16]=3;p.level=139;assert.equal(combine(p),0);
  p.level=140;assert.equal(combine(p),1);
  assert.equal(p.bag[1][17],7);
  save(p);assert.deepEqual(restore(),p);
  const levels=studyOrder.map(id=>requirements(p,id).lv);
  assert.equal(new Set(studyOrder).size,55);
  assert.deepEqual(levels,[...levels].sort((a,b)=>a-b));
  assert.equal(levels.filter(lv=>lv<=40).length,19);
  assert.deepEqual([2,3,1,4,51].map(i=>requirements(p,i).lv),[152,160,165,175,200]);
  const copy=fresh(),random=Math.random;
  try{
    for(const family of [0,1,2]){
      Math.random=()=>.1+family/6;
      const [r]=draw(copy,1);
      assert.equal(gearLine(r.id),family);assert.equal(gearGrade(r.id),r.grade);
      assert.equal(r.text,catalog[r.slot][r.id]);assert.ok(copy.bag[r.slot][r.id]);
    }
  }finally{Math.random=random}
  memory.delete(saveKey);
}
const gear=fresh();
gear.level=15;gear.bag[0][0]=9;
assert.equal(combine(gear),4);
assert.equal(gear.wear[0],2);
assert.ok(stats(gear).attack>stats(fresh()).attack);
const runner=new Battle(fresh());
runner.p.auto=false;
for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
  Object.assign(runner.hero,{x:x<0?bounds.x:bounds.r,y:y<0?bounds.y:bounds.b});
  runner.input={x,y};runner.cds[dashId]=0;runner.request(dashId);
  for(let i=0;i<30;i++){runner.tick(1/120);assert.ok(inside(runner.hero))}
}
console.log('Round scaling, summons, merge, save and dash OK');

function duel(){
  const player=fresh();player.level=slotLevels.at(-1);player.decks[0]=[0,1,2,3,4,7,blinkId,seekerId];
  for(const id of deck(player))player.owned[id]=1;
  const g=new Battle(player);
  g.preview=true;g.mobs=[];g.p.auto=false;g.cooldown=0;g.nextEnemy=0;
  Object.assign(g.hero,{x:800,y:1140,guard:0});
  return g;
}
const step=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/120)};
{
  const g=duel(),h=g.hero;
  const right=g.spawn({x:h.x+110,y:h.y},0,false,9);
  const left=g.spawn({x:h.x-120,y:h.y},0,false,9);
  g.cast(0,right);step(g,7);right.hp=0;step(g,12);
  const slash=g.fx.find(f=>f.type==='cut');
  assert.ok(left.hp<=0);
  assert.equal(slash.endX,left.x);
  assert.equal(slash.endY,left.y);
  assert.ok(Math.cos(slash.dir)<-.99);
}
{
  const g=duel(),h=g.hero;
  g.spawn({x:h.x+134,y:h.y},0,false,9);
  g.p.auto=true;g.p.autoArts.fill(false);step(g,1);
  assert.equal(h.state,null);
  g.request(0);step(g,1);assert.equal(h.state.id,0);
  save(g.p);assert.deepEqual(restore().autoArts,g.p.autoArts);
}
for(const [kind,distance,damage] of [[0,54,6],[1,162,8],[2,63,10],[3,96,17],[1,162,0]]){
  const g=duel(),h=g.hero,hp=h.hp;
  const e=g.spawn({x:h.x-distance,y:h.y+5},kind,kind===3);
  e.next=0;g.cooldown=100;step(g,1);
  const {impact,x,y}=e.cast;
  if(!damage)h.y+=118; // Evade the recorded destination without invulnerability.
  while(g.time+1/120<impact)step(g,1);
  assert.equal(h.hp,hp);
  step(g,1);
  const fx=g.fx.find(f=>f.type==='danger');
  assert.deepEqual([fx.kind,fx.x,fx.y],[kind,x,y]);
  step(g,30);assert.equal(hp-h.hp,damage);
}
console.log('Sword retargeting, manual cast, four enemy impacts and evasion OK');

// A late-game save made before rings and editable slots were added.
{
  const old={step:50,level:44,coins:6200,draws:[8,0,0,0],bag:[[2,0,1,0,0,0],[1,0,0,0,0,0],[1,0,0,2,0,0]],
    wear:[2,0,3],owned:[6,3,1,1,1,0,0,1,0,0],autoArts:[false,true,true,true,true]};
  memory.set(saveKey,JSON.stringify(old));
  const x=restore();
  assert.equal(cleared(x),50);assert.equal(x.ore,170);
  assert.deepEqual(x.bag.slice(0,3).map(row=>row.slice(0,6)),old.bag);
  assert.ok(x.bag.every(row=>row.length===36&&row.slice(6).every(n=>!n)));
  assert.deepEqual(x.wear,[2,0,3,0]);assert.deepEqual(deck(x),[0,1,2,3,4,7,12,13]);
  assert.equal(x.autoArts[0],false);assert.deepEqual(x.autoArts.slice(5),Array(techniques.length-5).fill(true));assert.equal(x.coins,6200);
  assert.ok(enhance(x,0));assert.equal(x.ore,166);
  assert.ok(equip(x,0,0));assert.equal(x.forge[0],1);
  draw(x,10);
  assert.equal(x.wear[0],0);assert.equal(x.insight,1);
  assert.deepEqual(restore(),x);
  assert.ok(put(x,1,0));assert.deepEqual(deck(x).slice(0,2),[1,0]);
  x.preset=1;assert.deepEqual(deck(x).slice(0,2),[0,1]);
  x.rank=1;x.locks[0]=true;x.options[0]=1;
  assert.equal(optionFee(x),60);assert.ok(roll(x));assert.equal(x.options[0],1);
  const first=x.options.slice();assert.ok(selectOptions(x,2));assert.equal(x.locks[0],false);
  assert.ok(roll(x));assert.ok(selectOptions(x,0));assert.equal(x.locks[0],true);
  assert.deepEqual(x.options,first);
  x.forge=[10,10,18,10,12,12];x.forgeBreaks=3;x.miss[2]=3;assert.equal(forgeOdds(x,2),100);enhance(x,2);
  assert.equal(x.forge[2],19);assert.equal(x.miss[2],0);
}
{
  const old=fresh();old.forge=[6,3,1,1];old.miss=[1,0,0,0];delete old.forgeBreaks;
  save(old);const x=restore();
  assert.deepEqual(x.forge,[6,3,1,1,6,6]);assert.deepEqual(x.miss,[1,0,0,0,1,1]);
  assert.equal(advanceForge(x),false);assert.equal(forgeState(x).progress,23);
  x.ore=200;const before=stats(x),rand=Math.random;
  Math.random=()=>.999;
  try{
    assert.match(enhance(x,4),/실패/);assert.equal(x.ore,184);
    assert.equal(forgeState(x).total,23);assert.equal(x.miss[4],2);assert.equal(x.miss[0],1);
    Math.random=()=>0;assert.match(enhance(x,4),/성공/);
  }finally{Math.random=rand}
  assert.deepEqual(stats(x),before);assert.equal(forgeState(x).ready,true);
  assert.ok(advanceForge(x));assert.ok(!advanceForge(x));
  assert.equal(forgeState(x).cap,14);assert.equal(forgeValue(x,4),23.1);
  assert.ok(stats(x).attack>before.attack);
  x.bag[0][7]=1;x.bag[0][10]=1;
  assert.deepEqual(forgeDisplay(x,4),{s:0,id:10,owned:true,worn:false});
  equip(x,0,7);assert.equal(forgeDisplay(x,4).id,7);
  assert.equal(gearPercent(0,7,x),41.1);
  const wielding=stats(x).attack;
  assert.ok(enhance(x,0));assert.equal(stats(x).attack,wielding);
  equip(x,0,10);assert.equal(gearPercent(0,10,x),95.1);
  x.forge[4]=14;const ore=x.ore;assert.ok(!enhance(x,4));assert.equal(x.ore,ore);
  save(x);assert.deepEqual(restore(),x);
}
{
  const x=fresh();const old=stats(x);
  assert.equal(draw(x,0).length,0);assert.equal(x.coins,500);
  assert.ok(train(x,0));assert.equal(x.coins,465);assert.ok(stats(x).attack>old.attack);
  assert.equal(requirements(x,4).done,0);
  assert.ok(!learn(x,4));x.level=8;assert.ok(!learn(x,4));x.bag[1][3]=1;
  x.level=175;x.step=93;assert.ok(!learn(x,4));x.step=94;assert.ok(!learn(x,4));x.owned[47]=1;
  x.level=174;assert.ok(!learn(x,4));x.level=175;
  resetPeriods(x);
  assert.equal(x.activities.seals,25);
  const {item}=requirements(x,4);
  x.bag[1][item]=1;
  assert.ok(!learn(x,4,'materials'));x.pages[4]=1;
  assert.ok(!learn(x,4));
  const presets=structuredClone(x.decks);
  assert.ok(learn(x,4,'materials'));assert.equal(x.bag[1][3],1);assert.equal(x.pages[4],0);
  assert.equal(x.bag[1][item],0);
  assert.ok(!learn(x,4));x.pages[4]=2;assert.ok(learn(x,4));assert.equal(stats(x).points[4],2);
  assert.deepEqual(x.decks,presets);assert.ok(!deck(x).includes(4));
  assert.ok(put(x,4,2));assert.equal(deck(x)[2],4);deck(x).fill(null);
  const fight=new Battle(x);
  fight.request(4);assert.equal(fight.pending,-1);
  x.coins=0;x.ore=0;assert.ok(!train(x,1));assert.ok(!enhance(x,0));
  save(x);assert.deepEqual(restore(),x);
}
console.log('Migration, economy, enchants, equipment, presets and learning OK');

// Banking XP and spending one level are distinct actions, including after reload.
{
  const x=fresh();x.step=3;
  x.xp=levelXP(x)-1;
  assert.equal(levelUp(x),false);assert.equal(x.level,1);
  gain(x,true);for(let i=0;i<119;i++)gain(x,false);
  assert.equal(x.xp,62+Math.floor((20+119*2)*1.04));
  assert.equal(x.level,1);assert.equal(spare(x),0);
  save(x);
  const y=restore(),cost=levelXP(y),before=stats(y);
  assert.deepEqual(y,x);assert.ok(levelUp(y));
  assert.equal(y.level,2);assert.equal(spare(y),1);assert.ok(stats(y).attack>before.attack);
  assert.equal(y.xp,x.xp-cost);assert.equal(y.xpRemainder,x.xpRemainder);
  assert.ok(y.xp>levelXP(y));save(y);assert.deepEqual(restore(),y);
  y.xp=levelXP(y);assert.ok(levelUp(y));assert.equal(y.xp,0);assert.ok(!levelUp(y));
}
// A long automatic hunt must change location without rebuilding the field.
{
  // Keep camp placement independent of random draws in the 100-stage run.
  state=seed;
  const x=fresh();x.step=65;x.level=42;
  x.owned=[6,3,2,2,1,0,1,1,1,0,1,1];x.decks[0]=[blinkId,seekerId,2,3,4,6,7,8];x.wear=[3,2,2,0];
  const g=new Battle(x),{hero,hunt,camera,info}=g;
  let clearedGroups=0,focus=null,moved=0,minX=Infinity,maxX=0,minY=Infinity,maxY=0;
  for(let n=0;n<90*120;n++){
    const {x,y}=hero;
    g.tick(1/120);
    assert.equal(g.hunt,hunt);assert.equal(g.camera,camera);assert.equal(g.info,info);
    if(hunt.focus!==focus){
      if(focus){
        assert.equal(focus.live,0);
        assert.ok(!g.mobs.some(e=>e.camp===focus&&e.hp>0));
        clearedGroups++;
      }
      focus=hunt.focus;
    }
    assert.ok(inside(hero));
    if(Math.hypot(x-hero.x,y-hero.y)>.03)moved++;
    minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
    if(n%120===0)assert.ok(g.mobs.every(inside));
  }
  assert.ok(clearedGroups>15&&maxX-minX>750&&maxY-minY>750);
  assert.ok(moved>90*120*.12&&moved<90*120*.75,'Alternate between travelling and fighting');
  assert.equal(x.level,42);assert.ok(x.xp<levelXP(x));assert.equal(g.kills,x.fieldKills);
  assert.equal(x.xp,Math.floor(g.kills*12*(100+xpBonus(x))/100));
  assert.ok(x.fieldKills>g.startCount);assert.equal(x.step,65);
  g.input={x:hero.x>900?-1:1,y:0};step(g,30);assert.equal(hunt.focus,null);
  g.input.x=0;step(g,180);assert.ok(hunt.focus);
  x.auto=false;g.hero.hp=0;step(g,15);
  assert.equal(g.hunt,hunt);assert.ok(g.hero.hp>0);
  const {x:here,y:there}=hero;step(g,120);assert.equal(hero.x,here);assert.equal(hero.y,there);
}
for(const id of [4,5,2]){
  const g=duel(),e=g.spawn({x:940,y:1140},0,false,6);
  e.hp=e.max=10000;g.cooldown=Infinity;
  g.damage(e,1,id,{origin:{x:840,y:1140}});
  assert.ok(g.fx.some(f=>f.type==='contact'&&f.kind===id));assert.ok(lamps(g).length);
  if(id===4){step(g,7);assert.ok(g.time>0);step(g,19);assert.ok(recoilPose(e,g.time).up>45)}
  step(g,60);
  assert.ok(Math.abs(e.x-({4:1063,5:868,2:940})[id])<.001);
  assert.equal(e.y,1140);assert.equal(recoilPose(e,g.time).up,0);
}
{
  const g=duel(),e=g.spawn({x:940,y:1140},3,true,6);
  const cast=e.cast={at:0,impact:1,done:false};
  e.hp=e.max=10000;g.reducedMotion=true;
  g.damage(e,1,4,{dir:0});
  assert.equal(g.hold,0);assert.equal(g.shake,0);assert.equal(e.cast,cast);
  assert.equal(e.slide,null);assert.equal(e.stun,0);assert.equal(e.recoil.up,0);
}
{
  const g=new Battle(fresh(),undefined,undefined,true);
  while(g.time<g.lane.entry)step(g,1);
  const before=remaining(g),t=g.time;
  g.hold=.067;step(g,6);
  assert.equal(g.time,t);assert.ok(Math.abs(before-remaining(g)-.05)<1e-7);
}
console.log('Manual leveling, continuous hunting, impact timing, displacement and boss resistance OK');

// With no damage there is no group change, even past the former six-second deadline.
{
  const g=new Battle(fresh());
  g.cooldown=Infinity;g.hero.guard=Infinity;
  step(g,1);
  const c=g.hunt.focus;
  step(g,120*9);
  assert.equal(g.hunt.focus,c);assert.equal(c.live,c.count);assert.ok(!g.hero.moving);
  const last=g.mobs.filter(e=>e.camp===c);
  const one=last.pop();
  for(const e of last)g.damage(e,10000);
  step(g,120*3);assert.equal(g.hunt.focus,c);assert.equal(c.live,1);
  g.damage(one,10000);step(g,10);assert.equal(g.hunt.focus,c);
  step(g,48);assert.notEqual(g.hunt.focus,c);
}
for(const id of [1,2,3,4,5,6,7]){
  const g=duel(),h=g.hero,e=g.spawn({x:952,y:1140},0,false,5);
  e.hp=e.max=10000;g.cast(id,e);
  const {x,y,state}=h;
  assert.ok(state.hold>0);assert.ok(g.fx.some(f=>f.type==='gather'));
  g.input={x:0,y:1};
  const beams=new Set();
  // Requests to walk cannot tear the actor away from the cast.
  while(g.time+1/120<state.at+state.wind+state.hold){
    step(g,1);
    assert.equal(h.x,x);assert.equal(h.y,y);assert.equal(h.moving,false);assert.equal(h.state,state);
    if(g.time<state.wind)assert.equal(e.hp,e.max);
    if(id===2){
      for(const f of g.fx)if(f.type==='beam'){
        beams.add(f);assert.equal(f.x,x);assert.equal(f.y,y);assert.equal(f.dir,0);
        assert.ok(f.at>=state.wind);
      }
      if(beams.size&&e.hp>0)e.hp=0; // No retarget or early departure during the volley.
    }
  }
  if(id===2){
    assert.equal(beams.size,6);
    assert.ok(g.time-Math.max(...Array.from(beams,f=>f.at+f.duration))>.18);
  }
  step(g,4);assert.ok(h.y>y);assert.notEqual(h.state,state);
}
{
  const g=duel(),e=g.spawn({x:976,y:1140},0,false,5);
  e.hp=e.max=20000;g.cast(2,e);step(g,26);g.request(dashId);
  g.cooldown=Infinity; // Isolate the cancelled cast from automatic melee after dashing.
  step(g,140);
  assert.equal(e.hp,e.max);assert.ok(g.hero.x>910);
  assert.ok(!g.fx.some(f=>f.type==='beam'||f.type==='gather'));
}
console.log('Camp clear, stationary charge, complete volley, follow-through and dodge OK');

// A full preset keeps its other six slots. Unassigning a new art is persistent.
{
  const p=fresh();
  p.owned=[6,3,2,2,1,0,1,1,1,0];p.pages=[1,2,3,4,5,6,7,8,9,10];
  p.autoArts=[false,true,true,true,false,true,true,true,true,true];
  delete p.school;p.preset=1;p.decks=[[1,0,2,3,4,8,7,6],[0,1,2,3,4,6,7,8],[1,0,null,null,null,null,null,null]];
  save(p);
  const x=restore();
  assert.deepEqual(deck(x),p.decks[1]);
  assert.deepEqual(x.decks[0],p.decks[0]);assert.deepEqual(x.decks[2],[1,0,12,13,null,null,null,null]);
  assert.deepEqual(x.owned,[...p.owned,0,0,1,1,...Array(41).fill(0)]);assert.deepEqual(x.pages,[...p.pages,...Array(45).fill(0)]);
  assert.deepEqual(x.autoArts,[...p.autoArts,...Array(45).fill(true)]);
  put(x,0,1);x.autoArts[blinkId]=false;save(x);assert.deepEqual(restore(),x);
}
// Last public 18-art save, including a manually muted player and three full decks.
{
  const old=fresh();
  delete old.music;delete old.effects;delete old.screenShake;delete old.damageNumbers;
  old.sound=false;old.level=141;old.step=70;
  old.owned=Array.from({length:18},(_,i)=>i===9?0:i===10?6:1);
  old.pages=Array.from({length:18},(_,i)=>i%3);
  old.autoArts=Array.from({length:18},(_,i)=>i!==7);
  old.decks=Array.from({length:3},()=>[10,11,2,3,4,6,7,8]);
  save(old);
  const x=restore();
  assert.deepEqual(x.decks,old.decks);assert.equal(x.ride,4);
  assert.equal(x.sound,false);assert.ok(x.music&&x.effects);
  assert.ok(x.screenShake&&x.damageNumbers);
  for(const k of ['owned','pages','autoArts']){
    assert.deepEqual(x[k].slice(0,18),old[k]);
    assert.deepEqual(x[k].slice(18),Array(37).fill(k==='autoArts'?true:0));
  }
  // Only explicit learning changes the count and a full preset never loses a slot.
  assert.ok(learn(x,18));assert.deepEqual(x.decks,old.decks);
  save(x);assert.deepEqual(restore(),x);
}
function spar(g,x,y,camp){
  const e=g.spawn({x,y},0,false,9);
  e.camp=camp;e.hp=e.max=10000;e.next=Infinity;
  return e;
}
{
  const g=duel(),h=g.hero,camp={};
  const foes=[930,1037,1150,1240,1360,1470,1580].map(x=>spar(g,x,1140,camp));
  const outsider=spar(g,941,1093,{});
  g.request(blinkId);step(g,1);g.cooldown=Infinity;
  let hits=0,last=0;
  for(let i=0;i<135;i++){
    step(g,1);
    const victim=foes[hits];
    if(victim&&victim.hp<victim.max){
      assert.ok(Math.hypot(h.x-victim.x,h.y-victim.y)<60);
      assert.ok(Math.abs(g.time-last-(hits?.139:.065))<.019);
      last=g.time;hits++;
    }
    assert.ok(inside(h));
  }
  assert.equal(hits,6);assert.equal(g.hero.state,null);
  assert.equal(outsider.hp,outsider.max);assert.equal(foes[6].hp,foes[6].max);
}
for(const mode of ['first','swapped','cooldown','disabled','manual']){
  const g=duel();g.p.auto=true;
  spar(g,904,1140,{});
  if(mode==='swapped')put(g.p,1,0);
  if(mode==='cooldown')g.cds[0]=5;
  if(mode==='disabled')g.p.autoArts[0]=false;
  if(mode==='manual')g.request(2);
  step(g,1);assert.equal(g.hero.state.id,mode==='first'?0:mode==='manual'?2:1,mode);
}
for(const how of ['dash','auto','manual']){
  const g=duel(),camp={};
  const one=spar(g,1000,1140,camp),two=spar(g,1130,1140,camp);
  g.p.auto=how==='auto';
  if(g.p.auto)put(g.p,blinkId,0);else g.request(blinkId);
  step(g,12);assert.ok(one.hp<one.max);
  if(how==='dash')g.request(dashId);
  g.p.auto=false;g.cooldown=Infinity;
  step(g,100);assert.equal(two.hp<two.max,how==='manual');
}
{
  const g=duel(),camp={};
  const foes=[1110,1121,1132,1143,1154,1165].map((x,i)=>spar(g,x,1080+45*i,camp));
  g.request(seekerId);step(g,1);g.cooldown=Infinity;
  step(g,50);
  const blades=g.fx.filter(f=>f.type==='seeker');
  assert.equal(blades.length,5);
  assert.deepEqual(blades.map(f=>foes.indexOf(f.target)),[0,1,2,3,4]);
  assert.ok(foes.every(e=>e.hp===e.max));
  // A closer enemy from another group cannot draw a released blade.
  const outsider=spar(g,blades[0].x+15,blades[0].y,{});
  foes[0].hp=0;step(g,1);assert.equal(blades[0].target,foes[5]);
  const dir=blades[2].dir;
  foes[2].y+=92;step(g,1);assert.notEqual(blades[2].dir,dir);
  for(let i=0;i<90;i++){
    step(g,1);
    for(const f of blades)if(!f.done)assert.equal(f.target.hp,f.target.max);
  }
  assert.ok(blades.every(f=>f.done));assert.equal(outsider.hp,outsider.max);
  assert.ok(foes.slice(1).every(e=>e.hp<e.max));
}
for(const when of ['before','during','complete','nextWave']){
  const g=duel(),one=spar(g,1080,1140,{});
  // Measure raw contacts independently of the attack bonus from the unlocked loadout.
  g.status.crit=0;g.status.attack=1;g.cast(seekerId,one);
  if(when==='before'||when==='during'){
    step(g,when==='before'?7:21);g.request(dashId);
  }
  if(when==='nextWave'){step(g,34);one.hp=0}
  const other=spar(g,1090,1200,{});
  g.cooldown=Infinity;step(g,180);
  const n=when==='before'?0:when==='during'?1:5;
  if(when!=='nextWave')assert.equal(one.max-one.hp,n*techniques[seekerId].power);
  assert.equal(other.hp,other.max);
}
console.log('New loadout, six blink contacts, manual override, live tracking, retargeting and wave boundaries OK');

// Kill XP is spendable immediately. Time bonuses and materials wait in the chest.
{
  const p=fresh(),now=1714070000000;
  p.step=40; // Enough hunting capacity for the whole twelve-hour timer test.
  resetPeriods(p);
  assert.equal(collectHunt(p,now),null);
  for(let i=0;i<30;i++){
    const before=p.xp,drop=gain(p,false,true,now);
    assert.equal(p.xp-before,drop);assert.equal(p.xp,Math.floor((i+1)*624/100));
  }
  assert.equal(p.kills,30);assert.equal(p.coins,500);assert.equal(p.xp,187);assert.equal(p.ore,20);
  assert.equal(p.level,1);assert.ok(!canCollect(p.huntLoot));
  assert.equal(p.huntLoot.coins,90);assert.equal(p.huntLoot.ore,1);assert.equal(p.huntLoot.xp,0);
  save(p);const q=restore();assert.deepEqual(q,p);
  const full=accrueHunt(q,now+huntLimit*3);
  assert.equal(full.elapsed,huntLimit);
  assert.equal(full.xp,6*720);assert.equal(q.xp,187);
  assert.equal(full.coins,90+14*720);assert.equal(full.stones,360);assert.equal(full.ore,73);
  // No elapsed duration can unlock the chest. Even a full offline wallet
  // must continue receiving normal field kills.
  assert.equal(collectHunt(q,now+huntLimit*4),null);
  const target=huntTarget(q);
  for(let i=30;i<target-1;i++)gain(q,false,true,now+huntLimit*4);
  gain(q,true,false);assert.equal(q.huntLoot.kills,target-1);
  assert.equal(collectHunt(q,now+huntLimit*4),null);
  gain(q,false,true,now+huntLimit*4);
  const snap=structuredClone(q.huntLoot),balance=q.coins,experience=q.xp;
  const units=(target*6+60)*104; // field kills and one gate boss, +4% from starter arts
  assert.equal(snap.xp,6*720);assert.equal(experience,Math.floor(units/100));assert.equal(q.xpRemainder,units%100);
  const writer=localStorage.setItem;localStorage.setItem=()=>{throw Error('full')};
  assert.equal(collectHunt(q,now+huntLimit*4),false);
  assert.equal(q.coins,balance);assert.equal(q.xp,experience);assert.deepEqual(q.huntLoot,snap);
  localStorage.setItem=writer;
  assert.equal(collectHunt(q,now+huntLimit*4).coins,snap.coins);
  assert.equal(q.coins,balance+snap.coins);assert.equal(q.xp,experience+snap.xp);assert.equal(q.level,1);
  assert.equal(collectHunt(q,now+huntLimit*4),null);assert.deepEqual(restore(),q);
  const t=now+huntLimit*4;
  gain(q,false,true,t+30000);assert.equal(collectHunt(q,t+31000),null);
  assert.equal(accrueHunt(q,t+59999).coins,2);assert.equal(accrueHunt(q,t+60000).coins,16);
  assert.equal(accrueHunt(q,t+120000).stones,1);
  save(q);const again=restore();
  assert.equal(again.huntLoot.kills,1);
  for(let i=1;i<target;i++)gain(again,false,true,t+120000);
  assert.ok(collectHunt(again,t+120000));
  assert.equal(canCollect(again.huntLoot),false);
  for(let i=0;i<target;i++)gain(again,false,true,t+120000);
  const earned=again.xp;
  assert.equal(collectHunt(again,t+120000).xp,0);assert.equal(again.huntLoot.kills,0);assert.equal(again.xp,earned);
  const legacy=fresh();
  for(let i=0;i<210;i++)gain(legacy,false,true,t);
  accrueHunt(legacy,t+1200000);delete legacy.huntLoot.kills;save(legacy);
  assert.ok(canCollect(restore().huntLoot));
  const x=fresh();assert.deepEqual(characterAlerts(x).tabs,[true,false,false,false]);
  x.coins=35;assert.ok(characterAlerts(x).any);assert.ok(train(x,0));assert.equal(characterAlerts(x).any,false);
  x.coins=34;assert.equal(characterAlerts(x).tabs[0],false);
  x.xp=levelXP(x);assert.ok(characterAlerts(x).level&&characterAlerts(x).tabs[0]);levelUp(x);
  assert.deepEqual(characterAlerts(x).tabs,[false,true,false,false]);
  x.step=5;investGrowth(x,0);
  assert.deepEqual(characterAlerts(x).tabs,[false,false,true,false]);
  x.rank=1;assert.equal(characterAlerts(x).any,false);
  x.level=6;assert.deepEqual(characterAlerts(x).newPaths,[false,false,false,false]);
  x.step=10;assert.deepEqual(characterAlerts(x).newPaths,[false,true,true,true]);
  x.path=1;x.career.levels[0]=1;assert.deepEqual(characterAlerts(x).newPaths,[false,false,true,true]);
}
// Use the same thresholds as the operation, including separate weapon tracks.
{
  const x=Object.assign(fresh(),{coins:0,stones:0,ore:0});
  assert.deepEqual(menuAlerts(x),{character:false,book:false,gear:false,world:false,shop:false});
  for(const n of [1,10]){
    x.stones=drawCost*n-1;
    assert.equal(canDraw(x,n),false);
    assert.equal(menuAlerts(x).shop,x.stones>=drawCost);
    x.stones++;
    assert.equal(canDraw(x,n),true);
    assert.equal(menuAlerts(x).shop,true);
  }
  for(const i of [0,1,2,3,4,5]){
    x.forge.fill(1);x.forge[i]=0;
    x.ore=forgeFee(x,i)-1;
    assert.equal(menuAlerts(x).gear,false);
    x.ore++;
    assert.equal(menuAlerts(x).gear,true);
    assert.deepEqual(forgeAlerts(x).available,x.forge.map((_,j)=>i===j));
    assert.ok(enhance(x,i));
    assert.equal(menuAlerts(x).gear,false);
  }
  x.forge.fill(4);
  assert.ok(menuAlerts(x).gear&&forgeAlerts(x).ready);
  assert.ok(!forgeAlerts(x).available.some(Boolean));
  advanceForge(x);
  assert.equal(menuAlerts(x).gear,false);
  x.forge.fill(30);x.forgeBreaks=5;x.ore=999;
  assert.equal(menuAlerts(x).gear,false);
  x.bag[0][0]=3;assert.ok(menuAlerts(x).gear);
  x.bag[0][0]=1;x.bag[2][1]=1;assert.ok(menuAlerts(x).gear);
  best(x);assert.equal(menuAlerts(x).gear,false);
  x.pages[12]=3;assert.ok(menuAlerts(x).book);
}
// Legacy chests have one sum for kills and timed XP. Credit it exactly once,
// preserve both fractional bonuses and keep time-only rewards in the chest.
{
  const old=fresh(),now=1714070000000;
  Object.assign(old,{xp:20,xpRemainder:80,fieldKills:30});
  Object.assign(old.huntLoot,{at:now,kills:30,coins:96,ore:1,elapsed:60000,xp:64,xpRemainder:40});
  save(old);
  const p=restore();
  assert.equal(p.level,1);assert.equal(p.xp,85);assert.equal(p.xpRemainder,20);
  assert.equal(p.huntLoot.xp,0);assert.ok(!('xpRemainder' in p.huntLoot));
  assert.equal(p.huntLoot.coins,96);assert.equal(p.huntLoot.ore,1);assert.equal(p.huntLoot.kills,30);
  assert.ok(levelUp(p));assert.equal(p.xp,22);
  p.step=5;
  for(let i=30;i<huntTarget(p);i++)gain(p,false,true,now);
  accrueHunt(p,now+60000);save(p);
  const again=restore();assert.deepEqual(again,p);
  assert.equal(collectHunt(again,now+60000).xp,3);
  assert.equal(restore().xp,p.xp+3);
  Object.assign(old.huntLoot,{kills:0,xp:2,xpRemainder:0});save(old);
  const timed=restore();assert.equal(timed.xp,20);assert.equal(timed.huntLoot.xp,2);
  memory.delete(saveKey);
}
for(let lv=1;lv<=10;lv++){
  const chances=Array.from({length:6},(_,i)=>drawOdds(lv,i));
  assert.ok(Math.abs(chances.reduce((a,b)=>a+b,0)-1)<1e-10);
  assert.ok(chances.every(x=>x>=0));
  for(let i=0;i<6;i++){
    assert.equal(chances[i]>0,lv>=gradeOpensAt(i));
  }
}
console.log('Claim safety, timed loot, notification paths and ten levels of summon odds OK');
