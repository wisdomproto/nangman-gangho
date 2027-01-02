import {learned,matchingPlan,protectedOption} from './field-lessons.js';
import {applyPairGear} from './progress.js';
import {appearance,autoLook,wearLook,jobLook} from './attire.js';
import {fittingRoom,fittingBody,fittingBar} from './attire-ui.js';
import {sameGear,gearFor,setPieces} from './gear-plans.js';
import {presetFor} from './tactics.js';
import {jewel,gearIcon,wearName} from './gear-plans-ui.js';
import {bountyOpen} from './bounty.js';
import {gearArts,fullSet,crest,setOwned,isRelic,firstRelic} from './gear-arts.js';
import {setAura} from './set-art.js';
import {tacticsNav} from './tactics-ui.js';
import {formBadge,formPicker,formNote} from './awakening-ui.js';
import {artForm,chooseForm,forms,paths as awakenings,directFactor,radiusFactor} from './awakening.js';
import {discipline} from './discipline.js';
import {ascents,transcendCost,hasTranscendence,canTranscend,transcend} from './transcend.js';
import {motionIcon,mountIcons} from './transcendent-icons.js';
import {mountFlames,joinAnimation} from './link-flame.js';
import {requirement,recordExperience,experiencePatch,queueGrowth,setTour} from './chapter-unlocks.js';
import {introductory,simpleBook,trainingTarget,detailClaim,orderClaimLabel} from './guidance.js';
import {rivals,signaturesOpen} from './rivals.js';
import {pairs,activePairs,pairBadge,pairLevel,newPair,unlocked,changePair,maintainPairs,neededSlots} from './links.js';
import {talismans,wearTalisman,ownsTalisman} from './invasion.js';
import {canTemper,temperArt,tempered,temperCost,awakened,canAwaken,awakeningLevel,combatLevel,books,techniques,steeds,isSupport,seekerId,fingerRay,sixSwords,sunStats} from './codex.js';
import {artRole,specialty,studyPaths,schoolNames,artScale,artRate,meridianBurst} from './masters.js';
import {temperHint} from './temper.js';
import {reactionInfo} from './resonance.js';
import {statusText} from './elements.js';
import {mainJob,dungeon} from './economy.js';
import {growthCap,growthRate,growthNames,growthBonus,growthState,investGrowth,advanceGrowth,refundGrowth,characterAlerts,trainingAlerts} from './progress.js';
import {trainingLimits} from './battle-stats.js';
import {prepareExam,trialWeapon,schoolWeapon,commitCareer} from './progress.js';
import {examState,currentRank,lastRank,schoolRank,licensed,pathTitle,careerWin,careerBonus,exams,highestRank} from './career.js';
import {playMenuEffect,playAscension,playUpgrade,playReveal} from './menu-effects.js';
import {powerFeedback} from './power-rise.js';
import {hasFortune,spiritFriend} from './fortunes.js';
import {loadForms,avatar,cell} from './actors.js';
import {partnerPortrait} from './companion-sprites.js';
import {partners,bondGoals,bondLevel,maxBond,choosePartner,partnerNotice} from './companions.js';
import {duetDelay} from './companion-combat.js';
import {loadDuel} from './duel-art.js';
import {playExamResult} from './exam-art.js';
import {prepareSpirits} from './render.js';
import {save,stats,tier,deck,activeDeck,openSlots,slotLevels,assigned,put,learn,levelXP,levelUp,huntLevel,nextHuntGate,huntRoom,xpBonus,xpPerArt,studyOrder,syllabus,bookGroups,artGrade,rankedArts,requirements,manualAlert,
 parts,equipment as gear,inventoryOrder,craftRelic,variantOffset,gearLine,gearGrade,gearBonus,fusionLevel,rareFusionLevel,mythicFusionLevel,gearNames,gearPercent,setName,setSkill,sets,grades,equip,equipSet,equipTowerWeapon,applyBossPlan,best,recommended,combine,fusionPlan,salvage,salvageValue,
 forgeFee,forgeOdds,enhance,optionFee,optionTargets,optionPlan,startOptionRoll,optionTables,optionLevel,optionGrade,paths,ranks,titles,friends,friendAvailable,cleared,fee,spare,train,roll,selectOptions,
 forgeIndex,forgeStep,forgeNames,forgeState,forgeDisplay,forgeValue,advanceForge,forgeAlerts,gearAlert,
 powerNames,trainingRate,trainingMax,canDraw,drawProgress,drawLevel,summonLevels,maxDrawLevel,drawCost,drawOdds,gradeOpensAt,
 drawBatches,batchUnlock,createAutoSummon,compareDraw,setDrawPreference,saleValue} from './progress.js';
const fmt=n=>n.toLocaleString('ko-KR');
const opensSlot=p=>openSlots(p)>openSlots({...p,level:p.level-1});
const pct=n=>Number((n*100).toFixed(1))+'%';
const glyph=i=>`<span class="glyph g${i}"></span>`;
const rankLabel=id=>grades[artGrade(id)];
const gradeBadge=grade=>`<span class="rankTag grade${grade}">${grades[grade]}</span>`;
function artIcon(id,slotTag=null,exalted=false){
  return `<span class="rankIcon grade${artGrade(id)}${slotTag===null?'':' cover'}" role="img" aria-label="${rankLabel(id)} 등급${exalted?' 초월':''}">
    ${glyph(books[id].icon)}${exalted?motionIcon(id):''}${slotTag||''}</span>`;
}
const soulCount=p=>`<span class="soulCount"><i class="soulOre"></i>마혼석 ${p.bounty.souls}개</span>`;

function discovery(p,q){
  if(!q||!unlocked(p,q))return '';
  return '<span class="discovery">✦ '+q.name+' '+(activePairs(p).includes(q)?'조합 중':'조합 가능')+
    '<small>'+books[q.id].name+' + '+books[q.partner].name+'</small></span>';
}
function artBanner(p,id,previous=null,notice=''){
  const upgrade=previous!==null;
  const awaken=upgrade&&previous===awakeningLevel-1&&awakened(p,id,tier(p,id));
  const detail=upgrade?`Lv.${previous} → <b>Lv.${tier(p,id)}</b>`:'Lv.1 · 무공 편성하기 ›';
  const title=awaken&&id===26?'탄지신통 · 절맥':books[id].name;
  const star=upgrade?'':Array.from({length:11},(_,j)=>`<i style="--a:${j*137}deg;--dist:${46+j%3*14}px;--delay:${j*32}ms"></i>`).join('');
  return `<div class="artReveal${awaken?' awakenReveal':upgrade?' artUpgrade':''}" role="status"><div class="artGlow">${artIcon(id)}${star}</div>
    <div><small>${awaken?'무공 각성':upgrade?'강화 성공':'새 무공 습득'}</small><strong>${title}</strong><span>${detail}${awaken?' · 전투 효과 +1단계':''}</span>${notice}</div></div>`;
}
function revealLesson(dialog,id,notice){
  const shelf=dialog.querySelector('.singleArt .shelf');
  shelf.scrollTop=0;
  shelf.insertAdjacentHTML('beforeend',`<div class="honorStage artResult lessonWon" role="status">
    <canvas aria-hidden="true"></canvas>
    <div class="honorTitle">새 무공 습득</div>
    <div class="honorIcon">${artIcon(id)}</div>
    <div class="honorReward"><strong>${books[id].name}</strong>${notice||'<span>장착하면 전투에서 사용할 수 있어요</span>'}</div>
  </div>`);
  const layer=shelf.lastElementChild;
  dialog.querySelector('[data-menu^="equip:"]').classList.add('newEquip');
  playReveal(layer,'lesson');
  setTimeout(()=>layer.remove(),2850);
}
function artCost(r){
  if(!r.level)return '비급 1권 + 여분 '+gear[r.slot][r.item]+' 1개 소모';
  if(!r.left)return '전용 비급 '+r.need+'권 소모 · 공용 비급 미사용';
  const manuals=r.need-r.left;
  return [manuals&&'전용 비급 '+manuals+'권',r.left&&'공용 비급 '+r.left+'권'].filter(Boolean).join(' + ')+' 소모';
}
const cinderIcon='<i class="glyph relicArt cinder" style="--cx:40%;--cy:100%"></i>';
const relicIcon=id=>`<i class="glyph relicArt amulet ${talismans[id-1].icon}" style="--cx:${[100,40,60][id-1]}%;--cy:60%"></i>`;
export function rewardCards(items){
  const currency={
    cinders:['각성석',cinderIcon,4],coins:['금화',glyph(13),4],xp:['경험치','<i class="glyph drop experience"></i>',1],
    stones:['소환석',jewel(12),2],ore:['강화석',jewel(12),3],insight:['공용 비급',jewel(14),4]
  };
  // Balance rows once, even with an extra manual, an order bonus and a rare drop.
  const capacity=items.some(item=>item.qty>=100000000)?4:5;
  const rows=Math.max(1,Math.ceil(items.length/capacity));
  const columns=Math.max(1,Math.ceil(items.length/rows));
  return `<div class="rewardCards" role="list" aria-label="보상 목록" style="--columns:${columns}">`+items.map(({kind,slot,id,qty},k)=>{
    const [name,icon,grade]=kind==='talisman'?[talismans[id-1].name,relicIcon(id),5]:kind==='gear'?[gear[slot][id],gearIcon(slot,id),gearGrade(id)]:
      kind==='page'?[books[id].name+' 비급',glyph(books[id].icon),artGrade(id)]:currency[kind];
    const count=kind==='gear'||kind==='page'?'×'+qty:'+'+fmt(qty);
    return `<div class="rewardTile grade${grade} drop-${kind}" role="listitem" style="--order:${k}">
      <div>${icon}<b class="${count.length>7?'long':''}">${count}</b></div><span>${name}</span></div>`;
  }).join('')+'</div>';
}
const cash=n=>`<span class="cash">${glyph(13)}${fmt(n)}냥</span>`;
const chip=(i,n)=>`<span class="chip">${jewel(i)}${n}</span>`;
const line=(a,b)=>`<div class="focusLine"><span>${a}</span><span>${b}</span></div>`;
const bar=(a,b,extra='')=>`<span class="progress ${extra}"><i style="width:${Math.min(100,a/b*100)}%"></i></span>`;
const btn=(key,body,cls='',active=true)=>`<button class="${cls}" data-menu="${key}" ${active?'':'disabled'}>${body}</button>`;
const go=(key,label,enabled=true,color='green')=>btn(key,label,'go '+color,enabled);
const pick=(key,label,on,cls='')=>`<button data-menu="${key}" class="pickTab ${cls}" aria-pressed="${on}">${label}</button>`;
const tabRow=(op,names,index,cls='',alerts=[])=>`<div class="switches ${cls}">${names.map((t,i)=>pick(op+':'+i,t,i===index,alerts[i]?'notify':'')).join('')}</div>`;
const note=s=>`<p class="guide">${s}</p>`;
const row=s=>`<div class="barActions">${s}</div>`;
const block=s=>`<div class="paper">${s}</div>`;
const head=(title,tail)=>`<div class="subhead"><strong>${title}</strong><span>${tail}</span></div>`;
const art=(i,k)=>i===27?'위력 '+Math.round(techniques[i].power*artScale(i,k))+' + 파쇄 40%':i===20||i===24?'위력 '+Math.round(techniques[i].power*artScale(i,k))+(i===20?' × 2 + ':' + ')+Math.round(1.5*techniques[i].power*artScale(i,k)):i===4?'위력 '+Math.round(techniques[i].power*artScale(i,k))+' + '+Math.round(techniques[i].power*artScale(i,k)/4)+' × 8':i>=18?'위력 '+Math.round(techniques[i].power*artScale(i,k))+
  (techniques[i].hits>1?' × 최대 '+techniques[i].hits+'타':''):!isSupport(i)?`${i===3?'타격당 위력':'위력'} ${Math.round(techniques[i].power*artScale(i,k))}`+({1:' × 3',2:' × 6',10:' × 6명',11:' × 5',14:' × 3',15:' × 5'}[i]||''):[
  `처치 시 체력 +${2*k}`,`추가타 ${Math.round(100*19*k/28)}%`,
  `이동 속도 +${16*Math.min(6,k)}%`,`피해 감소 ${Math.round((1-1/(1+.18*k))*100)}%`,`재사용 가속 +${Number((11.5*k).toFixed(1))}%`
][i-5];
const passives=['적을 처치하면 체력을 회복해요.','기본 공격이 맞으면 한 번 더 타격해요.','더 빨리 달리고 경공을 더 자주 써요.','적에게 받는 피해를 줄여요.','공격 무공의 재사용 시간이 짧아져요.'];
const face=(kind='full',idx='',cls='')=>`<canvas data-portrait="${kind}" data-idx="${idx}" class="doll ${cls}" width="336" height="320"></canvas>`;
const tabs=['수련','성장','돌파','전직'];
const equips=['장비','동료','탈것'];
const powerText=(i,n)=>'+'+n+([3,4].includes(i)?'%p':'%');
const quality=(s,g,p)=>gearNames[s]+' +'+gearPercent(s,g,p)+'%';
const oneBased=n=>(Math.floor((n-1)/10)+1)+'-'+((n-1)%10+1);
const presetNames=['1','2','3'];
const pursuitScenes=['분산 추적','표적 전환','집중 공격'];

