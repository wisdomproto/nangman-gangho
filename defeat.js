import {remaining} from './challenge.js';
import {books,activeDeck,rankedArts,studyOrder,requirements,nextLesson,forgeIndex,forgeNames,powerNames,trainingMax} from './codex.js';
import {characterAlerts,fee,forgeAlerts,forgeOdds,forgeFee,growthState,spare,recommended} from './progress.js';
import {gearFor} from './gear-plans.js';
import {towerArt,towerFormation} from './tower-loadout.js';
import {stats,attackRate,trainingLimit} from './battle-stats.js';
import {readyXPQuest,mainJob} from './economy.js';

const titles={archive:'장경각 돌파 실패',gold:'방어 실패',xp:'대련 패배',chase:'추격 실패',mine:'채굴 실패',gate:'도전 실패'};
const percent=e=>Math.ceil(Math.min(1,Math.max(0,e.hp/e.max))*100);

// Read the finished fight before the next begin() resets kills, arena and clock.
export function lossReport(g){
  const {trial,arena,boss,lane,reason,kills,total,info}=g;
  const {map,stage,act}=info,kind=trial?.manual!=null?'archive':trial?.kind??'gate';
  const heading=trial?trial.name+' · '+trial.level+'층':(map+1)+'-'+stage+' · '+act.name;
  const elapsed=(lane.span-remaining(g)).toFixed(1);
  const title=kind==='citadel'?'철패진 돌파 실패':!trial&&g.elite?(stage===5?'중간 보스전 실패':'보스전 실패'):titles[kind];
  const label=kind==='mine'?'광맥 채굴':kind==='gold'||kind==='chase'?'도적 처치':'적 처치';
  let record;
  switch(kind){
    case 'citadel':record=arena.wave+'진 · 파진 '+arena.counters+'회';break;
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
  const tower=kind==='xp'&&[17,18,19].includes(trial.level)?trial.level:0;
  if(tower){
    const order=mainJob(g.p);
    const prep=order.towerFloor===tower&&order.event!=='xp'&&order.count<order.goal;
    const missed=arena.missed||0;
    const advice=tower===17?'‘곧!’에 준비, ‘지금!’에 한 번 눌러요. '+(missed?'반격을 놓칠 때마다 고수의 체력이 5% 회복돼요.':'금빛을 지나쳤다면 돌아올 때 눌러요.'):missed?'반격을 '+missed+'번 놓쳤어요. 한 번 놓칠 때마다 고수가 체력을 5% 회복해요.':
      arena.perfect&&arena.perfect===arena.counters?'반격이 모두 완벽했어요. 금빛 반격 직후 무공을 집중하세요.':
      '‘곧!’에 준비하고 ‘지금!’에 눌러요. 지나쳤다면 돌아올 때 한 번만 누르세요.';
    const tip=prep?(order.towerSwap||order.event==='towerWeapon'?'편성을 바꾸고 다시 도전해요':'조금 더 성장하고 다시 도전해요'):
      meter.fill<=5?'아깝게 놓쳤어요. 한 번 더 도전해요!':
      reason==='체력 소진'?'체력을 높여 대련을 끝까지 버텨요':'금빛 반격 후 2.25초간 피해 +135%';
    return {heading,kind,map,title,reason,elapsed,meter,record,boss:!!boss,tower,tip,advice};
  }
  const tip=kind==='xp'&&trial.level>=18
    ?'‘곧!’에 준비하고 ‘지금!’에 한 번 눌러요. 금빛 반격은 2.25초간 피해 +135%! 놓치면 고수가 체력 5%를 회복해요.'
    :trial?.help;
  return {heading,kind,map,title,reason,elapsed,meter,record,boss:!!boss,tip,
    ...(kind==='citadel'?{formation:trial.level}:{}),
    ...(kind==='gate'&&g.p?.round===1&&g.p.step<20?{intro:true}:{})};
}

// Compare one paid step on the actual loadout. A weapon change can leave the
// equipped family many levels behind, and crit / resistance may already cap.
function growthChoices(p,hurt,smith,character,gear,level){
  const wear=gearFor(p,p.preset);
  const profile=wear===p.wear?p:{...p,wear};
  const value=hurt?s=>s.max/s.resist:attackRate;
  const current=value(stats(profile));
  const gain=(field,i)=>{
    const next=p[field].slice();next[i]++;
    return value(stats({...profile,[field]:next}))/current-1;
  };
  const canTrain=(character[0]==='char'&&!level)||character[0].startsWith('dungeons:')||character[0]==='questXP';
  if(canTrain){
    const drill=(hurt?[1,4]:[0,2,3])
      .filter(i=>p.training[i]<trainingLimit(p,i)&&p.coins>=fee(p,i))
      .map(i=>({i,benefit:gain('training',i)/fee(p,i)}))
      .filter(d=>d.benefit>0).sort((a,b)=>b.benefit-a.benefit)[0];
    if(drill){
      const i=drill.i;
      character=['drill:'+i,powerNames[i]+' 수련 · '+fee(p,i).toLocaleString('ko-KR')+'냥','character'];
    }
  }
  const forge=(hurt?[1]:[forgeIndex(0,wear[0]),2,3])
    .filter(i=>smith.available[i])
    .map(i=>({i,expected:gain('forge',i)*forgeOdds(p,i)/100}))
    .sort((a,b)=>b.expected/forgeFee(p,b.i)-a.expected/forgeFee(p,a.i))[0];
  if(forge){
    const i=forge.i;
    gear=['temper:'+i,forgeNames[i]+' 강화 · 강화석 '+forgeFee(p,i)+'개','gear'];
  }
  // A breakthrough costs nothing. Surface a neglected slot before a trip
  // to a dungeon or a small stat upgrade, without buying anything for them.
  const first=smith.ready||forge&&canTrain&&(forge.expected>=.01||!character[0].startsWith('drill:'));
  return first?[gear,character]:[character,gear];
}

// No global popularity data. Offer three actions using only this save.
export function lossChoices(p,report,selected=p.preset){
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
    report.kind==='gate'&&p.round===1&&p.step===99&&p.training[slot]>=trainingMax[slot]?['points','성장 포인트 배분 확인']:
    report.kind==='gold'||p.training[slot]>=trainingMax[slot]?['dungeons:xp','연무탑에서 경험치 얻기','world']:
    ['dungeons:gold','황금전에서 수련비 모으기','world'];
  const gear=smith.ready?['forge','장비 강화 단계 돌파하기']:
    recommended(p).some((n,s)=>n!==p.wear[s])?['gear','가방의 상위 등급 장비 확인']:
    smith.available[key]?[hurt?'armor':'forge',hurt?'방어구 강화하기':'무기 강화하기']:
    report.kind!=='mine'&&p.forge[key]<smith.cap?['dungeons:mine','천철광산에서 강화석 얻기','world']:
    ['gear','장비와 세트 효과 확인'];
  const prep=(report.kind==='gate'||report.kind==='xp')&&mainJob(p);
  if(report.tower){
    if(prep?.dailyReminder)return [['coach','오늘 강호패 · '+prep.name,'world']];
    if(prep?.towerFloor!==report.tower||prep.event==='xp'){
      const paths=growthChoices(p,hurt,smith,character,gear,level);
      // Optional only. Never move a saved slot on loss, or open a different
      // preset from the one the player would be editing.
      const id=!hurt&&towerArt(p,report.tower);
      if((id===26||id===30)&&selected===p.preset){
        const {preset,replace}=towerFormation(p);
        if(preset===selected&&replace>=0){
          paths.unshift(['duel:'+id+':'+replace,books[id].name+' · '+(replace+1)+'번 칸 추천',books[id].icon]);
        }
      }
      return paths;
    }
    if(prep.count>=prep.goal)return [];
    const icon=prep.towerSwap?'book':prep.event==='towerWeapon'?'gear':'character';
    const goal=prep.event==='train'?' Lv.'+prep.goal:prep.event==='points'?' +'+(prep.goal-prep.count):'';
    return [['coach',report.tower+'층 준비 · '+prep.name+goal,icon]];
  }
  if(report.kind==='xp'&&prep?.towerFloor&&prep.event!=='xp'&&prep.count<prep.goal){
    const icon=prep.towerSwap?'book':prep.event==='towerWeapon'?'gear':'character';
    return [['coach',prep.towerFloor+'층 준비 · '+prep.name,icon],character,gear];
  }
  if(prep?.dailyReminder)return [['coach','오늘 강호패 · '+prep.name,'world'],character,gear];
  if(report.kind==='gate'&&(prep?.coach||prep?.practice)&&prep.count<prep.goal){
    const icon=prep.route==='dungeons'?'world':prep.art!=null||prep.event==='bossPair'?'book':
      ['char','career','realm'].includes(prep.route)?'character':'gear';
    if(prep.retryGate){
      const label=prep.event==='draw'?'장비 '+(prep.goal-prep.count)+'회 소환':
        prep.event==='forge'?prep.name:prep.name+' Lv.'+prep.goal;
      return [['coach',label,icon],prep.route==='char'?art:character,prep.event==='forge'?art:gear];
    }
    const direct=['coach',prep.finalBoss&&prep.event==='train'?prep.name+' Lv.'+prep.goal:'돌파 준비 · '+prep.name,icon];
    if(prep.route==='char'&&!level)return [direct,art,gear];
    return [direct,[character[0],character[1],character[2]??'character'],prep.event==='forge'||prep.event==='bossSet'?art:gear];
  }
  if(report.kind==='gate'&&p.round>1){
    const [first,second]=growthChoices(p,hurt,smith,character,gear,level);
    return [first,art,second];
  }
  return [character,art,gear];
}

export function defeatBody(report,skin,choices){
  const {kind,title,reason,elapsed,record,meter,boss,tip}=report;
  const gate=kind==='gate',back=gate?'field':'dungeons:'+kind,retry=gate?'challenge':report.formation?'citadel:'+report.formation:'trial:'+kind;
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
    <div class="lossRecord">${record}<span>${report.intro?'바로 재도전 가능':gate||kind==='citadel'?'강호패 소모 없음':'열쇠 소모 없음'}</span></div>
  </div>
  ${report.tower?`<div class="lossHelp towerAdvice"><strong>${tip}</strong>${report.advice}</div>`:
    tip?`<p class="lossHelp">${tip}</p>`:''}
  ${links?`<div class="lossChoices" aria-label="다음 도전 준비">${links}</div>`:''}
  <div class="foot lossActions">
    <button class="go secondary" data-do="${back}">${gate?'기본 전장':'던전으로'}</button>
    <button class="go green" data-do="${retry}">${report.formation?report.formation+'층 재도전':report.tower?report.tower+'층 재도전':gate?'다시 도전':'도전'}</button>
  </div>`;
}
