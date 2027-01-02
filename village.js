import {nextDungeon,showDungeon} from './guidance.js';
import {weeklyNotice} from './endless-season.js';
import {accessible,lessonPhase} from './chapter-unlocks.js';
import {journeyLimit,battlesLeft} from './journey.js';
import {artGrade} from './codex.js';
import {trials,campaignGate,mainJob} from './economy.js';
import {fortuneBookOpen,nextFortune} from './fortunes.js';
import {bountyOpen,readBounty} from './bounty.js';
import {rivalsOpen} from './rivals.js';

// A next-floor attempt is unlimited, so a dot for that alone would never clear.
// Track entries only once the arena has loaded. A failed download doesn't count.
export function enterDungeon(p,{kind,level}){
  const today=p.activities.daily;
  const id=kind==='archive'?'archive'+level:kind;
  (today.entered??={})[id]=true;
}
export function dungeonNotice(p,kind){
  const {keys,best,archives,daily}=p.activities;
  if(kind==='archive'){
    const known=p.owned.flatMap((qty,i)=>qty?[artGrade(i)]:[]);
    if(known.some(g=>!archives[g]&&!daily?.entered?.['archive'+(g+1)]))return '새 비급 도전 가능';
    return keys.archive>0&&known.some(g=>archives[g])?'소탕 가능':'';
  }
  if(!Object.hasOwn(trials,kind))return '';
  if(best[kind]&&keys[kind]>0)return '소탕 가능';
  return !daily?.entered?.[kind]&&!daily?.counts[kind]?'오늘 첫 도전':'';
}

const dungeonKeys=[...Object.keys(trials),'archive'];
// The navigation badge is the union of the notices visible inside Gangho.
function villageNotices(p){
  const gate=campaignGate(p);
  const notices={citadel:gate.seals<gate.need};
  for(const key of dungeonKeys)if(showDungeon(p,key))notices[key]=dungeonNotice(p,key);
  if(rivalsOpen(p)&&p.rivalWins===0)notices.rivals='첫 비무';
  if(nextFortune(p))notices.fortunes='기연 도착';
  if(accessible(p,'stroll')){
    const s=p.journey,remaining=journeyLimit-s.daily.clears;
    notices.stroll=s.run?'전투 '+battlesLeft(s.run.step)+'회 남음':s.boxes?'전설 상자':remaining?'완주 보상 '+remaining+'회':'';
  }
  notices.endless=accessible(p,'endless')&&weeklyNotice(p);
  if(bountyOpen(p))notices.hunt=Object.keys(readBounty(p.bounty).best).length<3;
  return notices;
}
export const worldAlert=p=>Object.values(villageNotices(p)).some(Boolean);

const lock='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10V7a6 6 0 1 1 12 0v3h1q2 0 2 2v8q0 2-2 2H5q-2 0-2-2v-8q0-2 2-2zm3 0h6V7a3 3 0 1 0-6 0zm2 5v3h2v-3a2 2 0 1 0-2 0"/></svg>';
function landmark(key,name,cmd,badge='',focus=false){
  const reward=trials[key]?.reward??(key==='archive'?'비급':'');
  const tag=key==='stroll'?badge:focus?'지령 · '+reward:reward;
  return `<button class="landmark${focus?' isLesson':''}" data-place="${key}" data-do="${cmd}"
    aria-label="${name}${tag?' · '+tag:''}${badge&&badge!==tag?' · '+badge:''}"><span class="placeName${badge?' notify':''}">${name}${tag?'<small>'+tag+'</small>':''}</span></button>`;
}
function preview(next){
  if(!next)return '';
  return `<div class="landmark sealed" data-place="${next.key}"><span class="placeName">${lock}${next.name}<small>${next.requirement}</small></span></div>`;
}

export function village(p,detail){
  const notices=villageNotices(p);
  const job=mainJob(p),focus=job.count<job.goal?(job.kind??job.event):'';
  const places=dungeonKeys.filter(key=>showDungeon(p,key)).map(key=>
    landmark(key,trials[key]?.name??'장경각','dungeons:'+key,notices[key],key===focus)).join('')+
    (rivalsOpen(p)?landmark('rivals','비무첩','rivals',notices.rivals):'')+
    (fortuneBookOpen(p)?landmark('fortunes','기연록','fortune:book',notices.fortunes):'')+
    (accessible(p,'stroll')?landmark('stroll','강호행','journey:home',notices.stroll):'');
  const endless=accessible(p,'endless'),relay=accessible(p,'relay');
  const tours=p.activities.chapterOrders??[];
  const available=tours.filter(item=>!['wait','done'].includes(lessonPhase(p,item))).length;
  return `<div class="village">
    <div class="villageMap" ${detail?'inert':''}>
      <div class="townBar${relay?' lateTown':''}"><button data-do="world">전장 지도</button>
        ${endless?`<button class="toEndless${notices.endless?' notify':''}" data-do="endless">무한 연무대</button>`:''}
        ${bountyOpen(p)?`<button class="toHunt${notices.hunt?' notify':''}" data-do="bounty:next">잔당 추적전</button>`:''}
        ${relay?'<button class="toRelay" data-do="relay:home">십대고수 연전</button>':''}</div>
      ${campaignGate(p).need?`<button data-do="dungeons:citadel" class="formationPass${notices.citadel?' notify':''}">철패진 <small>강호패</small></button>`:''}
      <div class="places">${places}${preview(nextDungeon(p))}</div>
      ${tours.length?'<button class="tourIndex" data-do="tour:list">체험 지령'+(available?' · '+available:'')+' ›</button>':''}
      <canvas class="wayfarer" width="200" height="200" aria-hidden="true"></canvas>
    </div>
    ${detail?`<div class="townShade">
      <button class="leavePlace" data-do="dungeons" aria-label="강호로 돌아가기"></button>
      <div class="townSheet" role="dialog" aria-label="던전 입장">
        ${detail}
        <button class="townBack round" data-do="dungeons" aria-label="입장 창 닫기">×</button>
      </div>
    </div>`:''}
  </div>`;
}
