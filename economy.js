import {parts,forgeNames,powerNames,trainingMax,forgeState,
  artGrade,grades,activeDeck,openSlots,nextLesson,huntLevel,forgeIndex,gearGrade} from './codex.js';
import {tier,bookProgress} from './masters.js';
import {cleared} from './career.js';
import {chapterOrder} from './chapter-unlocks.js';

export function trainingCost(rank,i){
  const base=(35+5*i)*(1+rank*.36)**1.45;
  // Keep the old price curve up to rank 100 on the two extended tracks.
  const late=Math.max(0,100*rank/Math.min(100,trainingMax[i])-21);
  return Math.floor(base+late**4/50);
}
function affordable(p,i,goal){
  let gold=p.coins;
  for(let rank=p.training[i];rank<goal;rank++)gold-=trainingCost(rank,i);
  return gold>=0;
}
export const drawCost=100;
const adStones=10*drawCost;
export const forgeFee=(p,i)=>4+2*p.forge[i];

// The starter lesson needs about thirty kills. Later costs follow the measured
// changes of pace near levels 10, 20, 30, 40 and 50, in Gangho's reward units.
const xpAnchors=[
  [1,63],[2,245],[3,490],[5,730],[6,1100],[9,2050],[10,2900],[12,3300],
  [15,3600],[17,4900],[18,6950],[19,7200],[20,14150],[24,17200],[29,22000],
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
// Preserve both the number of earned manual levels and progress towards the
// next one. Reprice the wallet and wallet + chest together to avoid rounding twice.
export function convertLegacyXP(level,xp){
  if(!Number.isSafeInteger(xp)||xp<=0)return 0;
  let total=0;
  while(xp>0){
    const old=48+Math.floor(Math.sqrt(level)*15)+lateXP(level),cost=levelXP({level});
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
// Base XP per first clear. The last chapter follows the steep rise in level costs.
const gateBase=[0,1200,6000,13000,72000,550000,740000,700000,2500000];
const finalBase=[6,8,9,11,11,12,13,14,16,16].map(n=>n*1000000);
export function gateXP(step){
  const stage=(step-1)%10+1;
  const chapter=Math.floor((step-1)/10);
  const base=chapter===9?finalBase[stage-1]:gateBase[chapter];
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
  ['stage',4],['level',5],['stage',5],['draw',1],['armor',1],['stage',6],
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
const firstLesson=event=>opening.findIndex(row=>row[0]===event);
// Interleave new floors without renumbering the saved opening/rotation cursor.
// Each chapter asks for at most one floor per dungeon. Never require a sweep.
const dungeonOrders={4:'gold',6:'xp',8:'chase',10:'mine'};
function nextOrder(p,cursor,previous){
  const clear=cleared(p),weaponSlot=forgeIndex(0,p.wear[0]);
  if(previous?.event==='stage'&&previous.cursor!=null){
    // Auto-challenge can cross several gates before the displayed order is collected.
    // Leave the first unclaimed reward on a legacy save in its original place.
    const event=dungeonOrders[(previous.goal-1)%10+1]??dungeonOrders[(clear-1)%10+1]??
      Object.entries(dungeonOrders).find(([goal,key])=>clear>=goal&&!p.activities.best[key])?.[1];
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
      if(task&&firstLesson(kind)===cursor&&['level','attack','points','stage','forge','arts','loadout','draw'].includes(kind))
        task.tutorial=true;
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
            if(p.training[s]>=trainingMax[s])continue;
            task={event:kind,slot:s,goal:Math.min(trainingMax[s],p.training[s]+(s<2?2:1))};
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
    if(task.event==='stage'&&previous?.event==='stage')task={event:'kill',goal:30+10*chapter};
    const stage=task.event==='stage',boss=stage&&task.goal%5===0;
    const stones=boss?1500:stage?1000:task.event==='draw'?1000:500;
    const gold=stage?300+chapter*60:task.event==='kill'?500+chapter*80:
      intro&&['level','points','forge'].includes(task.event)?240:0;
    const xp=task.event==='kill'?Math.floor(missionXP(p.level)/4):0;
    return {...task,cursor,stones,gold,xp};
  }
}
function orderJob(p,n,j=p.activities.journey){
  const {progress}=p.activities,{event,goal,slot}=j;
  const job=(name,route,value=progress)=>({...j,n,name,route,count:Math.min(goal,value)});
  if(Object.hasOwn(trials,event))return job(trials[event].name+' '+goal+'층','dungeons',p.activities.best[event]??0);
  if(event==='forge'&&slot==null){
    // A weapon change can switch tracks between two orders. Match the guide
    // to the equipped weapon without revoking an already earned reward.
    const current=forgeIndex(0,p.wear[0]);
    const track=p.forge[current]>=goal?current:([0,4,5].find(i=>p.forge[i]>=goal)??current);
    return job(forgeNames[track]+' 강화 +'+goal,'forge',p.forge[track]);
  }
  if(event==='draw')return job('장비 '+goal+'회 소환','shop',j.lifetime?p.draws:progress);
  if(event==='stage'){
    const stage=(goal-1)%100+1;
    return job(Math.ceil(stage/10)+'-'+(stage%10||10)+' 돌파','stage',cleared(p));
  }
  if(event==='wear')return job(parts[slot]+' 등급 올리기','gear',gearGrade(p.wear[slot]));
  if(event==='loadout')return job('무공 '+goal+'개 편성','loadout',equipped(p));
  if(event==='arts')return job('무공 '+goal+'종 습득','arts',p.owned.filter(Boolean).length);
  if(event==='attack'||event==='health')return job(lessonTypes[event][0]+goal,'char',p.training[slot]);
  if(event==='mastery')return job('무공 강화','book',upgrades(p));
  if(event==='train')return job(powerNames[slot]+' 수련','char',p.training[slot]);
  if(event==='level')return job('캐릭터 Lv.'+goal,'char',p.level);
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
// Read the already assigned endless job on devices using the old save format.
function continuingJob(p,n){
  const {journey,progress,index}=p.activities,{event,goal,slot}=journey;
  const bonus=Math.min(10,Math.floor((index-2)/11));
  const job=(name,route,stones,count=progress,gold=0)=>({
    event,goal,slot,n,name,route,stones,gold,xp:journey.xp||0,count:Math.min(goal,count)
  });
  switch(event){
    case 'train':return job(powerNames[slot]+' 수련','char',500,p.training[slot]);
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
    goal:'금고 방어 · 4차 공세',help:'초록은 밀치기, 금빛은 전체 타격과 금고 회복! 5층부터 금종 효과가 없을 때 금고가 추가 피해를 받아요.'},
  xp:{name:'연무탑',groups:[1],currency:'xp',icon:'xp',reward:'경험치',
    goal:'고수와 일대일 대련',help:'초록은 반격, 금빛은 2.25초간 피해 +135%! 5층부터 반격을 놓치면 고수가 체력 5%를 회복해요.'},
  chase:{name:'흑풍채',groups:[1,1,1],currency:'stones',icon:'crystal',reward:'소환석',
    goal:'도적 셋 추격',help:'포승줄로 묶으면 암기가 사라져요. 질주 중에 잡으면 더 오래 묶여요.'},
  mine:{name:'천철광산',groups:[4],currency:'ore',icon:'ore',reward:'강화석',
    goal:'광맥 4개 채굴',help:'광맥 수호령이 부른 낙석을 망치로 쳐내면 모든 광맥에 파편이 튀어요.'}
};
const trialFields=fn=>Object.fromEntries(Object.keys(trials).map(k=>[k,fn(trials[k])]));
// Chapter 4's boss introduces the first expedition requirement. The
// remaining chapters each require another day and a deeper tower clear.
const towerGoals=[0,4,6,9,11,14,16,18];
function requiredSeals(p){
  if(p.round!==1||p.won)return 0;
  return p.step<39?0:p.step===39?1:Math.floor(p.step/10)-2;
}
export function campaignGate(p){
  const a=p.activities,d=a.daily,need=requiredSeals(p);
  const missions=Math.min(2,Object.keys(d?.claimed||{}).length);
  const dungeon=!!d?.counts.dungeon,today=!!d?.seal;
  const seals=a.seals||0,tower=a.best.xp,goal=towerGoals[need];
  return {need,seals,missions,dungeon,today,tower,goal,locked:seals<need||tower<goal};
}
function awardSeal(a){
  const d=a.daily;
  if(!d.seal&&a.seals<7&&d.counts.dungeon&&Object.keys(d.claimed).length>=2){
    d.seal=true;
    a.seals++;
  }
}
const offers={
  seal:{label:'강호패 1개',limit:1,icon:'xp'},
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
  return {seals:0,keys:{...trialFields(()=>dailyKeys),archive:dailyKeys},archives:[],best:trialFields(()=>0),index:0,progress:0,repeat:period(0)};
}
export function migrateOrders(p){
  const a=p.activities;
  delete a.guideAfterKills;
  if(!a.index||a.journey?.cursor!=null)return;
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
function resetPeriods(p,time=Date.now()){
  const a=p.activities,day=dayAt(time),week=weekAt(time);
  // Older saves may already be inside a chapter.
  a.seals??=requiredSeals(p);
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
  if(!a.weekly||week>a.weekly.id)a.weekly=period(week);
  if(p.journey&&week>p.journey.week)Object.assign(p.journey,freshTravelWeek(week));
  // Keep a running game and a reloaded save on the same weekly boss roster.
  if(p.bounty&&week>p.bounty.week)Object.assign(p.bounty,{week,best:{}});
  if(p.endlessSeason&&week>p.endlessSeason.week)Object.assign(p.endlessSeason,{week,best:null,claimed:[]});
  return a;
}
// A failed gate keeps its original payout. Offer short, affordable steps
// between retries and remove them immediately if the player clears the gate.
export function coachGate(p){
  const a=p.activities,j=a.journey;
  if(!j||j.event!=='stage'||j.goal!==cleared(p)+1||j.cursor==null)return;
  if(a.coach?.goal!==j.goal)a.coach={goal:j.goal,used:[]};
  const c=a.coach;
  if(c.task)return;
  const slot=forgeIndex(0,p.wear[0]),cap=forgeState(p).cap;
  const options=[
    p.forge[slot]<cap&&p.ore>=forgeFee(p,slot)&&{event:'forge',slot,goal:p.forge[slot]+1},
    p.training[0]<trainingMax[0]&&p.coins>=trainingCost(p.training[0],0)&&{event:'attack',slot:0,goal:p.training[0]+1},
    p.stones>=2000&&{event:'draw',goal:p.draws+20,lifetime:true},
    p.training[1]<trainingMax[1]&&p.coins>=trainingCost(p.training[1],1)&&{event:'health',slot:1,goal:p.training[1]+1},
    p.activities.best.xp<Math.ceil(j.goal/5)&&{event:'xp',goal:p.activities.best.xp+1}
  ];
  // Extra retries after the initial coaching sequence should lead to a
  // meaningful equipment upgrade, not another single rank of training.
  if(c.used.length>=5&&j.goal>=20){
    const goal=Math.min(p.forge[slot]+3,cap);
    const cost=(goal-p.forge[slot])*(forgeFee(p,slot)+goal-p.forge[slot]-1);
    if(goal>p.forge[slot]&&p.ore>=cost&&!c.used.includes('weapon')){
      c.task={event:'forge',slot,goal,step:'weapon',coach:true,cursor:j.cursor,stones:500,gold:500,xp:0};
      return;
    }
    if(p.training[2]<16&&affordable(p,2,16))options.push({event:'train',slot:2,goal:16});
  }
  const task=options.find(t=>t&&!c.used.includes(t.event));
  if(task)c.task={...task,coach:true,cursor:j.cursor,stones:500,gold:500,xp:0};
}
function mainJob(p){return chapterOrder(p)??regularOrder(p)}
function regularOrder(p){
  const a=p.activities,lesson=a.lesson||0,n=a.index+lesson+1;
  if(a.coach?.task&&a.journey?.event==='stage'&&a.coach.goal===a.journey.goal&&a.coach.goal===cleared(p)+1)
    return orderJob(p,n,a.coach.task);
  if(a.journey)return a.journey.cursor!=null?orderJob(p,n):continuingJob(p,n);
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
  const job=a.journey||regularOrder(p);
  if(event==='dungeon')awardSeal(a);
  if(!job.lesson&&event===job.event)a.progress=Math.min(job.goal,a.progress+n);
}
function listJobs(p,key,time=Date.now()){
  const a=resetPeriods(p,time);
  if(key==='main')return [mainJob(p)];
  const bucket=a[key];
  const bonus=missionXP(p.level);
  return (jobs[key]||[]).map(([event,name,goal,stones,gold=0,base=0])=>({
    event,name,goal,stones,gold,xp:key==='repeat'&&event==='kill'&&a.daily.killBonuses>=dailyKillBonuses?0:bucket.paidXP?.[event]??(base+Math.floor(bonus*(missionRates[key][event]||0))),
    count:bucket.counts[event]||0,paid:key!=='repeat'&&!!bucket.claimed[event],
    n:key==='repeat'?(bucket.claimed[event]||0)+1:0
  }));
}
export const claimable=job=>!job.paid&&job.count>=job.goal;
export function readyQuest(p,time=Date.now()){
  return regular.find(key=>listJobs(p,key,time).some(claimable));
}
export function readyXPQuest(p,time=Date.now()){
  return regular.find(key=>listJobs(p,key,time).some(j=>j.xp&&claimable(j)));
}
function claim(p,key,i,time=Date.now()){
  const job=listJobs(p,key,time)[i];
  if(!job||!claimable(job))return false;
  payJob(p,key,job,1);
  return job;
}
function payJob(p,key,job,times){
  if(key==='main'&&job.unlock){
    p.activities.chapterOrders.shift();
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
    if(job.coach){
      a.coach.used.push(job.step||job.event);delete a.coach.task;
      return;
    }
    delete a.coach;
    a.journey=nextOrder(p,cursor,job);
    return;
  }else{
    const b=p.activities[key];
    b.claimed[job.event]=(b.claimed[job.event]||0)+times;
    if(key==='repeat')b.counts[job.event]-=job.goal*times;
    else (b.paidXP??={})[job.event]=job.xp;
    if(key==='daily')awardSeal(p.activities);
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
      if(!claimable(job))continue;
      const times=key==='repeat'?Math.floor(job.count/job.goal):1;
      payJob(p,key,job,times);
      count+=times;
    }
  }
  return {count,gold:p.coins-coins,xp:p.xp-xp,stones:p.stones-stones};
}
function available(p,id,time=Date.now()){
  const a=resetPeriods(p,time);
  if(!Object.hasOwn(offers,id))return 0;
  if(id==='seal'&&(!a.daily.seal||a.seals>=7||p.round!==1||p.won))return 0;
  return Math.max(0,offers[id].limit-(a.views[id]||0));
}
// Each ticket is bound to this day and offer. Duplicate grant callbacks cannot pay twice.
function rewardTicket(p,id,time=Date.now(),context=false){
  if(offers[id]?.context&&!context)return null;
  if(!available(p,id,time))return null;
  const a=p.activities,day=a.daily.id,sequence=a.views[id]||0;
  let closed=false;
  return {
    close(){closed=true},
    grant(t=Date.now()){
      if(closed)return false;
      closed=true;
      if(!available(p,id,t)||day!==a.daily.id||(a.views[id]||0)!==sequence)return false;
      a.views[id]=sequence+1;
      if(id==='seal')a.seals++;
      else if(id==='stones')p.stones+=offers.stones.amount;
      else if(id==='fortune'||id==='training')a[id]=Math.max(t,a[id]||0)+1800000;
      else if(id==='archive'||Object.hasOwn(trials,id))a.keys[id]++;
      record(p,'ad',1,t);
      return true;
    }
  };
}
function dungeon(kind,level){
  const t=trials[kind],n=level-1;
  if(kind==='chase'||kind==='mine'){
    const hunt=kind==='chase',hard=level%5===0;
    const amount=hunt?1000+200*Math.min(n,13)+60*Math.max(0,n-13):8+3*n;
    const depth=n+Math.floor(level/5);
    return {...t,kind,level,hard,amount,first:amount*(hard?3:2),
      hp:(hunt?1.65:1.85)*(1+depth*.57)**3.65*1.35**Math.min(18,Math.max(0,level-14)),attack:(hunt?.55:.8)*(1+.45*depth)**2.26};
  }
  if(kind==='gold'){
    // Preserve the first two guide objectives (floors 1 and 3). After that,
    // raise the pressure every floor, with an extra step on every fifth.
    const hard=level%5===0,depth=n+1.3*Math.max(0,level-3)+Math.floor(level/5);
    const amount=1500+500*n+10*Math.min(12,n)**4+Math.max(0,n-12)*45000;
    return {...t,kind,level,amount,hard,first:amount*(hard?3:2),
      hp:.86*(1+depth*.44)**3.7*1.36**Math.min(18,Math.max(0,level-13)),attack:.62*(1+.45*depth)**2.26};
  }
  // Around the 12th floor, field kills have become a small share of a
  // level. Keep the higher floors worth revisiting as costs rise again.
  const late=Math.max(0,level-11);
  const amount=[475,1050,2200,4700,10500,22000,43000,72000,106000][n]??
    106000+36500*(level-9)+1200*(level-10)**3+14000*late**2+5000*late**3+12000*Math.max(0,level-13)**2;
  return {...t,kind,level,amount,first:amount*2,hp:.54*(1+n*.72)**3.6*1.5**Math.min(18,Math.max(0,level-14)),attack:.62*(1+.45*n)**2.26};
}
// Only repeating a cleared floor spends a key. First clears must be in order.
function complete(p,kind,level,sweep=false,time=Date.now()){
  const a=resetPeriods(p,time);
  if(!Object.hasOwn(trials,kind)||!Number.isSafeInteger(level)||level<1)return 0;
  if(sweep?level>a.best[kind]||!(a.keys[kind]>0):level!==a.best[kind]+1)return 0;
  const floor=dungeon(kind,level),amount=sweep?floor.amount:floor.first;
  if(sweep)a.keys[kind]--;
  else a.best[kind]=level;
  p[floor.currency]+=amount;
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
    hp:base.hp*[1,.39,.26,1,.62,1.15][grade],attack:base.attack*.45,tempo:.28+.135*grade,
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
  record(p,'dungeon',1,time);
  return qty;
}
