import {journeyModes,requirement} from './chapter-unlocks.js';
import {activeDeck,books,parts,powerNames} from './codex.js';
import {gear,gearBonus,setName} from './battle-stats.js';
import {gearIcon,jewel} from './gear-plans-ui.js';
import {journeyWeek,journeyOpen,journeyModeOpen,changeJourney,expedition,mapFor,paths,scrolls,scrollName,trails,orePrize,travelLoadout,isBattle,studyCost,shopPotion,finalRest,choices,journeyPay,tripTotal,journeyLimit,legendaryChoices,
  days,journeyBattles,journeyLeg,battlesLeft} from './journey.js';
import {presetFor} from './tactics.js';
import {loadRival,portraitRival} from './rival-art.js';
import {regalia} from './journey-art.js';
import {completed,evolutionFor,pairOf,partnerOf} from './journey-scrolls.js';
import {avatar} from './actors.js';

const gild=n=>n.toLocaleString('ko-KR');
const secondsText=ms=>(ms/1000).toFixed(1)+'초';
const pct=n=>Math.max(1,Math.round(n*100))+'%';
const emblem=n=>`<i class="glyph g${books[n].icon}" title="${books[n].name}"></i>`;
const glyph=k=>emblem(scrolls[k].id??scrolls[k].icon);
const click=(op,text,style='',disabled=false)=>`<button class="${style}" data-do="journey:${op}" ${disabled?'disabled':''}>${text}</button>`;
const go=(op,text,style='green',disabled=false)=>click(op,text,'go '+style,disabled);
const sky=map=>`--x:${map%2*100}%;--y:${Math.floor(map/2)*25}%`;
const currency=n=>`<i class="tripCoin" aria-hidden="true"></i>엽전 ${n}`;
const cashGuide=`<aside class="tripLesson cashLesson" role="status">
  <strong>엽전은 이번 여정에서만 써요</strong>
  상인에게 회복약이나 임시 비급을 살 수 있어요.<br>
  <b>${finalRest.cost}개</b>를 남기면 결전 직전에 체력을 <b>${pct(finalRest.heal)}</b> 회복할 수 있어요.
</aside>`;
const help='월요일 0시 갱신 · 한국 시간';
const chest='<i class="tripChest" aria-hidden="true"></i>';
const purse=({coins,stones,insight})=>`<span class="tripPay">
  <span><i class="drop gold"></i>금화 ${gild(coins)}</span>
  <span><i class="drop crystal"></i>소환석 ${gild(stones)}</span>
  ${insight?'<span>'+jewel(14)+'공용 비급 '+insight+'</span>':''}</span>`;
const left=s=>journeyLimit-s.daily.clears;
const noRewards=`오늘 완주 보상 ${journeyLimit}회 수령 완료 · 기록 도전은 계속할 수 있어요.`;
const remaining=step=>step===days-1?'보스전만 남았어요':'남은 전투 '+battlesLeft(step)+'회';
const legTitle=(mode,step)=>paths[mode]+' · '+(step+1)+'구간 · '+journeyLeg(step);
function weekly(s,justEarned=false){
  const label=justEarned?'주간 첫 완주 보상 획득':s.claimed?'이번 주 첫 완주 보상 수령 완료':'이번 주 첫 완주 보상';
  return `<div class="tripPrize">${chest}<div><small>${label}</small>전설 장비 선택 상자 · 별철 1 · 강화석 ${orePrize}</div>
    ${click('forge','장식 공방 ›','forgeLink'+(s.iron&&s.owned.length<4?' notify':''))}</div>
    ${s.boxes?click('box','전설 장비 선택 상자 열기　×'+s.boxes+' ›','openTripChest'):''}`;
}

