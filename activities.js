import {orderSections as section,introductory,inlineClaim,detailClaim,showDungeon,trainingTarget} from './guidance.js';
import {optionFee,optionGrade} from './option-rules.js';
import {village} from './village.js';
import {archiveRun,awardManual,campaignGate,trainingCost,resetPeriods,mainJob,firstMission,drawCost,listJobs,claimable,claimCount,claim,claimGuidedOrder,claimAll,offers,available,rewardTicket,trials,dungeon,complete,dailyKeys,readyXPQuest} from './economy.js';
import {save,titles,canCollect,levelXP,fee,forgeIndex,forgeFee,nextLesson,huntRoom,huntTarget,
  forgeNames,forgeOdds,forgeState,growthCap,growthBonus,growthNames,growthRate,growthState,powerNames,rankedArts,assigned,requirements,drawProgress} from './progress.js';
import {books,grades,artGrade,activeDeck,huntLevel,nextHuntRaise,seekerId} from './codex.js';
import {timeLimit} from './challenge.js';
import {pairs,activePairs,pairSpareSlots,artPracticeSlot,neededSlots} from './links.js';
import {adSource,presentRewarded} from './rewarded.js';
import {playReveal} from './menu-effects.js';
import {finishCitadel} from './economy.js';
import {adPasses,adWait,citadel,dailyPasses,formationLevel,passStage} from './gate-passes.js';

