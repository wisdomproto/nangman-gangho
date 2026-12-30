import {acts} from './codex.js';
import {loadArt,rider,shadow} from './actors.js';
import {chiefSprite} from './duel-art.js';
import {chiefColors} from './chiefs.js';
import {twinMantle} from './render.js';
import {patterns} from './chief-counter.js';
import {relayTitle,relayAura,relayCount,relaySeconds,attackPercent,healPercent,relayOpen,crowned,perfects,wearRelay} from './relay.js';

const time=ms=>ms?(ms/1000).toFixed(2)+'초':'—';
const infoFor=i=>`<b>${i+1}전　${acts[i].boss}</b><span>${patterns[i].hint}</span>`;
function portraits(marks,selected){
  return acts.map((a,i)=>{
    const perfect=marks[i],badge=perfect?'완벽':perfect===false?'격파':'';
    return `<button class="relayFace ${perfect?'gold':badge?'done':''}" data-do="relay:info${i}" style="--ink:${chiefColors[i]}"
      aria-label="${i+1}전 ${a.boss} ${badge}" aria-pressed="${i===selected}">
      <canvas width="180" height="166" aria-hidden="true"></canvas>
      <i>${i+1}</i>${badge?`<span>${badge}</span>`:''}
    </button>`;
  }).join('');
}
function paintBoard(content,p){
  const scene=content.querySelector('.relayScene'),c=scene.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last=-100;
  function animate(now){
    if(!scene.isConnected||!scene.getClientRects().length)return;
    if(now-last>=50){
      const t=still?.55:now/1000;
      last=now;
      c.clearRect(0,0,scene.width,scene.height);
      c.save();c.translate(scene.width/2,scene.height*.86);c.scale(2.48,2.48);
      shadow(c,0,1,29);
      twinMantle(c,0,0,t,still);
      rider(c,p.skin,4,t,Math.PI*.5);
      c.restore();
    }
    if(!still)requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  const faces=content.querySelectorAll('.relayFace canvas');
  for(const [half,key] of ['chief-a','chief-b'].entries()){
    loadArt([key]).then(()=>{
      if(!scene.isConnected)return;
      for(let j=0;j<5;j++){
        const i=half*5+j,ctx=faces[i].getContext('2d');
        ctx.translate(90,185);
        chiefSprite(ctx,i,187,0,i%5<3?1:-1);
      }
    }).catch(()=>{if(scene.isConnected)content.querySelector('.relayHelp').textContent='초상화를 불러오지 못했어요. 번호를 누르면 상대를 확인할 수 있어요.'});
  }
}
export function relayMenu({p,content,show,save,say,refresh}){
  function wearButtons(){
    const controls=content.querySelector('.relayWear');
    if(!controls)return;
    controls.innerHTML=['title','aura'].map((slot,i)=>
      `<button data-do="relay:${slot}" aria-pressed="${p.relay[slot]}">${i?'오라':'칭호'} ${p.relay[slot]?'해제':'착용'}</button>`).join('');
  }
  function open(result,update){
    if(!relayOpen(p))return;
    const s=p.relay,has=crowned(s),best=s.best;
    const marks=result?.marks??best?.marks??[],count=perfects(marks);
    const selected=result?.complete||!result&&marks.length===relayCount?9:marks.length;
    const complete=result?.complete,perfect=complete&&count===relayCount;
    const headline=result?perfect?'십대고수 전원 완벽 격파':complete?'십대고수 연전 완주':'연전 종료':'십대고수 연전';
    const verdict=result?complete?(update?.unlocked?'칭호와 오라를 획득했어요!':update?.fast?'최단 시간 경신!':update?.record?'최고 기록 경신!':'열 명을 모두 쓰러뜨렸어요'):
      `${result.foe} · ${result.reason}　상대 체력 ${result.left}%`:'';
    show('relay',headline,`<div class="relayBody">
      <div class="relayBanner${perfect?' win':''}">
        <canvas class="relayScene" width="426" height="264" aria-hidden="true"></canvas>
        <div><small>${has?'전원 완벽 격파 달성':'한 판에 10명 완벽 격파 시'}</small>
          <strong>${relayTitle}</strong><span>${relayAura} 오라</span>
          ${has?'<div class="relayWear"></div>':''}
        </div>
      </div>
      ${result?`<p class="relayVerdict${complete?' win':''}">${verdict}</p>`:''}
      <div class="relayNumbers">
        <div>${result?'이번 격파':'최고 격파'}<b>${marks.length} / ${relayCount}</b></div>
        <div>완벽 격파<b>${count}명</b></div>
        <div>${result?'전투 시간':'최단 완주'}<b>${time(result?.ms??s.fastest)}</b></div>
      </div>
      <div class="relayOrder"><span>${result?'이번 도전':best?'최고 기록':'대결 순서'}</span><small>상대를 눌러 파훼법 확인</small></div>
      <div class="relayRoster">${portraits(marks,selected)}</div>
      <div class="relayRead" aria-live="polite">${infoFor(selected)}</div>
      <p class="relayHelp">${result?`최고 ${best?.marks.length??0}명 · 완벽 ${perfects(best?.marks??[])}명　최단 완주 ${time(s.fastest)}`:
        `한 명당 ${relaySeconds}초 · 남은 체력으로 다음 상대와 싸워요.<br>파훼 후 상대 체력 12%에 <b>마무리</b>를 누르면 완벽 격파!<br>최대 체력의 ${healPercent}% 회복 · 연전 공격력 +${attackPercent}%씩 누적`}</p>
    </div>
    <div class="foot"><button class="go secondary" data-do="dungeons">‹ 강호</button>
      <button class="go green" data-do="relay:play">${result?'다시 도전':'연전 시작'}</button></div>`);
    wearButtons();
    paintBoard(content,p);
  }
  function command(op){
    if(op==='title'||op==='aura'){
      if(!wearRelay(p,op,save))return say('착용 상태를 저장하지 못했어요.');
      wearButtons();refresh();
      say((op==='title'?relayTitle:relayAura)+(p.relay[op]?' 착용':' 해제'),1);
      return;
    }
    if(!/^info[0-9]$/.test(op))return;
    const id=Number(op.slice(4));
    content.querySelectorAll('.relayFace').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===id)));
    content.querySelector('.relayRead').innerHTML=infoFor(id);
  }
  return {open,command};
}
