import {cleared,exams,examPath,highestRank,ranks,titles} from './career.js';
import {bookProgress,tier} from './masters.js';
import {isRelic} from './gear-arts.js';
import {ascents} from './transcend.js';
import {artGrade,books,requirements,usable} from './codex.js';

// One introduction at a time. The gate number includes prior campaigns and
// the final victory while the player is still on the ending screen.
export const unlocks={
  rivals:{gate:60,name:'비무첩',tip:'고수와 겨뤄 전수받은 절기를 전용 칸에 장착하세요.'},
  fortunes:{gate:70,name:'기연록',tip:'기본 전장에서 사냥하면 특별한 인연을 만날 수 있어요.'},
  awakening:{gate:90,name:'무공 각성',tip:'각성 대상 무공은 Lv.5부터 전투 효과가 한 단계 올라요. 탄지신통은 절맥으로 각성해 두 발 뒤에 굵은 결정타를 쏴요.'},
  hunt:{gate:100,name:'잔당 추적전',tip:'마교 잔당을 추적해 마혼석으로 새 장비를 만드세요.'},
  endless:{gate:105,name:'무한 연무대',tip:'몰려오는 적을 쓸어버리고 이번 주 기록에 도전하세요.'},
  stroll:{gate:110,name:'강호행 · 유람',tip:'빌린 무공으로 7구간을 지나세요. 보스전까지 5번 이기면 완주예요.'},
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
  if(!Array.isArray(pending)){delete p.activities.chapterOrders;return}
  // The old "asura" lesson was the bounty introduction at the ending.
  if(!Array.isArray(prior.legacyRoutes))
    for(const item of pending)if(item?.key==='asura')item.key='hunt';
  // Honor a receipt earned under the previous "read the guide" rules.
  // It should pay once without crediting a future combat lesson.
  const seen=new Set();
  p.activities.chapterOrders=pending.filter(item=>{
    if(item?.key==='promotion')item.key='career4';
    if(item?.key==='master')item.key='career5';
    const key=item?.key;
    if(!Object.hasOwn(tours,key)||seen.has(key))return false;
    // Earlier saves could reach an exam or breakthrough sooner. Keep
    // earned receipts, but only re-offer unfinished lessons when eligible.
    if(milestoneFor(key)){
      if(!item.credited&&!item.seen&&experienceStep(p,key)==='wait')return false;
    }else if(!accessible(p,key)&&cleared(p)<lessonGate(key))return false;
    if(item.seen===true)item.credited=true;
    delete item.seen;
    if(item.later&&!item.resumeGate)postpone(p,item);
    seen.add(key);
    return true;
  });
}

// A lesson can be discovered, deferred, experienced and paid independently.
// The campaign cursor stays where it was, including partial kill/draw progress.
const followUps={
  reports:[28,'전투 분석'],mount:[35,'탈것'],duet:[42,'동료 합격기'],setup:[48,'자동 편성'],craft:[115,'마혼 장비'],
  forms:[135,'각성 비교'],preview:[145,'무공 초월'],
  mirror:[155,'두목용 법보'],temper:[165,'진각성'],second:[175,'두 번째 절기'],
  reunion:[185,'새로운 기연']
};
const lessons=[
  ...byStage.map(key=>[key,unlocks[key].gate]),
  ...Object.entries(followUps).map(([key,[gate]])=>[key,gate])
].sort((a,b)=>a[1]-b[1]);
// Career and realm eligibility comes from the same tables as the character
// sheet. Stable IDs are independent of the gate.
const milestones=new Map();
for(const [i,[level,gate]] of exams.entries()){
  milestones.set('career'+(i+1),{kind:'career',rank:i+1,gate,level,id:301+i,title:i?'직업 승급':'첫 전직'});
}
for(let rank=1;rank<ranks.length;rank++)
  milestones.set('realm'+rank,{kind:'realm',rank,gate:ranks[rank],id:400+rank,title:'경지 돌파'});