const modes={daily:'일일',weekly:'주간',repeat:'반복'};
const holidays={daily:'매일 자정 초기화',weekly:'월요일 자정 초기화',repeat:'반복 처치 경험치는 매일 10회까지, 소환석은 계속 받아요.'};
const fmt=n=>n.toLocaleString('ko-KR');
const btn=(cmd,label,enabled=true,cls='green')=>`<button data-do="${cmd}" class="go ${cls}" ${enabled?'':'disabled'}>${label}</button>`;
const icon=type=>`<i class="drop ${type==='xp'?'experience':type}"></i>`;
const trialLoot=(d,n)=>d.kind==='gold'?fmt(n)+'냥':d.reward+' '+fmt(n)+(d.kind==='xp'?'':'개');
// A striped clapper and a play triangle stay readable at phone scale.
export const adIcon=`<svg class="adClip" viewBox="0 0 48 48" aria-hidden="true">
  <rect x="4" y="15" width="40" height="29" rx="6" fill="#182b54" stroke="#fff3cf" stroke-width="3"/>
  <path d="M18.5 23.5Q18.5 21 21 22L33 29Q35 30.5 33 32L21 39Q18.5 40 18.5 37Z" fill="#fffdf3"/>
  <g transform="rotate(-10 5 18)"><rect x="3" y="8" width="41" height="11" rx="3" fill="#24345e" stroke="#fff3cf" stroke-width="2.5"/>
    <path d="M7 9h7l-5 9H5zm13 0h7l-5 9h-7zm13 0h7l-5 9h-7z" fill="#ffd64b"/></g>
</svg>`;
const keyIcon=`<svg class="trialKey" viewBox="0 0 36 36" aria-hidden="true">
  <path fill="#ffcb46" fill-rule="evenodd" stroke="#5a2814" stroke-width="2" stroke-linejoin="round"
    d="M16 15a10 10 0 1 1 5 5L17 24l3 3-4 4-3-3-3 3-1 3H2v-7zm5-4a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/>
  <path stroke="#fff8b7" stroke-width="2.4" stroke-linecap="round" fill="none" d="M5 28l12-12m1-6a7 7 0 0 1 9-6"/>
</svg>`;
const prize=j=>[j.gold?icon('gold')+fmt(j.gold)+'냥':'',j.xp?icon('xp')+fmt(j.xp):'',j.stones?icon('crystal')+fmt(j.stones):''].filter(Boolean).map(part=>'<span>'+part+'</span>').join('');
const trialMoves={
  gold:['금종 울리기','금빛에서 누르면 전체 공격과 금고 회복!'],
  xp:['받아치기','금빛에서 누르면 2.25초간 피해 +135%!'],
  chase:['포승줄','질주 중에 묶으면 다음 도적도 바로 묶을 수 있어요.'],
  mine:['낙석 격파','떨어지는 바위를 쳐내면 모든 광맥이 피해를 입어요.']
};
// Only animate a saved receipt. Fast consecutive taps share one total.
// Pay only the matching cleared gate or floor, including the last tower lesson.
export function resultOrder(p,event='stage'){
  if(event==='archiveBook'){
    const job=mainJob(p);
    return job.event===event&&claimable(job)?job:null;
  }
  if(p.round===1&&event==='xp'&&p.activities.best.xp>=17){
    const j=mainJob(p);
    const guided=(j.practice&&p.step>=90)||(j.coach&&j.goal===17);
    return guided&&j.event===event&&j.goal===p.activities.best.xp&&j.count>=j.goal?j:null;
  }
  if(event==='gold'&&(p.step>=97||p.round>=2)){
    const j=mainJob(p);
    return j.event==='gold'&&j.fundTraining&&claimable(j)?j:null;
  }
  if(p.step<1||p.won||(!p.showHints&&p.step>10))return null;
  const gate=event==='stage';
  if(gate?p.continuous:!Object.hasOwn(trials,event))return null;
  const target=gate?(p.round-1)*100+p.step:p.activities.best[event];
  const j=mainJob(p);
  return target>0&&j.event===event&&j.goal===target&&claimable(j)?j:null;
}
export function levelSource(p,hasQuestXP){
  const need=levelXP(p)-p.xp;
  if(need<=0)return '';
  const loot=p.huntLoot;
  if(loot.xp&&canCollect(loot)&&(loot.xp>=need||!huntRoom(p)))return 'hunt';
  return hasQuestXP?'jobs':p.round>=2&&p.activities.best.xp?'tower':'';
}
export function towerTip(p){
  if(p.round<2||!p.showHints||mainJob(p).event!=='level')return '';
  const need=levelXP(p)-p.xp,floor=p.activities.best.xp,keys=p.activities.keys.xp;
  if(need<=0||!floor)return '';
  const sweep=dungeon('xp',floor).amount,first=dungeon('xp',floor+1).first;
  const advice=keys&&sweep>=need?floor+'층 소탕 1회로 충분해요':
    first>=need?'다음 층을 깨면 레벨업 가능':'다음 층부터 도전해 보세요';
  return 'Lv.'+(p.level+1)+'까지 '+fmt(need)+' 부족<br>'+advice;
}
// An old save with fewer pending kills than lifetime field kills already
// collected loot before the hint existed. Do not teach the chest a second time.
export function firstChest(p){
  return p.showHints&&p.round===1&&!p.huntChestTaught&&p.fieldKills===p.huntLoot.kills&&canCollect(p.huntLoot);
}
export const chestGold=p=>canCollect(p.huntLoot)&&p.huntLoot.coins>0;
export function resumeTraining(p,kind){
  if(!p.showHints||kind!=='gold'&&kind!=='xp')return;
  const job=mainJob(p),slot=trainingTarget(job);
  if(kind==='gold'&&slot>=0&&p.coins>=fee(p,slot))return job;
  if(kind==='xp'&&job.event==='level'&&job.count<job.goal&&p.xp>=levelXP(p))return job;
}
export function levelHint(p,first){
  const need=levelXP(p)-p.xp;
  if(need<=0)return '';
  if(!huntRoom(p)){
    if(p.huntLoot.xp&&!canCollect(p.huntLoot))return '전리품까지 '+fmt(huntTarget(p)-p.huntLoot.kills)+'명';
    if(p.gifts?.away?.xp)return '자리 비움 보상 받기 ›';
    return nextHuntRaise(p).gate+' 돌파 시 사냥 한도 증가';
  }
  if(!p.auto)return '자동 사냥을 켜 보세요';
  return first?'적을 잡으면 바로 획득\n경험치 '+fmt(p.xp)+' / '+fmt(levelXP(p)):
    '경험치 '+fmt(need)+' 더 필요';
}
export function orderButton(j){
  const next=j.event==='xp'&&j.goal===19&&!j.earlyTower?'받고 10-10 준비':
    j.event==='xp'&&j.goal===17?(j.coach?'받고 전장 복귀':'받고 18층 준비'):j.event==='stage'&&j.goal%10===0?'받고 '+(j.goal%100/10+1)+'장으로':'받고 복귀';
  return `<button class="gateClaim" data-do="claimOrder:${j.n}:${j.event}">
    <span>지령 ${j.n} 완료</span><span class="gatePay">${prize(j)}</span>
    <strong>${next} ›</strong></button>`;
}
function showPayout(view,reward,all,order,lesson){
  const old=view.querySelector('.questPrize');
  const total={count:all?reward.count:1+(reward.alsoClaimed?.length||0),gold:reward.gold||0,xp:reward.xp||0,stones:reward.stones||0};
  if(old){
    if(performance.now()-old.start<900)for(const k of Object.keys(total))total[k]+=old.total[k];
    old.remove();
  }
  const layer=document.createElement('div');
  layer.total=total;layer.start=performance.now();
  layer.className='questPrize';layer.setAttribute('role','status');
  if(lesson)layer.classList.add('lessonPrize');
  const items=[['gold','금화',total.gold,'#currency .g13'],['xp','경험치',total.xp,'#profile .xp'],
    ['crystal','소환석',total.stones,'#currency .crystal']].filter(([,,value])=>value);
  const title=reward.seal?'강호패 +'+reward.seal+' · 임무 보상':reward.alsoClaimed?'지령 '+total.count+'건 완료':
    total.count>1?'보상 '+fmt(total.count)+'건 획득':lesson?'지령 '+reward.n+' 완료':order?'지령 보상':'임무 보상';
  const included=reward.alsoClaimed?`<div class="prizeNote">${reward.alsoClaimed.join(' · ')} 포함</div>`:'';
  layer.innerHTML=`<div class="prizeRibbon"><strong>${title}</strong>${lesson?'<div class="prizeNote">'+reward.name+'</div>':''}<div class="prizeLine">${items.map(([kind,label,qty],i)=>
    `<span style="--delay:${i*65}ms">${icon(kind)}<small>${label}</small><b>+${fmt(qty)}</b></span>`).join('')}</div>${included}</div>`;
  view.append(layer);
  setTimeout(()=>layer.remove(),1950);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const box=view.getBoundingClientRect(),scale=box.width/view.offsetWidth;
  const center=el=>{
    const r=el.getBoundingClientRect();
    return [(r.left+r.width/2-box.left)/scale,(r.top+r.height/2-box.top)/scale];
  };
  const icons=layer.querySelectorAll('.prizeLine .drop');
  const wallet=view.querySelector('#overlay:not([hidden]) #panel[data-pane=jobs] .wallet');
  const flights=items.map(([kind,,,selector],i)=>{
    const dest=wallet?.querySelector('.'+kind)||view.querySelector(selector);
    return {dest,from:center(icons[i]),to:center(dest)};
  });
  layer.classList.add('pop');
  flights.forEach(({dest,from:[x,y],to:[tx,ty]},i)=>{
    const dx=tx-x,dy=ty-y;
    for(let j=0;j<4;j++){
      const mote=icons[i].cloneNode();
      mote.classList.add('prizeMote');
      mote.style.left=x+'px';mote.style.top=y+'px';
      layer.append(mote);
      mote.animate([
        {transform:'scale(.5)',opacity:0},
        {transform:`translate(${(j-1.5)*26}px,22px) scale(1.2)`,opacity:1,offset:.2},
        {transform:`translate(${.5*dx+(j-1.5)*42}px,${dy*.38}px)`,opacity:1,offset:.52},
        {transform:`translate(${dx}px,${dy}px) scale(.65)`,opacity:1,offset:.94},
        {transform:`translate(${dx}px,${dy}px) scale(1.35)`,opacity:0}
      ],{delay:550+55*j+i*70,duration:555,fill:'both'});
    }
    dest.animate({filter:['none','brightness(1.9) drop-shadow(0 0 7px #ffdc65)','none']},
      {duration:350,delay:1050+i*70});
  });
}
function activities({p,show,save,refresh,launch,sound,say,view,adAudio}){
  let cancel=null,dungeonOrigin='';
  let climbKind='',countdown=null;
  function book(mode,html,message='',{key=mode,tabs='',footer=''}={}){
    const wallet=mode==='jobs'?`<div class="wallet">${icon('gold')}${fmt(p.coins)}냥 ${icon('crystal')}${fmt(p.stones)}</div>`:'';
    const title={jobs:'임무',dungeons:'강호',supply:'광고 보상'}[mode];
    show(mode,title,`<div class="activity">
      ${wallet}${tabs}<div class="activityList" data-list="${key}">${html}</div>
      ${message?`<div class="payout" role="status">${message}</div>`:''}${footer}</div>`);
  }
  function sealRow(){
    const g=campaignGate(p);
    if(!g.need)return '';
    const text=g.today?'오늘 수련 완료':'일일 보상 '+g.missions+'/2 · 던전 '+(g.dungeon?'완료':'0/1')+' · +'+dailyPasses(p)+'개';
    return '<button class="sealRow" data-do="entry:wallet"><b>강호패 '+g.seals+'개</b><span>'+text+' ›</span></button>';
  }
  function sealTasks(g,tower=false){
    if(g.today)return '';
    const jobs=listJobs(p,'daily');
    const payable=jobs.map((j,i)=>({...j,i})).filter(claimable).slice(0,2-g.missions);
    const lines=payable.map(j=>btn('sealClaim:'+j.i,j.name+' 보상 받기',true,'green'));
    // Show a concrete alternative that does not require the locked stage or an ad.
    if(g.missions+lines.length<2){
      const options={
        train:['능력치 수련','회','sealTrain','수련 가기'],
        kill:['적 처치','명','sealHunt','사냥 가기'],
        draw:['장비 소환','회','shop','소환 가기'],
        gold:['황금전 완료','회','dungeons:gold','황금전 가기'],
        xp:['연무탑 완료','회','dungeons:xp','연무탑 가기']
      };
      const todo=jobs.filter(j=>!j.paid&&!claimable(j)&&options[j.event])
        .sort((a,b)=>b.count/b.goal-a.count/a.goal);
      for(const j of todo.slice(0,2-g.missions-lines.length)){
        const [name,unit,action,label]=options[j.event];
        lines.push(`<div class="sealTask"><span>${name} ${j.count}/${j.goal}${unit}</span>${btn(action,label,true,'')}</div>`);
      }
    }
    return `<div class="sealChecks"><span class="${g.dungeon?'met':''}">${p.activities.citadel?'던전 클리어 또는 소탕':'철패진 첫 돌파'} ${g.dungeon?'✓':'0/1'}</span>
      <span class="${g.missions===2?'met':''}">일일 보상 ${g.missions===2?'2/2 ✓':g.missions+'/2'}</span></div>
      ${!tower&&!g.dungeon&&p.activities.citadel?btn('dungeons','던전 가기',true,''):''}
      ${lines.length?`<div class="sealDaily">일일 임무 보상 ${2-g.missions}개를 더 받으세요${lines.join('')}</div>`:''}`;
  }
  function passAd(){
    if(adSource('seal')==='off'||p.won||!adPasses(p))return '';
    const wait=adWait(p);
    return btn('offer:seal',adIcon+'광고로 +'+adPasses(p)+'개 <small>'+(wait?waitText(wait):'현재 장 5회분')+'</small>',!wait,'passReward');
  }
  function waitText(ms){
    const minutes=Math.ceil(ms/60000);
    return (minutes>=60?Math.floor(minutes/60)+'시간':'')+(minutes%60?' '+minutes%60+'분':'')+' 뒤';
  }
  function entry(message='',wallet=false){
    resetPeriods(p);
    const g=campaignGate(p),stage=passStage(p),tower=g.tower<g.goal,short=g.need-g.seals;
    const d=citadel(p);
    const daily='<div class="loginPass"><b>오늘 접속 · 강호패 +'+p.activities.daily.loginPasses+'개 ✓</b><small>매일 첫 접속 시 지급 · 남은 패는 이월돼요.</small></div>';
    const towerStep=tower?`<div class="chamber-xp">
      <div class="gate"><strong>연무탑 ${g.goal}층을 먼저 돌파하세요</strong>
        <span>${g.tower?g.tower+'층까지 돌파':'1층부터 시작'} · ${g.goal-g.tower}개 층 남음</span>
        <div class="taskBar"><span style="width:${100*g.tower/g.goal}%"></span></div>
      </div>
      ${btn('dungeons:xp','연무탑 가기 <small>다음 '+(g.tower+1)+'층 ›</small>')}
    </div>`:g.goal?'<div class="gateDone">✓ 연무탑 '+g.goal+'층 돌파 완료</div>':'';
    if(!g.need)return;
    show('entry',g.locked&&!wallet?stage+' 도전 조건':'강호패 모으기',`<div class="gateRequirements">
      ${message?'<div class="payout" role="status">'+message+'</div>':''}
      ${tower?towerStep:''}
      <div class="sealSteps passBalance">
        <div><strong>${stage} · 강호패 ${g.need}개</strong><span>보유 ${g.seals}개</span></div>
        ${short>0?'<b>'+short+'개 부족</b> · ':''}이기면 차감돼요. 패배와 중단은 그대로예요.
        ${!g.locked&&!p.won?btn('challenge',stage+' 도전하기'):''}
        ${btn('dungeons:citadel','철패진 '+d.level+'층 <small>강호패 +'+d.amount+'개</small>',true,g.locked&&!tower?'green':'')}
        ${passAd()}
        <small>철패진은 반복 도전 가능${adSource('seal')==='off'?'':' · 광고는 4시간마다 1회'}</small>
        ${daily}
      </div>
      ${!tower?towerStep:''}
      <div class="sealSteps">
        <div><strong>오늘의 수련</strong><span>${g.today?'✓ 지급 완료':'강호패 +'+dailyPasses(p)+'개'}</span></div>
        ${g.today?'다음 수련은 자정에 열려요.':sealTasks(g,tower)}
      </div>
    </div>`);
  }
  function citadelCard(){
    const d=citadel(p),a=p.activities,best=a.citadel||0,top=Math.min(best+1,formationLevel(p));
    const other=d.level===top?Math.min(top-1,best):top;
    const option=n=>{
      const run=citadel(p,n);
      return btn('citadel:'+n,n+'층 '+(run.first?'첫 도전':'재도전')+'<small>강호패 +'+run.amount+'개</small>',true,n===d.level?'green':'');
    };
    return `<section class="chamber chamber-citadel" aria-label="철패진">
      <div class="gate"><strong>철패진</strong><span>강호패 ${a.seals}개 보유</span></div>
      <div class="formationArt"><b>세 겹의 진을 돌파하세요</b></div>
      <div class="passTip"><em class="meterSample" aria-hidden="true"></em>금빛에 맞춰 <b>파진</b>을 누르면 적이 한곳에 모이고 받는 피해가 늘어요.</div>
      <div class="passChoices">${option(d.level)}${other>0?option(other):''}</div>
      <small>입장 소모 없음 · 첫 돌파 보상 2배 · 매 장 새 층 개방</small>
    </section>`;
  }
  function jobs(key,message=''){
    const time=Date.now();
    const lists=Object.fromEntries(Object.keys(modes).map(k=>[k,listJobs(p,k,time)]));
    const counts=Object.fromEntries(Object.entries(lists).map(([k,list])=>
      [k,list.reduce((sum,job)=>sum+claimCount(k,job),0)]));
    const ready=Object.keys(modes).filter(k=>counts[k]);
    if(!Object.hasOwn(modes,key))key=ready[0]||'daily';
    const total=Object.values(counts).reduce((a,b)=>a+b,0);
    const tabs=`<div class="tabs">${Object.entries(modes).map(([k,name])=>{
      const count=counts[k];
      const badge=count?`<b class="claimCount" aria-label="받을 보상 ${count}건">${count}</b>`:'';
      return `<button data-do="jobs:${k}" aria-pressed="${key===k}" class="tab ${key===k?'on':''} ${count?'notify':''}">${name}${badge}</button>`;
    }).join('')}</div>`;
    // Preserve claim IDs when grouping available rewards above unfinished ones.
    const rows=lists[key].map((j,i)=>({j,i,rank:claimable(j)?0:j.paid?2:1}))
      .sort((a,b)=>a.rank-b.rank).map(({j,i})=>{
      const pay=claimable(j),next=!j.paid&&!pay&&j.event==='ad';
      const count=claimCount(key,j);
      const tag=pay?'button':'div',cmd='claim:'+key+':'+i;
      return `<${tag} class="job ${j.paid?'paid':''}" ${pay?`data-do="${cmd}"`:''}>
        <span><strong>${j.n&&count<=1?'제'+j.n+'회 · ':''}${j.name}${count>1?' · '+count+'회 가능':''}</strong>
        <span class="taskBar"><span style="width:${Math.min(100,100*j.count/j.goal)}%"></span><b>${Math.min(j.count,j.goal)} / ${j.goal}</b></span></span>
        <span class="income">${prize(j)}</span>
        ${pay?'<span class="go green">'+(count>1?'1회 받기':'받기')+'</span>':next?btn('supply','보상 보기',true,''):'<span class="jobState">'+(j.paid?'✓ 수령 완료':'진행 중')+'</span>'}
      </${tag}>`;
    }).join('');
    const footer=`<div class="questBar"><span>${ready.length?ready.map(k=>modes[k]+' '+counts[k]).join(' · '):'받을 보상이 없어요'}</span>
      ${btn('claimAll:'+key,'모두 받기'+(total?' · '+total+'건':''),ready.length)}</div>`;
    book('jobs',(key==='daily'?sealRow():'')+rows+`<p>${holidays[key]}</p>`,message,{key,tabs,footer});
  }
  function dungeons(message='',focus='',guided=false){
    stopClimb();
    const a=resetPeriods(p);
    if(!p.owned[chosen])chosen=rankedArts(p)[0]??12;
    const detail=focus==='citadel'&&citadel(p)?citadelCard():focus==='archive'?archiveCard(message):Object.hasOwn(trials,focus)?chamber(a,focus,message,guided):'';
    show('dungeons','강호',village(p,detail));
    const toast=view.querySelector('.trialToast');
    if(toast)setTimeout(()=>toast.remove(),2600);
  }
  function chamber(a,kind,message,guided){
    const best=a.best[kind],keys=a.keys[kind],d=dungeon(kind,best+1);
    const ready=available(p,kind),off=adSource(kind)==='off';
    const ad=!ready?'오늘 완료':off?'준비 중':'열쇠 +1';
    const amount=best?dungeon(kind,best).amount:0;
    const sweep=best?`<button class="go sweep" data-do="sweep:${kind}" ${keys?'':'disabled'}
      aria-label="${d.name} ${best}층 소탕 · 열쇠 1개 · ${trialLoot(d,amount)}">
      ${best}층 소탕<small>${keys?keyIcon+'1개 · +'+fmt(amount):'열쇠 부족'}</small></button>`:'';
    const order=guided&&mainJob(p);
    const paid=kind==='gold'&&resultOrder(p,kind);
    const resume=resumeTraining(p,kind);
    const afterSweep=paid?
      btn('claimOrder:'+paid.n+':gold','지령 보상 받기<small>'+icon('crystal')+' +'+paid.stones+'</small>',true,'sweep'):
      resume&&message?btn('resumeTraining:'+kind+':'+resume.n,kind==='xp'?'레벨업 하기':'수련 계속하기',true,'sweep'):
      order?.route==='daily'?
      `<button class="go sweep" data-do="claim:daily:${order.daily}">일일 보상<small>바로 받기 ›</small></button>`:sweep;
    const status=message?`<div class="trialToast" role="status">${message}</div>`:'';
    const [move,hint]=trialMoves[kind];
    const goal=kind==='xp'&&towerTip(p)||d.goal;
    const sample=kind==='gold'||kind==='xp'?'<em class="meterSample" aria-hidden="true"></em>':'';
    return `<section class="chamber chamber-${kind}" aria-label="${d.name}">
      <div class="gate">
        <button class="trialTitle" data-do="trialInfo:${kind}" aria-label="${d.name} 공략과 보상">
          <strong>${d.name} · ${d.level}층<i aria-hidden="true">?</i></strong><span>${goal}</span>
        </button>
        <span class="keyCount" aria-label="소탕 열쇠 ${keys}개">${keyIcon}${keys}</span>
        <button class="keyAd" data-do="extraKey:${kind}" aria-label="${d.name} 광고 ${ready&&!off?'보고 열쇠 1개 받기':ad}" ${ready&&!off?'':'disabled'}>
          ${adIcon}<span>${ad}</span>
        </button>
      </div>
      <div class="trialMove">
        <i aria-hidden="true"></i><div><b>${move}</b><span>${timeLimit}초 도전</span>${sample}<p>${hint}</p></div>
      </div>
      <div class="trialBar">
        <span class="trialPrize">${icon(d.icon)}<span><small>${d.hard?'강적 ':''}첫 돌파 · ${d.reward}</small>${fmt(d.first)}${kind==='gold'?'냥':''}</span></span>
        ${afterSweep}${btn('trial:'+kind,'도전',true,'green tryFloor')}
      </div>${status}</section>`;
  }
  let chosen=p.activities.manual??12;
  const bookIcon=id=>'<span class="rankIcon grade'+artGrade(id)+'"><span class="glyph g'+books[id].icon+'"></span></span>';
  function archiveCard(message){
    const a=p.activities,left=available(p,'archive'),off=adSource('archive')==='off';
    return `<article class="chamber chamber-archive">
      <div class="gate">
        <button class="trialTitle" data-do="trial:archive"><strong>장경각</strong><span>비급 봉인 해제 · 수호령 소탕</span></button>
        <span class="keyCount">${keyIcon}${a.keys.archive}</span>
        <button class="keyAd" data-do="extraKey:archive" ${left&&!off?'':'disabled'}>${adIcon}<span>${!left?'오늘 완료':off?'준비 중':'열쇠 +1'}</span></button>
      </div>
      <div class="trialBar"><span class="trialPrize">${bookIcon(chosen)}<span><small>등급별 첫 돌파 2권</small>전용 비급</span></span>
        ${btn('trial:archive','비급 선택 ›')}</div>
      ${message?'<div class="trialToast">'+message+'</div>':''}</article>`;
  }
  function archive(grade,id,message=''){
    dungeonOrigin='archive';
    const a=resetPeriods(p),known=rankedArts(p);
    if(!grades[grade])grade=0;
    const ids=known.filter(i=>artGrade(i)===grade);
    const selected=ids.includes(id)?id:ids[0],clear=a.archives[grade],keys=a.keys.archive;
    if(selected!=null)chosen=selected;
    const run=archiveRun(p,selected);
    const tabs=grades.map((name,i)=>`<button data-do="archive:${i}" aria-pressed="${i===grade}">${name}${a.archives[i]?' ✓':''}</button>`).join('');
    const cards=ids.map(i=>`<button data-do="archive:${grade}:${i}" aria-pressed="${i===selected}">
      ${bookIcon(i)}<span>${books[i].name}</span><small>보유 ${requirements(p,i).have}권</small></button>`).join('');
    const rule=run&&!clear?run.groups.length+'차 공세 · 순서를 틀리면 한 칸 후퇴':'등급마다 첫 승리 2권 · 이후 소탕 1권';
    const action=!run?'':clear?btn('archiveSweep:'+selected,keys?'소탕 · 열쇠 1개':'열쇠 부족',keys>0):btn('archiveFight:'+selected,'도전');
    show('trialInfo','장경각 · 비급 선택',`<div class="archivePicker chamber-archive">
      <div class="gate"><strong>${grade+1}층 · ${grades[grade]}</strong><span>${clear?'돌파 완료':'봉인 해제 · 30초'}</span><span class="keyCount">${keyIcon}${keys}</span></div>
      <div class="archiveTabs">${tabs}</div>
      <div class="archiveGrid">${cards||'<p>이 등급의 무공을 먼저 배워야 해요.</p>'}</div>
      ${run?`<div class="archivePrize">${bookIcon(selected)}<div>${books[selected].name} 비급 +${clear?1:2}권<small>${clear?'소탕할 때마다 다른 비급을 골라도 돼요.':run.help}</small></div></div>`:''}
      <p role="status">${message||rule}</p>
      <div class="foot">${btn('dungeons:archive','돌아가기',true,'')}${action}</div></div>`);
  }
  function finishArchive(run,sweep,elapsed){
    const id=run.manual,grade=run.level-1;
    const next={...p,pages:p.pages.slice(),activities:structuredClone(p.activities)};
    const amount=awardManual(next,run,sweep);
    if(!amount)return archive(grade,id);
    if(!save(next))return archive(grade,id,'저장 실패 · 열쇠를 쓰지 않았어요.');
    const seal=next.activities.seals-p.activities.seals;
    Object.assign(p,next);refresh();sound('towerClear');
    const j=mainJob(p);
    const order=j.event==='archiveBook'&&claimable(j)?orderButton(j):'';
    const resume=!order&&requirements(p,id).ready?
      btn('returnArt:'+id,books[id].name+' 강화 ›'):btn('archive:'+grade+':'+id,'비급 선택');
    show('trialClear','장경각 · '+grades[grade],`<div class="honorStage trialWon towerWin">
      <canvas aria-hidden="true"></canvas><div class="honorTitle">${sweep?'소탕 완료':'돌파 성공'}</div>
      <div class="honorIcon">${bookIcon(id)}</div>
      <div class="honorReward"><strong>${books[id].name} 비급 +${amount}권</strong>
        <span>보유 ${requirements(p,id).have}권${seal?' · 강호패 +'+seal:''}</span></div></div>
      <div class="trialRecord"><span>${sweep?'열쇠 −1':elapsed+'초'}</span><span>남은 열쇠 ${p.activities.keys.archive}개</span></div>
      ${order}<div class="foot">${btn('dungeons:archive','돌아가기',true,'')}${resume}</div>`);
    const stage=view.querySelector('#content .trialWon');
    if(stage)playReveal(stage,'lesson',p);
  }
  function trialInfo(kind){
    dungeonOrigin=kind;
    const a=resetPeriods(p),best=a.best[kind],d=dungeon(kind,best+1);
    const previous=best?dungeon(kind,best):null;
    const rise=key=>Math.round((d[key]/previous[key]-1)*100)+'%';
    const danger=kind==='gold'&&previous?`<p>${best}층 대비 적 체력 +${rise('hp')} · 공격력 +${rise('attack')}</p>`:'';
    show('trialInfo',d.name+' · '+d.level+'층'+(d.hard?' 강적':''),`<div class="trialGuide chamber-${kind}">
      <div class="gate">${d.goal} · ${timeLimit}초</div>
      <p>${d.help}</p>${danger}
      <div class="focusLine"><span>${d.level}층 첫 돌파</span><span>${trialLoot(d,d.first)}</span></div>
      ${previous?`<div class="focusLine"><span>${best}층 소탕</span><span>${trialLoot(d,previous.amount)}</span></div>`:''}
      <p>첫 돌파 보상은 한 번만 받아요. 열쇠 1개로 이미 깬 최고 층을 즉시 소탕할 수 있어요.</p>
      <p>열쇠는 던전마다 매일 자정 ${dailyKeys}개로 초기화돼요.<br>광고 1회당 1개씩, 하루에 2개까지 더 받을 수 있어요.</p>
      <div class="foot">${btn('dungeons:'+kind,'돌아가기',true,'')}${btn('trial:'+kind,'도전')}</div>
    </div>`);
  }
  const offerTitle=id=>id==='seal'?'강호패 '+adPasses(p)+'개 · 현재 장 5회분':offers[id].label;
  // Keep a visible countdown live, without replacing the scrolling offer list.
  let cooldownTick=0;
  function tickPass(dt){
    cooldownTick-=dt;
    if(cooldownTick>0)return;
    cooldownTick=1;
    const el=view.querySelector('[data-do="offer:seal"]:disabled');
    if(!el||adSource('seal')==='off')return;
    const wait=adWait(p),isWallet=el.classList.contains('passReward');
    const label=isWallet?el.querySelector('small'):el.previousElementSibling?.querySelector('small');
    const text=wait?waitText(wait):isWallet?'현재 장 5회분':'4시간마다 1회';
    if(label&&text!==label.textContent)label.textContent=text;
    if(!wait){
      el.disabled=false;
      if(!isWallet)el.innerHTML=adIcon+'광고 보기';
    }
  }
  function supply(message=''){
    resetPeriods(p);
    const rows=Object.entries(offers).filter(([id,o])=>!o.context&&(id!=='seal'||(!p.won&&adPasses(p)>0))).map(([id,o])=>{
      const left=available(p,id),off=adSource(id)==='off';
      const reward=id==='archive'||Object.hasOwn(trials,id)?'<i class="drop offerKey">'+keyIcon+'</i>':
        id==='seal'?'<i class="drop offerSeal" aria-hidden="true">패</i>':icon(o.icon);
      return `<div class="job supply">
        ${reward}
        <div><strong>${offerTitle(id)}</strong><small>${id==='seal'?(left?'4시간마다 1회':waitText(adWait(p))):
          '오늘 '+left+' / '+o.limit+'회 남음'+(p.activities[id]>Date.now()?' · '+Math.ceil((p.activities[id]-Date.now())/60000)+'분 적용 중':'')}</small></div>
        ${btn('offer:'+id,adIcon+(off?'준비 중':left?'광고 보기':id==='seal'?'대기 중':'마감'),!off&&left)}</div>`;
    }).join('');
    const ad=listJobs(p,'daily').find(j=>j.event==='ad');
    book('supply',`<div class="jobScene"><span>객잔의 선물</span></div>
      <p>${adSource('stones')==='test'?'테스트 광고 · 구름마방 영상 12초':'원하는 보상을 골라 광고를 시청하세요.'}</p>
      ${rows}<p>처치 보너스는 남은 시간에 더해지고 사냥 경험치 한도는 유지돼요. ${adPasses(p)?'강호패는 시청 후 4시간, 나머지는 ':''}매일 자정에 충전돼요.</p>`+
      btn('jobs:daily','일일 임무 · 광고 2회 시청 시 소환석 '+fmt(ad.stones)+' '+(ad.paid?'✓':'›'),true,''),message);
  }
  function backToList(message=''){
    return dungeonOrigin?dungeons(message,dungeonOrigin):supply(message);
  }
  function offer(id,fromDungeon=false){
    dungeonOrigin=fromDungeon?id:'';
    if(offers[id]?.context||!available(p,id))return backToList();
    const test=adSource(id)==='test';
    show('offer','광고 보상',`<div class="activity"><div class="jobScene"><span>${offerTitle(id)}</span></div>
      <p>${test?'테스트 영상을 12초간':'광고를 끝까지'} 시청하면 보상이 지급돼요.<br>${id==='training'&&!huntRoom(p)?'현재 사냥 한도에 도달해 처치 경험치를 받을 수 없어요.<br>':''}
      중간에 닫으면 보상과 횟수 모두 그대로예요.</p>
      <div class="travel">${btn(id==='seal'?'entry':fromDungeon?'dungeons:'+id:'supply','취소',true,'secondary')}${btn('watch:'+id,test?'테스트 시청':'광고 시청')}</div></div>`);
  }
  function watch(id,context){
    if(cancel||!offers[id]||!!offers[id].context!==!!context)return;
    const back=context?.back||(id==='seal'?entry:backToList);
    const next={...p,activities:structuredClone(p.activities),huntLoot:{...p.huntLoot}};
    const ticket=rewardTicket(next,id,Date.now(),!!context);
    if(!ticket)return back(id==='seal'?waitText(adWait(p))+'에 다시 받을 수 있어요.':'오늘 횟수를 모두 사용했어요.');
    let failed=false;
    const test=adSource(id)==='test';
    show('watch',test?'테스트 광고 · 구름마방':'광고를 불러오는 중',`<div class="activity">
      ${test?'<video class="spot" playsinline disablepictureinpicture disableremoteplayback aria-label="구름마방 테스트 광고"></video><div class="spotTop"><span>테스트 광고</span><button data-do="adMute"></button></div>':''}
      <strong>${offerTitle(id)}</strong>
      <p id="adText">${test?'영상 준비 중…':'잠시만 기다려 주세요.'}</p>
      <div class="taskBar"><span id="adClock"></span></div>
      ${btn('skip','보상 없이 닫기',true,'')}</div>`,false);
    const video=test?view.querySelector('video.spot'):null;
    if(video){
      adAudio?.(true);
      video.muted=!p.sound;
      const mute=view.querySelector('[data-do="adMute"]');
      if(mute){
        video.onvolumechange=()=>{mute.textContent=video.muted?'소리 켜기':'소리 끄기'};
        video.onvolumechange();
      }
    }
    const stop=presentRewarded(id,{
      video,
      progress:(k,left)=>{
        document.getElementById('adClock').style.width=k*100+'%';
        document.getElementById('adText').textContent=left+'초 남음';
      },
      grant:()=>{
        if(!ticket.grant())return false;
        // Persist the view and its payout as a single save, including a doubled chest.
        if(!(context?.pay?context.pay(next):save(next))){failed=true;return false}
        Object.assign(p,next);return true;
      },
      finish:status=>{
        ticket.close();cancel=null;
        if(video)adAudio?.(false);
        if(status==='granted'){
          sound('up');
          if(context)return context.success();
          refresh();
        }
        back(failed?'저장 실패 · 횟수를 사용하지 않았어요.':{granted:offerTitle(id)+' 지급 완료',skipped:'시청을 취소했어요. 횟수는 그대로예요.',
          expired:'보상 기간이 바뀌었어요. 다시 확인해 주세요.',unavailable:'지금은 광고를 불러올 수 없어요. 횟수는 그대로예요.'}[status]);
      }
    });
    if(document.getElementById('adClock'))cancel=stop;
  }
  function receive(key,index,field=false,onClaim,fromGate=false){
    const redraw=msg=>fromGate?entry(msg,true):jobs(key,msg);
    const all=index===undefined;
    const next={...p,activities:structuredClone(p.activities)};
    const receipt=all?claimAll(next):key==='main'?claimGuidedOrder(next):claim(next,key,index);
    if(all?!receipt.count:!receipt){
      if(!field)redraw();
      return false;
    }
    if(!save(next)){
      const warning='기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.';
      if(field)say(warning);else redraw(warning);
      return true;
    }
    if(next.activities.seals>p.activities.seals)receipt.seal=next.activities.seals-p.activities.seals;
    Object.assign(p,next);
    refresh();
    if(!field)redraw();
    const present=()=>{sound('quest');showPayout(view,receipt,all,field,field&&introductory(p)&&!receipt.unlock)};
    if(onClaim)onClaim(present);else present();
    return true;
  }
  function command(cmd){
    const [op,key,index]=cmd.split(':');
    if(cancel){
      if(op==='skip')cancel();
      if(op==='adMute'){
        const video=view.querySelector('video.spot');
        if(video)video.muted=!video.muted;
      }
      return;
    }
    if(op==='archive')return archive(Number(key),Number(index));
    if(op==='trial'&&key==='archive')return archive(artGrade(chosen),chosen);
    if(op==='archiveFight'||op==='archiveSweep'){
      const id=Number(key),run=archiveRun(p,id);
      if(!run||chosen!==id)return;
      if(op==='archiveSweep')return finishArchive(run,true);
      if(!p.activities.archives[run.level-1]){stopClimb();launch(run)}
      return;
    }
    if(op==='entry')return entry('',key==='wallet');
    if(op==='sealClaim'){
      resetPeriods(p);
      const g=campaignGate(p);
      if(g.missions>=2)return entry('',true);
      return receive('daily',Number(key),false,null,true);
    }
    if(op==='jobs')jobs(key);
    if(op==='dungeons')return dungeons('',key);
    if(op==='citadel'||op==='trial'&&key==='citadel'){
      const d=citadel(p,op==='citadel'?Number(key):undefined);
      if(d){stopClimb();launch(d)}
      return;
    }
    if(op==='trialInfo'&&Object.hasOwn(trials,key))return trialInfo(key);
    if((op==='claim'||op==='claimAll')&&Object.hasOwn(modes,key))return receive(key,op==='claim'?Number(index):undefined);
    if(op==='supply')supply();
    if(op==='offer')offer(key);
    if(op==='extraKey')offer(key,true);
    if(op==='watch')watch(key);
    if((op==='trial'||op==='climb')&&Object.hasOwn(trials,key)){
      const a=resetPeriods(p);
      // After the first attempt let the player grow or retry freely.
      if(a.journey?.event===key&&a.journey.tutorial&&!a.journey.attempted){
        a.journey.attempted=true;save(p);
      }
      // Start a streak only from this dungeon's own victory screen.
      climbKind=op==='climb'&&a.best[key]?key:'';
      countdown=null;
      launch(dungeon(key,a.best[key]+1));
    }
    if(op==='sweep'&&Object.hasOwn(trials,key)){
      const order=mainJob(p);
      const next={...p,activities:structuredClone(p.activities)};
      const amount=complete(next,key,p.activities.best[key],true);
      if(!amount)return dungeons('',key);
      if(!save(next))return dungeons('저장 공간이 부족해 열쇠를 사용하지 않았어요.',key);
      const earned=next.activities.seals-p.activities.seals;
      Object.assign(p,next);refresh();sound('up');
      dungeons((earned?'강호패 +'+earned+' · ':'')+'소탕 완료 · '+trialLoot(dungeon(key,next.activities.best[key]),amount)+' 획득 · 열쇠 −1',key,order.assist);
    }
  }
  function result(d,arena,elapsed){
    if(d.kind==='citadel'){
      const next={...p,activities:structuredClone(p.activities)};
      const amount=finishCitadel(next,d);
      if(!amount||!save(next))return say('지급 내역을 저장하지 못했어요.');
      const bonus=next.activities.seals-p.activities.seals-amount;
      Object.assign(p,next);refresh();sound('up');
      const g=campaignGate(p);
      return show('trialClear','철패진 '+d.level+'층 돌파',`<div class="gateRequirements">
        <div class="formationArt"><b>강호패 +${amount}개${bonus?' · 일일 수련 +'+bonus+'개':''}</b></div>
        <div>파진 ${arena.counters}회 · 완벽 ${arena.perfect||0}회 · ${elapsed}초</div>
        <div class="gateDone">보유 ${g.seals}개 · ${passStage(p)} 관문에 ${g.need}개 사용</div>
        <div class="foot">${btn('field','기본 전장',true,'secondary')}${g.locked?btn('entry','도전 조건 보기'):btn('challenge',passStage(p)+' 도전')}</div>
      </div>`);
    }
    if(d.manual!=null)return finishArchive(d,false,elapsed);
    const seals=p.activities.seals,amount=complete(p,d.kind,d.level);
    if(!amount)return;
    const saved=save(p);
    refresh();
    const v=arena.vault,record=v?'금고 '+Math.ceil(v.hp/v.max*100)+'%':
      (arena.mine?'낙석 격파 ':arena.chase?'포박 ':'반격 ')+arena.counters+'회';
    const allTimed=arena.counters>0&&arena.counters===(arena.chase?arena.runningCatches:arena.perfect);
    const highlight=arena.perfect?'완벽 '+arena.perfect+'회':arena.runningCatches?'질주 '+arena.runningCatches+'회':'';
    const score=allTimed&&!v?`<b>${arena.chase?'질주':'완벽'} ${record}</b>`:record+(highlight?`<b>${highlight}</b>`:'');
    const left=p.activities.keys[d.kind];
    const lesson=saved&&((d.level>=17&&d.kind==='xp')||(d.kind==='gold'&&p.step>=97))&&resultOrder(p,d.kind);
    const auto=!lesson&&climbKind===d.kind&&saved;
    const order=lesson||(saved&&!auto&&d.level===p.activities.best[d.kind]&&resultOrder(p,d.kind));
    const guided=order&&p.showHints&&p.round===1&&p.step<=10;
    const resume=saved&&!order&&!auto&&resumeTraining(p,d.kind);
    const back=resume?btn('resumeTraining:'+d.kind+':'+resume.n,d.kind==='gold'?'수련 계속하기':'레벨업 하기',true,''):
      btn('dungeons:'+d.kind,auto?'연속 중단':'돌아가기',true,'');
    const next=btn((auto?'climb:':'trial:')+d.kind,auto?(d.level+1)+'층 시작 · 3초':guided?'다음 층 도전 ›':(d.level+1)+'층 도전');
    const continuous=!auto&&saved?btn('climb:'+d.kind,'연속 도전',true,''):'';
    const reward=(p.activities.seals>seals?'강호패 +'+(p.activities.seals-seals)+' · ':'')+d.reward+' +'+fmt(amount)+(v?'냥':'');
    show('trialClear',d.name+' · '+d.level+'층',
      `<div class="honorStage trialWon ${v?'goldWin':'towerWin'} win-${d.kind}">
        <canvas aria-hidden="true"></canvas>
        <div class="honorTitle">돌파 성공</div>
        <div class="honorReward"><span>첫 돌파 보상 ×${d.first/d.amount}</span>
          <strong>${icon(d.icon)}${reward}</strong></div>
      </div>
      <div class="trialRecord"><span>${elapsed}초</span><span>${score}</span>
        <span aria-label="소탕 열쇠 ${left}개">${keyIcon}${left}개</span></div>
      ${saved?'':'<div role="alert">기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.</div>'}
      ${order?orderButton(order):''}
      ${guided?'<div class="foot otherGate">'+next+'</div>':
        '<div class="foot">'+back+continuous+next+'</div>'}`);
    if(auto)countdown={left:3,kind:d.kind,level:d.level,button:view.querySelector('[data-do="climb:'+d.kind+'"]')};
    sound(v?'goldClear':'towerClear');
    const stage=view.querySelector('#content .trialWon');
    if(stage)playReveal(stage,d.kind,p);
  }
  function tickClear(dt){
    if(!countdown)return;
    const run=countdown;
    if(!run.button.isConnected||p.activities.best[run.kind]!==run.level){countdown=null;return}
    run.left-=dt;
    if(run.left<=0){
      countdown=null;
      command('climb:'+run.kind);
    }else{
      const label=(run.level+1)+'층 시작 · '+Math.ceil(run.left)+'초';
      if(run.button.textContent!==label)run.button.textContent=label;
    }
  }
  function stopClimb(){climbKind='';countdown=null}
  return {jobs,result,command,dungeons,watch,backToList,tickClear,tickPass,stopClimb,claimMain:onClaim=>receive('main',0,true,onClaim)};
}

