import {presetFor} from './tactics.js';
import {chargeCost,clock,waveOf,waveSize,startingPacks,packSize} from './endless.js';

const count=n=>n.toLocaleString('ko-KR');
export function scoreCard(p,run){
  const best=p.endlessBest,score=run||best;
  const tag=run?(run.record?'신기록!':'이번 기록'):'개인 최고 기록';
  const caption=score?'도달 공세':'첫 공세';
  return `<div class="endlessBoard">
    <div class="moonStand">
      <canvas width="900" height="512" aria-hidden="true"></canvas>
      ${run?'':`<button data-strategy="setup">편성 ${presetFor(p,'endless')+1} ›</button>`}
      <div><b>${tag}</b><strong>${score?count(score.kills)+'<small>명 처치</small>':'첫 도전'}</strong></div>
    </div>
    <div class="standStats">
      <div>${caption}<b>${score?waveOf(score.kills)+'차':startingPacks*packSize+'명'}</b></div>
      <div>순간 격파<b>${score?count(score.peak)+'명':'—'}</b></div>
      <div>생존 시간<b>${score?clock(score.time):'—'}</b></div>
    </div>
    ${run?`<p>폭풍진 ${run.bursts}회 · 편성 ${run.preset+1} · ${run.record&&run.previous?'최고 기록 +'+count(run.kills-run.previous.kills)+'명':'개인 최고 '+count(best?.kills??0)+'명'}</p>`:
      `<div class="standRules">
        <i class="glyph g17"></i><div><b>${chargeCost}명 처치로 폭풍진 충전</b>
        사방의 적을 한꺼번에 날려 버려요.</div>
      </div>
      <p>${waveSize}명마다 체력을 12% 회복하고 적이 강해져요.</p>`}
  </div>`;
}

export function endlessHud(g,$,write){
  const s=g.endless,best=g.p.endlessBest?.kills||0;
  const record=best>0&&g.kills>best;
  const charge=Math.min(chargeCost,s.charge);
  write($('stage'),s.wave+'차 공세  ·  '+clock(g.elapsed()));
  write($('location'),count(g.kills)+'명 처치');
  const progress=g.kills%waveSize;
  write($('seconds'),record?'개인 최고 경신!':best?'최고 '+count(best)+'명':'다음 공세까지 '+(waveSize-progress)+'명');
  $('secondsBar').style.width=(best?Math.min(g.kills/best,1):progress/waveSize)*100+'%';
  $('progress').style.width=charge/chargeCost*100+'%';
  write($('objective'),s.bursts&&s.ready-g.time>.40?'폭풍진 발동!':'폭풍진  '+charge+' / '+chargeCost);
}
