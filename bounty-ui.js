import {mantle} from './bounty-art.js';
import {avatar} from './actors.js';
import {targets,auras,bountyOpen,bountyRun,wanted,prizeStones,readBounty,finishBounty,equipBounty} from './bounty.js';

const face=id=>`<i class="wantedFace" style="--x:${id%3*50}%;--y:${id<3?0:100}%" aria-hidden="true"></i>`;
const time=ms=>(ms/1000).toFixed(2)+'초';
const button=(op,text,color='')=>`<button class="go ${color}" data-do="bounty:${op}">${text}</button>`;
const foot=(...buttons)=>'<div class="foot">'+buttons.join('')+'</div>';
const stones=n=>`<span class="bountyStones"><i class="crystal"></i>소환석 ${n.toLocaleString('ko-KR')}개</span>`;
const tag=title=>'〈'+title+'〉';
const entry='마교 잔당 추적전';
const souls=n=>`<span class="soulCount"><i class="soulOre"></i>마혼석 ${n}개</span>`;

export function bountyMenu({p,show,content,say,sound,save,refresh,launch,workshop}){
  let selected=null,pending=null;
  function home(id=selected,error=''){
    if(!bountyOpen(p))return;
    pending=null;
    const s=readBounty(p.bounty),ids=wanted(s.week);
    const count=Object.keys(s.best).length;
    selected=ids.includes(id)?id:ids.find(i=>!s.best[i])??ids[0];
    const t=targets[selected],best=s.best[selected],has=s.titles.includes(selected);
    const cards=ids.map(i=>`<button data-do="bounty:select:${i}" aria-pressed="${i===selected}" class="poster${s.best[i]?' caught':''}">
      ${face(i)}<strong>${targets[i].name}</strong><small>${s.best[i]?'✓ '+time(s.best[i]):targets[i].weak}</small></button>`).join('');
    show('bounty',entry,`<div class="huntBoard">
      <div class="huntRow"><b>이번 주 토벌　${count} / 3</b><span>월요일 0시 교체</span></div>
      <div class="posters">${cards}</div>
      <div class="huntDossier">
        <div class="huntRow"><strong>${t.place} · ${t.name}</strong><span>45초</span></div>
        <p><b>${t.skill}</b>　${t.attack}</p>
        <div class="huntWeak"><b>약점　${t.cue}</b><p>${t.tip}</p><small>성공 시 3.2초간 기본 피해의 2.4배</small></div>
        <div class="huntPrize">${best?'이번 주 최고 기록　'+time(best):'주간 첫 토벌　'+stones(prizeStones)+' · '+souls(1)}${has?'':'<br>칭호 '+tag(t.title)}</div>
      </div>
      <div class="huntRow huntCollection"><span>${count===3?'이번 주 토벌 완료':s.clears<auras.length?'세 명 토벌 시 외형 획득<br><b>'+auras[s.clears]+'</b>':'외형 모두 획득'}</span>
        <button data-do="bounty:rewards" class="forgeLink">칭호 · 외형  ›</button></div>
      <button class="workshopLink" data-do="bounty:craft">${souls(s.souls)}<small>세 명 토벌 시 1개 추가</small><b>장비 제작 ›</b></button>
      ${error?'<p class="huntError">'+error+'</p>':''}
      </div>`+foot('<button data-do="dungeons" class="go secondary">강호</button>',button('fight:'+selected,best?'기록 도전':'도전','green')));
  }
  function collection(){
    const s=readBounty(p.bounty);
    const item=(type,id,icon,name,need,owned)=>`<button class="huntLook" data-do="bounty:${type}:${id}" ${owned?'':'disabled'} aria-pressed="${s[type]===id}">
       ${icon}<span>${name}<small>${owned?s[type]===id?'착용 중 · 해제':'착용':need}</small></span></button>`;
    show('bounty','추적전 · 칭호와 외형',`<div class="huntBoard">
      <div class="huntRow"><b>칭호</b><span>각 두목 첫 토벌</span></div>
      <div class="huntLooks">${targets.map(t=>item('title',t.id,face(t.id),t.title,t.name+' 토벌',s.titles.includes(t.id))).join('')}</div>
      <div class="huntRow"><b>외형</b><span>세 명을 모두 잡은 주　${s.clears}회</span></div>
      <div class="huntLooks auras">${auras.map((a,i)=>item('aura',i,`<canvas data-aura="${i}" width="220" height="156"></canvas>`,a,'누적 '+(i+1)+'주',s.clears>i)).join('')}</div>
      <p class="lookTip">칭호는 기본 전장에서, 외형은 전투 중에 보여요.<br>전투력은 그대로예요.</p></div>`+foot(button('home','추적전으로')));
    const views=[...content.querySelectorAll('[data-aura]')];
    const pose=document.createElement('canvas');pose.width=132;pose.height=134;
    avatar(pose,p.skin,4,0,'skin');
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last=-100;
    function animate(t){
      if(!views[0]?.isConnected||!views[0].getClientRects().length)return;
      if(t-last>=50){
        for(const view of views){
          const c=view.getContext('2d');
          c.clearRect(0,0,220,156);
          c.save();c.scale(1.23,1.23);
          mantle(c,Number(view.dataset.aura),110/1.23,137/1.23,t/1000,still);
          c.restore();c.drawImage(pose,44,7);
        }
        last=t;
      }
      if(!still)requestAnimationFrame(animate);
    }
    animate(0);
  }
  function result(run,won,detail){
    const t=targets[run.id],s=readBounty(p.bounty);
    const rotated=s.week!==run.week;
    const r=won&&!rotated?finishBounty(p,run,detail.elapsed,save):null;
    pending=won&&!rotated&&!r?{run,detail}:null;
    let desc='';
    if(rotated)desc='이번 주 상대가 바뀌었어요. 지난주 기록과 보상은 남지 않아요.';
    else if(pending)desc='저장하지 못했어요. 저장 공간을 확보한 뒤 다시 눌러 주세요.';
    else if(r){
      desc=[r.first?stones(r.bonus)+' · '+souls(r.earned):'주간 최고 기록　'+time(r.best),r.title?'칭호 '+tag(t.title)+' 획득':'',
        r.full?'이번 주 세 명 모두 토벌!':'',r.aura!==null?'새 외형　'+auras[r.aura]:''].filter(Boolean).join('<br>');
      refresh();sound(r.first?'up':'ui');
    }else desc=`<b>${t.cue}</b><p>${t.tip}</p>`;
    const actions=rotated?button('next','이번 주 추적전'):pending?button('discard','저장 포기','secondary')+button('save','다시 저장','green'):
      button(won?'next':'home','추적전','secondary')+(won&&r.first?button('craft','장비 제작','green'):button('fight:'+t.id,'재도전','green'));
    show('bounty',won?'토벌 성공':'추적 실패',`<div class="huntBoard">
      <div class="huntEnd ${won?'success':''}">${face(t.id)}<div>
        <small>${won?(r?.record?'이번 주 최고 기록':'토벌 완료'):detail.reason||'시간 초과'}</small><strong>${t.name}</strong>
        ${won?time(detail.elapsed*1000):'남은 체력 '+detail.hp+'%'}</div></div>
      <div class="huntRow"><b>약점 공략　${detail.breaks} / ${detail.attempts}회</b><span>${t.skill}</span></div>
      <div class="huntWeak verdict">${desc}</div></div>`+foot(actions),!pending);
  }
  function command(key){
    const [,op,raw]=key.split(':'),id=Number(raw);
    if(pending&&op==='discard')return home();
    if(!bountyOpen(p)||pending&&op!=='save')return;
    if(op==='save'&&pending)return result(pending.run,true,pending.detail);
    if(op==='home'||op==='next'||op==='select')return home(op==='home'?selected:op==='next'?null:id);
    if(op==='craft')return workshop();
    if(op==='rewards')return collection();
    if(op==='title'||op==='aura'){
      if(!equipBounty(p,op,p.bounty[op]===id?null:id,save))return say('저장 공간을 확인해 주세요.');
      sound('up');collection();return;
    }
    if(op==='fight'&&id===selected){
      const run=bountyRun(p,id);
      if(!run)return home(null,'이번 주 상대가 바뀌었어요.');
      const btn=content.querySelector('[data-do="'+key+'"]');
      if(btn){btn.disabled=true;btn.textContent='준비 중…'}
      launch(run);
    }
  }
  return {home,result,command};
}
