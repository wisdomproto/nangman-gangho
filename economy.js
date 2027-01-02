import {parts,forgeNames,powerNames,trainingMax,growthCap,forgeState,
  artGrade,grades,books,requirements,activeDeck,presetFor,openSlots,slotLevels,seekerId,syllabus,nextLesson,huntLevel,forgeIndex,gearGrade} from './codex.js';
import {tier,bookProgress,artRole} from './masters.js';
import {cleared,highestRank} from './career.js';
import {pairs,activePairs,unlocked} from './links.js';
import {fieldLessonOrder,lessonJob,learned} from './field-lessons.js';
import {chapterOrder,finishTour} from './chapter-unlocks.js';
import {equipment,growthNames,trainingLimit} from './battle-stats.js';
import {bossPreparation,bossState} from './boss-loadout.js';
import {gearArts} from './gear-arts.js';
import {towerArt,towerFormation,towerWeapon,towerWeaponChange} from './tower-loadout.js';
import {passCost,passStage,passInterval,adPasses,adWait,dailyPasses,restorePasses,citadel,payFormation} from './gate-passes.js';

export function trainingCost(rank,i){
  const base=(35+5*i)*(1+rank*.36)**1.45;
  // Keep the old price curve up to rank 100 on the two extended tracks.
  const late=Math.max(0,100*rank/Math.min(100,trainingMax[i])-21);
  return Math.floor(base+late**4/50);
}
function trainingCostTo(p,i,goal){
  let price=0;
  for(let rank=p.training[i];rank<goal;rank++)price+=trainingCost(rank,i);
  return price;
}
function affordable(p,i,goal){
  return p.coins>=trainingCostTo(p,i,goal);
}
export const drawCost=100;
const adStones=10*drawCost;
export const forgeFee=(p,i)=>4+2*p.forge[i];

// The starter lesson needs about thirty kills. Later costs follow the measured
// changes of pace near levels 10, 20, 30, 40 and 50, in Gangho's reward units.
const xpAnchors=[
  [1,63],[2,245],[3,490],[5,730],[6,1100],[9,2050],[10,2900],[12,3300],
  [15,3600],[17,6800],[18,7850],[19,8300],[20,14150],[24,17200],[29,22000],
  [30,30800],[34,41800],[39,61500],[40,111000],[45,178000],[49,261000],[50,470000]
];
const entryCosts=xpAnchors.flatMap(([lv,cost],i)=>{
  const [end,next]=xpAnchors[i+1]||[lv+1,cost];
  return Array.from({length:end-lv},(_,j)=>Math.round(cost*(next/cost)**(j/(end-lv))));
});
function lateXP(level){
  const n=Math.max(0,level-40);
  return Math.floor(Math.min(n,200)**5/200000)+Math.max(0,n-200)*40000;
}
export const levelXP=({level})=>entryCosts[level-1]??(470000+4000*(level-50)+50*lateXP(level));
// Only these four costs changed from the second curve. Earlier saves used
// a separate formula at every level.
const oldThirdCosts=[4200,4900,6950,7200];
export function convertLegacyXP(level,xp,curve=1){
  if(!Number.isSafeInteger(xp)||xp<=0)return 0;
  let total=0;
  while(xp>0){
    if(curve===2&&level>=20)return total+xp;
    const cost=levelXP({level});
    const old=curve===2?(oldThirdCosts[level-16]??cost):48+Math.floor(Math.sqrt(level)*15)+lateXP(level);
    if(old===cost&&xp<old)return total+xp;
    if(xp<old)return total+Math.floor(cost*(xp/old));
    total+=cost;
    xp-=old;
    level++;
  }
  return total;
}
const missionXP=level=>Math.max(0,Math.min(level,50)-15)**2*4+
  50*lateXP(Math.min(level,160))+Math.max(0,level-50)*7000;
const missionRates={
  daily:{kill:1,stage:2,xp:4},
  weekly:{kill:4,stage:5,xp:7},
  repeat:{kill:.1,stage:1,xp:1}
};
// First clears, before the 20% boss premium. Ease into the Lv.20 cost
// increase, then leave room for tower, daily mission and return rewards.
const gateBase=[
  0,1200,[1500,1500,1600,1650,1650,4100,4100,8000,8500,8500],
  13750,66500,320000,370000,500000,1150000,
  [6,8,9,11,11,12,13,14,16,16].map(n=>n*490000)
];
export function gateXP(step){
  if(step>100){
    // Price the reward against the intended level, never the player's build.
    const n=step-100,expected=Math.min(184+n,169+Math.floor(n*1.15));
    // Above level 260 the hunt cap rises one level per gate. Do not let
    // accumulated clear rewards finance the next round indefinitely.
    const rate=n<=77?.48+n*.0056:Math.max(.72,.9112-(n-77)*.009);
    return Math.round(levelXP({level:expected})*rate*(step%5===0?1.2:1));
  }
  const stage=(step-1)%10+1;
  const chapter=gateBase[Math.floor((step-1)/10)];
  const base=Array.isArray(chapter)?chapter[stage-1]:chapter;
  return (base||0)*(stage%5===0?1.2:1);
}

