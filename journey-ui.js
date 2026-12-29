import {activeDeck,books} from './codex.js';
import {journeyWeek,journeyOpen,changeJourney,expedition,mapFor,paths,scrolls,scrollName,trails,orePrize,travelLoadout,isBattle,studyCost,choices} from './journey.js';
import {presetFor} from './tactics.js';
import {loadRival,portraitRival} from './rival-art.js';
import {regalia} from './journey-art.js';
import {avatar} from './actors.js';

const gild=n=>n.toLocaleString('ko-KR');
const secondsText=ms=>(ms/1000).toFixed(1)+'초';
const pct=n=>Math.max(1,Math.round(n*100))+'%';
const emblem=n=>`<i class="glyph g${books[n].icon}" title="${books[n].name}"></i>`;
const glyph=k=>emblem(scrolls[k].id??scrolls[k].icon);
const click=(op,text,style='',disabled=false)=>`<button class="${style}" data-do="journey:${op}" ${disabled?'disabled':''}>${text}</button>`;
const go=(op,text,style='green',disabled=false)=>click(op,text,'go '+style,disabled);
const sky=map=>`--x:${map%2*100}%;--y:${Math.floor(map/2)*25}%`;
const currency=n=>`<i class="drop gold"></i>엽전 ${n}`;
const help='월요일 0시 갱신 · 한국 시간';
const forgeIcon='<i class="drop ore"></i>';
const prize=`별철 1개 · 강화석 ${orePrize}개`;
const modeInfo=['5장 기준','8장 기준','10장 기준'];
const hues=['gold','ice','plum','jade'];
export function travelEntry(p){
  const open=journeyOpen(p),s=p.journey,now=s?.week>=journeyWeek()?s:null;
  const final=mapFor(journeyWeek()).at(-1)[0];
  const badge=!open?'5-10 돌파 후':now?.run?((now.run.step+1)+' / 7 · 이어가기'):now?.claimed?'완주 · 다시 도전':'여정 시작';
  return `<button class="journeyEntry" style="${sky(final.map)}" data-do="journey:home" ${open?'':'disabled'}>
    <span><small>주간 모험</small><strong>강호행</strong></span><b>${badge}${open?' ›':''}</b></button>`;
}

