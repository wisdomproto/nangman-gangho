import {experienceName,experienceStep,lessonPhase,lessonTitle,lessonGate,tourFor,journeyModes,milestoneFor,awakeningLesson,previewArt} from './chapter-unlocks.js';
import {examPath,examState,paths,ranks,titles} from './career.js';
import {artGrade,grades,books} from './codex.js';
import {bookProgress} from './masters.js';

function waitingFor(p,key){
  const exam=milestoneFor(key);
  if(exam?.kind==='career')return 'Lv.'+exam.level+' 이상'+(exam.rank>1?' · '+(exam.rank-1)+'단 시험 통과 후 안내':'');
  switch(key){
    case 'fortunes':case 'reunion':return '사냥 중 초대장이 도착하면 만날 수 있어요';
    case 'craft':return '잔당 추적전에서 마혼석 1개 획득';
    case 'duet':return '장비 → 동료에서 먼저 동행하세요';
    case 'reports':return '여러 무리와 싸운 관문 기록 필요';
    case 'setup':return '무공을 편성하면 시작';
    case 'preview':return '2회차부터 무공 시연 가능';
    case 'awakening':return p.owned[26]?'장경각 열쇠가 보충되거나 비급이 모이면 재개':books[awakeningLesson(p)].name+' 습득 조건 충족 후 안내';
    case 'temper':return '탄지신통 Lv.5와 각성석 3개 필요';
    case 'second':return '첫 비무 후 절기 장착';
    case 'pass':return '유람 첫 전투 후 안내';
    case 'asura':return '험로 첫 전투 후 안내';
    default:return '준비 중';
  }
}
export function tourList(p){
  const items=p.activities.chapterOrders??[];
  const rows=items.map(item=>{
    const {key}=item,phase=lessonPhase(p,item),done=phase==='done',wait=phase==='wait';
    const title=experienceName(key,phase,p),hint=wait?waitingFor(p,key):done?'전장에서 지령 보상 수령':tourFor(key)[2];
    return '<button data-do="tour:open:'+key+'" '+(done||wait?'disabled':'')+'><span>'+title+
      '<small>'+hint+'</small></span><b>'+(done?'완료':wait?'대기':'이어가기 ›')+'</b></button>';
  });
  return '<div class="tourList">'+rows.join('')+'</div>';
}
export function tourDetails(p,key){
  const phase=experienceStep(p,key);
  let [,label,path,copy]=tourFor(key),goal=experienceName(key,phase,p);
  const gate=lessonGate(key),index=(gate-1)%100;
  const milestone=milestoneFor(key);
  const location=[milestone?.level&&'Lv.'+milestone.level,gate&&(gate>100?'2회차 ':'')+(1+Math.floor(index/10))+'-'+(1+index%10)+' 돌파'].filter(Boolean).join(' · ');
  let note='';
  if(milestone?.kind==='realm'&&phase==='play'){
    const next=milestone.rank+1;
    note=ranks[next]?'다음 경지 · '+titles[next]+' ('+Math.ceil(ranks[next]/10)+'-'+(ranks[next]%10||10)+' 돌파)':'현경은 강호에서 가장 높은 경지예요.';
  }else if(key==='career1'&&phase==='play'){
    note='검객은 공격력, 권사는 치명타 확률, 도사는 무공 재사용 속도가 올라요. 다른 사부의 시험을 통과하면 직업을 바꿀 수 있어요.';
  }else if(milestone?.kind==='career'&&phase==='play'){
    const id=examPath(p,milestone.rank),s=examState(p,id,milestone.rank);
    note=paths[id][0]+' · '+s.school.mentor+'의 시험'+(s.common?' · 공격력과 체력 +'+s.common+'%':'');
    if(p.path&&p.path!==id)note+=' (현재 직업 유지)';
  }else if(key==='preview'&&phase==='play'){
    const id=previewArt(p);
    path='무공 → '+books[id].name+' → 초월 미리보기';
    if(!p.owned[id])note='아직 배우지 않은 '+books[id].name+'을 이번 시연에만 빌려요.';
  }else if(phase==='equip'){
    label='절기 고르기';path='무공 → 전수 절기';
    copy='고수에게 배운 절기를 고르고 아래의 절기 장착을 누르세요. 무공 편성과 별개로 전투 중 자동 발동해요.';
  }else if(phase==='resume'){
    label='여정 이어가기';
    copy='지금 진행 중인 여정의 체력과 임시 무공은 그대로예요. 이번 여정을 마친 뒤 '+lessonTitle(key).split(' · ').at(-1)+'에 도전하세요.';
  }else if(key==='awakening'){
    const {level,have,need}=bookProgress(p,26),missing=Math.max(0,15-p.owned[26]-p.pages[26]-p.insight);
    if(phase==='learn'){
      const art=books[awakeningLesson(p)].name;
      label='무공 열기';path='무공 → '+art;
      copy='먼저 표시된 무공을 습득하세요. 탄지신통을 Lv.5까지 강화하면 절맥으로 각성해요.';
    }
    else if(phase==='archive'){
      const grade=artGrade(26),cleared=p.activities.archives[grade];
      label='장경각 열기';path='강호 → 장경각 → '+grades[grade];
      copy=level===4?'탄지신통을 Lv.5로 올리면 절맥이 열려요. 비급 '+missing+'권을 더 모으세요.':
        '탄지신통 Lv.'+level+' → Lv.'+(level+1)+'에 비급 '+(need-have-p.insight)+'권, 각성까지 총 '+missing+'권이 더 필요해요.';
      note=cleared?'소탕 한 번에 비급 1권 · 열쇠 '+p.activities.keys.archive+'개 보유'+
        (!p.activities.keys.archive?' · 내일 보충돼요. 장비 10회 소환으로도 공용 비급 1권을 얻어요.':''):'첫 돌파로 비급 2권을 얻어요. 열쇠는 소탕할 때만 써요.';
    }else note='현재 Lv.'+level+' / 5 · 전용 '+have+'권 · 공용 '+p.insight+'권';
  }else if(journeyModes.includes(key)&&p.journey.run)label='여정 이어가기';
  const heading='<div class="newRoute route-'+key+'"><small>'+location+(milestone?'':' · '+lessonTitle(key))+'</small><strong>'+goal+'</strong></div>';
  const text='<div class="routeGuide"><b>'+path+'</b><p>'+copy+'</p>'+(note?'<p>'+note+'</p>':'')+
    '<p>미루면 관문 '+(milestone?'3':'5')+'개 돌파 또는 레벨 3 상승 후 다시 알려드려요. 강호 → 체험 지령에서 바로 이어갈 수도 있어요.</p></div>';
  const actions='<div class="foot"><button class="go secondary" data-do="tour:later:'+key+'">나중에</button>'+
    '<button class="go green" data-do="tour:go:'+key+'">'+label+' ›</button></div>';
  return heading+text+actions;
}
