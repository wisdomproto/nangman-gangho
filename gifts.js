import {accrueHunt,cleared,huntLimit,save} from './progress.js';
import {dayAt} from './economy.js';

export const gifts={rookie:'신입 협객의 여정',weekly:'강호 출석부',away:'자리 비움 보상',mail:'전서구',tasks:'강호 입문 5일 과제',wanted:'긴급 현상수배'};
export const calendar={
  rookie:[{stones:1000},{ore:30},{stones:1500},{insight:2},{coins:3000},{ore:60},{stones:3000}],
  weekly:[{coins:500},{stones:500},{ore:15},{coins:1000},{stones:800},{insight:1},{stones:1500}]
};
const goals=[[30,3,1],[150,10,3],[350,25,5],[700,50,8],[1200,80,10]];
export const taskDays=goals.length;
const letters=[
  ['사저의 첫 편지','먼 길을 떠나는 막내에게. 검을 손질하고 꼭 무사히 돌아와.',{coins:500,ore:10}],
  ['산문을 지켜 낸 그대에게','첫 관문을 돌파한 소식을 들었네. 다음 여정에 보태게.',{stones:500}],
  ['맹주의 축하 서신','첫 전장을 평정했군. 이제 자네도 어엿한 강호인이야.',{stones:1000,insight:1}]
];
export function giftState(p,now=Date.now()){
  const day=dayAt(now);
  const g=p.gifts??={first:day,rookie:0,weekly:0,paid:[],away:{},ms:0};
  if(!g.wanted||g.wanted.day<day)g.wanted={day,end:0,kills:0,paid:[]};
  return g;
}
// Divert only newly accrued time rewards. Leave field kills and the existing chest intact.
export function returnToField(p,now=Date.now()){
  const g=giftState(p,now),before={...p.huntLoot};
  if(before.at===null||now-before.at<60000){accrueHunt(p,now);return}
  const h=accrueHunt(p,Math.min(now,before.at+huntLimit-g.ms));
  h.at=now;
  const ms=h.elapsed-before.elapsed;
  if(!ms)return;
  // Preserve fractional time without occupying the chest after the separate payout.
  h.elapsed=before.elapsed;
  h.carry=(h.carry+ms)%600000;
  for(const key of ['coins','stones','xp','ore']){
    const qty=h[key]-before[key];
    if(qty>0){g.away[key]=(g.away[key]||0)+qty;h[key]-=qty}
  }
  g.ms+=ms;
}
export function giftPage(p,key,now=Date.now()){
  const g=giftState(p,now),day=dayAt(now),w=g.wanted;
  const rows=[];
  function row(id,label,loot,ready,done=g.paid.includes(id),detail=''){
    const item={id,label,loot,ready:ready&&!done,done,detail};
    rows.push(item);return item;
  }
  if(Object.hasOwn(calendar,key)){
    const index=key==='weekly'?g.weekly%7:g.rookie;
    const claimed=g[key+'Day']>=day;
    const active=claimed?((g[key]-1)%7):index;
    calendar[key].forEach((loot,i)=>row(key+i,(i+1)+'일차',loot,i===active&&!claimed,i<active||i===active&&claimed));
  }else if(key==='away'){
    if(Object.keys(g.away).length)row('away',Math.floor(g.ms/60000)+'분 누적',g.away,true,false);
  }else if(key==='mail'){
    const progress=cleared(p);
    letters.forEach(([title,desc,loot],i)=>{
      if(progress>=[0,1,10][i])row('mail'+i,title,loot,true,undefined,desc);
    });
  }else if(key==='tasks'){
    const progress=[p.kills,p.draws,cleared(p)];
    goals.forEach((targets,i)=>targets.forEach((goal,j)=>{
      const id='task'+i+j,unlocked=day>=g.first+i;
      const item=row(id,['적 처치','장비 소환','관문 돌파'][j],j===0?{coins:500*(i+1)}:j===1?{ore:5*(i+1)}:{stones:500+200*i},
        unlocked&&progress[j]>=goal);
      Object.assign(item,{day:i+1,goal,count:Math.min(progress[j],goal),locked:!unlocked});
    }));
    const n=rows.filter(r=>r.done||r.ready).length;
    for(const goal of [5,10,15]){
      const item=row('bonus'+goal,'과제 '+goal+'개',goal===15?{stones:2000,insight:3}:{stones:goal*100},n>=goal);
      Object.assign(item,{goal,count:n});
    }
  }else if(key==='wanted'){
    for(const goal of [100,400,700])row('hunt'+goal,goal+'명 처치',{stones:goal===100?100:goal===400?300:500},w.kills>=goal,w.paid.includes('hunt'+goal),Math.min(w.kills,goal)+' / '+goal);
  }
  return rows;
}
export function readyGifts(p,now=Date.now()){
  return Object.keys(gifts).filter(k=>giftPage(p,k,now).some(r=>r.ready));
}
export function startBounty(p,now=Date.now()){
  const g=giftState(p,now);
  if(g.wanted.end)return false;
  const wanted={...g.wanted,end:Math.min(now+1800000,(g.wanted.day+1)*86400000-9*3600000)};
  if(!save({...p,gifts:{...g,wanted}}))return false;
  g.wanted=wanted;return true;
}
export function takeGifts(p,key,now=Date.now(),double=false,onlyId=null){
  const rows=giftPage(p,key,now).filter(r=>r.ready&&(onlyId===null||r.id===onlyId));
  if(!rows.length)return null;
  const g=structuredClone(p.gifts),loot={};
  for(const r of rows){
    for(const [kind,qty] of Object.entries(r.loot))loot[kind]=(loot[kind]||0)+qty;
    if(calendar[key]){g[key]++;g[key+'Day']=dayAt(now)}
    else if(key==='away'){g.away={};g.ms=0}
    else if(key==='wanted')g.wanted.paid.push(r.id);
    else g.paid.push(r.id);
  }
  if(double&&key==='wanted')loot.stones*=2;
  const next={...p,gifts:g};
  for(const [kind,qty] of Object.entries(loot))next[kind]+=qty;
  if(!save(next))return false;
  Object.assign(p,next);
  return loot;
}