// Each Korean game day has its own sweep allowance, even after several days away.
export const dailyKeys=2;
export const dayAt=t=>Math.floor((t+9*3600000)/86400000);
export const weekAt=(time=Date.now())=>Math.floor((dayAt(time)+3)/7);
const period=id=>({id,counts:{},claimed:{}});
const dailyKillBonuses=10;
const regular=['daily','weekly','repeat'];
const jobs={
  daily:[
    ['kill','적 처치',100,500,0,180],['train','수련',1,500,500],['draw','장비 소환',3,500],
    ['stage','관문 돌파',1,500],['gold','황금전 완료',1,500,1200],['xp','연무탑 완료',1,500,0,350],
    ['ad','보상 광고 시청 · 선택',2,adStones]
  ],
  weekly:[
    ['kill','적 처치',2500,2000],['stage','관문 돌파',10,2000],['draw','장비 소환',30,2000],
    ['gold','황금전 완료',7,2000,5000],['xp','연무탑 완료',7,2000,0,1500]
  ],
  repeat:[
    ['kill','적 처치',300,100],['level','캐릭터 레벨 1 상승',1,100],['stage','관문 돌파',5,300],
    ['draw','장비 소환',10,200],['gold','황금전 완료',1,200],['xp','연무탑 완료',1,200]
  ]
};
// The first two action counters retain their original save IDs. The last
// three entries only finish a pending job in older saves.
const guides=[
  ['kill',20,500,450],
  ['draw',1,1000,0],
  ['kill',45,500,280],
  ['dungeon',1,1000,0],
  ['kill',65,500,520]
];
// Count permanent progress even if the next lesson isn't on screen yet.
const milestones=[
  ['level',3,500,320],['attack',3,500,400],['points',2,500,0],['stage',5,1000,360],
  ['forge',1,500,0],['level',8,500,0],['arts',6,500,480],['stage',10,1000,0],
  ['gold',1,500,0],['health',5,500,640],['xp',1,500,0],['level',20,1000,0],
  ['arts',10,1000,900],['stage',20,1000,0],['forge',4,1000,850],
  ['attack',12,1000,0],['stage',30,1000,900],['arts',16,1000,0],['stage',40,1500,1200],
  ['xp',2,1000,0],['level',60,1000,1200],['forge',8,1000,0],['stage',50,1500,1500],
  ['gold',3,1000,0],['arts',25,1000,1500],['stage',60,1500,0],['level',100,1500,2000],
  ['stage',70,1500,0],['arts',36,1500,2000],['stage',80,2000,0],
  ['level',150,1500,2400],['stage',90,2000,0],['arts',45,1500,3000],['stage',100,3000,0]
];
// Teach growth before sending a new player to the summon screen. Older
// players who already claimed the draw keep their current milestone targets.
const beforeFirstDraw=milestones.findIndex(([event])=>event==='forge');
const firstTargets={attack:1,points:1};
const invested=p=>p.growth.reduce((s,n)=>s+n,0);
// Claimed missions already live in the player's save. Repeated goals and
// post-story assignments never restart the introductory hand.
export function firstMission(p,job){
  if(job.unlock)return false;
  const a=p.activities;
  if(a.journey)return !!job.tutorial&&(!job.attempted||job.count>=job.goal);
  if(!job.lesson)return a.index<2;
  return (a.lesson||0)===milestones.findIndex(([event])=>event===job.event);
}
const totalArtLevel=p=>p.owned.reduce((sum,_,i)=>sum+tier(p,i),0);
const upgrades=p=>totalArtLevel(p)-p.owned.filter(Boolean).length;
const lessonTypes={
  level:['캐릭터 Lv.',p=>p.level,'char'],attack:['공격 수련 Lv.',p=>p.training[0],'char'],
  health:['체력 수련 Lv.',p=>p.training[1],'char'],points:['능력치 성장',invested,'points'],
  forge:['무기 강화 +',p=>Math.max(p.forge[0],p.forge[4]||0,p.forge[5]||0),'forge'],arts:['무공 습득',p=>p.owned.filter(Boolean).length,'arts'],
  stage:['관문 돌파',p=>(p.round-1)*100+p.step+Number(p.won),'stage'],
  gold:['황금전',p=>p.activities.best.gold,'dungeons'],xp:['연무탑',p=>p.activities.best.xp,'dungeons']
};
// A new mechanic follows a useful reward or a gate that unlocked it.
// Goals here count permanent progress, including actions taken before assignment.
const opening=[
  ['level',2],['attack',1],['stage',1],['points',1],['stage',2],
  ['level',3],['arts',3],['loadout',3],['stage',3],['forge',1],['health',2],
  // Take on the first midboss at Lv.4. The tower and mission payouts after
  // 1-6 fund the run to Lv.6 without a separate idle wait for Lv.5.
  ['stage',4],['level',4],['stage',5],['draw',1],['armor',1],['stage',6],
  ['level',6],['arts',4],['loadout',4],['stage',7],['train',1,3],['draw',5],
  ['mastery'],['stage',8],['points',3],['forge',2],['stage',9],
  ['attack',5],['health',4],['stage',10]
];
const rotation=[
  'level','points','study','stage',
  'train','draw','gear','stage',
  'level','train','forge','stage',
  'study','kill','points','stage',
  'train','draw','mastery','stage'
];
const statOrder=[0,1,3,0,2,1,4,0,5];
const equipped=p=>activeDeck(p).filter(id=>id!=null).length;
// Compute the first lesson from the stable cursor, including saves made
// before a lesson was added. Armor and weapons share the forge event.
const firstLesson=event=>opening.findIndex(row=>row[0]===event);
function openingLesson(cursor,task){
  const kind=opening[cursor]?.[0];
  if(!kind||cursor!==firstLesson(kind))return false;
  return kind==='armor'?task.event==='forge'&&task.slot===1:task.event===kind;
}
// Interleave new floors without renumbering the saved opening/rotation cursor.
// Each chapter asks for at most one floor per dungeon. Never require a sweep.
export const dungeonOrders={4:'gold',6:'xp',8:'chase',10:'mine'};
function nextOrder(p,cursor,previous){
  const clear=cleared(p),weaponSlot=forgeIndex(0,p.wear[0]);
  if(previous?.event==='stage'&&previous.cursor!=null){
    // Auto-challenge can cross several gates before the displayed order is collected.
    // Leave the first unclaimed reward on a legacy save in its original place.
    const missed=Object.entries(dungeonOrders).find(([goal,key])=>clear>=goal&&!p.activities.best[key])?.[1];
    const event=missed??dungeonOrders[(previous.goal-1)%10+1]??dungeonOrders[(clear-1)%10+1];
    if(event){
      const best=p.activities.best[event]??0;
      if(best<Math.min(10,Math.ceil(clear/10))){
        return {cursor:cursor-1,event,goal:best+1,tutorial:best===0,stones:500,gold:0,xp:0};
      }
    }
  }
  // Keep the regular rotation cursor while preparing for the second midboss.
  if((clear===14||clear===19)&&previous?.cursor!=null){
    const extra={cursor:cursor-1,stones:500,gold:0,xp:0};
    const [attack,draws]=clear===14?[27,65]:[34,240];
    if(p.training[0]<attack&&affordable(p,0,attack))return {...extra,event:'attack',slot:0,goal:attack};
    if(p.draws<draws&&p.stones>=(draws-p.draws)*drawCost)return {...extra,event:'draw',goal:draws,lifetime:true};
    if(clear===19){
      if(p.training[1]<16&&affordable(p,1,16))return {...extra,event:'health',slot:1,goal:16};
      if(p.forge[weaponSlot]<5&&p.ore>=40)return {...extra,event:'forge',slot:weaponSlot,goal:5};
    }
  }
  const capacity=Math.min(p.owned.filter(Boolean).length,openSlots(p));
  const mastery=()=>p.owned.some((n,i)=>n&&bookProgress(p,i).left<=p.insight)
    ?{event:'mastery',goal:upgrades(p)+1}:null;
  // Every rotation includes a gate. Skip objectives that cannot be started,
  // e.g. spending points already invested, a locked slot or a maxed stat.
  for(;;cursor++){
    const intro=cursor<opening.length;
    const pos=cursor-opening.length,lap=Math.floor(pos/rotation.length);
    const [kind,target,slot]=intro?opening[cursor]:[rotation[pos%rotation.length]];
    const chapter=Math.min(10,1+Math.floor(clear/10));
    let task;
    if(intro){
      if(kind==='mastery')task=mastery();
      else if(kind==='armor')task={event:'forge',slot:1,goal:target};
      else if(kind==='draw')task={event:'draw',goal:target,lifetime:true};
      else task={event:kind,goal:target};
      if(kind==='train')task.slot=slot;
      if(kind==='attack')task.slot=0;
      if(kind==='health')task.slot=1;
      if(kind==='stage'&&clear>=target)continue;
      if(kind==='loadout'&&capacity<target)continue;
      if(kind==='arts'&&p.owned.filter(Boolean).length<target&&nextLesson(p,true)===undefined)continue;
      if(task&&openingLesson(cursor,task))task.tutorial=true;
    }else{
      switch(kind){
        case 'stage':task={event:kind,goal:clear+1};break;
        case 'kill':task={event:kind,goal:30+10*chapter};break;
        case 'level':{
          const goal=Math.min(p.level+1+Math.floor(chapter/4),huntLevel(p));
          if(goal>p.level)task={event:kind,goal};
          break;
        }
        case 'points':{
          const goal=Math.min(invested(p)+Math.min(chapter,4),p.level-1);
          if(goal>invested(p))task={event:kind,goal};
          break;
        }
        case 'train':{
          const start=lap*3+rotation.slice(0,pos%rotation.length).filter(k=>k==='train').length;
          for(let i=0;i<statOrder.length;i++){
            const s=statOrder[(start+i)%statOrder.length];
            const limit=trainingLimit(p,s);
            if(p.training[s]>=limit)continue;
            const goal=Math.min(limit,p.training[s]+(s<2?2:1));
            if(p.round>=2&&!affordable(p,s,goal))continue;
            task={event:kind,slot:s,goal};
            break;
          }
          break;
        }
        case 'draw':{
          const count=Math.min(5*chapter,Math.floor(p.stones/drawCost));
          if(count)task={event:kind,goal:count};
          break;
        }
        case 'gear':{
          const s=p.wear.findIndex((id,j)=>p.bag[j].some((q,k)=>q&&gearGrade(k)>gearGrade(id)));
          if(s>=0){task={event:'wear',slot:s,goal:gearGrade(p.wear[s])+1};break}
        }
        // With no upgrades in the bag, improve an equipped slot instead.
        case 'forge':{
          const {cap}=forgeState(p),slots=[weaponSlot,1,2,3];
          // The fourth forge breakthrough needs more than four capped slots.
          if(slots.every(i=>p.forge[i]>=cap))slots.push(...[0,4,5].filter(i=>i!==weaponSlot));
          const start=lap*2+Number(kind==='forge');
          for(let i=0;i<slots.length;i++){
            const s=slots[(start+i)%slots.length];
            if(p.forge[s]>=cap||p.ore<forgeFee(p,s))continue;
            task={event:'forge',slot:s,goal:p.forge[s]+1};break;
          }
          break;
        }
        case 'study':
          if(equipped(p)<capacity){task={event:'loadout',goal:equipped(p)+1};break}
          if(nextLesson(p,true)!==undefined){task={event:'arts',goal:p.owned.filter(Boolean).length+1};break}
        case 'mastery':task=mastery();break;
      }
    }
    if(!task)continue;
    // In the second tour, trying a new activity replaces one routine
    // enhancement. Never skip a prerequisite or a lesson already displayed.
    if(!intro&&p.round===2&&task.event==='mastery'&&clear<=p.activities.reviewUntil){
      delete p.activities.reviewUntil;
      continue;
    }
    if(task.event==='stage'&&previous?.event==='stage')task={event:'kill',goal:30+10*chapter};
    const stage=task.event==='stage',boss=stage&&task.goal%5===0;
    const stones=boss?1500:stage?1000:task.event==='draw'?1000:500;
    const gold=stage?300+chapter*60:task.event==='kill'?500+chapter*80:
      intro&&['level','points','forge'].includes(task.event)?240:0;
    const xp=task.event==='kill'?Math.floor(missionXP(p.level)/4):0;
    // The 2-10 preparation above owns health at this gate, even when a
    // few more sales are needed before Lv.16 becomes affordable.
    if(clear===19&&p.round===1&&task.event==='train'&&task.slot===1)continue;
    return fieldLessonOrder(p,clear,{...task,cursor,stones,gold,xp},previous);
  }
}
// Insert short lessons in front of the pending gate. Keeping the gate itself
// preserves the original reward and rotation cursor, including on old saves.
// These trigger arts lead to 파천권 and 귀영살. Other active pairs count too.
const starterPairs=[17,22].map(id=>pairs.find(q=>q.id===id));
const petalRain=21;
const artGoal=(art,goal)=>({event:'artLevel',art,goal});
function strengthen(p,id,cap=3){
  // Dedicated copies go first. Only commit to levels affordable now.
  const {level,have}=bookProgress(p,id);
  let target=level,budget=have+p.insight;
  while(target<cap&&budget>=target+1){target++;budget-=target}
  if(target>level)return artGoal(id,target);
}
function manualDraw(p,missing){
  const draws=10*missing-p.draws%10;
  if(missing>0&&p.stones>=draws*drawCost)return {event:'draw',goal:p.draws+draws,lifetime:true};
}
function preparePair(p,linked,goal){
  // A preset switch can leave the previously taught pair unequipped.
  const missingLink=linked.length+1<goal;
  const q=(missingLink&&starterPairs.find(q=>!unlocked(p,q)))||
    starterPairs.find(q=>!linked.includes(q));
  for(const id of [q.id,q.partner]){
    if(p.owned[id])continue;
    const r=requirements(p,id);
    if(p.level<r.lv)return {event:'level',goal:r.lv};
    return artGoal(r.trained?id:r.prior,1);
  }
  const upgrade=strengthen(p,q.id);
  if(upgrade)return upgrade;
  if(unlocked(p,q))return {event:'pair',art:q.id,goal};
  const partner=strengthen(p,q.partner);
  if(partner)return partner;
  // A player may have spent all common manuals on a different pair.
  const choices=pairs.filter(r=>unlocked(p,r));
  if(choices.length>=goal)return {event:'pair',art:choices.find(r=>!linked.includes(r)).id,goal};
  const missing=Math.min(...[q.id,q.partner].map(id=>bookProgress(p,id).left))-p.insight;
  return manualDraw(p,missing);
}
function oreFor(p,slot,goal){
  const steps=Math.max(0,goal-p.forge[slot]);
  return steps*(forgeFee(p,slot)+steps-1);
}
// Budget for both slots, then recalculate after the ring in case a strike failed.
function accessoryPractice(p){
  const total=goal=>oreFor(p,3,goal)+oreFor(p,2,goal);
  const mine=p.activities.best.mine;
  if(p.ore<total(8)&&mine<3)return {event:'mine',goal:mine+1};
  for(let goal=8;goal>Math.min(p.forge[2],p.forge[3]);goal--){
    if(p.ore>=total(goal))return {event:'forge',slot:p.forge[3]<goal?3:2,goal};
  }
}
function affordableLevel(p,limit){
  let level=p.level,xp=p.xp;
  while(level<limit){
    const cost=levelXP({level});
    if(xp<cost)break;
    xp-=cost;level++;
  }
  return level;
}
const needsXP=(p,goal)=>affordableLevel(p,goal)<goal;
const finger=26,thunder=pairs.find(q=>q.id===24);
// An older save may be missing a prerequisite further down the chain.
function missingArtLesson(p,art){
  let r=requirements(p,art);
  while(!r.trained){art=r.prior;r=requirements(p,art)}
  if(r.ready)return artGoal(art,1);
}
function combatPractice(p){
  const a=p.activities,lv=syllabus[finger][1],sixth=slotLevels[5];
  // Leave an explicit stop at the sixth slot before learning the new art.
  if(p.level<lv){
    if(a.best.xp<6&&needsXP(p,lv))return {event:'xp',goal:a.best.xp+1};
    return {event:'level',goal:p.level<sixth?sixth:lv};
  }
  for(const id of [finger,thunder.id,thunder.partner]){
    const equip=id===finger;
    if(equip?a.journey.fingerDone:a.journey.thunderDone)continue;
    if(!p.owned[id])return missingArtLesson(p,id);
    if(equip&&!activeDeck(p).includes(id))return {event:'slotArt',art:id,goal:1};
  }
  if(a.journey.thunderDone||activePairs(p).includes(thunder))return;
  if(unlocked(p,thunder))return {event:'pair',art:thunder.id,specific:true,goal:1};
  // Only ask for the ranks needed for this pair, spending spare copies first.
  const levels=[thunder.id,thunder.partner].map(id=>({id,...bookProgress(p,id)}));
  levels.sort((a,b)=>a.left-b.left||a.level-b.level);
  const next=levels[0];
  if(next.left<=p.insight)return artGoal(next.id,next.level+1);
  return manualDraw(p,next.left-p.insight);
}
// Teach a stronger field loadout during chapter five. Give returning players
// the same opportunities when their current order is already the 6-1 gate.
const sweepArt=0; // 태극검법
function sixthChapterPractice(p,stage){
  const crit=Math.min(16,trainingLimit(p,3));
  if(p.training[3]<crit&&affordable(p,3,crit))return {event:'train',slot:3,goal:crit};
  if(stage<51)return;
  const level=syllabus[sweepArt][1];
  if(p.level<level)return {event:'level',goal:level};
  if(invested(p)<level-1)return {event:'points',goal:level-1};
  if(p.activities.journey.sweepDone||activeDeck(p).includes(sweepArt))return;
  if(!p.owned[sweepArt])return missingArtLesson(p,sweepArt);
  return {event:'slotArt',art:sweepArt,goal:1};
}
// Focus on equipped skills. Leave a full, customised preset alone.
function crowdPractice(p){
  const seventh=slotLevels[6];
  if(p.level<seventh)return {event:'level',goal:seventh};
  const slots=activeDeck(p);
  if(slots.includes(null)&&!slots.includes(seekerId)&&!p.activities.journey.seekerDone){
    if(p.owned[seekerId])return {event:'slotArt',art:seekerId,goal:1};
    const lesson=missingArtLesson(p,seekerId);
    if(lesson)return lesson;
  }
  if(p.level<68)return {event:'level',goal:68};
  const area=slots.includes(sweepArt)?sweepArt:slots.find(id=>artRole(id)==='소탕');
  const targets=[];
  if(area!=null)targets.push([area,5]);
  if(slots.includes(seekerId))targets.push([seekerId,3]);
  // Pool the shortfall once. Dedicated copies only count towards their own art.
  let missing=-p.insight;
  for(const [id,goal] of targets){
    const {level,have}=bookProgress(p,id);
    let cost=0;
    for(let n=level+1;n<=goal;n++)cost+=n;
    missing+=Math.max(0,cost-have);
  }
  const draw=manualDraw(p,missing);
  if(draw&&!p.activities.journey.manualsDone)
    return {event:'draw',goal:draw.goal-p.draws,startDraws:p.draws,manuals:missing};
  for(const [id,goal] of targets){
    const task=strengthen(p,id,goal);
    if(task)return task;
  }
}
function armorPractice(p){
  // A fourth attempt is guaranteed. Budget for misses before issuing a goal.
  const {cap,ready}=forgeState(p);
  for(let goal=ready?14:Math.min(cap,14);goal>p.forge[1];goal--){
    if(p.ore>=4*oreFor(p,1,goal))return {event:'forge',slot:1,goal};
  }
  for(let goal=44;goal>p.training[1];goal--){
    if(affordable(p,1,goal))return {event:'health',slot:1,goal};
  }
}
// Targets are relative to the ten-point band shown in the character menu.
// Step 1 prepares the band. The following steps target individual stats.
const bossGrowth={
  70:{level:80,stage:2,targets:[[0,growthCap],[2,growthCap-1]]},
  80:{level:101,stage:2,targets:[[3,growthCap]]},
  90:{level:128,stage:3,targets:[[3,7]]}
};
const growthBase=job=>((job.growthStage??2)-1)*growthCap;
function bossPractice(p,{level,stage,targets}){
  if(p.level<level)return {event:'level',goal:level};
  const used=invested(p),free=p.level-1-used;
  const step=p.activities.journey.growthStep||0;
  if(stage===3&&p.growthBreaks+1<stage){
    if(!step)return {event:'points',promotion:true,goal:stage,growthStep:1};
    return;
  }
  if(free<=0)return;
  const first=p.growth.length*growthCap;
  if(!step&&used<first)return {event:'points',goal:first,growthStep:1};
  for(const [index,[attribute,target]] of targets.entries()){
    const growthStep=index+2;
    const count=p.growth[attribute]-(stage-1)*growthCap;
    if(step>=growthStep||count>=target)continue;
    const goal=Math.min(target,count+free);
    if(goal>0)return {event:'points',attribute,goal,growthStep,growthStage:stage};
  }
}
// The four equipped parts at +18 guarantee the third breakthrough. A ready
// breakthrough is always offered before the next strike in the forge.
function nextForgeCap(p){
  const state=forgeState(p);
  return state.ready?forgeState({...p,forgeBreaks:p.forgeBreaks+1}).cap:state.cap;
}
function ninthBossForge(p){
  const weapon=forgeIndex(0,p.wear[0]);
  const cap=nextForgeCap(p);
  for(const [slot,target] of [[3,18],[2,18],[1,18],[weapon,18],[weapon,22],[3,22]]){
    const goal=Math.min(target,cap);
    if(p.forge[slot]>=goal)continue;
    // A fourth attempt is guaranteed, even on an unlucky streak.
    if(p.ore>=4*oreFor(p,slot,goal))return {event:'forge',slot,goal,equippedWeapon:slot===weapon};
  }
}
// Keep the floor as the actual order. Its optional level-up has its own
// receipt, whether the order came from a lost gate or the chapter entrance.
const tower17Level=125;
function prepareTower17(p,task){
  if(p.round!==1||task?.event!=='xp'||task.goal!==17||p.activities.best.xp!==16)return;
  task.towerFloor=17;
  if(p.level<tower17Level&&!needsXP(p,tower17Level))task.before17=true;
}
// The 17th floor's first-clear XP helps fund the last two levels.
function towerPractice(p,tower){
  if(tower<17)return {event:'xp',goal:17};
  const focus=bossPractice(p,{level:133,stage:3,targets:[[3,9]]});
  if(focus)return focus;
  const crit=Math.min(21,trainingLimit(p,3));
  if(p.training[3]<crit&&affordable(p,3,crit))return {event:'train',slot:3,goal:crit};
  return {event:'xp',goal:18};
}
// Use the first-clear XP from floor 19. Keep the gate playable if the
// player spent their ore on another slot or hasn't unlocked +22 yet.
function finalBossPractice(p){
  const slot=2,goal=22;
  // Misses on the current rank count toward the guaranteed fourth strike.
  const budget=4*oreFor(p,slot,goal)-p.miss[slot]*forgeFee(p,slot);
  if(p.forge[slot]<goal&&nextForgeCap(p)>=goal&&p.ore>=budget)
    return {event:'forge',slot,goal,finalBoss:true};
  if(p.level<166)return {event:'level',goal:166,finalBoss:true};
  return bossPreparation(p);
}
function practiceTask(p,stage){
  if(stage>=40){
    const gate=campaignGate(p);
    // A new tower floor also counts for today's dungeon. Guide it before
    // offering to spend a key, and never charge a key just to get an order.
    if(gate.tower<gate.goal){
      if(gate.goal===18)return towerPractice(p,gate.tower);
      return {event:'xp',goal:gate.goal};
    }
    if(stage>=45&&stage<=51){
      const prep=sixthChapterPractice(p,stage);
      if(prep)return prep;
    }
    if((stage===100||p.activities.journey.prepare19)&&gate.tower===18){
      // A loss at 10-5 can suggest floor 19 before later gates have paid
      // their XP. Offer one affordable boost and return to the same gate.
      if(stage<100&&p.level<160){
        const goal=affordableLevel(p,160);
        if(goal<160){
          if(goal>p.level&&!p.activities.journey.earlyLevelDone)
            return {event:'level',goal,towerFloor:19,earlyTower:true};
          return;
        }
      }
      const focus=bossPractice(p,{level:160,stage:3,targets:[[3,growthCap],[2,growthCap]]});
      return {...(focus??{event:'xp',goal:19}),towerFloor:19,earlyTower:stage!==100};
    }
    if(stage===100&&p.round===1)return finalBossPractice(p);
    if(stage===64)return crowdPractice(p);
    if(stage===65)return armorPractice(p);
    if(bossGrowth[stage])return bossPractice(p,bossGrowth[stage])??(stage===90?ninthBossForge(p):undefined);
    return;
  }
  if(stage===30)return accessoryPractice(p);
  if(stage===36)return combatPractice(p);
  if(stage<15||stage>24)return;
  // Spread the pair lessons across the second midboss and chapter boss.
  if(stage===20&&p.activities.best.xp===2&&needsXP(p,15))return {event:'xp',goal:3};
  // Spread the Lv.19 preparation across gates 3-2, 3-3 and 3-4.
  const level=stage>=22?stage-5:stage>=20?15:10;
  if(p.level<level)return {event:'level',goal:level};
  if(stage<18)return;
  const linked=activePairs(p),done=Math.max(p.activities.pairLesson||0,linked.length);
  const slots=activeDeck(p);
  if(stage===20&&done<=1&&!p.activities.slotLesson&&slots.includes(null)&&!slots.includes(petalRain)){
    const r=requirements(p,petalRain);
    if(!r.level)return artGoal(r.trained?petalRain:r.prior,1);
    return {event:'slotArt',art:petalRain,goal:1};
  }
  if(done<(stage<22?1:2)){
    const lesson=preparePair(p,linked,done+1);
    if(lesson)return lesson;
  }
  if(stage>=19&&stage<=20&&linked.length===1)return strengthen(p,linked[0].partner);
  if(stage>=23){
    if(p.activities.best.gold===2&&p.training[2]<16&&!affordable(p,2,16))
      return {event:'gold',goal:3};
    if(p.training[2]<16&&affordable(p,2,16))return {event:'train',slot:2,goal:16};
    for(const q of linked){
      const upgrade=strengthen(p,q.id)||strengthen(p,q.partner);
      if(upgrade)return upgrade;
    }
    if(highestRank(p)<2){
      const slot=forgeIndex(0,p.wear[0]);
      if(p.forge[slot]<8&&forgeState(p).cap>=8&&p.ore>=oreFor(p,slot,8))
        return {event:'forge',slot,goal:8};
      if(p.training[0]<38&&affordable(p,0,38))return {event:'attack',slot:0,goal:38};
    }
    for(const q of linked){
      const upgrade=strengthen(p,q.id,4);
      if(upgrade)return upgrade;
    }
  }
}
function planPractice(p){
  const a=p.activities,j=a.journey;
  if(j?.event!=='stage'||j.cursor==null||a.practice||a.coach?.task||
      j.goal!==cleared(p)+1)return;
  const task=practiceTask(p,j.goal);
  if(!task)return;
  a.practice={...task,practice:true,stones:500,gold:0,xp:0};
  prepareTower17(p,a.practice);
  if(task.event==='xp'&&task.towerFloor===19){
    // Scan the bag once, not on every HUD update. The floor itself remains
    // the payable task even if the player clears it without changing gear.
    const weapon=towerWeapon(p),art=towerArt(p,19);
    if(weapon)a.practice.weaponPlan=weapon;
    if(art!=null)a.practice.towerPick=art;
  }
}
function orderJob(p,n,j=p.activities.journey){
  if(j===p.activities.journey&&p.round===1&&!j.tutorial&&openingLesson(j.cursor,j))j={...j,tutorial:true};
  if(j.discovery)return lessonJob(p,n,j)??orderJob(p,n,j.fallback);
  if(j.before17&&p.activities.best.xp<17)
    return {event:'level',goal:tower17Level,count:Math.min(tower17Level,p.level),route:'char',
      name:'캐릭터 Lv.'+tower17Level,n,practice:true,before17:true,towerFloor:17,stones:500,gold:0,xp:0};
  const {progress}=p.activities,{event,goal,slot}=j;
  const job=(name,route,value=progress)=>({...j,n,name,route,count:Math.min(goal,value)});
  if(Object.hasOwn(trials,event))return job(trials[event].name+' '+goal+'층','dungeons',p.activities.best[event]??0);
  if(event==='forge'&&j.equippedWeapon&&p.forge[slot]<goal){
    const current=forgeIndex(0,p.wear[0]);
    return {...job(forgeNames[current]+' 강화 +'+goal,'forge',p.forge[current]),slot:current};
  }
  if(event==='forge'&&slot==null){
    // A weapon change can switch tracks between two orders. Match the guide
    // to the equipped weapon without revoking an already earned reward.
    const current=forgeIndex(0,p.wear[0]);
    const track=p.forge[current]>=goal?current:([0,4,5].find(i=>p.forge[i]>=goal)??current);
    return job(forgeNames[track]+' 강화 +'+goal,'forge',p.forge[track]);
  }
  if(event==='draw'&&j.startDraws!=null)return job('장비 소환','shop',p.draws-j.startDraws);
  if(event==='draw')return job('장비 '+goal+'회 소환','shop',j.lifetime?p.draws:progress);
  if(event==='stage'){
    const stage=(goal-1)%100+1;
    return job(Math.ceil(stage/10)+'-'+(stage%10||10)+' 돌파','stage',cleared(p));
  }
  if(event==='bossSet')return job(gearArts[j.plan.id].set+' 세트 맞추기',event,j.count);
  if(event==='bossPair')return job(pairs.find(q=>q.id===j.plan.id).name+' 조합',event,j.count);
  if(event==='wear')return job(parts[slot]+' 등급 올리기','gear',gearGrade(p.wear[slot]));
  if(event==='loadout')return job('무공 '+goal+'개 편성','loadout',equipped(p));
  if(event==='arts')return job('무공 '+goal+'종 습득','arts',p.owned.filter(Boolean).length);
  if(event==='attack'||event==='health')return job(lessonTypes[event][0]+goal,'char',p.training[slot]);
  if(event==='realm')return job('경지 돌파','realm',p.rank);
  if(event==='career')return job(goal===1?'첫 전직':goal+'단 승급','career',Math.max(...p.career.levels));
  if(event==='slotArt')return job(books[j.art].name+' 장착','artLevel',Number(activeDeck(p).includes(j.art)));
  if(event==='artLevel')return job(books[j.art].name+(goal===1?' 습득':' 강화'),'artLevel',tier(p,j.art));
  if(event==='pair'){
    const linked=activePairs(p);
    if(j.specific)return job(thunder.name+' 조합','pair',Number(linked.includes(thunder)));
    const task=job('무공 '+goal+'쌍 조합','pair',linked.length);
    if(task.count<goal&&linked.some(q=>q.id===j.art)){
      const other=pairs.find(q=>!linked.includes(q)&&unlocked(p,q));
      if(other)task.art=other.id;
    }
    return task;
  }
  if(event==='mastery')return job('무공 강화','book',upgrades(p));
  if(event==='train')return trainingOrder(p,slot,goal,job(powerNames[slot]+' 수련','char',p.training[slot]));
  if(event==='level')return job('캐릭터 Lv.'+goal,'char',p.level);
  if(event==='points'&&j.promotion)return job('성장 '+goal+'단계 승급','points',p.growthBreaks+1);
  if(event==='points'&&j.attribute!=null)
    return job((j.towerFloor?growthNames:powerNames)[j.attribute]+' 성장','points',Math.max(0,p.growth[j.attribute]-growthBase(j)));
  if(event==='points')return job('능력치 성장','points',invested(p));
  if(event==='forge')return job(forgeNames[slot]+' 강화 +'+goal,'forge',p.forge[slot]);
  if(event==='kill')return job('적 '+goal+'명 처치','field');
}
// Keep the current task and receipt of an old save. Enter the new sequence
// at the next relevant lesson, without replaying early rewards.
function orderCursor(p,job){
  if(job.cursor!=null)return job.cursor+1;
  if(job.n===1)return 0;
  if(p.activities.journey||cleared(p)>=10)return opening.length;
  const gate=opening.findIndex(([event,goal])=>event==='stage'&&goal>cleared(p));
  const after=firstLesson(job.event)+1;
  if(job.event==='draw'&&cleared(p)<5)return 0;
  return Math.min(gate,Math.max(after,opening.findLastIndex(([event,goal])=>event==='stage'&&goal<=cleared(p))+1));
}
// A loadout change can cap a stat after an order was assigned. The player
// should never have to remove gear or pay for a zero-gain rank to settle it.
function trainingOrder(p,slot,goal,order){
  const limit=trainingLimit(p,slot);
  if(limit>=goal)return order;
  if(p.training[slot]>=limit)return {...order,name:powerNames[slot]+' 상한 달성',count:goal};
  return {...order,goal:limit};
}
// Read the already assigned endless job on devices using the old save format.
function continuingJob(p,n){
  const {journey,progress,index}=p.activities,{event,goal,slot}=journey;
  const bonus=Math.min(10,Math.floor((index-2)/11));
  const job=(name,route,stones,count=progress,gold=0)=>({
    event,goal,slot,n,name,route,stones,gold,xp:journey.xp||0,count:Math.min(goal,count)
  });
  switch(event){
    case 'train':return trainingOrder(p,slot,goal,job(powerNames[slot]+' 수련','char',500,p.training[slot]));
    case 'level':return job('캐릭터 Lv.'+goal,'char',700,p.level);
    case 'points':return job('능력치 성장','points',500,invested(p));
    case 'draw':return job('장비 '+goal+'회 소환','shop',500);
    case 'forge':return job(forgeNames[slot]+' 강화 +'+goal,'forge',1000,p.forge[slot]);
    case 'stage':return job('관문 1개 돌파','stage',1000,progress,600+bonus*60);
    case 'dungeon':return job('던전 1회 완료','dungeons',700);
    case 'mastery':return job('무공 레벨 합계','book',700,totalArtLevel(p));
    case 'kill':return job('적 '+goal+'명 처치','field',500,progress,500+bonus*80);
  }
}
const trials={
  gold:{name:'황금전',groups:[9,9,9,9],currency:'coins',icon:'gold',reward:'금화',
    goal:'금고 방어 · 4차 공세',help:'초록은 밀치기, 금빛은 전체 타격과 금고 회복! 4층까지는 초록도 약한 충격파를 줘요. 5층부터 금종 효과가 없을 때 금고가 추가 피해를 받아요.'},
  xp:{name:'연무탑',groups:[1],currency:'xp',icon:'xp',reward:'경험치',
    goal:'고수와 일대일 대련',help:'초록은 반격, 금빛은 2.25초간 피해 +135%! 5층부터 반격을 놓치면 고수가 체력 5%를 회복해요.'},
  chase:{name:'흑풍채',groups:[1,1,1],currency:'stones',icon:'crystal',reward:'소환석',
    goal:'도적 셋 추격',help:'포승줄로 묶으면 암기가 사라지고 피해가 45% 늘어요. 질주 중에 잡으면 3초 동안 묶이고 다음 도적에게 바로 포승줄을 쓸 수 있어요.'},
  mine:{name:'천철광산',groups:[4],currency:'ore',icon:'ore',reward:'강화석',
    goal:'광맥 4개 채굴',help:'광맥 수호령이 부른 낙석을 망치로 쳐내면 모든 광맥에 파편이 튀어요.'}
};
const trialFields=fn=>Object.fromEntries(Object.keys(trials).map(k=>[k,fn(trials[k])]));
// Tower progress is permanent and independent of the entry price.
const towerGoals=[0,4,6,9,11,14,16,18];
function towerBand(p){
  if(p.round!==1||p.won)return 0;
  return p.step<39?0:p.step===39?1:Math.floor(p.step/10)-2;
}
export function campaignGate(p){
  const a=p.activities,d=a.daily,need=p.won?0:passCost(p);
  const missions=Math.min(2,Object.keys(d?.claimed||{}).length);
  const dungeon=!!a.citadel&&!!d?.counts.dungeon,today=!!d?.seal;
  const seals=a.seals||0,tower=a.best.xp,goal=towerGoals[towerBand(p)];
  return {need,seals,missions,dungeon,today,tower,goal,locked:seals<need||tower<goal};
}
function awardSeal(p){
  const a=p.activities,d=a.daily;
  // The first formation teaches the renewable source before daily
  // training can pay. Later days accept any clear, including a sweep.
  if(!d.seal&&a.citadel&&d.counts.dungeon&&Object.keys(d.claimed).length>=2){
    d.seal=true;
    a.seals+=dailyPasses(p);
  }
}
export function finishCitadel(p,run,time=Date.now()){
  resetPeriods(p,time);
  const amount=payFormation(p,run);
  if(amount)record(p,'dungeon',1,time);
  return amount;
}
const offers={
  seal:{label:'강호패',interval:passInterval,limit:6,icon:'xp'},
  stones:{label:'소환석 '+adStones.toLocaleString('ko-KR')+'개',limit:5,amount:adStones,icon:'crystal'},
  fortune:{label:'처치 금화 2배 · 30분',limit:3,icon:'gold'},
  training:{label:'처치 경험치 5배 · 30분',limit:1,icon:'xp'},
  double:{label:'전리품 2배',limit:3,context:true},
  bounty:{label:'현상금 2배',limit:3,context:true},
  revive:{label:'관문 부활',limit:5,context:true},
  archive:{label:'장경각 열쇠 1개',limit:2,icon:'xp'},
  ...trialFields(t=>({label:t.name+' 열쇠 1개',limit:2,icon:t.icon}))
};
function ledger(){
  return {passVersion:1,seals:0,citadel:0,keys:{...trialFields(()=>dailyKeys),archive:dailyKeys},archives:[],best:trialFields(()=>0),index:0,progress:0,repeat:period(0)};
}
// A legacy save may have been closed on a failure detour. Remove pending
// suggestions while preserving the original gate and any earned receipt.
export function retireRetryOrders(p){
  const a=p.activities,j=a.journey;
  if(!j||j.event!=='stage')return;
  const retry=a.practice?.retry;
  if(!retry&&!a.coach&&j.towerPick==null&&!j.prepare19)return;
  const old=regularOrder(p),earned=old.count>=old.goal;
  if(earned&&old.coach)a.coach.retired=true;
  else delete a.coach;
  if(!earned||!old.towerSwap)delete j.towerPick;
  if(retry){
    if(earned&&old.towerLesson)retry.retired=true;
    else delete a.practice.retry;
  }
  if(j.prepare19&&j.goal<100){
    delete j.prepare19;
    if(a.practice?.earlyTower&&!earned)delete a.practice;
  }
}
export function migrateOrders(p){
  const a=p.activities;
  delete a.guideAfterKills;
  // One owner for each milestone. Existing completed preparations keep
  // their original payout, unfinished ones are taught one rank at a time.
  if(a.practice?.event==='career'||a.practice?.event==='realm'){
    const old=orderJob(p,0,a.practice);
    if(old.count<old.goal)delete a.practice;
  }
  if(a.journey?.cursor!=null){
    if(isPreparation(a.practice)&&!activePractice(p))delete a.practice;
    // Retire the old floor 20 detour. A completed task still has a reward.
    if(p.round===1&&a.best.xp<20&&a.journey.event==='stage'&&a.journey.goal===cleared(p)+1&&
       a.coach?.goal===a.journey.goal&&a.coach.task?.event==='xp'&&a.coach.task.goal===20)
      delete a.coach.task;
    // Preserve completed floor receipts and partially finished new lessons.
    if(a.best.xp===18&&a.journey.event==='stage'&&a.journey.goal===cleared(p)+1&&p.round===1){
      const pending=t=>t?.event==='xp'&&t.goal===19&&!t.towerFloor;
      if(pending(a.coach?.task)){delete a.coach.task;a.journey.prepare19=true}
      if(pending(a.practice)){delete a.practice;a.journey.prepare19=true}
      const early=a.practice;
      if(early?.earlyTower&&early.event==='level'&&early.goal===160&&needsXP(p,160)){
        delete a.practice;
        a.journey.prepare19=true;
      }
    }
    if(a.journey.event==='stage'&&a.journey.goal===cleared(p)+1){
      prepareTower17(p,a.practice);
      if(a.coach?.goal===a.journey.goal)prepareTower17(p,a.coach.task);
    }
    // Old saves could already be waiting on 18. Keep a completed reward.
    if(a.practice?.event==='xp'&&a.practice.goal===18&&!a.practice.retry&&a.best.xp<18&&
       a.journey.event==='stage'&&a.journey.goal===cleared(p)+1&&towerBand(p)===7)
      delete a.practice;
    planPractice(p);
    return;
  }
  if(!a.index)return;
  const old=regularOrder(p);
  // Honour earned rewards and partial action counters. Do not keep an
  // unfinished dungeon requirement or a distant late-game milestone.
  if(old.count>=old.goal||a.progress)return;
  if(old.route!=='dungeons'&&!(
    old.lesson&&(old.event==='stage'&&old.goal>cleared(p)+1||
    old.event==='level'&&old.goal>huntLevel(p)||
    old.event==='arts'&&old.goal>old.count+1)))return;
  const gate=opening.findIndex(([event,goal])=>event==='stage'&&goal>cleared(p));
  a.journey=nextOrder(p,gate<0?opening.length:gate);
  a.index=old.n-1;
  delete a.lesson;
}
export const freshTravelWeek=week=>({week,claimed:false,best:0,times:[0,0,0],attempts:0,run:null});
// The first four wins pay once per leg of a rewarded trip, even after a retreat.
export const freshTravelDay=id=>({id,clears:0,paid:[0,0,0,0]});
function resetPeriods(p,time=Date.now()){
  const a=p.activities,day=dayAt(time),week=weekAt(time);
  // Older saves may already be inside a chapter.
  restorePasses(p);
  // Add newly opened dungeons without refilling a spent allowance on older saves.
  for(const key in trials){
    a.best[key]??=0;
    a.keys[key]??=dailyKeys;
  }
  a.archives??=[];a.keys.archive??=dailyKeys;
  if(!a.daily||day>a.daily.id){
    a.keys.archive=dailyKeys;
    for(const key of Object.keys(trials))a.keys[key]=dailyKeys;
    a.daily=period(day);a.views={};
  }
  // One bundle for the day actually played. Returning after a long
  // absence never replays missed logins or recalculates a paid bundle.
  if(a.daily.loginPasses==null&&passCost(p)>0){
    a.daily.loginPasses=dailyPasses(p);
    a.seals+=a.daily.loginPasses;
  }
  if(!a.weekly||week>a.weekly.id)a.weekly=period(week);
  if(p.journey&&week>p.journey.week)Object.assign(p.journey,freshTravelWeek(week));
  if(p.journey&&(!p.journey.daily||day>p.journey.daily.id))p.journey.daily=freshTravelDay(day);
  // Keep a running game and a reloaded save on the same weekly boss roster.
  if(p.bounty&&week>p.bounty.week)Object.assign(p.bounty,{week,best:{}});
  if(p.endlessSeason&&week>p.endlessSeason.week)Object.assign(p.endlessSeason,{week,best:null,claimed:[]});
  return a;
}
function isPreparation(task){
  return task?.event==='bossSet'||task?.event==='bossPair';
}
function activePractice(p){
  const j=p.activities.practice;
  if(isPreparation(j)){
    const count=bossState(p,j);
    return count<0?undefined:{...j,count};
  }
  // A player who spent the remaining points elsewhere can keep challenging
  // the gate without resetting their build or claiming an unearned reward.
  const spent=j?.attribute!=null&&invested(p)>=p.level-1&&p.growth[j.attribute]<growthBase(j)+j.goal;
  // A manual clear takes priority over unfinished preparations. If the
  // player invested elsewhere, they can still follow the floor order.
  if(j?.towerFloor===19&&j.event!=='xp'&&(spent||p.activities.best.xp>=19)){
    const task=orderJob(p,0,j);
    if(task.count<task.goal)return {event:'xp',goal:19,practice:true,towerFloor:19,earlyTower:j.earlyTower,
      stones:j.stones,gold:j.gold,xp:j.xp};
  }
  if(!spent)return j;
}
// Alternate short, optional orders at the two chapter bosses. Compute the
// target once, so loot and the proceeds of automatic sales never move it.
function retryTraining(p,c,hurt){
  const rounds=c.used.filter(step=>step==='retryTrain').length;
  if(rounds>=3)return;
  // HP / damage reduction for deaths, critical damage / attack for timeouts.
  const choices=hurt?[[1,5],[4,5]]:[[2,6],[0,3]];
  if(rounds===1)choices.reverse();
  for(const [slot,ranks] of choices){
    const limit=Math.min(trainingLimit(p,slot),p.training[slot]+ranks);
    let goal=p.training[slot],budget=Math.floor(p.coins*.4);
    while(goal<limit){
      const price=trainingCost(goal,slot);
      if(price>budget)break;
      budget-=price;
      goal++;
    }
    if(goal>p.training[slot])return {event:'train',slot,goal,step:'retryTrain'};
  }
}
function gateRetry(p,c,reason){
  const draws=c.used.filter(step=>step==='retryDraw').length;
  const budget=Math.floor(p.stones/4);
  const goal=Math.min(c.goal===60?60:100,Math.floor(budget/(10*drawCost))*10);
  const draw=draws<2&&goal>=10&&{event:'draw',startDraws:p.draws,goal,step:'retryDraw'};
  const train=retryTraining(p,c,reason==='체력 소진');
  const next=c.used.at(-1)==='retryTrain'?draw||train:train||draw;
  if(next)return {...next,retryGate:c.goal===60?'6-10':'8-10'};
}
// A short first setback should lead to an upgrade visible on the next try.
// Never force a draw or buy extra dungeon keys to retry an early gate.
function earlyRetry(p,c,reason){
  const hurt=reason==='체력 소진',slot=hurt?1:forgeIndex(0,p.wear[0]);
  const step=hurt?'retryArmor':'retryWeapon';
  const retryGate=Math.ceil(c.goal/10)+'-'+(c.goal%10||10);
  if(!c.used.includes(step)){
    const limit=Math.min(p.forge[slot]+3,forgeState(p).cap);
    for(let goal=limit;goal>p.forge[slot];goal--){
      if(p.ore>=oreFor(p,slot,goal))return {event:'forge',slot,goal,step,retryGate};
    }
  }
  const train=retryTraining(p,c,hurt);
  if(train)return {...train,retryGate};
}
// Other purchases can make a once-affordable detour unaffordable. Always
// leave the original gate playable, and keep a completed receipt claimable.
function availableCoach(p,task){
  if(!task?.retryGate)return !!task;
  if(task.event==='forge')return p.ore>=oreFor(p,task.slot,task.goal);
  return task.event==='draw'?p.stones>=(task.goal-(p.draws-task.startDraws))*drawCost:
    affordable(p,task.slot,task.goal);
}
// A failed gate keeps its original payout. Offer short, affordable steps
// between retries and remove them immediately if the player clears the gate.
export function coachGate(p,reason){
  const a=p.activities,j=a.journey;
  if(!j||j.event!=='stage'||activePractice(p)||j.goal!==cleared(p)+1||j.cursor==null)return;
  if(a.coach?.goal!==j.goal)a.coach={goal:j.goal,used:[]};
  const c=a.coach;
  if(availableCoach(p,c.task))return;
  delete c.task;
  const early=[15,20,24,25].includes(j.goal);
  if(p.round===1&&(early||j.goal===60||j.goal===80)){
    if(!early)c.losses=(c.losses??c.used.length)+1;
    const next=early?earlyRetry(p,c,reason):c.losses>=3&&gateRetry(p,c,reason);
    if(next){
      c.task={...next,coach:true,cursor:j.cursor,stones:500,gold:500,xp:0};
      return;
    }
  }
  if(j.goal===100&&p.round===1){
    if(isPreparation(a.practice)&&!activePractice(p))delete a.practice;
    planPractice(p);
    if(a.practice)return;
    // Two short, affordable lessons per failure type, then just retry.
    const slot=reason==='체력 소진'?1:2;
    const attempts=c.used.filter(step=>step==='final'+slot).length;
    if(attempts>=2)return;
    const limit=Math.min(trainingMax[slot],p.training[slot]+(attempts?2:3));
    for(let goal=limit;goal>p.training[slot];goal--){
      if(!affordable(p,slot,goal))continue;
      c.task={event:'train',slot,goal,step:'final'+slot,coach:true,finalBoss:true,cursor:j.cursor,stones:500,gold:500,xp:0};
      break;
    }
    return;
  }
  const slot=forgeIndex(0,p.wear[0]),cap=forgeState(p).cap;
  const options=[
    p.forge[slot]<cap&&p.ore>=forgeFee(p,slot)&&{event:'forge',slot,goal:p.forge[slot]+1},
    p.training[0]<trainingMax[0]&&p.coins>=trainingCost(p.training[0],0)&&{event:'attack',slot:0,goal:p.training[0]+1},
    !c.used.includes('retryDraw')&&p.stones>=2000&&{event:'draw',goal:p.draws+20,lifetime:true},
    p.training[1]<trainingMax[1]&&p.coins>=trainingCost(p.training[1],1)&&{event:'health',slot:1,goal:p.training[1]+1},
    (p.round!==1||a.best.xp<19)&&a.best.xp<Math.ceil(j.goal/5)&&{event:'xp',goal:a.best.xp+1}
  ];
  // Extra retries after the initial coaching sequence should lead to a
  // meaningful equipment upgrade, not another single rank of training.
  if(c.used.length>=5&&j.goal>=20){
    const goal=Math.min(p.forge[slot]+3,cap);
    const cost=oreFor(p,slot,goal);
    if(goal>p.forge[slot]&&p.ore>=cost&&!c.used.includes('weapon')){
      c.task={event:'forge',slot,goal,step:'weapon',coach:true,cursor:j.cursor,stones:500,gold:500,xp:0};
      return;
    }
    if(p.training[2]<16&&affordable(p,2,16))options.push({event:'train',slot:2,goal:16});
  }
  const task=options.find(t=>t&&!c.used.includes(t.event));
  if(task?.event==='xp'&&task.goal===19&&p.round===1){
    j.prepare19=true;
    planPractice(p);
    return;
  }
  if(task){
    c.task={...task,coach:true,cursor:j.cursor,stones:500,gold:500,xp:0};
    prepareTower17(p,c.task);
  }
}
// A loss can suggest a short detour, but the floor stays the payable
// objective. A manual win before the detour is done takes precedence.
function towerGrowth(p,floor,retry){
  const slot=retry.hurt?1:2;
  // Save one more training lesson for after a level-up. Never require
  // the player to buy resources or grind out an unaffordable rank.
  const train=()=>{
    if(retry.trained>=2)return;
    const limit=Math.min(trainingMax[slot],p.training[slot]+3);
    for(let goal=limit;goal>p.training[slot];goal--)
      if(affordable(p,slot,goal))return {event:'train',slot,goal};
  };
  if(!retry.trained){
    const task=train();
    if(task)return task;
  }
  const limit=Math.min(floor===18?136:163,p.level+3);
  if(!retry.leveled){
    for(let goal=limit;goal>p.level;goal--)
      if(!needsXP(p,goal))return {event:'level',goal};
  }
  return train();
}
function towerFocus(p,retry){
  const attribute=retry.hurt?1:2;
  const free=p.level-1-invested(p),base=2*growthCap;
  if(p.growthBreaks!==2||free<=0||p.growth[attribute]<base)return;
  const current=p.growth[attribute]-base;
  const goal=Math.min(growthCap,current+Math.min(3,free));
  if(goal>current)return {event:'points',attribute,growthStage:3,goal};
}
export function coachTower(p,trial,report){
  const {journey:j,practice,best}=p.activities,floor=trial?.level;
  if(trial?.kind!=='xp'||![18,19].includes(floor)||best.xp!==floor-1||practice?.event!=='xp'||practice.goal!==floor||
     j?.event!=='stage'||j.goal!==cleared(p)+1||report?.won||report?.floor!=null&&report.floor!==floor)return;
  if(floor===18&&j.towerPick==null&&!j.towerDone){
    const art=towerArt(p,18);
    if(art!=null)j.towerPick=art;
  }
  if(!Number.isFinite(report?.left))return;
  const retry=practice.retry??={trained:0,leveled:false};
  Object.assign(retry,{left:report.left,hurt:report.reason==='체력 소진',
    perfect:report.perfect||0,missed:report.missed||0,counters:report.counters||0});
  // Preserve an in-progress (or already earned) lesson across manual retries.
  const pending=regularOrder(p);
  if(pending.towerLesson)return;
  // A preset or a balance may have changed since the last attempt.
  delete retry.task;
  const swap=pending.towerSwap||pending.event==='towerWeapon';
  const close=!retry.hurt&&retry.left<=5&&!retry.closeTried;
  if(close)retry.closeTried=true;
  if(!swap&&!close)retry.task=towerGrowth(p,floor,retry);
  retry.suggest=!!(swap||close||retry.task);
}
function towerLesson(p,order){
  const next=order.retry.task;
  if(!next)return;
  const job=orderJob(p,order.n,{...next,towerFloor:order.goal,towerLesson:true,practice:true,stones:order.stones,gold:0,xp:0});
  if(job.count>=job.goal)return job;
  // Spending a resource elsewhere must not strand the retry behind a disabled button.
  if(next.event==='train'&&!affordable(p,next.slot,next.goal))return;
  if(next.event==='level'&&needsXP(p,next.goal))return;
  if(next.event==='points'&&p.level-1-invested(p)<job.goal-job.count)return;
  return job;
}
export const canCollect=h=>h.target>0&&h.kills>=h.target&&!!(h.coins||h.xp||h.ore||h.stones);
// Short, live directions never replace the saved objective. Receiving the
// resource restores the original goal without a second reward or a new cursor.
function supplyOrder(p,j){
  const a=p.activities,d=a.daily,away=p.gifts?.away;
  const help={n:j.n,goal:1,count:0,stones:0,assist:true,resume:j.name};
  if(away&&(away.coins||away.xp||away.stones||away.ore)&&
    (j.event==='stage'||j.event==='level'||j.route==='char'||j.fundTraining))
    return {...help,event:'away',route:'away',name:'자리 비움 보상',gold:away.coins,xp:away.xp,stones:away.stones||0};
  // During the first XP ramp show the next actionable step. This never
  // advances the order or grants a second reward. Stop as soon as a manual
  // level, mission receipt or chest can supply the remaining XP.
  if(j.event==='level'&&p.round===1&&p.step>=20&&p.step<30&&p.level<huntLevel(p)){
    const cost=levelXP(p),loot=p.huntLoot;
    if(p.xp<cost&&!xpQuest(p)){
      const chest=p.xp+loot.xp>=cost;
      if(!chest||(!canCollect(loot)&&loot.target>loot.kills)){
        const count=chest?loot.kills:p.xp,goal=chest?loot.target:cost;
        return {...help,event:'kill',route:'field',fieldStudy:true,count,goal,
          name:chest?'전리품 사냥':'경험치 사냥',status:Math.floor(count/goal*100)+'%'};
      }
    }
  }
  const slot=j.slot;
  if(j.route==='char'&&slot!=null&&cleared(p)>=4&&p.training[slot]<trainingLimit(p,slot)){
    const shortage=trainingCost(p.training[slot],slot)-p.coins;
    if(shortage>0&&!(canCollect(p.huntLoot)&&p.huntLoot.coins)){
      const best=a.best.gold,sweep=best>0&&a.keys.gold>0&&dungeon('gold',best).amount>=shortage;
      const floor=sweep?best:best+1,run=dungeon('gold',floor);
      return {...help,event:'gold',route:'dungeons',name:'황금전 '+floor+'층 '+(sweep?'소탕':'도전'),
        floor,sweep,shortage,stat:slot,rank:p.training[slot]+1,amount:sweep?run.amount:run.first};
    }
  }
  if(j.event!=='stage'||p.won)return j;
  const g=campaignGate(p);
  if(g.tower<g.goal||g.seals>=g.need)return j;
  if(!g.today&&g.dungeon&&g.missions<2){
    const daily=jobs.daily.findIndex(([key,,need])=>!d.claimed[key]&&d.counts[key]>=need);
    if(daily>=0)return {...help,event:'seal',dailyReminder:true,name:'일일 보상 받기',route:'daily',
      daily,status:g.missions+'/2',amount:dailyPasses(p)};
  }
  const run=citadel(p);
  return {...help,event:'seal',route:'citadel',kind:'citadel',floor:run.level,amount:run.amount,
    name:'철패진 '+run.level+'층',status:'도전 ›',shortage:g.need-g.seals,resume:passStage(p)+' 돌파'};
}
function mainJob(p){
  const j=regularOrder(p),a=p.activities;
  // Pay an earned objective first. A new tour must not cover a receipt,
  // a floor prerequisite, or a partially completed action counter.
  if(j.count>=j.goal)return j;
  if(a.chapterOrders?.length){
    const tour=chapterOrder(p);
    if(tour&&(tour.count||(!a.progress&&(tour.growth||!j.practice&&!j.fundTraining&&j.event!=='seal'))))return tour;
  }
  return supplyOrder(p,j);
}
// Finance the pending training order without consuming its progress or cursor.
// Only paid dungeon clears and real sales can create a claimable receipt.
function trainingFunds(p,n,j){
  if((p.round===1&&p.step<97)||p.won||!['train','attack','health'].includes(j.event))return;
  if(p.round>=2&&!j.funding&&p.coins>=trainingCost(p.training[j.slot],j.slot))return;
  const fund=j.funding;
  const shortage=trainingCostTo(p,j.slot,Math.min(trainingLimit(p,j.slot),j.goal))-p.coins;
  const task={n,fundTraining:true,stat:j.slot,rank:j.goal,shortage,stones:500,gold:0,xp:0};
  if(fund?.receipt){
    const {floor,sweep,amount}=fund.receipt;
    return {...task,event:'gold',route:'dungeons',name:'황금전 '+floor+'층 '+(sweep?'소탕':'돌파'),
      floor,sweep,amount,goal:1,count:1};
  }
  const sale=fund?.sale;
  if(sale){
    const drawsLeft=Math.min(sale.limit-(p.draws-sale.start),Math.floor(p.stones/drawCost));
    // Stopping early never credits an unsold item. A dry run or a change in
    // settings leaves the gold dungeon accessible without another purchase.
    const done=sale.sold>=sale.goal||shortage<=0||drawsLeft<=0;
    if(done?sale.sold>0:p.summon.sell)
      return {...task,event:'draw',route:'shop',name:'장비 소환·판매',drawsLeft:done?0:drawsLeft,
        goal:done?sale.sold:sale.goal,count:sale.sold,amount:sale.amount};
  }
  if(shortage<=0)return;
  const best=p.activities.best.gold,amount=best?dungeon('gold',best).amount:0;
  // One quick sweep first. Save the next key when the gap needs a new floor.
  const sweep=best>0&&p.activities.keys.gold>0&&(!fund||shortage<=amount);
  const floor=sweep?best:best+1;
  return {...task,event:'gold',route:'dungeons',name:'황금전 '+floor+'층 '+(sweep?'소탕':'돌파'),
    floor,sweep,amount:sweep?amount:dungeon('gold',floor).first,goal:1,count:0};
}
function paidTrainingFunds(p,job){
  const j=p.activities.journey;
  const first=!j.funding.started;
  j.funding={started:true};
  if(!first||job.shortage<=0||!p.summon.sell)return;
  // One optional sale run per training target. Reserve at least 75% of stones.
  const limit=Math.min(100,Math.floor(p.stones/(4*drawCost)));
  if(limit>0)j.funding.sale={start:p.draws,limit,goal:Math.min(50,limit,Math.ceil(job.shortage/20)),sold:0,amount:0};
}
export function recordTrainingSale(p,gold){
  const sale=p.activities.journey?.funding?.sale;
  if(!sale||p.draws<=sale.start||p.draws>sale.start+sale.limit||sale.sold>=sale.goal)return;
  sale.sold++;
  sale.amount+=gold;
}
function regularOrder(p){
  const a=p.activities,lesson=a.lesson||0,n=a.index+lesson+1;
  if(availableCoach(p,a.coach?.task)&&a.journey?.event==='stage'&&a.coach.goal===a.journey.goal&&a.coach.goal===cleared(p)+1)
    return orderJob(p,n,a.coach.task);
  const practice=activePractice(p);
  if(practice&&a.journey?.event==='stage'){
    const task=orderJob(p,n,practice),art=task.towerPick??a.journey.towerPick;
    const preparing=task.event==='xp'&&task.count<task.goal&&cleared(p)<a.journey.goal;
    if(preparing&&task.weaponPlan){
      const plan=towerWeaponChange(p,task.weaponPlan);
      if(plan)return {...task,...plan,event:'towerWeapon',name:equipment[0][plan.weapon]+' 장착',
        route:'towerWeapon',goal:1,count:Number(plan.done)};
    }
    if(preparing&&art!=null&&[18,19].includes(task.goal)&&p.owned[art]){
      const {preset,deck,replace}=towerFormation(p),done=deck.includes(art);
      if(done||replace>=0&&p.autoArts[art])return {...task,event:'slotArt',art,towerSwap:true,towerFloor:task.goal,preset,replace,
        name:books[art].name+' 장착',route:'artLevel',goal:1,count:Number(done)};
    }
    if(preparing&&task.retry)
      return towerLesson(p,task)??{...task,towerFloor:task.goal,name:'연무탑 '+task.goal+'층 재도전'};
    if(cleared(p)<a.journey.goal||task.count>=task.goal)return task;
  }
  if(a.journey)return trainingFunds(p,n,a.journey)??(a.journey.cursor!=null?orderJob(p,n):continuingJob(p,n));
  // Let a partially completed old guide pay out before switching to milestones.
  const introduction=a.index===1&&lesson<beforeFirstDraw;
  if((introduction||a.index>=2)&&!a.progress&&lesson<milestones.length){
    const [event,target,stones,gold]=milestones[lesson];
    const goal=introduction?firstTargets[event]??target:target;
    const [title,current,route]=lessonTypes[event];
    const name=event==='stage'?Math.ceil(goal/10)+'-'+(goal%10||10)+' 돌파':
      route==='dungeons'?title+' '+goal+'층':event==='arts'||event==='points'?title:title+goal;
    const slot=event==='attack'||event==='forge'?0:event==='health'?1:undefined;
    const xp=0;
    return {event,goal,stones,gold,xp,name,route,n,slot,lesson:true,count:Math.min(goal,current(p))};
  }
  const [event,base,stones,gold]=guides[a.index%guides.length];
  const cycle=Math.min(8,Math.floor(a.index/guides.length));
  const goal=base+(event==='kill'?cycle*10:0);
  const name=event==='kill'?'적 '+goal+'명 처치':event==='draw'?'장비 '+goal+'회 소환':'던전 '+goal+'회 완료';
  // Players who tried summoning on their own don't need to spend again for the tutorial.
  const count=a.index===1&&p.draws>0?goal:a.progress;
  return {event,name,goal,stones,gold:gold?gold+cycle*110:0,
    route:({draw:'shop',dungeon:'dungeons',kill:'field'})[event],n,count};
}
function record(p,event,n=1,time=Date.now()){
  const a=resetPeriods(p,time);
  for(const key of regular){
    const counts=a[key].counts;
    counts[event]=(counts[event]||0)+n;
  }
  // Permanent objectives read the live stat directly. Only actions need a counter.
  if(!['kill','draw','stage','dungeon'].includes(event))return;
  let job=a.journey||regularOrder(p);
  // A player may spend the materials or switch option pages before tapping
  // the guide. Count the displayed fallback, without scanning on every kill.
  if(job.discovery&&job.fallback?.event===event&&!lessonJob(p,a.index+1,job))job=job.fallback;
  if(event==='dungeon')awardSeal(p);
  if(!job.lesson&&event===job.event)a.progress=Math.min(job.goal,a.progress+n);
}
function questXP(a,key,event,base,bonus){
  if(key==='repeat'&&event==='kill'&&a.daily.killBonuses>=dailyKillBonuses)return 0;
  return a[key].paidXP?.[event]??(base+Math.floor(bonus*(missionRates[key][event]||0)));
}
function listJobs(p,key,time=Date.now()){
  const a=resetPeriods(p,time);
  if(key==='main')return [mainJob(p)];
  const bucket=a[key];
  const bonus=missionXP(p.level);
  return (jobs[key]||[]).map(([event,name,goal,stones,gold=0,base=0])=>({
    event,name,goal,stones,gold,xp:questXP(a,key,event,base,bonus),
    count:bucket.counts[event]||0,paid:key!=='repeat'&&!!bucket.claimed[event],
    n:key==='repeat'?(bucket.claimed[event]||0)+1:0
  }));
}
export const claimable=job=>!job.paid&&job.count>=job.goal;
export const claimCount=(key,job)=>!claimable(job)?0:key==='repeat'?Math.floor(job.count/job.goal):1;
export function readyQuest(p,time=Date.now()){
  return regular.find(key=>listJobs(p,key,time).some(claimable));
}
// The HUD reads the current buckets often. Do not reset a period or create
// all of the reward cards just to decide whether to point to the mission tab.
function xpQuest(p){
  const a=p.activities,bonus=missionXP(p.level);
  return regular.find(key=>{
    const bucket=a[key];
    return jobs[key].some(([event,,goal,,,base=0])=>bucket.counts[event]>=goal&&
      (key==='repeat'||!bucket.claimed[event])&&questXP(a,key,event,base,bonus)>0);
  });
}
export function readyXPQuest(p,time=Date.now()){
  resetPeriods(p,time);
  return xpQuest(p);
}
function claim(p,key,i,time=Date.now()){
  const job=listJobs(p,key,time)[i];
  if(!job||!claimable(job))return false;
  payJob(p,key,job,1);
  return job;
}
// A single explicit tap can also settle opening milestones the player
// already achieved. Never consume a battle, detour, or chapter introduction.
export function claimGuidedOrder(p,time=Date.now()){
  const receipt=claim(p,'main',0,time);
  if(!receipt||p.round!==1||p.step>=10||receipt.unlock||receipt.cursor==null)return receipt;
  let cursor=receipt.cursor;
  while(p.activities.journey?.cursor<opening.length){
    const next=mainJob(p);
    if(!claimable(next)||next.cursor==null||next.cursor<=cursor||!['arts','loadout','draw'].includes(next.event)||
      next.practice||next.coach||next.discovery||next.fundTraining)break;
    payJob(p,'main',next,1);
    cursor=next.cursor;
    (receipt.alsoClaimed??=[]).push(next.name);
    for(const k of ['gold','stones','xp'])receipt[k]=(receipt[k]||0)+(next[k]||0);
  }
  return receipt;
}
function payJob(p,key,job,times){
  if(key==='main'&&job.unlock){
    finishTour(p,job.unlock);
    if(p.round===2&&!job.growth)p.activities.reviewUntil=cleared(p)+4;
    p.stones+=job.stones;
    return;
  }
  if(key==='main'){
    const a=p.activities,cursor=orderCursor(p,job);
    a.index=job.n;
    a.progress=0;
    delete a.lesson;
    delete a.guideAfterKills;
    p.coins+=job.gold||0;p.xp+=job.xp||0;p.stones+=job.stones;
    if(job.fundTraining){paidTrainingFunds(p,job);return}
    if(job.practice){
      if(job.before17&&job.event==='level'){
        const floor=a.coach?.task?.before17?a.coach.task:a.practice;
        delete floor.before17;
        return;
      }
      if(job.towerLesson){
        const retry=a.practice.retry;
        if(retry.retired){delete a.practice.retry;return}
        delete retry.task;
        if(job.event==='train')retry.trained++;
        if(job.event==='level'){
          retry.leveled=true;
          if(job.towerFloor===18)retry.task=towerFocus(p,retry);
        }
        return;
      }
      if(job.event==='bossSet'||job.event==='bossPair')a.journey[job.event+'Done']=true;
      if(job.event==='towerWeapon'){delete a.practice.weaponPlan;return}
      if(job.towerSwap){
        if(job.towerFloor===19)delete a.practice.towerPick;
        else{
          a.journey.towerDone=true;
          delete a.journey.towerPick;
        }
        return;
      }
      if(job.event==='slotArt'){
        if(job.art===finger)a.journey.fingerDone=true;
        else if(job.art===sweepArt)a.journey.sweepDone=true;
        else if(job.art===seekerId)a.journey.seekerDone=true;
        else a.slotLesson=true;
      }
      if(job.earlyTower&&job.event==='level')a.journey.earlyLevelDone=true;
      if(job.growthStep)a.journey.growthStep=job.growthStep;
      if(job.event==='draw'&&job.manuals)a.journey.manualsDone=true;
      if(job.event==='pair'){
        if(job.specific)a.journey.thunderDone=true;
        else a.pairLesson=job.goal;
      }
      delete a.practice;
      planPractice(p);
      return;
    }
    if(job.coach){
      if(a.coach.retired)delete a.coach;
      else {a.coach.used.push(job.step||job.event);delete a.coach.task}
      planPractice(p);
      return;
    }
    delete a.coach;delete a.practice;
    if(job.discovery){
      learned(p,job.event);
      a.lastDiscovery=cleared(p);
    }
    a.journey=nextOrder(p,cursor,job);
    planPractice(p);
    return;
  }else{
    const b=p.activities[key];
    b.claimed[job.event]=(b.claimed[job.event]||0)+times;
    if(key==='repeat')b.counts[job.event]-=job.goal*times;
    else (b.paidXP??={})[job.event]=job.xp;
    if(key==='daily')awardSeal(p);
  }
  let paid=times;
  if(key==='repeat'&&job.event==='kill'){
    const d=p.activities.daily;
    paid=Math.min(times,dailyKillBonuses-(d.killBonuses||0));
    d.killBonuses=(d.killBonuses||0)+paid;
  }
  p.coins+=(job.gold||0)*times;p.xp+=(job.xp||0)*paid;p.stones+=job.stones*times;
}
export function claimAll(p,time=Date.now()){
  const {coins,xp,stones}=p;
  let count=0;
  // Field orders advance only when the player collects them on the battlefield.
  for(const key of regular){
    for(const job of listJobs(p,key,time)){
      const times=claimCount(key,job);
      if(!times)continue;
      payJob(p,key,job,times);
      count+=times;
    }
  }
  return {count,gold:p.coins-coins,xp:p.xp-xp,stones:p.stones-stones};
}
function available(p,id,time=Date.now()){
  const a=resetPeriods(p,time);
  if(!Object.hasOwn(offers,id))return 0;
  if(id==='seal')return Number(!p.won&&passCost(p)>0&&!adWait(p,time));
  return Math.max(0,offers[id].limit-(a.views[id]||0));
}
// A pass offer follows its own rolling clock, even across midnight.
function rewardTicket(p,id,time=Date.now(),context=false){
  if(offers[id]?.context&&!context)return null;
  if(!available(p,id,time))return null;
  const a=p.activities,day=a.daily.id,sequence=a.views[id]||0,deadline=a.passAdAt;
  let closed=false;
  return {
    close(){closed=true},
    grant(t=Date.now()){
      if(closed)return false;
      closed=true;
      if(!available(p,id,t))return false;
      if(id==='seal'?a.passAdAt!==deadline:day!==a.daily.id||(a.views[id]||0)!==sequence)return false;
      a.views[id]=(a.views[id]||0)+1;
      if(id==='seal'){a.seals+=adPasses(p);a.passAdAt=t+passInterval;}
      else if(id==='stones')p.stones+=offers.stones.amount;
      else if(id==='fortune'||id==='training')a[id]=Math.max(t,a[id]||0)+1800000;
      else if(id==='archive'||Object.hasOwn(trials,id))a.keys[id]++;
      record(p,'ad',1,t);
      return true;
    }
  };
}
// Opening encounters are tuned to the equipment and arts on the first
// dungeon orders. Fixed per floor, so a stronger party still clears faster.
const openingHp={
  xp:[1.38,14.75,26,39],
  gold:[1.22,4],
  chase:[3.65,28,46],
  mine:[2.85,22,43]
};
function towerScale(level){
  return .54*(1+(level-1)*.72)**3.6*1.5**Math.min(18,Math.max(0,level-14));
}
function dungeon(kind,level){
  const t=trials[kind],n=level-1;
  const opening=openingHp[kind]?.[n];
  if(kind==='chase'||kind==='mine'){
    const hunt=kind==='chase',hard=level%5===0;
    const amount=hunt?1000+200*Math.min(n,13)+60*Math.max(0,n-13):8+3*n;
    const depth=n+Math.floor(level/5);
    return {...t,kind,level,hard,amount,first:amount*(hard?3:2),
      hp:opening??(hunt?1.65:1.85)*(1+depth*.57)**3.65*1.35**Math.min(18,Math.max(0,level-14)),attack:(hunt?.55:.8)*(1+.45*depth)**2.26};
  }
  if(kind==='gold'){
    // Preserve the first two guide objectives (floors 1 and 3). After that,
    // raise the pressure every floor, with an extra step on every fifth.
    const hard=level%5===0,depth=n+1.3*Math.max(0,level-3)+Math.floor(level/5);
    const amount=1500+500*n+10*Math.min(12,n)**4+Math.max(0,n-12)*45000;
    return {...t,kind,level,amount,hard,first:amount*(hard?3:2),
      hp:opening??.86*(1+depth*.44)**3.7*1.36**Math.min(18,Math.max(0,level-13)),attack:.62*(1+.45*depth)**2.26};
  }
  // Around the 12th floor, field kills have become a small share of a
  // level. Keep the higher floors worth revisiting as costs rise again.
  const late=Math.max(0,level-11);
  const amount=[475,1050,2200,4700,10500,22000,43000,72000,106000][n]??
    106000+36500*(level-9)+1200*(level-10)**3+14000*late**2+5000*late**3+12000*Math.max(0,level-13)**2;
  const hp=opening??towerScale(level);
  // Narrow the jump after 18 without relaxing the timing or missed-counter heal.
  const floor={...t,kind,level,amount,first:amount*2,hp:level===19?hp*.9:hp,attack:.62*(1+.45*n)**2.26};
  if(level===17){
    floor.goal='Lv.'+tower17Level+' 권장 · 금빛 반격';
    floor.help='‘곧!’에 준비하고 ‘지금!’에 받아치기를 한 번 눌러요. 바늘을 놓쳤다면 돌아와 금빛에 닿을 때 눌러요. 완벽한 반격은 2.25초간 피해 +135%, 실패하면 고수가 체력을 5% 회복해요.';
  }
  return floor;
}
// Only repeating a cleared floor spends a key. First clears must be in order.
function complete(p,kind,level,sweep=false,time=Date.now()){
  const a=resetPeriods(p,time);
  if(!Object.hasOwn(trials,kind)||!Number.isSafeInteger(level)||level<1)return 0;
  if(sweep?level>a.best[kind]||!(a.keys[kind]>0):level!==a.best[kind]+1)return 0;
  const floor=dungeon(kind,level),amount=sweep?floor.amount:floor.first;
  if(kind==='gold'&&(p.step>=97||p.round>=2)){
    const job=mainJob(p);
    // A player may choose the vault in place of unfinished sale orders.
    // Never overwrite a finished receipt or grant both for the same action.
    if(job.fundTraining&&!claimable(job)){
      const fund=p.activities.journey.funding??={};
      delete fund.sale;
      fund.receipt={floor:level,sweep,amount};
    }
  }
  if(sweep)a.keys[kind]--;
  else a.best[kind]=level;
  p[floor.currency]+=amount;
  if(kind==='xp'&&level===16){
    prepareTower17(p,a.practice);
    prepareTower17(p,a.coach?.task);
  }
  record(p,kind,1,time);record(p,'dungeon',1,time);
  return amount;
}