export {activities};

// First-time field and menu guidance.
const nav=name=>'#nav [data-pane="'+name+'"]';
const command=name=>'[data-menu="'+name+'"]';

export const forgeTarget=(p,job)=>!job?.lesson&&job?.slot!=null?job.slot:forgeIndex(0,p.wear[0]);

export function forgeSupply(p,job){
  if(job.event!=='forge'||job.count>=job.goal||p.ore>=forgeFee(p,forgeTarget(p,job))||forgeState(p).ready)return '';
  if(canCollect(p.huntLoot)&&p.huntLoot.ore>0)return 'hunt';
  return showDungeon(p,'mine')?'mine':'gate';
}

// Only point at actions the player can take. All taps still go through the
// regular controls, including their costs, confirmations and disabled states.
export function firstStep(p,job,modal='',detail='',branch='0',{requested=false,walked=false,summoning=false}={}){
  if(!p.showHints||(!requested&&!firstMission(p,job)))return '';
  if(job.unlock){
    if(!job.growth)return '';
    // The order card explains the choice and has its own continue/defer
    // buttons. Only resume the hand once the player chooses to continue.
    if(!modal)return job.count>=job.goal?'#taskPay':'#guide';
    if(modal!=='character')return '';
  }
  // Keep the stop button usable and let an unattended run keep drawing.
  if(!modal&&summoning&&!requested)return '';
  const {goal,count,slot}=job,event=job.growth||job.event,home=section[event];
  const done=count>=goal,trial=Object.hasOwn(trials,event);
  if(done&&detailClaim(p,job,modal,detail))return '#claimDetail';
  if(job.discovery&&modal){
    if(done){
      if(event==='archiveBook'&&modal==='trialClear')return '[data-do^="claimOrder:"]';
      if(event==='bossTest'&&modal==='sparring')return '#close';
    }else{
      if(event==='companion'&&modal==='gear')return command('allySet');
      if(event==='fusion'&&modal==='gear'&&!detail)return command('merge');
      if(event==='fusion'&&detail==='merge')return command('combine');
      if(event==='archiveBook'&&modal==='dungeons')return '[data-do="trial:archive"].go';
      if(event==='archiveBook'&&modal==='trialInfo')return '[data-do^="archiveFight:"]';
      if(event==='pairGear'&&detail==='pairGear')return '[data-menu="keepPairGear"].green,[data-menu="applyPairGear"].green';
      if(event==='reroll'&&modal==='character')return command(branch==='2'?'roll':'char:2');
      if(event==='protect'&&modal==='character')return command(branch==='2'?'lock:'+job.line:'char:2');
      if(event==='bossTest'&&modal==='book')return '#openHall';
      if(event==='bossTest'&&modal==='sparring')return '[data-hall="boss"]';
    }
  }
  if(done){
    if(!modal)return !job.tutorial||walked?'#taskPay':'';
    if(modal==='dungeons'&&job.fundTraining&&event==='gold')return '[data-do="claimOrder:'+job.n+':gold"]';
    if(modal!==home&&!(trial&&modal==='dungeons'))return '';
    if(detail)return ['forge','art','learnable'].includes(detail)?'.popupClose':'';
    return inlineClaim(p,job,modal)?'#settle':'#close';
  }
  if(event==='seal'){
    if(!modal&&requested){
      if(job.route==='citadel')return nav('world');
      if(job.route==='daily')return nav('jobs');
      if(job.route==='char')return nav('character');
    }
    if(modal==='dungeons'&&job.route==='citadel')return '[data-do="citadel:'+job.floor+'"]';
    if((modal==='jobs'||modal==='dungeons')&&job.route==='daily')return '[data-do="claim:daily:'+job.daily+'"]';
    if(modal==='character'&&job.route==='char')return command(branch==='0'?'train:'+slot:'char:0');
    if(['dungeons','jobs','character'].includes(modal)&&!detail)return '#close';
    return '';
  }
  if(event==='level'&&detail==='learnable')return command('back');
  if(event==='level'&&(requested||!huntRoom(p))&&levelSource(p,false)==='hunt'){
    if(!modal)return '#huntChest';
    return modal==='hunt'?'#takeHunt':modal===home&&!detail?'#levelSource':'';
  }
  if(event==='level'&&requested){
    // "모두 받기" can fund the next level in the middle of an order. The
    // character tab is still live here. Closing first would drop the guide.
    if(modal==='jobs')return p.xp>=levelXP(p)?nav(home):readyXPQuest(p)?'[data-do^="claimAll:"]':'#close';
    if(p.xp<levelXP(p)){
      const source=levelSource(p,readyXPQuest(p));
      if(modal==='character'&&!detail)return source?'#levelSource':'#close';
      if(!modal&&source==='jobs')return nav('jobs');
      if(source==='tower')return '';
    }
  }
  if(event==='kill'||(event==='level'&&p.xp<levelXP(p)))return !modal&&!p.auto?'#auto':'';
  if(event==='stage')return !modal&&(requested||!p.challengeTaught)?'#challenge':'';
  if(trial){
    if(modal==='world')return '[data-do="dungeons"]';
    if(modal==='dungeons')return '[data-do="'+(job.sweep?'sweep:':'trial:')+event+'"]';
  }
  if(trainingTarget(job)>=0&&p.coins<fee(p,slot)){
    if(!chestGold(p)){
      if(!requested)return '';
      if(!modal)return nav(home);
      if(!showDungeon(p,'gold'))return '';
      if(modal==='dungeons')return '[data-do="trial:gold"]';
      return modal===home&&!detail&&branch==='0'?'#goldRoute':'';
    }
    if(!modal)return '#huntChest';
    if(modal==='hunt')return '#takeHunt';
    if(modal!==home||detail)return '';
    return branch==='0'?'#goldRoute':command('char:0');
  }
  // During a run the same field control stops summoning or opens a comparison.
  if(event==='draw'&&(summoning||p.summon.pending||p.stones<drawCost))return '';
  if(job.towerSwap&&modal==='book'&&!detail){
    return command(job.preset===p.preset?'detail:'+job.art:'preset:'+job.preset);
  }
  if(modal==='book'&&!detail){
    if(event==='pair')return '.pairOpen';
    if(event==='slotArt'||event==='artLevel')return command('detail:'+job.art);
    if(event==='mastery'){
      const id=rankedArts(p).find(i=>requirements(p,i).ready);
      return id===undefined?'':command('detail:'+id);
    }
  }
  if(event==='loadout'&&modal==='book'&&!detail){
    const id=rankedArts(p).find(i=>!assigned(p,i));
    return id===undefined?'':command('equip:'+id);
  }
  const supply=forgeSupply(p,job);
  if(supply){
    // Never make a paid/disabled button the only way out of a tutorial.
    // The player can ask for a supply route from the same unfinished order.
    if(!requested)return '';
    if(supply==='hunt')return !modal?'#huntChest':modal==='hunt'?'#takeHunt':'';
    if(supply==='gate')return !modal?'#challenge':'';
    if(!modal)return nav('world');
    if(modal==='world')return '[data-do="dungeons"]';
    if(modal==='dungeons')return '[data-do="trial:mine"]';
    return '';
  }
  // Guide the player to a free lesson, including newly unlocked starter arts.
  if(event==='arts'){
    const id=nextLesson(p,true)??(requested?nextLesson(p):undefined);
    if(id===undefined)return requested&&!modal?nav(home):'';
    if(modal===home&&!detail)return command('detail:'+id);
    if(modal===home&&detail==='art')return command('learnNow:'+id);
  }
  if(!modal)return event==='draw'?'#shop':home?nav(home):'';
  if(modal!==home)return '';
  if(detail){
    if((event==='bossSet'||event==='bossPair')&&detail===event)return command('useBossPlan:'+job.n);
    if(event==='towerWeapon'&&detail==='towerWeapon')return command('useTowerWeapon:'+job.weapon);
    if(event==='forge'&&detail==='forge')return command(forgeState(p).ready?'breakForge':'strike');
    if(event==='realm'&&detail==='ascended')return '.popupClose';
    if(event==='career'&&detail==='exam')return command('beginExam');
    if(event==='artLevel'&&detail==='art')return command((count?'upgrade:':'learnNow:')+job.art);
    if(event==='slotArt'&&detail==='art')return command('equip:'+job.art);
    if(event==='slotArt'&&detail==='place'){
      const index=job.towerSwap?job.replace:artPracticeSlot(p);
      return index<0?'':command('put:'+job.art+':'+index);
    }
    if(event==='pair'&&detail==='links')return command('pairEquip:'+pairs.findIndex(q=>q.id===job.art));
    if(event==='pair'&&detail==='pairPick')return command('pairConfirm:'+pairs.findIndex(q=>q.id===job.art));
    if(event==='mastery'&&detail==='art')return '[data-menu^="upgrade:"]';
    return '';
  }
  switch(event){
    case 'realm':return command(branch==='2'?'ascend':'char:2');
    case 'career':return command(branch==='3'?'exam':'char:3');
    case 'draw':return command('autoDraw');
    case 'level':return command(branch==='3'?'char:0':'levelUp');
    case 'attack':case 'health':case 'train':return command(branch==='0'?'train:'+slot:'char:0');
    case 'points':
      if(branch!=='1')return command('char:1');
      if(growthState(p).ready)return command('advanceGrowth');
      if(job.attribute!=null&&p.growthBreaks+1===(job.growthStage??2))return command('point:'+job.attribute);
      return '[data-menu^="point:"]';
    case 'forge':return command('forge:'+forgeTarget(p,job));
    case 'wear':return command('best');
    default:return '';
  }
}