function landscape(s){
  const r=s.run,route=mapFor(s.week),final=route.at(-1)[0],step=r?.step??0;
  const x=[8,22,36,50,64,78,92],y=[54,37,53,30,46,20,30];
  const line=x.map((a,i)=>a*4+','+y[i]).join(' ');
  const points=x.map((a,i)=>`<i class="${i===step?'now':i<step?'done':''}" style="left:${a}%;top:${y[i]}%">${i<step?'✓':i+1}</i>`).join('');
  return `<div class="journeySky" style="${sky(final.map)}">
    <div class="tripSkyHead"><b>${r?paths[r.mode]+' · '+(step+1)+'번째 길':'이번 주 목적지'}</b>
      <span>${r?currency(r.cash):help}</span></div>
    <div class="tripLine"><svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="${line}"/><polyline points="${line}"/></svg>${points}</div>
    <div class="tripBoss">최종 결전　${final.name}</div>
    ${r?`<div class="tripHp"><i style="width:${100*r.life}%"></i><span>체력 ${pct(r.life)}</span></div>`:''}
  </div>`;
}
function collection(r){
  return `<div class="tripInventory"><b>이번 여정</b>${r.picks.map(i=>click('read-'+i,glyph(i),'inventoryIcon')).join('')}</div>`;
}
function choicesHTML(order,action){
  return order.map(i=>click(action+'-'+i,`${glyph(i)}<span><strong>${scrolls[i].name}</strong>
    <em>${scrolls[i].id!=null?scrollName(i):'기연'}</em><small>${scrolls[i].text}</small></span><b>›</b>`,'boonChoice')).join('');
}
export function journeyMenu({p,show,content,save,say,sound,launch,refresh,back}){
  let mode=0,art=0,reviewing,branch;
  const state=()=>p.journey;
  const run=()=>state().run;
  function page(title,body,foot='',variant=''){
    show('journey',title,`<div class="tripPage ${variant}"><div class="tripScroll">${body}</div>
      ${foot?'<div class="foot">'+foot+'</div>':''}</div>`);
  }
  function update(action,value){
    const result=changeJourney(p,action,value,save);
    if(!result){
      if(p.journey.week<journeyWeek()){home();say('새로운 주의 여정이 열렸어요.');return false}
      say('저장 공간과 여정 진행 상태를 확인해 주세요.');return false;
    }
    return result;
  }
  function home(){
    if(!journeyOpen(p))return;
    if(!changeJourney(p,'open',null,save)){say('여정을 저장할 공간이 부족해요.');return}
    if(run())return route();
    const s=state(),selected=scrolls[art];
    const options=paths.map((v,i)=>click('mode-'+i,v+'<small>'+modeInfo[i]+'</small>',mode===i?'chosen':'')).join('');
    const first=scrolls.slice(0,4).map((v,i)=>click('art-'+i,glyph(i)+'<span>'+scrollName(i)+'</span>',i===art?'chosen':'')).join('');
    page('강호행',landscape(s)+`<div class="tripPrize"><div><small>${s.claimed?'이번 주 첫 완주 보상 수령 완료':'주간 첫 완주 보상'}</small>
       ${forgeIcon} ${prize}</div>${click('forge','장식 공방 ›','forgeLink'+(s.iron&&s.owned.length<4?' notify':''))}</div>
       <h3>여정 난이도 <small>${s.times[mode]?'이번 주 '+paths[mode]+' 최고 '+secondsText(s.times[mode]):'이번 주 최고 '+s.best+' / 7'}</small></h3>
       <div class="tripModes">${options}</div><h3>첫 비급 선택 <small>선택한 무공은 이번 여정에만 대여</small></h3>
       <div class="firstArts">${first}</div>
       <div class="tripDescription"><strong>${selected.name}</strong>${selected.text}</div>
       <p>전투에서 이기면 체력이 12% 회복되고 비급 세 개 중 하나를 골라요. 패배하거나 포기하면 임시 강화가 사라져요.</p>`,
       go('back','강호','secondary')+go('start','무료 출발'),'journeyStart');
  }
  function route(message=''){
    const r=run();
    if(!r)return home();
    if(r.offer)return choose();
    const nodes=mapFor(state().week)[r.step];
    const cards=nodes.map((n,i)=>{
      const locked=r.lock!=null&&i!==r.lock;
      const sub=isBattle(n)?n.kind==='chief'?'45초 · '+(state().claimed?'재도전':'첫 완주 보상'):(n.kind==='raid'?'세 무리':'일대일')+' · 엽전 +'+n.cash:n.kind==='shop'?'엽전 '+studyCost(r.step)+'개로 비급 구매':'체력으로 비급 획득 또는 회복';
      return click('path-'+i,`<span class="tripScene ${n.kind}" style="${sky(n.map??0)}">${n.kind==='duel'?'<canvas width="196" height="164"></canvas>':''}</span>
        <span><em>${n.tag}</em><strong>${n.name}</strong><small>${sub}</small></span><b>›</b>`,'fork',locked);
    }).join('');
    const heal=nodes.length===1&&r.lock==null?click('heal','결전 전 체력 35% 회복 <b>엽전 −3</b>','trade',r.cash<3||r.life>=1):'';
    const preset=presetFor(p,'journey');
    const slots=activeDeck(travelLoadout({...p,preset},r)).map(id=>id==null?'<i></i>':emblem(id)).join('');
    page('강호행',landscape(state())+`${message?'<div class="learnTravel" role="status">'+message+'</div>':''}
      <h3>${r.lock!=null?'멈춘 전투를 이어가세요':nodes.length===1?'마지막 승부':'어느 길로 갈까요?'}</h3>${cards}${heal}
      <h3>임시 편성 <small>편성 ${preset+1} 바탕 · 출전 중에만 적용</small></h3>
      <div class="travelDeck">${slots}</div>${collection(r)}
      <p>얻은 비급을 누르면 효과를 확인할 수 있어요. 엽전은 여정이 끝나면 사라져요.</p>`,
      go('abandon','여정 포기','secondary')+go('back','저장 후 나가기',''));
    const duel=nodes.find(n=>n.kind==='duel'),canvas=content.querySelector('.fork canvas');
    if(duel&&canvas)loadRival(duel.rival).then(()=>{if(canvas.isConnected)portraitRival(canvas,duel.rival)}).catch(()=>{});
  }
  function choose(){
    const r=run();
    if(!r?.offer)return route();
    page('비급 전수',`<div class="tripOfferHeading"><b>하나를 선택하세요</b>
      <span>이번 여정이 끝날 때까지 유지돼요</span></div>
      ${choicesHTML(r.offer,'pick')}${collection(r)}
      <p>무공 비급은 아직 배우지 않은 무공도 빌려 줘요. 기연은 편성 칸 없이 자동으로 발동해요.</p>`,
      go('back','나중에 선택','secondary'),'offerTrip');
  }
  function visit(n){
    const shop=n.kind==='shop',r=run();
    const cost=studyCost(r.step),offer=choices(state(),shop?59:131);
    const note=shop?'“산 너머에 고수가 기다린다네. 비급을 보겠나, 약을 사겠나?”':
      '바위 틈새에서 푸른 빛이 샌다. 진기를 써서 봉인을 풀거나, 샘물로 기력을 회복할 수 있다.';
    page(n.name,`<div class="tripScene visitArt ${n.kind}"></div>
      <p class="tripQuote">${note}</p><div class="tripResources">체력 ${pct(r.life)}<span>${currency(r.cash)}</span></div>
      <div class="roadPreview">${offer.map(i=>'<span>'+glyph(i)+scrolls[i].name+'</span>').join('')}</div>
      ${click('study','비급 셋 중 하나 선택 <b>'+(shop?'엽전 −'+cost:'체력 −18%')+'</b>','trade',shop?r.cash<cost:r.life<=.18)}
      ${click('rest',r.life>=1?(shop?'체력 가득 참':'그냥 지나가기 <b>무료</b>'):'체력 '+(shop?60:32)+'% 회복 <b>'+(shop?'엽전 −1':'무료')+'</b>','trade',shop&&(!r.cash||r.life>=1))}
      <p>한 가지를 고르면 다음 길로 넘어가요.</p>`,go('home','갈림길로','secondary'));
  }
  function finish(d,won,life,reason,elapsed){
    const snap=state().run;
    const done=changeJourney(p,'settle',{trial:d,won,life,seconds:elapsed},save);
    if(!done){
      if(d.week!==journeyWeek()){home();say('지난주 여정이 끝났어요');return}
      reviewing={d,won,life,reason,elapsed};
      page('저장 대기','<p>저장할 공간이 부족해요. 공간을 확보한 뒤 다시 시도하세요.</p>',go('retry','다시 저장'));
      return;
    }
    reviewing=null;refresh();sound(won?'towerClear':'defeat');
    const rec=done.cleared?(done.prize?forgeIcon+' '+prize+' 획득':'이번 주 첫 완주 보상을 이미 받았어요.'):
      won?currency(done.cash)+' 획득 · 다음 체력 '+pct(run().life):'임시 비급과 엽전이 사라졌어요.';
    const title=done.cleared?'강호행 완주':won?'승리':'여정 종료';
    page(title,`<div class="tripVerdict ${won?'win':'fall'}" style="${sky(d.map)}">
      <small>${paths[d.mode]} · ${d.level} / 7</small><strong>${d.name}</strong>
      <span>${reason||'돌파 성공'} · ${elapsed.toFixed(1)}초</span>
      ${done.cleared?'<b class="personalTime">전투 합계 '+secondsText(done.ms)+(done.record?' · 주간 개인 최고':'')+'</b>':''}</div>
      <div class="tripPrize final ${won?'':'lost'}">${rec}</div>
      <h3>이번 여정의 비급</h3><div class="travelDeck">${snap.picks.map(glyph).join('')}</div>
      <p>${done.cleared?'별철로 만든 장식은 모든 전장에서 착용할 수 있어요.':won?'비급 하나를 전수받고 다음 갈림길로 나아가세요.':'첫 비급과 경로를 바꿔 다시 출발할 수 있어요.'}</p>`,
      go('back','강호','secondary')+(done.cleared?go('forge','장식 공방'):won?go('home','비급 선택'):go('home','다시 준비')),'travelResult');
  }
  function forge(){
    const s=state();
    const rows=trails.map((name,i)=>{
      const owns=s.owned.includes(i),on=s.trail===i;
      return click('wear-'+i,`<canvas width="184" height="154" data-style="${i}"></canvas>
        <strong>${name}</strong><span>${on?'착용 중':owns?'착용':'별철 1개로 제작'}</span>`,'trailChoice '+hues[i]+(on?' chosen':''),on||!owns&&s.iron<1);
    }).join('');
    page('장식 공방',`<div class="tripResources">별철 ${gild(s.iron)}개<span>보유 ${s.owned.length} / 4</span></div>
      <div class="trailGrid">${rows}</div><p>매주 첫 완주로 별철 1개를 얻어요. 제작한 장식은 영구 보유하며 모든 전장에서 캐릭터 주위를 맴돌아요. 능력치는 그대로예요.</p>`,
      go('home','강호행','secondary')+go('wear-off','장식 해제','',s.trail==null));
    const views=[...content.querySelectorAll('.trailChoice canvas')];
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pose=document.createElement('canvas');pose.width=132;pose.height=134;
    avatar(pose,p.skin,4,0,'skin');
    let last=-1;
    function animate(t){
      if(!views[0]?.isConnected||!views[0].getClientRects().length)return;
      if(last<0||t-last>=40){
        last=t;
        for(const v of views){
          const c=v.getContext('2d'),id=Number(v.dataset.style);
          c.clearRect(0,0,v.width,v.height);
          c.save();c.translate(92,129);c.scale(1.57,1.57);
          regalia(c,id,0,0,t/1000,false,still);c.restore();
          c.drawImage(pose,26,-1);
          c.save();c.translate(92,129);c.scale(1.57,1.57);
          regalia(c,id,0,0,t/1000,true,still);c.restore();
        }
      }
      if(!still)requestAnimationFrame(animate);
    }
    animate(0);
  }
  function command(key){
    if(!journeyOpen(p))return;
    const [op,arg]=key.split('-'),i=Number(arg),s=state(),r=run();
    if(s.week<journeyWeek()||!r&&['pick','path','rest','study','read','abandon'].includes(op))return home();
    if(op==='home')return home();
    if(op==='back')return back();
    if(op==='forge')return forge();
    if(op==='wear'){
      if(update('wear',arg==='off'?-1:i)){sound('equip');forge()}
      return;
    }
    if(op==='mode'&&paths[i]){mode=i;return home()}
    if(op==='art'&&scrolls[i]?.id!=null){art=i;return home()}
    if(op==='start'){
      if(update('start',{mode,art})){sound('learn');route(scrolls[art].name+' 전수')}
      return;
    }
    if(op==='retry'&&reviewing){
      const {d,won,life,reason,elapsed}=reviewing;
      return finish(d,won,life,reason,elapsed);
    }
    if(!r)return home();
    if(op==='heal'){if(update('heal')){sound('up');route('체력을 회복했어요')}return}
    if(op==='read'&&r.picks.includes(i)){
      page('여정 비급',choicesHTML(r.picks,'home'),go('home','돌아가기'));
      return;
    }
    if(op==='abandon'){
      page('여정을 포기할까요?',`<p>지금까지 얻은 임시 비급 ${r.picks.length}개와 엽전이 사라져요. 언제든 무료로 다시 시작할 수 있어요.</p>`,
        go('cancelRun','포기하기','secondary')+go('home','계속하기'));return;
    }
    if(op==='cancelRun'){if(update('abandon'))home();return}
    if(op==='pick'){
      if(update('pick',i)){sound('learn');route(scrolls[i].name+' 전수')}
      return;
    }
    if(op==='path'){
      const n=mapFor(s.week)[r.step][i];
      if(!n||r.offer||r.lock!=null&&r.lock!==i)return;
      branch=i;
      if(!isBattle(n))return visit(n);
      if(r.lock==null&&!update('enter',i))return;
      const d=expedition(state(),i);
      if(d)launch(d);
      return;
    }
    if(op==='study'||op==='rest'){
      if(update(op,branch)){
        sound('up');
        route(op==='rest'&&r.life<1?'체력을 회복했어요':'');
      }
    }
  }
  return {command,finish,home};
}