export function createMenus({p,show,refresh,sound,say,demo,exit,launchExam,openBounty,openStudy,acquired=()=>{},previewPrize=()=>{}}){
  const body=document.getElementById('content'),panel=document.getElementById('panel');
  const back=document.getElementById('back'),pop=document.getElementById('flash');
  const skillIcon=(id,tag=null)=>artIcon(id,tag,hasTranscendence(p,id));
  let ascentPreview=null;
  const reelMode=i=>ascentPreview?.id===i?ascentPreview.mode:undefined;
  let route='',stack=[],timer,slot=0,dir=0,scene=0,animated=null,stamp='';
  let setView=false,workshop=false,attunedAt=-Infinity;
  let fullLibrary=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let newLessons=[],replacing=[];
  let jobPath=1,jobTier=1,report=null;
  let setPreview=null,bossPreview=null,fused=null,attribute=-1,beforeAscent=null;
  let branch=0,bookView=0,portraitAt=-1,mount=p.ride,fitting=null,ally=p.friend||1,duetMode=0,viewing=false;
  const dialogs=new Set(['talismans','gear','pairGear','bossSet','bossPair','towerWeapon','autoWear','setStats','sets','art','source','rates','drawOptions','compare','forge','forgeHelp','merge',
    'guideInfo','ascended','exam','examEnd','examHelp','optionRates','autoOptions','fused','salvage','salvaged','collection','legacy','place','choose','learnable','links','pairPick']);
  const isDialog=key=>dialogs.has(key.split(':')[0]);
  const view=document.getElementById('view');
  const rise=powerFeedback(view,sound,reduced);
  // The drill buttons are replaced every time a level is paid for. Capture a
  // long press on the stable container so release cannot buy one extra level.
  let press=null,heldKey='';
  let retryDrill=null;
  function stopDrill(){
    if(!press)return;
    const {key,timeout}=press;
    press=null;clearTimeout(timeout);
    rise.endHold();
    body.querySelector('[data-menu="'+key+'"]')?.classList.remove('trainingHeld');
    // Leave capture on the stable container until the browser's pointerup.
    // Releasing early at the target can send a click to the rebuilt button.
  }
  function insideDrill(){
    const button=body.querySelector('[data-menu="'+press.key+'"]:enabled');
    if(!button||route!==(press.growth?'char:1':'char:0')||document.hidden||dialog||body.inert)return false;
    const r=button.getBoundingClientRect();
    return press.x>=r.left&&press.x<=r.right&&press.y>=r.top&&press.y<=r.bottom;
  }
  function repeatDrill(){
    if(!press||!insideDrill())return stopDrill();
    if(!press.count){
      try{body.setPointerCapture(press.id)}catch{return stopDrill()}
    }
    const {index,growth,key}=press,before=stats(p).strength;
    if(growth?index!==attribute||!investGrowth(p,index):!train(p,index))return stopDrill();
    heldKey=press.key;
    press.count++;
    commit('',true,true);
    const after=stats(p).strength;
    if(after>before)rise.add(key,growth?growthNames[index]+' 성장':powerNames[index]+' 수련',before,after,true);
    else info(growth?growthNames[index]+' +1':powerNames[index]+' Lv.'+p.training[index]);
    if(!press||(growth?p.growth[index]:p.training[index])>=press.limit||!insideDrill())return stopDrill();
    body.querySelector('[data-menu="'+press.key+'"]').classList.add('trainingHeld');
    press.timeout=setTimeout(repeatDrill,press.count<5?175:93);
  }
  // Chrome can also synthesize a touch click on the replacement element.
  // A fresh press or a keyboard activation must remain independent.
  body.addEventListener('click',e=>{
    if(heldKey&&e.detail&&e.target.closest('[data-menu]')?.dataset.menu===heldKey){
      e.preventDefault();e.stopImmediatePropagation();
    }
    heldKey='';
  },true);
  body.addEventListener('pointerdown',e=>{
    if(e.isPrimary)heldKey='';
    const button=e.target.closest('button[data-menu^="train:"]:enabled,button[data-menu^="point:"]:enabled');
    if(!button||!e.isPrimary||e.button!==0)return;
    stopDrill();
    const key=button.dataset.menu,index=Number(key.slice(6));
    const order=button.getAttribute('aria-describedby')==='guideSpeech'?mainJob(p):null;
    // Only a hold started on the guided button stops at the requested rank.
    const growth=key.startsWith('point:');
    let limit=Infinity;
    if(order&&order.count<order.goal){
      if(growth&&order.attribute===index)limit=p.growth[index]+order.goal-order.count;
      if(!growth&&order.slot===index)limit=order.goal;
    }
    press={key,growth,index,limit,id:e.pointerId,x:e.clientX,y:e.clientY,count:0,timeout:setTimeout(repeatDrill,380)};
  });
  window.addEventListener('pointermove',e=>{
    if(e.pointerId!==press?.id)return;
    press.x=e.clientX;press.y=e.clientY;
    if(!insideDrill())stopDrill();
  },true);
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    window.addEventListener(name,e=>{
      if(e.pointerId===press?.id&&(name!=='lostpointercapture'||e.target===body))stopDrill();
    },true);
  }
  body.addEventListener('contextmenu',e=>{if(press)e.preventDefault()});
  window.addEventListener('blur',stopDrill);
  document.addEventListener('visibilitychange',stopDrill);
  let dialog=null;
  const active=()=>dialog||body;
  function hideDialog(){
    if(!dialog)return;
    optionRun?.stop();optionRun=null;
    dialog.remove();dialog=null;
    for(const node of view.querySelectorAll(':scope > [data-obscured]')){
      node.inert=false;delete node.dataset.obscured;
    }
  }
  function showDialog(section,title,contents){
    const name=route.split(':')[0];
    const job=mainJob(p);
    dialog=document.createElement('div');
    dialog.className='itemVeil';dialog.dataset.detail=name;
    dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML=`<div class="popupBody">${contents}<div class="dialogNotice" role="status" hidden></div></div>
      <button class="popupClose" data-menu="back" aria-label="팝업 닫기">×</button>`;
    if(detailClaim(p,job,section,name)){
      const receipt=`<button class="go green" id="claimDetail" data-do="claimDetail:${job.n}">${orderClaimLabel(p,job)}</button>`;
      const confirm=dialog.querySelector('.rail .barActions > [data-menu="back"]:only-child');
      if(confirm)confirm.outerHTML=receipt;
      else{
        const bar=document.createElement('div');
        bar.className='dialogExit';
        bar.innerHTML=receipt;
        bar.append(dialog.querySelector('.popupClose'));
        dialog.append(bar);
      }
    }
    dialog.onclick=e=>{
      if(e.target===dialog){command('back');return}
      body.onclick(e);
    };
    view.append(dialog);
    dialog.querySelector('.popupClose').focus({preventScroll:true});
    for(const node of view.children)if(!node.inert&&node!==dialog&&node.id!=='guideHand'){node.dataset.obscured='';node.inert=true}
  }
  function info(text){
    const target=dialog?.querySelector('.dialogNotice')||pop;
    clearTimeout(timer);target.textContent=text;target.hidden=false;
    timer=setTimeout(()=>target.hidden=true,1650);
  }
  function reset(){
    stopDrill();
    retryDrill=null;
    rise.clear();
    hideDialog();
    fitting=null;stack=[];route='';back.hidden=true;pop.hidden=true;animated=null;viewing=false;
    delete panel.dataset.school;delete panel.dataset.page;delete panel.dataset.branch;
  }
  function paintAvatar(canvas,t){
    const kind=canvas.dataset.portrait,id=Number(canvas.dataset.idx);
    if(kind==='teacher'){
      const c=canvas.getContext('2d');c.clearRect(0,0,336,320);
      cell(c,'cast',id,0,168,311,292);
    }else if(kind==='friend'){
      partnerPortrait(canvas,id);
    }else if(kind==='mount')avatar(canvas,p,id,t,'mount');
    else if(kind==='set'){
      const art=gearArts[id],pulse=fullSet(p.wear)===art?attunedAt:-Infinity;
      avatar(canvas,p,p.ride,t,'full',Math.PI/4,(c,front)=>setAura(c,art,0,0,t,front,pulse,reduced.matches));
    }else avatar(canvas,p,kind==='steed'?mount:p.ride,t,kind==='face'?'face':'full');
  }
  function screen(section,title,top,center,foot='',classes=''){
    if(!viewing)rise.prepare();
    const page=`<div class="dojo ${classes}">${top?`<div class="pin">${top}</div>`:''}<div class="shelf">${center}</div>${foot?`<div class="rail">${foot}</div>`:''}</div>`;
    if(isDialog(route)){
      showDialog(section,title,page);mountFlames(dialog);mountIcons(dialog);
      for(const c of dialog.querySelectorAll('[data-portrait]'))paintAvatar(c,0);
      animated=dialog.querySelector('.setShowcase .animated')||animated;
      stamp='';sync(0);return;
    }
    viewing=true;panel.dataset.school=section;panel.dataset.page=route.split(':')[0];
    show(section,title,page);
    mountFlames(body);mountIcons(body);
    back.hidden=!stack.length;
    for(const c of body.querySelectorAll('[data-portrait]'))paintAvatar(c,0);
    animated=body.querySelector('.animated');
    stamp='';sync(0);
  }
  function sync(time){
    if(!viewing)return;
    if(route==='autoOptions'&&time)tickOptions(time);
    if(route==='dress'&&time)fitting?.(time);
    if(animated&&time-portraitAt>=1/30){
      if(animated.offsetWidth)paintAvatar(animated,time);
      portraitAt=time;
    }
    const key=[p.level,p.coins,p.xp,p.huntLoot.xp,p.kills,p.ore,p.stones,route==='friend'?p.bonds[ally]:0].join('/');
    if(stamp===key)return;
    stamp=key;
    if(route==='autoOptions'&&!optionRun)paintOptions();
    const xp=levelXP(p),bindings={coins:fmt(p.coins)+'냥',xp:fmt(p.xp)+' / '+fmt(xp),
      levelHint:p.xp>=xp?'성장 포인트 +1':!huntRoom(p)?(p.level<huntLevel(p)?'전리품 확인':'사냥 한도 도달'):fmt(xp-p.xp)+' 부족',spare:spare(p)+'점',ore:fmt(p.ore)+'개'};
    if(route==='char:2'){
      const fee=optionFee(p);
      bindings.rollCount=p.coins>=fee?fmt(Math.floor(p.coins/fee))+'회 가능':fmt(fee-p.coins)+'냥 부족';
    }
    if(route==='friend'){
      const meter=body.querySelector('.bondDetails');
      if(meter&&meter.dataset.value!==String(p.bonds[ally]))meter.outerHTML=bondDetails();
    }
    const strike=route==='forge'&&active().querySelector('[data-menu="strike"]');
    if(strike){
      const available=forgeAlerts(p).available[slot];
      bindings.strike=available?forgeNames[slot]+' 강화':'강화석 부족';
      strike.disabled=!available;
      strike.classList.toggle('notify',available);
    }
    if(route.startsWith('salvage:')){
      const [,s,id]=route.split(':').map(Number);
      bindings.previewOre=fmt(p.ore)+'개 → '+fmt(p.ore+salvageValue(p,s,id))+'개';
    }
    for(const el of active().querySelectorAll('[data-bind]'))el.textContent=bindings[el.dataset.bind];
    for(const el of active().querySelectorAll('[data-cost]')){
      el.disabled=p.coins<Number(el.dataset.cost);
      if(el.dataset.menu.startsWith('train:'))el.classList.toggle('notify',!el.disabled);
    }
    const fill=body.querySelector('.xpMeter i');if(fill)fill.style.width=Math.min(100,p.xp/xp*100)+'%';
    const levelBtn=body.querySelector('[data-menu="levelUp"]');
    if(levelBtn){levelBtn.disabled=p.xp<xp;levelBtn.classList.toggle('notify',!levelBtn.disabled)}
    // Field XP can reach the threshold while another character tab is open.
    const trainingTab=body.querySelector('[data-menu="char:0"]');
    trainingTab?.classList.toggle('notify',p.xp>=xp||trainingAlerts(p).some(Boolean));
  }
  const purse=()=>`<span class="cash">${glyph(13)}<span data-bind="coins"></span></span>`;
  const paid=(key,label,cost,cls='')=>`<button data-menu="${key}" class="${cls}" data-cost="${cost}">${label}</button>`;
  function scroller(){
    const all=active().querySelector('.dojo');
    return all?.scrollHeight>all?.clientHeight+1?all:active().querySelector('.shelf');
  }
  function navigate(next,replace=false,change={}){
    stopDrill();
    rise.clear();
    if(route&&!replace)stack.push({route,y:scroller()?.scrollTop||0,slot});
    slot=change.slot??slot;
    route=next;render(0);
  }
  function home(section,shortcut=''){
    reset();dir=0;scene=0;
    if(section==='character')attribute=-1;
    if(section==='character'&&shortcut.startsWith('drill:')){
      const index=Number(shortcut.split(':')[1]);
      retryDrill={index,level:p.training[index]};
    }
    if(section==='book'&&simpleBook(p)){bookView=0;fullLibrary=false}
    if(section==='book'&&['arts','mastery','slotArt','artLevel','loadout'].includes(mainJob(p).event))bookView=0;
    if(section==='gear'){
      workshop=shortcut==='craft'&&bountyOpen(p);
      setView=workshop||shortcut==='sets';slot=0;ally=p.friend||1;duetMode=0;mount=p.ride;
    }
    const marketPage=shortcut==='order'?'market:order':'market';
    navigate(({character:'char:0',gear:'armory',book:'library',shop:marketPage,profile:'profile'})[section]);
    if(retryDrill)body.querySelector('.drill.guided')?.scrollIntoView({block:'nearest'});
    // Field shortcuts return directly to the field without resolving a pending drop.
    if(section==='gear'&&shortcut==='spirit'){ally=spiritFriend;navigate('friend',true)}
    else if(section==='gear'&&shortcut==='mount')navigate('mount',true);
    else if(shortcut==='companion'||shortcut==='duet'){ally=shortcut==='duet'&&p.friend?p.friend:2;navigate('friend',true)}
    else if(shortcut==='pairGear'||shortcut==='bossSet'||shortcut==='bossPair')navigate(shortcut);
    else if(section==='gear'&&shortcut==='towerWeapon')navigate('towerWeapon');
    else if(section==='shop'&&shortcut&&shortcut!=='order')navigate(shortcut,true);
    else if(section==='shop'&&p.summon.pending)navigate('compare');
  }
  function previous(){
    rise.clear();
    const last=stack.pop();
    if(!last){exit();return}
    ({route,slot}=last);
    render(last.y);
  }
  function returnToBook(){
    const from=stack.findLastIndex(entry=>entry.route==='library');
    if(from<0)return route==='library'?render():home('book');
    const [{y}]=stack.splice(from);
    route='library';render(y);
  }
  function finishSlot(id,index,remove=false){
    if(index<0||index>=openSlots(p))return;
    const current=deck(p)[index],before=activePairs(p);
    if(remove){
      if(current!==id)return;
      deck(p)[index]=null;maintainPairs(p);
    }else if(current===id||!put(p,id,index))return;
    const ok=save(p);refresh();returnToBook();
    const placed=remove?index:deck(p).indexOf(id);
    const after=activePairs(p),broken=before.find(q=>!after.includes(q));
    const cell=body.querySelectorAll('.deckCell')[placed];
    cell?.classList.add(remove?'justRemoved':'justSet');
    const msg=broken?broken.name+' 조합 해제':remove?books[id].name+' 해제':placed+1+'번 · '+books[id].name+(current===null?' 장착':' 교체');
    info(ok?msg:'저장 공간을 확인해 주세요');
    sound('equip');
  }
  function render(scroll=scroller()?.scrollTop||0){
    const previousDialog=dialog?.dataset.detail;
    hideDialog();
    pop.hidden=true;
    if(isDialog(route)){
      // Rebuild the live page behind the dialog after an equip or purchase.
      const parent=stack.findLast(entry=>!isDialog(entry.route));
      if(parent){
        const current={route,slot};
        ({route,slot}=parent);
        render(parent.y);
        ({route,slot}=current);
      }
    }
    const [page,which,value]=route.split(':'),i=Number(which),j=Number(value);
    switch(page){
      case 'char':character(i);break;
      case 'optionRates':optionRates(i);break;
      case 'autoOptions':autoOptions();break;
      case 'ascended':showAscent();break;
      case 'exam':examIntro();break;
      case 'examEnd':examEnd();break;
      case 'examHelp':examHelp();break;
      case 'guideInfo':guideInfo(which);break;

      case 'refund':refundDialog();break;
      case 'profile':profile();break;
      case 'dress':outfits();break;
      case 'mount':mounts();break;
      case 'friend':partner();break;
      case 'armory':armory();break;
      case 'talismans':relicBook();break;
      case 'autoWear':autoWear();break;
      case 'pairGear':setLesson();break;
      case 'bossSet':case 'bossPair':bossDialog();break;
      case 'towerWeapon':towerWeaponDialog();break;
      case 'forge':forge();break;
      case 'forgeHelp':forgeHelp();break;
      case 'merge':merge();break;
      case 'fused':mergeResult();break;
      case 'salvage':salvageInfo(i,j);break;
      case 'salvaged':salvageResult(i,j);break;
      case 'gear':gearInfo(i,j);break;
      case 'sets':case 'setStats':setPanel(i,page==='sets');break;
      case 'collection':collection(i||0);break;
      case 'source':source(i);break;
      case 'library':library();break;
      case 'learnable':{
        const ids=newLessons;
        screen('character','무공 습득 완료',head('연우 Lv.'+p.level+' 달성',opensSlot(p)?openSlots(p)+'번 무공 칸 열림':'성장 포인트 +1'),
          ids.map(id=>btn('detail:'+id,artBanner(p,id),'artLink')).join(''),row(go('back','확인',true,'green')));
        break;
      }
      case 'links':linkPage(i,j);break;
      case 'pairPick':pickReplacement(i);break;
      case 'legacy':legacy();break;
      case 'art':detail(i);break;
      case 'place':place(i,j);break;
      case 'choose':choose(i);break;
      case 'market':market();break;
      case 'rates':rates(i);break;
      case 'drawOptions':drawOptions();break;
      case 'compare':compare();break;
    }
    if(dialog&&previousDialog){
      dialog.classList.add('continued');
      if(previousDialog===page)dialog.classList.add('sameDetail');
    }
    scroller().scrollTop=scroll;
  }
  function profile(){
    const s=stats(p);
    const headshot=`<div class="landscape">${face('full','','animated')}<div><small>${titles[p.rank]} · ${pathTitle(p)}</small><h3>Lv.${p.level} 연우</h3>${appearance(p).name} · ${steeds[p.ride]}</div></div>`;
    const fields=[['전투력',fmt(s.strength)],['사냥 경험치 한도','Lv.'+huntLevel(p)+' · '+nextHuntGate(p)+' 돌파 시 증가'],['최대 체력',fmt(s.max)],['기본 공격',fmt(Math.round(s.attack*28))],
      ['치명타 확률',pct(s.crit)],['치명타 피해',pct(s.critPower)],['피해 감소',pct(1-s.resist)],
      ['이동 속도',Math.round(s.speed)],['경공 재사용',Number(s.dash.toFixed(2))+'초'],
      ['전직 효과','공격력 · 체력 +'+careerBonus(p,gearLine(p.wear[0])).total+'%']];
    const activeSet=fullSet(p.wear);
    if(activeSet)fields.push([activeSet.set+' 세트',activeSet.name+' · 발동 중']);
    if(hasFortune(p,'cave'))fields.push(['숨은 무공','잔월비검 · 자동 발동']);
    if(hasFortune(p,'doctor'))fields.push(['체질','청명지체']);
    if(p.friend)fields.push(['동행',friends[p.friend][0]]);
    screen('profile','소협 정보',headshot,block(fields.map(([n,v])=>line(n,v)).join(''))+
      note('모아 둔 경험치와 전리품 경험치도 사냥 한도에 포함돼요.<br>한도에 도달하면 임무와 연무탑에서 경험치를 얻어요.'),
      row(go('dress','외형 성장',true,'')+go('char:0','수련하러 가기')));
  }
  function helpLink(id,title){
    return '<button class="forgeHelp" data-menu="guideInfo:'+id+'" aria-label="'+title+' 도움말">?</button>';
  }
  function guideInfo(id){
    const next=ranks[p.rank+1],{total,filled}=growthState(p);
    const data={
      growth:['성장',head('성장 포인트 '+spare(p)+' 보유','다음 승급까지 '+(total-filled)+'점'),
        '캐릭터 레벨을 직접 올릴 때마다 성장 포인트를 하나 얻어요. 육각형에서 능력치를 고르고 올리기를 누르세요.',
        '초반에는 힘으로 공격력을 높이고, 자주 쓰러지면 근골로 체력을 보강해 보세요.',
        '여섯 곳을 10점씩 채우고 승급하면 공격력과 체력에 각각 10%가 더해져요. 투자한 능력치는 유지돼요.',
        '무료 초기화는 성장 포인트를 모두 돌려주고 성장 승급도 되돌려요. 금화 수련과 경지는 유지돼요.'],
      realm:['경지 돌파',head(titles[p.rank],next?oneBased(next)+' 돌파 → '+titles[p.rank+1]:'최고 경지'),
        '필요한 관문을 깨면 경지 돌파를 누르세요. 비용 없이 단계마다 공격력과 체력에 각각 4%가 더해져요.',
        '삼류 무사부터 추가 능력치 5줄이 열려요. 이류 무사가 되면 옵션 수치와 S등급 확률이 올라요.',
        '옵션은 금화로 변경해요. 한 번에 40냥이고 잠근 줄마다 20냥이 추가돼요. 잠근 줄은 그대로 남아요.',
        '자동 변경을 시작하면 목표 등급 이상인 줄이 즉시 잠겨요. 변경 중에도 목표에 도달한 줄부터 잠가요. 직접 잠근 줄도 유지돼요.',
        '금화는 전리품이나 지령 보상으로 받을 수 있어요. 강호에서 황금전을 깨면 한꺼번에 많이 얻어요.'],
      friend:['동료',head('현재 동행',friends[p.friend][0]),
        '관문 돌파나 기연으로 동료가 합류해요. 얼굴을 고르고 동행하기를 누르세요. 함께 다니는 한 명의 효과만 적용돼요.',
        block(friends.slice(1).map(([name,effect,gate])=>line((gate===null?'기연':oneBased(gate))+' · '+name,effect)).join('')),
        '동료 무공이 적중하면 시전당 친밀도 1을 얻어요. 친밀도 레벨마다 위력 +8%. 연우도 Lv.10부터 Lv.190까지 레벨을 올릴 때마다 동료 기본 위력 +5%.',
        '친밀도 Lv.'+maxBond+'에 합격기가 열려요. 동료 머리 위에 금빛 별이 뜨면 연우의 공격 무공에 맞춰 함께 공격해요. 재사용 '+duetDelay+'초.',
        '일대일 비무에는 동료가 참전하지 않아요. 수련장에서는 친밀도가 오르지 않아요.'],
      mount:['탈것',head('현재 이동 방식',steeds[p.ride]),
        '처음부터 모든 탈것을 무료로 탈 수 있어요. 원하는 모습을 고르고 탑승 적용을 누르세요.',
        '탈것은 이동할 때 보이는 모습을 바꿔요. 이동 속도나 전투력은 그대로예요.',
        '걸어가기를 고르고 내리기를 누르면 다시 걸어 다녀요. 속도를 높이려면 캐릭터에서 이동 속도를 수련하세요.']
    };
    const [name,summary,...lines]=data[id];
    screen(['mount','friend'].includes(id)?'gear':'character',name+' 안내',summary,
      lines.map(text=>text.startsWith('<')?text:block(note(text))).join(''),row(go('back','확인')));
  }
  function outfits(){
    screen('profile','외형 성장','',fittingBody,fittingBar,'attire');
    fitting=fittingRoom(body,p,id=>{
      if(!wearLook(p,id,save)){info('저장 공간을 확인해 주세요');return false}
      loadForms(appearance(p).skin).catch(()=>info('외형 동작을 다시 불러오세요.'));
      refresh();sound('equip');
      info(id===autoLook?'전직과 돌파에 맞춰 외형이 바뀌어요':appearance(p).name+' 고정 · 능력치는 그대로예요');
      return true;
    });
  }
  function mounts(){
    const stage=`<div class="gallery">${face('steed','','animated')}<h3>${steeds[mount]} ${helpLink('mount','탈것')}</h3></div>`;
    const choices=`<div class="showGrid">${steeds.map((name,i)=>pick('try:'+i,face('mount',i)+name,i===mount,i===p.ride?'isOn':'')).join('')}</div>`;
    screen('gear','탈것',stage,note('무료로 갈아탈 수 있어요. 이동 속도와 전투력은 그대로예요.')+choices+row(go('outfit',mount===p.ride?'사용 중':mount===4?'내리기':'탑승 적용',mount!==p.ride)),gearTabs(2));
  }
  function character(i){
    const s=stats(p);
    const upcoming={...p,level:p.level+1};
    const cost=studyOrder.filter(id=>!p.owned[id]&&syllabus[id][1]===upcoming.level)
      .map(id=>({id,...requirements(upcoming,id)})).filter(r=>r.ready&&r.advanced)
      .map(r=>books[r.id].name+' 자동 습득 · '+gear[r.slot][r.item]+' 1개와 비급 1권 사용').join('<br>');
    const summary=`<div class="heroStrip">
      ${btn('profile',face('face')+'<small>정보 ›</small>','headPic')}
      <div><div class="heroName">Lv.${p.level} 연우 <span>${titles[p.rank]}</span></div>
      <div class="xpBand">${bar(p.xp,levelXP(p),'xpMeter')}<span>경험치　<b data-bind="xp"></b></span></div>
      <div class="worth"><span>전투력 <b>${fmt(s.strength)}</b></span>${purse()}</div></div>
      ${go('levelUp','레벨업<small data-bind="levelHint"></small>',p.xp>=levelXP(p),'green raiseLevel')}</div>
      <button id="levelSource" data-do="levelSource" hidden></button>`+(cost?note(cost):'');
    const center=[training,growth,elevation,career][i]();
    panel.dataset.branch=String(i);
    const alerts=characterAlerts(p,{guided:p.showHints});
    const shown=Math.max(i+1,alerts.tabs.length);
    const meanings=['금화','포인트','관문','시험'];
    const nav=tabs.slice(0,shown).map((t,k)=>t+'<small>'+meanings[k]+'</small>');
    const barTabs=shown===1?'':tabRow('char',nav,i,'growthTabs',alerts.tabs);
    screen('character','캐릭터',i===3?careerStrip():summary,center,barTabs,i===3?'cultivate trials':'cultivate');
  }
  function training(){
    const display=(s,i)=>[fmt(Math.round(s.attack*28)),fmt(s.max),pct(s.critPower),pct(s.crit),pct(1-s.resist),fmt(Math.round(s.speed))][i];
    const current=stats(p),job=mainJob(p);
    const retry=retryDrill&&p.training[retryDrill.index]===retryDrill.level;
    const focus=retry?retryDrill.index:trainingTarget(job),limits=trainingLimits(p);
    return `<div class="trainGrid">${powerNames.map((n,i)=>{
      const k=p.training[i],cost=fee(p,i),training=p.training.slice();
      const target=focus===i,capped=k>=limits[i];
      training[i]++;const next=stats({...p,training});
      const hint=target?(retry?' · 추천':' / '+job.goal):'';
      return `<div class="drill${target?' guided':''}">${jewel(6+i)}<div><span>Lv.${k}${hint}</span> ${n}<strong>${display(current,i)} <i>›</i> ${capped?'최대':display(next,i)}</strong></div>
        ${capped?go('',k>=trainingMax[i]?'최대 수련':'현재 능력치 상한',false):paid('train:'+i,'수련 '+cash(cost),cost,'go coinBtn')}</div>`;
    }).join('')}</div>`;
  }
  function growth(){
    const {stage,levels,filled,total,carry,ready,bonus}=growthState(p);
    const job=mainJob(p);
    const target=stage===(job.growthStage??2)&&job.event==='points'&&job.count<job.goal?job.attribute:null;
    if(attribute<0)attribute=target??Math.max(0,levels.findIndex(n=>n<growthCap));
    const selected=attribute,left=spare(p),limit=growthCap-levels[selected],amount=Math.min(limit,left);
    const point=(i,r)=>[150+Math.sin(i*Math.PI/3)*r,150-Math.cos(i*Math.PI/3)*r];
    const shape=values=>values.map((r,i)=>point(i,r).join(',')).join(' ');
    const center=`<div class="hexCore"><b>${stage}단계</b><span>${filled}/${total}</span></div>`;
    const points=levels.map((n,i)=>point(i,n/growthCap*102));
    const chart=`<div class="growthHex"><svg viewBox="0 0 300 300" aria-hidden="true">
      ${[1,.75,.5,.25].map(f=>'<polygon points="'+shape(levels.map(()=>102*f))+'"/>').join('')}
      ${levels.map((_,i)=>{const [x,y]=point(i,102);return `<line x1="150" y1="150" x2="${x}" y2="${y}"/>`}).join('')}
      <polygon class="filledHex" points="${points.map(a=>a.join(',')).join(' ')}"/>
      ${points.map(([x,y],i)=>levels[i]?`<path d="M150 150 L${x} ${y}"/><circle cx="${x}" cy="${y}" r="5"/>`:'').join('')}
      </svg>${center}${levels.map((n,i)=>{
        const [x,y]=point(i,118),max=n===growthCap;
        return `<button class="growthNode${max?' capped':''}" data-menu="attribute:${i}" aria-pressed="${selected===i&&!ready}"
          aria-label="${growthNames[i]} · ${powerNames[i]} ${n}/${growthCap}" style="left:${x/3}%;top:${y/3}%">
          ${jewel(6+i)}<b>${max?'MAX':n+'/'+growthCap}</b></button>`;
      }).join('')}</div>`;
    const value=n=>powerText(selected,growthRate[selected]*(p.growth[selected]+n));
    const amountButtons=limit?
      go('point:'+selected,left?growthNames[selected]+' 올리기':'포인트 부족',amount>0,amount?'green notify':'green'):
      go('attribute:'+levels.findIndex(n=>n<growthCap),'다음 능력치 ›',!ready,left?'secondary notify':'secondary');
    const side=ready?
      `<strong>육각형 완성</strong><small>성장 ${stage} → ${stage+1}단계</small>
        <span>공격력 · 체력</span><b>+${bonus}% → +${bonus+growthBonus}%</b>
        ${go('advanceGrowth','성장 승급',true,'notify')}<small>포인트 소모 없음</small>`:
      `<strong>${growthNames[selected]} Lv.${levels[selected]}${selected===target?' / '+job.goal:''}</strong>
        <span>${powerNames[selected]} · 누적</span><b>${value(0)}${limit?' → '+value(1):''}</b>
        <small>${!limit?'이번 단계 최대치':left?'1포인트당 '+powerText(selected,growthRate[selected]):'레벨업 시 +1'}</small>
        ${amountButtons}`;
    const heading=head('성장 '+stage+'단계 '+helpLink('growth','성장'),chip(14,'성장 포인트 '+fmt(left)));
    return heading+`<div class="growthBoard${ready?' complete':''}">${chart}<div class="growthDetail">${side}</div></div>`+
      `<div class="growthFoot"><span>승급 보너스 · 공격력과 체력 +${bonus}%</span>${btn('refund','무료 초기화','subtle',p.growth.some(Boolean))}</div>`+
      note(ready?'승급 후에도 투자한 능력치는 모두 유지돼요.':'레벨업마다 1포인트 · 버튼을 길게 누르면 연속으로 올려요.')+
      (carry?note('이전 버전에서 투자한 '+fmt(carry)+'점의 효과도 유지 중이에요. 다음 단계에 순서대로 표시돼요.'):'');
  }
  function refundDialog(){
    const {stage,bonus}=growthState(p),spent=p.growth.reduce((s,n)=>s+n,0);
    screen('character','성장 포인트 초기화','',block(head('투자한 성장 포인트 전부 회수',spent+'점')+
      line('성장 단계',stage+'단계 → 1단계')+line('승급 보너스','+'+bonus+'% → 0%')+
      line('남은 성장 포인트',spare(p)+'점 → '+(spare(p)+spent)+'점'))+
      note('투자한 능력치와 성장 승급을 초기화해요. 캐릭터 레벨, 금화 수련과 경지 돌파는 유지돼요.'),
      row(go('back','취소',true,'secondary')+go('confirmRefund','무료 초기화',true,'releaseArt')));
  }
  const gradeSeal=letter=>`<b class="gradeSeal grade-${letter}" aria-label="${letter}등급">${letter}</b>`;
  function elevation(){
    const after=ranks[p.rank+1],ready=cleared(p)>=after,level=optionLevel(p),kept=p.locks.filter(Boolean).length;
    const unlocked=p.locks.length-kept,cost=optionFee(p);
    const change=unlocked?
      '<div class="rollWallet"><span>보유 '+purse()+'</span><strong data-bind="rollCount"></strong></div>'+
      paid('roll',unlocked+'줄 변경'+cash(cost),cost,'go')+go('autoOptions','자동 변경'):
      go('roll','모두 잠김 · 한 줄 이상 풀어 주세요',false);
    return head(titles[p.rank]+' '+helpLink('realm','경지 돌파')+' · 공격력과 체력 +'+p.rank*4+'%',go('ascend',!after?'최고 경지':ready?'경지 돌파':oneBased(after)+' 돌파 필요',ready,ready?'green notify':'green'))+
      (p.rank?head('돌파 옵션 Lv.'+level+btn('optionRates:'+level,'등급 확률','rateLink'),tabRow('option',presetNames,p.optionPage,'presets')):'')+
      `<div class="optList">${p.options.map((v,i)=>btn('lock:'+i,
        (p.rank?gradeSeal(optionGrade(p,i)):'')+jewel(6+i)+powerNames[i]+'<strong>'+powerText(i,v)+'</strong>'+
        (p.rank?'<span class="lockChip"><i></i>'+(p.locks[i]?'잠김':'잠그기')+'</span>':''),p.locks[i]?'keep':'',!!p.rank)).join('')}</div>`+
      (p.rank?row(change)+
        note('잠금 '+kept+' / 5 · 기본 40냥 + 잠근 줄마다 20냥'):note(oneBased(after)+' 돌파 후 '+titles[1]+'로 올라가면 공격력·체력 +4%와 추가 능력치 5줄을 얻어요.'));
  }
  let optionRun=null,nextRollAt=0;
  function autoOptions(){
    const choose=optionTargets.map(grade=>
      `<button class="pickTab" data-menu="rollGoal:${grade}" aria-pressed="${p.optionTarget===grade}">${gradeSeal(grade)}${grade==='S'?'등급':'이상'}</button>`).join('');
    const rows=p.options.map((value,i)=>`<div class="rollLine">
      ${gradeSeal(optionGrade(p,i))}${jewel(6+i)}${powerNames[i]}<strong></strong><span class="lockChip"></span></div>`).join('');
    screen('character','돌파 옵션 자동 변경',
      head('돌파 옵션 '+(p.optionPage+1)+'번 · 목표 등급',purse())+
      '<div class="rollTargets" role="group" aria-label="자동 잠금 목표 등급">'+choose+'</div>',
      '<div class="rollTip">목표 등급 이상은 자동으로 잠그고, 잠긴 줄은 유지해요.</div>'+
      '<div class="rollLines">'+rows+'</div>',
      '<div class="rollTotals"><span></span><strong></strong></div>'+
      '<div class="rollMessage" role="status"></div>'+row(go('startRoll','자동 변경 시작')),'rollSetup');
  }
  function paintOptions(){
    const plan=optionPlan(p);
    const running=!!optionRun&&!optionRun.reason;
    const preset=dialog.querySelector('.rollSetup');
    preset.classList.toggle('rolling',running);
    for(const button of preset.querySelectorAll('.rollTargets button')){
      button.disabled=!!optionRun;
      button.setAttribute('aria-pressed',String(button.dataset.menu==='rollGoal:'+p.optionTarget));
    }
    let pending=0;
    preset.querySelectorAll('.rollLine').forEach((el,i)=>{
      const grade=optionGrade(p,i),seal=el.firstElementChild;
      if(seal.textContent!==grade){
        seal.textContent=grade;seal.className='gradeSeal grade-'+grade;
        seal.setAttribute('aria-label',grade+'등급');
      }
      const text=powerText(i,p.options[i]),value=el.querySelector('strong');
      if(value.textContent!==text)value.textContent=text;
      const lock=el.lastElementChild,held=p.locks[i],keep=plan.locks[i];
      if(keep&&!held)pending++;
      const label=held?'잠김':keep?'잠금 예정':running?'변경 중':'변경 대상';
      if(lock.textContent!==label)lock.innerHTML=(keep?'<i></i>':'')+label;
      el.classList.toggle('keep',keep);
      el.classList.toggle('held',held);
    });
    const missing=plan.fee-p.coins;
    const totals=preset.querySelector('.rollTotals'),button=preset.querySelector('.barActions button');
    const status=preset.querySelector('.rollMessage');
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
    set(totals.firstElementChild,optionRun?fmt(optionRun.count)+'회 변경 · '+fmt(optionRun.spent)+'냥 사용':
      '잠금 '+(p.locks.length-plan.open)+'줄 · 변경 '+plan.open+'줄');
    set(totals.lastElementChild,plan.open?'다음 '+fmt(plan.fee)+'냥':'모두 잠김');
    const reasons={locked:'모든 줄이 잠겨 자동 변경을 마쳤어요.',gold:'금화가 부족해 자동 변경을 멈췄어요.',
      stopped:'자동 변경을 멈췄어요. 현재 옵션을 유지해요.',save:'저장 실패로 중지했어요. 마지막 변경 비용은 쓰지 않았어요.'};
    const message=optionRun?.reason?reasons[optionRun.reason]:
      !plan.open?'현재 옵션을 모두 잠가요. 금화는 쓰지 않아요.':
      missing>0?'금화 '+fmt(missing)+'냥 부족'+(pending?' · 목표에 도달한 줄만 잠글 수 있어요.':''):
      '잠금 한 줄당 +20냥 · 금화가 부족하면 멈춰요.';
    set(status,message);
    button.disabled=!optionRun&&!pending&&missing>0;
    button.dataset.menu=running?'stopRoll':optionRun?'back':'startRoll';
    button.classList.toggle('releaseArt',running);
    const lockOnly=!plan.open||(pending&&missing>0);
    set(button,running?'자동 변경 중지':optionRun?'확인':lockOnly?pending+'줄 잠그기':'자동 변경 시작');
  }
  function tickOptions(time){
    if(!optionRun||optionRun.reason||time<nextRollAt)return;
    const locks=p.locks;
    // Accelerate long searches, pausing at each new lock without replaying missed ticks.
    optionRun.step(optionRun.count<4 ? 1 : optionRun.count<20 ? 3 : 8);
    const secured=p.locks.some((on,i)=>on&&!locks[i]);
    nextRollAt=time+(secured ? .6 : optionRun.count<4 ? .3 : .16);
    if(secured)sound('up');
    refresh();
    paintOptions();
  }
  function stopOptions(){
    if(!optionRun||optionRun.reason)return;
    optionRun.stop();
    paintOptions();
  }
  window.addEventListener('blur',stopOptions);
  window.addEventListener('pagehide',stopOptions);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopOptions()});
  function optionRates(level){
    const levels=[1,2].map(n=>pick('optionRates:'+n,'Lv.'+n+(n===optionLevel(p)?' · 현재':''),level===n)).join('');
    const unlocked=p.locks.filter(locked=>!locked).length;
    const rate=optionTables[level].find(([grade])=>grade==='S')[1]/100;
    const chance=100*(1-(1-rate)**unlocked);
    const rows=optionTables[level].map(([letter,chance,low,high])=>
      `<tr><td>${gradeSeal(letter)}</td><td>+${low}${low===high?'':'~'+high}%</td><td>${chance}%</td></tr>`).join('');
    screen('character','돌파 옵션 등급',head('돌파 옵션 등급','')+'<div class="switches">'+levels+'</div>',
      block(`<table class="rollChart"><thead><tr><th>등급</th><th>옵션 수치</th><th>한 줄당 확률</th></tr></thead><tbody>${rows}</tbody></table>`+
        (unlocked?line(unlocked+'줄 변경 시 S등급 1개 이상',Number(chance.toFixed(3))+'%'):note('모든 줄이 잠겨 있어요.')))+
      note('삼류 무사부터 Lv.1, 이류 무사부터 Lv.2가 적용돼요. 기존 옵션은 변경하기 전까지 등급과 수치가 유지돼요.')+
      note('치명타 확률과 피해 감소는 %p 단위로 적용돼요.'),row(go('back','확인')));
  }
  function showAscent(){
    const now=stats(p),old=beforeAscent;
    const gain=(name,a,b)=>line(name,fmt(a)+' <i>›</i> <b>'+fmt(b)+'</b>');
    const unlock=['','돌파 옵션 5개 개방','돌파 옵션 Lv.2 개방'][p.rank];
    const banner='경지 돌파';
    const garment=jobLook(p.path,p.rank);
    const gained='새 외형 · '+garment.name+(p.look===autoLook?' 착용':' 획득');
    const from=titles[p.rank-1],to=titles[p.rank];
    screen('character',banner,'',
      `<div class="ascendSky"><canvas width="800" height="430" class="ascentStage"></canvas>
        <div class="ascendTitle">${banner}</div>
        <div class="realmName">${from} <i>›</i> <b>${to}</b></div></div>`+
      block(gain('전투력',old.strength,now.strength)+gain('공격력',Math.round(old.attack*28),Math.round(now.attack*28))+gain('체력',old.max,now.max))+
      note(gained+(unlock?'<br>'+unlock:'')+(ranks[p.rank+1]?'<br>다음 경지 · '+titles[p.rank+1]+' ('+oneBased(ranks[p.rank+1])+' 돌파)':'')),row(go('back','확인')),'realm');
    playAscension(active().querySelector('.ascentStage'),garment,sound,false,jobLook(p.path,p.rank-1));
  }
  function chooseExam(prefer=p.path||1){
    jobPath=prefer;jobTier=currentRank(p,jobPath);
  }
  function careerStrip(){
    return `<div class="careerStrip">${btn('profile',face('face')+`Lv.${p.level}　${pathTitle(p)} ›`)}
      <span>${p.path?discipline(p.path,schoolRank(p,p.path)).name+' · '+schoolRank(p,p.path)+'단':'사부 1명 격파 → 첫 전직'}</span>${btn('examHelp','?','examHelp')}</div>`;
  }
  function examHelp(){
    const bonus=careerBonus(p,gearLine(p.wear[0]));
    screen('character','전직 안내',head('직업별 독립 승급','최고 '+Math.max(...p.career.levels)+' / '+lastRank+'단계'),
      block(line('최고 단계 보너스','공격력 · 체력 +'+bonus.common+'%')+
        line(gear[0][p.wear[0]]+' 계열','공격력 · 체력 +'+bonus.weapon+'%'))+
      note('선택한 사부만 60초 안에 이기면 즉시 승급해요. 첫 직업은 자동 적용되고, 이후에는 배운 직업으로 자유롭게 바꿀 수 있어요.')+
      block([1,2,3].map(id=>line(schoolsFor(id),paths[id][1])).join(''))+
      note('직업 효과는 현재 직업 하나만 적용돼요. 공통 능력치는 가장 높은 단계 기준이고, 착용 무기 계열은 해당 시험 한 단계마다 10%가 더해져요.'),
      row(go('back','확인')));
  }
  function schoolsFor(id){
    return [1,3,6,9].map(n=>examState(p,id,n).title).join(' › ');
  }
  function examReward(s){
    return '공격력 · 체력　'+(s.common?'공통 +'+s.common+'% · ':'')+s.school.weapon+' +10%';
  }
  function career(){
    // Keep duel-only graphics out of field startup. Until they arrive the
    // standard teacher poses and the shared impact sheets remain available.
    loadDuel(jobPath).then(prepareSpirits).catch(()=>{});
    loadForms(jobLook(jobPath,p.rank).skin).catch(()=>{});
    const s=examState(p,jobPath,jobTier),rank=schoolRank(p,jobPath);
    const style=discipline(jobPath,jobTier);
    const cards=[1,2,3].map(id=>{
      const x=examState(p,id),n=schoolRank(p,id);
      const hint=p.path===id?'사용 중':licensed(p,id)?'변경 가능':x.open?paths[id][1]:
        cleared(p)<x.gate?oneBased(x.gate)+' 돌파':'Lv.'+x.level+' 개방';
      return pick('examPath:'+id,`<b>${pathTitle(p,id)}</b>${face('teacher',x.school.portrait)}
        <span class="steps">${x.school.mentor} · ${n}단</span><small>${hint}</small>`,id===jobPath,
        'examCard art'+id+(x.open?' notify':'')+(id===p.path?' passed':''));
    }).join('');
    const tier=`<div class="examTier">${btn('tier:'+(jobTier-1),'‹','tierArrow',jobTier>1)}
        <div><b>${jobTier}단계</b><small>${s.passed?'승급 완료':s.now?'다음 시험':'미리보기'}</small></div>
        ${btn('tier:'+(jobTier+1),'›','tierArrow',jobTier<lastRank)}
        <div class="tierStatus">${s.title} · ${s.school.mentor}</div></div>`;
    const req=[];
    if(!s.now&&!s.passed)req.push((jobTier-1)+'단계 승급');
    if(p.level<s.level)req.push('Lv.'+s.level);
    if(cleared(p)<s.gate)req.push(oneBased(s.gate)+' 돌파');
    const action=licensed(p,jobPath)&&jobPath!==p.path?go('path:'+jobPath,pathTitle(p,jobPath)+' 전직',true,'secondary'):'';
    const prompt=s.passed?schoolsFor(jobPath):s.open?examReward(s):req.join(' · ')+' 필요';
    const detail=`<div class="examDetail">
      <div>${gearIcon(0,trialWeapon(p,jobPath).id)}<div><b>${style.name} · ${paths[jobPath][1]}</b>
      <span>${style.detail}</span></div></div>
      <small>${prompt}</small>
      ${row(action+(!s.passed?go('exam',s.open?(rank?'승급 시험':'전직 시험'):'도전 조건 미달',s.open,s.open?'green notify':'green'):
      rank<lastRank?go('tier:'+(rank+1),'다음 시험'):go('examHelp','최고 단계',true,'secondary')))}
      </div>`;
    return `<div class="examCards">${cards}</div>`+tier+detail;
  }
  function examIntro(){
    const s=examState(p,jobPath),run=prepareExam(p,jobPath),weapon=trialWeapon(p,jobPath);
    const signature=run.arts.at(-1);
    const lead=`<div class="examLead art${jobPath}">${face('teacher',s.school.portrait)}
      <div><small>시험관 · ${s.school.mentor}</small><b>${run.name}</b>${s.school.advice}</div></div>`;
    screen('character',run.name,'',lead+block(line('일대일 대련',run.span+'초 안에 '+run.target+' 격파')+
        line('사부의 무공',signature.name+' 외 '+(run.arts.length-1)+'종')+
        line(weapon.label,gear[0][weapon.id])+line('시험 중 효과',s.school.condition)+line('첫 승리',examReward(s)))+
      note(s.title+(s.rank>1?' 칭호 · ':' 전직 개방 · ')+paths[s.path][1]+
        (s.rank===1?'<br>수련한 능력치와 편성한 무공으로 겨뤄요.':'')+'<br>시험이 끝나면 원래 장비로 돌아와요.'),
      row(go('back','돌아가기',true,'secondary')+go('beginExam','시작하기')),'examDialog');
  }
  function examResult(run,reason,seconds,remaining=0){
    const old=stats(p),before=p.path;
    const key='career'+run.rank;
    const later=reason&&setTour(p,key,false,save,remaining)&&p.activities.chapterOrders.find(t=>t.key===key);
    if(!reason&&!commitCareer(p,careerWin(p,run)))reason='기록을 저장하지 못했어요';
    report={run,reason,seconds,old,before,later};
    reset();chooseExam(run.path);refresh();
    navigate('char:3');navigate('examEnd');
    if(!reason)rise.add('career',run.rank>1?'승급 완료':'전직 완료',old.strength,stats(p).strength);
  }
  function examEnd(){
    const {run,reason,seconds,old,before}=report,now=stats(p);
    const s=examState(p,run.path,run.rank),win=!reason;
    const title=win?(run.rank>1?'승급 완료':before?'직업 개방':'전직 완료'):reason==='시험 중단'?'시험 중단':'시험 실패';
    const previous=run.rank>1?s.school.titles[run.rank-2]+' '+(run.rank-1)+'단':'견습';
    const stopped=reason==='시험 중단';
    const result=`<div class="examScene art${run.path}${win?' passed':''}">
      <canvas width="900" height="430" aria-hidden="true"></canvas>
      <strong>${title}</strong>
      <div>${win?`${previous} <i>›</i> <b>${run.title} ${run.rank}단</b>`:run.name+' · '+run.target}</div>
    </div>`;
    const change=now.strength!==old.strength?
      line('전투력',`${fmt(old.strength)} › <span data-from="${old.strength}" data-strength="${now.strength}">${fmt(now.strength)}</span>`):
      line(s.school.weapon+' 계열 누적','공격력 · 체력 +'+careerBonus(p,s.school.family).weapon+'%');
    const gains=line(run.target+' 격파',seconds+'초')+change+
      line('공격력 · 체력',(run.common?'공통 +'+run.common+'% · ':'')+s.school.weapon+' +10%');
    const style=discipline(run.path,run.rank);
    const newClothes=run.rank===1?jobLook(run.path,p.rank):null;
    const message=(newClothes?'외형 개방 · '+newClothes.name+'<br>':'')+(p.path===run.path?'현재 직업 · '+pathTitle(p):'현재 '+pathTitle(p)+' · 시험 목록에서 '+run.title+' 전직 가능')+'<br>'+style.name+' · '+style.detail;
    let weaponTip='';
    if(win&&run.rank===1){
      const best=schoolWeapon(p,run.path),held=gear[0][p.wear[0]];
      weaponTip=!best?'대여 무기 반납 · '+held+' 유지. '+s.school.weapon+' 계열을 얻으면 장비에서 비교해 보세요.':
        best.id===p.wear[0]?held+' 착용 중 · 직업 무기 보너스 적용':
        held+' 유지 · '+gear[0][best.id]+' 장착 시 전투력 '+(best.delta>0?'+':'')+fmt(best.delta);
    }
    const failure=win?'':stopped?'이전 단계는 유지돼요. 언제든 다시 도전하세요.':
      reason.startsWith('체력')?'사부가 무공을 준비하면 경공으로 피하세요.':
      reason.startsWith('시간')?'두목에게 강한 무공을 편성하고 시험 무기를 강화해 보세요.':'다시 도전할 수 있어요.';
    const reminder=report.later?'<br>관문 '+(report.later.resumeGate-cleared(p))+'개를 더 깨거나 Lv.'+report.later.resumeLevel+'에 도달하면 시험을 다시 안내해요.':'';
    screen('character',title,'',result+(win?block(gains)+note(message+(weaponTip?'<br>'+weaponTip:'')):block(reason)+note(failure+reminder)),
      row(win?go('back','시험 목록'):go('back','시험 목록',true,'secondary')+go('retryExam','다시 도전')),'examDialog verdict');
    playExamResult(active().querySelector('.examScene canvas'),run,win&&newClothes?newClothes:appearance(p),win,sound);
  }

  function gearTabs(i){
    const warn=i!==0&&gearAlert(p);
    return '<div class="switches">'+equips.map((n,j)=>pick('eqpage:'+j,n,i===j,(!j&&warn||j===1&&partnerNotice(p))?'notify':'')).join('')+'</div>';
  }
  // The same two-character seal follows a set across every equipment slot.
  const seal=id=>`<span class="setMark grade${gearGrade(id)}">${setName(id)}</span>`;
  const equipBox=(s,g)=>`<span class="slotArt grade${gearGrade(g)}">${gearIcon(s,g)}${seal(g)}<b>+${p.forge[forgeIndex(s,g)]}</b></span>`;
  function wornNotice(before,notice){
    const now=fullSet(p.wear);
    if(before!==now&&now){
      attunedAt=performance.now()/1000;
      notice=now.set+' 세트 완성 · '+now.name+' 발동';
    }else if(before&&!now)notice+=' · '+before.name+' 해제';
    commit(notice);
    if(before!==now&&now)active().querySelector('.activeCrest,.setPower')?.classList.add('setArrived');
  }
  function changeNotice(next,preview=false){
    const old=fullSet(p.wear),active=fullSet(next);
    if(old===active)return '';
    return `<div class="switchSet">${preview?'장착 시':''}${old?`<b>${old.name} 해제</b>`:''}${active?`<strong>${active.name} 발동</strong>`:''}</div>`;
  }
  function autoWear(){
    const next=recommended(p),after=stats({...p,wear:next}).strength,before=stats(p).strength;
    const list=parts.map((name,s)=>`<span class="previewEquip">${equipBox(s,next[s])}${name}</span>`).join('');
    screen('gear','자동 장착',head('자동 장착','높은 등급 우선'),
      `<div class="wearSlots">${list}</div>`+block(line('전투력',fmt(before)+' → '+fmt(after))+changeNotice(next))+
      note('지금 입고 있는 세트의 고유 효과와 오라가 해제돼요. 기존 장비는 가방에 남아요.'),
      row(go('back','취소',true,'secondary')+go('applyBest','자동 장착')),'autoWear');
  }
  function outfitBook(craft=false){
    const unlocked=bountyOpen(p);
    const rows=gearArts.slice(craft?firstRelic:0,unlocked?gearArts.length:firstRelic).map(art=>({art,owned:setOwned(p,art.id),worn:setSkill(art.id,p.wear).count}));
    rows.sort((a,b)=>Number(b.worn===4)-Number(a.worn===4)||b.owned-a.owned||b.worn-a.worn||gearGrade(b.art.id)-gearGrade(a.art.id));
    const count=rows.filter(a=>a.owned===4).length;
    const tabs=unlocked?`<div class="relicNav">
      ${btn('craftList:'+Number(craft),craft?'‹ 전체 세트':'장비 제작 ›','forgeLink')}
      ${craft?btn('goBounty',soulCount(p)+'　추적전 ›','soulLink'):soulCount(p)}</div>`:'';
    return tabs+`<div class="stockHeading"><b>완성 ${count} / ${rows.length}</b><span>${craft?'세트 선택 후 원하는 부위를 눌러요':'4부위 장착 시 고유 효과 발동'}</span></div>`+
      rows.map(({art,owned,worn})=>{
        const {id,set,name,color}=art;
        const pieces=parts.map((_,s)=>`<span class="${p.wear[s]===id?'on':p.bag[s][id]?'':'missing'}">${gearIcon(s,id)}</span>`).join('');
        const status=worn===4?'발동 중':owned===4?'장착 가능':owned+' / 4';
        return `<button class="setRow grade${gearGrade(id)}${isRelic(id)?' heirloom':''}${worn===4?' current':owned===4?' complete':!owned?' empty':''}" style="--qi:${color}" data-menu="sets:${id}"
          aria-label="${set} 세트 · ${name} · ${owned}부위 보유 · ${worn}부위 장착${owned===4?' · '+status:''}">
          ${crest(id)}<span class="setLabel">${set}<small>${name}</small></span>${pieces}<b>${status}</b><i>›</i></button>`;
      }).join('');
  }
  function stock(g,bag){
    const order=inventoryOrder(p);
    const owned=order.filter(id=>bag[id]).sort((a,b)=>Number(b===g)-Number(a===g)||gearGrade(b)-gearGrade(a)||setOwned(p,b)-setOwned(p,a));
    const grid=ids=>`<div class="stock">${ids.map(id=>{
      const n=bag[id]??0,worn=g===id,grade=gearGrade(id);
      const status=worn?'착용 중':!n?'미보유':grade>gearGrade(g)?'장착 추천':'보유';
      return `<button class="piece grade${grade}${!n?' missing':worn?' worn':''}" data-menu="inspect:${slot}:${id}"
        aria-label="${grades[grade]} ${gear[slot][id]} · ${setName(id)} 세트 · ${status} ${n}개">
        <span class="stockArt">${gearIcon(slot,id)}${seal(id)}${n?`<em>${n}</em>`:''}${worn?'<i>장착</i>':''}</span></button>`;
    }).join('')}</div>`;
    const missing=order.filter(id=>!bag[id]);
    return `<div class="stockHeading"><b>보유 ${owned.length} / ${order.length}</b><span>장착 중 · 높은 등급순</span></div>`+
      grid(owned)+(missing.length?`<details class="unownedGear"><summary>미보유 장비 ${missing.length}종</summary>${grid(missing)}</details>`:'');
  }
  function relicBook(){
    const items=talismans.map(({name,gate,effect},j)=>{
      const id=j+1,owned=ownsTalisman(p,id),selected=p.talisman===id;
      return `<div class="amuletRow${selected?' selected':''}">
        ${relicIcon(id)}<div><strong>${name}</strong><span>${effect}</span></div>
        ${owned?selected?'<b>장착 중</b>':go('wearRelic:'+id,'장착'):'<b>'+(gate-100)/10+'-10 돌파</b>'}
      </div>`;
    }).join('');
    screen('gear','마교의 역습 · 법보',head('법보 장착',p.talisman?'1 / 1':'0 / 1'),
      `<div class="amulets">${items}</div>`+note('2회차부터 기본 전장과 관문에서 법보 한 개의 효과를 받아요.')+
      block(line('각성석',cinderIcon+' '+p.cinders+'개')+
        '<p>5관에서 1개, 10관에서 2개를 얻어요. Lv.5에 각성한 무공을 골라 각성석 3개로 진각성하면 전투 효과가 한 단계 더 올라요.</p>'),
      row(go('back','확인',true,'green')));
  }
  function armory(){
    const plan=fusionPlan(p),g=p.wear[slot],suggested=recommended(p),art=fullSet(p.wear);
    const better=suggested.map((id,s)=>id!==p.wear[s]);
    const equipped=p.wear.map((id,s)=>`<button class="standItem pos${s}" data-menu="inspect:${s}:${id}"
      aria-label="${parts[s]} · ${gear[s][id]} +${p.forge[forgeIndex(s,id)]} · ${setName(id)} 세트">${equipBox(s,id)}</button>`);
    const badges=art?`<button class="activeCrest" data-menu="sets:${art.id}" style="--qi:${art.color}">
      ${crest(art.id)}<span>${art.name}</span><b>4/4</b></button>`:[...new Set(p.wear)].map(id=>{
      const a=setSkill(id,p.wear);
      return `<button class="setSeal grade${gearGrade(id)}" data-menu="sets:${id}"
        aria-label="${a.name} 세트 ${a.count}부위 · ${powerNames[a.stat]} ${powerText(a.stat,a.value)}">${seal(id)}<b>${a.count}/4</b></button>`;
    }).join('');
    const rack=`<div class="rack${art?' attuned':''}" style="--qi:${art?.color||'transparent'}">${equipped.join('')}${art?face('set',art.id,'animated'):face('full','','animated')}
      <div class="seals" aria-label="세트 효과">${art?'':'<span>세트</span>'}${badges}</div>
      ${btn('best','자동 장착','wearAuto'+(better.some(Boolean)?' notify':''),better.some(Boolean))}</div>`;
    const tabs=`<div class="partTabs">
      ${parts.map((name,s)=>`<button data-menu="part:${s}" aria-pressed="${!setView&&slot===s}" aria-label="${name}">
      ${gearIcon(s,p.wear[s])}${name}${better[s]?'<i>⬆</i>':''}</button>`).join('')}
      <button data-menu="setView" aria-pressed="${setView}">${crest(art?.id??g)}세트</button></div>`;
    const inventory=setView?outfitBook(workshop):stock(g,p.bag[slot]);
    const simple=introductory(p)&&p.step<5;
    const blocked=!plan.count&&plan.blockedGrade!=null;
    const mergeLabel=blocked?grades[plan.blockedGrade]+' 합성<small>Lv.'+fusionLevel(plan.blockedGrade)+' 개방</small>':'합성';
    const actionBar=`<div class="armoryActions">${btn('forge:'+forgeIndex(slot,g),jewel(12)+'강화',(simple&&!plan.count&&!blocked?'smallAction go':'smallAction')+(forgeAlerts(p).any?' notify':''))}
      ${!simple||plan.count||blocked?go('merge',mergeLabel,!!plan.count,plan.count?'notify':''):''}
      ${simple?'':btn('collection',jewel(14)+'도감','smallAction')}
      ${p.round>=2?btn('talismans',relicIcon(p.talisman||1)+'법보','smallAction lawBook'):''}</div>`;
    const hunt=gearFor(p,presetFor(p,'hunt')),different=!sameGear(hunt,p.wear);
    const shortcut=document.getElementById('gearStrategy');
    shortcut.textContent=different?'사냥 · '+wearName(hunt)+' ›':'자동 편성';
    shortcut.setAttribute('aria-label',different?'사냥 중인 장비 · '+wearName(hunt)+' · 자동 편성 열기':'무공과 장비 자동 편성');
    screen('gear',different?'기본 장비':'장비',rack+tabs,inventory,actionBar+gearTabs(0),'equipment');
  }
  function setContents(id,selected=-1,reel=false){
    const a=setSkill(id,p.wear);
    const swap=selected>=0&&p.wear[selected]!==id&&p.bag[selected][id]>0;
    const old=swap?setSkill(p.wear[selected],p.wear):null;
    const steps=a.steps.map((v,k)=>{
      const current=k+1===a.count,next=swap&&k===a.count;
      return `<div class="${current?'applied':next?'predicted':''}"><b>${k+1}부위</b>
        <span>${powerNames[a.stat]} ${powerText(a.stat,v)}</span>${current?'<i>적용 중</i>':next?'<i>장착 시</i>':''}</div>`;
    }).join('');
    const list=p.bag.map((bag,s)=>{
      const worn=p.wear[s]===id,make=isRelic(id)&&!bag[id];
      return `<button data-menu="inspect:${s}:${id}" class="setPart grade${gearGrade(id)}${worn?' on':make?' craftable':!bag[id]?' locked':''}"
        aria-label="${gear[s][id]} ${worn?'장착 중':bag[id]?'보유':make?'제작':'미보유'}" ${selected===s?'disabled':''}>
        ${gearIcon(s,id)}${worn?'<i>장착</i>':make?'<i>제작</i>':''}</button>`;
    }).join('');
    const art=gearArts[id],active=a.count===4;
    const change=swap?`<div class="setChange">장착 시 ${seal(id)} ${a.count} → ${a.count+1}부위
      ${seal(old.id)} ${old.count} → ${old.count-1}부위</div>`:'';
    const power=`<div class="setPower${active?' lit':''}" style="--qi:${art.color}">
      <div>${crest(id)}<span><strong>${art.name}</strong><small>${art.condition} · 재사용 ${art.cd}초</small></span>
      <b>${active?'발동 중':swap&&a.count===3?'장착 시 발동':'4부위 효과'}</b></div>
      <p>${art.description}</p></div>`;
    const title=selected>=0?`<div class="setTitle">${seal(id)}<strong>세트</strong><span>${a.count} / 4부위 장착</span></div>`:'';
    const info=reel?`<canvas width="812" height="420" id="setReel" aria-label="${art.name} 발동 시연"></canvas>`:
      `<div class="setSteps">${steps}</div>`;
    return title+change+power+`<div class="setParts">${list}</div>`+info;
  }
  function gearInfo(s,g){
    const current=p.wear[s],amount=p.bag[s][g],worn=current===g,index=forgeIndex(s,g);
    const next=p.wear.slice();next[s]=g;
    const n=gear[s][g],{stat,value}=gearBonus(g);
    const title=`<div class="inspect">${equipBox(s,g)}<div><small>${grades[gearGrade(g)]} · ${forgeNames[index]} · ${amount?'보유 '+amount+'개':'미보유'}</small>
      <h3>${n}</h3>${quality(s,g,p)}${value?'<br>추가 '+powerNames[stat]+' '+powerText(stat,value):''}</div></div>`;
    const before=stats(p).strength,after=stats({...p,wear:next}).strength;
    const result=gearGrade(g)+1;
    const fusionHint=result<grades.length&&p.level<fusionLevel(result)
      ?note('같은 장비 3개로 Lv.'+fusionLevel(result)+'부터 '+grades[result]+' 장비를 합성할 수 있어요.'):'';
    const detail=fusionHint+setContents(g,s)+changeNotice(next,!amount)+`<div class="gearDiff">${amount?'전투력':'장착 시 전투력'}　${fmt(before)}${!worn?` <b class="${after<before?'negative':''}">→ ${fmt(after)}</b>`:''}</div>`;
    const smith=forgeAlerts(p);
    if(isRelic(g)&&!amount){
      const spend=p.bounty.souls>0;
      if(spend)previewPrize([{slot:s,id:g}]);
      const action=spend?go('craft:'+s+':'+g,'마혼석 1개로 제작'):go('goBounty','추적전으로');
      screen('gear',n,title,detail,`<div class="craftBalance">${soulCount(p)}<span>제작 후 직접 장착해요</span></div>`+
        row(go('back','돌아가기',true,'secondary')+action),'pieceDetail crafting');
      return;
    }
    screen('gear',n,title,detail,row(go('salvage:'+s+':'+g,'여분 분해',!!salvageValue(p,s,g),'secondary')+
      go('forge:'+index,forgeNames[index]+' 강화',true,smith.ready||smith.available[index]?'green notify':'green')+
      go('wear:'+s+':'+g,worn?'장착 중':amount?'장착':'미보유',!!amount&&!worn,'')),'pieceDetail');
  }
  function setPanel(id,reel){
    const n=setOwned(p,id),next=parts.map(()=>id),worn=fullSet(p.wear)===gearArts[id];
    const before=stats(p).strength,after=stats({...p,wear:next}).strength;
    const hero=`<div class="setShowcase" style="--qi:${gearArts[id].color}">${face('set',id,'animated')}
      <div><b>${setName(id)} 세트</b><small>${grades[gearGrade(id)]} · ${n} / 4부위 보유</small></div>
      <div class="setActions">${btn('setMode:'+id,reel?'능력치 보기':'▶ 발동 보기','setMode')}
      ${btn('testSet:'+id,'세트 비교','setMode setTest')}</div></div>`;
    const action=worn?row(go('back','확인')):n===4?
      `<div class="gearDiff">전투력　${fmt(before)} <b class="${after<before?'negative':''}">→ ${fmt(after)}</b></div>`+
        changeNotice(next)+row(go('wearSet:'+id,'세트 장착')):
      isRelic(id)?`<div class="craftBalance">${soulCount(p)}<span>부위당 1개</span></div>`+
        (p.bounty.souls?note('원하는 부위의 ‘제작’을 누르세요.'):row(go('goBounty','추적전에서 마혼석 얻기'))):
      note('완성까지 '+parts.filter((_,s)=>!p.bag[s][id]).join(' · ')+' 필요');
    screen('gear','세트 효과',hero,setContents(id,-1,reel),action,'pieceDetail setDetails');
    if(reel)demo(id,0,'set');
  }
  function collection(tab=0){
    const {pair,full}=sets(p.wear);
    const summary=head('장비 도감',tab?'보유 부위순':'공격력 +'+pair*4+'% · 체력 +'+full*8+'%')+
      tabRow('catalog',['등급 보너스','세트 효과'],tab);
    let content;
    if(tab){
      content=outfitBook(workshop);
    }else{
      content='<div class="gradeList"><div><span>등급</span><span>착용</span><span>2부위 공격력</span><span>4부위 체력</span></div>'+
        grades.map((grade,k)=>{
          const n=p.wear.filter(id=>gearGrade(id)>=k).length;
          return `<div class="grade${k}"><span>${gearIcon(0,k)}${grade}</span><span>${n} / 4</span>
            <b class="${k===pair&&k?'on':''}">${k?'+'+k*4+'%':'—'}</b><b class="${k===full&&k?'on':''}">${k?'+'+k*8+'%':'—'}</b></div>`;
        }).join('')+'</div>';
    }
    const footer=tab?'세트를 눌러 고유 효과와 오라를 확인하세요.':'더 높은 등급도 포함해요. 각 열에서 달성한 최고 효과만 적용돼요.';
    screen('gear','장비 도감',summary,content,note(footer),'gearCatalog');
  }
  function merge(){
    const plan=fusionPlan(p),single=plan.steps.length===1;
    previewPrize(plan.list);
    const icon=(s,id)=>`<span class="material grade${gearGrade(id)}">${gearIcon(s,id)}</span>`;
    const plate=({slot:s,id,n,fromPrevious})=>{
      const copies=Array(3).fill(icon(s,id)).join('<i>+</i>');
      const use=fromPrevious?'앞 단계에서 만든 '+Math.min(3*n,fromPrevious)+'개 포함':'';
      return `<div class="fusionPlate">
        <div><div class="recipe">${copies}</div>
          <strong>${gear[s][id]} ×${fmt(3*n)}</strong>
          <span>${grades[gearGrade(id)]} · ${n}회 합성</span></div>
        <i class="toResult" aria-label="합성 후">➜</i>
        <div class="recipeResult"><div class="recipe">${icon(s,id+1)}</div>
          <strong>${gear[s][id+1]} ×${fmt(n)}</strong>
          <span>${grades[gearGrade(id+1)]}${plan.wear[s]===id+1?' · 착용 예정':''}</span></div>
        ${use?'<small>'+use+'</small>':''}</div>`;
    };
    const changes=parts.map((name,s)=>{
      const steps=plan.steps.filter(step=>step.slot===s);
      if(!steps.length)return '';
      const now=p.wear[s],after=plan.wear[s];
      const worn=now===after?'착용 유지 · '+gear[s][now]:'착용 변경 · '+gear[s][now]+' → '+gear[s][after];
      return head(name,worn)+steps.map(plate).join('');
    }).join('');
    let detail='';
    if(single){
      const {slot:s,id}=plan.steps[0];
      detail=block(head('합성 후 보유량','착용 장비 포함')+[id,id+1].map(i=>
        line(`<span class="mergeItem">${icon(s,i)}${gear[s][i]}</span>`,fmt(p.bag[s][i])+'개 → '+fmt(plan.bag[s][i])+'개')).join(''));
    }
    const summary=single?'':head('최종 획득 '+plan.list.reduce((n,r)=>n+r.qty,0)+'개','총 '+fmt(plan.count)+'회 합성')+
      '<div class="fusionLoot">'+plan.list.map(r=>`<div>${icon(r.slot,r.id)}<b>×${r.qty}</b>${gear[r.slot][r.id]}</div>`).join('')+'</div>';
    const warning=plan.steps.some(({slot:s,id})=>p.wear[s]===id&&!plan.bag[s][id]);
    const help=warning?'착용 중인 장비도 합성돼요. 위의 착용 변경을 확인하세요.':
      single?'같은 장비 3개를 한 단계 높은 장비 1개로 합쳐요.':'모든 부위에 적용돼요. 만든 장비도 3개가 모이면 다시 합쳐요.';
    const limit=p.level<rareFusionLevel?' 희귀 합성은 Lv.'+rareFusionLevel+'부터 열려요. 고급 장비는 그대로 남아요.':
      p.level<mythicFusionLevel?' 신화 합성은 Lv.'+mythicFusionLevel+'부터 열려요.':'';
    screen('gear','일괄 합성',summary,changes?changes+detail:note('지금 합성할 장비가 없어요.'+limit),
      (changes?changeNotice(plan.wear)+note(help+(p.presetGear.some(Boolean)?' 편성에 고정한 장비는 1개씩 남겨요.':'')+limit):'')+row(go('back','취소',true,'secondary')+go('combine',fmt(plan.count)+'회 합성하기',!!plan.count,plan.count?'green notify':'green')),
      'fusionPreview'+(single?' oneBatch':''));
  }
  function prizes(list){
    return '<div class="prizes">'+list.map(r=>
      btn('inspect:'+r.slot+':'+r.id,`<span>${r.equipped?'장착':r.first?'신규':grades[r.grade]}</span>${gearIcon(r.slot,r.id)}${gear[r.slot][r.id]}${r.qty>1?'<b>×'+r.qty+'</b>':''}`,
        'prize grade'+r.grade+(r.equipped||r.first?' won':''))).join('')+'</div>';
  }
  function mergeResult(){
    screen('gear','합성 결과',head('일괄 합성 '+fused.count+'회 완료','획득 '+fused.list.reduce((n,r)=>n+r.qty,0)+'개'),
      prizes(fused.list)+note('연속으로 합성한 장비는 최종 보유 수량이 늘어난 만큼 표시해요.'),row(go('back','확인')));
  }
  function salvageInfo(s,g){
    const n=p.bag[s][g],amount=salvageValue(p,s,g);
    const item=`<div class="inspect">${equipBox(s,g)}<div><small>${grades[gearGrade(g)]} · ${parts[s]}</small><h3>${gear[s][g]}</h3>${p.wear[s]===g?'착용 중인 1개는 남겨요.':'마지막 1개는 남겨요.'}</div></div>`;
    screen('gear','여분 분해',item,block(head('장비 1개 분해',chip(12,'강화석 +'+amount))+
      line('보유 장비',n+'개 → '+(n-1)+'개')+line('강화석','<b data-bind="previewOre"></b>'))+
      note('분해한 장비는 복구하거나 합성에 쓸 수 없어요. 부위 강화 단계는 유지돼요.'),
      row(go('back','취소',true,'secondary')+go('breakOne:'+s+':'+g,'1개 분해',!!amount,'releaseArt')));
  }
  function salvageResult(s,g){
    const loot=`<div class="salvageLoot">${jewel(12)}<h3>강화석 +${gearGrade(g)+1}개</h3></div>`;
    screen('gear','분해 완료','',loot+block(line(gear[s][g]+' 1개 분해',p.bag[s][g]+'개 남음')+line('보유 강화석','<b data-bind="ore"></b>')),row(go('back','확인')));
  }
  function forge(){
    const {stage,cap,progress,bonus,ready,max,available}=forgeAlerts(p);
    const {s,worn}=forgeDisplay(p,slot),l=p.forge[slot],limit=l>=cap;
    const cost=forgeFee(p,slot),name=forgeNames[slot],chance=forgeOdds(p,slot);
    const nodes=[0,4,3,2,1,5].map(i=>{
      const {s,id,owned}=forgeDisplay(p,i);
      return `<button class="forgeNode grade${gearGrade(id)}${owned?'':' absent'}${available[i]?' notify':''}" data-menu="forgeSlot:${i}" aria-pressed="${slot===i}">
        ${gearIcon(s,id)}<span>${forgeNames[i]} +${p.forge[i]}</span></button>`;
    }).join('');
    const wheel=`<div class="forgeWheel">${nodes}
      <div class="forgeTotal${ready?' ready':''}" style="--total:${max?360:progress/forgeStep*360}deg">
        <strong>${stage}단계</strong><small>${max?'최고 단계':progress+' / '+forgeStep}</small></div></div>`;
    const help='<button class="forgeHelp" data-menu="forgeHelp" aria-label="장비 강화 도움말">?</button>';
    const title=head('장비 강화 '+help,chip(12,'강화석 <b data-bind="ore"></b>'));
    let detail,action;
    if(ready){
      detail=head('강화 '+(stage+1)+'단계 돌파','재료 소모 없음')+
        line('모든 부위 상한','+'+cap+'　→　<b>+'+(cap+4)+'</b>')+
        line('강화 효과','+'+bonus+'%　→　<b>+'+(bonus+10)+'%</b>');
      action=go('breakForge',(stage+1)+'단계 돌파',true,'notify');
    }else{
      detail=head(name+' +'+l+' / '+cap,worn?'장착 중':name+' 장착 시 적용')+
        (s===0?line('무기 외형',temperHint(l)):'')+
        line(gearNames[s],'+'+forgeValue(p,slot)+'%'+(limit?'':'　→　<b>+'+forgeValue(p,slot,l+1)+'%</b>'))+
        (limit?note(max?'최고 레벨에 도달했어요.':'다른 부위를 강화해 다음 단계로 돌파하세요.'):
          line('성공 확률 <b>'+chance+'%</b>',p.miss[slot]>=3?'이번 강화 확정 성공':'연속 실패 '+p.miss[slot]+' / 3'));
      action=limit?go('back',name+' 강화 한도 도달',false,'secondary'):
        go('strike','<span data-bind="strike"></span>'+chip(12,cost+'개'),available[slot]);
    }
    screen('gear','장비 강화',title,wheel+block(detail),row(action),'smith');
  }
  function forgeHelp(){
    const {total,stage,cap,bonus}=forgeState(p);
    screen('gear','장비 강화 도움말',head('장비 강화',stage+'단계 · 합계 +'+total),
      block(`<p>검·도·권갑은 따로 강화해요. 같은 종류로 바꾸면 강화 레벨이 유지되고, 지금 장착한 종류만 능력치에 반영돼요.</p>
        <p>강화석은 적 30명 처치나 여분 장비 분해로 얻어요. 실패해도 레벨은 유지되고 강화석은 소모돼요. 같은 부위에서 연속 3회 실패하면 다음 강화는 반드시 성공해요.</p>
        <p>여섯 부위 레벨을 합쳐 +${forgeStep}마다 돌파할 수 있어요. 돌파하면 부위별 상한이 4씩, 강화 효과가 10%p씩 올라요.</p>`+
        line('현재 상한','+'+cap)+line('강화 효과','+'+bonus+'%')),row(go('back','확인')));
  }
  function bondDetails(){
    const lv=bondLevel(p,ally),xp=p.bonds[ally],max=lv>=maxBond;
    const progress=max?100:100*(xp-bondGoals[lv-1])/(bondGoals[lv]-bondGoals[lv-1]);
    return `<div class="bondDetails" data-value="${xp}">
      <div>친밀도 Lv.${lv} <small>${max?'합격기 개방':xp+' / '+bondGoals[lv]}</small></div>
      <div class="bondBar"><i style="width:${progress}%"></i></div>
    </div>`;
  }
  function partner(){
    const [name,effect,need]=friends[ally],ready=friendAvailable(p,ally),m=partners[ally];
    const active=p.friend===ally;
    const list=friends.slice(1).map(([n],index)=>{
      const i=index+1,locked=!friendAvailable(p,i);
      const flag=locked?'<i class="buddyLock"></i>':p.friend===i?'<b>✓</b>':'';
      return pick('ally:'+i,face('friend',i)+flag+'<span>'+n.split(' ')[i>=5?1:0]+'</span>',ally===i,
        'buddyIcon'+(locked?' locked':'')+(p.friend===i?' joined':''));
    }).join('');
    if(partnerNotice(p)){
      for(let i=1;i<friends.length;i++)if(friendAvailable(p,i))p.metFriends|=1<<i;
      save(p);refresh();
    }
    const summary=`<div class="buddyStrip">${list}</div>
      <div class="buddyTitle"><div><h3>${name} ${helpLink('friend','동료')}</h3>${effect}</div>
      ${ready?bondDetails():'<div class="meetAt">'+(ally===spiritFriend?requirement('fortunes')+' 후<br>신비한 영물 기연':oneBased(need)+' 돌파 시 합류')+'</div>'}</div>`;
    const tabs=pick('buddyMode:0','고유 무공',!duetMode)+pick('buddyMode:1','합격기',!!duetMode);
    const demoArea=`<div class="buddyCard">
      <div class="buddyTabs">${tabs}</div>
      <canvas id="partnerReel" width="900" height="438" aria-label="${name} 무공 미리보기"></canvas>
      <div class="buddyArt"><strong>${duetMode?m.team:m.art}</strong><small>${duetMode&&(!ready||bondLevel(p,ally)<maxBond)?'친밀도 Lv.'+maxBond+'에 개방':'재사용 '+(duetMode?duetDelay:m.delay)+'초'}</small></div>
      <div class="buddyTip">${duetMode?m.duet:m.tip}</div></div>`;
    const help=duetMode?'연우가 공격 무공을 쓰면 준비된 합격기가 발동해요.':'동료 무공이 적중하면 시전당 친밀도 +1';
    const actions=active?go('allyOff','혼자 다니기',true,'secondary')+go('allySet','동행 중',false):
      go('allySet',ready?'동행하기':'아직 만나지 못했어요',ready);
    screen('gear','동료',summary,demoArea+note(help),row(actions)+gearTabs(1),'companionPage');
    demo(ally,duetMode,'companion');
  }

  function formation(moving=-1,target=-1,pick=-1){
    const editing=moving>=0||target>=0;
    const open=activeDeck(p),linked=activePairs(p),freshPair=pairs.findIndex(q=>newPair(p,q));
    const candidate=pairs.findIndex(q=>unlocked(p,q)&&open.includes(q.id)&&open.includes(q.partner)&&!linked.includes(q));
    const job=mainJob(p),suggested=job.event==='pair'&&job.count<job.goal?pairs.findIndex(q=>q.id===job.art):-1;
    const focus=suggested>=0?suggested:candidate>=0?candidate:freshPair>=0?freshPair:Math.max(0,pairs.indexOf(linked[0]));
    const basic=simpleBook(p);
    const offerLink=!basic||fullLibrary||freshPair>=0||candidate>=0||linked.length||job.event==='pair';
    const barTop=editing?head(target>=0?'아래에서 무공 선택':'장착할 자리 선택','편성 '+(p.preset+1)):
      head('편성 '+open.filter(i=>i!==null).length+'/'+open.length+
        (offerLink?btn('links:'+focus,candidate>=0?'조합 가능':freshPair<0?'조합 '+linked.length:'새 조합','pairOpen'+(freshPair<0?'':' notify')):'')+
        '<button class="lineageHelp" data-menu="legacy" aria-label="무공 등급과 계보, 보유 효과" title="무공 등급과 계보, 보유 효과">?</button>',basic&&!fullLibrary?'':tabRow('preset',presetNames,p.preset,'presets'));
    const cells=deck(p).map((id,k)=>{
      if(k>=open.length)return `<div class="slotWrap"><button class="deckCell empty locked" disabled
        aria-label="${k+1}번 무공 칸 · Lv.${slotLevels[k]}에 열림"><i>Lv.${slotLevels[k]}</i></button></div>`;
      const book=books[id];
      const key=moving>=0?'put:'+moving+':'+k:target>=0||!book?'choose:'+k:'detail:'+id;
      const pair=linked.find(q=>q.id===id||q.partner===id);
      const leader=pair&&pair.id===id;
      const text=book?skillIcon(id)+formBadge(p,id):'<i>+</i>';
      const chain=leader&&!editing?`<button class="bondKey" data-menu="links:${pairs.indexOf(pair)}"
        aria-label="${pair.name} 조합 정보와 해제">${pairBadge(linked.indexOf(pair))}</button>`:'';
      const fire=leader?'<canvas class="pairFlame" aria-hidden="true"></canvas>':'';
      const mark=target===k||moving===id;
      const remove=!editing&&book?`<button class="slotStep minus" data-menu="remove:${id}" aria-label="${k+1}번 ${book.name} 해제">−</button>`:'';
      const prompt=(pick===k?'연무탑 추천 ':'')+(moving>=0?(book?'교체':'장착'):!book?'무공 고르기':'상세');
      return `<div class="slotWrap" data-art="${id??''}">${fire}<button class="deckCell${book?'':' empty'}${mark?' moving':''}${pick===k?' towerPick':''}" data-menu="${key}"
        aria-label="${k+1}번 ${book?book.name+' '+rankLabel(id):'빈칸'} ${pair?pair.name+' 조합 중':''} ${prompt}" ${mark||target>=0&&book?'disabled':''}>${text}</button>${remove}${chain}</div>`;
    }).join('');
    return `<div class="formation${moving>=0?' placing':''}">${barTop}<div class="deckGrid">${cells}</div></div>`;
  }
  const bookTabs=['전체','보유','두목','소탕'];
  function bookList(){
    if(simpleBook(p)&&!fullLibrary){
      // Always include actionable manuals, then just the next row of previews.
      let upcoming=0;
      return studyOrder.filter(i=>p.owned[i]||requirements(p,i).ready||upcoming++<4);
    }
    if(bookView===0)return studyOrder;
    if(bookView===1)return rankedArts(p);
    return studyOrder.filter(id=>artRole(id)===bookTabs[bookView])
      .sort((a,b)=>Number(!!p.owned[b])-Number(!!p.owned[a]));
  }
  function scrolls(ids,pos=-1){
    const slots=activeDeck(p);
    const items=ids.map(i=>{
      const b=books[i];
      const req=requirements(p,i),{level,need,have}=req;
      const on=slots.indexOf(i);
      const available=Math.min(need,have+p.insight);
      const exalt=pos<0&&canTranscend(p,i),ascension=exalt||pos<0&&canTemper(p,i);
      const label=exalt?'초월 가능':ascension?'진각성 가능':level?available+' / '+need:req.ready?'습득 가능':req.prior===undefined?oneBased(req.stage)+' 돌파':
        p.level<req.lv?'Lv.'+req.lv:Math.floor(100*req.done/req.total)+'%';
      const meter=pos>=0?'':`<span class="artMeter">${level?bar(available,need):bar(req.done,req.total,'unlearned')}<small>${label}</small></span>`;
      const tag=level?`<span class="artState" aria-hidden="true">${on>=0?'<b>'+(on+1)+'</b>장착':'보유'}</span>`:'';
      const status=level?'Lv.'+level+(on>=0?' '+(on+1)+'번 칸 장착 중':' 보유 중, 미장착'):'미습득';
      const quick=pos<0&&level&&on<0?`<button class="slotStep plus" data-menu="equip:${i}" aria-label="${b.name} ${rankLabel(i)} 장착">+</button>`:'';
      const key=pos<0?'detail:'+i:'put:'+i+':'+pos;
      const alert=ascension||req.ready;
      const card=`<button class="spell ${!level?'sealed ':''}${on>=0?'slotted ':''}${alert&&pos<0?'available notify':''}"
        aria-label="${b.name} ${rankLabel(i)} ${b.kind} ${status} ${pos>=0?'선택':(level&&!ascension?'비급 ':'')+label+' 상세'}" data-menu="${key}">
        ${skillIcon(i,tag)}${meter}</button>`;
      return '<div class="slotWrap">'+card+quick+'</div>';
    }).join('');
    return `<div class="scrolls">${items}</div>`;
  }
  function pickReplacement(index){
    const q=pairs[index],need=neededSlots(p,q);
    const cards=activeDeck(p).map((id,n)=>{
      const locked=id==null||id===q.id||id===q.partner;
      return `<button data-menu="pairSwap:${index}:${n}" aria-pressed="${replacing.includes(id)}" ${locked?'disabled':''}>
        ${id==null?'<span>＋</span>':skillIcon(id)}<small>${id==null?'빈칸':books[id].name}</small></button>`;
    }).join('');
    const broken=activePairs(p).filter(a=>replacing.includes(a.id)||replacing.includes(a.partner));
    const warning=broken.length?broken.map(a=>a.name).join(' · ')+' 조합이 해제돼요.':'교체해도 보유 무공은 사라지지 않아요.';
    screen('book','교체할 무공 선택',head(q.name+' 조합',replacing.length+' / '+need+'개 선택'),
      '<div class="linkPair">'+[q.id,q.partner].map(id=>'<div class="linkMember">'+skillIcon(id)+books[id].name+'</div>').join('<b>+</b>')+'</div>'+
      '<div class="pairSlots">'+cards+'</div>'+note(warning),
      row(go('back','취소',true,'secondary')+go('pairConfirm:'+index,'조합하기',replacing.length===need,'green')),'linkBook');
  }
  function finishPair(index,enable,removed){
    const q=pairs[index],before=activeDeck(p);
    const starts=[...dialog.querySelectorAll('.linkMember .glyph')].map(el=>el.getBoundingClientRect());
    if(!changePair(p,q,enable,removed,save)){info('조합 조건과 저장 공간을 확인해 주세요');return}
    refresh();returnToBook();
    joinAnimation(body,before,activeDeck(p),q,enable,starts);
    info(q.name+(enable?' 조합 완료 · 두 칸이 하나로 합쳐졌어요':' 조합 해제 · 장착 유지'));
    sound(enable?'learn':'equip');
  }
  function linkPage(index,solo){
    const pair=pairs[index],ids=[pair.id,pair.partner],selected=activePairs(p);
    const unlearned=ids.find(id=>!p.owned[id]);
    const ready=selected.includes(pair),replace=neededSlots(p,pair);
    const total=pairLevel(p,pair),low=tier(p,pair.id)<=tier(p,pair.partner)?pair.id:pair.partner;
    const groups=['입문','중급','절정'].map((name,i)=>{
      const first=pairs.findIndex(q=>q.group===i&&newPair(p,q));
      return btn('links:'+(first<0?i*5:first),name,'linkGroup'+(pair.group===i?' chosen':'')+(first<0?'':' notify'));
    }).join('');
    const tabs=pairs.map((q,n)=>q.group!==pair.group?'':btn('links:'+n,skillIcon(q.id), 'linkTab'+(n===index?' chosen':'')+(newPair(p,q)?' notify':selected.includes(q)?' paired':''))).join('');
    const card=id=>btn('detail:'+id,skillIcon(id)+'<span>'+books[id].name+'<small>'+(p.owned[id]?'Lv.'+tier(p,id)+' · ':'')+
      (assigned(p,id)?(deck(p).indexOf(id)+1)+'번 장착':p.owned[id]?'보유 · 미장착':'미습득 · Lv.'+requirements(p,id).lv)+'</small></span>','linkMember');
    const header=head('편성 '+(p.preset+1)+' · 조합 '+selected.length+'개',solo?'기본 시연':'조합 시연')+
      '<div class="linkGroups">'+groups+'</div><div class="linkTabs">'+tabs+'</div>';
    const view='<div class="linkPair">'+ids.map(card).join('<b>+</b>')+'</div>'+
      head(pair.name,'레벨 합계 '+total+'/'+pair.need+' · '+(ready?'연결 완료':unlearned!==undefined?'습득 필요':total<pair.need?(pair.need-total)+' 부족':'조합 가능'))+
      '<div class="spar"><canvas id="demonstration" width="900" height="540" aria-label="'+pair.name+' 미리보기"></canvas></div>'+
      '<div class="linkDesc"><b>조합기 하나로 발동 · 재사용 '+Number((pair.cd*stats(p).cooldown).toFixed(1))+'초</b><br>'+pair.effect+
      '<small>'+(ready?'두 무공의 강화가 모두 적용돼요. 해제하면 다시 따로 써요.':replace?'조합하려면 교체할 무공 '+replace+'개를 선택하세요.':'두 무공이 나란히 장착돼요. 어느 쪽을 강화해도 조합기가 강해져요.')+'</small></div>';
    const action=ready?go('pairOff:'+index,'조합 해제',true,'releaseArt'):unlearned!==undefined?go('detail:'+unlearned,books[unlearned].name+' 보기'):
      total<pair.need?go('detail:'+low,books[low].name+' 보기'):go('pairEquip:'+index,replace?'교체 후 조합 ›':'조합하기',true,'green');
    screen('book','무공 조합',header,view,row(go('links:'+index+':'+(solo?0:1),solo?'조합 시연':'기본 시연',true,'secondary')+action),'linkBook');
    demo(pair.id,0,solo?'solo':'link');
  }
  function legacy(){
    const track=branch===0?[...studyPaths[0].slice(0,3),[54,syllabus[54][1]],...studyPaths[0].slice(3)]:studyPaths[branch],known=track.filter(([id])=>p.owned[id]).length;
    const paths=track.map(([id,lv],step)=>{
      const r=requirements(p,id),has=p.owned[id],b=books[id];
      const label=has?'습득 완료':r.ready?'습득 가능':!r.reached?oneBased(r.stage)+' 돌파':!r.trained?'선행 필요':p.level<lv?'레벨 필요':'장비 필요';
      return btn('detail:'+id,`<b>Lv.${lv}</b>${skillIcon(id)}<span aria-label="${b.name}">${bookGroups[syllabus[id][0]]} · ${b.kind}<small>${techniques[id].style||'지속 효과'}</small></span><em>${label}</em>`,
        'lesson '+(has?'learned':r.ready?'available':'later'));
    }).join('');
    const owned=p.owned.filter(Boolean).length;
    const key=grades.map((_,g)=>gradeBadge(g)).join('<i aria-hidden="true">›</i>');
    screen('book','무공 계보',head('무공 등급','총 '+owned+' / '+books.length+' 습득')+
      `<div class="gradeKey" aria-label="낮은 등급부터 높은 등급 순">${key}</div>`+
      tabRow('branch',schoolNames,branch,'lineages')+
      head(schoolNames[branch]+' 계보 · '+known+' / '+track.length+' 습득','강화하면 무공 레벨만 올라요'),
      paths+note('무공 강화에는 전용 비급을 먼저 쓰고 부족한 만큼 공용 비급을 써요. 공용 비급은 장비 소환 10회마다, 각 장 5·10관문 돌파 때마다 1권씩 받아요. 새 무공을 배울 때는 쓸 수 없어요.'),
      head('보유 효과','적 처치 경험치 +'+xpBonus(p)+'%')+
      note('배운 무공 한 종류당 경험치 +'+xpPerArt+'%예요. 보조 무공의 지속 효과는 현재 편성에 넣어야 적용돼요.'),'curriculum');
  }

  function library(){
    const n=p.owned.filter(Boolean).length,job=mainJob(p);
    const title=job.event==='mastery'?'무공 레벨 합계 '+job.count+' / '+job.goal:'무공 · Lv.'+p.level;
    const basic=simpleBook(p);
    const ids=bookList();
    const hiddenLesson=bookView!==0&&studyOrder.some(i=>!ids.includes(i)&&manualAlert(p,i));
    const secret=signaturesOpen(p)?`<button class="secretSlot${p.signature==null&&p.rivalWins?' notify':''}" data-do="signatures">절기　${rivals[p.signature]?.signature??'＋'}</button>`:'';
    const tools=`<div class="subhead bookTools"><strong>습득 ${n} / ${books.length}</strong>${secret}
      ${!basic||fullLibrary?tabRow('bookView',bookTabs,bookView,'bookOrder',[hiddenLesson]):''}${!basic||p.insight?chip(14,'공용 비급 '+p.insight):''}</div>`;
    const more=basic?btn('fullLibrary',fullLibrary?'간단히 보기 ˄':'무공 전체 보기 ˅','revealTools'):'';
    const list=scrolls(ids);
    const hiddenArt=hasFortune(p,'cave')?'<button class="moonSlot" data-do="fortune:cave"><i class="fateArt cave"></i>잔월비검 <small>기연 · 자동 발동</small><span>시연 ›</span></button>':'';
    screen('book',title,formation()+hiddenArt+tools,fullLibrary?more+list:list+more,basic&&!fullLibrary?'':tacticsNav(p),'manuals');
  }
  function place(i,pick){
    const active=assigned(p,i),b=books[i];
    const from=deck(p)[pick];
    const hint=Number.isInteger(pick)?'연무탑 추천 · '+(pick+1)+'번 '+(from==null?'빈칸':books[from].name)+' → '+b.name:
      active?'위에서 자리를 바꿀 무공이나 빈칸을 누르세요.':'위에서 교체할 무공을 누르세요.';
    const detail=`<div class="pickedArt" aria-label="${b.name} ${rankLabel(i)}">${skillIcon(i)}
      <span>${hint}</span></div>`;
    screen('book','무공 편성',formation(i,-1,pick),detail,row(go('back','취소',true,'secondary')),'manuals selecting');
  }
  function choose(i){
    screen('book','무공 편성',formation(-1,i)+head(i+1+'번 칸에 장착','보유 무공 · 높은 등급순'),
      scrolls(rankedArts(p),i),row(go('back','취소',true,'secondary')),'manuals choosing');
  }
  const directionalHeight=(id,d)=>d%4===0?(id===4?666:id===2?492:360):d%2&&id!==4?756:900;
  function artPreview(i){
    const pair=activePairs(p).find(q=>q.id===i||q.partner===i);
    const mode=reelMode(i);
    return {pair,id:mode?i:pair?.id??i,mode:mode||(pair?'link':undefined)};
  }
  function detail(i){
    const a=techniques[i],b=books[i],r=requirements(p,i),is=assigned(p,i);
    const {have,level,need,left,lv,slot:s,grade,equipment,ready,stage,reached,trained,prior,item,advanced,copies}=r;
    const {pair:combined,id:preview,mode}=artPreview(i);
    const trigger=combined?.id??i;
    const on=level?pick('auto:'+trigger,(combined?'조합 자동 ':'자동 사용 ')+(p.autoArts[trigger]?'켬':'끔'),p.autoArts[trigger]):'';
    const top=`<div class="manualTitle"><button data-menu="adjacent:-1" aria-label="이전 무공">‹</button>
      ${skillIcon(i)}<div><h3>${gradeBadge(artGrade(i))}${b.name}</h3>
      <small>${b.kind}${level?' Lv.'+level:''} · 재사용 ${Number(((combined?.cd??a.cd)*stats(p).cooldown).toFixed(1))}초</small></div>${on}
      <button data-menu="adjacent:1" aria-label="다음 무공">›</button></div>`;
    const tracks=preview===seekerId||[30,38,39,48,51].includes(preview);
    const caption=preview===seekerId||[30,39,48].includes(preview)?'분산 추적':'이동 표적';
    const turns=[0,2,4,26,44,50].includes(preview),height=[2,4,26].includes(preview)?directionalHeight(preview,dir):
      mode==='link'?540:preview===3||preview===50?704:preview===40?468:[48,49,51,53].includes(preview)?609:preview===44?540:preview===43?423:360;
    const hear=p.sound&&p.effects;
    const loop=`<div class="spar"><button data-do="audio:effects" class="hear" aria-pressed="${hear}">효과음 ${hear?'켬':'끔'}</button><canvas id="demonstration" width="900" height="${height}" aria-label="${mode==='link'?combined.name:b.name} 시연"></canvas>${turns?btn('turn:'+i,'방향 바꾸기 ⟳'):tracks?btn('pursuit:'+i,(scene?pursuitScenes[scene]:caption)+' ⟳','pursuit'):''}</div>`;
    const actual=combatLevel(p,i,level),sun=i===3?sunStats(actual):null;
    const form=artForm(p,i);
    const burst=i===26&&awakened(p,i,level);
    const wake=i===26?'<div class="awakenHint'+(burst?' lit':'')+'">'+(burst?
      '✦ 절맥 각성 · 단독 발동 시 2연사 후 결정타':'절맥 각성 · '+(canAwaken(p,i)?'✓ ':'')+'9-10 돌파 · '+(level>=awakeningLevel?'✓ ':'')+'무공 Lv.'+awakeningLevel)+'</div>':
      awakenings[i]?formPicker(p,i):advanced?'<div class="awakenHint'+(awakened(p,i,level)?' lit':'')+'">'+
      (awakened(p,i,level)?'✦ 각성 · 전투 효과 +1단계 적용 중':(canAwaken(p,i)?'':requirement('awakening')+' · ')+'Lv.'+awakeningLevel+' 각성 · 전투 효과 +1단계')+'</div>':'';
    const path=awakenings[i]?.[form];
    const showPower=k=>{
      if(i===26&&canAwaken(p,i)&&k>awakeningLevel){
        const force=a.power*artScale(i,k);
        return '위력 '+Math.round(force)+' × 2 + '+Math.round(force*meridianBurst.finisher);
      }
      if(!path||form!=='focus')return art(i,k);
      const force=a.power*artScale(i,k)*directFactor(i,form);
      if(i===4)return '직격 '+Math.round(force)+' + '+Math.round(force/4)+' × 8';
      if(i===48)return '직격 '+Math.round(force)+' × 최대 48타';
      return '위력 '+Math.round(force)+' · 끝타 '+Math.round(force*2);
    };
    const metric=path?(i===4?'첫 반경 ':i===50&&form==='focus'?'연타 반경 ':'반경 ')+Math.round(a.radius*radiusFactor(i,form)):i===4?'첫 반경 '+a.radius:sun?'열기 반경 '+sun.radius+' · 폭발 반경 '+sun.blastRadius:i===26?'관통 '+fingerRay.reach:i>=18?(i===32?'연쇄 거리 ':i===18||i===19||i===33?'폭 ':i===30?'추적 거리 ':'반경 ')+
      (i===30?a.range:[18,19,33].includes(i)?Math.round((i===33?1.68:2)*a.radius):a.radius):a.radius?'반경 '+a.radius:i===2?'관통 '+sixSwords.reach:'사거리 '+a.range;
    const plus=Number(isSupport(i));
    let actions,lesson,cost='';
    if(level){
      lesson=line('강화에 '+need+'권 필요','전용 '+have+'권 · 공용 '+p.insight+'권 보유')+
        bar(Math.min(need,have+p.insight),need)+
        line(is?(deck(p).indexOf(i)+1)+'번 장착 중':'미장착',is?btn('place:'+i,'위치 변경 ›','subtle'):'장착하면 전투에서 사용해요.');
      cost=ready?artCost(r):'전용 또는 공용 비급 '+(left-p.insight)+'권 부족';
      actions=(!ready&&(p.round>1||p.step>=12)?
        '<button class="go green" data-do="archive:'+artGrade(i)+':'+i+'">장경각 ›</button>':
        go('upgrade:'+i,'강화',ready,ready?'green notify':'green'))+
        go((is?'remove:':'equip:')+i,is?'해제':'장착',true,is?'releaseArt':'');
    }else if(prior===undefined){
      lesson=note(ready?'재료 없이 바로 배울 수 있어요.':oneBased(stage)+' 관문을 돌파한 뒤 여기서 배울 수 있어요.');
      actions=ready?go('learnNow:'+i,'습득',true,'green notify'):go('exitBook',oneBased(stage)+' 돌파하러 가기');
    }else{
      const tile=(key,img,name,text,ok)=>`<button data-menu="${key}" class="${ok?'met':'lack'}">${img}
        <span>${name}</span><b>${text}</b></button>`;
      const material=advanced?gear[s][item]:grades[grade]+' '+parts[s]+' 이상';
      lesson=`<div class="learnTiles">
        ${tile('exitBook',skillIcon(i),advanced?'비급':'관문',advanced?have+' / 1':oneBased(stage),reached&&(!advanced||have>0))}
        ${tile('source:'+i,gearIcon(s,item??grade),material,advanced?'여분 '+copies+' / 1':equipment?'보유':'획득처 ›',equipment)}
        ${tile('char:0',jewel(14),'레벨',p.level+' / '+lv,p.level>=lv)}
        ${tile('detail:'+prior,skillIcon(prior),'선행 무공',trained?'습득':'확인 ›',trained)}
      </div>`;
      if(advanced&&!reached)lesson+=note(oneBased(stage)+' 관문 돌파 시 비급 1권을 받아요.');
      if(advanced&&ready)cost=artCost(r);
      actions=ready?go('learnNow:'+i,'습득',true,'green notify'):
        !reached?go('exitBook',oneBased(stage)+' 돌파하러 가기'):
        !trained?go('detail:'+prior,books[prior].name+' 먼저 보기'):
        p.level<lv?go('char:0','캐릭터 레벨 올리기'):!equipment?go('source:'+i,'장비 획득처 보기'):go('exitBook','비급 얻으러 가기');
    }
    const pairIndex=pairs.findIndex(q=>q.id===i||q.partner===i);
    const linkInfo=pairIndex<0?'':btn('links:'+pairIndex,'✦ '+pairs[pairIndex].name+' · '+
      (activePairs(p).includes(pairs[pairIndex])?'조합 중 · 상세':unlocked(p,pairs[pairIndex])?'조합하기':'조합 보기')+' ›','pairInfo'+(newPair(p,pairs[pairIndex])?' notify':''));
    const temper=p.round>=2&&level>0&&canAwaken(p,i)?`<div class="emberLine">
      ${cinderIcon}<div><strong>${tempered(p,i)?'진각성 완료':'각성석 '+p.cinders+' / '+temperCost+'개'}</strong>
      <span>${tempered(p,i)?'전투 효과 +1단계 적용 중':level<awakeningLevel?'Lv.5 각성 후 사용 가능':'기존 각성에 더해 전투 효과 +1단계'}</span></div>
      ${tempered(p,i)?'<b>✦</b>':go('temper:'+i,'진각성',canTemper(p,i),'green'+(canTemper(p,i)?' notify':''))}
    </div>`:'';
    const asc=p.round>=2&&ascents[i],exalted=hasTranscendence(p,i),eligible=canTranscend(p,i);
    const showing=reelMode(i)?reelMode(i)==='transcend':exalted;
    const compareBar=asc?`<div class="ascentTabs">
      ${pick('compareBase:'+i,tempered(p,i)?'진각성':'기본',!showing)}${pick('compareHigh:'+i,exalted?'✦ 초월':'✦ 초월 미리보기',showing)}
    </div>`:'';
    const upgrade=asc?`<section class="ascentPanel">
      <div class="ascentLead">${artIcon(i,null,true)}<div><strong>${asc.name}</strong>
      <span>${exalted?'진각성 +1 · 초월 적용 중':!level?'미습득 · 시연 전용':!tempered(p,i)?'2회차 진각성 후 초월 가능':'각성석 '+p.cinders+' / '+transcendCost.cinders+'개'}</span></div>
      ${tempered(p,i)&&!exalted?go('transcend:'+i,'초월',eligible,'green'+(eligible?' notify':'')):''}</div>
      <p>${asc.note}</p>
      ${tempered(p,i)&&!exalted?`<div class="ascentCost">소환석 ${fmt(p.stones)} / ${fmt(transcendCost.stones)}</div>`:''}
    </section>`:'';
    const short=simpleBook(p)&&!fullLibrary&&!combined;
    const timing=i>=18||i===4?line('준비 '+a.wind+'초 · 연출 약 '+(burst?meridianBurst.hold:a.span)+'초',i===30?'최대 '+a.hits+'발':'사거리 '+a.range):'';
    const reaction=reactionInfo(i)?`<div class="condition">연계 · ${reactionInfo(i)}</div>`:'';
    const lockedLink=short&&pairIndex>=0&&!unlocked(p,pairs[pairIndex]);
    const optional=short?timing+reaction+(lockedLink?linkInfo:''):'';
    const extra=optional?'<details class="artNotes"><summary>무공 상세 정보</summary>'+optional+'</details>':'';
    const manual=compareBar+(mode==='link'?head(combined.name,'조합 시연 · 두 무공 강화 적용'):'')+loop+upgrade+(exalted?'':temper)+wake+(lockedLink?'':linkInfo)+block(line((isSupport(i)&&!is?'편성 시 ':'')+showPower(Math.max(1,actual)+plus),metric)+
      (artRole(i)?line(artRole(i)==='두목'?'두목 특화':'일반 적 특화','피해 +'+Math.round((specialty(i,artRole(i)==='두목')-1)*100)+'%'):'')+
      (!isSupport(i)?line('강화당 기본 위력 +'+Math.round(100*artRate(i))+'%',level?'다음 '+showPower(combatLevel(p,i,level+1)):'습득 Lv.'+lv):'')+
      (short?'':timing)+
      `<p>${burst?'두 발을 빠르게 쏜 뒤 위력 '+meridianBurst.finisher+'배의 굵은 지풍을 쏴요. 세 발 모두 쓰러뜨린 적을 관통하고 처음 버틴 적에게 멈춰요.':formNote(i,form,a)}${sun?' (최대 '+sun.heal+' 회복)':''}</p>`+
      (statusText(i)?`<div class="condition">${statusText(i)}</div>`:'')+
      (short?'':reaction)+
      (isSupport(i)?note((is?'지속 효과 적용 중':'편성 시 지속 효과')+' · '+passives[i-5]+' 자동 사용을 꺼도 편성 중에는 유지돼요.'):'')+lesson)+extra;
    const payment=cost?`<div class="artCost${ready?'':' lack'}">${cost}</div>`:'';
    screen('book',level?'무공 관리':'무공 습득',top,manual,payment+row(actions),'singleArt');
    demo(preview,turns?dir:tracks?scene:0,mode);
}
  function source(i){
    const {item,slot:s,grade,equipment,copies,advanced}=requirements(p,i);
    const id=item??grade;
    const name=advanced?gear[s][item]:grades[grade]+' '+parts[s]+' 이상';
    const intro=`<div class="manualTitle">${gearIcon(s,id)}<div><h3>${name}</h3>
      <small>${books[i].name} · ${advanced?'여분 '+copies+' / 1':equipment?'보유':'미보유'}</small></div></div>`;
    const path=(key,icon,title,desc)=>btn(key,icon+`<span>${title}<small>${desc}</small></span><b>›</b>`,'sourceRow');
    const guide=path('seek:'+i,gearIcon(s,id),'장비 소환','네 부위에서 무작위로 획득')+
      path('inventory:'+s,gearIcon(s,p.wear[s]),'보유 장비',parts[s]+' 목록 확인')+
      (grade?path('merge',gearIcon(s,id-1),'장비 합성',gear[s][id-1]+' 3개로 '+gear[s][id]+' 1개'+(fusionLevel(grade)>1?' · Lv.'+fusionLevel(grade)+'부터':'')):'');
    screen('book',name+' 획득처',intro,guide,
      note(advanced?gear[s][item%variantOffset]+' 또는 '+gear[s][item%variantOffset+variantOffset]+' 여분 1개를 사용해요. 착용 중이거나 편성에 고정한 장비는 제외돼요.':'조건에 맞는 장비를 보유하면 돼요. 배우고 나서도 남아요.'));
  }
  const auto=createAutoSummon(p);
  const shopButton=view.querySelector('#shop'),burst=view.querySelector('#drawBurst');
  const levelButton=view.querySelector('#summonLevel');
  levelButton.addEventListener('animationend',()=>levelButton.classList.remove('raised'));
  const normalButton=shopButton.innerHTML;
  const stone=n=>`<span class="cash"><i class="crystal"></i>${fmt(n)}</span>`;
  const signed=n=>(n>0?'+':'')+fmt(n);
  let elapsed=0,navState='',heroLevel=0,summonLevel=0;
  function summonBadge(){
    if(heroLevel!==p.level){
      const {level,next}=drawProgress(p);
      levelButton.querySelector('span').textContent='Lv.'+level;
      levelButton.style.setProperty('--progress',(next?100*p.level/next:100)+'%');
      levelButton.title='장비 소환 Lv.'+level+' · '+(next?'연우 Lv.'+next+'에 자동 승급':'최고 레벨')+' · 확률 보기';
      levelButton.setAttribute('aria-label',levelButton.title);
      levelButton.classList.toggle('raised',summonLevel>0&&level>summonLevel);
      heroLevel=p.level;summonLevel=level;
    }
    const r=p.summon.pending,run=auto.run;
    const state=r?'pending':run?.active?'running':'';
    const key=r?[state,r.slot,r.id,p.wear,p.forge,p.level,p.rank,p.training,p.growth,p.path,p.friend,p.options].join('/'):
      state?state+run.count:'idle'+Math.floor(p.stones/drawCost);
    if(navState===key)return;
    navState=key;shopButton.dataset.summon=state;
    if(r){
      const delta=compareDraw(p,r).difference;
      shopButton.innerHTML=`<span class="drawDrop grade${gearGrade(r.id)}">${gearIcon(r.slot,r.id)}</span>
        <span class="summonText">비교<small>${delta>0?'▲'+fmt(delta):'새 장비'}</small></span>`;
      shopButton.setAttribute('aria-label','장비 비교 · '+gear[r.slot][r.id]);
    }else if(run?.active){
      if(!shopButton.querySelector('.runCount'))shopButton.innerHTML=`<span class="summonOrb"><i class="crystal"></i></span>
        <span class="summonText">중지<small class="runCount"></small></span>`;
      shopButton.querySelector('.runCount').textContent=fmt(run.count)+'회';
      shopButton.setAttribute('aria-label','자동 소환 중지');
    }else{
      shopButton.innerHTML=normalButton;
      const count=Math.floor(p.stones/drawCost);
      shopButton.querySelector('small').textContent=count?fmt(count)+'회':'부족';
      shopButton.setAttribute('aria-label','장비 소환 · '+(count?fmt(count)+'회 가능':'소환석 부족'));
    }
  }
  function stopSummon(){
    burst.replaceChildren();
    if(!auto.run?.active)return false;
    auto.stop();summonBadge();
    return true;
  }
  function showDraws(drops){
    // These are the actual committed items, including the last comparison.
    // Limit the effect to one batch even at the fastest six-item setting.
    const cards=drops.map(({slot,id,grade,action},i)=>{
      const card=document.createElement('span');
      card.className='flyingGear grade'+grade;
      card.style.setProperty('--delay',i*33+'ms');
      card.style.setProperty('--order',i);
      card.innerHTML=gearIcon(slot,id)+'<small>'+(action==='sell'?'판매':action==='keep'?'보관':'비교')+'</small>';
      return card;
    });
    burst.replaceChildren(...cards);
    setTimeout(()=>cards.forEach(card=>card.remove()),840);
  }
  function tickSummon(dt,field){
    if(!auto.run?.active)return;
    if(!field){elapsed=0;return}
    elapsed+=dt;
    if(elapsed<.72)return;
    elapsed=0;
    const result=auto.step();
    summonBadge();
    if(auto.run.drops.length){
      showDraws(auto.run.drops);
      acquired(auto.run.drops);
    }
    if(result==='running')return;
    refresh();
    const run=auto.run,r=p.summon.pending;
    if(result==='error'){say('저장 공간 부족 · 자동 소환 중지');return}
    sound(r?'up':'equip');
    say(r?gear[r.slot][r.id]+' 등장!  아래에서 비교하세요':
      '소환 '+run.count+'회 · 보관 '+run.kept+'개 · 판매 '+fmt(run.gold)+'냥',2.4);
  }
  function orderMarket(){
    return route==='market:order'||stack.some(entry=>entry.route==='market:order');
  }
  function orderDraws(job=mainJob(p)){
    if(job.event!=='draw')return 0;
    if(job.fundTraining)return job.drawsLeft;
    return job.retryGate?job.goal-job.count:0;
  }
  function market(){
    const {level,next,untilStudy}=drawProgress(p);
    const target=stack.findLast(entry=>entry.route.startsWith('source:'));
    const id=target?Number(target.route.split(':')[1]):-1;
    const req=target?requirements(p,id):null;
    const r=p.summon.pending,run=auto.run;
    const settings=`<svg width="27" height="27" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round">
      <use href="#drawCogIcon"/></svg>`;
    const top=`<div class="shopTools">${btn('rates','소환 Lv.'+level+' · 확률 ›','rateLink')}
      <button data-do="supply" aria-label="소환석 받기">${stone(p.stones)}<b>＋</b></button>
      ${btn('drawOptions',settings+'설정','drawCog')}</div>`;
    const scene=`<div class="vaultScene"><div class="radiance"></div>${
      r?btn('compare',equipBox(r.slot,r.id)+'<span>'+gear[r.slot][r.id]+' 비교 ›</span>','waitingDraw'):''}</div>`;
    const detail=target?btn('returnArt:'+id,gearIcon(req.slot,req.item??req.grade)+(req.equipment?'조건 달성 · 무공으로':'습득 조건 보기')+' ›','goalLink'):'';
    const status=run?`<div class="runReport">${fmt(run.count)}회 · 보관 ${fmt(run.kept)} · 판매 ${fmt(run.sold)}　+${fmt(run.gold)}냥 · 경험치 +${fmt(run.xp)}</div>`:'';
    const meter=`<div class="summonSummary"><div><strong>장비 소환</strong>${detail}</div>
      <div class="summonMeter"><b>연우 Lv.${p.level}</b>${next?bar(p.level,next):bar(1,1)}<span>${next?'Lv.'+next+'에 소환 Lv.'+(level+1)+' 자동 승급':'최고 레벨'}</span></div>
      <small>${untilStudy}회 뒤 공용 비급 +1권</small>${status}</div>`;
    const job=orderMarket()?mainJob(p):null,left=job?orderDraws(job):0;
    const autoLabel=run?.active?'자동 소환 중지':left?'지령 소환 '+left+'회':canDraw(p)?'자동 소환 시작':'소환석 부족';
    const terms=left&&!run?.active?'지령 비용 '+stone(left*drawCost)+'<span>목표 달성 시 자동 중지</span>':
      '장비 1개당 '+stone(drawCost)+'<span>소환석이 떨어질 때까지 계속 소환</span>';
    const buttons=r?row(go('compare','장비 비교  ›',true,'green notify')):
      job&&!left&&!run?.active?row(go('back','전장에서 지령 확인')):
      job?.fundTraining&&!run?.active?
      `<div class="drawTerms">최대 ${stone(left*drawCost)}<span>수련비 또는 판매 목표 달성 시 중지</span></div>
      <div class="barActions fundingChoices">
        ${go('autoDraw','중복 판매<small>최대 '+left+'회 소환</small>',canDraw(p),'autoStart')}
        <button data-do="dungeons:gold" class="go">황금전 가기<small>첫 돌파 +${fmt(dungeon('gold',p.activities.best.gold+1).first)}냥</small></button>
      </div>`:
      `<div class="drawTerms">${terms}</div>`+
      row(go(run?.active?'stopDraw':'autoDraw',`<strong>${autoLabel}</strong>
        <small>한 번에 ${p.summon.batch}개 · ${grades[p.summon.grade]} 이상 비교 · ${p.summon.sell?'자동 판매 켬':'자동 판매 끔'}</small>`,run?.active||canDraw(p),'autoStart'));
    screen('shop','장비 소환',top,scene+meter,buttons,'market');
  }
  function drawOptions(){
    const s=p.summon,level=drawLevel(p);
    const choices=(op,choices,current)=>`<div class="drawChoices">${choices.map(([id,label,locked])=>
      `<button data-menu="drawPref:${op}:${id}" aria-pressed="${current===id}" ${locked?'disabled':''}>${label}</button>`).join('')}</div>`;
    const batches=choices('batch',drawBatches.map((n,i)=>{
      const locked=level<batchUnlock[i];
      return [n,n+'개'+(locked?'<small>Lv.'+batchUnlock[i]+'</small>':''),locked];
    }),s.batch);
    const grade=choices('grade',grades.map((name,i)=>{
      const unlock=gradeOpensAt(i),locked=level<unlock;
      return [i,`<span class="grade${i}">${name}</span>`+(locked?'<small>Lv.'+unlock+'</small>':''),locked];
    }),s.grade);
    const partsList=choices('watch',[-1,0,1,2,3].map(i=>[i,parts[i]||'없음']),s.watch);
    const statsList=choices('stat',[-1,0,1,2,3,4,5].map(i=>[i,powerNames[i]||'없음']),s.stat);
    const toggle=(op,text)=>btn('drawPref:'+op+':'+Number(!s[op]),text+'<b>'+(s[op]?'켬':'끔')+'</b>','drawToggle '+(s[op]?'on':''));
    screen('shop','자동 소환 설정',head('자동 소환 설정',stone(p.stones)),
      block(head('한 번에 소환','장비 1개당 '+stone(drawCost))+batches)+
      block(head('같은 등급끼리 비교',grades[s.grade]+' 이상')+grade+
        head('따로 확인할 부위','등급 무관')+partsList+
        head('따로 확인할 추가 능력','고급 이상')+statsList+
        toggle('sets','착용 세트의 새 부위 · 동급 이상')+toggle('sell','조건 미달 장비 자동 판매')+
        toggle('fusion','합성 우선 · 같은 장비 3개 보관'))+
      note((!s.sell?'자동 판매를 끄면 비교 대상 외의 장비는 모두 보관해요.':
        s.fusion?'같은 장비는 4개째부터 자동 판매해요. 편성에 고정한 장비는 1개 더 남겨요.':'첫 장비와 필요한 무공 재료만 남기고 중복 장비를 자동 판매해요.')+
        '<br>착용 중인 것보다 낮은 등급은 따로 지정한 부위나 추가 능력만 비교해요. 같은 장비는 건너뛰어요.'),
      row(go('back','설정 완료',true,'secondary')+(s.pending?go('compare','장비 비교',true,'green notify'):
        auto.run?.active?go('stopDraw','자동 소환 중지'):go('autoDraw',orderMarket()?'지령 소환 · 최대 '+orderDraws()+'회':'자동 소환 시작',canDraw(p)&&(!orderMarket()||orderDraws()>0)))),'drawOptions');
  }
  function gearComparison(s,worn,id,current,wear,label){
    const card=(item,newItem)=>{
      const {stat,value}=gearBonus(item);
      return `<div class="drawCard${newItem?' found':''}"><b>${newItem?label:'착용 중'}</b>${equipBox(s,item)}
        <strong>${gear[s][item]}</strong><small>${grades[gearGrade(item)]} · ${setName(item)} 세트</small>
        <div>${quality(s,item,p)}</div><small>${value?'추가 '+powerNames[stat]+' '+powerText(stat,value):'추가 능력 없음'}</small></div>`;
    };
    const change=`<div class="drawPair">${card(worn,false)}${card(id,true)}</div>`;
    const setChanges=[...new Set([worn,id])].map(piece=>{
      const a=setSkill(piece,current),b=setSkill(piece,wear);
      return line(a.name+' 세트　'+a.count+' → '+b.count+'개',powerNames[a.stat]+' '+powerText(a.stat,a.value)+' → '+powerText(a.stat,b.value));
    }).join('');
    return {change,setChanges};
  }
  function setLesson(){
    const job=mainJob(p);
    setPreview=matchingPlan(p);
    if(!setPreview||job.event!=='pairGear'||job.count)return previous();
    const {id,wear,from,base,power}=setPreview;
    const skill=setSkill(id,wear),before=setSkill(id,from);
    const items=parts.map((name,s)=>'<span class="previewEquip">'+equipBox(s,wear[s])+
      (wear[s]===id?skill.name:name)+'</span>').join('');
    const keep=power<=base;
    const changes=[...new Set([id,...from])].map(piece=>{
      const a=setSkill(piece,from),b=setSkill(piece,wear);
      if(a.count===b.count)return '';
      return line(a.name+' · '+powerNames[a.stat],powerText(a.stat,a.value)+' → '+powerText(a.stat,b.value));
    }).join('');
    screen('gear','두 부위 세트',head(skill.name+' 세트',before.count+' → '+skill.count+'부위'),
      '<div class="wearSlots">'+items+'</div>'+
      block(changes+line('전투력',fmt(base)+' → '+fmt(power)))+
      note(keep?(power===base?'전투력은 같아요.':'전투력이 내려가요.')+' 지금 장비를 유지해도 지령이 완료돼요.':
        '같은 문양을 모으면 세트 효과가 커져요. 네 부위를 모두 맞추면 고유 무공이 발동해요.'),
      row(go('keepPairGear','지금 장비 유지',true,keep?'green':'secondary')+
        go('applyPairGear','세트 장착',true,keep?'secondary':'green')),'autoWear bossPrep');
  }
  function bossDialog(){
    const job=mainJob(p);
    if(job.event!==route||job.count>=job.goal)return previous();
    bossPreview=job;
    const {id,preset,from,fixed,cost,upgrade,removed}=job.plan;
    const actions=text=>row(go('back','돌아가기',true,'secondary')+go('useBossPlan:'+job.n,text));
    if(route==='bossSet'){
      const art=gearArts[id],power=wear=>fmt(stats({...p,preset,wear}).strength);
      const title=head('10-10 · '+art.set+' 세트',fixed?'편성 '+(preset+1)+' 고정 장비':'기본 장비');
      const items=parts.map((name,s)=>`<span class="previewEquip">${equipBox(s,id)}${name}</span>`).join('');
      const effect=block(line('전투력',power(from)+' → '+power(setPieces(id)))+
        line(art.name,art.condition)+note(art.description));
      const materials=cost.length?block(head('합성에 쓸 여분 장비',fmt(cost.reduce((n,c)=>n+c.count,0))+'개')+
        '<div class="bossCost">'+cost.map(c=>`<span>${gearIcon(c.slot,c.id)}${gear[c.slot][c.id]} ×${c.count}</span>`).join('')+'</div>'):'';
      screen('gear',job.name,title,'<div class="wearSlots">'+items+'</div>'+effect+materials+
        note('교체한 장비는 가방에 남아요.'),actions(cost.length?'합성 후 장착':'세트 장착'),'autoWear bossPrep');
      return;
    }
    const q=pairs.find(link=>link.id===id);
    const title=head('10-10 · 두목용 조합','편성 '+(preset+1));
    const members=[id,q.partner].map(i=>`<div class="linkMember">${skillIcon(i)}<span>${books[i].name}<small>Lv.${tier(p,i)}${upgrade?.art===i?' → '+(upgrade.level+1):''}</small></span></div>`);
    const effect='<div class="linkDesc"><b>두 칸을 합쳐 '+q.name+' 하나로 발동</b><br>'+q.effect+'</div>';
    const swap=removed.length?line('교체',books[removed[0]].name+' → '+books[from.includes(id)?q.partner:id].name):'';
    const spend=upgrade?line(books[upgrade.art].name+' 강화',artCost(requirements(p,upgrade.art))):line('조합 비용','재료 소모 없음');
    screen('book',job.name,title,'<div class="linkPair">'+members.join('<b>+</b>')+'</div>'+effect+
      block(swap+spend)+note('두 무공을 나란히 놓고 기존 조합은 유지해요.'),
      actions(upgrade?'강화 후 조합':removed.length?'교체 후 조합':'조합하기'),'linkBook bossPrep');
  }
  function towerWeaponDialog(){
    const job=mainJob(p);
    if(job.event!=='towerWeapon'||job.count>=job.goal)return previous();
    const {preset,from,weapon,fixed}=job;
    const current=gearFor(p,preset),wear=[weapon,...current.slice(1)];
    const {change,setChanges}=gearComparison(0,from,weapon,current,wear,'추천 무기');
    const before=stats({...p,preset,wear:current}).strength,after=stats({...p,preset,wear}).strength;
    const scope=fixed?'편성 '+(preset+1)+' 고정 장비':'기본 장비';
    const top=head('연무탑 19층 · 무기 교체',scope);
    const detail=block(line('전투력',fmt(before)+' → '+fmt(after)+'　<span class="drawDelta">'+signed(after-before)+'</span>')+setChanges);
    const action=go('back','돌아가기',true,'secondary')+go('useTowerWeapon:'+weapon,fixed?'편성 '+(preset+1)+'에 장착':'장착',true,'green');
    screen('gear','연무탑 무기 교체',top,change+detail,row(action),'drawCompare');
  }
  function compare(){
    const r=p.summon.pending;
    if(r)previewPrize([r]);
    const {id,slot:s}=r,{wear,worn,before,after,difference}=compareDraw(p,r);
    const status=auto.afterComparison?btn('stopDraw','선택 후 계속 소환 · 중지','stopAfterCompare'):parts[s]+' · 착용 장비';
    const top=head('장비 비교',status)+
      `<div class="wornStrip">${parts.map((part,i)=>`<div class="${s===i?'match':''}">${equipBox(i,p.wear[i])}${part}</div>`).join('')}</div>`;
    const {change,setChanges}=gearComparison(s,worn,id,p.wear,wear,'새 장비');
    const delta=`<span class="drawDelta ${difference<0?'lower':''}">${signed(difference)}</span>`;
    const gold=saleValue(p,r);
    const detail=block(line('전투력',fmt(before)+' → '+fmt(after)+'　'+delta)+setChanges)+changeNotice(wear);
    const buttons=go('decide:sell','판매<small>+'+fmt(gold.gold)+'냥'+(gold.xp?' · 경험치 +'+gold.xp:'')+'</small>',true,'')+
      go('decide:keep','보관',true,'secondary')+go('decide:equip',worn===id?'장착 중':'장착',worn!==id);
    screen('shop','장비 비교',top,change+detail,row(buttons),'drawCompare');
  }
  function rates(level){
    const {level:current,next:required,untilStudy}=drawProgress(p);
    if(!level)level=current;
    const next=level<maxDrawLevel?level+1:null;
    const rows=grades.map((name,i)=>{
      const unlock=gradeOpensAt(i);
      const label=`<div>${gearIcon(0,i)}${name}</div>`;
      if(unlock>(next??level))return label+`<small class="gradeLock">연우 Lv.${summonLevels[unlock-1]}부터</small>`;
      const chance=lv=>(100*drawOdds(lv,i)).toFixed(3)+'%';
      return label+`<span>${chance(level)}</span>`+(next?`<span class="nextRate">${chance(next)}</span>`:'');
    });
    const turn=d=>btn('seeRate:'+(level+d),d<0?'‹':'›','rateStep',level+d>0&&level+d<=maxDrawLevel);
    const heading=`<div class="rateHeader">${turn(-1)}<div>장비 소환 Lv.${level}
      <small>${level===current?'현재 레벨':'미리보기 · 현재 Lv.'+current}</small></div>${turn(1)}</div>`;
    const step=next?'연우 Lv.'+summonLevels[level]+'에 소환 Lv.'+next+' 자동 승급':'소환 최고 레벨';
    const progress=level===current?
      head('연우 Lv.'+p.level,step)+(required?bar(p.level,required):''):
      head('연우 Lv.'+summonLevels[level-1]+'부터',step);
    screen('shop','소환 레벨과 확률',heading,
      progress+
      `<div class="rates${next?'':' finalRates'}"><b>등급</b><b>Lv.${level}</b>${next?'<b>다음 Lv.'+next+'</b>':''}${rows.join('')}</div>`+
      note('무기 · 방어구 · 옥패 · 반지 각 25%<br>같은 부위와 등급 안에서 여섯 종류가 나올 확률은 각각 1/6이에요.'),
      head('누적 소환 '+fmt(p.draws)+'회',untilStudy+'회 뒤 공용 비급 +1권'));
  }
  function commit(text,rebuild=true,quiet=false){
    const ok=save(p);refresh();if(!quiet)sound('up');
    if(rebuild)render();
    if(!ok)info('저장 공간을 확인해 주세요');else if(text)info(text);
  }
  const gained={
    levelUp:'레벨업',train:'수련',point:'성장',advanceGrowth:'성장 승급',ascend:'경지 돌파',
    strike:'장비 강화',breakForge:'장비 돌파',upgrade:'무공 강화',learnNow:'무공 습득',
    temper:'무공 각성',transcend:'무공 초월',wear:'장비 장착',wearSet:'세트 장착',
    best:'자동 장착',applyBest:'자동 장착',applyPairGear:'세트 장착',useBossPlan:'두목전 준비',
    combine:'장비 합성',equip:'무공 장착',put:'무공 편성',
    useTowerWeapon:'무기 교체',allySet:'동료 참전'
  };
  function command(key){
    const [op,a,b]=key.split(':'),i=Number(a),j=Number(b);
    const title=op==='decide'&&a==='equip'?'장비 장착':gained[op];
    const before=title?stats(p).strength:0;
    if(!title||op==='equip'||op==='put')sound('ui');
    perform(key,op,a,i,j);
    if(!title)return;
    const after=stats(p).strength;
    if(after<=before)return;
    const heading=op==='train'?powerNames[i]+' 수련':op==='point'?growthNames[i]+' 성장':
      op==='levelUp'?'연우  Lv.'+(p.level-1)+' → Lv.'+p.level:
      op==='strike'?forgeNames[slot]+' 강화  +'+p.forge[slot]:
      op==='upgrade'?books[i].name+'  Lv.'+tier(p,i):title;
    rise.add(key,heading,before,after);
  }
  function perform(key,op,a,i,j){
    switch(op){
      case 'back':previous();return;
      case 'fullLibrary':fullLibrary=!fullLibrary;bookView=0;render(0);return;
      case 'char':
        if(i===3)chooseExam(paths[j]&&j>0?j:undefined);
        navigate('char:'+i,route.startsWith('char:'));return;
      case 'catalog':navigate('collection:'+i,true);return;
      case 'seeRate':if(i>0&&i<=maxDrawLevel)navigate('rates:'+i,true);return;
      case 'links':
        if(pairs[i]){
          if(newPair(p,pairs[i])){
            (p.seenPairs??={})[pairs[i].id]=true;
            save(p);refresh();
          }
          navigate(key,route.startsWith('links:'));
        }
        return;
      case 'pairEquip':case 'pairOff':{
        if(!pairs[i]||!route.startsWith('links:')||Number(route.split(':')[1])!==i)return;
        if(op==='pairEquip'&&neededSlots(p,pairs[i])){
          replacing=[];navigate('pairPick:'+i);return;
        }
        finishPair(i,op==='pairEquip',[]);return;
      }
      case 'pairSwap':{
        if(route!=='pairPick:'+i||!pairs[i])return;
        const id=activeDeck(p)[j],q=pairs[i];
        if(id==null||id===q.id||id===q.partner)return;
        if(replacing.includes(id))replacing=replacing.filter(a=>a!==id);
        else{
          if(replacing.length>=neededSlots(p,q))replacing.shift();
          replacing.push(id);
        }
        render();return;
      }
      case 'pairConfirm':
        if(route==='pairPick:'+i)finishPair(i,true,replacing);
        return;
      case 'legacy':
        if(stack.at(-1)?.route==='legacy'){previous();return}
        navigate('legacy');return;
      case 'profile':case 'sets':case 'rates':case 'merge':case 'collection':case 'source':navigate(key);return;
      case 'dress':navigate('dress');return;
      case 'try':if(route==='mount'&&steeds[i]){mount=i;render()}return;
      case 'outfit':
        if(route!=='mount')return;
        p.ride=mount;
        if(mount!==4)recordExperience(p,'mount');
        commit('꾸미기 적용 완료');return;
      case 'levelUp':{
        const oldLevel=drawLevel(p);
        const next={...p,owned:p.owned.slice(),pages:p.pages.slice(),bag:p.bag.map(row=>row.slice()),
          activities:structuredClone(p.activities)},learned=[];
        if(levelUp(next,learned)){
          if(!save(next)){info('저장 공간이 부족해 레벨업하지 못했어요');return}
          Object.assign(p,next);newLessons=learned;
          const unlocked=learned.length>0;
          const slot=opensSlot(p)?' · '+openSlots(p)+'번 무공 칸 열림':'';
          refresh();render();
          if(unlocked){sound('learn');navigate('learnable')}
          else{
            const rank=highestRank(p)+1,exam=exams[rank-1];
            info(exam?.[0]===p.level&&cleared(p)>=exam[1]?
              '캐릭터 → 전직 · '+(rank===1?'첫 전직':rank+'단 승급')+' 시험 개방':'연우 Lv.'+p.level+' 달성! · 성장 포인트 +1'+slot);
          }
          if(drawLevel(p)>oldLevel)info('소환 레벨 상승! Lv.'+oldLevel+' → Lv.'+drawLevel(p)+(slot||' · 상위 등급 확률 상승'));
        }
        return;
      }
      case 'train':{
        if(train(p,i))commit(powerNames[i]+' '+powerText(i,trainingRate[i]),true,true);
        return;
      }
      case 'attribute':attribute=i;render(0);return;
      case 'point':{
        if(route!=='char:1'||i!==attribute)return;
        const amount=investGrowth(p,i);
        if(amount){
          const {ready,levels}=growthState(p);
          commit(ready?'여섯 능력치 완성 · 승급 가능':growthNames[i]+' +'+amount+' · '+levels[i]+'/'+growthCap,true,true);
        }
        return;
      }
      case 'advanceGrowth':
        if(route==='char:1'&&advanceGrowth(p)){
          attribute=-1;
          commit('성장 '+(p.growthBreaks+1)+'단계 · 공격력과 체력 +'+growthBonus+'%');
          playMenuEffect(body,'growth',sound);
        }
        return;
      case 'refund':if(p.growth.some(Boolean))navigate('refund');return;
      case 'confirmRefund':
        if(route==='refund'){refundGrowth(p);attribute=-1;previous();commit('성장 포인트를 모두 돌려받았어요')}
        return;
      case 'ascend':
        if(cleared(p)>=ranks[p.rank+1]){
          beforeAscent=stats(p);
          p.rank++;
          if(p.rank===1)p.options.fill(2);
          queueGrowth(p);
          commit('',false);navigate('ascended');
        }return;
      case 'autoOptions':
        if(route==='char:2'&&p.rank&&!p.locks.every(Boolean))navigate('autoOptions');
        return;
      case 'rollGoal':
        if(route!=='autoOptions'||optionRun||!optionTargets.includes(a))return;
        if(!save({...p,optionTarget:a}))return info('목표 등급을 저장할 수 없어요.');
        p.optionTarget=a;paintOptions();return;
      case 'startRoll':
        if(route!=='autoOptions'||optionRun)return;
        optionRun=startOptionRoll(p);
        nextRollAt=performance.now()/1000+.35;
        paintOptions();refresh();return;
      case 'stopRoll':stopOptions();return;
      case 'optionRates':navigate(key,route.startsWith('optionRates:'));return;
      case 'option':if(selectOptions(p,i)){save(p);refresh();render()}return;
      case 'lock':{
        if(!p.rank||!Number.isInteger(i)||i<0||i>=5)return;
        const locks=p.locks.slice();locks[i]=!locks[i];
        const next={...p,locks,activities:{...p.activities}};
        if(locks[i]&&protectedOption(next))learned(next,'protect');
        if(!save(next)){info('잠금을 저장할 수 없어요');return}
        p.locks=locks;p.activities=next.activities;refresh();render();return;
      }
      case 'roll':
        if(!roll(p)){info('열린 옵션이 필요해요');return}
        commit('');
        body.querySelectorAll('.optList button:not(.keep)').forEach((b,k)=>{
          b.style.setProperty('--i',k);b.classList.add('renewed');
        });
        return;
      case 'tier':
        if(i>=1&&i<=lastRank){jobTier=i;render(0)}
        return;
      case 'examPath':
        if(i>=1&&i<=3){jobPath=i;jobTier=currentRank(p,i);render()}
        return;
      case 'guideInfo':case 'examHelp':navigate(key);return;
      case 'exam':
        if(examState(p,jobPath,jobTier)?.open)navigate('exam');
        return;
      case 'beginExam':case 'retryExam':{
        const retry=op==='retryExam';
        if(route!==(retry?'examEnd':'exam')||(retry&&!report.reason))return;
        const run=prepareExam(p,retry?report.run.path:jobPath);
        if(run)launchExam(run);
        return;
      }
      case 'path':
        if(!licensed(p,i)||p.path===i)return;
        if(!commitCareer(p,{...p,path:i})){info('전직을 저장할 수 없어요');return}
        refresh();render();sound('up');info(pathTitle(p)+' 전직 · '+appearance(p).name+(p.look===autoLook?' 착용':' 고정 중'));return;
      case 'talismans':if(p.round>=2)navigate(key);return;
      case 'wearRelic':{
        if(route!=='talismans')return;
        const next={...p};
        if(!wearTalisman(next,i))return;
        if(i===2)next.activities=experiencePatch(p,'mirror');
        if(!save(next))return info('저장 공간을 확인해 주세요');
        p.talisman=i;p.activities=next.activities;refresh();render();sound('up');info(talismans[i-1].name+' 장착');return;
      }
      case 'compareBase':case 'compareHigh':
        if(route!=='art:'+i||p.round<2||!ascents[i])return;
        if(op==='compareHigh'&&!p.activities.experienced?.preview){
          const activities=experiencePatch(p,'preview');
          if(!save({...p,activities}))return info('저장 공간을 확인해 주세요');
          p.activities=activities;refresh();
        }
        ascentPreview={id:i,mode:op==='compareHigh'?'transcend':'ordinary'};
        render();return;
      case 'transcend':{
        if(route!=='art:'+i)return;
        const next={...p,transcended:[...(p.transcended||[])]};
        if(!transcend(next,i))return;
        if(!save(next))return info('저장 공간을 확인해 주세요');
        p.cinders=next.cinders;p.stones=next.stones;p.transcended=next.transcended;
        ascentPreview=null;refresh();render(0);sound('rare');
        playUpgrade(dialog,`<div class="artReveal awakenReveal ascentReveal" role="status"><div class="artGlow">${skillIcon(i)}</div>
          <div><small>무공 초월</small><strong>${ascents[i].name}</strong><span>${books[i].name} · 초월 완료</span></div></div>`);
        mountIcons(dialog);return;
      }
      case 'temper':{
        if(route!=='art:'+i)return;
        const next={...p,temper:[...(p.temper||[])]};
        if(!temperArt(next,i))return;
        if(!save(next))return info('저장 공간을 확인해 주세요');
        p.cinders=next.cinders;p.temper=next.temper;refresh();render();sound('rare');
        playUpgrade(dialog,`<div class="artReveal awakenReveal" role="status"><div class="artGlow">${skillIcon(i)}</div>
          <div><small>진각성</small><strong>${books[i].name}</strong><span>전투 효과 +1단계</span></div></div>`);
        return;
      }
      case 'eqpage':
        ally=p.friend||1;duetMode=0;mount=p.ride;
        navigate(['armory','friend','mount'][i],true);return;
      case 'craftList':workshop=bountyOpen(p)&&i===0;render(0);return;
      case 'goBounty':if(bountyOpen(p))openBounty();return;
      case 'craft':{
        if(route!=='gear:'+i+':'+j||!isRelic(j)||p.bag[i]?.[j])return;
        if(!craftRelic(p,i,j)){info('제작하지 못했어요. 마혼석과 저장 공간을 확인하세요.');return}
        acquired([{slot:i,id:j}]);
        refresh();sound('rare');
        if(stack.at(-1)?.route==='sets:'+j||stack.at(-1)?.route==='setStats:'+j)previous();
        else render(0);
        active().querySelector('.setParts .setPart:nth-child('+(i+1)+')')?.classList.add('setArrived');
        info(gear[i][j]+' 제작 완료'+(setOwned(p,j)===4?' · 세트 완성':''));
        return;
      }
      case 'setView':setView=true;render(0);return;
      case 'part':setView=false;slot=i;render(0);return;
      case 'forgeSlot':slot=i;render(0);return;
      case 'inspect':navigate('gear:'+i+':'+j,route.startsWith('gear:'));return;
      case 'inventory':setView=false;navigate('armory',false,{slot:i});return;
      case 'seek':navigate('market');return;
      case 'returnArt':{
        const index=stack.findLastIndex(entry=>entry.route==='art:'+i);
        if(index>=0){stack.length=index+1;previous()}
        return;
      }
      case 'best':case 'applyBest':{
        const before=fullSet(p.wear);
        if(op==='best'&&before&&before!==fullSet(recommended(p)))return navigate('autoWear');
        if(op==='applyBest'&&route!=='autoWear')return;
        const count=best(p);
        if(route==='autoWear')previous();
        if(count)wornNotice(before,count+'부위 자동 장착 완료');
        return;
      }
      case 'useBossPlan':{
        if(!bossPreview||bossPreview.n!==i||route!==bossPreview.event)return;
        const {plan,event}=bossPreview;
        const made=event==='bossSet'?p.bag.flatMap((row,slot)=>row[plan.id]?[]:[{slot,id:plan.id}]):[];
        const starts=[...dialog.querySelectorAll('.linkMember .glyph')].map(el=>el.getBoundingClientRect());
        const ok=applyBossPlan(p,bossPreview);
        bossPreview=null;
        previous();
        if(!ok){info('편성이나 재료가 바뀌었는지, 저장 공간이 충분한지 확인해 주세요.');return}
        refresh();
        if(event==='bossSet'){
          const art=gearArts[plan.id];
          info(art.set+' 세트 완성 · '+art.name+' 발동');
          if(!acquired(made))playMenuEffect(active(),'fusion',sound,gearIcon(0,plan.id));
        }else{
          const q=pairs.find(link=>link.id===plan.id);
          if(plan.preset===p.preset)joinAnimation(body,plan.from,activeDeck(p),q,true,starts);
          info('편성 '+(plan.preset+1)+' · '+q.name+' 조합 완료');
          sound('learn');
        }
        return;
      }
      case 'useTowerWeapon':{
        const job=mainJob(p);
        const ok=job.event==='towerWeapon'&&job.weapon===i&&equipTowerWeapon(p,job);
        previous();
        if(ok)commit(gear[0][i]+' 장착 완료');
        else info('장비가 바뀌었어요. 지령을 다시 확인해 주세요.');
        return;
      }
      case 'wear':{
        const before=fullSet(p.wear);
        if(equip(p,i,j))wornNotice(before,gear[i][j]+' 장착');
        return;
      }
      case 'testSet':{
        const from=workshop&&setView?'craft':setView?'sets':'';
        openStudy(i,()=>{home('gear',from);navigate('sets:'+i)});
        return;
      }
      case 'setMode':navigate((route==='sets:'+i?'setStats:':'sets:')+i,true);return;
      case 'wearSet':{
        const before=fullSet(p.wear);
        if((route==='sets:'+i||route==='setStats:'+i)&&equipSet(p,i)){
          if(stack.at(-1)?.route==='armory'){stack.at(-1).y=0;previous()}
          wornNotice(before);
        }
        return;
      }
      case 'keepPairGear':case 'applyPairGear':{
        if(route!=='pairGear'||!setPreview||mainJob(p).event!=='pairGear')return;
        const plan=matchingPlan(p);
        if(!plan||JSON.stringify(plan)!==JSON.stringify(setPreview)){render();return}
        if(op==='keepPairGear'){
          const next={...p,activities:{...p.activities}};
          learned(next,'pairGear');
          if(!save(next)){info('저장하지 못했어요. 다시 시도해 주세요.');return}
          p.activities=next.activities;
        }else if(!applyPairGear(p,plan.wear)){info('장비를 다시 확인해 주세요');return}
        setPreview=null;previous();refresh();sound('equip');info(op==='keepPairGear'?'세트 비교 완료':setName(plan.id)+' 세트 장착');
        return;
      }
      case 'combine':{
        if(route!=='merge')return;
        const plan=fusionPlan(p);
        if(!combine(p,plan))return;
        const {slot:s,id}=plan.steps[0];
        fused={count:plan.count,list:plan.list};refresh();navigate('fused',true);
        if(!acquired(plan.list))playMenuEffect(active(),'fusion',sound,gearIcon(s,id));
        return;
      }
      case 'salvage':if(salvageValue(p,i,j))navigate(key);return;
      case 'breakOne':{
        if(route!=='salvage:'+i+':'+j)return;
        if(!salvage(p,i,j)){info('여분 장비와 저장 공간을 확인해 주세요');return}
        refresh();navigate('salvaged:'+i+':'+j,true);
        playMenuEffect(active(),'salvage',sound,gearIcon(i,j));return;
      }
      case 'forge':navigate('forge',false,{slot:i});return;
      case 'forgeHelp':navigate('forgeHelp');return;
      case 'breakForge':
        if(route==='forge'&&advanceForge(p))commit('돌파 성공 · 강화 효과 +'+forgeState(p).bonus+'%');
        return;
      case 'strike':{
        if(route!=='forge')return;
        const level=p.forge[slot],msg=enhance(p,slot);
        if(!msg)return;
        const ok=save(p);refresh();render();
        if(!ok)info('저장 공간을 확인해 주세요');
        else if(p.forge[slot]===level||!forgeDisplay(p,slot).worn)info(msg);
        playMenuEffect(active(),p.forge[slot]>level?'success':'fail',sound);return;
      }
      case 'ally':ally=i;render();return;
      case 'buddyMode':
        if(i===1&&route==='friend'&&!p.activities.experienced?.duet){
          const activities=experiencePatch(p,'duet');
          if(!save({...p,activities}))return info('저장 공간을 확인해 주세요');
          p.activities=activities;refresh();
        }
        duetMode=i;render(0);return;
      case 'allySet':if(choosePartner(p,ally))commit(friends[ally][0]+' 동행 시작');return;
      case 'allyOff':if(choosePartner(p,0))commit('홀로 여행을 떠나요');return;
      case 'preset':{
        const guide=body.querySelector('[data-menu="'+key+'"][aria-describedby="guideSpeech"]')&&mainJob(p);
        p.preset=i;save(p);refresh();
        if(guide?.towerSwap&&guide.preset===i&&guide.count<guide.goal)return direct(guide.art);
        render();return;
      }
      case 'bookView':bookView=i;render(0);return;
      case 'detail':
        if(route==='learnable')return direct(i);
        ascentPreview=null;dir=0;scene=0;navigate('art:'+i);return;
      case 'adjacent':{
        const current=Number(route.split(':')[1]);
        const list=bookList();
        const ids=stack.at(-1)?.route==='library'&&list.includes(current)?list:studyOrder;
        const index=ids.indexOf(current);
        ascentPreview=null;dir=0;scene=0;navigate('art:'+ids[(index+i+ids.length)%ids.length],true);return;
      }
      case 'equip':{
        if(!p.owned[i]||assigned(p,i))return;
        const empty=activeDeck(p).indexOf(null);
        if(empty>=0)finishSlot(i,empty);
        else navigate('place:'+i);
        return;
      }
      case 'place':navigate(key);return;
      case 'choose':if(i>=0&&i<openSlots(p))navigate(key,route.startsWith('choose:'));return;
      case 'put':finishSlot(i,j);return;
      case 'remove':if(assigned(p,i))finishSlot(i,deck(p).indexOf(i),true);return;
      case 'turn':{
        const {id,mode}=artPreview(i);
        dir=(dir+1)%8;
        if(id===2||id===4||id===26)active().querySelector('#demonstration').height=directionalHeight(id,dir);
        demo(id,dir,mode);return;
      }
      case 'pursuit':{
        const {id,mode}=artPreview(i);
        scene=(scene+1)%pursuitScenes.length;
        active().querySelector('.pursuit').textContent=(scene||id===seekerId||[30,39,48].includes(id)?pursuitScenes[scene]:'이동 표적')+' ⟳';
        demo(id,scene,mode);return;
      }
      case 'artForm':{
        if(route!=='art:'+i||artForm(p,i)===forms[j])return;
        const previous=p.artForms[p.preset];
        p.artForms[p.preset]={...previous};
        if(!chooseForm(p,i,forms[j])||!save(p)){
          p.artForms[p.preset]=previous;
          info('각성 선택을 저장하지 못했어요.');return;
        }
        sound('up');render();return;
      }
      case 'auto':p.autoArts[i]=!p.autoArts[i];save(p);render();return;
      case 'branch':branch=i;render(0);return;
      case 'exitBook':exit();return;
      case 'learnNow':case 'upgrade':{
        const learning=op==='learnNow';
        const candidate=pairs.find(q=>(q.id===i||q.partner===i)&&!unlocked(p,q));
        if(!books[i]||route!=='art:'+i)return;
        const {level,ready,fund}=requirements(p,i);
        if(!ready||learning!==(level===0)||!learn(p,i,fund))return;
        const saved=save(p);
        refresh();render();
        if(learning)sound('learn');
        else if(isSupport(i)&&!assigned(p,i))sound('up');
        const notice=discovery(p,candidate);
        if(learning)revealLesson(dialog,i,notice);
        else playUpgrade(dialog,artBanner(p,i,level,notice));
        if(!saved)info('저장 공간을 확인해 주세요');
        return;
      }
      case 'drawOptions':navigate('drawOptions');return;
      case 'drawPref':{
        if(route!=='drawOptions')return;
        if(p.summon[a]===j)return;
        const value=typeof p.summon[a]==='boolean'?!!j:j;
        if(!setDrawPreference(p,a,value)){info('설정을 저장할 수 없어요');return}
        render();return;
      }
      case 'stopDraw':
        auto.stop();summonBadge();render();info('자동 소환 중지');return;
      case 'autoDraw':{
        const order=orderMarket(),count=order&&orderDraws();
        if(!(order?auto.startOrder():auto.start())){
          if(order&&!count){exit();say('지령이 바뀌었어요. 전장에서 확인해 주세요.')}
          return;
        }
        elapsed=0;exit();summonBadge();
        say(auto.run.saleOrder?'중복 장비 판매 · 최대 '+count+'회 소환':count?'장비 '+count+'회 소환 후 자동 중지':'자동 소환 시작 · 구슬을 누르면 멈춰요');
        return;
      }
      case 'compare':if(p.summon.pending)navigate('compare',route==='drawOptions');return;
      case 'decide':{
        const r=p.summon.pending;
        if(!r||route!=='compare')return;
        const name=gear[r.slot][r.id],value=saleValue(p,r);
        const before=fullSet(p.wear);
        if(!auto.decide(a)){info('저장 공간을 확인해 주세요');return}
        if(a!=='sell')acquired([r]);
        sound(a==='equip'?'equip':'up');
        const after=fullSet(p.wear);
        const change=before!==after?(after?after.name+' 발동':before.name+' 해제'):'기존 장비 보관';
        const message=a==='equip'?name+' 장착 · '+change:a==='keep'?name+' 보관':
          name+' 판매 · +'+value.gold+'냥'+(value.xp?' · 경험치 +'+value.xp:'');
        if(auto.run?.active){
          elapsed=0;exit();say(message+' · 자동 소환 재개');
        }else{
          refresh();previous();info(message);
        }
        return;
      }
    }
  }
  function direct(i){
    if(!p.owned[i])bookView=0;
    home('book');
    if(i===undefined)return;
    body.querySelector('.spell[data-menu="detail:'+i+'"]')?.scrollIntoView({block:'nearest'});
    command('detail:'+i);
  }
  back.onclick=previous;
  return {home,direct,sync,reset,redraw:()=>render(),command,previous,examResult,summonBadge,tickSummon,stopSummon,
    takeGrowth:rise.consume,
    get summoning(){return !!auto.run?.active}
  };
}
