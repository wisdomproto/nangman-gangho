import {cleared} from './career.js';

// A chapter ends when its tenth gate is won. cleared() includes finished
// rounds and the final win before the next round starts.
export const unlocks={
  stroll:{chapter:5,name:'강호행 · 유람',tip:'강호에서 이번 주 여정을 시작하고 무공을 빌려 보세요.'},
  rivals:{chapter:6,name:'비무첩',tip:'고수와 겨뤄 전수받은 절기를 전용 칸에 장착하세요.'},
  fortunes:{chapter:7,name:'기연록',tip:'기본 전장에서 사냥하면 특별한 인연을 만날 수 있어요.'},
  pass:{chapter:8,name:'강호행 · 험로',tip:'강호행에서 더 강한 적에게 도전하고 개인 기록을 세워 보세요.'},
  awakening:{chapter:9,name:'최상급 무공 각성',tip:'각성 대상 무공은 Lv.5부터 전투 효과가 한 단계 올라요.'},
  asura:{chapter:10,name:'잔당 추적전 · 강호행 수라',tip:'잔당을 추적해 마혼석을 얻고 새 장비를 만드세요.'}
};
export const journeyModes=['stroll','pass','asura'];
export const accessible=(p,key)=>!!unlocks[key]&&cleared(p)>=unlocks[key].chapter*10;
export const requirement=key=>unlocks[key].chapter+'-10 돌파';
const byStage=Object.values(unlocks);
export const nextUnlock=p=>byStage.find(u=>u.chapter*10>cleared(p));
export function unlockMessage(round,stage){
  if(round!==1)return '';
  const u=byStage.find(v=>v.chapter*10===stage);
  return u?u.name+' 개방<br>'+u.tip:'';
}

// This small queue sits in front of the active training order. Clearing two
// chapters on auto must never overwrite a pending lesson or its reward.
const tours={
  stroll:['유람 둘러보기','강호행 열기','강호 → 강호행 → 유람','첫 비급 하나를 고르고 일곱 갈림길을 지나세요. 이 여정에서만 쓸 수 있는 무공과 강화 효과를 얻어요.'],
  rivals:['비무첩 보기','비무첩 열기','강호 → 비무첩','고수와 일대일로 겨뤄 보세요. 이기면 그 고수의 절기를 배워요. 무공 편성과 별개로 절기 한 칸을 쓸 수 있어요.'],
  fortunes:['기연록 보기','기연록 열기','강호 → 기연록','기본 전장에서 사냥하다 초대가 나타나면 눌러 보세요. 기연록에서 만난 인연과 받은 효과를 다시 볼 수 있어요.'],
  pass:['험로 살펴보기','험로 보기','강호 → 강호행 → 험로','유람보다 적이 강해져요. 도중에 체력을 회복할지, 비급을 더 얻을지 고르며 이번 주 최고 기록에 도전하세요.'],
  awakening:['각성 알아보기','무공 보기','무공 → 각성 대상 무공','상급 무공 18종은 무공 Lv.5부터 위력이 한 단계 올라요. 일부는 편성마다 집중과 광역 중 하나를 고를 수 있어요.'],
  asura:['잔당 추적전 보기','추적전 열기','강호 → 잔당 추적전','매주 잔당 세 명을 쓰러뜨리면 마혼석을 총 4개 얻어요. 장비 → 제작에서 원하는 부위를 만드세요. 강호행 수라와 십대고수 연전도 열렸어요. 연전에서 열 명을 모두 완벽 격파하면 전용 칭호와 오라를 얻어요. 2회차에도 주간 기록이 유지돼요.']
};
export const tourFor=key=>tours[key];
export function queueUnlock(p,stage){
  if(p.round!==1||stage!==cleared(p))return false;
  const key=Object.keys(unlocks).find(k=>unlocks[k].chapter*10===stage);
  if(!key||stage<=(p.activities.lastTour||0))return false;
  (p.activities.chapterOrders??=[]).push({key,seen:false});
  p.activities.lastTour=stage;
  return true;
}
export function chapterOrder(p){
  const tour=p.activities.chapterOrders?.[0];
  if(!tour||!accessible(p,tour.key))return null;
  return {event:'unlock',unlock:tour.key,n:-unlocks[tour.key].chapter,goal:1,count:Number(!!tour.seen),
    name:tours[tour.key][0],route:'unlock',stones:100,gold:0,xp:0,lesson:true};
}
export function readTour(p,key,save){
  if(chapterOrder(p)?.unlock!==key)return false;
  const activities=structuredClone(p.activities);
  activities.chapterOrders[0].seen=true;
  if(!save({...p,activities}))return false;
  p.activities=activities;
  return true;
}