// The first chapter can pay two orders together (e.g. learned + equipped).
// Preview the same settlement the button will make, without collecting it.
function receiptHint(p,job){
  const preview=introductory(p)&&job.cursor!=null&&claimable(job)
    ?claimGuidedOrder({...p,activities:structuredClone(p.activities)}):null;
  const paid=preview?.n===job.n&&preview?.alsoClaimed?preview:job;
  const loot=[paid.gold?'금화 '+fmt(paid.gold)+'냥':'',paid.xp?'경험치 '+fmt(paid.xp):'',
    paid.stones?'소환석 '+fmt(paid.stones)+'개':''].filter(Boolean).join(' · ');
  return {loot,extra:paid.alsoClaimed?.join(' · ')};
}

// Describe the control actually lit up, including detours to collect loot.
// The menu and the guide use the same prices, skill names and unlock rules.
export function guideCopy(p,job,key){
  if(key==='tranceCharge')return ['무아지경 · 기세 모으기','적을 연속으로 처치해 기세를 채워요.\n100%가 되면 눌러서 7초간 몰아쳐요!'];
  if(key==='trance')return ['전투 지령 · 무아지경 발동','연속 처치로 기세가 가득 찼어요.\n지금 누르면 7초간 적을 쓸어버려요!'];
  const {count,goal}=job,event=job.growth||job.event;
  const [action,arg]=key.split(':'),i=Number(arg);
  if(job.growth&&count<goal){
    if(event==='realm'){
      if(action==='guide')return [job.name+' 가능','관문을 깨서 새 경지가 열렸어요.\n지령을 눌러 돌파해 보세요.'];
      if(action==='ascend')return [job.name,'공격력과 체력이 4%씩 올라요.\n'+(job.rank===1?'추가 능력치 5줄도 열려요.':'금화는 들지 않아요.')];
    }
    if(event==='career'){
      const first=job.rank===1;
      if(action==='guide')return [job.name+' 시험 개방',first?'첫 장을 돌파했어요!\n사부 한 명을 골라 직업을 얻어요.':'사부에게 다시 도전하세요.\n한 직업만 '+job.rank+'단에 오르면 돼요.'];
      if(action==='exam')return [first?'직업을 선택하세요':job.name+' 시험',first?'위에서 원하는 직업을 고른 뒤\n아래 전직 시험을 눌러요.':'지금 선택한 사부와 겨뤄요.\n승급하면 모든 직업이 강해져요.'];
      if(action==='beginExam')return ['사부와 일대일 대련','60초 안에 사부를 쓰러뜨리세요.\n실패해도 다시 도전할 수 있어요.'];
    }
  }
  if(job.discovery){
    if(event==='companion'&&action==='gear')return ['장비 → 동료','장비를 열고 동료 탭을 찾아봐요.'];
    if(action==='eqpage')return ['동료 탭','동료를 골라 함께 사냥할 수 있어요.'];
    if(action==='ally')return ['부엉이 선택','부엉이의 무공과 동행 효과를 확인해요.'];
    if(event==='fusion'&&action==='gear')return ['장비 → 합성','같은 장비 3개를 모았어요.\n장비 아래쪽의 합성을 눌러 보세요.'];
    if(action==='merge')return ['장비 합성','어떤 장비를 얻을지 먼저 확인해요.'];
    if(event==='archiveBook'&&(action==='world'||action==='dungeons'))return ['강호 → 장경각','장경각에서 원하는 무공의 비급을 얻어요.'];
    if(event==='bossTest'&&(action==='book'||action==='openHall'))return ['무공 → 수련장','수련장에서 편성별로 피해량을 비교해요.'];
    if(action==='allySet')return ['부엉이와 동행','다음 무공을 더 빨리 써요.\n장비 → 동료에서 언제든 바꿀 수 있어요.'];
    if(action==='combine')return ['같은 장비 3개로 합성','모은 장비를 한 등급 올려요.\n합성 목록과 착용 변화를 확인하세요.'];
    if(action==='archiveFight')return ['장경각 첫 도전','금빛 비급을 1번부터 순서대로 누르고\n수호령을 처치하세요.'];
    if(action==='applyPairGear')return ['같은 문양 두 부위','표시된 장비를 함께 착용해요.\n기존 장비는 가방에 남아요.'];
    if(action==='keepPairGear')return ['세트 효과 비교','바뀌는 효과를 살펴보세요.\n지금 장비를 유지해도 지령이 완료돼요.'];
    if(action==='roll')return ['돌파 옵션 한 번 변경','잠그지 않은 줄만 바뀌어요.\n이번 변경은 '+optionFee(p)+'냥이에요.'];
    if(action==='lock')return [optionGrade(p,i)+'급 '+powerNames[i]+' 잠금','다음 변경에도 이 줄은 유지돼요.\n잠금 하나당 변경 비용이 20냥 늘어요.'];
    if(action==='boss')return ['두목전 피해 비교','보스전을 눌러 두 편성의 피해량과\n무공별 기여도를 비교해 보세요.'];
    if(event==='bossTest'&&action==='close')return ['보스전 비교 완료','시험 편성은 수련장에서만 써요.\n실전 편성은 그대로예요.'];
  }
  const part=forgeTarget(p,job);
  if(event==='forge'&&count<goal&&['challenge','world','dungeons','trial','huntChest','takeHunt'].includes(action)){
    const left=forgeFee(p,part)-p.ore;
    if(left>0){
      const hint=action==='challenge'?'관문을 돌파하거나 사냥 전리품을 받아요.':
        action==='huntChest'||action==='takeHunt'?'사냥 전리품에서 강화석 '+fmt(p.huntLoot.ore)+'개를 받아요.':
        '천철광산에서 낙석을 쳐내고 광맥을 깨세요.';
      return [forgeNames[part]+' 강화석 '+fmt(left)+'개 부족',hint+'\n모은 뒤 장비 강화로 돌아가요.'];
    }
  }
  const stat=powerNames[job.slot??0];
  const trial=trials[event==='seal'?job.kind:event];
  const tower=job.practice&&p.activities.journey?.goal===91;
  const lastTower=job.towerFloor===19;
  if(job.fundTraining||job.assist&&event==='gold'){
    const target=powerNames[job.stat]+' Lv.'+job.rank;
    if(job.assist&&['world','dungeons'].includes(action))return [job.name,target+'까지 '+fmt(job.shortage)+'냥이 부족해요.\n황금전에서 수련비를 마련해요.'];
    const need=target+'까지 '+fmt(job.shortage)+'냥 부족';
    if((action==='close'||action==='claimOrder')&&count>=goal)
      return [fmt(job.amount)+'냥 획득',job.shortage>0?'수련까지 '+fmt(job.shortage)+'냥 남았어요.\n보상을 받고 다음 지령을 확인해요.':'수련비를 다 모았어요.\n지령 보상을 받고 수련을 이어가요.'];
    if(action==='sweep')return [job.name,need+'\n열쇠 1개로 '+fmt(job.amount)+'냥을 받아요.','다음 층 도전은 열쇠 소모 없음'];
    if(action==='trial')return [job.name,need+'\n금빛 구간에서 금종을 울려요.','첫 돌파 보상 '+fmt(job.amount)+'냥'];
    if(event==='draw'&&(action==='shop'||action==='autoDraw'))
      return ['중복 장비 '+(goal-count)+'개 판매',need+'\n황금전으로 대신 채워도 돼요.',
        '최대 '+job.drawsLeft+'회 · 소환석 '+fmt(job.drawsLeft*drawCost)+'개'];
  }
  if(job.towerFloor===17&&event==='level'){
    if(action==='levelUp'){
      let cost=0;
      for(let level=p.level;level<goal;level++)cost+=levelXP({level});
      return ['연무탑 17층 준비 · Lv.'+goal,'레벨업 '+(goal-count)+'회 남았어요.\n필요 경험치 '+fmt(cost)];
    }
    if(action==='close'&&count>=goal)return ['17층 준비 완료','창을 닫고 지령 보상을 받은 뒤\n연무탑에 도전해요.'];
  }
  if(job.earlyTower&&event==='level'&&goal<160){
    const gate='10-'+(p.step%10+1);
    if(action==='levelUp')return [gate+' 재도전 · Lv.'+goal,'모은 경험치로 레벨을 올리고\n관문에 다시 도전해요.'];
    if(action==='close'&&count>=goal)return [gate+' 준비 완료','창을 닫고 지령 보상을 받아요.'];
  }
  if(job.towerLesson){
    const floor=job.towerFloor+'층 준비 · ';
    if(action==='levelUp')return [floor+'Lv.'+goal,'공격력과 체력을 높여요.\n필요 경험치 '+fmt(levelXP(p))];
    if(event==='points'&&['character','char','attribute'].includes(action))
      return [floor+growthNames[job.attribute]+' 성장',powerNames[job.attribute]+' 보너스를 높여요.\n성장 포인트 '+(goal-count)+'점을 투자해요.'];
    if(action==='close'&&count>=goal)return [job.towerFloor+'층 준비 완료','창을 닫고 지령 보상을 받아요.'];
  }
  if(event==='xp'&&job.retry&&action==='trial'){
    const r=job.retry;
    const hint=r.missed?'놓친 반격 '+r.missed+'회 · 고수가 회복해요.':
      r.perfect?'완벽한 반격 '+r.perfect+'회 · 직후 피해 +135%':'바늘이 돌아올 때도 받아칠 수 있어요.';
    return ['연무탑 '+goal+'층 재도전','‘곧!’에 준비, ‘지금!’에 한 번!\n'+hint,'지난 도전 · 고수 체력 '+r.left+'% 남음'];
  }
  if(job.finalBoss){
    if(action==='useBossPlan'){
      if(event==='bossSet'){
        const count=job.plan.cost.reduce((n,c)=>n+c.count,0);
        return [job.name,count?'여분 장비 '+count+'개로 부족한 부위를 합성해요.':'네 부위를 맞춰 고유 무공을 발동해요.'];
      }
      const up=job.plan.upgrade;
      return [job.name,up?books[up.art].name+' 강화 후 연결해요.':'두목에게 쓸 무공을 나란히 연결해요.'];
    }
    if(action==='close'&&count>=goal&&(event==='bossSet'||event==='bossPair'))
      return [event==='bossSet'?'세트 장착 완료':'무공 조합 완료','창을 닫고 지령 보상을 받아요.'];
    if(action==='levelUp')return ['10-10 준비 · Lv.'+goal,'공격력과 체력을 높여요.\n필요 경험치 '+fmt(levelXP(p))];
    if(['gear','forge','forgeSlot','strike'].includes(action)){
      const step=action==='strike'?'강화석 '+forgeFee(p,part)+'개 · 성공 확률 '+forgeOdds(p,part)+'%':'강화할 옥패를 선택해요.';
      return ['10-10 준비 · 옥패 +'+goal,'옥패를 강화해 무공을 더 자주 써요.\n'+step];
    }
  }
  if(event==='towerWeapon'&&action==='useTowerWeapon')
    return ['19층 준비 · '+job.name,job.fixed?'편성 '+(job.preset+1)+'의 무기만 바꿔요.\n기본 장비는 그대로 유지돼요.':'가방에서 더 강한 무기를 찾았어요.\n이전 무기는 가방에 남아요.'];
  if(job.towerSwap){
    const floor=job.towerFloor+'층';
    const name=books[job.art].name;
    if(action==='preset')return ['연무탑 편성 '+(job.preset+1)+' 선택','연무탑에서 쓰는 편성에\n'+name+' 장착을 준비해요.'];
    if(action==='detail')return [floor+' 준비 · '+name,'고수 한 명에게 피해를 집중해요.'];
    if(action==='equip'||action==='put'){
      const before=activeDeck(p)[job.replace];
      const slot=(job.replace+1)+'번 '+(before==null?'빈칸':books[before].name);
      const focus=job.art===30?'비검 네 자루가 고수 한 명을 노려요.':'고수에게 피해를 30% 더 줘요.';
      return [action==='put'?slot+' → '+name:floor+' 준비 · '+name,focus+'\n'+
        (action==='put'?'연결된 무공은 그대로 유지해요.':before==null?slot+'에 장착해요.':'교체할 무공 · '+slot)];
    }
    if(action==='close'&&count>=goal)return [floor+' 편성 완료',lastTower?'지령 보상을 받고 연무탑에 도전해요.':'지령 보상을 받고 다시 도전해요.'];
  }
  if(event==='points'&&job.promotion){
    const {stage,levels,total,filled}=growthState(p);
    if(action==='character'||action==='char')return [job.name,'여섯 능력치를 모두 채우고 승급해요.\n공격력과 체력이 함께 올라요.'];
    if(action==='point')return [growthNames[i]+' 채우기 · 성장 '+stage+'단계',
      '길게 눌러 '+(growthCap-levels[i])+'점을 투자해요.\n승급까지 '+(total-filled)+'점 남았어요.'];
    if(action==='advanceGrowth')return ['성장 '+(stage+1)+'단계 승급','육각형을 다 채웠어요. 승급하면\n공격력과 체력이 각각 +'+growthBonus+'% 올라요.'];
  }
  if(event==='points'&&job.attribute!=null){
    const name=growthNames[job.attribute],statName=powerNames[job.attribute];
    if(action==='character'||action==='char'){
      if(lastTower)return ['19층 준비 · '+name+' 성장',job.attribute===3?'감각을 올려 치명타가 터질\n확률을 높여요.':'내력을 올려 반격 직후에 주는\n치명타 피해를 키워요.'];
      const purpose=tower?'18층 고수에게 치명타를 더 자주 내요.':job.growthStage===3?'9-10 두목에게 치명타를 더 자주 내요.':job.attribute===3?'8-10 두목에게 치명타를 더 자주 내요.':'7-10 두목을 더 빨리 쓰러뜨릴 수 있어요.';
      return ['성장 · '+statName,'성장 탭에서 '+name+'에 투자해요.\n'+purpose];
    }
    if(lastTower&&action==='attribute')return ['19층 준비 · '+name+' 선택',name+'에 '+(goal-count)+'점을 더 투자해요.\n'+statName+' 보너스가 올라요.'];
    if(action==='attribute'&&p.growthBreaks)return [name+' 선택',statName+'을 높일 수 있는 칸이에요.'];
    if(action==='point'&&p.growthBreaks&&i===job.attribute){
      const left=goal-count,unit=i===3?'%p':'%';
      return [name+' · '+statName+' 성장','성장 보너스 +'+p.growth[i]*growthRate[i]+unit+' → +'+(p.growth[i]+left)*growthRate[i]+unit+'\n'+
        (left===1?'1점 더 투자하면 완료예요.':'길게 누르면 '+left+'점 투자 후 멈춰요.')];
    }
  }
  if(job.retryGate&&event==='draw'&&(action==='shop'||action==='autoDraw')){
    const left=goal-count;
    return [job.retryGate+' 재도전 · 장비 소환','소환석 '+fmt(left*drawCost)+'개 · '+left+'회 남음\n목표를 채우면 자동으로 멈춰요.'];
  }
  if(event==='draw'&&job.manuals&&(action==='shop'||action==='autoDraw')){
    const left=goal-count;
    return ['무공 강화용 공용 비급 '+job.manuals+'권','장비 소환 10회마다 1권을 받아요.\n'+left+'회 남음 · 소환석 '+fmt(left*drawCost)+'개'];
  }
  if(event==='seal'){
    const g=campaignGate(p);
    if(job.route==='citadel'&&['world','dungeons','citadel'].includes(action)){
      const explain=job.resume+'에 강호패 '+job.shortage+'개가 더 필요해요.';
      return [job.name+' · 강호패 +'+job.amount+'개',action==='citadel'?'금빛에 맞춰 파진을 누르세요.\n모인 적에게 무공을 쓰면 돼요.':explain+'\n강호에서 철패진에 도전하세요.','강호패 없이도 반복 도전 가능'];
    }
    const progress='던전 '+(g.dungeon?'완료':'0/1')+' · 일일 보상 '+g.missions+'/2';
    if(action==='sweep')return [trials[arg].name+' 소탕 · 열쇠 1개','던전 한 번과 일일 보상 두 건으로\n오늘의 강호패를 받아요.',progress];
    if(action==='trial')return [trials[arg].name+' 도전','다음 층을 깨면 던전 조건을 채워요.\n첫 도전에는 열쇠를 쓰지 않아요.',progress];
    if(action==='jobs')return ['오늘의 강호패 +'+job.amount+'개','일일 임무 두 건의 보상을 받고\n'+job.resume+' 지령을 이어가세요.',progress];
    if(action==='claim')return ['일일 임무 보상 받기',g.missions===1?'지금 받으면 강호패 '+job.amount+'개가 생겨요.':'일일 보상 두 건을 받으면\n강호패 '+job.amount+'개가 자동 지급돼요.',progress];
    if(action==='train')return ['일일 수련 1회',stat+' 수련 후 임무 보상을 받아요.\n금화 '+fmt(fee(p,i))+'냥을 써요.',progress];
    if(action==='close')return ['다음 단계 · '+job.name,'전장으로 돌아가 강호패 지령을 눌러요.',progress];
  }
  switch(action){
    case 'huntCap':{
      const {gate,remaining,level}=nextHuntRaise(p);
      const limit=huntLevel(p);
      const stored=p.level>=limit?'':p.huntLoot.xp||p.gifts?.away.xp?
        '아직 안 받은 사냥 경험치도 포함돼요.\n':'레벨업 전 경험치도 포함돼요.\n';
      return ['사냥 경험치 한도 Lv.'+limit,
        '적을 잡아도 경험치는 늘지 않아요.\n'+stored+
        '금화와 강화석은 계속 쌓여요.\n임무와 연무탑에서 경험치를 더 얻어요.',
        gate+' 돌파 시 한도 Lv.'+level+' · '+remaining+'관문 남음'];
    }
    case 'claimDetail':
    case 'settle':
    case 'guide':{
      const {loot,extra}=receiptHint(p,job);
      if(extra)return [job.name+' 완료!',extra+' 보상도 함께 받아요.\n'+loot];
      if(action==='guide')return [event==='kill'?'첫 지령 완료!':'지령 완료!',loot+'\n여기를 눌러 다음 지령을 열어요.'];
      return [job.name+' 완료!',loot+(introductory(p)?'\n받고 전장으로 돌아가요.':'')];
    }
    case 'auto':return ['자동 사냥','자동을 켜면 연우가 직접 적을 찾아\n무공을 써요.'];
    case 'firstChest':return ['첫 전리품이 모였어요!', '사냥 보상은 여기에 쌓여요.\n상자를 열고 ‘모두 받기’를 눌러요.'];
    case 'goldRoute':
    case 'levelSource':
    case 'huntChest':{
      if(event==='level'&&action==='levelSource'){
        const source=levelSource(p,readyXPQuest(p));
        if(source==='jobs'){
          const need='Lv.'+(p.level+1)+'까지 경험치 '+fmt(levelXP(p)-p.xp);
          return introductory(p)?[need,'임무에서 ‘모두 받기’를 눌러요.\n경험치를 받으면 레벨업을 이어가요.']:
            ['임무 경험치 받기',need+' 부족\n임무에서 ‘모두 받기’를 눌러요.'];
        }
        if(source==='tower')return ['연무탑에서 경험치 얻기','다음 층에 도전하거나\n깬 층을 소탕하고 돌아와요.'];
      }
      if(event==='level')return ['전리품 경험치 +'+fmt(p.huntLoot.xp),'상자에서 경험치를 받고\n캐릭터 화면으로 돌아가요.'];
      if(action==='goldRoute'&&!chestGold(p)){
        const need=fee(p,job.slot)-p.coins;
        return ['수련비 '+fmt(need)+'냥 부족','황금전에서 금화를 모은 뒤\n수련을 이어가요.'];
      }
      return ['전리품 금화 +'+fmt(p.huntLoot.coins)+'냥','모아 둔 금화를 먼저 받고\n수련을 이어가요.'];
    }
    case 'takeHunt':{
      if(event==='level')return ['경험치 +'+fmt(p.huntLoot.xp),'캐릭터 화면에서 받은 경험치로\n레벨을 올려요.'];
      const gap=trainingTarget(job)>=0?fee(p,job.slot)-p.coins-p.huntLoot.coins:0;
      return ['금화 +'+fmt(p.huntLoot.coins)+'냥',gap>0&&showDungeon(p,'gold')?
        '받고도 모자란 '+fmt(gap)+'냥은\n황금전에서 모을 수 있어요.':'상자에서 금화를 꺼내면\n능력치 수련에 쓸 수 있어요.'];
    }
    case 'shop':{
      const {level,next}=drawProgress(p);
      return ['장비 소환 Lv.'+level,(next?'연우 Lv.'+next+'에 자동 승급해요.':'최고 소환 레벨이에요.')+'\n톱니에서 비교 조건을 정해요.'];
    }
    case 'ascend':return ['경지 돌파','이미 깬 관문으로 경지를 올려요.\n돌파마다 공격력과 체력이 4% 올라요.'];
    case 'exam':return goal===1?['첫 직업을 선택해요','검객·권사·도사 중 하나를 골라요.\n사부를 이기면 그 직업으로 전직해요.']:
      [goal+'단 승급 시험','직업 하나만 '+goal+'단이 되면 돼요.\n승급하면 공격력과 체력이 올라요.'];
    case 'beginExam':return ['사부와 일대일 대련','60초 안에 사부를 이겨요.\n위험한 공격은 경공으로 피하세요.'];
    case 'pairEquip':{
      const q=pairs[i];
      return [q.name+' 조합 추천',books[q.id].name+' + '+books[q.partner].name+'\n'+
        (neededSlots(p,q)?'교체할 칸을 고르면 두 무공이 연결돼요.':'합치면 두 무공 대신 강력한 '+q.name+' 하나를 써요.')];
    }
    case 'pairSwap':{
      const id=activeDeck(p)[Number(key.split(':')[2])];
      const link=activePairs(p).find(q=>q.id===id||q.partner===id);
      if(link)return [books[id].name+' 교체',link.name+' 조합이 풀려요.\n마지막에 조합하기를 눌러 확정해요.'];
      return ['교체할 무공을 골라요', (count?'기존 조합을 살릴 칸을 골랐어요.':'이 칸에 새 조합을 넣어 봐요.')+'\n뺀 무공은 다시 장착할 수 있어요.'];
    }
    case 'pairConfirm':return [pairs[i].name+' 조합 완성','두 칸이 하나의 버튼으로 합쳐져요.\n두 무공을 강화할수록 더 강해져요.'];
    case 'autoDraw':return ['자동 소환 · 1회당 소환석 '+fmt(drawCost)+'개','지령을 끝내도 계속 소환해요.\n멈추려면 전장에서 ‘소환 중지’를 눌러요.'];
    case 'character':
      if(job.tutorial&&event==='attack')return ['지령 '+job.n+' · 공격력 수련','캐릭터를 열고 금화로\n공격력을 한 번 올려 봐요.'];
      if(event==='level')return ['캐릭터 Lv.'+goal+' 달성하기',p.level===1?'적을 잡으면 경험치가 쌓여요.\n캐릭터에서 직접 레벨을 올려요.':
        '레벨업에 쓸 경험치가 모였어요.\n캐릭터에서 레벨을 올려요.'];
      if(event==='points')return ['캐릭터 → 성장','아래 캐릭터를 눌러요.\n성장 탭에서 포인트를 써요.'];
      if(event==='career')return ['캐릭터 → 전직','전직 탭에서 사부에게 도전해요.'];
      if(['realm','reroll','protect'].includes(event))return ['캐릭터 → 돌파','돌파 탭에서 경지와 옵션을 확인해요.'];
      return [stat+' 수련','캐릭터에서 금화를 쓰면\n'+stat+' 수치를 높일 수 있어요.'];
    case 'levelUp':{
      if(lastTower)return ['연무탑 19층 준비 · Lv.160','감각과 내력에 쓸 점수를 모아요.\n다음 레벨에 필요한 경험치 '+fmt(levelXP(p))];
      if(tower&&goal===133)return ['연무탑 18층 준비 · Lv.133','감각에 쓸 성장 포인트를 모아요.\n필요 경험치 '+fmt(levelXP(p))];
      if(job.practice&&goal===128)return ['9-10 준비 · 목표 Lv.128','성장 3단계와 감각에 쓸 점수를 모아요.\n필요 경험치 '+fmt(levelXP(p))];
      if(job.practice&&goal===101)return ['8-10 준비 · 목표 Lv.101','치명타 확률을 높일 포인트를 모아요.\n필요 경험치 '+fmt(levelXP(p))];
      if(job.practice&&goal===80)return ['7-10 준비 · 목표 Lv.80','힘과 내력에 쓸 포인트를 모아요.\n필요 경험치 '+fmt(levelXP(p))];
      if(job.practice&&(goal===60||goal===68)){
        const reason=goal===60?'일곱 번째 무공 칸을 열어요.':'7-4의 네 무리를 빠르게 정리해요.';
        return ['레벨업 · 목표 Lv.'+goal,reason+'\n필요 경험치 '+fmt(levelXP(p))];
      }
      const reason=job.practice&&goal===30?'Lv.30에 여섯 번째 무공 칸이 열려요.':
        job.practice&&goal===31?'Lv.31부터 탄지신통을 배울 수 있어요.':
        job.practice&&goal===47?'Lv.47부터 태극검법을 배울 수 있어요.':'레벨을 올리면 성장 포인트를 받아요.';
      const step=introductory(p)&&goal>p.level+1?'목표 Lv.'+goal+'까지 '+(goal-p.level)+'번 올려요.':reason;
      return ['레벨업   Lv.'+p.level+' → Lv.'+(p.level+1),step+'\n경험치 '+fmt(levelXP(p))+' 소모  ·  성장 포인트 +1'];
    }
    case 'jobs':return event==='seal'?['임무 → 일일','일일 임무 보상을 받아 강호패를 모아요.']:['임무 보상 받기','완료한 임무에서 레벨업에 필요한\n경험치를 받을 수 있어요.'];
    case 'claimAll':return ['임무 보상 한 번에 받기','일일·주간·반복 보상을 함께 받아요.\n경험치를 모아 Lv.'+goal+'까지 올려요.'];
    case 'char':return event==='level'?['수련 탭','수련 탭에서 모은 경험치로\n레벨을 올릴 수 있어요.']
      :i===1?['성장 탭','여기서 성장 포인트를 써요.\n올릴 능력치를 선택해 보세요.']
      :i===2?['돌파 탭','여기서 경지를 올리고 돌파 옵션을 관리해요.']
      :i===3?['전직 탭','여기서 직업을 선택하고 시험에 도전해요.']
      :['수련 탭','여기에서 금화로 '+stat+'을 높여요.'];
    case 'train':{
      if(job.slot===i&&(job.retryGate||job.towerLesson||job.finalBoss||goal-count>1&&!firstMission(p,job))){
        let cost=0;
        for(let rank=p.training[i];rank<goal;rank++)cost+=trainingCost(rank,i);
        if(job.retryGate){
          const goalText=i===1||i===4?'적의 공격을 더 버텨요.':'시간 안에 적을 모두 쓰러뜨려요.';
          return [job.retryGate+' · '+stat+' Lv.'+goal,goalText+'\n총 '+fmt(cost)+'냥 · '+(goal-count>1?'길게 누르세요':'한 번 더 눌러요')];
        }
        if(job.towerLesson)return [job.towerFloor+'층 · '+stat+' Lv.'+goal,
          (i===1?'고수의 공격을 더 버텨요.':'반격 직후 치명타를 키워요.')+'\n'+
          '총 '+fmt(cost)+'냥 · '+(goal-count>1?'길게 누르세요':'한 번 더 눌러요')];
        if(job.finalBoss)return [stat+' 수련 · Lv.'+goal,
          (i===1?'두목의 공격을 더 버텨요.':'치명타로 시간을 줄여요.')+'\n'+
          '총 '+fmt(cost)+'냥 · '+(goal-count>1?'길게 누르세요':'한 번 더 눌러요')];
        if(tower&&i===3)return ['18층 준비 · 치명타 확률 Lv.'+goal,
          '반격 직후 치명타를 노려요.\n총 '+fmt(cost)+'냥 · 길게 누르세요'];
        if(job.practice&&job.event==='health')return ['체력 수련   Lv.'+p.training[i]+' → Lv.'+goal,
          '7-5 두목의 공격에 대비해요.\n목표까지 '+fmt(cost)+'냥 · 길게 눌러 수련'];
        return [powerNames[i]+' 수련   Lv.'+p.training[i]+' → Lv.'+goal,
          '목표까지 금화 '+fmt(cost)+'냥\n길게 누르면 목표에서 멈춰요.'];
      }
      return [powerNames[i]+' 수련   Lv.'+p.training[i]+' → Lv.'+(p.training[i]+1),
        '금화 '+fmt(fee(p,i))+'냥으로 한 단계 올려요.\n'+(goal-count===1?'이번 수련으로 지령이 끝나요.':'이번 목표는 수련 Lv.'+goal+'이에요.')];
    }
    case 'attribute':return [growthNames[i]+' 선택','다음 칸에 성장 포인트를 투자해요.'];
    case 'point':{
      const bonus=n=>'+'+n*growthRate[i]+([3,4].includes(i)?'%p':'%');
      return [growthNames[i]+'에 1점 투자',powerNames[i]+' 보너스 '+bonus(p.growth[i])+' → '+bonus(p.growth[i]+1)+'\n'+
        (goal-count===1?'한 번 더 투자하면 지령 완료예요.':'이번 목표는 성장 포인트 '+goal+'점 투자예요.')];
    }
    case 'advanceGrowth':return ['성장 승급','육각형을 다 채웠어요. 무료로 승급하면\n성장 포인트를 더 투자할 수 있어요.'];
    case 'challenge':return ['관문 돌파 · 제한 시간 '+timeLimit+'초','적을 모두 잡으면 다음 관문이 열려요.\n관문에서는 경험치를 바로 얻어요.'];
    case 'gear':
      if(event==='wear')return ['장비 → 자동 장착','장비에서 추천 장비를 한 번에 장착해요.'];
      if(event==='bossSet'||event==='pairGear')return ['장비 → 세트 비교','지령에서 추천하는 세트를 살펴보세요.'];
      if(event==='towerWeapon')return ['장비 → 무기 비교','연무탑 도전에 쓸 무기를 비교해요.'];
      return event==='forge'&&part!==0?
      [forgeNames[part]+' 강화','장비에서 '+forgeNames[part]+' 강화 단계를 올려요.']:
      ['무기 강화','관문에서 얻은 강화석으로\n무기의 공격력을 높여 봐요.'];
    case 'best':return ['자동 장착','추천 장비를 한꺼번에 장착해요.\n기존 장비는 가방에 남아요.'];
    case 'forge':return [forgeNames[part]+' 강화','강화를 눌러 '+forgeNames[part]+'의 능력치와\n필요한 강화석을 확인해요.'];
    case 'forgeSlot':return [forgeNames[part]+' 선택','같은 종류의 장비로 바꿔도\n강화 단계는 유지돼요.'];
    case 'strike':{
      const cost='강화석 '+forgeFee(p,part)+'개';
      if(job.retryGate){
        const effect=part===1?'최대 체력을 높여 더 오래 버텨요.':'공격력을 높여 제한 시간 안에 돌파해요.';
        return [job.retryGate+' · '+forgeNames[part]+' 강화 +'+goal,effect+'\n'+cost+' 소모 · 성공 확률 '+forgeOdds(p,part)+'%'];
      }
      if(job.practice&&p.activities.journey?.goal===90){
        const effect=job.equippedWeapon?'착용한 무기의 공격력을 높여요.':
          ['','방어구로 최대 체력을 높여요.','옥패로 무공을 더 자주 써요.','반지로 치명타 피해를 높여요.'][part];
        return [forgeNames[part]+' 강화 · 목표 +'+goal,effect+'\n'+cost+' 소모  ·  성공 확률 '+forgeOdds(p,part)+'%'];
      }
      if(job.practice&&part===1)return ['방어구 강화 · 목표 +'+goal,
        '7-5 두목에 대비해 최대 체력을 높여요.\n'+cost+' 소모  ·  성공 확률 '+forgeOdds(p,part)+'%'];
      if(job.practice&&(part===2||part===3))return [forgeNames[part]+' 강화 · 목표 +'+goal,
        (part===2?'무공을 더 자주 쓸 수 있어요.':'치명타 피해가 올라요.')+'\n'+cost+' 소모  ·  성공 확률 '+forgeOdds(p,part)+'%'];
      return [forgeNames[part]+' 강화   +'+p.forge[part]+' → +'+(p.forge[part]+1),
        cost+'를 써요.\n이번 강화 성공 확률은 '+forgeOdds(p,part)+'%예요.'];
    }
    case 'breakForge':return ['장비 강화 돌파','재료 없이 돌파할 수 있어요.\n모든 부위의 강화 한도가 올라요.'];
    case 'links':return ['무공 조합','편성 옆에서 조합할 무공을 확인해요.'];
    case 'book':
      if(event==='pair'||event==='bossPair')return ['무공 → 조합','무공을 열고 두 무공을 하나로 합쳐 봐요.'];
      if(event==='slotArt')return ['무공 → 장착',books[job.art].name+'을 선택해 편성에 넣어요.'];
      if(event==='mastery'||event==='artLevel')return ['무공 → 강화','무공을 선택하고 필요한 비급을 확인해요.'];
      return event==='loadout'?['무공 편성','방금 배운 무공을 빈칸에 넣으면\n전투에서 쓸 수 있어요.']:
      ['새 무공을 배워요','레벨과 장비 등 조건을 갖추면\n여기서 새 무공을 익힐 수 있어요.'];
    case 'put':{
      const id=activeDeck(p)[Number(key.split(':')[2])];
      const link=activePairs(p).find(q=>q.id===id||q.partner===id);
      return [books[i].name+' 장착',(link?link.name+' 조합이 풀려요.':'이 칸을 바꾸면 현재 조합을 유지해요.')+
        '\n뺀 무공은 다시 장착할 수 있어요.'];
    }
    case 'equip':{
      const slot=activeDeck(p).indexOf(null);
      if(event==='arts'&&count>=goal&&slot>=0)return [books[i].name+' 장착',(slot+1)+'번 빈칸에 넣으면 전투에서 써요.\n장착은 나중에 해도 돼요.'];
      if(job.practice&&i===seekerId&&slot>=0)return ['설영비검 장착',(slot+1)+'번 칸에 추적 무공을 넣어요.\n멀리 남은 적도 비검이 쫓아가요.'];
      if(job.practice&&i===0)return ['태극검법 장착','회전 검기로 주변 적을 함께 베어요.\n'+(slot<0?'바꿀 무공을 직접 골라요.':(slot+1)+'번 빈칸에 넣어 봐요.')];
      return [books[i].name+' 장착',slot<0?'바꿀 무공을 고르면 교체돼요.':
        (slot+1)+'번 빈칸에 넣으면 다음 전투부터\n'+books[i].name+'도 사용할 수 있어요.'];
    }
    case 'detail':return [books[i].name,'빨간 점이 뜨면 무공을 배우거나\n강화할 수 있어요.'];
    case 'learnNow':return [books[i].name+' 습득','먼저 무공을 익혀요.\n전투에 쓰려면 직접 장착해요.'];
    case 'upgrade':{
      const {need,left}=requirements(p,i);
      const cost=[need>left?'전용 비급 '+(need-left)+'권':'',left?'공용 비급 '+left+'권':''].filter(Boolean).join(' · ');
      if(event==='artLevel'){
        if(job.practice&&(i===0||i===seekerId)){
          const reason=i===0?'회전 검기로 주변 적을 함께 베어요.':'비검 다섯 자루로 흩어진 적을 노려요.';
          return [books[i].name+' 강화 · 목표 Lv.'+goal,reason+'\n'+cost+' 소모'];
        }
        const pair=pairs.find(q=>q.id===i||q.partner===i);
        return [books[i].name+' 강화 · 목표 Lv.'+goal,cost+' 소모\n'+(pair?pair.name+'에 쓰는 무공을 키워요.':'위력이 한 단계 올라요.')];
      }
      return [books[i].name+' 강화',cost+' 소모\n무공을 한 단계 강화해요.'];
    }
    case 'world':return [trial.name+' 도전','강호에서 '+trial.name+'에 들어가요.\n'+trial.goal+' · 보상 '+trial.reward];
    case 'dungeons':return [trial.name+' 입장','건물을 눌러 층과 보상을 확인해요.\n소탕할 때만 열쇠를 써요.'];
    case 'trial':{
      if(arg==='archive')return ['장경각','배운 무공을 골라 전용 비급을 얻어요.'];
      const run=dungeon(arg,p.activities.best[arg]+1);
      if(arg==='xp'&&run.level===17)
        return ['연무탑 17층 · 반격 타이밍','‘곧!’에 준비, ‘지금!’에 한 번 눌러요.\n지나쳤다면 돌아올 때 눌러요.','금빛 반격 · 2.25초간 피해 +135%'];
      if(arg==='xp'&&run.level===19)
        return [p.activities.journey?.goal===100?'10-10 준비 · 연무탑 19층':'연무탑 19층 · 받아치기',
          '‘곧!’에 준비, ‘지금!’에 한 번!\n놓치면 돌아올 때 눌러요.','완벽 반격 · 2.25초간 피해 +135%'];
      if(arg==='xp'&&run.level===18)return ['연무탑 18층 · 받아치기','‘곧!’에 준비하고 ‘지금!’에 눌러요.\n지나쳤다면 돌아올 때 눌러요.'];
      const prize=arg==='gold'?'금화 '+fmt(run.first)+'냥':trialLoot(run,run.first);
      const tactic={gold:'금빛 칸에서 금종으로 금고를 지켜요.',xp:'바늘이 금빛 칸에 오면 받아쳐요.',
        chase:'도적 셋을 포승줄로 묶어 처치해요.',mine:'낙석을 쳐내고 광맥 네 개를 깨요.'};
      return [run.name+' '+run.level+'층 · '+timeLimit+'초',tactic[arg]+'\n첫 돌파 보상 · '+prize];
    }
    case 'close':case 'back':
      if(action==='close'&&event==='level'&&count<goal){
        if(p.xp>=levelXP(p))return ['레벨업 가능','캐릭터에서 레벨을 올려요.'];
        const next=levelSource(p,false)==='tower'?'지령을 눌러 연무탑으로 가요.':
          !huntRoom(p)?levelHint(p,false):p.auto?'전장에서 사냥을 이어가요.':'전장에서 자동 사냥을 켜요.';
        return ['Lv.'+(p.level+1)+'까지 경험치 '+fmt(levelXP(p)-p.xp),'닫고 전장으로 돌아가요.\n'+next];
      }
      if(count<goal){
        if(event==='realm')return ['다음 경지로','결과를 닫고 경지 돌파를 다시 눌러요.\n'+titles[goal]+'까지 '+(goal-count)+'번 남았어요.'];
        if(event==='arts')return ['무공을 배웠어요','창을 닫고 다음 무공도 살펴봐요.'];
        if(event==='level'&&action==='back')return ['무공을 배웠어요','확인을 누르고 Lv.'+goal+'까지 키워 봐요.'];
        if(event==='level')return ['경험치가 도착했어요','창을 닫고 전리품 상자에서\n보너스 경험치를 받아요.'];
        return ['전리품이 왔어요','창을 닫고 전리품 상자에서\n수련에 쓸 금화를 꺼내요.'];
      }
      if(event==='draw')return ['장비 소환 성공!',p.summon.pending?'하단에서 다시 비교할 수 있어요.\n창을 닫고 지령 보상을 받아요.':'창을 닫고 전장 오른쪽에서\n지령 보상을 받아요.'];
      if(action==='back'&&event==='forge')return [forgeNames[part]+' 강화 성공!','같은 종류의 장비로 바꿔도\n강화 수치는 유지돼요.'];
      return [job.name+(event==='level'||job.slot!=null?' 달성!':' 완료!'),'창을 닫고 전장 오른쪽에서\n지령 보상을 받아요.'];
  }
  return [job.name,'밝게 표시된 곳을 눌러요.'];
}

