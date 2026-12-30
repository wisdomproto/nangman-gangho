import {weekAt} from './economy.js';
export {weekAt};

const conditions=[
  {name:'폭풍의 밤',rule:'폭풍진 35명 충전 · 적 이동 속도 +20%',charge:35,speed:1.2},
  {name:'불꽃의 밤',rule:'폭주 12초 · 적 공격력 +25%',rage:12,attack:1.25},
  {name:'검성의 밤',rule:'초월 8초 · 정예 체력 +50%',ascend:8,elite:1.5},
  {name:'질풍의 밤',rule:'폭주 250연참 · 적 체력 +20%',chain:250,health:1.2}
];
export const conditionFor=week=>conditions[week%conditions.length];
export const prizes=[
  {goal:1000,stones:500},{goal:3000,stones:1000},{goal:5000,stones:1500},{goal:8000,stones:2000}
];
export const honors=[
  {goal:1000,name:'천인참',color:'#7efee0'},
  {goal:5000,name:'파죽지세',color:'#b8daff'},
  {goal:10000,name:'만인참',color:'#ffd96a'},
  {goal:12000,name:'무쌍천하',color:'#ffb38c'}
];

const positive=n=>Number.isSafeInteger(n)&&n>0;
export function readBest(raw){
  const {kills,peak,time}=raw||{};
  return positive(kills)&&positive(peak)&&peak<=kills&&Number.isFinite(time)&&time>=0?{kills,peak,time}:null;
}
export function seasonFor(p,now){
  const old=p.endlessSeason,week=weekAt(now),same=old?.week===week;
  const best=same?readBest(old.best):null;
  const high=Math.max(p.endlessBest?.kills||0,positive(old?.high)?old.high:0,readBest(old?.best)?.kills||0);
  const claimed=prizes.flatMap(({goal},i)=>best?.kills>=goal&&Array.isArray(old?.claimed)&&old.claimed.includes(i)?[i]:[]);
  const title=Number.isInteger(old?.title)&&honors[old.title]?.goal<=high?old.title:null;
  return {week,best,claimed,high,title};
}
export function canClaim(s,i){
  return s.best?.kills>=prizes[i]?.goal&&!s.claimed.includes(i);
}
export function weeklyNotice(p){
  const s=p.endlessSeason;
  return !!s?.best&&s.week===weekAt()&&prizes.some((_,i)=>canClaim(s,i));
}
export function claimPrize(p,week,i,save,now){
  const s=seasonFor(p,now);
  if(week!==s.week||!Number.isInteger(i)||!canClaim(s,i))return null;
  const stones=p.stones+prizes[i].stones;
  s.claimed.push(i);
  if(!save({...p,stones,endlessSeason:s}))return null;
  p.stones=stones;p.endlessSeason=s;
  return prizes[i].stones;
}
export function wearHonor(p,id,save){
  const s=seasonFor(p);
  if(!Number.isInteger(id)||!(honors[id]?.goal<=s.high))return false;
  s.title=s.title===id?null:id;
  const bounty={...p.bounty,title:null};
  const patch={bounty,endlessSeason:s};
  if(s.title!=null&&p.relay?.title)patch.relay={...p.relay,title:false};
  if(!save({...p,...patch}))return false;
  Object.assign(p,patch);
  return true;
}