const hues=['gold','ice','plum','jade'];
function landscape(s){
  const r=s.run,route=mapFor(s.week),final=route.at(-1)[0],step=r?.step??0;
  const points=route.map(([node],i)=>{
    const chief=node.kind==='chief',stop=!isBattle(node);
    const label=chief?'보스':stop?'정비':'전투',now=r&&i===step;
    return `<li class="${chief?'chief':stop?'stop':'fight'}${now?' now':i<step?' done':''}" ${now?'aria-current="step"':''}
      aria-label="${i+1}구간 ${label}${i<step?' 완료':''}"><i>${i<step?'✓':i+1}</i><span>${label}</span></li>`;
  }).join('');
  return `<div class="journeySky" style="${sky(final.map)}">
    <div class="tripSkyHead"><b>${r?paths[r.mode]+' · '+(step+1)+' / '+days+'구간':'한 판 '+days+'구간 · 전투 '+journeyBattles+'회'}</b>
      ${r?'<span>'+currency(r.cash)+'</span>':''}${click('rules','진행 안내  ?','tripHelp')}</div>
    <ol class="tripLine" aria-label="강호행 경로">${points}</ol>
    <div class="tripBoss"><b>${r?remaining(step):'상인 또는 동굴에서 정비'}</b><span>최종 보스 · ${final.name}</span></div>
    ${r?`<div class="tripHp"><i style="width:${100*r.life}%"></i><span>체력 ${pct(r.life)}</span></div>`:''}
  </div>`;
}
const recipe=i=>`${scrolls[partnerOf(i)].name} + ${scrolls[i].name} → ${pairOf[i].name}`;
const activeNames=picks=>completed(picks).map(q=>`<b style="color:${q.color}">✦ ${q.name}</b>`).join('');
function collection(r){
  const active=activeNames(r.picks);
  return `<div class="tripInventory"><b>비급 ${r.picks.length}권</b>${r.picks.map(i=>{
    const q=evolutionFor(r.picks,i);
    return `<button class="inventoryIcon" data-do="journey:read-${i}" aria-label="${scrolls[i].name}${q?' · '+q.name:''}" ${q?'style="--edge:'+q.color+'"':''}>${glyph(i)}</button>`;
  }).join('')}${active?'<div class="evoList">'+active+'</div>':''}</div>`;
}
function evolvedCard(q,animate=false){
  return `<div class="evoResult${animate?' isNew':''}" style="--edge:${q.color}" role="status">
    <div class="evoPair">${glyph(q.a)}${glyph(q.b)}</div><div>
    <small>${scrolls[q.a].name} + ${scrolls[q.b].name}</small>
    <strong>${animate?'진화 성공 · ':''}${q.name}</strong>${q.text}</div></div>`;
}
function choicesHTML(order,picks){
  return order.map(i=>{
    const q=pairOf[i],match=picks.includes(partnerOf(i));
    return click('pick-'+i,`${glyph(i)}<span><strong>${scrolls[i].name}</strong><em>${match?'즉시 진화':scrolls[i].id!=null?scrollName(i):'자동 효과'}</em>
      <small>${scrolls[i].text}</small><small class="recipe">+ ${scrolls[partnerOf(i)].name} → ${q.name}</small>
      ${match?'<small>'+q.text+'</small>':''}</span><b>›</b>`,'boonChoice'+(match?' evolves':''));
  }).join('');
}
function library(r,selected){
  const picks=[selected,...r.picks.filter(i=>i!==selected)];
  return picks.map(i=>{
    const q=evolutionFor(picks,i);
    if(q&&picks.indexOf(partnerOf(i))<picks.indexOf(i))return '';
    const describe=n=>`<div class="bookEffect">${glyph(n)}<div><strong>${scrolls[n].name}</strong> ${scrolls[n].text}</div></div>`;
    return q?evolvedCard(q)+describe(q.a)+describe(q.b):describe(i)+`<div class="missingMate">짝 비급 · ${scrolls[partnerOf(i)].name} → ${pairOf[i].name}</div>`;
  }).join('');
}
export function journeyMenu({p,show,content,save,say,sound,launch,refresh,back,rewardCards}){
  let mode=0,art=0,reviewing,branch,boxSlot=0,boxItem=null,boxCount;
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
  function home(select){
    if(journeyModeOpen(p,select))mode=select;
    if(!journeyOpen(p))return;
    if(!changeJourney(p,'open',null,save)){say('여정을 저장할 공간이 부족해요.');return}
    if(run())return route();
    const s=state(),selected=scrolls[art];
    if(!journeyModeOpen(p,mode))mode=0;
    const options=paths.map((v,i)=>{
      const key=journeyModes[i],open=journeyModeOpen(p,i);
      const detail=open?['보상 1배','보상 2배','보상 4배'][i]:requirement(key);
      return click('mode-'+i,v+'<small>'+detail+'</small>',mode===i?'chosen':'',!open);
    }).join('');
    const first=scrolls.slice(0,4).map((v,i)=>click('art-'+i,glyph(i)+'<span>'+scrollName(i)+'</span>',i===art?'chosen':'')).join('');
    const retry=s.daily.paid.some(Boolean),total=tripTotal(s,mode);
    const preview=left(s)?`<div class="tripForecast">
      <div><strong>${retry?'남은':'완주 시 총'} 보상</strong><span>오늘 완주 보상 <b>${left(s)} / ${journeyLimit}회 남음</b></span></div>
      ${purse(total)}
      <small>도전은 무제한 · 완주 보상은 모든 난이도 합산 하루 ${journeyLimit}회</small>
      ${retry?'<small>이전에 받은 전투 보상은 제외했어요.</small>':''}</div>`:
      '<div class="tripEmpty">'+noRewards+'<br>내일 0시에 보상 횟수가 돌아와요.</div>';
    page('강호행',landscape(s)+`
       <h3>여정 난이도 <small>${s.times[mode]?'이번 주 '+paths[mode]+' 최고 '+secondsText(s.times[mode]):s.best?'이번 주 '+s.best+'구간 통과':''}</small></h3>
       <div class="tripModes">${options}</div>${preview}${weekly(s)}
       <h3>첫 비급 선택 <small>아직 배우지 않은 무공도 쓸 수 있어요</small></h3>
       <div class="firstArts">${first}</div>
       <div class="tripDescription"><strong>${selected.name}</strong>${selected.text}<div class="firstRecipe">✦ 자동 진화 · ${recipe(art)}</div></div>`,
       go('back','강호','secondary')+go('start',paths[mode]+(left(s)?' 출발':' 기록 도전')),'journeyStart');
  }
  function rules(){
    page('강호행 안내',`<div class="tripRules">
      <h3>한 판에 전투 ${journeyBattles}회 <small>보스전 포함</small></h3>
      <ul class="tripGuide"><li><b>1·3·4·6구간</b>토벌과 비무 중 하나를 골라 싸워요.</li>
        <li><b>2·5구간</b>상인이나 동굴 한 곳에서 정비해요.</li>
        <li><b>${days}구간</b>최종 보스를 쓰러뜨리면 완주예요.</li></ul>
      <h3>도전은 무제한 <small>오늘 완주 보상 ${left(state())}회 남음</small></h3>
      <p>유람·험로·수라를 합쳐 하루 ${journeyLimit}번 완주할 때까지 보상을 받아요. 그 뒤에도 기록에 도전할 수 있어요.</p>
      <p>패배하거나 포기하면 1구간부터 다시 시작해요. 보상 횟수는 줄지 않고, 이미 받은 금화와 소환석은 남아요.</p>
      <p>완주 전에 같은 구간을 다시 깨면 보상을 중복으로 받지 않아요. 난이도를 높이면 차액을 받아요.</p>
      <p>잠시 쉬려면 길을 고르는 화면에서 ‘저장 후 나가기’를 누르세요. 돌아오면 그 구간에서 이어져요.</p>
      <h3>비급 진화</h3><p>비급 20종에는 각각 짝이 있어요. 두 권을 모으면 원래 효과에 진화 효과가 더해져요. 여정 중 비급 그림을 누르면 짝과 효과를 확인할 수 있어요.</p>
      <h3>체력과 엽전</h3>
      <p>떠돌이 상인을 만날 때마다 회복약과 임시 비급 중 하나를 살 수 있어요. 회복약은 ${currency(shopPotion.cost)}개로 최대 체력의 ${pct(shopPotion.heal)}를 바로 회복해요. 비급 한 권은 2구간에서 엽전 ${studyCost(1)}개, 5구간에서 ${studyCost(4)}개예요.</p>
      <p>결전 직전에는 엽전 ${finalRest.cost}개로 체력을 ${pct(finalRest.heal)} 회복할 수 있어요.</p>
      <p>전투가 끝나면 남은 체력에 최대 체력의 12%를 더해 다음 전투를 시작해요. 예를 들어 40%가 남으면 52%로 시작해요.</p>
      <p>엽전과 빌린 비급은 완주하거나 패배·포기하면 사라져요.</p>
      <h3>여정 밖에서도 쓰는 보상</h3>
      <p>전투 보상은 금화와 소환석이에요. 마지막 전투에선 소환석과 무공 강화용 공용 비급을 더 받아요.</p>
      <h3>주간 첫 완주 <small>${help}</small></h3>
      <p>전설 장비 1개를 선택할 수 있는 상자와 강화석 ${orePrize}개를 받고, 별철 1개로 장식 공방에서 영구 장식을 만들 수 있어요. 장식은 능력치에 영향을 주지 않아요.</p>
      <p>매일 자정에 보상 횟수가 돌아와요. 월요일 자정에는 진행 중인 여정과 기록도 초기화돼요. 보관한 상자와 별철은 남아요.</p></div>`,go('home','돌아가기'));
  }
  function box(){
    const s=state();
    if(!s.boxes||run())return home();
    boxCount=s.boxes;
    const tabs=parts.map((name,i)=>click('slot-'+i,name,'boxTab'+(i===boxSlot?' chosen':''))).join('');
    const items=legendaryChoices.map(id=>click('item-'+id,
      gearIcon(boxSlot,id)+`<strong>${gear[boxSlot][id]}</strong><span>${setName(id)} 세트</span><small>보유 ${p.bag[boxSlot][id]}개</small>`,
      'boxItem'+(boxItem===id?' chosen':''))).join('');
    const bonus=boxItem==null?null:gearBonus(boxItem);
    page('전설 장비 선택 상자',`<div class="tripResources">받을 장비 하나를 고르세요<span>상자 ${s.boxes}개 보유</span></div>
      <div class="boxTabs">${tabs}</div><div class="boxItems">${items}</div>
      <div class="tripDescription">${bonus?'<strong>'+gear[boxSlot][boxItem]+' · '+setName(boxItem)+' 세트</strong>'+powerNames[bonus.stat]+' +'+bonus.value+'% · 수령하면 장비 목록에 보관돼요.':'원하는 부위와 세트를 골라 주세요. 나중에 열어도 상자는 사라지지 않아요.'}</div>`,
      go('home','나중에','secondary')+go('take',bonus?gear[boxSlot][boxItem]+' 받기':'장비 선택','green',!bonus));
  }
  function route(message='',evolution=null){
    const r=run();
    if(!r)return home();
    if(r.offer)return choose();
    const nodes=mapFor(state().week)[r.step];
    const pay=journeyPay(state(),r.mode,r.step);
    const preview=!isBattle(nodes[0])?'':pay.coins?
      `<div class="legPay"><b>${nodes.length===1?'완주 보너스 포함':'승리 보상'}</b>${purse(pay)}</div>`:
      '<div class="tripEmpty">'+(left(state())?'앞서 이긴 길이에요. 엽전과 임시 비급만 받아요.':'기록 도전 중 · 오늘 보상 수령 완료')+'</div>';
    const cards=nodes.map((n,i)=>{
      const locked=r.lock!=null&&i!==r.lock;
      const sub=isBattle(n)?n.kind==='chief'?'45초 제한 · 마지막 승부':(n.kind==='raid'?'세 무리':'일대일')+' · '+currency('+'+n.cash):n.kind==='shop'?'엽전 '+shopPotion.cost+'개로 회복약, '+studyCost(r.step)+'개로 비급':'체력으로 비급 획득 또는 회복';
      return click('path-'+i,`<span class="tripScene ${n.kind}" style="${sky(n.map??0)}">${n.kind==='duel'?'<canvas width="196" height="164"></canvas>':''}</span>
        <span><em>${n.tag}</em><strong>${n.name}</strong><small>${sub}</small></span><b>›</b>`,'fork',locked);
    }).join('');
    const heal=nodes.length===1&&r.lock==null?click('heal',`결전 전 체력 ${pct(finalRest.heal)} 회복 <b>엽전 −${finalRest.cost}</b>`,'trade',r.cash<finalRest.cost||r.life>=1):'';
    const preset=presetFor(p,'journey');
    const slots=activeDeck(travelLoadout({...p,preset},r)).map(id=>id==null?'<i></i>':emblem(id)).join('');
    page('강호행',landscape(state())+`${evolution?evolvedCard(evolution,true):message?'<div class="learnTravel" role="status">'+message+'</div>':''}
      <h3>${journeyLeg(r.step)} <small>${r.lock!=null?'멈춘 전투를 이어가세요':nodes.length===1?'승리하면 완주해요':isBattle(nodes[0])?'두 곳 중 한 곳만 선택하세요':'상인이나 동굴 한 곳을 고르세요'}</small></h3>${cards}${preview}${heal}
      <h3>임시 편성 <small>편성 ${preset+1} 바탕 · 출전 중에만 적용</small></h3>
      <div class="travelDeck">${slots}</div>${collection(r)}`,
      go('abandon','여정 포기','secondary')+go('back','저장 후 나가기',''));
    const duel=nodes.find(n=>n.kind==='duel'),canvas=content.querySelector('.fork canvas');
    if(duel&&canvas)loadRival(duel.rival).then(()=>{if(canvas.isConnected)portraitRival(canvas,duel.rival)}).catch(()=>{});
  }
  function choose(){
    const r=run();
    if(!r?.offer)return route();
    page('비급 전수',`<div class="tripOfferHeading"><small>다음은 ${r.step+1}구간 · ${journeyLeg(r.step)}</small>
      <b>하나를 선택하세요</b>
      <span>짝 비급을 고르면 곧바로 진화해요</span></div>
      ${choicesHTML(r.offer,r.picks)}${collection(r)}
      <p>무공 비급은 아직 배우지 않은 무공도 빌려 줘요. 기연은 편성 칸 없이 자동으로 발동해요.</p>`,
      go('back','나중에 선택','secondary'),'offerTrip');
  }
  function visit(n){
    const shop=n.kind==='shop',r=run();
    const cost=studyCost(r.step),offer=choices(state(),shop?59:131);
    const teach=shop&&p.showHints&&!p.journeyShopTaught;
    const noTrade=shop&&r.cash<cost&&(r.life>=1||r.cash<shopPotion.cost);
    const cave=mapFor(state().week)[r.step].findIndex(node=>node.kind==='cave');
    const explain=`<aside class="tripLesson" role="status">
      <strong>상인에게는 한 번에 하나만 살 수 있어요</strong>
      회복약은 체력 최대 ${pct(shopPotion.heal)} 즉시 회복 · 비급은 이번 여정 전용
    </aside>`;
    const purchase=(op,name,price,detail,full=false)=>{
      const short=price-r.cash,disabled=full||short>0;
      const reason=full?'체력이 가득 찼어요':short>0?'엽전 '+short+'개 부족':'';
      return click(op,`<span><strong>${name}</strong><small>${detail}</small></span>
        <b>${currency(price+'개')}${reason?'<small>'+reason+'</small>':''}</b>`,'trade shopTrade',disabled);
    };
    const note=shop?'“산 너머에 고수가 기다린다네. 비급을 보겠나, 약을 사겠나?”':
      '바위 틈새에서 푸른 빛이 샌다. 진기를 써서 봉인을 풀거나, 샘물로 기력을 회복할 수 있다.';
    const recovery=r.life>=1?`최대 체력의 ${pct(shopPotion.heal)} 회복`:
      `체력 ${pct(r.life)} → ${pct(Math.min(1,r.life+shopPotion.heal))}`;
    const actions=shop?
      purchase('study','비급 구매',cost,'구매 후 세 권 중 하나 선택')+
      purchase('rest','회복약 구매',shopPotion.cost,recovery,r.life>=1):
      click('study','비급 셋 중 하나 선택 <b>체력 −18%</b>','trade',r.life<=.18)+
      click('rest',r.life>=1?'지나가기':'체력 32% 회복','trade');
    page(n.name,`<div class="tripScene visitArt ${n.kind}"><b>${r.step+1}구간 정비 · ${remaining(r.step)}</b></div>
      ${teach?explain:'<p class="tripQuote">'+note+'</p>'}
      <div class="tripResources">체력 ${pct(r.life)}<span>${currency(r.cash)}</span></div>
      <div class="roadPreview">${offer.map(i=>'<span>'+glyph(i)+scrolls[i].name+(r.picks.includes(partnerOf(i))?'<b class="recipe">✦ '+pairOf[i].name+'</b>':'')+'</span>').join('')}</div>
      ${actions}
      <p>${noTrade?'지금은 살 수 있는 물건이 없어요. 비밀 동굴을 살펴보세요.':'한 가지를 고르면 다음 길로 넘어가요.'}</p>`,
      go('home','갈림길로','secondary')+(noTrade&&cave>=0?go('path-'+cave,'비밀 동굴 보기'):''),teach?'shopIntro':'');
    if(teach&&save({...p,journeyShopTaught:true}))p.journeyShopTaught=true;
  }
  function finish(d,won,life,reason,elapsed){
    const snap=state().run;
    const done=changeJourney(p,'settle',{trial:d,won,life,seconds:elapsed,abandoned:reason==='여정 포기'},save);
    if(!done){
      if(d.week!==journeyWeek()){home();say('지난주 여정이 끝났어요');return}
      reviewing={d,won,life,reason,elapsed};
      page('저장 대기','<p>저장할 공간이 부족해요. 공간을 확보한 뒤 다시 시도하세요.</p>',go('retry','다시 저장'));
      return;
    }
    reviewing=null;mode=d.mode;refresh();sound(won?'towerClear':'defeat');
    const s=state(),receipt=won&&!done.cleared?done.pay:done.earned;
    const loot=Object.entries(receipt).filter(([,qty])=>qty).map(([kind,qty])=>({kind,qty}));
    const recap=loot.length?`<h3>${done.cleared?'이번 여정 총 획득':won?'승리 보상':'이미 받은 보상'}<small>오늘 완주 보상 ${left(s)}회 남음</small></h3>${rewardCards(loot)}`:'';
    const heal=won&&!done.cleared?`<div class="tripRecovery"><div>${currency('+'+done.cash)}<small>이번 여정 전용</small></div>
      <div><b>다음 전투 체력　${life>=1?'100%':pct(life)+' → '+pct(run().life)}</b>
        <span><i style="width:${run().life*100}%"></i><i style="width:${life*100}%"></i></span>
        <small>${life>=1?'이미 가득 찼어요':'승리 회복 · 최대 체력의 12%까지'}</small></div></div>`:'';
    const note=!won?'다음 도전은 1구간부터 시작해요. 임시 비급과 엽전은 사라져요.'+(loot.length?' 이미 받은 금화와 소환석은 남아요.':''):
      !done.pay.coins?left(s)?'이미 보상을 받은 길이에요. 다음 길로 나아가세요.':noRewards:
      done.cleared?'마지막 전투에서 소환석 '+gild(done.pay.stones)+'개와 공용 비급 '+done.pay.insight+'권을 받았어요.':'빌린 무공과 엽전은 이번 여정이 끝나면 사라져요.';
    const title=done.cleared?'강호행 완주':won?'승리':'여정 종료';
    const next=done.cleared?'':!won?'완주 보상 횟수는 그대로예요':run().step===days-1?
      '마지막 보스전만 남았어요':remaining(run().step)+' · 다음은 '+journeyLeg(run().step);
    page(title,`<div class="tripVerdict ${won?'win':'fall'}" style="${sky(d.map)}">
      <small>${legTitle(d.mode,d.step)}</small><strong>${d.name}</strong>
      <span>${reason||(won?'돌파 성공':'패배')} · ${elapsed.toFixed(1)}초</span>
      ${next?'<b class="tripNext">'+next+'</b>':''}
      ${done.cleared?'<b class="personalTime">전투 합계 '+secondsText(done.ms)+(done.record?' · 주간 개인 최고':'')+'</b>':''}</div>
      ${recap}${heal}${done.showCashTip?cashGuide:''}
      ${done.prize?weekly(s,true):''}
      ${done.showCashTip&&done.pay.coins?'':'<p>'+note+'</p>'}
      <h3>이번 여정의 비급</h3><div class="travelDeck">${snap.picks.map(glyph).join('')}</div><div class="evoList">${activeNames(snap.picks)}</div>
      ${done.prize?'<p>별철 1개로 장식 공방에서 영구 장식 하나를 만들 수 있어요.</p>':''}`,
      go('back','강호','secondary')+go('home',done.cleared?'강호행으로':won?'비급 선택':'다시 준비'),'travelResult');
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
    avatar(pose,p,4,0,'skin');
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
    if(op==='rules')return rules();
    if(op==='box'){boxSlot=0;boxItem=null;return box()}
    if(op==='slot'&&parts[i]){boxSlot=i;boxItem=null;return box()}
    if(op==='item'&&legendaryChoices.includes(i)){boxItem=i;return box()}
    if(op==='take'&&boxItem!=null){
      const item=update('unbox',{slot:boxSlot,id:boxItem,boxes:boxCount});
      if(!item)return;
      boxItem=null;
      refresh();sound('equip');
      page('전설 장비 획득',rewardCards([{...item,kind:'gear',qty:1}])+
        '<p>'+setName(item.id)+' 세트 · '+parts[item.slot]+' 목록에 보관했어요.</p>',
        go('home','확인')+(state().boxes?go('box','다음 상자','secondary'):''));
      return;
    }
    if(op==='forge')return forge();
    if(op==='wear'){
      if(update('wear',arg==='off'?-1:i)){sound('equip');forge()}
      return;
    }
    if(op==='mode'&&journeyModeOpen(p,i)){mode=i;return home()}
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
      page('여정 비급',library(r,i),go('home','돌아가기'));
      return;
    }
    if(op==='abandon'){
      page('여정을 포기할까요?',`<p>임시 비급 ${r.picks.length}권과 엽전이 사라지고 1구간부터 다시 시작해요. 오늘 완주 보상 횟수는 줄지 않아요.</p>`,
        go('cancelRun','포기하기','secondary')+go('home','계속하기'));return;
    }
    if(op==='cancelRun'){if(update('abandon'))home();return}
    if(op==='pick'){
      if(update('pick',i)){
        const q=evolutionFor(run().picks,i);
        sound(q?'up':'learn');
        route(scrolls[i].name+(scrolls[i].id==null?' · 이번 여정 자동 발동':' · 임시 편성에 추가'),q);
      }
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