// First visits after the opening use a dismissible hand. The normal order
// stays payable even if the player skips a lesson or has already done it.
export function firstPrompt(p,job){
  if(job.growth&&job.unlock)return p.showHints&&job.count<job.goal&&!p.orderHints?.[job.unlock]?job.unlock:'';
  if(!p.showHints||(p.round!==1&&!job.discovery)||job.count>=job.goal||job.unlock||job.tutorial)return '';
  if(job.route==='citadel'&&!p.activities.citadel&&!p.orderHints?.citadel)return 'citadel';
  let key=job.event;
  if(key==='forge'||key==='train'){
    const slot=key==='forge'?forgeTarget(p,job):job.slot;
    if((key==='forge'?p.forge:p.training)[slot]!==0)return '';
    key+=':'+slot;
  }else if(!job.discovery&&!['career','realm','slotArt','pair','artLevel','wear'].includes(key))return '';
  return p.orderHints?.[key]?'':key;
}

export function createOnboarding(view,p,state,stopInput){
  const trance=view.querySelector('#trance');
  const hand=view.querySelector('#guideHand'),panel=view.querySelector('#panel');
  const hint=view.querySelector('#taskHint'),route=view.querySelector('#xpRoute'),order=view.querySelector('#guide');
  const dismiss=hand.querySelector('#guideDismiss'),chest=view.querySelector('#huntChest');
  const speech=hand.querySelector('#guideSpeech'),title=speech.querySelector('strong'),copy=speech.querySelector('p');
  const badge=speech.querySelector('.guidePortrait span'),mentor=badge.textContent;
  const field=view.querySelector('#battle'),cap=view.querySelector('#huntCap'),gate=view.querySelector('#guideGate');
  let pending=false,last='',target=null,walked=0,requested=0,enteredMenu=false,capRequested=false,chestTip=false;
  const stop=()=>{
    target?.removeAttribute('aria-describedby');
    if(target===cap){
      cap.setAttribute('aria-expanded','false');
      schedule(); // Resume any pending order after the explanation.
    }
    capRequested=chestTip=false;target=null;hand.hidden=true;
  };
  cap.onclick=()=>{
    if(target===cap)stop();
    else capRequested=true;
    schedule();
  };
  // Returning players opt in for one order by tapping it. Do not replay the
  // mandatory tutorial, or block other actions while showing a reminder.
  function request(job,fromField=false){
    const {modal,summoning}=state();
    requested=p.showHints&&(fromField||!firstMission(p,job)||summoning)?job.n:0;
    enteredMenu=!!modal;
    schedule();
    if(!requested||!fromField)return false;
    // Never navigate on the player's behalf when a real entry point exists.
    const selector=firstStep(p,job,'','','0',{requested:true,summoning});
    const entry=selector&&view.querySelector(selector);
    return !!entry&&!entry.disabled&&!entry.closest('[hidden],[inert]')&&entry.getClientRects().length>0;
  }
  function dismissTip(){
    // The optional shortcut can sit between a required lesson and its
    // receipt. A dismissed tip consumes the click, so resume explicitly.
    const resume=target.classList.contains('newEquip');
    target.classList.remove('newEquip');
    requested=0;stop();
    if(resume)schedule();
  }
  // Keep the real button's click handler as the only place that spends,
  // awards or navigates. A tap on the painted glove forwards a single click.
  function guard(e){
    if(!target||e.target.closest('#feedback'))return;
    if(!target.isConnected||target.disabled||target.closest('[hidden],[inert]')){
      stop();schedule();return;
    }
    // A first draw must still let the player inspect odds and change filters
    // before committing any stones.
    if((target.id==='shop'||target.dataset.menu==='autoDraw')&&
       e.target.closest('#summonLevel,#summonSettings,.shopTools [data-menu]'))return;
    if(hand.classList.contains('onRequest')){
      if(e.type!=='click'||target.contains(e.target))return;
      // The next-stat shortcut and its node select the very same attribute.
      const menu=target.dataset.menu;
      if(menu==='exam'&&e.target.closest('[data-menu^="examPath:"]'))return;
      if(menu?.startsWith('attribute:')&&e.target.closest('button')?.dataset.menu===menu)return;
      if(e.target.closest('.touchPoint')){
        e.stopImmediatePropagation();e.preventDefault();target.click();return;
      }
      dismissTip();
      if(speech.contains(e.target)){e.stopImmediatePropagation();e.preventDefault()}
      return;
    }
    if(e.type==='click'&&target.contains(e.target)){
      const job=mainJob(p);
      if(job.tutorial&&job.count<job.goal)walked=job.n;
      return;
    }
    // Suppress drag and hold-to-train while teaching a single tap.
    e.stopImmediatePropagation();
    if(e.type!=='pointerdown')e.preventDefault();
    if(e.type==='click'&&e.target.closest('.touchPoint'))target.click();
  }
  for(const name of ['pointerdown','click','wheel','touchmove']){
    view.addEventListener(name,guard,{capture:true,passive:false});
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('keydown',e=>{
    if(!target||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('#note,#feedback'))return;
    if(hand.classList.contains('onRequest')){
      if(e.code==='Escape'){
        e.stopImmediatePropagation();e.preventDefault();
        dismissTip();
      }
      return;
    }
    e.stopImmediatePropagation();
    if(!['Tab','Enter','Space'].includes(e.code))return;
    e.preventDefault();
    if(e.code==='Tab')target.focus({preventScroll:true});
    else if(!e.repeat)target.click();
  },true);
  // The landscape character sheet scrolls underneath a fixed tab row.
  // Expose the entire action before locking input, without moving the page.
  function reveal(button,scale){
    let rect=button.getBoundingClientRect();
    for(let area=button.parentElement;area&&area!==view;area=area.parentElement){
      if(area.scrollHeight<=area.clientHeight+1||!['auto','scroll'].includes(getComputedStyle(area).overflowY))continue;
      const clip=area.getBoundingClientRect(),rail=area.querySelector(':scope > .rail');
      const bottom=rail&&!rail.contains(button)&&getComputedStyle(rail).position==='sticky'
        ? Math.min(clip.bottom,rail.getBoundingClientRect().top) : clip.bottom;
      if(rect.top<clip.top-1||rect.bottom>bottom+1){
        area.scrollTop+=(rect.top+rect.bottom-clip.top-bottom)/(2*scale);
        rect=button.getBoundingClientRect();
      }
    }
    return rect;
  }
  function explain(job,frame,scale,x,y,w,h,above,point){
    const key=target.id||target.dataset.menu||target.dataset.pane||target.dataset.do||target.dataset.hall;
    const charging=target===trance&&trance.dataset.state==='building';
    const [heading,message,next]=guideCopy(p,job,chestTip?'firstChest':charging?'tranceCharge':key);
    // Inside menus the field order is hidden. Reuse the portrait label so
    // the objective stays identifiable without adding a new row.
    const lesson=introductory(p)&&!job.unlock&&!chestTip&&target!==cap&&target!==trance;
    const label=target.classList.contains('newEquip')?'선택':
      lesson&&!heading.startsWith('지령 ')?'지령 '+job.n:mentor;
    if(badge.textContent!==label)badge.textContent=label;
    hand.classList.toggle('hasNote',!!next);
    gate.hidden=!next;
    if(next&&gate.textContent!==next)gate.textContent=next;
    if(title.textContent!==heading)title.textContent=heading;
    if(copy.textContent!==message)copy.textContent=message;
    // Use the field's safe area, not the window. Reserve the moving glove's
    // full reach when a button is too close to an edge to use the other side.
    const safe=field.getBoundingClientRect(),feedback=view.querySelector('#feedback')?.getBoundingClientRect();
    const left=(safe.left-frame.left)/scale+16;
    // The floating feedback control stays clickable over the tutorial.
    const right=feedback?.width?(feedback.left-frame.left)/scale-12:(safe.right-frame.left)/scale-16;
    speech.style.maxWidth=right-left+'px';
    const top=(safe.top-frame.top)/scale+15,bottom=(safe.bottom-frame.top)/scale-15;
    const width=speech.offsetWidth,height=speech.offsetHeight;
    const center=x+w/2,bx=Math.max(left,Math.min(right-width,center-width/2));
    let upper=y-height-(point?42:above?108:23);
    // An optional bottom-menu tip must leave the comparison / stop button
    // and both members of the challenge row reachable in portrait mode.
    if(target.dataset.pane&&(state().summoning||p.summon.pending)){
      for(const id of ['#summonTools','#huntChest','#challenge']){
        const rect=view.querySelector(id)?.getBoundingClientRect();
        if(rect?.width&&rect.top<frame.top+y*scale&&rect.right>frame.left+bx*scale&&rect.left<frame.left+(bx+width)*scale)
          upper=Math.min(upper,(rect.top-frame.top)/scale-height-26);
      }
    }
    let lower=y+h+(point?42:above?23:108);
    // Never put the bubble over the adjacent reward or dismiss button.
    // The art dialog, for example, offers both "장착" and "보상 받고 닫기".
    const exit=target.closest('.popupBody')?.parentElement.querySelector('.dialogExit,.popupClose');
    const close=target.closest('#content')&&panel.querySelector('#close:not([hidden])');
    if(close){
      const rect=close.getBoundingClientRect();
      const clear=(rect.top-frame.top)/scale-height-20;
      if(clear>=top&&rect.bottom>frame.top+upper*scale&&rect.left<frame.left+(bx+width)*scale)upper=Math.min(upper,clear);
    }
    // Keep the growth animation visible above the sheet and the new art
    // or fused gear visible inside a short results dialog. Don't point the
    // tail at the intervening red X when using the space below that dialog.
    const result=exit&&(target.id==='claimDetail'||target.dataset.menu==='beginExam');
    if(result)lower=Math.max(lower,(exit.getBoundingClientRect().bottom-frame.top)/scale+20);
    const below=upper<top||lower+height<=bottom&&(target.id==='settle'||result||
      !exit&&!point&&above&&target.id!=='challenge'&&target!==chest);
    speech.classList.toggle('below',below);
    speech.classList.toggle('detached',below&&!!result);
    speech.style.left=bx-x+'px';
    speech.style.top=Math.max(top,Math.min(bottom-height,below?lower:upper))-y+'px';
    speech.style.setProperty('--tip',Math.max(30,Math.min(width-30,center-bx))+'px');
  }
  function update(){
    pending=false;
    const {active,modal,summoning}=state();
    const canExplain=active&&!modal&&!cap.hidden&&!document.hidden;
    if(!canExplain)capRequested=false;
    if(!active||(!p.showHints&&!capRequested)){requested=0;hint.hidden=true;stop();return}
    const job=mainJob(p),dialog=view.querySelector('.itemVeil');
    const guideFinish=(requested&&modal)||job.discovery||job.fundTraining||job.retryGate||job.towerLesson||job.finalBoss||job.attribute!=null||job.promotion||job.towerFloor===17||job.towerFloor===19||(job.practice&&[90,91].includes(p.activities.journey?.goal));
    if((!modal&&enteredMenu)||requested!==job.n||(job.count>=job.goal&&!guideFinish))requested=0;
    if(requested&&modal)enteredMenu=true;
    const waiting=p.showHints&&(job.event==='level'||job.fieldStudy)&&job.count<job.goal&&p.xp<levelXP(p)&&route.hidden;
    hint.hidden=!waiting;
    if(waiting)hint.textContent=levelHint(p,firstMission(p,job));
    // The armor lesson normally starts while the first auto-draw is running.
    // Make that hint dismissible, so the player can always stop the draw.
    const inDraw=summoning||!!p.summon.pending;
    const duringDraw=inDraw&&job.tutorial&&job.count<job.goal&&job.event!=='draw';
    const autoKey=duringDraw?'draw:'+job.n:'';
    const suggest=!requested&&!modal&&!dialog&&!document.hidden&&
      (duringDraw&&!p.orderHints?.[autoKey]?autoKey:!p.summon.pending&&firstPrompt(p,job));
    const selector=firstStep(p,job,modal,dialog?.dataset.detail,panel.dataset.branch,
      {requested:!!requested||!!suggest,walked:walked===job.n,summoning:inDraw});
    const fx=view.querySelector('.menuFx,.artResult,.questPrize');
    if(fx){
      observer.observe(fx.parentElement,{childList:true});
      stop();return;
    }
    const root=dialog||view;
    let el=selector&&root.querySelector(selector);
    // The hall replaces its loading row asynchronously after the simulations.
    if(modal==='sparring'&&job.event==='bossTest'&&selector&&!el){
      const hall=root.querySelector('.trainingHall');
      if(hall)observer.observe(hall,{childList:true});
    }
    if(selector==='#settle'&&el?.hidden)el=view.querySelector('#close');
    if(modal==='dungeons'&&!el&&selector){
      const kind=job.event==='seal'?job.kind:job.event==='archiveBook'?'archive':job.event==='forge'?'mine':job.event;
      el=root.querySelector('[data-do="dungeons:'+kind+'"]');
    }
    if(selector===command('allySet')){
      const owl=root.querySelector(command('ally:2'));
      if(!owl)el=root.querySelector(command('eqpage:1'));
      else if(owl.getAttribute('aria-pressed')!=='true')el=owl;
    }
    if(!el&&selector?.startsWith('[data-menu="forge:'))el=root.querySelector('[data-menu^="forge:"]');
    if(job.event==='pair'&&dialog?.dataset.detail==='pairPick'&&el?.disabled){
      const index=pairs.findIndex(q=>q.id===job.art);
      const suggestion=pairSpareSlots(p,pairs[index]).find(n=>
        root.querySelector(command('pairSwap:'+index+':'+n))?.getAttribute('aria-pressed')==='false');
      el=suggestion==null?null:root.querySelector(command('pairSwap:'+index+':'+suggestion));
    }
    if(!el&&job.event==='points'&&selector?.includes('point:')){
      const i=job.attribute!=null&&p.growthBreaks+1===(job.growthStage??2)?job.attribute:growthState(p).levels.findIndex(n=>n<growthCap);
      el=root.querySelector('.growthNode'+command('attribute:'+i));
    }
    if(selector===command('strike')){
      const part=root.querySelector(command('forgeSlot:'+forgeTarget(p,job)));
      if(part?.getAttribute('aria-pressed')==='false')el=part;
    }
    // Offer one skippable shortcut on the newly learned art, never on a replacement.
    if(job.event==='arts'&&dialog?.dataset.detail==='art'&&dialog.querySelector('[data-menu^="equip:"]')){
      el=job.count>=job.goal&&activeDeck(p).includes(null)&&dialog.querySelector('.newEquip')||el;
      if(!el){stop();return}
    }
    // Wait for an active tutorial step to finish. Reopening the badge works
    // even if automatic mission guidance has been turned off.
    if(canExplain&&!dialog&&(capRequested||(!p.huntCapTaught&&(!target||!el))))el=cap;
    // Defer the one-time, dismissible tip behind combat, rewards and all
    // active tutorial fingers. Never switch or pay the underlying order.
    chestTip=!el&&!modal&&!dialog&&!summoning&&!document.hidden&&job.count<job.goal&&
      !chest.hidden&&(chestTip||firstChest(p));
    if(chestTip)el=chest;
    // Explain the button on its first appearance between orders. A player
    // can return to the field with partial charge after the first gate.
    if(!el&&!modal&&!dialog&&!requested&&!summoning&&!document.hidden&&
        p.round===1&&(!p.tranceTaught||target===trance)&&!trance.hidden&&!p.summon.pending&&
        (trance.dataset.state==='ready'||trance.dataset.state==='building'&&introductory(p)))el=trance;
    const button=el&&el.closest('button');
    if(!button||button.disabled||button.closest('[hidden],[inert]')){stop();return}
    // Use the actual scaled target, even inside the scrollable sheets and
    // full-screen dialogs. The portrait preview can be offset on both axes.
    const frame=view.getBoundingClientRect(),scale=frame.width/parseFloat(view.style.width);
    const rect=reveal(button,scale);
    if(!rect.width||!rect.height){stop();return}
    const x=(rect.left-frame.left)/scale,y=(rect.top-frame.top)/scale;
    const w=rect.width/scale,h=rect.height/scale;
    const above=y+h/2>frame.height/scale*.56;
    const right=x+w/2>frame.width/scale*.5;
    const pay=el.id==='taskPay',point=button.dataset.menu?.startsWith('point:');
    const px=button===cap ? .82 : point ? .11 : w<90 ? .5 : right ? .73 : .27;
    const py=point ? .5 : pay ? .9 : above ? .19 : .81;
    const hit=document.elementsFromPoint(rect.left+rect.width*px,rect.top+rect.height*py).find(node=>!hand.contains(node));
    if(!button.contains(hit)){stop();return}
    const radius=getComputedStyle(button).borderRadius;
    Object.assign(hand.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',
      borderRadius:radius==='0px'?'15px':radius});
    hand.style.setProperty('--touch-x',px*100+'%');
    hand.style.setProperty('--touch-y',py*100+'%');
    hand.style.setProperty('--tilt',(point?81:(above?149:28)*(right?1:-1))+'deg');
    hand.classList.toggle('onClaim',pay);
    if(suggest&&selector&&button===el&&el!==cap&&!chestTip&&el!==trance){
      requested=job.n;enteredMenu=false;
      p.orderHints={...p.orderHints,[suggest]:true};
      save(p);
    }
    const teachingCap=button===cap;
    const optional=teachingCap||chestTip||button===trance||!!requested||button.classList.contains('newEquip');
    hand.classList.toggle('onRequest',optional);
    dismiss.hidden=!optional;
    dismiss.setAttribute('aria-label',teachingCap?'사냥 한도 안내 닫기':chestTip?'전리품 안내 닫기':'지령 안내 닫기');
    if(target!==button){
      if(!target&&!teachingCap)stopInput();
      target?.removeAttribute('aria-describedby');
      cap.setAttribute('aria-expanded',String(teachingCap));
      target=button;
      target.setAttribute('aria-describedby','guideSpeech');
    }
    hand.hidden=false;
    explain(job,frame,scale,x,y,w,h,above,point);
    if(button===trance&&!p.tranceTaught){p.tranceTaught=true;save(p)}
    if(button===chest&&!p.huntChestTaught){p.huntChestTaught=true;save(p)}
    if(teachingCap){
      capRequested=true;
      if(!p.huntCapTaught){p.huntCapTaught=true;save(p)}
    }
  }
  function schedule(){
    if(!pending){pending=true;requestAnimationFrame(update)}
  }
  // The game ticks continuously. Re-measure only on a menu/layout change or
  // when the mission or an actionable resource changes, never per frame.
  const observer=new MutationObserver(schedule);
  observer.observe(view,{childList:true});
  observer.observe(view.querySelector('#content'),{childList:true});
  view.addEventListener('scroll',schedule,true);
  view.addEventListener('click',schedule,true);
  view.addEventListener('animationend',e=>{if(['missionPop','liftIn'].includes(e.animationName))schedule()});
  view.addEventListener('transitionend',e=>{if(e.propertyName==='scale')schedule()});
  document.fonts.ready.then(schedule);
  function sync(job){
    const {active,summoning}=state();
    const blocked=job.event==='draw'?summoning||!!p.summon.pending||p.stones<drawCost:
      job.event==='forge'?forgeSupply(p,job):
      job.route==='char'&&job.slot!=null&&p.coins<fee(p,job.slot)&&!canCollect(p.huntLoot);
    const key=[active,summoning,!!p.summon.pending,blocked,job.n,job.event,job.slot,job.route,job.daily,job.count>=job.goal,p.auto,canCollect(p.huntLoot),p.xp>=levelXP(p),p.showHints,p.showMap,
      cap.hidden,!p.tranceTaught&&trance?.dataset.state==='ready',p.step,route.hidden,hint.hidden?0:p.xp,hint.hidden||!p.huntLoot.xp?0:p.huntLoot.kills].join('/');
    if(key!==last){
      last=key;
      order.classList.toggle('withHint',p.showHints&&!!section[job.event]&&job.count<job.goal&&!blocked&&
        (job.event!=='level'||p.xp>=levelXP(p))&&job.route!=='entry');
      schedule();
    }
  }
  return {schedule,sync,request,get guided(){return requested},get busy(){return !!target&&target!==cap&&!(requested&&!enteredMenu&&state().summoning)}};
}
