import {cleared} from './career.js';
import {dungeonOrders,trials} from './economy.js';

// The opening changes what is emphasised, never the saved capabilities.
// Every existing control must still be reachable by a live order or a detour.
export const introductory=p=>p.showHints&&cleared(p)<10;
export const firstHunt=p=>introductory(p)&&!p.step&&!p.activities.index&&!p.draws;
export const simpleBook=p=>p.showHints&&cleared(p)<15&&!p.preset&&!Object.keys(p.routes).length&&!p.presetGear.some(Boolean);
export const orderSections={
  companion:'gear',fusion:'gear',archiveBook:'world',pairGear:'gear',reroll:'character',protect:'character',bossTest:'book',
  draw:'shop',level:'character',attack:'character',health:'character',train:'character',points:'character',
  realm:'character',career:'character',seal:'entry',artLevel:'book',slotArt:'book',pair:'book',
  stage:'',forge:'gear',wear:'gear',towerWeapon:'gear',bossSet:'gear',bossPair:'book',
  arts:'book',loadout:'book',mastery:'book',gold:'world',xp:'world',chase:'world',mine:'world'
};
export const lessonRoute={
  companion:'동료와 동행하기',fusion:'여분 장비 합성',archiveBook:'장경각 · 비급 선택',pairGear:'세트 효과 확인',
  reroll:'돌파 옵션 변경',protect:'좋은 옵션 보관',bossTest:'보스전 피해 비교',
  kill:'자동 사냥 중',level:'캐릭터 · 레벨업',attack:'공격력 수련',health:'체력 수련',train:'능력치 수련',
  points:'성장 포인트 쓰기',stage:'관문에 도전하기',arts:'무공 배우기',loadout:'빈칸에 무공 장착',
  forge:'장비 강화',draw:'장비 소환',mastery:'무공 강화',gold:'금화 모으기',xp:'경험치 쌓기',
  chase:'소환석 모으기',mine:'강화석 모으기',wear:'자동 장착'
};
export function fieldLesson(p,job,canLevel){
  const active=introductory(p),pending=job.count<job.goal;
  const waiting=job.event==='level'&&!canLevel;
  const target=active&&pending&&!waiting?orderSections[job.event]||'':'';
  return {
    active,target,
    gift:!firstHunt(p)||!!p.gifts?.away?.xp,
    summon:!active||p.step>=5||!!p.draws||!!p.summon.pending||job.event==='draw',
    challenge:!active||p.step>0||p.challengeTaught||job.event==='stage'||p.activities.index>=3,
    boosts:!active||p.step>=6||!!p.activities.views.training||!!p.activities.views.fortune,
    cue:active&&pending&&!waiting?(job.event==='kill'&&!p.auto?'자동 사냥 켜기':lessonRoute[job.event]||''):''
  };
}

// Chapters 1 and 2 introduce the sources of currency in the same order as
// the campaign. Any previously visited destination stays on the map.
export const dungeonStage={...Object.fromEntries(Object.entries(dungeonOrders).map(([gate,key])=>[key,Number(gate)])),archive:12};
export function showDungeon(p,key){
  const a=p.activities;
  return !p.showHints||p.legacyRoutes?.includes('dungeons')||cleared(p)>=dungeonStage[key]||a.journey?.event===key||
    !!a.best[key]||!!a.daily?.entered?.[key]||
    key==='archive'&&(a.archives.some(Boolean)||Object.keys(a.daily?.entered||{}).some(k=>k.startsWith('archive')));
}
export function nextDungeon(p){
  const key=Object.keys(dungeonStage).find(k=>!showDungeon(p,k));
  if(!key)return;
  const stage=dungeonStage[key];
  return {key,name:trials[key]?.name??'장경각',requirement:Math.ceil(stage/10)+'-'+(stage%10||10)+' 돌파'};
}
const tourSections={preview:'book',rivals:'book',awakening:'book',temper:'book',
  duet:'gear',mount:'gear',mirror:'gear',craft:'gear'};
export const inlineClaim=(p,job,modal)=>p.showHints&&!job.paid&&job.count>=job.goal&&
  ['character','book','gear'].includes(modal)&&(job.growth?'character':job.unlock?tourSections[job.unlock]:orderSections[job.event])===modal;
export const orderClaimLabel=(p,job)=>(job.growth?'성장 지령':job.unlock?'체험':'지령 '+job.n)+' 완료 · '+
  (introductory(p)?'보상 받고 닫기':'보상 받기 ›');

// Only show a receipt on the result of the current action. Keep the normal
// close button and all the original actions, including equipping a new art.
const receiptDialogs={
  forge:['forge'],art:['arts','mastery','slotArt','artLevel'],learnable:['level'],
  fused:['fusion'],ascended:['realm'],examEnd:['career']
};
const tourDialogs={preview:'art',awakening:'art',temper:'art',mirror:'talismans',craft:'gear'};
export const detailClaim=(p,job,modal,detail)=>inlineClaim(p,job,modal)&&
  (job.unlock&&!job.growth?tourDialogs[job.unlock]===detail:!!receiptDialogs[detail]?.includes(job.growth??job.event));

export function trainingTarget(job){
  if(job.route==='char'&&job.slot!=null&&job.count<job.goal)return job.slot;
  return -1;
}
