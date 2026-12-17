import {forgeNames,powerNames,trainingMax,forgeState} from './codex.js';
import {tier,bookProgress} from './masters.js';

export const drawCost=100;
const adStones=10*drawCost;
export const forgeFee=(p,i)=>4+2*p.forge[i];

// Keep starter costs intact. The late curve flattens to its tangent at 240
// so the endless campaign does not extrapolate a fifth power indefinitely.
function lateXP(level){
  const n=Math.max(0,level-40);
  return Math.floor(Math.min(n,200)**5/200000)+Math.max(0,n-200)*40000;
}
export const levelXP=p=>48+Math.floor(Math.sqrt(p.level)*15)+lateXP(p.level);

// Rewards taper after the last level objective. They still grow, but a
// single daily quest no longer buys an entire level in later campaigns.
const missionXP=level=>lateXP(Math.min(level,160))+Math.max(0,level-160)*1600;
const missionRates={
  daily:{kill:1,stage:2,xp:4},
  weekly:{kill:4,stage:5,xp:7},
  repeat:{kill:.1,stage:1,xp:1}
};
const gateXP={60:6500,70:65000,80:420000,90:1500000,100:2500000};

// Calendar periods use the Korean game day. Keys carry over to a cap, claims do not.
const dayAt=t=>Math.floor((t+9*3600000)/86400000);
const period=id=>({id,counts:{},claimed:{}});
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
export const guideKillGap=30;
export const guideReady=p=>p.kills>=(p.activities.guideAfterKills||0);
const invested=p=>p.growth.reduce((s,n)=>s+n,0);
// Claimed missions already live in the player's save. Repeated goals and
// post-story assignments never restart the introductory hand.
export function firstMission(p,job){
  const a=p.activities;
  if(a.journey)return false;
  if(!job.lesson)return a.index<2;
  return (a.lesson||0)===milestones.findIndex(([event])=>event===job.event);
}
const totalArtLevel=p=>p.owned.reduce((sum,_,i)=>sum+tier(p,i),0);
const lessonTypes={
  level:['캐릭터 Lv.',p=>p.level,'char'],attack:['공격 수련 Lv.',p=>p.training[0],'char'],
  health:['체력 수련 Lv.',p=>p.training[1],'char'],points:['성장점 투자',invested,'points'],
  forge:['무기 강화 +',p=>Math.max(p.forge[0],p.forge[4]||0,p.forge[5]||0),'forge'],arts:['무공 습득',p=>p.owned.filter(Boolean).length,'arts'],
  stage:['관문 돌파',p=>(p.round-1)*100+p.step+Number(p.won),'stage'],
  gold:['황금전',p=>p.activities.best.gold,'dungeons'],xp:['연무탑',p=>p.activities.best.xp,'dungeons']
};
// Only the current assignment is persisted. Freeze its target at payout time so
// saving, levelling up, midnight and the next campaign never move the goal.
const rotation=['train','kill','level','points','draw','forge','stage','train','dungeon','mastery','kill'];
const statOrder=[3,0,1,2,4,5];
function nextGuide(p){
  const a=p.activities,offset=a.index-2,lap=Math.floor(offset/rotation.length);
  const i=offset%rotation.length,step=Math.min(4,1+Math.floor(lap/3));
  const hunt=()=>({event:'kill',goal:80+Math.min(10,lap)*10+(i===1?0:30)});
  // After the story, offer a level goal only if an upgrade is affordable now.
  const study=()=>p.owned.some((n,id)=>n&&bookProgress(p,id).left<=p.insight)
    ?{event:'mastery',goal:totalArtLevel(p)+1}:hunt();
  const level=()=>({event:'level',goal:p.level+step});
  switch(rotation[i]){
    case 'train':{
      const start=lap*2+Number(i!==0);
      for(let j=0;j<statOrder.length;j++){
        const slot=statOrder[(start+j)%statOrder.length];
        if(p.training[slot]<trainingMax[slot])
          return {event:'train',slot,goal:Math.min(trainingMax[slot],p.training[slot]+Math.min(2,step))};
      }
      return level();
    }
    case 'level':return level();
    case 'points':return invested(p)<p.level-1?{event:'points',goal:Math.min(p.level-1,invested(p)+step)}:study();
    case 'draw':{
      const goal=Math.min(1+step,Math.floor(p.stones/drawCost));
      return goal?{event:'draw',goal}:hunt();
    }
    case 'forge':{
      const {cap}=forgeState(p);
      for(let j=0;j<forgeNames.length;j++){
        const slot=(lap+j)%forgeNames.length;
        if(p.forge[slot]<cap&&p.ore>=forgeFee(p,slot))return {event:'forge',slot,goal:p.forge[slot]+1};
      }
      return study();
    }
    case 'stage':return {event:'stage',goal:1};
    case 'dungeon':return a.keys.gold||a.keys.xp?{event:'dungeon',goal:1}:hunt();
    case 'mastery':return study();
    case 'kill':return hunt();
  }
}
function continuingJob(p,n){
  const {journey,progress,index}=p.activities,{event,goal,slot}=journey;
  const bonus=Math.min(10,Math.floor((index-2)/rotation.length));
  const job=(name,route,stones,count=progress,gold=0)=>({
    event,goal,slot,n,name,route,stones,gold,xp:journey.xp||0,count:Math.min(goal,count)
  });
  switch(event){
    case 'train':return job(powerNames[slot]+' 수련','char',500,p.training[slot]);
    case 'level':return job('캐릭터 Lv.'+goal,'char',700,p.level);
    case 'points':return job('성장점 투자','points',500,invested(p));
    case 'draw':return job('장비 '+goal+'회 소환','shop',500);
    case 'forge':return job(forgeNames[slot]+' 강화 +'+goal,'forge',1000,p.forge[slot]);
    case 'stage':return job('관문 1개 돌파','stage',1000,progress,600+bonus*60);
    case 'dungeon':return job('던전 1회 완료','dungeons',700);
    case 'mastery':return job('무공 레벨 합계','book',700,totalArtLevel(p));
    case 'kill':return job('적 '+goal+'명 처치','field',500,progress,500+bonus*80);
  }
}
const trials={gold:{name:'황금전',groups:[9,9,9,9],unit:'냥'},xp:{name:'연무탑',groups:[1],unit:' 경험치'}};
const offers={
  stones:{label:'소환석 '+adStones.toLocaleString('ko-KR')+'개',limit:2,amount:adStones},
  gold:{label:'황금전 열쇠 1개',limit:1},
  xp:{label:'연무탑 열쇠 1개',limit:1}
};
function ledger(){
  return {keys:{gold:2,xp:2},best:{gold:0,xp:0},index:0,progress:0,repeat:period(0)};
}
function resetPeriods(p,time=Date.now()){
  const a=p.activities,day=dayAt(time),week=Math.floor((day+3)/7);
  if(!a.daily||day>a.daily.id){
    const n=a.daily?day-a.daily.id:0;
    for(const key of Object.keys(trials))a.keys[key]=Math.min(10,a.keys[key]+2*n);
    a.daily=period(day);a.views={};
  }
  if(!a.weekly||week>a.weekly.id)a.weekly=period(week);
  return a;
}
function mainJob(p){
  const a=p.activities,lesson=a.lesson||0,n=a.index+lesson+1;
  if(a.journey)return continuingJob(p,n);
  // Let a partially completed old guide pay out before switching to milestones.
  const introduction=a.index===1&&lesson<beforeFirstDraw;
  if((introduction||a.index>=2)&&!a.progress&&lesson<milestones.length){
    const [event,target,stones,gold]=milestones[lesson];
    const goal=introduction?firstTargets[event]??target:target;
    const [title,current,route]=lessonTypes[event];
    const name=event==='stage'?Math.ceil(goal/10)+'-'+(goal%10||10)+' 돌파':
      route==='dungeons'?title+' '+goal+'층':event==='arts'||event==='points'?title:title+goal;
    const slot=event==='attack'||event==='forge'?0:event==='health'?1:undefined;
    const xp=event==='stage'?gateXP[goal]||0:0;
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
  const job=a.journey||mainJob(p);
  if(!job.lesson&&event===job.event)a.progress=Math.min(job.goal,a.progress+n);
}
function listJobs(p,key,time=Date.now()){
  const a=resetPeriods(p,time);
  if(key==='main')return [mainJob(p)];
  const bucket=a[key];
  const bonus=missionXP(p.level);
  return (jobs[key]||[]).map(([event,name,goal,stones,gold=0,base=0])=>({
    event,name,goal,stones,gold,xp:bucket.paidXP?.[event]??(base+Math.floor(bonus*(missionRates[key][event]||0))),
    count:bucket.counts[event]||0,paid:key!=='repeat'&&!!bucket.claimed[event],
    n:key==='repeat'?(bucket.claimed[event]||0)+1:0
  }));
}
export const claimable=job=>!job.paid&&job.count>=job.goal;
export function readyQuest(p,time=Date.now()){
  return claimable(mainJob(p))?'main':regular.find(key=>listJobs(p,key,time).some(claimable));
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
  // Only the spotlight waits for more combat. The actual mission remains
  // playable and claimable immediately, including via "claim all".
  if(key==='main'&&firstMission(p,job))p.activities.guideAfterKills=p.kills+guideKillGap;
  if(job.lesson)p.activities.lesson=(p.activities.lesson||0)+1;
  else if(key==='main'){p.activities.index++;p.activities.progress=0}
  else{
    const b=p.activities[key];
    b.claimed[job.event]=(b.claimed[job.event]||0)+times;
    if(key==='repeat')b.counts[job.event]-=job.goal*times;
    else (b.paidXP??={})[job.event]=job.xp;
  }
  p.coins+=(job.gold||0)*times;p.xp+=(job.xp||0)*times;p.stones+=job.stones*times;
  if(key==='main'&&p.activities.lesson===milestones.length){
    const next=nextGuide(p);
    if(['mastery','forge','train','dungeon','points','draw'].includes(next.event))
      next.xp=Math.floor(missionXP(p.level)/2);
    p.activities.journey=next;
  }
}
export function claimAll(p,time=Date.now()){
  const {coins,xp,stones}=p;
  let count=0;
  // Include previously completed milestones and the first summon, even if it was done early.
  if(claim(p,'main',0,time)){
    count++;
    while((p.activities.index===1||mainJob(p).lesson)&&claim(p,'main',0,time))count++;
  }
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
  if(!Object.hasOwn(offers,id)||a.keys[id]>=10)return 0;
  return Math.max(0,offers[id].limit-(a.views[id]||0));
}
// Each ticket is bound to this day and offer. Duplicate grant callbacks cannot pay twice.
function rewardTicket(p,id,time=Date.now()){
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
      if(id==='stones')p.stones+=offers.stones.amount;else a.keys[id]++;
      record(p,'ad',1,t);
      return true;
    }
  };
}
function dungeon(kind,level){
  const t=trials[kind],n=level-1;
  if(kind==='gold'){
    // Preserve the first two guide objectives (floors 1 and 3). After that,
    // raise the pressure every floor, with an extra step on every fifth.
    const hard=level%5===0,depth=n+1.3*Math.max(0,level-3)+Math.floor(level/5);
    const amount=1500+500*n+10*Math.min(20,n)**4+Math.max(0,n-20)*320000;
    return {...t,kind,level,amount,hard,first:amount*(hard?3:2),
      hp:.86*(1+depth*.44)**3.7,attack:.62*(1+.45*depth)**2.26};
  }
  const amount=475+130*n+Math.floor(missionXP(40+10*level)/5);
  return {...t,kind,level,amount,first:amount*2,hp:.54*(1+n*.72)**3.6,attack:.62*(1+.45*n)**2.26};
}
// Spending and payout are one transaction. Leaving early costs no key.
function complete(p,kind,level,sweep=false,time=Date.now()){
  const a=resetPeriods(p,time);
  if(!a.keys[kind]||level<1||level!==a.best[kind]+Number(!sweep))return 0;
  const floor=dungeon(kind,level),amount=sweep?floor.amount:floor.first;
  a.keys[kind]--;a.best[kind]=level;
  if(kind==='gold')p.coins+=amount;else p.xp+=amount;
  record(p,kind,1,time);record(p,'dungeon',1,time);
  return amount;
}

export {ledger,resetPeriods,mainJob,listJobs,claim,record,offers,available,rewardTicket,trials,dungeon,complete};
