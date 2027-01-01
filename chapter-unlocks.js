import {cleared,examState} from './career.js';
import {bookProgress,tier} from './masters.js';
import {isRelic} from './gear-arts.js';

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
  // Honor a receipt earned under the previous "read the guide" rules.
  // It should pay once without crediting a future combat lesson.
  const seen=new Set();
  p.activities.chapterOrders=pending.filter(item=>{
    const key=item?.key;
    if(!Object.hasOwn(tours,key)||seen.has(key)||!(accessible(p,key)||cleared(p)>=lessonGate(key)))return false;
    if(item.seen===true)item.credited=true;
    delete item.seen;
    seen.add(key);
    return true;
  });
}

// A lesson can be discovered, deferred, experienced and paid independently.
// The campaign cursor stays where it was, including partial kill/draw progress.
const followUps={
  mount:[35,'탈것'],promotion:[75,'직업 승급'],craft:[115,'마혼 장비'],
  mirror:[155,'두목용 법보'],temper:[165,'진각성'],second:[175,'두 번째 절기'],
  reunion:[185,'새로운 기연'],master:[195,'상위 승급']
};
const lessons=[
  ...byStage.map(key=>[key,unlocks[key].gate]),
  ...Object.entries(followUps).map(([key,[gate]])=>[key,gate])
].sort((a,b)=>a[1]-b[1]);
export const lessonGate=key=>unlocks[key]?.gate??followUps[key]?.[0];
export const lessonTitle=key=>unlocks[key]?.name??followUps[key]?.[1];
const guidedTrips=['유람','험로','수라'];
const trip=(i,tip)=>[guidedTrips[i]+' 첫 전투','강호행 열기','강호 → 강호행 → '+guidedTrips[i],tip];
const fortune=['기연 이루기','초대장 열기','강호 → 기연록','도착한 초대장을 열고 인연을 맺어 보세요. 받은 효과는 기연록에 남아요.'];
const exam=['직업 4단 승급','시험 준비','캐릭터 → 전직','지금 직업의 사부에게 도전하세요. 승급하면 직업 무기의 위력도 올라요.'];
const tours={
  mount:['탈것 타기','탈것 고르기','장비 → 탈것','마음에 드는 탈것을 골라 탑승을 적용하세요. 언제든 다시 걸을 수 있어요.'],
  rivals:['첫 비무와 절기','비무첩 열기','강호 → 비무첩','첫 고수를 이기고 전수받은 절기를 장착하세요. 무공 여덟 칸을 그대로 쓰면서 절기 한 칸이 더 생겨요.'],
  fortunes:fortune,promotion:exam,
  awakening:['절맥 각성','강화하러 가기','무공 → 탄지신통','탄지신통을 Lv.5로 올리세요. 단독 시전할 때 빠르게 두 발을 쏜 뒤 굵은 결정타를 날려요. 조합 중에도 단독 시연을 볼 수 있어요.'],
  hunt:['잔당 추적전 도전','추적전 열기','강호 → 잔당 추적전','표적의 약점을 확인하고 한 번 싸워 보세요. 승리하면 마혼석을 얻어 장비 세트에서 원하는 부위를 만들 수 있어요.'],
  endless:['연무대 기록 세우기','연무대 열기','강호 → 무한 연무대','적을 쓰러뜨리고 기록을 남겨 보세요. 언제든 전투를 끝내 기록을 저장할 수 있어요. 주간전은 처치 기록에 따라 보상을 줘요.'],
  stroll:trip(0,'무공을 빌려 첫 전투에 도전하세요. 엽전과 빌린 무공은 이번 여정에서만 쓰고, 금화와 소환석은 돌아와도 남아요.'),
  craft:['마혼 장비 제작','세트 고르기','장비 → 세트 → 제작','원하는 세트와 부위를 고르세요. 마혼석 1개로 만든 장비는 가방에 들어가요. 장착 여부는 직접 정해요.'],
  relay:['십대고수 연전','연전 열기','강호 → 십대고수 연전','첫 두목과 겨뤄 보세요. 파훼 후 마무리 일격으로 완벽 격파하면 잃은 체력을 일부 회복해요.'],
  pass:trip(1,'유람보다 강한 적과 겨뤄 보세요. 체력이 다음 전투로 이어져요. 갈림길에서 회복과 무공 중 하나를 골라요.'),
  asura:trip(2,'빌릴 무공을 골라 수라 첫 전투에 도전하세요. 유람의 네 배 보상이 걸려 있어요.'),
  mirror:['파마경 장착','법보 고르기','장비 → 법보','두목에게 더 큰 피해를 주는 파마경을 장착해 보세요. 여러 적을 상대할 땐 풍뢰인이 유리해요.'],
  temper:['탄지신통 진각성','진각성 보기','무공 → 탄지신통','각성석 3개로 절맥의 위력을 한 단계 더 올려요. 무공 정보에서 진각성을 눌러 보세요.'],
  second:['새 절기 전수','비무첩 열기','강호 → 비무첩','두 번째 고수를 이기고 새 절기를 전수받으세요. 절기 칸에서 두 기술의 시연을 비교할 수 있어요.'],
  reunion:['두 번째 기연',...fortune.slice(1)],
  master:['직업 5단 승급',...exam.slice(1)]
};
export const tourFor=key=>tours[key];
export function queueUnlock(p,stage){
  const step=cleared(p),a=p.activities;
  if(stage<1||stage>100||(p.round-1)*100+stage!==step||step<=(a.lastTour||0))return false;
  const key=lessons.find(([,gate])=>gate===step)?.[0];
  if(!key||inherited(p,key))return false;
  (a.chapterOrders??=[]).push({key});
  a.lastTour=step;
  return true;
}
// Weeks reset, and equipment can be taken off before collecting a reward.
// Write participation into the same save transaction as its actual result.
export function recordExperience(p,key){
  if(p.activities.experienced?.[key])return;
  p.activities.experienced={...p.activities.experienced,[key]:true};
}
export function experiencePatch(p,key){
  const next={activities:{...p.activities}};
  recordExperience(next,key);
  return next.activities;
}
function finished(p,key){
  if(p.activities.experienced?.[key])return true;
  switch(key){
    case 'mount':return p.ride!==4;
    case 'rivals':return p.rivalWins>0&&p.signature!=null;
    case 'second':return p.rivalWins>=2;
    case 'fortunes':case 'reunion':return p.encounters.done.length>=(key==='fortunes'?1:2);
    case 'promotion':case 'master':return Math.max(...p.career.levels)>=(key==='promotion'?4:5);
    case 'awakening':return tier(p,26)>=5;
    case 'temper':return p.temper?.includes(26);
    case 'hunt':return p.bounty.clears>0||p.bounty.souls>0||Object.keys(p.bounty.best).length>0;
    case 'craft':return p.bag.some(row=>row.some((n,id)=>n&&isRelic(id)));
    case 'endless':return !!(p.endlessBest?.kills||p.endlessSeason?.high);
    case 'relay':return !!p.relay.best?.marks?.length;
    case 'mirror':return p.talisman===2;
    default:{
      const i=journeyModes.indexOf(key),s=p.journey;
      return i>=0&&(s.times[i]>0||s.run?.mode===i&&s.run.step>0);
    }
  }
}
export function experienceStep(p,key){
  if(finished(p,key))return 'done';
  if(key==='fortunes'||key==='reunion'){
    if(key==='reunion'&&!finished(p,'fortunes'))return 'wait';
    if(!p.encounters.found.some(id=>!p.encounters.done.includes(id)))return 'wait';
  }
  if(key==='rivals'&&p.rivalWins)return 'equip';
  if(key==='second'&&!finished(p,'rivals'))return 'wait';
  if(key==='awakening'){
    if(!p.owned[26])return 'learn';
    if(bookProgress(p,26).left>p.insight){
      // The first clear is keyless. Resume a shortfall after a refill or a
      // new manual, without asking the player to watch an ad or buy a draw.
      if(p.activities.archives[2]&&!p.activities.keys.archive)return 'wait';
      return 'archive';
    }
  }
  if(key==='temper'&&(!finished(p,'awakening')||p.cinders<3))return 'wait';
  if(key==='craft'&&!p.bounty.souls)return 'wait';
  if(key==='promotion'||key==='master'){
    const rank=key==='master'?5:4;
    if(!p.path||!examState(p,p.path,rank)?.open)return 'wait';
  }
  const mode=journeyModes.indexOf(key);
  if(mode>=0){
    if(mode&&!finished(p,journeyModes[mode-1]))return 'wait';
    if(p.journey.run&&p.journey.run.mode!==mode)return 'resume';
  }
  return 'play';
}
export function experienceName(key,step){
  if(step==='equip')return '절기 장착';
  if(step==='archive')return '탄지신통 비급';
  if(step==='learn')return '탄지신통 습득';
  if(step==='resume')return '여정 이어가기';
  return tours[key][0];
}
export const lessonPhase=(p,item)=>item.credited?'done':experienceStep(p,item.key);
export function chapterOrder(p){
  const a=p.activities,list=a.chapterOrders;
  if(!list?.length)return null;
  for(const tour of list){
    const key=tour.key;
    const step=lessonPhase(p,tour);
    const ready=step==='done';
    if(!ready&&(tour.later||step==='wait'||(!tour.active&&cleared(p)<(a.nextTourAt||0))))continue;
    return {event:'unlock',unlock:key,n:-lessonGate(key),goal:1,count:Number(ready),phase:step,
      name:experienceName(key,step),route:'unlock',stones:100,gold:0,xp:0,lesson:true};
  }
  return null;
}
export function setTour(p,key,active,save){
  const list=p.activities.chapterOrders;
  const entry=list?.find(q=>q.key===key);
  if(!entry||lessonPhase(p,entry)==='done'||active&&experienceStep(p,key)==='wait')return false;
  const activities=structuredClone(p.activities),entries=activities.chapterOrders;
  const item=entries.splice(entries.findIndex(q=>q.key===key),1)[0];
  item.later=!active;item.active=active;
  if(active)entries.unshift(item);
  else {entries.push(item);activities.nextTourAt=cleared(p)+1}
  if(!save({...p,activities}))return false;
  p.activities=activities;
  return true;
}
export function finishTour(p,key){
  const a=p.activities;
  const i=a.chapterOrders.findIndex(q=>q.key===key);
  if(i<0)return;
  a.chapterOrders.splice(i,1);
  a.nextTourAt=cleared(p)+2;
}
