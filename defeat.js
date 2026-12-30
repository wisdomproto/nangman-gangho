import {remaining} from './challenge.js';
import {books,activeDeck,rankedArts,studyOrder,requirements,nextLesson,forgeIndex,trainingMax} from './codex.js';
import {characterAlerts,fee,forgeAlerts,growthState,spare,recommended} from './progress.js';
import {readyXPQuest,mainJob} from './economy.js';

const titles={archive:'장경각 돌파 실패',gold:'방어 실패',xp:'대련 패배',chase:'추격 실패',mine:'채굴 실패',gate:'도전 실패'};
const percent=e=>Math.ceil(Math.min(1,Math.max(0,e.hp/e.max))*100);

// Read the finished fight before the next begin() resets kills, arena and clock.
export function lossReport(g){
  const {trial,arena,boss,lane,reason,kills,total,info}=g;
  const {map,stage,act}=info,kind=trial?.manual!=null?'archive':trial?.kind??'gate';
  const heading=trial?trial.name+' · '+trial.level+'층':(map+1)+'-'+stage+' · '+act.name;
  const elapsed=(lane.span-remaining(g)).toFixed(1);
  const title=!trial&&g.elite?(stage===5?'중간 보스전 실패':'보스전 실패'):titles[kind];
  const label=kind==='mine'?'광맥 채굴':kind==='gold'||kind==='chase'?'도적 처치':'적 처치';
  let record;
  switch(kind){
    case 'gold':record='금고 내구도 '+percent(arena.vault)+'%';break;
    case 'archive':record='봉인 해제 '+arena.counters+' / '+trial.groups.length+'회';break;
    case 'xp':record='받아치기 '+arena.counters+'회 · 완벽 '+(arena.perfect||0)+'회';break;
    case 'chase':record='포박 '+arena.counters+'회';break;
    case 'mine':record='낙석 격파 '+arena.counters+'회';break;
    default:record=boss?'부하 '+kills+'명 처치':(lane.group+1)+' / '+lane.groups.length+'차 공세';
  }
  // A boss who hasn't entered yet doesn't have an HP bar.
  const meter=boss?{label:g.name+' 남은 체력',value:percent(boss)+'%',fill:percent(boss)}
    :{label,value:kills+' / '+total+(kind==='mine'?'개':'명'),fill:100*kills/total};
  const tip=kind==='xp'&&trial.level>=18
    ?'‘곧!’에 준비하고 ‘지금!’에 한 번 눌러요. 금빛 반격은 2.25초간 피해 +135%! 놓치면 고수가 체력 5%를 회복해요.'
    :trial?.help;
  return {heading,kind,map,title,reason,elapsed,meter,record,boss:!!boss,tip};
}

// No global popularity data. Offer three actions using only this save.
export function lossChoices(p,report){
  const hurt=report.reason==='체력 소진',slot=Number(hurt);
  const {level,tabs}=characterAlerts(p),smith=forgeAlerts(p);
  const key=forgeIndex(slot,p.wear[slot]);
  const active=activeDeck(p),owned=rankedArts(p);
  const usable=id=>p.owned[id]||requirements(p,id).ready;
  const candidates=hurt?[8,9,3,5]:report.kind==='chase'?[11,10,7]:report.boss?[4,1,2,6]:[3,1,0];
  const id=candidates.find(i=>!active.includes(i)&&usable(i))??
    owned.find(i=>active.includes(i)&&requirements(p,i).ready)??nextLesson(p)??owned.find(i=>!active.includes(i))??
    studyOrder.find(i=>!p.owned[i]);
  const action=!p.owned[id]?(requirements(p,id).ready?' 배우기':' 습득 조건 보기'):active.includes(id)?' 강화하기':' 편성하기';
  const art=['manual:'+id,books[id].name+action,books[id].icon];
  const character=level?['char','캐릭터 레벨 올리기']:
    tabs[2]?['rank','경지 돌파하기']:
    growthState(p).ready?['points','성장 단계 승급하기']:
    spare(p)>0?['points','남은 성장 포인트 '+spare(p)+'점 투자']:
    readyXPQuest(p)?['questXP','임무 경험치 받기']:
    p.training[slot]<trainingMax[slot]&&p.coins>=fee(p,slot)?['char',hurt?'체력 수련하기':'공격력 수련하기']:
    report.kind==='gold'||p.training[slot]>=trainingMax[slot]?['dungeons:xp','연무탑에서 경험치 얻기','world']:
    ['dungeons:gold','황금전에서 수련비 모으기','world'];
  const gear=smith.ready?['forge','장비 강화 단계 돌파하기']:
    recommended(p).some((n,s)=>n!==p.wear[s])?['gear','가방의 상위 등급 장비 확인']:
    smith.available[key]?[hurt?'armor':'forge',hurt?'방어구 강화하기':'무기 강화하기']:
    report.kind!=='mine'&&p.forge[key]<smith.cap?['dungeons:mine','천철광산에서 강화석 얻기','world']:
    ['gear','장비와 세트 효과 확인'];
  const prep=(report.kind==='gate'||report.kind==='xp')&&mainJob(p);
  if(prep?.dailyReminder)return [['coach','오늘 강호패 · '+prep.name,'world'],character,gear];
  if(report.kind==='gate'&&(prep?.coach||prep?.practice)&&prep.count<prep.goal){
    const icon=prep.route==='dungeons'?'world':prep.art!=null?'book':
      ['char','career','realm'].includes(prep.route)?'character':'gear';
    const direct=['coach','돌파 준비 · '+prep.name,icon];
    if(prep.route==='char'&&!level)return [direct,art,gear];
    return [direct,[character[0],character[1],character[2]??'character'],prep.event==='forge'?art:gear];
  }
  return [character,art,gear];
}

export function defeatBody(report,skin,choices){
  const {kind,title,reason,elapsed,record,meter,boss,tip}=report;
  const gate=kind==='gate',back=gate?'field':'dungeons:'+kind,retry=gate?'challenge':'trial:'+kind;
  const petals=Array.from({length:12},(_,i)=>'<i style="--i:'+i+';left:'+((i*37+4)%98)+'%;top:'+((i*53+2)%87)+'%"></i>').join('');
  const links=choices.map(([route,label,icon],i)=>{
    const img=typeof icon==='number'?'glyph g'+icon:'navIcon lossIcon-'+(icon??(i?'gear':'character'));
    return `<button data-do="prepare:${route}" style="--row:${i}"><i class="${img}" aria-hidden="true"></i>${label}<span aria-hidden="true">›</span></button>`;
  }).join('');
  return `<div class="lossScene" style="--costume:${skin*50}%">
    <div class="lossLeaves" aria-hidden="true">${petals}</div>
    <div class="lossHero" aria-hidden="true"></div>
    <strong>${title}</strong>
    <div class="lossCause"><span>${reason}</span>${elapsed}초</div>
  </div>
  <div class="lossReport">
    <div><span>${meter.label}</span><b>${meter.value}</b></div>
    <div class="lossBar${boss?' hp':''}"><i style="width:${meter.fill}%"></i></div>
    <div class="lossRecord">${record}${gate?'':'<span>열쇠 소모 없음</span>'}</div>
  </div>
  ${tip?`<p class="lossHelp">${tip}</p>`:''}
  <div class="lossChoices" aria-label="다음 도전 준비">${links}</div>
  <div class="foot lossActions">
    <button class="go secondary" data-do="${back}">${gate?'기본 전장':'던전으로'}</button>
    <button class="go green" data-do="${retry}">${gate?'다시 도전':'도전'}</button>
  </div>`;
}