export const milestoneFor=key=>milestones.get(key);
export const lessonGate=key=>milestoneFor(key)?.gate??unlocks[key]?.gate??followUps[key]?.[0];
export const lessonTitle=key=>milestoneFor(key)?.title??unlocks[key]?.name??followUps[key]?.[1];
const guidedTrips=['유람','험로','수라'];
const trip=(i,tip)=>[guidedTrips[i]+' 첫 전투','강호행 열기','강호 → 강호행 → '+guidedTrips[i],tip];
const fortune=['기연 이루기','초대장 열기','강호 → 기연록','도착한 초대장을 열고 인연을 맺어 보세요. 받은 효과는 기연록에 남아요.'];
const tours={
  reports:['무리별 피해 비교','전투 분석','무공 → 전투 분석','방금 싸운 관문에서 한 무리를 골라 보세요. 피해 기여도가 가장 높은 무공과 받은 피해를 확인할 수 있어요.'],
  duet:['합격기 시연','동료 만나기','장비 → 동료 → 합격기','동료의 합격기 탭을 눌러 함께 쓰는 무공을 확인하세요. 친밀도 Lv.5부터 동료에게 금빛 별이 뜨면 연우의 공격 무공에 맞춰 발동해요.'],
  forms:['집중·광역 비교','수련장으로','무공 → 수련장 → 각성 비교','항룡십팔장 하나로 보스전 피해를 확인하고 다수전을 눌러 비교하세요. 수련장에서만 무공을 빌려 쓰며 실제 편성과 비급은 그대로예요.'],
  setup:['전투별 편성 지정','자동 편성','무공 → 자동 편성','기본 사냥이나 관문 보스 옆에서 사용할 편성 번호를 고르고 적용하세요. 기본으로 되돌리면 현재 편성을 따라가요.'],
  preview:['초월 무공 시연','무공 열기','무공 → 초월 미리보기','무공 정보에서 초월 미리보기를 눌러 원래 기술과 비교하세요. 시연에는 각성석과 소환석이 들지 않아요.'],
  mount:['탈것 타기','탈것 고르기','장비 → 탈것','마음에 드는 탈것을 골라 탑승을 적용하세요. 언제든 다시 걸을 수 있어요.'],
  rivals:['첫 비무와 절기','비무첩 열기','강호 → 비무첩','첫 고수를 이기고 전수받은 절기를 장착하세요. 무공 여덟 칸을 그대로 쓰면서 절기 한 칸이 더 생겨요.'],
  fortunes:fortune,
  awakening:['절맥 각성','강화하러 가기','무공 → 탄지신통','탄지신통을 Lv.5로 올리세요. 단독 시전할 때 빠르게 두 발을 쏜 뒤 굵은 결정타를 날려요. 조합 중에도 단독 시연을 볼 수 있어요.'],
  hunt:['잔당 추적전 도전','추적전 열기','강호 → 잔당 추적전','표적의 약점을 확인하고 한 번 싸워 보세요. 승리하면 마혼석을 얻어 장비 세트에서 원하는 부위를 만들 수 있어요.'],
  endless:['연무대 기록 세우기','연무대 열기','강호 → 무한 연무대','적을 쓰러뜨리고 기록을 남겨 보세요. 언제든 전투를 끝내 기록을 저장할 수 있어요. 주간전은 처치 기록에 따라 보상을 줘요.'],
  stroll:trip(0,'무공을 빌려 첫 전투에 도전하세요. 한 판은 전투 5회와 정비 2회예요. 이 지령은 첫 전투만 마치면 돼요.'),
  craft:['마혼 장비 제작','세트 고르기','장비 → 세트 → 제작','원하는 세트와 부위를 고르세요. 마혼석 1개로 만든 장비는 가방에 들어가요. 장착 여부는 직접 정해요.'],
  relay:['십대고수 연전','연전 열기','강호 → 십대고수 연전','첫 두목과 겨뤄 보세요. 파훼 후 마무리 일격으로 완벽 격파하면 잃은 체력을 일부 회복해요.'],
  pass:trip(1,'유람보다 강한 적과 겨뤄 보세요. 체력이 다음 전투로 이어져요. 갈림길에서 회복과 무공 중 하나를 골라요.'),
  asura:trip(2,'빌릴 무공을 골라 수라 첫 전투에 도전하세요. 유람의 네 배 보상이 걸려 있어요.'),
  mirror:['파마경 장착','법보 고르기','장비 → 법보','두목에게 더 큰 피해를 주는 파마경을 장착해 보세요. 여러 적을 상대할 땐 풍뢰인이 유리해요.'],
  temper:['탄지신통 진각성','진각성 보기','무공 → 탄지신통','각성석 3개로 절맥의 위력을 한 단계 더 올려요. 무공 정보에서 진각성을 눌러 보세요.'],
  second:['새 절기 전수','비무첩 열기','강호 → 비무첩','두 번째 고수를 이기고 새 절기를 전수받으세요. 절기 칸에서 두 기술의 시연을 비교할 수 있어요.'],
  reunion:['두 번째 기연',...fortune.slice(1)]
};
for(const [key,{kind,rank}] of milestones){
  tours[key]=kind==='realm'?
    [titles[rank]+' 돌파','돌파하러 가기','캐릭터 → 돌파',titles[rank-1]+'에서 '+titles[rank]+'로 경지를 높이세요. 모든 직업의 공격력과 체력이 각각 4% 더 올라요.'+
      (rank===1?' 돌파 옵션 5줄도 열려요.':rank===2?' 더 높은 수치의 옵션을 뽑을 수 있어요.':'')]:
    [rank===1?'첫 전직':rank+'단 승급',rank===1?'직업 고르기':'시험 준비','캐릭터 → 전직',rank===1?
      '검객, 권사, 도사 중 원하는 직업을 고르세요. 그 사부 한 명을 이기면 바로 전직해요.':
      '사부와 일대일로 겨뤄 '+rank+'단에 오르세요. 한 직업만 통과하면 지령이 완료돼요.'];
}
export const tourFor=key=>tours[key];
// Practice uses a private copy. Offer the hall's dragon to players who
// have not yet collected any of the high-tier arts.
export const previewArt=p=>Object.keys(ascents).map(Number).find(id=>p.owned[id])??4;
export const reportIndex=p=>p.battleLog.findIndex(r=>r.route==='gate'&&r.phases.length>1);
export function awakeningLesson(p){
  let id=26;
  while(!requirements(p,id).trained)id=requirements(p,id).prior;
  return id;
}
function enqueue(a,key){
  if(a.chapterOrders?.some(item=>item.key===key))return false;
  (a.chapterOrders??=[]).push({key});
  return true;
}
export function queueGrowth(p,trigger){
  const a=p.activities,career=highestRank(p)+1,realm=p.rank+1;
  // Only the next actionable step. A victory may unlock another step
  // before its own receipt is claimed, so keep both entries in that case.
  if(trigger==='level'&&p.level!==exams[career-1]?.[0])return false;
  const ascend=trigger!=='level'&&cleared(p)>=ranks[realm]&&enqueue(a,'realm'+realm);
  const exam=career<=exams.length&&examPath(p,career)>0&&enqueue(a,'career'+career);
  return ascend||exam;
}
function catchUp(p,restoring=false){
  const a=p.activities,step=cleared(p);
  let added=false;
  for(const [key,gate] of lessons){
    if(gate>step)break;
    // New lessons may sit before a veteran's original high-water mark.
    if(!restoring&&gate<=(a.lastTour||0))continue;
    // A returning player who has already tried it owes no second visit.
    if(!((restoring||inherited(p,key))&&finished(p,key)))added=enqueue(a,key)||added;
    a.lastTour=Math.max(a.lastTour||0,gate);
  }
  return queueGrowth(p)||added;
}
export function restoreLessons(p){
  // Run only after ranks, equipment, dungeon records and weekly trips have
  // been hydrated. A paid rank can never become a new quest on reload.
  catchUp(p,true);
}
export function queueUnlock(p,stage){
  if(stage<1||stage>100||(p.round-1)*100+stage!==cleared(p))return false;
  return catchUp(p);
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
  const milestone=milestoneFor(key);
  if(milestone)return (milestone.kind==='career'?highestRank(p):p.rank)>=milestone.rank;
  if(p.activities.experienced?.[key])return true;
  switch(key){
    case 'preview':return p.transcended?.length>0;
    case 'setup':return Object.values(p.routes).some(i=>usable(p,i));
    case 'mount':return p.ride!==4;
    case 'rivals':return p.rivalWins>0&&p.signature!=null;
    case 'second':return p.rivalWins>=2;
    case 'fortunes':case 'reunion':return p.encounters.done.length>=(key==='fortunes'?1:2);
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
  const milestone=milestoneFor(key);
  if(milestone)return (milestone.kind==='career'?examPath(p,milestone.rank)>0:
    p.rank+1===milestone.rank&&cleared(p)>=milestone.gate)?'play':'wait';
  if(key==='duet'&&!p.activities.learned?.companion&&!p.friend)return 'wait';
  if(key==='reports'&&reportIndex(p)<0)return 'wait';
  if(key==='setup'&&!p.decks.some((_,i)=>usable(p,i)))return 'wait';
  if(key==='preview'&&p.round<2)return 'wait';
  if(key==='fortunes'||key==='reunion'){
    if(key==='reunion'&&!finished(p,'fortunes'))return 'wait';
    if(!p.encounters.found.some(id=>!p.encounters.done.includes(id)))return 'wait';
  }
  if(key==='rivals'&&p.rivalWins)return 'equip';
  if(key==='second'&&!finished(p,'rivals'))return 'wait';
  if(key==='awakening'){
    if(!p.owned[26])return requirements(p,awakeningLesson(p)).ready?'learn':'wait';
    if(bookProgress(p,26).left>p.insight){
      // The first clear is keyless. Resume a shortfall after a refill or a
      // new manual, without asking the player to watch an ad or buy a draw.
      if(p.activities.archives[artGrade(26)]&&!p.activities.keys.archive)return 'wait';
      return 'archive';
    }
  }
  if(key==='temper'&&(!finished(p,'awakening')||p.cinders<3))return 'wait';
  if(key==='craft'&&!p.bounty.souls)return 'wait';
  const mode=journeyModes.indexOf(key);
  if(mode>=0){
    if(mode&&!finished(p,journeyModes[mode-1]))return 'wait';
    if(p.journey.run&&p.journey.run.mode!==mode)return 'resume';
  }
  return 'play';
}
export function experienceName(key,step,p){
  if(step==='equip')return '절기 장착';
  if(step==='archive')return '탄지신통 비급';
  if(step==='learn')return books[p?awakeningLesson(p):26].name+' 습득';
  if(step==='resume')return '여정 이어가기';
  return tours[key][0];
}
export const lessonPhase=(p,item)=>item.credited?'done':experienceStep(p,item.key);
// Give the next regular order room after a postponement. A late exam can
// also resume through levelling when the player is stuck at the same gate.
function postpone(p,item,remaining=0){
  item.later=true;item.active=false;
  const milestone=milestoneFor(item.key);
  // A narrow miss can be retried soon. A badly underpowered challenger
  // should get a meaningful stretch of progression before another prompt.
  const gap=milestone?.kind==='career'&&remaining>0?Math.ceil(milestone.rank*(.6+remaining*3)):0;
  item.resumeGate=cleared(p)+Math.max(milestone?3:5,gap);
  item.resumeLevel=p.level+Math.max(3,2*gap);
}
const postponed=(p,item)=>item.later&&cleared(p)<item.resumeGate&&p.level<item.resumeLevel;
export function chapterOrder(p){
  const a=p.activities,list=a.chapterOrders;
  if(!list?.length)return null;
  let choice,priority=0;
  for(const tour of list){
    const key=tour.key;
    const step=lessonPhase(p,tour),growth=milestoneFor(key);
    const ready=step==='done';
    if(!ready&&(postponed(p,tour)||step==='wait'||(!growth&&!tour.active&&cleared(p)<(a.nextTourAt||0))))continue;
    const weight=ready?4:tour.active?3:growth?2:1;
    if(weight<=priority)continue;
    priority=weight;
    choice={event:'unlock',unlock:key,n:-(growth?.id??lessonGate(key)),goal:1,count:Number(ready),phase:step,
      ...(growth?{growth:growth.kind,rank:growth.rank}:{}),
      name:experienceName(key,step,p),route:'unlock',stones:100,gold:0,xp:0,lesson:true};
    if(ready)break;
  }
  return choice??null;
}
export function setTour(p,key,active,save,remaining=0){
  const list=p.activities.chapterOrders;
  const entry=list?.find(q=>q.key===key);
  if(!entry||lessonPhase(p,entry)==='done'||active&&experienceStep(p,key)==='wait')return false;
  const activities=structuredClone(p.activities),entries=activities.chapterOrders;
  const item=entries.splice(entries.findIndex(q=>q.key===key),1)[0];
  if(active){
    delete item.later;delete item.resumeGate;delete item.resumeLevel;
    item.active=true;
    entries.unshift(item);
  }else{
    postpone(p,item,remaining);entries.push(item);
    if(!milestoneFor(key))activities.nextTourAt=cleared(p)+1;
  }
  if(!save({...p,activities}))return false;
  p.activities=activities;
  return true;
}
export function finishTour(p,key){
  const a=p.activities;
  const i=a.chapterOrders.findIndex(q=>q.key===key);
  if(i<0)return;
  const [entry]=a.chapterOrders.splice(i,1);
  if(milestoneFor(key))queueGrowth(p);
  else {
    if(!entry.credited)recordExperience(p,key);
    a.nextTourAt=cleared(p)+2;
  }
}