export {ledger,resetPeriods,mainJob,listJobs,claim,record,offers,available,rewardTicket,trials,dungeon,complete};

// Only the stat curve is shared with the tower.
export function archiveRun(p,id){
  const grade=artGrade(id);
  if(!Number.isInteger(id)||grade==null||!p.owned[id])return null;
  const depth=[1,3,6,12,17,20][grade],base=dungeon('xp',depth);
  const groups=[[3,4],[4,5],[4,5,6],[5,6,7],[5,6,7,8],[6,7,8,9]][grade];
  const seals=[3,4,4,5,5,6][grade];
  return {kind:'archive',manual:id,groups,seals,level:grade+1,name:'장경각 · '+grades[grade],span:30,
    hp:towerScale(depth)*[1,.39,.26,1,.62,1.15][grade],attack:base.attack*.45,tempo:.28+.135*grade,
    help:'움직이는 비급을 1부터 '+seals+'까지 순서대로 누르세요. 봉인이 깨지면 수호령을 처치할 수 있어요.'};
}
export function awardManual(p,run,sweep=false,time=Date.now()){
  const a=resetPeriods(p,time),d=archiveRun(p,run.manual);
  if(!d||d.level!==run.level)return 0;
  const grade=d.level-1;
  if(sweep?!a.archives[grade]||a.keys.archive<1:a.archives[grade])return 0;
  if(sweep)a.keys.archive--;
  else a.archives[grade]=true;
  const qty=sweep?1:2;
  p.pages[d.manual]+=qty;
  a.manual=d.manual;
  learned(p,'archiveBook');
  record(p,'dungeon',1,time);
  return qty;
}
