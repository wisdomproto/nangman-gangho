import {presetFor} from './tactics.js';
import {chargeCost,clock,waveOf,waveSize,startingPacks,packSize} from './endless.js';
import {rageCost,rageSpan,ascendSpan,eliteInterval} from './endless-powers.js';
import {prizes,honors,seasonFor,conditionFor,canClaim} from './endless-season.js';

const count=n=>n.toLocaleString('ko-KR');
const tabs=[['normal','일반전'],['weekly','주간 도전'],['titles','칭호']];
export const validTab=tab=>tabs.some(([id])=>tab===id);
function titleList(s){
  return `<div class="arenaTitles">
    ${honors.map(({goal,name,color},i)=>{
      const unlocked=s.high>=goal,on=s.title===i;
      return `<button data-do="honor:${i}" style="--tint:${color}" aria-pressed="${on}" ${unlocked?'':'disabled'}>
        <span>✦ ${name}</span><small>${count(goal)}명 처치</small><b>${on?'착용 중':unlocked?'착용':'잠김'}</b>
      </button>`;
    }).join('')}
    <p>일반전과 주간 도전 중 가장 높은 기록이 적용돼요.<br>착용한 칭호는 협객의 머리 위에 표시돼요.</p>
  </div>`;
}
function weeklyCard(s,message){
  const rule=conditionFor(s.week);
  return `<div class="nightRule"><strong>${rule.name}</strong>${rule.rule}</div>
    <div class="arenaGifts">${prizes.map(({goal,stones},i)=>{
      const ready=canClaim(s,i),done=s.claimed.includes(i);
      return `<button data-do="arenaGift:${i}" ${ready?'class="notify"':'disabled'} ${done?'class="taken"':''}>
        ${count(goal)}명<i class="crystal" aria-label="소환석"></i><b>${count(stones)}</b>
        <span>${ready?'받기':done?'✓ 수령':'미달성'}</span>
      </button>`;
    }).join('')}</div>
    <p role="status" class="arenaNote${message?' gained':''}">${message||'매주 월요일 0시 · 전투 조건과 보상 초기화'}</p>`;
}
function rules(){
  return `<div class="standRules">
    <i class="glyph g17"></i><div><b>폭풍진</b> ${chargeCost}명 처치할 때마다 광역 공격</div>
    <i class="glyph g50"></i><div><b>폭주</b> ${rageCost}연참 시 ${rageSpan}초간 재사용 시간 −70%</div>
    <i class="glyph g30"></i><div><b>초월</b> ${count(eliteInterval)}명마다 난입하는 정예를 쓰러뜨리면 ${ascendSpan}초간 무공에 검기가 더해져요.</div>
  </div>
  <p>${waveSize}명마다 체력을 12% 회복하고 적이 강해져요.</p>`;
}
function results(run,best,ready){
  const change=run.expired?'주간 도전 기간 종료':run.record&&run.previous?'최고 기록 +'+count(run.kills-run.previous.kills)+'명':
    (run.weekly?'이번 주 최고 ':'개인 최고 ')+count(best?.kills??0)+'명';
  return `<div class="arenaTotals">폭풍진 ${run.bursts}회 · 폭주 ${run.rages}회 · 정예 ${run.defeated}명 격파</div>
    <p>편성 ${run.preset+1} · ${change}</p>
    ${run.unlocked.length?`<button class="arenaAward" data-do="arenaTab:titles">✦ 새 칭호 · ${run.unlocked.map(t=>t.name).join(' · ')} ›</button>`:''}
    ${run.weekly&&ready?`<button class="arenaAward notify" data-do="arenaTab:weekly">주간 보상 받기 ›</button>`:''}`;
}

export function scoreCard(p,run,tab='normal',s=seasonFor(p),message=''){
  const weekly=tab==='weekly',titles=tab==='titles',ready=prizes.some((_,i)=>canClaim(s,i));
  const best=weekly?s.best:p.endlessBest,score=run||best;
  const tag=run?(run.record?'신기록!':'이번 기록'):titles?'역대 최고 기록':weekly?'이번 주 최고 기록':'개인 최고 기록';
  const kills=titles?s.high:score?.kills;
  return `<div class="endlessBoard ${run?'result':tab}">
    ${run?'':`<div class="arenaTabs">${tabs.map(([id,name])=>`<button data-do="arenaTab:${id}" aria-pressed="${id===tab}" class="${id==='weekly'&&ready?'notify':''}">${name}</button>`).join('')}</div>`}
    <div class="moonStand">
      <canvas width="900" height="512" aria-hidden="true"></canvas>
      ${run||titles?'':`<button data-strategy="setup">편성 ${presetFor(p,'endless')+1} ›</button>`}
      <div><b>${tag}</b><strong>${kills!=null?count(kills)+'<small>명 처치</small>':titles?'0명':'첫 도전'}</strong></div>
    </div>
    ${run||tab==='normal'?`<div class="standStats">
      <div>${score?'도달 공세':'첫 공세'}<b>${score?waveOf(score.kills)+'차':startingPacks*packSize+'명'}</b></div>
      <div>순간 격파<b>${score?count(score.peak)+'명':'—'}</b></div>
      <div>생존 시간<b>${score?clock(score.time):'—'}</b></div>
    </div>`:''}
    ${run?results(run,best,ready):titles?titleList(s):weekly?weeklyCard(s,message):rules()}
  </div>`;
}

export function endlessHud(g,$,write){
  const s=g.endless,t=g.time,weekly=s.week!=null;
  const season=g.p.endlessSeason;
  const best=(weekly?(s.week===season.week?season.best:null):g.p.endlessBest)?.kills||0;
  const raging=s.raging>t,ascended=s.ascended>t;
  const chain=t-g.chain<2.2?s.chain:0,goal=s.rule.chain||rageCost;
  const left=end=>(Math.ceil((end-t)*10)/10).toFixed(1)+'초';
  const tag=best&&g.kills>best?'신기록':clock(g.elapsed());
  write($('stage'),(weekly?'주간 · ':'')+s.wave+'차 공세  ·  '+tag);
  write($('location'),count(g.kills)+'명 처치');
  write($('seconds'),raging?'폭주  '+left(s.raging):'폭주  '+chain+' / '+goal);
  $('secondsBar').style.width=(raging?(s.raging-t)/(s.rule.rage||rageSpan):chain/goal)*100+'%';
  $('progress').style.width=(ascended?(s.ascended-t)/(s.rule.ascend||ascendSpan):s.charge/s.cost)*100+'%';
  write($('objective'),ascended?'초월검기  '+left(s.ascended):
    s.bursts&&s.ready-t>.40?'폭풍진 발동!':'폭풍진  '+s.charge+' / '+s.cost);
}
