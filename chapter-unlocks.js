import {cleared} from './career.js';

// One introduction at a time. The gate number includes prior campaigns and
// the final victory while the player is still on the ending screen.
export const unlocks={
  rivals:{gate:60,name:'비무첩',tip:'고수와 겨뤄 전수받은 절기를 전용 칸에 장착하세요.'},
  fortunes:{gate:70,name:'기연록',tip:'기본 전장에서 사냥하면 특별한 인연을 만날 수 있어요.'},
  awakening:{gate:90,name:'무공 각성',tip:'각성 대상 무공은 Lv.5부터 전투 효과가 한 단계 올라요. 탄지신통은 절맥으로 각성해 두 발 뒤에 굵은 결정타를 쏴요.'},
  hunt:{gate:100,name:'잔당 추적전',tip:'마교 잔당을 추적해 마혼석으로 새 장비를 만드세요.'},
  endless:{gate:105,name:'무한 연무대',tip:'몰려오는 적을 쓸어버리고 이번 주 기록에 도전하세요.'},
  stroll:{gate:110,name:'강호행 · 유람',tip:'여정에서 쓸 무공을 빌리고 일곱 갈림길을 지나세요.'},
  relay:{gate:120,name:'십대고수 연전',tip:'남은 체력으로 열 명의 두목을 연달아 상대하세요.'},
  pass:{gate:130,name:'강호행 · 험로',tip:'더 강한 적에게 도전하고 개인 기록을 세워 보세요.'},
  asura:{gate:150,name:'강호행 · 수라',tip:'강호행의 가장 어려운 길에 도전하세요.'}
};
export const journeyModes=['stroll','pass','asura'];
const byStage=Object.keys(unlocks);
const inherited=(p,key)=>p.legacyRoutes?.includes(key);
export const accessible=(p,key)=>Object.hasOwn(unlocks,key)&&(cleared(p)>=unlocks[key].gate||!!inherited(p,key));
export function requirement(key){
  const {gate}=unlocks[key],chapter=Math.ceil(((gate-1)%100+1)/10);
  return (gate>100?'2회차 ':'')+chapter+'-'+((gate-1)%10+1)+' 돌파';
}
export function nextUnlock(p){
  const key=byStage.find(k=>!accessible(p,k));
  return key?{...unlocks[key],requirement:requirement(key)}:undefined;
}
const unlockAt=(round,stage)=>byStage.find(k=>unlocks[k].gate===(round-1)*100+stage);
export function unlockMessage(round,stage,p){
  const key=unlockAt(round,stage);
  if(!key||p&&inherited(p,key))return '';
  const u=unlocks[key];
  return u.name+' 개방<br>'+u.tip;
}

// Save the old entitlements once. Merely reaching 5-10 on a new save must
// never opt a player into the previous schedule on their next reload.
export function restoreRoutes(p,prior){
  const old={dungeons:0,endless:0,stroll:50,pass:80,asura:100,relay:100};
  if(Array.isArray(prior.legacyRoutes)){
    p.legacyRoutes=Object.keys(old).filter(k=>prior.legacyRoutes.includes(k));
  }else if(prior.activities){
    p.legacyRoutes=Object.keys(old).filter(k=>cleared(p)>=old[k]);
  }
  const pending=p.activities.chapterOrders;
  if(!Array.isArray(pending)){
    delete p.activities.chapterOrders;
    return;
  }
  // The old "asura" lesson was the bounty introduction at the ending.
  if(!Array.isArray(prior.legacyRoutes))
    for(const item of pending)if(item?.key==='asura')item.key='hunt';
  p.activities.chapterOrders=pending.filter(item=>item&&accessible(p,item.key));
}

const tours={
  rivals:['비무첩 보기','비무첩 열기','강호 → 비무첩','고수와 일대일로 겨뤄 보세요. 이기면 그 고수의 절기를 배워요. 무공 편성과 별개로 절기 한 칸을 쓸 수 있어요.'],
  fortunes:['기연록 보기','기연록 열기','강호 → 기연록','기본 전장에서 사냥하다 초대가 나타나면 눌러 보세요. 기연록에서 만난 인연과 받은 효과를 다시 볼 수 있어요.'],
  awakening:['각성 알아보기','무공 보기','무공 → 각성 대상 무공','대상 무공은 Lv.5부터 위력이 한 단계 올라요. 탄지신통은 절맥으로 각성하고, 일부 무공은 편성마다 집중과 광역을 선택할 수 있어요.'],
  hunt:['잔당 추적전 보기','추적전 열기','강호 → 잔당 추적전','매주 잔당 세 명을 쓰러뜨리면 마혼석을 총 4개 얻어요. 장비 세트에서 원하는 부위를 제작하세요.'],
  endless:['연무대 살펴보기','연무대 열기','강호 → 무한 연무대','시간 제한 없이 버티며 적을 쓸어버려요. 주간 도전에서는 처치 기록에 따라 소환석을 받아요.'],
  stroll:['유람 둘러보기','강호행 열기','강호 → 강호행 → 유람','무공을 빌려 일곱 갈림길을 지나세요. 남은 체력은 다음 전투로 이어져요. 매일 3회 완주까지 금화와 소환석, 공용 비급을 얻어요.'],
  relay:['연전 살펴보기','연전 열기','강호 → 십대고수 연전','두목 열 명과 차례로 겨뤄요. 파훼 후 마무리 일격으로 완벽 격파하면 체력을 회복해요.'],
  pass:['험로 살펴보기','험로 보기','강호 → 강호행 → 험로','더 강한 적과 싸워 유람의 2배 보상을 받아요. 체력을 회복할지 비급을 더 얻을지 고르세요.'],
  asura:['수라 살펴보기','수라 보기','강호 → 강호행 → 수라','유람의 4배 보상이 걸린 가장 어려운 길이에요. 고수에게 강한 비급과 회복 기연을 조합해 보세요.']
};
export const tourFor=key=>tours[key];
export function queueUnlock(p,stage){
  if(stage<1||stage>100||(p.round-1)*100+stage!==cleared(p))return false;
  const key=unlockAt(p.round,stage);
  if(!key||inherited(p,key)||cleared(p)<=(p.activities.lastTour||0))return false;
  (p.activities.chapterOrders??=[]).push({key,seen:false});
  p.activities.lastTour=cleared(p);
  return true;
}
export function chapterOrder(p){
  const tour=p.activities.chapterOrders?.[0];
  if(!tour||!accessible(p,tour.key))return null;
  return {event:'unlock',unlock:tour.key,n:-unlocks[tour.key].gate,goal:1,count:Number(!!tour.seen),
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
