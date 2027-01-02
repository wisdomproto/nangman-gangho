import {activeDeck,artGrade,canFuse} from './codex.js';
import {reserved} from './gear-plans.js';
import {isRelic} from './gear-arts.js';
import {stats} from './battle-stats.js';
import {optionFee,optionGrade} from './option-rules.js';
import {pairs,unlocked} from './links.js';

// Completed actions count even if the player got there before the instructor.
// Replace just the flag map so trial payouts and automatic rolls can stage saves.
export function learned(p,key){
  const a=p.activities;
  if(!a||a.learned?.[key])return;
  a.learned={...a.learned,[key]:true};
}
export const canCombine=p=>p.bag.some((row,s)=>row.some((n,id)=>
  n>=3&&canFuse(id,n-Number(reserved(p,s,id)),p.level)));
export function matchingGear(wear){
  // Everyone starts with four matching grey items.
  return wear.some((id,i)=>id>0&&wear.indexOf(id)<i);
}
// Rank owned two-piece combinations with the same calculation as the HUD.
// Called on assignment and on preview, never during the render loop.
export function matchingPlan(p){
  const from=p.wear,base=stats(p).strength;
  let best;
  for(let i=0;i<from.length;i++)for(let j=i+1;j<from.length;j++){
    for(let id=1;id<p.bag[i].length;id++){
      if(!p.bag[i][id]||!p.bag[j][id]||isRelic(id))continue;
      const wear=from.slice();
      wear[i]=wear[j]=id;
      const changes=Number(from[i]!==id)+Number(from[j]!==id);
      if(!changes)continue;
      const power=stats({...p,wear}).strength;
      if(!best||power>best.power||power===best.power&&changes<best.changes)
        best={id,wear,from:from.slice(),base,power,changes};
    }
  }
  return best;
}
export function keepLine(p){
  let line=-1;
  const scores='DCBAS';
  for(let i=0;i<5;i++){
    if(p.locks[i])continue;
    const score=scores.indexOf(optionGrade(p,i));
    if(score>=2&&(line<0||score>scores.indexOf(optionGrade(p,line))))line=i;
  }
  return line;
}
export const protectedOption=p=>[p,...p.optionSets].some(s=>s?.locks?.some((locked,i)=>
  locked&&['B','A','S'].includes(optionGrade({options:s.options,optionLevels:s.optionLevels??s.levels},i))));
const hasLock=p=>p.locks.some(Boolean)||p.optionSets.some(s=>s?.locks?.some(Boolean));
const priorRoll=p=>hasLock(p)||[p,...p.optionSets].some(s=>s?.options?.some((v,i)=>v>2||(s.optionLevels??s.levels)?.[i]>1));
function manual(p){
  // Start at the lowest grade. A first clear never needs a key.
  const basic=id=>p.owned[id]&&artGrade(id)===0;
  return activeDeck(p).find(basic)??p.owned.findIndex((_,id)=>basic(id));
}
const names={
  companion:'새 동료와 동행',fusion:'장비 합성',archiveBook:'장경각 비급 획득',
  pairGear:'세트 2부위 비교',reroll:'돌파 옵션 변경',protect:'좋은 옵션 잠금',bossTest:'보스전 편성 비교',pair:'첫 무공 조합'
};
function done(p,event){
  if(p.activities.learned?.[event])return true;
  switch(event){
    case 'companion':return p.friend>=2;
    case 'archiveBook':return p.activities.archives?.some(Boolean)||p.activities.manual!=null;
    case 'pairGear':return matchingGear(p.wear);
    case 'reroll':return priorRoll(p);
    case 'protect':return protectedOption(p);
    case 'pair':return !!p.activities.pairLesson||p.linkedArts.some(list=>list.length);
  }
  return false;
}
function available(p,event){
  switch(event){
    case 'companion':return true;
    case 'fusion':return canCombine(p);
    case 'archiveBook':return manual(p)>=0;
    case 'pairGear':return !!matchingPlan(p);
    case 'reroll':return p.rank>0&&p.coins>=optionFee(p)&&!p.locks.every(Boolean);
    case 'protect':return p.rank>0&&keepLine(p)>=0;
    case 'bossTest':return activeDeck(p).filter(id=>id!=null).length>=2;
    case 'pair':return pairs.some(q=>unlocked(p,q));
  }
}
// Keep the regular cursor, including on old saves. Never replace a stage,
// a first upgrade, or a boss preparation. Only the first occurrence pays.
export function fieldLessonOrder(p,clear,order,previous){
  if(clear<5||previous?.cursor==null)return order;
  // Running past the introductory gates or missing a material must not
  // retire the lesson. Insert at most one catch-up before the next gate,
  // without consuming that gate or replacing a player's growth task.
  const boundary=order.event==='stage'&&order.goal===clear+1&&!previous.discovery&&p.activities.lastDiscovery!==clear;
  const repeat=p.round===1&&clear<40&&p.activities.lastDiscovery!==clear&&(['attack','health','train'].includes(order.event)&&clear>=8||
    (clear>=15&&order.event==='draw'&&p.draws>=65)||
    (clear>=20&&order.event==='forge'&&p.forge[order.slot]>0));
  const afterRoll=previous.event==='reroll';
  if(!boundary&&!repeat&&!afterRoll)return order;
  const pool=afterRoll?['protect']:boundary?[
    'companion',...(clear>=12?['archiveBook']:[]),...(clear>=15?['pairGear']:[]),
    ...(clear>=24?['pair','reroll','protect','bossTest']:[]),...(clear>=8?['fusion']:[])
  ]:[
    ...(clear>=20?['reroll','protect','bossTest']:[]),
    ...(clear>=12?['archiveBook']:[]),...(clear>=15?['pairGear']:[]),'fusion'
  ];
  const event=pool.find(key=>!done(p,key)&&available(p,key));
  if(!event)return order;
  const insert=boundary||afterRoll;
  return {event,goal:1,discovery:true,cursor:order.cursor-Number(insert),stones:500,gold:0,xp:0,
    ...(event==='companion'?{ally:2}:event==='archiveBook'?{art:manual(p)}:event==='pair'?{art:pairs.find(q=>unlocked(p,q)).id}:{}),
    fallback:insert?{event:'kill',cursor:order.cursor-1,goal:20,stones:500,gold:0,xp:0}:order};
}
export function lessonJob(p,n,j){
  const count=Number(done(p,j.event));
  const job={...j,n,route:j.event,name:names[j.event],count};
  if(count)return job;
  if(j.event==='archiveBook')job.name='장경각 비급 얻기';
  if(j.fallback&&(['reroll','fusion','bossTest'].includes(j.event)&&!available(p,j.event)||
      j.event==='pairGear'&&!p.bag.some((row,s)=>row.some((n,id)=>id>0&&!isRelic(id)&&n&&p.bag.some((r,k)=>k>s&&r[id])))))return null;
  if(j.event==='protect'){
    job.line=keepLine(p);
    if(job.line<0)return null;
  }
  return job;
}
