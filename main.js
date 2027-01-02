import {introductory,fieldLesson,simpleBook,inlineClaim,detailClaim,orderClaimLabel,orderSections,nextDungeon} from './guidance.js';
import {tranceAllowed,tranceSpan,tranceStyles,unleash} from './trance.js';
import {tranceBadge,tranceSheet} from './trance-art.js';
import {appearance,aspectArt,wearLook} from './attire.js';
import {fittingRoom,fittingBody,fittingBar} from './attire-ui.js';
import {invasionTitle,invasions,cursesFor,seedInvasion,talismans} from './invasion.js';
import {partnerDemo} from './companion-demo.js';
import {partners,choosePartner} from './companions.js';
import {partnerPortrait,loadPartner} from './companion-sprites.js';
import {setDemo} from './set-demo.js';
import {fitViewport,appMode,installed,touchScreen} from './viewport.js';
import {endlessTrial,weeklyTrial,finishEndless,invadingRegion} from './endless.js';
import {seasonFor,claimPrize,wearHonor,weekAt} from './endless-season.js';
import {rageCost,rageSpan,ascendSpan} from './endless-powers.js';
import {drawStand} from './endless-art.js';
import {endlessHud,scoreCard,validTab} from './endless-ui.js';
import {relayFight,relayOpen,relayOutcome,recordRelay,relayCount,perfects} from './relay.js';
import {relayMenu} from './relay-ui.js';
import {bountyMenu} from './bounty-ui.js';
import {targets as remnants} from './bounty.js';
import {bountyControls} from './bounty-hud.js';
import {journeyMenu} from './journey-ui.js';
import {evolutionFor,completed as evolvedBooks} from './journey-scrolls.js';
import {scrolls,journeyWeek,journeyLeg} from './journey.js';
import {tacticsMenu} from './tactics-ui.js';
import {presetFor,rememberBattle} from './tactics.js';
import {equipHD,previewHD,encounterHD,releaseHD} from './hd-effects.js';
import {parryControls} from './counter-hud.js';
import {patterns,bonus} from './chief-counter.js';
import {skipDefeat} from './boss-defeat.js';
import {canFinish,perfectOpening,relaySlow,relayWindow,breakSeconds,perfectBonus,finishRatio,finishers} from './guard-break.js';
import {dodgeSignal,onBeat,windowSeconds,counters,opening,exposure,counterRatio} from './riposte.js';
import {opportunity,reversals} from './reversal.js';
import {skins,steeds,books,techniques,dashId,acts,artGrade} from './codex.js';
import {friends,ranks,save,saveData,restore,resetProgress,stageOf,levelXP,deck,requirements,nextLesson,rankedArts,reward,menuAlerts,fee} from './progress.js';
import {createSaveMenu} from './save-menu.js';
import {createScreenWake} from './screen-wake.js';
import {prologue,prepareOpening,chapterFilm} from './cinema.js';
import {createGifts} from './gift-ui.js';
import {setupFeedback} from './feedback.js';
import {unlockedSheets,sharedArt,dungeonArt,releaseOtherMaps,trimHuntAssets,heavyFloor} from './field-memory.js';
import {sceneSheets} from './breakage.js';
import {huntPacer,menuPacer} from './field-performance.js';
import {fieldResolution,fieldPixels} from './field-resolution.js';
import {returnToField} from './gifts.js';
import {adSource} from './rewarded.js';
import {campaignGate,mainJob,available,resetPeriods,readyQuest,readyXPQuest} from './economy.js';
import {adIcon,activities,createOnboarding,forgeTarget,forgeSupply,resultOrder,orderButton,levelSource,chestGold,resumeTraining} from './activities.js';
import {battleArt,practice as showPractice} from './practice.js';
import {createMenus,rewardCards} from './menus.js';
import {createDebuts} from './debuts.js';
import {playReveal} from './menu-effects.js';
import {huntLimit,huntTarget,nextHuntTarget,huntLevel,nextHuntGate,huntRoom,accrueHunt,collectHunt,canCollect,slotLevels,openSlots} from './progress.js';

import {atlas,loadArt,releaseArt,loadForms,avatar,cell} from './actors.js';
import {formSheets} from './forms.js';
import {viewRect,paint,paintMap,prepareEffects,prepareSpirits,laneScenery,trimEncounterEffects} from './render.js';
import {damageScale} from './damage-art.js';
import {loadChief} from './duel-art.js';
import {furyActorSheets,furySheets,furyThreshold,furies} from './fury.js';
import {examOpening} from './exam-art.js';
import {foeSheet} from './foes.js';
import {chiefStance,keeperStance} from './stances.js';
import {foeArt} from './keepers.js';
import {lossReport,lossChoices,defeatBody} from './defeat.js';
import {bossDiagnosis} from './boss-advice.js';
import {showAdvice} from './boss-advice-ui.js';
import {drawPassage} from './passage.js';
import {reviveGate,remaining,timeLimit,hasGuard} from './challenge.js';
import {touchRare} from './rare-events.js';
import {touchBook,arenaAction,arenaReady,arenaMeter} from './arena.js';
import {timingKick,timingProgress,trimCourt} from './arena-art.js';
import {raidFiles,raiders} from './raiders.js';
import {Battle} from './combat.js';
import {switchAudio,sound,silenceArts,scoreFor} from './sound.js';
import {clamp,trimTerrain,clearTerrain} from './terrain.js';

import {enterDungeon} from './village.js';
import {accessible,nextUnlock,unlockMessage,queueUnlock,setTour,journeyModes,experienceStep,recordExperience,experiencePatch,milestoneFor,restoreLessons,previewArt,awakeningLesson} from './chapter-unlocks.js';
import {examPath,exams,highestRank,titles} from './career.js';
import {tourDetails,tourList} from './tour-ui.js';
import {rivals,signaturesOpen} from './rivals.js';
import {loadRival,portraitRival} from './rival-art.js';
import {castSignature} from './signature.js';
import {prepareAscent} from './transcendent-art.js';
import {hasTranscendence} from './transcend.js';
import {motionIcon,mountIcons,paintIcons} from './transcendent-icons.js';
import {mountFlames,paintFlames} from './link-flame.js';
import {activePairs,pairs,pairBadge} from './links.js';
import {learned} from './field-lessons.js';
import {trainingHall} from './training-ui.js';
import {fortuneMenu} from './fortune-ui.js';
import {nextFortune,hasFortune} from './fortunes.js';
import {rivalMenu} from './rival-ui.js';
const $=id=>document.getElementById(id);
const p=restore({guard:true}),view=$('view'),cover=$('cover'),canvas=$('field');
// Reconcile only the playable profile. Previewing a backup or validating an
// import must not enqueue lessons or rotate the player's recovery copies.
if(!saveData.status.blocked)restoreLessons(p);
$('chapter').style.setProperty('--furyMark',furyThreshold*100+'%');
const overlay=$('overlay'),content=$('content'),panel=$('panel');
let battle=null,modal='',lastTime=0,accum=0,w,h,scale,ready=false,announcement=0;
const diagnostics=globalThis.ganghoErrors;
diagnostics?.connect(()=>({player:p,game:battle,modal,loading:!$('loading').hidden,passage:!$('passage').hidden}),
  ()=>{if(modal==='menu')syncMenu()});
canvas.addEventListener('contextlost',()=>diagnostics?.capture('canvas',null,{reason:'context-lost'}));
let draft,preview,pointer=null,afterScene=null,demoTick=null,repeatDemo=null;
const debuts=createDebuts({view,p,save,sound,game:()=>battle,
  visible:()=>!modal&&!passage&&!onboarding.busy,
  frame:()=>({w,h,scale,box:()=>viewRect(battle,w,h)})});
const menus=createMenus({p,show,refresh,sound,say,acquired:debuts.acquired,previewPrize:debuts.previewPrize,
  exit:close,openBounty:()=>bounties.home(null),openStudy:(id,back)=>hall.open(id,back),
  launchExam(run){
    announcement=0;battle.begin(true,true,run);close();
  },
  demo(i,variant,mode){
    if(mode==='companion'){previewHD('ally'+i);demoTick=partnerDemo($('partnerReel'),p,i,variant);demoTick(0);return}
    if(mode==='set'){previewHD('set'+i);demoTick=setDemo($('setReel'),p,i);demoTick(0);return}
    repeatDemo=()=>{silenceArts();demoTick=practice(i,variant,mode);demoTick(0)};
    repeatDemo();
  }});
const tactics=tacticsMenu({view,p,battle:()=>battle,save,refresh,sound,onPlans(){
  if(modal==='book'||modal==='gear')menus.redraw();
  if(modal==='endless')endlessBoard();
}});
const hall=trainingHall({p,show,content,sound,finishLesson:(key='bossTest')=>{
  if(key==='forms' ? p.activities.experienced?.forms : p.activities.learned?.bossTest)return;
  const activities=key==='forms'?experiencePatch(p,key):{...p.activities};
  if(key==='bossTest')learned({activities},key);
  if(!save({...p,activities}))return say('저장 공간을 확인해 주세요.');
  p.activities=activities;refresh();
},field:()=>battle.loadout,silence:silenceArts,say,back:()=>menus.home('book')});
$('openHall').onclick=()=>{
  if(modal!=='book'||panel.dataset.page!=='library')return;
  sound('ui');hall.open(null,null,guidedJob()?.event==='bossTest');
};
function launchDuel(run){announcement=0;battle.begin(true,true,run);close()}
const album=rivalMenu({p,content,show,save,refresh,sound,say,backToBook:()=>menus.home('book'),
  preview:tick=>{demoTick=tick;tick(0)},launch:launchDuel
});
const onboarding=createOnboarding(view,p,()=>({active:!!battle&&!battle.lane,modal,summoning:menus.summoning}),stopInput);
let raidRequest=0;
const events=activities({p,show,save,refresh,sound,say,view,adAudio:active=>switchAudio(active?{...p,sound:false}:p),launch:async d=>{
  // Wait outside the battle clock. Leaving the menu cancels a pending entry.
  const request=++raidRequest,files=dungeonArt(d.kind);
  if(files.some(name=>!atlas[name])){
    say(d.name+' 준비 중…',.8);
    try{await loadArt(files)}
    catch{
      if(request===raidRequest)say('던전 그림을 불러오지 못했어요. 다시 시도해 주세요.');
      return;
    }
    if(request!==raidRequest)return;
    for(const kind of Object.keys(raiders))if(kind!==d.kind)releaseArt(raidFiles(kind));
  }
  resetPeriods(p);
  enterDungeon(p,d);
  announcement=0;battle.begin(true,true,d);close();
}});
const journey=journeyMenu({p,show,content,save,say,sound,refresh,rewardCards,back:()=>events.dungeons(),launch:async d=>{
  const request=++raidRequest;
  const button=content.querySelectorAll('.fork')[d.index];
  if(button){button.disabled=true;button.querySelector('small').textContent='전장 준비 중…'}
  try{
    if(d.encounter==='raid')await loadArt([foeSheet(d.map),foeArt(d.map)]);
    else if(d.encounter==='duel')await loadRival(d.rival);
    else await loadChief(d.map);
    if(request!==raidRequest)return;
    if(d.week!==journeyWeek())return journey.home();
    prepareSpirits();
  }catch{
    if(request===raidRequest){journey.home();say('그림을 불러오지 못했어요. 같은 길을 다시 눌러 주세요.')}
    return;
  }
  announcement=0;battle.begin(true,true,d);close();hud();
}});
const parryHud=parryControls($('parry'),()=>modal?null:battle);
const bountyHud=bountyControls($('bountyCue'),()=>modal?null:battle);
const bounties=bountyMenu({p,show,content,save,say,sound,refresh,workshop:()=>menus.home('gear','craft'),launch:async d=>{
  const request=++raidRequest;
  try{
    await loadChief(d.map);
    if(request!==raidRequest)return;
    if(d.week!==journeyWeek())return bounties.home(null,'이번 주 상대가 바뀌었어요.');
    prepareSpirits();
  }catch{
    if(request===raidRequest)bounties.home(d.id,'전장 준비에 실패했어요. 다시 도전해 주세요.');
    return;
  }
  announcement=0;battle.begin(true,true,d);close();
}});
const presents=createGifts({p,show,close,refresh,sound,say,events,view});
const growthModes=['character','profile','book','gear','shop'];
const combatLive=()=>!modal||growthModes.includes(modal);
const screenWake=createScreenWake(navigator.wakeLock,active=>{
  $('auto').classList.toggle('awake',active);
  if(active)$('auto').title='자동 사냥 중 화면 유지';
  else $('auto').removeAttribute('title');
});
function syncScreenWake(){
  screenWake.set(!!battle&&p.auto&&p.keepAwake&&combatLive()&&document.visibilityState==='visible');
}
const keys=new Set();
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
function lockPortrait(){
  if(appMode||touchScreen)screen.orientation?.lock?.('portrait').catch(()=>{});
}
lockPortrait();
const root=document.documentElement;
const canExpand=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
const expanded=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
let triedImmersive=false,edgeBottom=0,lastLayout;
function updateExpand(){
  const on=expanded(),button=$('expand');
  button.hidden=!canExpand||!!battle;
  button.setAttribute('aria-label',on?'전체 화면 종료':'전체 화면');
  button.setAttribute('aria-pressed',String(on));
  button.querySelector('path').setAttribute('d',on?'M4 10h6V4m6 0v6h6m0 6h-6v6m-6 0v-6H4':'M4 10V4h6m6 0h6v6m0 6v6h-6m-6 0H4v-6');
  const toggle=content.querySelector('[data-do="fullscreen"]');
  if(toggle){
    toggle.setAttribute('aria-checked',String(on));
    write(toggle.lastElementChild,on?'켬':'끔');
  }
}
async function toggleFullscreen(){
  if(!canExpand)return;
  triedImmersive=true;
  try{
    if(expanded())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
    else await root.webkitRequestFullscreen();
  }catch{
    // Embedded browsers can deny fullscreen even on a tap. Keep the game usable.
    if(modal==='menu')$('fullscreenHint').hidden=false;
  }
  updateExpand();
  scheduleResize();
}
// Keep combat on its fixed clock. A portrait menu covers the lower battlefield
// completely, so allocate and draw only the exposed strip plus its round corners.
let fieldHeight=0,layoutDirty=true,fieldWidth=0,cssW,cssH,tier=0;
const sampleField=fieldResolution(),pacer=huntPacer(),menuFrame=menuPacer();
function resumeDetail(){
  pacer.wake(performance.now());
  if($('auto').classList.contains('saving'))$('auto').classList.remove('saving');
}
for(const name of ['pointerdown','keydown','wheel','pageshow'])
  window.addEventListener(name,resumeDetail,{capture:true,passive:true});
document.addEventListener('visibilitychange',resumeDetail);
function sizeField(){
  [fieldWidth,fieldHeight]=fieldPixels(cssW,cssH,devicePixelRatio,tier,touchScreen);
  layoutDirty=true;
}
function fieldLayout(browsing){
  battle.peek=browsing?h-panel.offsetHeight-98-edgeBottom:0;
  battle.dock=0;
  const fraction=battle.peek?Math.min(1,(battle.peek+28)/h):1;
  const pixels=Math.round(fieldHeight*fraction);
  if(canvas.width!==fieldWidth)canvas.width=fieldWidth;
  if(canvas.height!==pixels)canvas.height=pixels;
  canvas.style.height=fraction*100+'%';
  layoutDirty=false;
}
function resize(){
  const layout=fitViewport();
  if(!layout||layout===lastLayout)return;
  lastLayout=layout;
  ({w,h,scale,cssW,cssH,edgeBottom}=layout);
  updateExpand();
  onboarding.schedule();
  sizeField();
  if(battle&&ready){
    fieldLayout(growthModes.includes(modal));
    paint(canvas,p.showMap?$('map'):null,battle,w,h);
  }
  if(modal==='atlas')paintMap($('atlasView'),battle,w,h);
  if(modal==='world')paintMap($('regionMap'),battle,w,h);
}
let resizing=false;
function scheduleResize(){
  if(resizing)return;
  resizing=true;
  requestAnimationFrame(()=>{resizing=false;resize()});
}
resize();
window.addEventListener('resize',scheduleResize);
window.visualViewport?.addEventListener('resize',scheduleResize);
window.addEventListener('pageshow',scheduleResize);
for(const name of ['fullscreenchange','webkitfullscreenchange']){
  document.addEventListener(name,()=>{if(expanded())lockPortrait();updateExpand();scheduleResize()});
}
for(let i=0;i<17;i++){
  const el=document.createElement('i');
  el.style.cssText='left:'+((i*53)%110)+'%;animation-delay:-'+i*1.67+'s;animation-duration:'+(7+i%7)+'s;scale:'+(i%5*.23+.32);
  $('petals').append(el);
}
function write(el,str){if(el.textContent!==str)el.textContent=str}
function setHidden(el,hidden){if(el.hidden!==hidden)el.hidden=hidden}
function say(text,length=1.6){
  if(!battle)return;
  $('callout').textContent=text;announcement=battle.time+length;
}
const action=(id,name,cls='')=>'<button data-do="'+id+'" class="go '+cls+'">'+name+'</button>';
const tab=(id,name,is)=>'<button data-do="'+id+'" class="tab '+(is?'on':'')+'">'+name+'</button>';
const foot=str=>'<div class="foot">'+str+'</div>';
const hint=str=>'<p class="hint">'+str+'</p>';
const notice=str=>str?'<p class="notice">'+str+'</p>':'';
const menuButtons=Array.from($('nav').querySelectorAll('button'));
const jobsButton=$('nav').querySelector('[data-pane="jobs"]');
const sectionOf=Object.fromEntries(growthModes.map(name=>[name,name]));
sectionOf.jobs=sectionOf.supply='jobs';
sectionOf.world=sectionOf.dungeons='world';
function setSection(mode){
  layoutDirty=true;
  syncScreenWake();
  onboarding.schedule();
  const section=battle&&sectionOf[mode];
  view.classList.toggle('menuOpen',!!section);
  overlay.setAttribute('aria-modal',String(!section));
  for(const btn of menuButtons){
    if(btn.dataset.pane===section)btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  }
  if(battle&&!growthModes.includes(mode)){battle.peek=0;battle.dock=0}
  if(section){battle.refresh();hud();markGrowth()}
}
let hasQuestXP=false;
function teachField(job,canLevel){
  const ui=fieldLesson(p,job,canLevel);
  const supply=ui.cue&&forgeSupply(p,job);
  if(supply){
    ui.cue=supply==='hunt'?'전리품에서 강화석 받기':supply==='gate'?'관문에서 강화석 얻기':'천철광산에서 강화석 얻기';
    ui.target=supply==='mine'?'world':'';
  }
  view.classList.toggle('learning',ui.active);
  view.classList.toggle('singleDeck',simpleBook(p));
  setHidden($('gifts'),!ui.gift);
  setHidden($('adRewards'),!ui.boosts);
  setHidden($('summonTools'),!ui.summon&&!menus.summoning);
  setHidden($('challenge'),!ui.challenge);
  const receipt=$('settle');
  const done=inlineClaim(p,job,modal)&&['char','library','armory','friend','mount'].includes(panel.dataset.page);
  setHidden(receipt,!done);
  if(done){
    write(receipt,orderClaimLabel(p,job));
    if(receipt.dataset.order!==String(job.n))receipt.dataset.order=String(job.n);
  }
  const cue=$('lessonCue');
  setHidden(cue,!ui.cue);
  if(ui.cue)write(cue,ui.cue+(job.event==='kill'&&p.auto?'':' ›'));
  if(view.dataset.lesson!==ui.target)view.dataset.lesson=ui.target;
}
function markQuests(){
  hasQuestXP=!!readyXPQuest(p);
  const ready=hasQuestXP||!!readyQuest(p);
  jobsButton.classList.toggle('notify',ready);
}
function markGrowth(){
  menus.summonBadge();
  const flags=menuAlerts(p,{guided:p.showHints});
  for(const btn of menuButtons){
    const key=btn.dataset.pane;
    if(key in flags)btn.classList.toggle('notify',flags[key]);
  }
  // A comparison needs a decision. An affordable draw is already shown by its count.
  $('shop').classList.toggle('notify',flags.shop);
  markQuests();
}
function warmGrowth(){
  const missing=unlockedSheets(p).filter(key=>!atlas[key]);
  const floor=heavyFloor(battle?.loadout||p,battle?.info.map??stageOf(p).map);
  if(floor&&!atlas[floor])missing.push(floor);
  if(missing.length)loadArt(missing).catch(()=>{}); // Retry on the next loadout refresh.
}
function refresh(){
  if(!ready)return;
  warmGrowth();
  avatar($('face'),p,p.ride,0,'face');
  battle?.refresh();
  if(battle){hud();markGrowth();debuts.prepare(battle.loadout,battle.links)}
  updateStart();
  if($('menuFace'))avatar($('menuFace'),p,p.ride,0,'face');
  $('auto').classList.toggle('active',p.auto);
  $('auto').setAttribute('aria-pressed',String(p.auto));
  $('auto').textContent=p.auto?'자동':'수동';
}
// Start combat actions on the press, including a second finger while
// steering. Empty slots still open menus on release. A native click after
// the press must not queue a second cast, and keyboard clicks still work.
function combatPress(el,act,instant=()=>true){
  let handled=false;
  el.onpointerdown=e=>{
    handled=e.button===0&&instant();
    if(!handled)return;
    e.preventDefault();
    act();
  };
  el.onclick=e=>{
    if(!handled||!e.detail)act();
    handled=false;
  };
}
const controls=Array.from({length:9},(_,i)=>{
  const el=i===8?$('dash'):document.createElement('button');
  if(i<8){
    el.className='action';
    el.innerHTML='<span class="pic glyph"></span><span class="shade"></span><b></b><span class="caption"></span>';
    $('skills').append(el);
  }
  combatPress(el,()=>trigger(i),()=>i===8||controls[i].id>=0);
  return {el,shade:el.querySelector('.shade'),number:el.querySelector('b'),id:i===8?dashId:null};
});
function trigger(index){
  if(!battle||modal)return;
  if(index<8&&index>=openSlots(p)){
    say((index+1)+'번 무공 칸은 Lv.'+slotLevels[index]+'에 열려요');return;
  }
  const id=index===8?dashId:deck(battle.loadout)[index]??-1;
  if(id===-1){
    if(battle.lane)say('기본 전장에서 무공을 편성할 수 있어요');
    else if(battle.loadout.preset!==p.preset){
      menus.home('book');say('사냥 편성 '+(battle.loadout.preset+1)+'번을 선택해 주세요');
    }else{menus.home('book');menus.command('choose:'+index)}
    return;
  }
  // The dedicated footwork button stays a dodge even during a stagger.
  battle.request(id,false);
}
const invitation=$('encounter');
const fortunesUI=fortuneMenu({p,invitation,content,show,save,sound,say,refresh,launch:launchDuel,
  preview:tick=>{demoTick=tick;tick(0)}});
invitation.onclick=()=>{
  if(!battle||battle.lane||modal)return;
  const id=nextFortune(p);
  if(id)fortunesUI.scene(id);else album.encounter(0);
};
const trance=$('trance'),gauge=trance.querySelector('b'),emblem=trance.querySelector('canvas');
let nextTranceLoad=0;
function tranceHud(g){
  const m=g.trance,a=m.active;
  setHidden(trance,(!g.lane&&introductory(p)&&!p.step&&!a&&m.charge<100)||!tranceAllowed(g)||!!g.lane?.parry||!!g.lane?.finishing||g.lane?.entry>g.time);
  if(trance.hidden)return;
  const path=a?.path??p.path,style=tranceStyles[path];
  // A new profession can be selected without leaving the ongoing hunt.
  const key=tranceSheet(path);
  if(!atlas[key]&&performance.now()>=nextTranceLoad){
    nextTranceLoad=performance.now()+5000;
    loadArt([key]).catch(()=>say('무아지경 효과를 다시 불러올게요'));
  }
  if(trance.dataset.path!==String(path)&&atlas[key]){
    trance.dataset.path=path;
    trance.style.setProperty('--qi',style.color);
    tranceBadge(emblem,path);
  }
  const state=a?'active':m.charge===100?'ready':'building';
  if(trance.dataset.state!==state){
    trance.dataset.state=state;
    if(state==='ready'&&!modal&&!document.hidden)sound('up');
    if(!g.lane)onboarding.schedule();
  }
  const left=a?Math.max(0,a.until-g.time):0;
  const fill=a?Math.ceil(left/tranceSpan*100):m.charge;
  if(trance.dataset.fill!==String(fill)){
    trance.dataset.fill=fill;
    trance.style.setProperty('--filled',fill+'%');
  }
  const label=a?left.toFixed(1)+'초':m.charge===100?'발동':m.charge+'%';
  if(gauge.textContent!==label){
    write(gauge,label);
    trance.title='무아지경 · '+style.name+' · '+label+' (R)';
    trance.setAttribute('aria-label',trance.title);
  }
}
combatPress(trance,()=>{
  if(!battle||modal||trance.hidden||battle.trance.active)return;
  if(battle.trance.charge<100){
    say('연속 처치로 기세를 모아 7초간 무아지경을 발동해요',2.1);
  }else if(!atlas[tranceSheet(p.path)]){
    say('무아지경을 준비하고 있어요');
  }else if(unleash(battle)){
    if(!p.tranceUsed){
      if(p.tranceTaught&&p.showHints)say('전투 지령 완료 · '+tranceStyles[p.path].name+' 발동!',1.5);
      p.tranceTaught=p.tranceUsed=true;save(p);
    }
    tranceHud(battle);scoreFor(battle);
  }else say('반격이 끝난 뒤 발동할 수 있어요');
});
const secret=$('signature'),secretTime=secret.querySelector('b'),secretFace=secret.querySelector('canvas');
let shownSecret;
function signatureHud(g){
  fortunesUI.hud(g);
  secret.hidden=!signaturesOpen(p)||!p.rivalWins||p.signature==null&&!!g.lane;
  if(secret.hidden)return;
  const id=p.signature;
  if(shownSecret!==id){
    shownSecret=id;
    secretFace.getContext('2d').clearRect(0,0,secretFace.width,secretFace.height);
    secret.title=id===null?'절기 장착':rivals[id].signature+' · 절기 사용 (9)';
    secret.setAttribute('aria-label',secret.title);
    secret.classList.toggle('vacant',id===null);
    if(id!==null)loadRival(id).then(()=>{
      prepareSpirits();
      if(shownSecret===id)portraitRival(secretFace,id);
    }).catch(()=>say('절기 그림을 불러오지 못했어요'));
  }
  const left=id===null?0:Math.max(0,g.signatureReady-g.time);
  secret.classList.toggle('waiting',left>0);
  secret.classList.toggle('firing',!!g.signatureCast);
  write(secretTime,id===null?'+':left?String(Math.ceil(left)):'');
}
combatPress(secret,()=>{
  if(!battle||modal||secret.hidden)return;
  if(p.signature==null){album.signatures();return}
  if(!castSignature(battle))say(battle.signatureReady>battle.time?'절기 재사용 대기 중':'가까운 적이 있어야 절기를 쓸 수 있어요');
},()=>p.signature!=null);
function orderSpells(){
  const count=openSlots(p);
  let changed=false;
  deck(battle.loadout).forEach((slot,k)=>{
    const entry=controls[k],locked=k>=count,id=locked?-2:slot??-1;
    const pairIndex=battle.links.findIndex(q=>q.id===id||q.partner===id);
    const pair=battle.links[pairIndex];
    const charm=battle.travel&&battle.trial.picks.find(k=>scrolls[k].id===id);
    const evo=charm!=null?evolutionFor(battle.trial.picks,charm):null;
    const exalted=hasTranscendence(battle.loadout,id);
    if(exalted===entry.exalted&&id===entry.id&&entry.charm===charm&&entry.evo===evo&&entry.pair===pair&&entry.pairIndex===pairIndex)return;
    entry.evo=evo;
    entry.el.classList.toggle('journeyArt',charm!=null);
    entry.el.classList.toggle('evolvedArt',!!evo);
    if(evo)entry.el.style.setProperty('--evo',evo.color);
    else entry.el.style.removeProperty('--evo');
    entry.exalted=exalted;entry.charm=charm;entry.pair=pair;entry.pairIndex=pairIndex;
    entry.el.querySelector('.pairBadge')?.remove();
    entry.el.querySelector('.pairFlame')?.remove();
    entry.el.querySelector('.pairPic')?.remove();
    const joined=pair?.id===id,secondary=pair?.partner===id;
    entry.el.classList.toggle('joined',joined);
    setHidden(entry.el,secondary);
    if(joined){
      const partner=books[pair.partner];
      entry.el.querySelector('.pic').insertAdjacentHTML('afterend',
        '<span aria-hidden="true" class="pic glyph pairPic g'+partner.icon+'"></span>');
      entry.el.insertAdjacentHTML('beforeend',pairBadge(pairIndex)+'<canvas class="pairFlame" aria-hidden="true"></canvas>');
    }
    entry.id=id;
    changed=true;
    const el=entry.el,b=books[id];
    el.title=locked?(k+1)+'번 무공 칸 · Lv.'+slotLevels[k]+'에 열림':
      b?(k+1)+' · '+b.name+' · '+techniques[id].note:(k+1)+'번 칸에 무공 편성';
    if(charm!=null)el.title+=' · '+scrolls[charm].name+(evo?' · 진화 '+evo.name:'');
    if(joined)el.title=(k+1)+'·'+(k+2)+'번 '+pair.name+' · '+b.name+' + '+books[pair.partner].name+' · 재사용 '+Number(battle.artDelay(id).toFixed(1))+'초';
    el.setAttribute('aria-label',pair||charm!=null?el.title:b?.name||el.title);
    el.classList.toggle('empty',!b);
    el.classList.toggle('locked',locked);el.disabled=locked;
    if(locked)write(entry.number,'Lv.'+slotLevels[k]);
    el.querySelector('.pic').innerHTML=exalted?motionIcon(id):'';
    if(exalted)el.setAttribute('aria-label','초월 · '+el.getAttribute('aria-label'));
    el.querySelector('.pic').className=b?'pic glyph g'+b.icon:'pic blankIcon';
    el.querySelector('.caption').textContent=evo?.name??pair?.name??b?.name??'';
  });
  if(changed){warmGrowth();mountIcons($('skills'));mountFlames($('skills'));equipHD(deck(battle.loadout).slice(0,count),battle.loadout.transcended,battle.links)}
}
function meterHud(g){
  const rail=$('timingRail'),a=g.arena;
  rail.hidden=!a||a.archive||a.mine||a.chase||g.state!=='fight';
  if(rail.hidden){delete rail.dataset.cue;return}
  const m=arenaMeter(g),hit=a.verdict;
  const cue=m?.cue||'';
  if(rail.dataset.cue!==cue)rail.dataset.cue=cue;
  if(cue){
    const button=$('arenaSkill');
    button.disabled=false;
    write(button.querySelector('small'),cue==='now'?'지금!':cue==='soon'?'곧!':cue==='return'?'다시 준비':cue==='ready'?'준비':m.grade==='good'?'반격':'늦음');
  }
  const hold=!m&&hit&&g.time-hit.at<1.15;
  const result=hold?hit.grade:m?'active':'waiting';
  if(rail.dataset.state!==result)rail.dataset.state=result;
  const pos=m?.position??(hold?hit.position:0);
  rail.style.setProperty('--needle',(pos*100)+'%');
  const msg=a.citadel?(hold?(result==='miss'?'빗나감':result==='perfect'?'완벽! 진법 붕괴 · 3.5초':'진법 붕괴 · 2초'):
    cue==='now'?'지금 파진!':m?'금빛 중앙에 맞춰 누르세요':a.broken>g.time?'모인 적에게 무공을 쏟아부으세요':'파진 충전 중'):
    !m&&a.healAt!=null&&g.time-a.healAt<.8?'반격 실패 · 고수 회복 +5%':hold?(result==='miss'?'빗나감':result==='good'?(a.vault?'성공 · 밀치기 · 피해 +95%':'성공 · 피해 +65%'):
    (a.vault?'완벽! 금고 회복 · 피해 +140%':'완벽! 피해 +135%')):
    cue==='now'?(a.vault?'지금 금종 울리기!':'지금 받아치기!'):cue==='soon'?'곧 중앙에 닿아요':cue==='return'?'돌아올 때 금빛을 노리세요':
    cue==='late'?(m.grade==='good'?'초록도 반격 가능':'금빛 구간을 지났어요'):
    m?'금빛 중앙에 맞춰 누르세요':a.vault?'금종 충전 중':a.broken>g.time?'지금 무공으로 공격하세요':g.trial?.kind==='xp'&&g.trial.level>=17?'곧! 준비 → 지금! 받아치기':'금빛을 지날 때 한 번 누르세요';
  write(rail.querySelector('b'),msg);
}
function arenaHud(g,intro){
  const a=g.arena,b=$('arenaSkill'),gold=!!a.vault;
  const can=arenaReady(g),bar=$('bossWarning'),t=g.time;
  b.dataset.trial=g.trial.kind;
  b.disabled=!can;
  b.classList.toggle('bell',gold);
  if(a.citadel){
    b.classList.remove('timed');
    write(b.querySelector('span'),'파진');
    if(!can)write(b.querySelector('small'),intro?'준비':Math.max(.1,a.ready-t).toFixed(1)+'초');
    bar.hidden=true;
    return;
  }
  if(a.chase||a.mine){
    const fast=a.target?.flight?.at<=t,bound=a.target?.bound>t;
    const danger=a.rock&&!a.rock.done;
    const timed=a.mine?can:fast&&can;
    b.classList.toggle('timed',timed);
    const until=a.chase?a.ready:(danger?a.rock.impact-.85:a.nextFall+.63);
    write(b.querySelector('span'),a.chase?'포승줄':'낙석 격파');
    write(b.querySelector('small'),intro?'준비':timed?'지금!':can?'포획':Math.max(.1,until-t).toFixed(1)+'초');
    const warning=a.chase?bound?(a.target.caughtRunning?'질주 포박! · 피해 +45%':'포박 성공 · 피해 +45%'):timed?'질주 중 · 지금 포획!':a.target.cast?'곧 질주 · 포승줄 준비':''
      :danger?can?'지금 망치로 쳐내기!':a.rock.raider.skill+' 주의!':a.rock?.smashed&&t-a.rock.done<.8?'격파 성공 · 광맥 전체 타격':'';
    bar.hidden=intro||g.state!=='fight'||!warning;
    bar.classList.toggle('counter',!!(timed||bound||a.mine&&!danger));
    if(!bar.hidden)write(bar,warning);
    return;
  }
  const casting=!gold&&g.boss.cast&&!g.boss.cast.done;
  const seconds=gold?a.ready-t:casting?g.boss.cast.parry-t:g.boss.next-t;
  const exposed=a.broken>t;
  b.classList.remove('timed');
  write(b.querySelector('span'),gold?'금종 울리기':'받아치기');
  if(!can)write(b.querySelector('small'),intro?'준비':exposed?'반격 성공':casting&&g.boss.cast.attempted?'실패':
    gold||casting?Math.max(.1,seconds).toFixed(1)+'초':'대기');
  bar.hidden=intro||g.state!=='fight'||timingProgress(g)<1||(gold?a.vault.hp>a.vault.max*.3:!casting&&!exposed);
  bar.classList.toggle('counter',!gold&&(can||exposed));
  if(!bar.hidden)write(bar,gold?'금고가 위험해요!':exposed?'빈틈을 노리세요!':casting&&g.boss.cast.attempted?'반격 실패':g.lane.spell+' 준비 중');
}
const dodgeCue=$('dodgeCue'),dashButton=$('dash');
const exposurePercent=Math.round((exposure-1)*100);
const dodgeTitle=dodgeCue.querySelector('strong'),dodgeHint=dodgeCue.querySelector('span');
const poise=$('poise'),poiseBar=poise.querySelector('i'),poiseText=poise.querySelector('b');
const bossFinish=$('bossFinish');
combatPress(bossFinish,()=>{
  if(!modal&&battle&&canFinish(battle))battle.request(dashId);
});
function breakHud(g){
  const meter=g.lane?.poise,f=g.lane?.finishing;
  const visible=!!(meter&&g.state==='fight'&&(f||g.boss?.hp>0));
  const ready=visible&&canFinish(g),active=!!f;
  const mode=active?'strike':ready?'finish':'';
  setHidden(poise,!visible);
  view.classList.toggle('finishing',active);
  if(ready){
    if(bossFinish.hidden){
      const move=finishers[g.p.path||0];
      bossFinish.firstElementChild.className='pic glyph g'+books[move.skill].icon;
      bossFinish.title='마무리 일격 · '+move.name+' · Space';
      bossFinish.setAttribute('aria-label',bossFinish.title);
    }
    // Project the boss's feet through the same camera as the battle canvas.
    const box=viewRect(g,w,h);
    bossFinish.style.setProperty('--x',Math.round((g.boss.x-box.x)*w/box.vw)+'px');
    bossFinish.style.setProperty('--y',Math.round((g.boss.y-box.y)*h/box.vh+84)+'px');
  }
  setHidden(bossFinish,!ready);
  if(!visible)return false;
  const call=meter.reserve, left=Math.max(0,(g.boss.brokenUntil??0)-g.time)/(call?relaySlow:1),open=left>0;
  const seconds=(Math.ceil(left*10-1e-6)/10).toFixed(1)+'초';
  const ratio=open?left/(call?relayWindow:breakSeconds):meter.value;
  poise.classList.toggle('broken',open);
  poiseBar.style.width=(ratio*100)+'%';
  write(poiseText,active?'마무리 일격':open?'무력화  '+seconds:'무력화  '+Math.floor(100*ratio)+'%');
  if(!mode)return false;
  if(dodgeCue.dataset.cue!==mode||dodgeCue.hidden){
    dodgeCue.dataset.cue=mode;
    delete dashButton.dataset.timing;
    dodgeCue.hidden=false;
    if(active){write(dodgeTitle,finishers[f.path].name);write(dodgeHint,'')}
  }
  if(ready){
    // Incoming attacks can cross the lethal threshold during the same break.
    const perfect=perfectOpening(g);
    dodgeCue.classList.toggle('perfect',perfect);
    write(dodgeTitle,perfect?'완벽 격파 기회!':'무력화! 마무리 일격');
    write(dodgeHint,'보스 아래 마무리를 누르세요');
    dodgeCue.style.setProperty('--position',ratio*100+'%');
  }
  return true;
}
const victorySkip=$('victorySkip');
victorySkip.onclick=()=>{if(!modal)skipDefeat(battle)};
function dodgeHud(g){
  view.classList.toggle('furyScene',!!g.lane?.fury);
  const cut=g.state==='clear'&&g.lane?.defeat;
  view.classList.toggle('chiefDown',!!cut);
  setHidden(victorySkip,!cut||cut.quiet||cut.age<.32);
  const special=parryHud.draw(g);
  if(breakHud(g))return;
  if(special){
    dodgeCue.hidden=true;delete dashButton.dataset.timing;
    return;
  }
  const boss=g.boss,now=g.time;
  const open=(!g.trial||g.relay)&&g.state==='fight'&&boss?.hp>0&&boss.openUntil>now&&!(boss.seal>now);
  const zone=dodgeSignal(g),armed=g.lane?.dodge;
  if(!zone&&!open&&!armed){
    if(!dodgeCue.hidden){
      dodgeCue.hidden=true;delete dashButton.dataset.timing;
    }
    return;
  }
  const cue=open?'success':armed?'evade':onBeat(g,zone)?'now':'ready';
  const turn=g.lane?.reversal;
  const active=open&&turn&&now<turn.at+turn.openSpan;
  const rule=active?turn.rule:opportunity(g,armed?.zone||zone);
  if(dodgeCue.dataset.cue!==cue||dodgeCue.hidden||dodgeCue.dataset.turn!==(rule?.name||'')){
    dodgeCue.dataset.turn=rule?.name||'';
    dodgeCue.dataset.cue=cue;
    dashButton.dataset.timing=cue;
    dodgeCue.hidden=false;
    write(dodgeTitle,open?(rule?'환경 반격 · '+rule.name:'완벽 회피 · '+counters[g.p.path||0].name):
      armed?rule?.hint||'회피!':cue==='now'?'지금 경공!':rule?'금빛에 경공 · '+rule.hint:'금빛에 경공 누르기');
  }
  const delay=zone?zone.impact-now:0;
  const span=zone?Math.max(windowSeconds,zone.impact-zone.at):1;
  if(open){
    const seconds=active?turn.openSpan:opening,left=Math.min(seconds,boss.openUntil-now);
    write(dodgeHint,active&&now<turn.until?rule.effect:'추가 피해 +'+exposurePercent+'%  ·  '+(Math.ceil(left*10)/10).toFixed(1)+'초');
    dodgeCue.style.setProperty('--position',100*left/seconds+'%');
  }else if(zone){
    dodgeCue.style.setProperty('--gold',100*(1-windowSeconds/span)+'%');
    dodgeCue.style.setProperty('--position',100*clamp(1-delay/span,0,1)+'%');
    if(cue==='now')dashButton.style.setProperty('--gold-left',360*clamp(delay/windowSeconds,0,1)+'deg');
  }
}
function roadHud(g){
  dodgeHud(g);
  encounterHD(g.trial,g);
  scoreFor(g);
  const l=g.lane;
  view.classList.toggle('onRoad',!!l);
  view.classList.toggle('inArena',!!g.arena);
  view.classList.toggle('inEndless',!!g.endless);
  view.classList.toggle('raging',g.time<g.endless?.raging);
  view.classList.toggle('ascended',g.time<g.endless?.ascended);
  view.classList.toggle('inArchive',!!g.arena?.archive);
  $('arenaSkill').hidden=!g.arena||!!g.arena.archive;
  meterHud(g);
  bountyHud.draw(g);
  view.classList.toggle('inBounty',!!g.bounty);
  $('bossWarning').classList.toggle('exposed',g.bounty?.exposed>g.time);
  if(!g.arena)$('bossWarning').classList.remove('counter');
  $('profile').disabled=!!l;
  const entrance=g.trial?.kind==='career'&&g.time<l.entry;
  if(entrance)examOpening($('examOpening'),g);
  else $('examOpening').hidden=true;
  if(!l)return;
  const seconds=remaining(g),intro=g.time<l.entry,warning=g.time<l.bannerUntil&&g.boss?.hp>0&&!(g.boss.seal>g.time);
  $('countdown').classList.toggle('critical',seconds<=5);
  if(!g.endless){
    $('secondsBar').style.width=(100*seconds/l.span)+'%';
    write($('seconds'),(Math.ceil(seconds*10)/10).toFixed(1)+'초');
  }
  $('chain').hidden=!!g.trial;
  write($('leaveLane'),g.relay?'‹  연전 중단':g.endless?'기록 종료':g.bounty?'‹  추적전':g.travel?'‹  여정 중단':'‹  기본 전장');
  $('chain').setAttribute('aria-pressed',String(p.continuous));
  $('mission').hidden=!intro||entrance;
  if(intro&&!entrance){
    const exam=['career','rival'].includes(g.trial?.kind)?g.trial:null;
    const title=g.relay?g.trial.level+'전 · '+g.name:g.endless?g.trial.name:g.bounty?'잔당 추적 · '+g.trial.name:g.travel?'강호행 · '+journeyLeg(g.trial.step):exam?exam.name:g.trial?g.trial.name+' · '+g.trial.level+'층':g.info.act.name+'  ·  '+g.info.stage+'관';
    write($('missionTitle'),(!g.trial&&p.round>=2?invasionTitle+' · '+(g.info.map+1)+'-'+g.info.stage:title)+(p.routes[g.route]!=null?' · 편성 '+(g.loadout.preset+1):''));
    write($('missionGoal'),!g.trial&&p.round>=3&&g.info.stage===10?'마기 · '+cursesFor(p,g.info.map).join(' · '):g.endless?(g.endless.rule.name||'사방에서 몰려오는 적을 쓸어버리세요!'):g.bounty?'45초 · '+remnants[g.bounty.id].cue:g.travel?g.trial.name+' · '+(g.elite?'일대일 대결':'적 '+g.total+'명 처치'):g.arena?(g.arena.archive?'떠다니는 비급을 1번부터 순서대로 누르세요':g.arena.chase?'도적 셋 추격 · 질주할 때 포박':g.arena.mine?'광맥 4개 채굴 · 낙석 쳐내기':
      g.arena.citadel?'세 겹의 진 · 금빛에 맞춰 파진':g.arena.vault?'중앙에 맞춰 금종 울리기':g.trial.kind==='xp'&&g.trial.level>=17?'곧! 준비 → 지금! 받아치기':'중앙에 맞춰 받아치기'):
      l.span+'초 안에 '+(exam?exam.target+' 격파':g.elite?'부하 '+(g.total-1)+'명과 '+g.name+' 격파':
        (l.stats?.guard?'정예 포함 ':'')+'적 '+g.total+'명 처치'));
    if(g.relay){
      write($('missionGoal'),'체력 '+Math.ceil(100*g.hero.hp/g.status.max)+'%  ·  '+(g.trial.boost?'공격력 +'+g.trial.boost+'%':'제한 시간 '+l.span+'초'));
      $('missionGoal').dataset.read=patterns[g.info.map].hint;
    }else if(!g.trial&&g.info.stage===10){
      write($('missionGoal'),l.span+'초 안에 '+g.name+' 격파');
      $('missionGoal').dataset.read=patterns[g.info.map].hint;
    }else delete $('missionGoal').dataset.read;
    $('mission').style.opacity=clamp((l.entry-g.time)*3.8,0,1);
  }
  if(g.arena?.archive){
    $('bossWarning').hidden=true;
    return;
  }
  if(g.arena)return arenaHud(g,intro);
  const hunt=g.bounty&&g.boss?.hp>0?bountyHud.warning(g):'';
  $('bossWarning').hidden=!warning&&!hunt;
  if(warning||hunt)write($('bossWarning'),hunt||(g.boss?.cast?.art?.revenge?'마기 · ':'')+l.spell);
}

let lastChest='',returnToTraining=false;
function updateChest(){
  const h=accrueHunt(p),ready=canCollect(h);
  const chest=$('huntChest');
  setHidden(chest,!ready);
  write($('huntCount'),h.kills.toLocaleString('ko-KR')+'명');
  chest.classList.toggle('notify',ready);

  if(modal!=='hunt')return;
  const items=['coins','xp','ore','stones'].filter(k=>h[k]).map(kind=>({kind,qty:h[kind]}));
  const token=items.map(r=>r.kind+r.qty).join('/');
  if(token!==lastChest){
    $('huntItems').innerHTML=items.length?rewardCards(items):hint('적을 처치하면 여기에 전리품이 쌓여요.');
    lastChest=token;
  }
  write($('huntKills'),h.kills.toLocaleString('ko-KR')+'명 처치');
  $('huntFill').style.width=Math.min(100,h.kills/huntTarget(p)*100)+'%';
  write($('huntStatus'),!huntRoom(p)?'사냥 한도 Lv.'+huntLevel(p)+' 도달 · '+nextHuntGate(p)+' 돌파 시 한도 증가':
    h.elapsed>=huntLimit?'12시간 보너스가 가득 찼어요. 금화와 강화석은 계속 쌓여요.':'접속하지 않아도 보너스 경험치는 최대 12시간 쌓여요.');
  $('takeHunt').disabled=!ready;
}
function openChest(resume=false){
  if(!battle||battle.lane||modal&&!(resume&&modal==='character')||!canCollect(accrueHunt(p)))return;
  returnToTraining=resume;
  sound('ui');showChest();
}
function leaveChest(collected){
  const resume=returnToTraining;
  returnToTraining=false;
  close();
  if(resume){
    menus.home('character');
    const job=mainJob(p);
    if(collected&&job.route==='char'&&job.count<job.goal)onboarding.request(job);
  }
}
function bonusButton(id,label){
  const left=available(p,id);
  if(!left||adSource(id)==='off')return '';
  return '<button class="go bonusAd" data-do="'+id+'">▶ 광고 · '+label+' ('+left+'회)</button>';
}
function showChest(){
  lastChest=null;
  show('hunt','전리품 보상',`<div class="huntScene"><div>기본 전장 · <strong id="huntKills"></strong></div>
    <span><i id="huntFill"></i></span></div><div id="huntItems"></div>
    <p id="huntStatus"></p><p>수령 후 적 ${nextHuntTarget(p).toLocaleString('ko-KR')}명을 처치하면 다음 상자가 열려요.</p>
    ${adSource('double')!=='off'&&available(p,'double')?'<small>2배 수령 시에도 경험치는 사냥 한도까지만 받아요.</small>':''}
    <div class="huntChoices"><button class="go green" data-do="takeHunt" id="takeHunt">모두 받기</button>
    ${bonusButton('double','2배 받기')}</div>
    <div id="huntError" role="alert" hidden>저장 공간을 확인해 주세요. 전리품은 상자에 남아 있어요.</div>`);
  $('battle').inert=$('system').inert=true;
  updateChest();$('close').focus({preventScroll:true});
}
// Keep full balances accessible even when they need a shorter HUD label.
function showBalance(el,amount){
  if(el.balance===amount)return;
  el.balance=amount;
  const exact=amount.toLocaleString('ko-KR');
  const unit=amount>=1e8?1e8:amount>=1e6?1e4:1;
  const label=unit===1?exact:Math.floor(amount/(unit/10))/10+(unit===1e8?'억':'만');
  write(el,label);
  el.setAttribute('aria-label',exact);
  el.title=exact;
}
function hud(){
  setHidden($('openMap'),!p.showMap);
  const g=battle,{stage,map,act}=g.info,s=g.status,boss=g.boss;
  write($('nickname'),skins[appearance(p).skin].face);
  write($('lvl'),'Lv.'+p.level);write($('power'),'전투력 '+s.strength);
  write($('hpText'),g.hero.hp+' / '+s.max);
  $('hp').style.width=(g.hero.hp/s.max*100)+'%';
  const need=levelXP(p),canLevel=p.xp>=need;
  $('training').style.width=Math.min(100,p.xp/need*100)+'%';
  const xpGain=$('xpGain'),recent=g.xpBurst&&g.time-g.chain<1.2;
  const cap=$('huntCap'),capped=!g.lane&&!huntRoom(p);
  setHidden(cap,!capped);
  setHidden(xpGain,capped);
  xpGain.classList.toggle('visible',!!recent);
  if(capped){
    write(cap.querySelector('b'),'Lv.'+huntLevel(p));
    write(cap.lastElementChild,nextHuntGate(p)+' 돌파 시 증가');
  }else if(recent)write(xpGain.lastElementChild,'+'+g.xpBurst.amount);
  if($('lvl').classList.contains('ready')!==canLevel){
    $('lvl').classList.toggle('ready',canLevel);
    markGrowth();
  }
  showBalance($('gold'),p.coins);
  showBalance($('stones'),p.stones);
  const day=resetPeriods(p).daily.id;
  const now=Date.now(),bonuses=$('bonuses');
  const active=[];
  for(const [key,label] of boostLabels){
    const minutes=Math.ceil(((p.activities[key]||0)-now)/60000);
    if(minutes>0)active.push(label+' '+minutes+'분');
  }
  setHidden(bonuses,!active.length);
  view.classList.toggle('boosted',!!active.length);
  if(active.length)write(bonuses,active.join('\n'));
  view.classList.toggle('fieldIncident',!!g.hunt?.event);
  const discoveries=p.encounters.found.length;
  // A running summon can unlock a manual or a gear upgrade before it stops.
  if(day!==lastDay||discoveries!==lastDiscoveries||p.draws!==lastDraws){
    lastDay=day;lastDiscoveries=discoveries;lastDraws=p.draws;
    markGrowth();
  }else if(p.kills!==lastHunt||p.level!==lastLevel){
    markQuests();
  }
  lastHunt=p.kills;lastLevel=p.level;
  const job=mainJob(p),ready=job.count>=job.goal;
  teachField(job,canLevel);
  const waiting=job.event==='level'&&!ready&&!canLevel;
  const source=waiting?levelSource(p,hasQuestXP):'';
  const xpLabel=source==='hunt'?'전리품 경험치 받기 ›':source==='tower'?'연무탑에서 경험치 얻기 ›':'임무 경험치 받기 ›';
  setHidden($('xpRoute'),!source);
  if(source)write($('xpRoute'),xpLabel);
  if(modal==='character'){
    const funds=$('goldRoute'),loot=chestGold(p);
    if(funds.dataset.source!==(loot?'hunt':'gold')){
      funds.dataset.source=loot?'hunt':'gold';
      funds.lastChild.textContent=loot?'전리품 받기 ›':'황금전 ›';
    }
    const help=$('levelSource');
    if(help){
      setHidden(help,!source);
      if(source)write(help,xpLabel);
    }
  }
  const status=ready?'완료':job.unlock?'시작 ›':job.event==='stage'?'도전 ›':job.assist?job.status||(job.event==='away'?'받기 ›':'이동 ›'):job.count+'/'+job.goal;
  const heading=job.fieldStudy?'Lv.'+(p.level+1)+' 준비':job.event==='away'?'복귀 지령':job.dailyReminder?'오늘의 강호패':job.route==='citadel'?'강호패 '+job.shortage+'개 부족':
    job.assist&&job.event==='gold'?'수련비 '+job.shortage.toLocaleString('ko-KR')+'냥 부족':job.growth?'성장 지령':job.unlock?'체험 지령':
    job.event==='xp'&&job.retry&&!ready?'지난 대련 · '+job.retry.left+'% 남음':
    job.finalBoss?(job.coach?'10-10 재도전':'10-10 준비'):
    job.earlyTower&&job.event==='level'&&job.goal<160?'10-'+(p.step%10+1)+' 재도전':
    job.towerFloor?job.towerFloor+'층 준비':
    job.fundTraining?'수련비 마련':
    job.retryGate?job.retryGate+' 재도전':
    job.coach?'돌파 준비':'지령 '+job.n;
  if(job.n!==shownJob||job.count!==shownCount||$('taskName').textContent!==job.name||
      $('taskCount').textContent!==status||$('orderNumber').textContent!==heading){
    shownJob=job.n;shownCount=job.count;
    write($('orderNumber'),heading);
    write($('taskName'),job.name);
    write($('taskCount'),status);
    $('taskPay').hidden=!ready;
    $('taskFill').parentElement.hidden=(!!job.assist&&!job.fieldStudy)||!!job.unlock||job.event==='stage';
    $('taskFill').style.width=Math.min(100,job.count/job.goal*100)+'%';
    const gold=job.assist&&job.event==='gold'?job.amount:job.gold;
    $('taskGold').hidden=!gold;
    write($('taskGold').lastElementChild,(gold||0).toLocaleString('ko-KR'));
    $('taskXP').hidden=!job.xp;
    write($('taskXP').lastElementChild,(job.xp||0).toLocaleString('ko-KR'));
    $('taskStones').parentElement.hidden=!job.stones;
    $('taskSeal').hidden=job.event!=='seal';
    if(job.event==='seal')write($('taskSeal'),job.dailyReminder?'수련 완료 시 +'+job.amount+'개':'강호패 +'+job.amount+'개');
    write($('taskStones'),job.stones.toLocaleString('ko-KR'));
    $('guide').classList.toggle('pay',ready);
    $('guide').setAttribute('aria-label',heading+' · '+job.name+' '+status+
      (gold?' 금화 '+gold:'')+(job.xp?' 경험치 '+job.xp:'')+(job.event==='seal'?' 강호패 '+job.amount+'개':job.stones?' 소환석 '+job.stones:'')+(ready?' 보상 받기':''));
  }
  const lane=g.lane,stageNum=(map+1)+'-'+stage;
  const danger=!!boss&&(boss.hp>0||!!lane?.finishing);
  roadHud(g);
  const entry=campaignGate(p);
  const wallet=$('sealWallet');
  setHidden(wallet,!entry.need||$('challenge').hidden);
  if(!wallet.hidden){
    write(wallet.firstElementChild,entry.seals+'개');
    wallet.classList.toggle('shortfall',entry.seals<entry.need);
  }
  write($('targetStage'),entry.tower<entry.goal?'연무탑 '+entry.goal+'층 필요':entry.locked?'강호패 '+(entry.need-entry.seals)+'개 부족':entry.need?stageNum+' · 강호패 '+entry.need+'개':stageNum+' · '+timeLimit+'초');
  $('chapter').classList.toggle('danger',danger);
  $('chapter').classList.toggle('hasFury',!!(danger&&boss.chief&&(!g.trial||g.relay)&&!boss.fury));
  $('chapter').classList.toggle('inFury',!!(danger&&boss.fury));
  if(!lane){updateChest();presents.tick()}
  onboarding.sync(job);
  if(g.endless)endlessHud(g,$,write);
  else{
    const tag=lane?(danger?(boss.fury?'폭주':boss.invaded?'마기 잠식':'두목전'):(lane.group+1)+'/'+lane.groups.length+' 무리'):stage===5?'중간 보스':stage===10?'두목':p.round===1&&hasGuard(p.step)?'정예':'';
    const exam=['career','rival'].includes(g.trial?.kind)?g.trial:null;
    const arena=g.arena,vault=arena?.vault;
    const task=arena?.citadel?(arena.broken>g.time?'진법 붕괴!':'철패진 수호대'):arena?.archive?(arena.open?'수호령 처치':arena.wrong>g.time?'순서가 틀렸어요':(arena.step+1)+'번 비급을 누르세요'):arena?.mine?'광맥 수호령':arena?.chase?arena.target.raider.name:'';
    const score=arena?.mine?'격파':arena?.chase?'포박':'반격';
    // Teach the two manual moves during the approach. Neither one can
    // replace the player's order or delay the next gate.
    const nearBoss=p.showHints&&lane&&!g.trial&&!danger&&g.elite&&lane.group===lane.groups.length-2;
    const optional=nearBoss&&(stage===5&&!p.activities.experienced?.finish?'무력화 때 마무리':
      stage===10&&!p.activities.experienced?.counter?'두목 필살기 파훼':'');
    write($('stage'),g.relay?'연전 '+g.trial.level+'/'+relayCount+'  ·  완벽 '+perfects(g.trial.run.marks):g.bounty?'잔당 추적 · 파훼 '+g.bounty.breaks+'회':g.travel?'강호행 · '+journeyLeg(g.trial.step)+(g.elite?'':' · '+(lane.group+1)+'무리'):exam?'대련 · '+exam.target:
      arena?g.trial.name+' '+g.trial.level+'층 · '+(vault||arena.archive||arena.citadel?'공세 '+arena.wave+'/'+lane.groups.length:score+' '+arena.counters+'회'):
      optional?stageNum+' · 선택 · '+optional:
      p.round+'회차  ·  '+stageNum+(tag?'  ·  '+tag:'')+(!lane&&p.routes.hunt!=null?' · 편성 '+(g.loadout.preset+1):''));
    write($('location'),boss?.fury?furies[boss.chief.map][0]:arena?(vault?'금고 방어':task||g.name):g.trial?g.trial.name:danger?g.name:act.name);
    const left=g.total-g.kills;
    const held=p.huntLoot.kills,target=huntTarget(p);
    const done=task?g.kills+g.mobs.reduce((n,e)=>n+1-Math.max(0,e.hp/e.max),0):0;
    $('progress').style.width=(task?done/g.total:vault?vault.hp/vault.max:danger?Math.max(0,boss.hp)/boss.max:lane?left/g.total:Math.min(1,held/target))*100+'%';
    write($('objective'),task?(arena.mine?'채굴 ':'소탕 ')+g.kills+' / '+g.total:vault?'금고 '+Math.ceil(100*vault.hp/vault.max)+'% · 처치 '+g.kills+'/'+g.total:
      arena?'고수 체력 '+Math.max(0,Math.ceil(100*boss.hp/boss.max))+'%':danger?Math.max(0,Math.ceil(100*boss.hp/boss.max))+'%':lane?'남은 적  '+left+' / '+g.total:
      canCollect(p.huntLoot)?'전리품 수령 가능':'전리품까지 '+(target-held).toLocaleString('ko-KR')+'명');
  }
  const combo=g.combo>1&&g.time-g.chain<=2.15?g.combo:0;
  const sweep=!g.hunt?.event?.wave&&g.sweep?.count>=10&&g.time-g.sweep.at<.96?g.sweep.count:0;
  const counter=$('combo'),burst=counter.lastElementChild;
  setHidden(counter,!combo);setHidden(burst,!sweep);
  const count=counter.firstElementChild;
  if(combo&&count.textContent!==String(combo)){
    write(count,String(combo));
    if(!g.reducedMotion){
      count.getAnimations?.().forEach(a=>a.cancel());
      count.animate?.([{transform:'scale(1.22)',color:'#ffffec'},{transform:'scale(1)'}],{duration:165,easing:'ease-out'});
    }
  }
  if(sweep)write(burst,sweep+'명 격파!');
  if(g.time>=announcement)write($('callout'),'');
  orderSpells();signatureHud(g);tranceHud(g);
  const pulse=g.linkPulse&&g.time-g.linkPulse.at<.5?g.linkPulse.pair:null;
  controls.forEach(({el,shade,number,id:i,pair})=>{
    if(el.hidden)return;
    el.classList.toggle('linkFire',pair===pulse);
    if(i===-2)return;
    const left=i<0?0:g.cds[i]-g.time,cool=left>0;
    const duration=i===dashId?s.dash:i<0?1:g.artDelay(i);
    el.classList.toggle('cool',cool);
    shade.style.setProperty('--s',clamp(1-left/duration,0,1)*360+'deg');
    write(number,i<0?'+':cool?(left<1?(Math.ceil(left*10)/10).toFixed(1):Math.ceil(left).toString()):'');
  });
}
function stopInput(){
  parryHud.release();
  bountyHud.release();
  keys.clear();pointer=null;$('stick').style.display='none';
  if(battle)battle.input={x:0,y:0};
}
let stopChapter;
function clearChapter(){stopChapter?.();stopChapter=null}
const framedWindows=new Set(['gifts','menu','reset','records','hunt','trialInfo','trialClear','victory','supply','offer',
  'chapterOrder','journal','pause','entry','relayQuit','endlessQuit','travelQuit']);
let gateAdvice;
function show(mode,title,body,canClose=true){
  gateAdvice?.dismiss();gateAdvice=null;
  clearChapter();
  if(mode!==modal)view.querySelector('.questPrize')?.remove();
  if(modal==='sparring')hall.stop();
  raidRequest++;
  const list=mode===modal&&content.querySelector('.activityList');
  const scroll=list?.scrollTop;
  if(!growthModes.includes(mode)){menus.reset();$('settle').hidden=true}
  if(demoTick){silenceArts();previewHD(null)}
  stopInput();modal=mode;preview=null;demoTick=null;repeatDemo=null;overlay.hidden=false;panel.dataset.pane=mode;
  setSection(mode);
  $('heading').textContent=title;$('close').hidden=!canClose;content.innerHTML=body;content.scrollTop=0;
  panel.toggleAttribute('data-framed',framedWindows.has(mode)||mode==='story'&&!!content.querySelector('.scene'));
  if(mode==='dungeons')avatar(content.querySelector('.wayfarer'),p,p.ride,0,'full',Math.PI*.5);
  if(scroll){
    const next=content.querySelector('.activityList');
    if(next?.dataset.list===list.dataset.list)next.scrollTop=scroll;
  }
}
function close(){
  gateAdvice?.dismiss();gateAdvice=null;
  clearChapter();
  view.querySelector('.questPrize')?.remove();
  if(modal==='sparring')hall.stop();
  raidRequest++;
  if(modal==='defeat'){
    if(battle?.state==='lost')battle.begin(true);
    $('battle').inert=$('system').inert=false;
  }
  if(modal==='trialClear'&&!battle?.arena)events.stopClimb();
  const fromMenu=modal==='menu'||modal==='reset'||modal==='records';
  if(modal==='hunt'){
    $('battle').inert=$('system').inert=false;
    (canCollect(p.huntLoot)?$('huntChest'):$('profile')).focus({preventScroll:true});
  }
  menus.reset();$('settle').hidden=true;
  if(menus.takeGrowth()&&battle&&!battle.lane)battle.growthAt=battle.time;
  if(demoTick){silenceArts();previewHD(null)}
  modal='';preview=null;demoTick=null;repeatDemo=null;overlay.hidden=true;lastTime=performance.now();accum=0;
  setSection('');
  if(fromMenu){
    setMenuOpen(false);
    content.replaceChildren();
    $('menu').focus({preventScroll:true});
  }
  refresh();stopInput();
}
function gearTabs(mode){
  const list=[['dress','의상'],['ride','탈것']];
  return '<div class="tabs modeTabs">'+list.map(([key,label])=>tab(key,label,key.split(':')[0]===mode)).join('')+'</div>';
}
function wardrobe(mode,retain=false){
  if(!retain)draft={look:p.look,skin:p.skin,ride:p.ride};
  const fitting={...p,...draft};
  if(mode==='dress'){
    show(mode,'소협 꾸미기',gearTabs(mode)+fittingBody+foot(fittingBar));
    preview=fittingRoom(content,fitting,(id,confirm)=>{
      if(!wearLook(fitting,id,()=>true))return false;
      draft.look=fitting.look;draft.skin=fitting.skin;
      if(confirm)command('equip');
      return true;
    },true);
    return;
  }
  const picks=steeds.map((label,i)=>'<button class="pick '+(i===draft.ride?'selected':'')+'" data-do="look:'+i+'"><canvas width="180" height="160"></canvas>'+label+'</button>').join('');
  show(mode,'소협 꾸미기',gearTabs(mode)+'<div class="dress"><div><canvas class="preview" width="440" height="398"></canvas><h3>'+appearance(fitting).name+' · '+steeds[draft.ride]+'</h3></div><div><div class="options">'+picks+'</div></div></div>'+foot(action('equip','이대로 출발','green')));
  const canvas=content.querySelector('.preview');
  preview=t=>avatar(canvas,fitting,draft.ride,t);
  content.querySelectorAll('.pick canvas').forEach((can,i)=>avatar(can,fitting,i,0,'mount'));
}
const focusLine=(label,body)=>`<div class="focusLine"><span>${label}</span><span>${body}</span></div>`;
function world(){
  const {act,map,stage}=battle.info;
  const stages=Array.from({length:10},(_,i)=>{
    const cls=i+1===stage?'now':i+1<stage?'passed':'';
    return `<span class="${cls}">${i+1}</span>`;
  }).join('');
  const upcoming=nextDungeon(p)??nextUnlock(p);
  show('world','전장 지도',`<div class="growthColumns"><div>
    <button data-do="map" class="region" aria-label="전장 지도 확대"><canvas id="regionMap" width="480" height="576"></canvas></button>
    </div><div><div class="detailCard">
    <h3>${map+1}장 · ${act.name}</h3>${focusLine(p.round+'회차',stage+'관 진행 중')}
    <div class="milestones">${stages}</div>
    ${focusLine('5관 · 중간 보스',act.mid)}${focusLine('10관 · 보스',act.boss)}
    ${p.round>=2?'<p>'+invasionClue(map)+'</p>':''}
    ${upcoming?focusLine(upcoming.requirement+' 시',upcoming.name):''}
    </div>${foot(action('dungeons','‹ 강호')+action('journal','강호록')+action('map','전체 지도','green'))}</div></div>`);
  paintMap($('regionMap'),battle,w,h,true);
}
function practice(id,variant,mode){
  return showPractice($('demonstration'),p,battle,id,variant,sound,false,mode);
}
function openMap(){
  const {act,stage,map}=battle.info;
  show('atlas',(map+1)+'-'+stage+' · '+act.name,
    '<canvas id="atlasView" width="960" height="1152" aria-label="전장 전체와 현재 화면"></canvas>'+
    '<div class="legend"><span><i class="screenKey"></i>현재 화면</span><span><i style="background:#56ffcb"></i>연우</span>'+
    '<span><i style="background:#ff514b"></i>적</span>'+(p.auto?'<span><i style="background:#ffad48"></i>목표 무리</span>':'')+'</div>'+
    foot(action('resume','전투로 돌아가기','green')));
  paintMap($('atlasView'),battle,w,h);
}
function changeAudio(channel){
  if(channel==='sound')p.sound=!p.sound;
  else{
    if(!p.sound){p.music=false;p.effects=false}
    p[channel]=!p[channel];
    p.sound=p.music||p.effects;
    if(!p.sound){p.music=true;p.effects=true}
  }
  switchAudio(p);
  if(modal==='menu'){syncMenu(save(p));sound('ui');return}
  save(p);refresh();
  if(modal==='pause')pause();
  if(demoTick){
    const button=view.querySelector('[data-do="audio:effects"]');
    if(!button)return;
    button.textContent=p.sound&&p.effects?'효과음 켬':'효과음 끔';
    button.setAttribute('aria-pressed',String(p.sound&&p.effects));
    if(p.sound&&p.effects)repeatDemo();
  }
}
function setMenuOpen(open){
  for(const el of [cover,$('battle'),$('system')])el.inert=open;
  $('menu').setAttribute('aria-expanded',String(open));
}
function menuProfile(showReset=false){
  const {map,stage,act}=stageOf(p);
  return `<div class="menuProfile"><canvas id="menuFace" width="136" height="136" aria-hidden="true"></canvas>
    <div><strong>${skins[appearance(p).skin].face} <span>Lv.${p.level}</span></strong>
    <small>${p.round}회차 · ${map+1}-${stage} ${act.name}</small></div>
    ${showReset?action('reset','진행 초기화','resetLink'):''}</div>`;
}
function syncMenu(saved=true){
  const reduced=battle?.reducedMotion??motionPreference.matches;
  const values={batterySaver:p.batterySaver,haptics:!!p.haptics,combatHaptics:!!p.combatHaptics,music:p.sound&&p.music,effects:p.sound&&p.effects,damageNumbers:p.damageNumbers,screenShake:!reduced&&p.screenShake,showHints:p.showHints,showMap:p.showMap,keepAwake:screenWake.supported&&p.keepAwake};
  for(const button of content.querySelectorAll('[role="switch"]:not([data-do="fullscreen"])')){
    const key=button.dataset.do.split(':')[1],enabled=key==='errors'?diagnostics?.enabled:values[key];
    button.disabled=(key==='screenShake'&&reduced)||(key==='keepAwake'&&!screenWake.supported);
    button.setAttribute('aria-checked',String(enabled));
    write(button.lastElementChild,button.disabled?(key==='keepAwake'?'미지원':'기기 설정으로 끔'):enabled?'켬':'끔');
  }
  $('wakeHint').hidden=!p.keepAwake||!screenWake.blocked;
  updateExpand();
  write(content.querySelector('[data-do="audio:sound"]'),p.sound?'전체 음소거':'음소거 해제');
  $('menuError').hidden=saved;
}
function menuAvatar(){
  const face=$('menuFace'),key=skins[appearance(p).skin].id;
  const draw=()=>{if(face.isConnected)avatar(face,p,p.ride,0,'face')};
  if(atlas[key])draw();
  else loadArt([key,...aspectArt]).then(draw).catch(()=>{face.hidden=true});
}
let reloading=false;
function reloadProgress(){
  reloading=true;
  menus.stopSummon();
  battle=null;
  location.reload();
}
const records=createSaveMenu({p,show,content,setMenuOpen,gameMenu,close,askReset,reload:reloadProgress});
function gameMenu(){
  if(saveData.status.blocked)return records.open();
  const option=(cmd,label,path,note='')=>`<button role="switch" data-do="${cmd}" aria-label="${label}"${note?' aria-description="'+note.replace('<br>',' ')+'"':''}>
    <svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>${note?'<div>'+label+'<small>'+note+'</small></div>':label}<span aria-hidden="true"></span></button>`;
  show('menu','게임 메뉴',menuProfile(true)+
    '<button class="manageSave" data-do="record:open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6"/></svg>저장 관리 <small>백업 · 기기 이전</small> ›</button>'+
    '<div class="menuOptions">'+
    option('audio:music','배경음악','<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="18" cy="15.5" rx="3" ry="2.5"/>')+
    option('audio:effects','효과음','<path d="M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m3-9q6 6 0 12"/>')+
    option('display:damageNumbers','피해량 표시','<path d="M2 14l5-5-2-6 7 4 6-5-1 7 5 3-6 2-1 7-4-6-6 5 2-6Z"/>','적에게 준 피해 약 '+damageScale.toLocaleString('ko-KR')+'배')+
    option('display:screenShake','흔들림·굴절','<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 8l-1 4 1 4m18-8 1 4-1 4m-10 1h2"/>')+
    option('display:showMap','전장 미니맵','<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>')+
    option('display:showHints','지령 안내','<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/>')+
    (diagnostics?option('reporting:errors','오류 자동 전송','<path d="M12 3 2 21h20ZM12 9v5m0 3v.2"/>','오류 위치와 게임 버전,<br>전장·무공 정보를 보내요'):'')+
    (canExpand?option('fullscreen','전체 화면','<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>'):'')+
    (navigator.vibrate?option('display:haptics','버튼 진동','<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M4 7v10m16-10v10M1 9v6m22-6v6"/>'):'')+
    (navigator.vibrate?option('display:combatHaptics','전투 진동','<path d="m14 2-9 12h6l-1 8 9-12h-6z"/>','치명타 · 조합 타격 · 환경 반격 · 보스 격파'):'')+
    option('display:batterySaver','자동 사냥 절전','<rect x="2" y="6" width="18" height="12" rx="3"/><path d="M22 10v4M12 8l-4 5h6l-4 4"/>','1분간 입력 없으면 30fps<br>터치하면 원래 속도로')+
    option('display:keepAwake','자동 사냥 중 화면 유지','<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>')+
    '</div><p id="fullscreenHint" class="hint" role="status"'+(canExpand||installed||!touchScreen?' hidden':'')+
    '>전체 화면을 지원하지 않는 브라우저에서는 홈 화면에 추가한 뒤 앱으로 열어 보세요.</p>'+
    '<p id="wakeHint" class="hint" role="status" hidden>화면 유지를 사용할 수 없었어요. 절전 모드와 브라우저 권한을 확인해 주세요.</p>'+
    '<p id="menuError" class="menuError" role="alert" hidden>설정을 저장하지 못했어요. 저장 공간을 확인해 주세요.</p>'+
    foot(action('audio:sound','')+action('resume',battle?'계속하기':'확인','green')));
  menuAvatar();
  syncMenu();setMenuOpen(true);
  $('close').focus({preventScroll:true});
}
function askReset(){
  const damaged=saveData.status.blocked==='damaged';
  if(modal!=='menu'&&!(modal==='records'&&damaged))return;
  show('reset','진행을 초기화할까요?',(damaged?'':menuProfile())+
    '<p class="resetCopy">이 브라우저에 저장된 레벨과 전장 진행도, 무공, 장비, 재화, 지령과 임무 기록이 모두 사라져요.</p>'+
    (damaged?'':'<p class="resetCopy">소리와 화면 설정은 유지돼요.</p>')+
    '<p class="menuError" id="resetWarning" role="alert">자동 백업과 교체 직전 기록도 삭제돼요. 따로 저장해 둔 파일이 있어야 복원할 수 있어요.</p>'+
    foot(action('cancelReset','취소','green')+action('confirmReset','초기화','confirmReset')));
  if(!damaged)menuAvatar();
  content.querySelector('[data-do="cancelReset"]').focus({preventScroll:true});
}
function confirmReset(){
  if(modal!=='reset')return;
  if(!resetProgress(p)){
    write($('resetWarning'),'저장할 수 없어 초기화하지 않았어요. 저장 공간을 확인해 주세요.');
    return;
  }
  reloadProgress();
}
function dismiss(){
  if(modal==='records')return records.back();
  if(modal==='hunt')return leaveChest(false);
  if(modal==='dungeons'&&content.querySelector('.townShade'))return events.dungeons();
  if(modal==='gifts')return presents.dismiss();
  if(modal==='reset')gameMenu();
  else if(modal==='trialInfo'||modal==='offer')events.backToList();
  else if(modal==='book'&&['place','choose'].includes(panel.dataset.page))menus.previous();
  else close();
}
function pause(){
  const location=battle.relay?'십대고수 연전 · '+battle.trial.level+'전 '+battle.name:battle.endless?battle.trial.name+' · '+battle.endless.wave+'차 공세 · '+battle.kills+'명 처치':battle.bounty?'마교 잔당 추적전 · '+battle.trial.name:battle.travel?'강호행 · '+journeyLeg(battle.trial.step)+' · '+battle.trial.name:
    p.round+'회차 · '+(battle.info.map+1)+'-'+battle.info.stage+' '+battle.info.act.name+' · 누적 '+p.kills+'명';
  const chapterChief=battle.relay||battle.lane&&!battle.trial&&battle.info.stage===10;
  show('pause','잠시 쉬어가기','<div class="info">'+location+'</div>'+
    foot(action('audio:music','배경음악 '+(p.sound&&p.music?'켬':'끔'),p.sound&&p.music?'green':'secondary')+
      action('audio:effects','효과음 '+(p.sound&&p.effects?'켬':'끔'),p.sound&&p.effects?'green':'secondary'))+
    hint('전장을 드래그해 이동해요. 자동 모드에선 손을 떼면 다시 적을 찾아가요.<br>수동 모드에서는 기본 공격만 자동으로 나가요.')+
    (chapterChief?hint('폭주 · 두목 체력이 '+Math.round(furyThreshold*100)+'%가 되면 전장이 변해요. 변신 중에는 시간이 멈춰요.<br>환경 반격 · 폭주 후 첫 완벽 회피 때 발동해요. 게이지가 금빛일 때 경공을 누르세요.<br>'+reversals[battle.info.map].hint+' → '+reversals[battle.info.map].name+' · '+reversals[battle.info.map].effect):'')+
    (battle.relay?hint('파훼 · '+patterns[battle.info.map].name+'<br>'+patterns[battle.info.map].hint+'. 파훼에 성공하면 두목 체력 12%에서 2초간 마무리 기회가 생겨요. 마무리를 직접 누르면 완벽 격파!<br>남은 체력으로 다음 상대와 싸워요. 완벽 격파마다 최대 체력의 15%를 회복하고 이번 연전 공격력이 8%씩 올라요.'):
    battle.lane&&!battle.trial&&battle.elite?hint((battle.info.stage===10?'필살기 파훼 · '+patterns[battle.info.map].name+'<br>'+patterns[battle.info.map].hint+'. 첫 필살기를 끊으면 무력화 게이지가 '+Math.round(100*bonus)+'% 차요. 파훼 중에는 전투 시간이 멈춰요. 파훼에 성공한 뒤 마무리 일격으로 두목을 쓰러뜨리면 완벽 격파가 돼요.<br><br>':'')+'완벽 회피 · '+counters[p.path||0].name+'<br>공격 범위 안에서 게이지가 금빛이 될 때 경공을 누르세요. 자동 전투 중에도 직접 눌러야 해요.<br>마지막 '+windowSeconds+'초에 피하면 반격으로 보스 최대 체력의 '+Math.round(counterRatio*100)+'%를 깎고, '+opening+'초 동안 보스가 받는 피해가 '+exposurePercent+'% 늘어요.<br><br>무력화 · '+finishers[p.path||0].name+'<br>보스에게 피해를 주면 무력화가 쌓이고 완벽 회피로 '+Math.round(perfectBonus*100)+'%가 더 차요. 가득 차면 '+breakSeconds+'초간 보스 아래에 마무리 버튼이 나타나요. 누르면 보스 최대 체력의 '+Math.round(finishRatio*100)+'%만큼 피해를 줘요.'):
    battle.endless?arenaHint(battle.endless):battle.bounty?hint(remnants[battle.bounty.id].tip+'<br>약점을 공략하면 3.2초간 2.4배 피해를 줘요.'):battle.travel?hint('이번 여정에만 적용되는 효과예요.<br>'+evolvedBooks(battle.trial.picks).map(q=>'✦ '+q.name+' · '+q.text+'<br>').join('')+battle.trial.picks.map(i=>scrolls[i].name+' · '+scrolls[i].text).join('<br>')):
    hint('현재 사냥 한도는 Lv.'+huntLevel(p)+'예요. 모아 둔 경험치와 전리품 경험치도 포함해요. '+nextHuntGate(p)+' 돌파 시 한도가 올라요.<br>임무와 연무탑에서는 한도를 넘어 경험치를 얻을 수 있어요.')+
    hint('적을 잡으면 경험치가 바로 쌓여요. 캐릭터에서 직접 레벨업을 눌러요.<br>기본 전장 전리품은 적 '+huntTarget(p).toLocaleString('ko-KR')+'명을 처치하면 열려요.')+
    hint('도전하기를 눌러 30초 안에 모든 적을 잡으면 다음 관이 열려요.'))+
    hint('PC는 방향키 또는 WASD로 이동하고, 1~8로 무공, 스페이스로 경공을 써요.'+
      (battle.bounty?'<br>약점 공략은 버튼이 하나면 E, 세 개면 왼쪽부터 J, K, L이에요.':''))+
    foot(action('journal','강호록')+action('title','첫 화면')+action('resume','계속하기','green')));
}
let journalSource='pause';
function journal(){
  if(modal==='world'||modal==='pause')journalSource=modal;
  const max=p.won?9:Math.floor(p.step/10);
  show('journal','강호록 · '+p.round+'회차',hint('도달한 전장의 이야기를 다시 읽을 수 있어요.')+
    '<div class="path">'+acts.map((a,i)=>'<button data-do="read:'+i+'" '+(i>max?'disabled':'')+' class="'+(i===max?'active':'')+'">'+(i+1)+'장 · '+a.name+'<br>'+(p.round>=2?invasions[i][0]:a.title)+'</button>').join('')+'</div>'+foot(action(journalSource,'돌아가기')));
}
function read(i){
  const a=acts[i],before=p.won||i<Math.floor(p.step/10);
  const actions=foot(action('journal','목록')+action('replayChapter:'+i,'장면 다시 보기','green'));
  if(p.round>=2)return show('journal',invasionTitle+' · '+a.name,
    hint(a.boss+'의 '+invasionClue(i))+hint(invasionPrize(i))+
    hint('철갑은 초반 피해를 줄이고, 질풍은 빠르게 돌진해요. 혈독의 공격은 범위가 넓어요.')+actions);
  show('journal',a.name+' · '+a.title,[a.start,...(before||p.step%10>=5?[a.clue]:[]),...(before?[a.end]:[])].map(s=>'<p class="hint">'+s+'</p>').join('')+actions);
}
let storyCountdown=0;
function scene(title,who,message,button,fn,extra='',loot=null,automatic=false){
  storyCountdown=automatic?4:0;
  afterScene=fn;
  show('story',title,'<div class="scene"><canvas width="300" height="300"></canvas><div><strong>'+who+'</strong><p>'+message+'</p></div></div>'+
    (loot?hint(extra)+rewardCards(loot):notice(extra))+foot((automatic?action('pauseChain','연속 도전 중지'):'')+action('advance',button+(automatic?' · 4초':''),'green')),false);
  const can=content.querySelector('canvas');
  if(who==='소하 사저'||who==='마교주 단천악'){
    cell(can.getContext('2d'),'cast',who==='소하 사저'?0:3,0,148,278,260);
  }else if(who==='연우'||who==='강호록')avatar(can,p,p.ride,0,'skin');
  else{
    const e=battle.boss;
    cell(can.getContext('2d'),e?.sheet||'foes',e?.type??3,0,142,270,238);
  }
}
function invasionClue(map){
  const marks=cursesFor(p,map);
  return invasions[map][0]+' · '+invasions[map][1]+(marks.length?' 마기 속성은 '+marks.join(' · ')+'.':'');
}
function invasionPrize(map){
  const artifact=p.round===2&&talismans.find(v=>v.gate===110+10*map);
  return '5관과 10관을 깨면 각성석을 얻어요.'+(artifact?' 10관에서 법보 '+artifact.name+'도 얻어요.':'');
}
function chapterScene(map,automatic,nextScene,replay=false){
  const act=acts[map];
  const revenge=p.round>=2;
  const intro=map===0?'마교의 검은 불씨가 꺼진 줄 알았는데, 쓰러진 두목들이 다시 일어났다. ':act.name+'에 검은 안개가 내렸다. ';
  const title=revenge?invasionTitle+' · '+(map+1)+'장':'제'+(map+1)+'장 · '+act.title;
  const text=revenge?intro+act.boss+'의 '+invasionClue(map):act.start;
  storyCountdown=automatic?7:0;
  afterScene=nextScene;
  show('story',title,'<div class="chapterFilm'+(revenge?' invasion':'')+'">'+
    '<canvas aria-hidden="true"></canvas><div class="chapterMark"><small>제 '+(map+1)+' 장</small>'+
    '<strong>'+act.name+'</strong><span>'+(revenge?invasions[map][0]:act.title)+'</span></div>'+
    '<div class="chapterCue"><p>'+text+'</p>'+(revenge?'<small>'+invasionPrize(map)+'</small>':'')+
    foot((automatic?action('pauseChain','연속 도전 중지'):'')+
      action('advance',replay?'강호록으로':act.name+' 입장'+(automatic?' · 7초':''),'green'))+'</div></div>',false);
  stopChapter=chapterFilm(content.querySelector('canvas'),p,map,motionPreference.matches,sound);
  content.querySelector('[data-do="advance"]').focus({preventScroll:true});
}
function introduce(automatic=false,present){
  const {act,map,stage}=battle.info;
  if(stage===1&&!p.read.includes(map)){
    chapterScene(map,automatic,()=>{
      p.read.push(map);save(p);
      if(automatic&&p.continuous)challenge(true);
      else{close();present?.()}
    });
  }else if(automatic&&p.continuous)challenge(true);
  else{close();if(present)present();else say(act.name+' · '+stage+'관',1)}
}
function ending(){
  const revenge=p.round>=2;
  scene((revenge?invasionTitle:'마교 토벌')+' · '+p.round+'회차 완결','소하 사저',
    revenge?'마교주의 손바닥에서 마지막 불씨가 사라졌다. 절벽 아래로 날아간 재가 두 줄기 붉은 뱀이 되어 산등성이 너머로 흩어졌다. “연우야, 다음엔 놈들이 어떤 재주를 섞어 올지 모르겠구나.”':'산 아래서 웃음소리가 들렸다. 내공을 되찾은 아이들이 날린 연 열 개가 절벽 위로 올라왔다. 둘은 연줄을 타고 집으로 돌아갔다. “만두는 또 식었겠네.” “사저 몫은 따로 쪄 뒀어요.”',
    (p.round+1)+'회차 도전',()=>{
      p.step=0;p.round++;p.won=false;p.read=[];seedInvasion(p);save(p);
      crossGate(()=>{battle.begin(true);introduce()});
    },revenge?'다음 회차에는 두목마다 마기 속성 '+Math.min(3,p.round)+'개가 무작위로 붙어요. 재도전해도 속성은 유지돼요.':
      '성장과 장비를 그대로 이어가요. 2회차부터 마교 잔당을 추적하고, 관문을 깨며 새 도전을 하나씩 열어요.');
}
const gateButton=$('passage'),gateCanvas=gateButton.querySelector('canvas');
let passage=null;
const note=setupFeedback(()=>{
  if(!battle||passage||modal&&!growthModes.includes(modal))return;
  stopInput();
  const {map,stage,act}=battle.info;
  const place=battle.relay?'십대고수 연전 '+battle.trial.level+'전':battle.endless?'무한 연무대 '+battle.endless.wave+'차':battle.bounty?'잔당 추적 · '+battle.trial.name:battle.travel?'강호행 '+journeyLeg(battle.trial.step)+' · '+battle.trial.name:battle.trial?battle.trial.name+' '+battle.trial.level+'층':
    (map+1)+'-'+stage+' '+act.name+(battle.lane?' 도전':' 사냥');
  return p.round+'회차 · '+place+' · Lv.'+p.level+(modal?' · '+$('heading').textContent:'');
});
function crossGate(arrive,fast=false){
  if(passage)return;
  const info=stageOf(p),reduced=motionPreference.matches;
  const sheets=[info.act.map,foeSheet(info.map),foeArt(info.map)];
  const floor=heavyFloor(battle.loadout,info.map);
  if(floor)sheets.push(floor);
  if(info.stage===1||sheets.some(key=>!atlas[key]))loadArt(sheets).then(()=>{
    // Only keep the current battlefield decoded on memory-constrained phones.
    releaseOtherMaps(stageOf(p).map);
  }).catch(()=>say('전장 그림을 불러오지 못해 기본 모습으로 진행해요.'));
  close();
  // An unread chapter has a full-screen arrival of its own.
  if(info.stage===1&&!p.read.includes(info.map)){arrive();return}
  passage={info,arrive,reduced,start:performance.now(),duration:reduced?490:info.stage===1?1900:fast?1020:1480};
  $('battle').inert=$('system').inert=true;
  gateButton.hidden=false;
  gateButton.setAttribute('aria-label',info.act.name+' '+info.stage+'관으로 이동 중 · 건너뛰기');
  gateButton.focus({preventScroll:true});
  sound('passage');advancePassage(passage.start);
}
function advancePassage(now,skip=false){
  const trip=passage,u=skip?1:clamp((now-trip.start)/trip.duration,0,1);
  if(u>=.62&&!trip.chime&&!skip){sound('gate');trip.chime=true}
  if(u>=.85&&trip.arrive){
    const arrive=trip.arrive;trip.arrive=null;
    arrive();
    fieldLayout(false);paint(canvas,p.showMap?$('map'):null,battle,w,h);
  }
  if(u>=1){
    gateButton.hidden=true;passage=null;
    $('battle').inert=$('system').inert=false;
    lastTime=now;accum=0;
    return;
  }
  if(gateCanvas.width!==canvas.width||gateCanvas.height!==fieldHeight){
    gateCanvas.width=canvas.width;gateCanvas.height=fieldHeight;
  }
  gateButton.style.opacity=Math.min(1,u*11,(1-u)*7);
  drawPassage(gateCanvas,p,trip.info,u,trip.reduced,laneScenery);
}
gateButton.onclick=()=>{if(passage)advancePassage(performance.now(),true)};
function challenge(viaGate=false,retry=null){
  if(!battle||p.won)return;
  resetPeriods(p);
  if(campaignGate(p).locked){
    if(viaGate)battle.begin(true);
    return events.command('entry');
  }
  if(!p.challengeTaught&&mainJob(p).event==='stage'){p.challengeTaught=true;save(p)}
  announcement=0;
  const {stage,map}=stageOf(p);
  if(stage===10){
    const next=(map+1)%acts.length;
    loadArt([acts[next].map,foeSheet(next),foeArt(next),map%2?'armory-fist':'armory-blade']).catch(()=>{});
  }
  if(stage===10)loadChief(map,true).then(prepareSpirits).catch(()=>say('두목 그림을 불러오지 못해 기본 모습으로 진행해요.'));
  if(stage===5)loadArt(map===7?[keeperStance(map),'gate-beasts']:[keeperStance(map)]).catch(()=>{});
  battle.begin(true,true,null,viaGate?.84:undefined,retry);close();
}
function returnField(message){
  announcement=0;
  battle.begin(true);close();
  if(message)say(message,2.55);
}
function settleDuel(run,reason,elapsed){
  if(run.fortune==='hermit')fortunesUI.result(reason,elapsed);
  else album.result(run,reason,elapsed);
}
function arenaHint({rule,cost}){
  return hint((rule.name?rule.name+' · '+rule.rule+'<br>':'')+
    `폭풍진을 제외한 공격으로 ${cost}명 처치 시 폭풍진 발동<br>폭주 · ${rule.chain||rageCost}연참 시 ${rule.rage||rageSpan}초간 재사용 시간 −70%<br>초월 · 정예 제압 시 ${rule.ascend||ascendSpan}초간 무공에 검기 추가`);
}
let endlessTab='normal',boardWeek;
function endlessBoard(run=null,tab=endlessTab,message=''){
  if(!accessible(p,'endless'))return;
  const mode=run?'endlessScore':'endless',season=seasonFor(p);
  endlessTab=run?(run.weekly?'weekly':'normal'):tab;
  boardWeek=run?.week??season.week;
  const weekly=endlessTab==='weekly';
  const play=action('endlessStart',run?'다시 도전':weekly?'주간 도전':'도전','green');
  show(mode,run?(weekly?'주간 연무 기록':'연무 기록'):'무한 연무대',scoreCard(p,run,endlessTab,season,message)+
    foot(action('dungeons','‹ 강호','secondary')+(endlessTab==='titles'?action('arenaTab:normal','일반전으로','green'):play)));
  const stand=content.querySelector('canvas'),map=stageOf(p).map;
  const extra=invadingRegion(map);
  loadArt([foeSheet(extra),foeArt(extra)]).catch(()=>{}); // Built-in foes cover a cold or unavailable atlas.
  let animation=0,frame=-1;
  demoTick=dt=>{
    animation+=dt;
    if(frame===Math.floor(animation*20))return;
    frame=Math.floor(animation*20);
    drawStand(stand,p,map,animation);
  };
  demoTick(0);
  if(battle.reducedMotion)demoTick=null;
  if(run)tactics.attach();
}
function recordSurvival(){
  if(!battle.reason)battle.reason='기록 종료';
  rememberBattle(battle,false);
  return finishEndless(battle);
}
function endSurvival(){
  const score=recordSurvival();
  save(p);returnField();
  if(score.record)sound('up');
  endlessBoard(score);
}
const relayBoard=relayMenu({p,content,show,save,say,refresh});
function releaseChief(map,next){
  releaseArt(furySheets(map));
  const keep=next==null?[heavyFloor(p,stageOf(p).map)]:sceneSheets(next);
  releaseArt(sceneSheets(map).filter(key=>!keep.includes(key)));
  if(map!==stageOf(p).map)releaseArt([chiefStance(map)]);
}
let retryRelay;
async function enterRelay(run){
  const d=relayFight(p,run);
  if(!d)return;
  show('relayWait',d.level+'전 · '+d.name,hint('전장을 준비하고 있어요.')+
    foot(action('relay:quit','연전 중단','secondary')),false);
  const request=++raidRequest;
  try{
    await loadChief(d.map,true);
    if(request!==raidRequest)return;
    prepareSpirits();
  }catch{
    if(request!==raidRequest)return;
    retryRelay=()=>enterRelay(run);
    show('relayRetry','전장 준비 실패',hint('그림을 불러오지 못했어요. 체력과 격파 기록은 그대로예요.')+
      foot(action('relay:quit','연전 중단','secondary')+action('relay:retry','다시 불러오기','green')),false);
    return;
  }
  retryRelay=null;
  announcement=0;battle.begin(true,true,d,1.65);close();
  // Warm the next opponent, but don't keep two complete arenas decoded.
  // The next backdrop loads at the boundary, off the combat clock.
  const next=d.map+1;
  if(next<relayCount)Promise.all([loadChief(next),loadArt(furyActorSheets(next))]).then(()=>{
    if(battle?.trial!==d&&battle?.trial?.map!==next)releaseChief(next,battle?.lane?battle.info.map:null);
  }).catch(()=>{});

}
function leaveRelay(){
  const map=battle.info.map;
  returnField();
  releaseChief(map);
  if(map+1<relayCount)releaseChief(map+1);
}
function settleRelay(){
  const result=relayOutcome(battle);
  if(!result.won)recordExperience(p,'relay');
  const update=result.won?recordRelay(p,result,save):null;
  if(result.won&&!update){
    retryRelay=settleRelay;
    show('relayRetry','기록 저장 실패',hint('기기 저장 공간을 확인한 후 다시 저장해 주세요.')+
      foot(action('relay:quit','저장 없이 종료','secondary')+action('relay:retry','다시 저장','green')),false);
    return;
  }
  if(result.won&&!result.complete){
    releaseChief(battle.info.map,battle.info.map+1);
    enterRelay({...result,report:battle.lastReport});
    return;
  }
  if(!result.won){save(p);sound('defeat')}
  leaveRelay();
  relayBoard.open(result,update);
  tactics.attach();
}
function relayCommand(op){
  if(!relayOpen(p))return;
  if(op==='home'&&modal==='dungeons')return relayBoard.open();
  if(op==='quit'&&['relayWait','relayRetry','relayQuit'].includes(modal)){
    retryRelay=null;
    if(battle.relay)leaveRelay();
    return relayBoard.open();
  }
  if(op==='retry'&&modal==='relayRetry')return retryRelay?.();
  if(modal!=='relay')return;
  if(op==='play')return enterRelay();
  relayBoard.command(op);
}
function bountyResult(won){
  const run=battle.trial,s=battle.bounty,b=battle.boss;
  const detail={elapsed:battle.elapsed(),reason:battle.reason,breaks:s.breaks,attempts:s.attempts,
    hp:Math.max(0,Math.ceil(b.hp*100/b.max))};
  returnField();
  releaseChief(run.map);
  if(won==null)return bounties.home(run.id);
  if(!won)recordExperience(p,'hunt');
  if(!won||run.week!==journeyWeek())save(p);
  bounties.result(run,won,detail);
  tactics.attach();
}
function journeyResult(won){
  const run=battle.trial,life=battle.hero.hp/battle.status.max;
  const elapsed=battle.elapsed(),reason=battle.reason;
  returnField();
  if(run.map!==stageOf(p).map){
    if(run.encounter==='raid'&&run.map!==stageOf(p).map)releaseArt([foeSheet(run.map),foeArt(run.map)]);
    if(run.encounter==='chief')releaseArt([chiefStance(run.map)]);
  }
  journey.finish(run,won,life,reason,elapsed);
  if(reason!=='여정 포기')tactics.attach();
}
function next(){
  rememberBattle(battle,true);
  if(battle.relay)return settleRelay();
  if(battle.bounty)return bountyResult(true);
  if(battle.travel)return journeyResult(true);
  if(battle.trial){
    const run=battle.trial,arena=battle.arena;
    const elapsed=(battle.lane.span-remaining(battle)).toFixed(1);
    returnField();
    if(run.kind==='rival')settleDuel(run,'',elapsed);
    else if(run.kind==='career')menus.examResult(run,'',elapsed);
    else events.result(run,arena,elapsed);
    tactics.attach();
    return;
  }
  const {map,act,stage}=battle.info;
  const cut=battle.lane.defeat;
  const price=campaignGate(p).need;
  const loot=reward(p,cut?.drop),time=(battle.lane.span-remaining(battle)).toFixed(1);
  const spent=price?' · 강호패 −'+price+'개':'';
  const clearedNow=map*10+stage;
  const ally=p.round===1?friends.findIndex(([, ,gate])=>gate===clearedNow):-1;
  const firstFinish=battle.lane.usedFinish&&!p.activities.experienced?.finish;
  const firstCounter=battle.lane.counteredBoss&&!p.activities.experienced?.counter;
  if(firstFinish)recordExperience(p,'finish');
  if(firstCounter)recordExperience(p,'counter');
  const rank=highestRank(p)+1,exam=exams[rank-1];
  const unlocks=[
    p.showHints&&firstCounter&&'첫 파훼 성공 · 무력화 게이지가 올랐어요',
    p.showHints&&firstFinish&&'첫 마무리 성공 · 두목 체력 최대 '+Math.round(finishRatio*100)+'% 피해',
    unlockMessage(p.round,clearedNow,p),
    p.round===1&&clearedNow===20&&'강호패 +10개 · 3장부터 승리할 때 2개씩 써요. 매일 접속하거나 강호 → 철패진에서 모으세요.',
    p.round===1&&ranks[p.rank+1]===clearedNow&&'캐릭터 → 돌파 · '+titles[p.rank+1]+' 개방',
    p.round===1&&exam?.[1]===clearedNow&&'캐릭터 → 전직 · '+(rank===1?'첫 전직':rank+'단 승급')+
      (p.level>=exam[0]?' 시험 개방':' 시험은 Lv.'+exam[0]+'부터')
  ].filter(Boolean).join('<br>');
  battle.state='settled';
  if(p.step===99)p.won=true;else p.step++;
  resetPeriods(p);
  queueUnlock(p,clearedNow);
  save(p);
  debuts.acquired(loot);
  const proceed=present=>{
    if(p.won){ending();return}
    crossGate(()=>{
      if(stage===10){battle.begin(true);introduce(p.continuous,present);return}
      if(p.continuous)challenge(true);
      else{returnField();present?.()}
    },p.continuous);
  };
  const order=resultOrder(p);
  if(stage%5===0){
    const who=stage===5?'연우':map===5?'소하 사저':map===9?'마교주 단천악':act.boss;
    const amulet=loot.find(v=>v.kind==='talisman');
    const clearedText=amulet?talismans[amulet.id-1].name+' 획득! '+(p.talisman===amulet.id?'첫 법보를 장착했어요. ':'')+'장비 → 법보에서 바꿀 수 있어요.':
      stage===5?'검은 불씨 하나가 보랏빛 각성석으로 굳었다. Lv.5에 각성한 무공을 각성석 3개로 진각성할 수 있어요.':
        act.boss+'의 '+invasions[map][0]+'이 무너지고 '+act.name+'을 뒤덮었던 마기가 걷혔다.';
    scene((map+1)+'-'+stage+' · '+battle.name+(cut?.perfect?' 완벽 격파':' 격파'),p.round>=2?'연우':who,p.round>=2?clearedText:stage===5?act.clue:act.end,
      p.won?'마지막 이야기':'계속하기',proceed,time+'초'+spent+' · 획득 보상'+(unlocks?'<br>'+unlocks:''),loot,p.continuous&&!p.won);
  }else if(p.continuous){
    proceed();
  }
  else{
    show('victory',(map+1)+'-'+stage+' 관문 돌파',
      `<div class="honorStage gateWin">
        <canvas aria-hidden="true"></canvas>
        <div class="gateStats"><span>${act.name}</span>
          <div class="finishTime">${time}<small>초</small></div>
          <b>${battle.kills}명 처치${spent}</b></div>
      </div><div class="lootTitle">획득 보상</div>`+rewardCards(loot)+(unlocks?hint(unlocks):'')+
      (order&&p.showHints?'<div class="foot otherGate">'+action('challenge','다음 관 도전 ›')+'</div>':
        foot(action('field','기본 전장')+action('challenge','다음 관 도전',order?'':'green'))),false);
    playReveal(content.querySelector('.gateWin'),'gate',p);
  }
  if(modal==='victory'||modal==='story'){
    if(ally>0){
      const name=friends[ally][0];
      content.querySelector('.foot').insertAdjacentHTML('beforebegin',`<div class="partnerJoin">
        <canvas width="160" height="160"></canvas>
        <div><b>${name} 합류!</b><span>${partners[ally].art} · ${friends[ally][1]}</span>
        <small>장비 → 동료에서 변경</small></div>${action('joinAlly:'+ally,'동행하기','green')}</div>`);
      partnerPortrait(content.querySelector('.partnerJoin canvas'),ally);
    }
    if(order){
      const footer=content.querySelector('.foot');
      if(modal==='story'&&p.showHints&&p.round===1)footer.classList.add('otherGate');
      footer.insertAdjacentHTML('beforebegin',orderButton(order));
    }
    tactics.attach();
  }
}
function lost(){
  if(battle.endless)return endSurvival();
  rememberBattle(battle,false);
  if(battle.relay)return settleRelay();
  if(battle.bounty)return bountyResult(false);
  if(battle.travel)return journeyResult(false);
  const {trial,boss,reason}=battle;
  if(trial?.kind==='citadel')p.activities.failedFormation=trial.level;
  // The defeat sheet offers optional routes. A loss never changes the order.
  save(p);
  if(trial?.kind==='rival'){
    const message=reason+' · 상대 체력 '+Math.ceil(100*boss.hp/boss.max)+'% 남음';
    returnField();settleDuel(trial,message);tactics.attach();return;
  }
  if(trial?.kind==='career'){
    const message=reason+' · '+trial.target+' 체력 '+Math.ceil(boss.hp/boss.max*100)+'% 남음';
    returnField();menus.examResult(trial,message,0,boss.hp/boss.max);tactics.attach();return;
  }
  const report=lossReport(battle);
  events.stopClimb();silenceArts();
  if(trial)returnField();
  sound('defeat');showLoss(report);
}
function showLoss(report){
  const preset=p.battleLog[0]?.phases.at(-1).preset??p.preset;
  const review=report.kind==='gate'&&bossDiagnosis(battle);
  const choices=lossChoices({...p,preset},report,p.preset).filter(([route])=>!review||!route.startsWith('manual:'));
  show('defeat',report.heading,defeatBody(report,appearance(p).skin,choices));
  if(review){
    const host=document.createElement('section');
    host.className='bossAdvice';host.setAttribute('aria-live','polite');
    content.querySelector('.lossReport').after(host);
    gateAdvice=showAdvice(host,p,review);
  }
  tactics.attach();
  if(report.kind==='gate'&&!battle.lane.revived){
    content.querySelector('.lossActions').insertAdjacentHTML('afterbegin',bonusButton('revive','부활 +10초'));
  }
  $('battle').inert=$('system').inert=true;
  $('close').focus({preventScroll:true});
}
// Stream the visitors while the first field is already playable.
let nextPulse=0;
const turnPulse=[[14,43,26],[10,30,10,30,19],[56,43,18],[16,35,16],[19,23,39],[28,52,41],[11,35,12],[12,22,46],[19,39,30],[32,38,68]];
function battleCue(name,id,arg){
  if(modal)return;
  sound(name,id,arg);
  if(!p.combatHaptics||!navigator.vibrate||document.hidden)return;
  if(name==='reversal'||name==='turn'){
    nextPulse=performance.now()+300;
    navigator.vibrate(name==='turn'?9:turnPulse[id]);
    return;
  }
  const finish=name==='bossDown'||name==='rareLoot';
  if(!finish&&name!=='critical'&&name!=='linkHit')return;
  const now=performance.now();
  if(!finish&&now<nextPulse)return;
  nextPulse=now+(finish?620:300);
  navigator.vibrate(finish?[32,46,60]:name==='critical'?12:23);
}
function loadFieldArt(g,retry=true){
  g.preparingFieldArt=true;
  loadArt(['field-army','field-guests','raid-waves']).then(()=>{g.preparingFieldArt=false}).catch(()=>{
    if(retry&&battle===g)setTimeout(()=>{if(battle===g)loadFieldArt(g,false)},6000);
  });
}
function start(){
  returnToField(p);save(p);
  sound('ui');cover.hidden=true;$('battle').hidden=false;$('pause').hidden=false;
  // Hunting can continue behind a manual. Only the visible demonstration
  // contributes skill sounds while its page is open.
  trimAfter=performance.now()+5000;
  battle=new Battle(p,say,battleCue,false,null,{live:true});
  battle.reserveTitle=debuts.windup;
  battle.onRelease=action=>{
    diagnostics?.released(battle,action);
    debuts.release(action);
  };
  updateExpand();
  battle.reducedMotion=motionPreference.matches;
  battle.prepareRare=async key=>{
    releaseArt(Object.keys(atlas).filter(k=>k.startsWith('rare-')&&k!==key));
    await loadArt([key]);
    if(!battle)releaseArt([key]);
  };
  loadFieldArt(battle);
  // Let the first hunt start before surfacing login rewards. Nothing is claimed here.
  if(introductory(p))introduce();
  else presents.welcome(()=>{if(p.won)ending();else introduce()});
}
function goHome(){
  debuts.clear();
  menus.stopSummon();
  if(battle?.endless)recordSurvival();
  save(p);switchAudio({...p,sound:false});battle=null;close();cover.hidden=false;$('battle').hidden=true;$('pause').hidden=true;updateExpand();
  drawn=lastStage=null;shownSecret=undefined;
  clearTerrain();trimCourt();trimEncounterEffects(false);
  trimHuntAssets(null,-1,[]);releaseHD();
}
function command(key){
  if(modal==='gifts'&&key.startsWith('gift:'))return presents.command(key);
  const [op,value]=key.split(':'),i=Number(value);
  if(op==='record')return records.command(value,Number(key.split(':')[2]));
  if(op==='claimDetail')return claimMenuOrder(i,true);
  if(op==='audio'){changeAudio(value);return}
  if(op!=='claim'&&op!=='claimAll')sound('ui');
  switch(op){
    case 'double':{
      if(modal!=='hunt'||!canCollect(p.huntLoot))return;
      events.watch('double',{
        pay:next=>collectHunt(next,Date.now(),true),
        back:message=>{showChest();$('huntError').hidden=false;write($('huntError'),message)},
        success:()=>{
          $('battle').inert=$('system').inert=false;
          leaveChest(true);say('전리품 2배 수령 · 사냥 경험치 한도 적용',2);
        }
      });break;
    }
    case 'revive':{
      if(modal!=='defeat'||!battle.lane||battle.trial||battle.lane.revived||battle.state!=='lost')return;
      const report=lossReport(battle);
      events.watch('revive',{
        back:message=>{showLoss(report);say(message,2)},
        success:()=>{
          reviveGate(battle);$('battle').inert=$('system').inert=false;
          close();say('부활 · 무적 2초 · 제한 시간 +10초',2);
        }
      });break;
    }
    case 'takeHunt':{
      if(modal!=='hunt')return;
      const loot=collectHunt(p);
      if(loot===false){$('huntError').hidden=false;return}
      if(!loot)return;
      leaveChest(true);sound('up');
      say('전리품 수령 · 금화 +'+loot.coins+(loot.xp?' · 추가 경험치 +'+loot.xp:'')+
        (loot.ore?' · 강화석 +'+loot.ore:'')+(loot.stones?' · 소환석 +'+loot.stones:''),2);
      break;
    }
    case 'display':p[value]=!p[value];syncMenu(save(p));if((value==='showMap'||value==='showHints')&&battle){hud();markGrowth()}break;
    case 'reporting':
      if(modal==='menu'&&diagnostics&&!diagnostics.setEnabled(!diagnostics.enabled)){
        write($('menuError'),'이 창에만 적용했어요. 기기에 설정을 저장할 수 없어요.');
        $('menuError').hidden=false;
      }
      break;
    case 'fullscreen':void toggleFullscreen();break;
    case 'reset':askReset();break;
    case 'cancelReset':gameMenu();break;
    case 'confirmReset':confirmReset();break;
    case 'toLevel':menus.home('character');break;
    case 'pauseChain':{
      storyCountdown=0;p.continuous=false;save(p);hud();
      content.querySelector('[data-do="pauseChain"]').remove();
      content.querySelector('[data-do="advance"]').textContent='계속하기';
      break;
    }
    case 'advance':{storyCountdown=0;const cb=afterScene;afterScene=null;cb?.();break}
    case 'resume':close();break;
    case 'returnArt':{
      if(modal==='trialClear'&&i===p.activities.manual&&p.owned[i])menus.direct(i);
      return;
    }
    case 'resumeTraining':{
      if(modal!=='trialClear'&&modal!=='dungeons')return;
      const job=resumeTraining(p,value);
      if(!job||job.n!==Number(key.split(':')[2]))return;
      close();menus.home('character');onboarding.request(job);
      break;
    }
    case 'prepare':{
      if(modal!=='defeat')return;
      const route=key.slice('prepare:'.length);
      close();
      if(route==='coach'){
        const order=mainJob(p);
        if((order.coach||order.practice||order.dailyReminder)&&order.count<order.goal){
          onboarding.request(order);
          followGuide();
        }
        return;
      }
      if(route.startsWith('manual:'))menus.direct(Number(route.split(':')[1]));
      else if(route.startsWith('duel:')){menus.home('book');menus.command(route.replace('duel:','place:'))}
      else if(route.startsWith('drill:'))menus.home('character',route);
      else if(route.startsWith('temper:')){menus.home('gear');menus.command('forge:'+route.split(':')[1])}
      else if(route==='rank'){menus.home('character');menus.command('char:2')}
      else followGuide(route);
      break;
    }
    case 'levelSource':{
      const job=mainJob(p);
      if(modal!=='character'||job.event!=='level'||job.count>=job.goal)return;
      const source=levelSource(p,readyXPQuest(p));
      if(!source)return;
      if(source==='hunt')return openChest(true);
      close();
      onboarding.request(job);
      followGuide();
      break;
    }
    case 'claimOrder':{
      const event=key.split(':')[2];
      if(passage||resultOrder(p,event)?.n!==i)return;
      if((modal==='trialClear'&&event!=='stage')||(modal==='dungeons'&&event==='gold')){
        events.claimMain(present=>{close();present()});
      }else if(event==='stage'&&(modal==='victory'||modal==='story')&&battle?.state==='settled'){
        // Save on tap. Show the payout after the gate transition and any chapter intro.
        events.claimMain(present=>{
          const advance=afterScene;afterScene=null;
          if(modal==='story')advance(present);
          else crossGate(()=>{returnField();present()});
        });
      }
      break;
    }
    case 'joinAlly':{
      const button=content.querySelector('.partnerJoin button');
      if(button?.dataset.do!==key||button.disabled||!choosePartner(p,i))return;
      button.textContent='동행 중';button.disabled=true;
      loadPartner(i);save(p);refresh();sound('up');
      break;
    }
    case 'field':if(modal==='victory')crossGate(()=>returnField());else if(modal==='defeat')close();else returnField();break;
    case 'retryArts':{
      if(modal!=='defeat'||battle.state!=='lost'||battle.trial)return;
      const retry=gateAdvice?.take();
      if(retry)challenge(false,retry);
      else showLoss(lossReport(battle));
      break;
    }
    case 'challenge':if(modal==='victory')crossGate(()=>challenge(true));else challenge();break;
    case 'title':goHome();break;
    case 'pause':pause();break;
    case 'fortune':
      if(value==='friend'&&hasFortune(p,'spirit'))menus.home('gear','spirit');
      else if(value==='library'&&hasFortune(p,'cave'))menus.home('book');
      else if(value==='form'&&hasFortune(p,'hermit')&&p.rivalWins)album.encounter(p.signature??0,'pursuit');
      else fortunesUI.command(value);
      break;
    case 'relay':relayCommand(value);break;
    case 'endless':if(modal==='dungeons')endlessBoard(null,'normal');break;
    case 'arenaTab':
      if((modal==='endless'||modal==='endlessScore')&&validTab(value))endlessBoard(null,value);
      break;
    case 'arenaGift':{
      if(modal!=='endless'||endlessTab!=='weekly')return;
      const amount=claimPrize(p,boardWeek,i,save);
      const msg=amount?'소환석 +'+amount.toLocaleString('ko-KR')+' 획득':
        boardWeek!==weekAt()?'새로운 주간 도전이 시작됐어요.':'받을 수 없어요. 잠시 후 다시 시도해 주세요.';
      if(amount){sound('up');refresh()}
      endlessBoard(null,'weekly',msg);
      break;
    }
    case 'honor':
      if(modal==='endless'&&endlessTab==='titles'&&wearHonor(p,i,save)){
        refresh();endlessBoard();
      }
      break;
    case 'endlessStart':
      if(accessible(p,'endless')&&(modal==='endless'||modal==='endlessScore')&&endlessTab!=='titles'){
        const trial=endlessTab==='weekly'?weeklyTrial():endlessTrial;
        if(trial.week!=null&&trial.week!==boardWeek)return endlessBoard(null,'weekly','새로운 주간 도전이 시작됐어요.');
        announcement=0;battle.begin(true,true,trial,1.1);close();
      }
      break;
    case 'endlessStop':
      if(modal==='endlessQuit'&&battle.endless)endSurvival();
      break;
    case 'bounty':if(modal==='bounty'||modal==='dungeons')bounties.command(key);break;
    case 'journey':if(modal==='journey'||modal==='dungeons')journey.command(value);break;
    case 'journeyEnd':if(modal==='travelQuit'&&battle.travel){
      battle.reason='여정 포기';journeyResult(false);
    }break;
    case 'rivals':album.open(value===undefined?undefined:i);break;
    case 'encounter':album.encounter(i);break;
    case 'tryForm':album.tryForm(value);break;
    case 'keepForm':album.keepForm();break;
    case 'signatures':album.signatures(value===undefined?undefined:i);break;
    case 'equipSignature':album.equip(value==='off'?null:i);break;
    case 'backToBook':menus.home('book');break;
    case 'moveRival':album.move(i);break;
    case 'fightRival':album.fight(i);break;
    case 'world':world();break;
    case 'shop':menus.home('shop');break;
    case 'tour':return tourCommand(value,key.split(':')[2]);
    case 'dungeons':
      if(modal==='defeat')close();
      events.command(key);break;
    case 'sealTrain':menus.home('character');break;
    case 'sealHunt':close();break;
    case 'citadel':case 'sealClaim':case 'entry':case 'jobs':case 'supply':case 'claim':case 'claimAll':case 'trial':case 'sweep':
    case 'archive':case 'archiveFight':case 'archiveSweep':
    case 'offer':case 'extraKey':case 'watch':case 'adMute':case 'skip':case 'climb':case 'trialInfo':events.command(key);break;
    case 'map':openMap();break;
    case 'journal':journal();break;
    case 'read':read(i);break;
    case 'replayChapter':
      if(modal==='journal'&&acts[i]&&(p.won||i<=Math.floor(p.step/10)))chapterScene(i,false,()=>read(i),true);
      break;
    case 'dress':case 'ride':wardrobe(op,!!modal&&['dress','ride'].includes(modal));break;
    case 'look':
      if(modal!=='ride'||!steeds[i])return;
      draft.ride=i;
      wardrobe(modal,true);break;
    case 'equip':
      if(!save({...p,...draft})){
        content.querySelector('.foot button:last-child').textContent='저장 실패 · 다시 시도';return;
      }
      Object.assign(p,draft);close();
      if(!battle)enter();else{loadForms(appearance(p).skin);say('꾸미기 적용 완료',1)}
      break;
  }
}
$('start').onclick=()=>enter();$('fitting').onclick=()=>enter(true);
for(const [id,page] of [['summonLevel','rates'],['summonSettings','drawOptions']]){
  $(id).onclick=()=>{
    if(!battle||modal||battle.lane)return;
    sound('ui');menus.home('shop',page);
  };
}
const boostLabels=[['training','경험치 ×5'],['fortune','금화 ×2']];
$('adRewards').insertAdjacentHTML('afterbegin',adIcon);
$('adRewards').onclick=()=>{
  if(battle&&!modal&&!battle.lane)command('supply');
};
$('sealWallet').onclick=()=>{
  if(battle&&!modal&&!battle.lane)command('entry:wallet');
};
$('shop').onclick=()=>{
  if(!battle||modal||battle.lane)return;
  if(menus.stopSummon()){sound('ui');say('자동 소환 중지');return}
  const job=guidedJob();
  if(job?.event==='draw'&&(job.retryGate||job.fundTraining))return menus.home('shop','order');
  command('shop');
};
function guidedJob(){
  if(!onboarding.guided)return;
  const job=mainJob(p);
  if(onboarding.guided===job.n&&job.count<job.goal)return job;
}
function openOrderMenu(job){
  // These comparison sheets only exist for a specific order.
  const special=['pairGear','towerWeapon','bossSet','bossPair'].includes(job.route);
  menus.home(orderSections[job.event],special?job.route:'');
}
$('nav').onclick=e=>{
  const key=e.target.closest('button')?.dataset.pane;
  if(!key||!battle||(modal&&!sectionOf[modal]))return;
  if(key===sectionOf[modal])close();
  else if(growthModes.includes(key)){
    sound('ui');
    const job=guidedJob();
    if(job&&orderSections[job.event]===key)openOrderMenu(job);
    else menus.home(key);
  }
  else command(key==='world'?'dungeons':key);
};
content.onclick=e=>{
  const el=e.target.closest('button');
  if(el?.dataset.menu)menus.command(el.dataset.menu);
  else if(el?.dataset.do)command(el.dataset.do);
};
$('close').onclick=dismiss;
$('goldRoute').onclick=()=>chestGold(p)?openChest(true):command('dungeons:gold');
$('settle').onclick=()=>claimMenuOrder(Number($('settle').dataset.order));
function claimMenuOrder(n,detail=false){
  const job=mainJob(p);
  const dialog=view.querySelector('.itemVeil');
  if(job.n!==n||!inlineClaim(p,job,modal))return;
  if(detail?!detailClaim(p,job,modal,dialog?.dataset.detail):!!dialog)return;
  events.claimMain(present=>{
    const next=mainJob(p);
    // Finish the opening lesson on the field, even if both orders use the same menu.
    if(!introductory(p)&&orderSections[next.event]===modal&&next.count<next.goal){
      onboarding.request(next);
      openOrderMenu(next);
    }
    else close();
    present();
  });
}
overlay.onclick=e=>{if(e.target===overlay&&!$('close').hidden)dismiss()};
$('profile').onclick=()=>menus.home('profile');
$('pause').onclick=pause;
$('openMap').onclick=openMap;
$('huntChest').onclick=()=>openChest();
$('gifts').onclick=()=>{if(battle&&!modal&&!battle.lane)presents.home()};
let shownJob=0,shownCount=-1,guideLock=0,lastHunt=-1,lastDay=-1,lastLevel=-1,lastDiscoveries=-1,lastDraws=-1;
$('guide').onclick=()=>{
  if(!battle||modal||battle.lane||performance.now()<guideLock)return;
  if(events.claimMain()){
    guideLock=performance.now()+450;
    return;
  }
  const job=mainJob(p);
  if(job.unlock)return explainUnlock(job.unlock);
  if(!onboarding.request(job,true))followGuide();
};
function explainUnlock(key){
  if(!p.activities.chapterOrders?.some(t=>t.key===key))return;
  const step=experienceStep(p,key);
  if(step==='wait'||step==='done')return showTours();
  show('chapterOrder',milestoneFor(key)?'성장 지령':'체험 지령',tourDetails(p,key));
}
function showTours(){
  show('chapterOrder','이어갈 체험',tourList(p)+foot(action('dungeons','강호로 돌아가기','secondary')));
}
function tourCommand(op,key){
  if(op==='list'&&modal==='dungeons')return showTours();
  if(modal!=='chapterOrder')return;
  if(op==='open')return explainUnlock(key);
  if(!['later','go'].includes(op)||!content.querySelector('[data-do="tour:'+op+':'+key+'"]'))return;
  const step=experienceStep(p,key);
  if(step==='wait'||step==='done')return showTours();
  if(!setTour(p,key,op==='go',save))return say('저장 공간을 확인해 주세요.');
  refresh();
  if(op==='later'){
    close();say('강호 → 체험 지령에서 이어갈 수 있어요.');
    return;
  }
  if(key==='reports'||key==='setup'){close();return tactics.openLesson(key)}
  if(key==='preview')return menus.direct(previewArt(p));
  if(key==='awakening'&&step==='learn')return menus.direct(awakeningLesson(p));
  if(key==='forms')return hall.open(null,close,'forms');
  if(key==='mount'||key==='duet')return menus.home('gear',key);
  if(step==='equip')return album.signatures(0);
  if(key==='rivals'||key==='second')return album.open();
  if(key==='fortunes'||key==='reunion')return fortunesUI.scene(nextFortune(p));
  if(key==='awakening'&&step==='archive')return events.command('archive:'+artGrade(26)+':26');
  if(key==='awakening'||key==='temper')return menus.direct(26);
  const milestone=milestoneFor(key);
  if(milestone){
    menus.home('character');
    const job=mainJob(p);
    if(job.unlock===key)onboarding.request(job);
    return menus.command(milestone.kind==='realm'?'char:2':'char:3:'+examPath(p,milestone.rank));
  }
  if(key==='hunt')return bounties.home();
  if(key==='craft')return menus.home('gear','craft');
  if(key==='mirror'){menus.home('gear');return menus.command('talismans')}
  if(key==='endless')return endlessBoard(null,'weekly');
  if(key==='relay')return relayBoard.open();
  journey.home(journeyModes.indexOf(key));
}
function followGuide(route){
  const job=mainJob(p),mission=!route;
  if(route==='questXP'||(mission&&(job.event==='level'||job.fieldStudy)&&p.xp<levelXP(p))){
    if(mission&&levelSource(p,false)==='hunt')return openChest(true);
    const tab=readyXPQuest(p);
    if(tab)return events.jobs(tab);
    if(!mission)return events.jobs('daily');
    if(levelSource(p,false)==='tower')return events.dungeons('','xp');
    if(huntRoom(p)){
      return say((p.auto?'자동 사냥 중':'자동 사냥을 켜 보세요')+' · 경험치 '+(levelXP(p)-p.xp).toLocaleString('ko-KR')+' 더 필요해요',2);
    }
    if(p.huntLoot.xp&&!canCollect(p.huntLoot))return say('전리품까지 '+(huntTarget(p)-p.huntLoot.kills)+'명 더 처치하세요',2);
    if(p.gifts?.away?.xp)return presents.command('gift:open:away');
  }
  route??=job.route;
  if(route==='entry')return events.command('entry');
  if(route==='citadel')return events.dungeons('','citadel');
  if(route==='away')return presents.away();
  if(route==='dungeons')return events.dungeons('',job.event);
  if(route?.startsWith('dungeons:'))return events.command(route);
  if(route==='daily')return events.jobs('daily');
  if(route==='jobs')return events.jobs();
  if(route==='shop')return menus.home('shop',mission&&(job.retryGate||job.fundTraining)?'order':'');
  if(route==='char'){
    if(mission&&job.slot!=null&&p.coins<fee(p,job.slot)&&chestGold(p))return openChest(true);
    return menus.home('character');
  }
  if(route==='companion'||route==='pairGear')return menus.home('gear',route);
  if(route==='fusion'){menus.home('gear');return menus.command('merge')}
  if(route==='archiveBook')return events.command('archive:0:'+job.art);
  if(route==='reroll'||route==='protect'){menus.home('character');return menus.command('char:2')}
  if(route==='bossTest')return hall.open(null,null,true);
  if(route==='bossSet'||route==='bossPair')return menus.home(route==='bossSet'?'gear':'book',route);
  if(route==='towerWeapon')return menus.home('gear','towerWeapon');
  if(route==='gear')return menus.home('gear');
  if(route==='realm'){menus.home('character');menus.command('char:2');return}
  if(route==='career'){menus.home('character');menus.command('char:3');return}
  if(route==='artLevel'){
    if(job.towerSwap&&job.preset!==p.preset)return menus.home('book');
    return menus.direct(job.art);
  }
  if(route==='pair'){
    menus.home('book');
    menus.command('links:'+pairs.findIndex(q=>q.id===job.art));
    return;
  }
  if(route==='loadout')return menus.home('book');
  if(route==='points'){menus.home('character');menus.command('char:1');return}
  if(route==='arts')return menus.direct((mission?nextLesson(p,true):undefined)??nextLesson(p));
  if(route==='book')return menus.direct(rankedArts(p).find(id=>requirements(p,id).ready));
  if(route==='forge'||route==='armor'){
    const index=route==='armor'?1:forgeTarget(p,mission?job:null);
    menus.home('gear');menus.command('forge:'+index);return;
  }
  if(route==='stage')return challenge();
  close();say('적 '+(job.goal-job.count)+'명 더 처치');
}
$('challenge').onclick=()=>{if(!modal){sound('ui');challenge()}};
function tapArena(){
  if(modal||!battle||!arenaAction(battle))return;
  timingKick(view,battle);
  hud();
}
// The meter and button are one timing target. Commit on contact, not release.
for(const el of [$('arenaSkill'),$('timingRail')])
  el.onpointerdown=e=>{if(e.isPrimary&&e.button===0)tapArena()};
$('arenaSkill').onclick=e=>{if(!e.detail)tapArena()};
$('leaveLane').onclick=()=>{
  if(modal)return;
  if(battle.endless){
    show('endlessQuit','여기서 기록을 남길까요?',hint('현재 '+battle.endless.wave+'차 공세 · '+battle.kills.toLocaleString('ko-KR')+'명 처치')+
      foot(action('endlessStop','기록 종료','secondary')+action('resume','계속 싸우기','green')));
    return;
  }
  if(battle.relay){
    if(battle.state!=='fight')return;
    show('relayQuit','연전을 중단할까요?',hint('지금까지 격파한 기록은 남아요. 다음 도전은 1전부터 시작해요.')+
      foot(action('relay:quit','중단','secondary')+action('resume','계속 싸우기','green')));
    return;
  }
  if(battle.bounty)return bountyResult(null);
  if(battle.travel){
    show('travelQuit','여정을 포기할까요?',hint('비급과 엽전이 사라지고 1구간부터 다시 시작해요.<br>오늘 완주 보상 횟수는 줄지 않아요.')+
      foot(action('journeyEnd','여정 포기','secondary')+action('resume','전투 계속','green')));return;
  }
  const run=battle.trial;save(p);
  if(battle.arena)events.stopClimb();
  if(run?.kind==='rival'){returnField();settleDuel(run,'비무 중단')}
  else if(run?.kind==='career'){returnField();menus.examResult(run,'시험 중단')}
  else returnField('도전을 중단했어요');
};
$('chain').onclick=()=>{
  if(modal)return;
  p.continuous=!p.continuous;save(p);hud();
  say(p.continuous?'보스 격파 후에도 다음 관 자동 도전':'돌파 후 결과를 확인해요');
};
$('auto').onclick=()=>{p.auto=!p.auto;syncScreenWake();save(p);refresh();say(p.auto?'자동 전투':'수동 전투 · 드래그로 이동')};
$('menu').onclick=()=>{if(!modal){sound('ui');gameMenu()}};
$('expand').onclick=toggleFullscreen;
view.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.pointerType!=='touch'||!e.target.closest('button:enabled'))return;
  if(p.haptics&&navigator.vibrate)navigator.vibrate(9);
},{capture:true,passive:true});
canvas.addEventListener('pointerdown',e=>{
  if(!battle||modal||pointer||battle.lane?.parry||battle.lane?.defeat||battle.lane?.fury)return;
  if(battle.arena?.archive||battle.hunt?.event?.rare){
    const rect=canvas.getBoundingClientRect(),box=viewRect(battle,w,h);
    const touch=battle.arena?.archive?touchBook:touchRare;
    if(touch(battle,box.x+(e.clientX-rect.left)*box.vw/rect.width,box.y+(e.clientY-rect.top)*box.vh/rect.height)){
      hud();return;
    }
  }
  canvas.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  const box=$('battle').getBoundingClientRect();
  Object.assign($('stick').style,{display:'block',left:(e.clientX-box.left)/scale+'px',top:(e.clientY-box.top)/scale+'px'});
});
canvas.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id||!battle)return;
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y,len=Math.hypot(x,y);
  battle.input=len<5?{x:0,y:0}:{x:x/len,y:y/len};
  const factor=Math.min(1/scale,37/(len||1));
  $('stick').firstChild.style.transform='translate('+x*factor+'px,'+y*factor+'px)';
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
  if(e.pointerId===pointer?.id)stopInput();
});
function steer(){
  if(!battle)return;
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  battle.input={x:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),y:down('KeyS','ArrowDown')-down('KeyW','ArrowUp')};
}
window.addEventListener('keydown',e=>{
  if(tactics.visible){if(e.code==='Escape'){e.preventDefault();tactics.dismiss()}return}
  if(note.open||e.target===$('feedback')&&['Enter','Space'].includes(e.code))return;
  if(passage){
    if(['Enter','Space','Escape'].includes(e.code)){
      e.preventDefault();if(!e.repeat)advancePassage(performance.now(),true);
    }
    return;
  }
  if(modal==='prologue'){
    if(e.code==='Escape')$('prologue').querySelector('button').click();
    return;
  }
  if(!modal&&battle?.lane?.defeat&&battle.state==='clear'){
    if(['Escape','Space','Enter'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat)skipDefeat(battle);
    }
    return;
  }
  if(e.repeat||!$('loading').hidden)return;
  if(e.code==='Escape'){if(modal){if(!$('close').hidden){if(growthModes.includes(modal))menus.previous();else dismiss()}}else if(battle)pause();return}
  if(modal){if(modal==='story'&&e.code==='Enter'){e.preventDefault();command('advance')}return}
  if(e.target.matches?.('#menu,#huntCap,#guideDismiss,#sealWallet,#adRewards')&&(e.code==='Enter'||e.code==='Space'))return;
  if(!battle){
    if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();enter()}
    return;
  }
  if(parryHud.keydown(e))return;
  if(/^(Key[WASD]|Arrow)/.test(e.code)){e.preventDefault();keys.add(e.code);steer()}
  if(e.code==='Space'){e.preventDefault();battle.request(dashId)}
  if(battle.bounty)bountyHud.keydown(e);
  if(e.code==='KeyE'&&!e.repeat&&battle.arena)$('arenaSkill').click();
  if(e.code==='KeyR'&&!e.repeat)trance.click();
  if(e.code==='KeyF')$('auto').click();
  if(e.key==='9'&&!e.repeat)secret.click();
  if(/^[1-8]$/.test(e.key))trigger(Number(e.key)-1);
});
window.addEventListener('keyup',e=>{parryHud.release(e.code,false);bountyHud.release(e.code);if(keys.delete(e.code))steer()});
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',()=>{
  if(reloading)return;
  syncScreenWake();
  lastTime=performance.now();accum=0;stopInput();
  if(document.hidden){if(battle)accrueHunt(p);save(p)}
  else if(battle&&!battle.lane&&!modal){
    const at=p.huntLoot.at;
    returnToField(p);save(p);
    if(at&&Date.now()-at>=60000&&!introductory(p))presents.welcome(close);
  }
});
window.addEventListener('pagehide',()=>{menus.stopSummon();screenWake.set(false);if(!reloading)save(p)});
window.addEventListener('storage',()=>saveData.check());
window.addEventListener('pageshow',()=>saveData.check());
window.addEventListener('pageshow',syncScreenWake);
let trimAfter=0;
function tidyField(now){
  // Allow brief menu visits, delayed missiles and chapter preloads to finish.
  if(!battle.hunt||battle.lane||modal||battle.state!=='fight'){
    trimAfter=now+5000;
    return;
  }
  if(now<trimAfter||battle.hunt.event||battle.trance?.active)return;
  trimAfter=now+10000;
  const active=deck(battle.loadout).slice(0,openSlots(battle.loadout));
  trimHuntAssets(battle,appearance(p).skin,active.filter(id=>id!=null&&hasTranscendence(battle.loadout,id)));
  trimTerrain(now);
  trimCourt();
  trimEncounterEffects(p.signature!=null||!!battle.signatureCast);
}
function loop(now){
  debuts.tick(now);
  if(note.open||tactics.visible){lastTime=now;requestAnimationFrame(loop);return}
  if(passage){advancePassage(now);requestAnimationFrame(loop);return}
  // Allow a slow field frame to catch up without changing the fixed tick or
  // advancing the game through a suspended tab. Trials keep their real deadline.
  const dt=Math.min(battle?.lane&&!battle.endless?battle.lane.span+5:.2,Math.max(0,(now-lastTime)/1000));lastTime=now;
  const eligible=!!battle?.hunt&&p.auto&&p.batterySaver&&!document.hidden&&!modal&&!onboarding.busy&&
    !pointer&&!keys.size&&battle.state==='fight'&&!battle.lane;
  const saving=pacer.saving;
  const present=pacer.due(now,eligible,!!(battle?.hunt?.event||battle?.trance?.active||layoutDirty));
  if(saving!==pacer.saving)$('auto').classList.toggle('saving',pacer.saving);
  if(!document.hidden&&present){paintFlames(now,battle?.reducedMotion);paintIcons(now,battle?.reducedMotion)}
  if(demoTick&&!document.hidden)demoTick(dt);
  if(modal==='sparring'&&!document.hidden)hall.tick(dt);
  if(preview)preview(now/1000);
  if(battle&&!document.hidden){
    if(modal==='story'&&storyCountdown>0){
      const before=Math.ceil(storyCountdown);
      storyCountdown-=Math.min(dt,.2);
      if(storyCountdown<=0){command('advance');requestAnimationFrame(loop);return}
      if(Math.ceil(storyCountdown)!==before){
        const button=content.querySelector('[data-do="advance"]');
        button.textContent=button.textContent.replace(/\d+초$/,Math.ceil(storyCountdown)+'초');
      }
    }
    menus.tickSummon(dt,!modal&&!battle.lane&&!onboarding.busy&&!debuts.treasure);
    if(modal==='trialClear')events.tickClear(dt);
    if(modal==='entry'||modal==='supply')events.tickPass(dt);
    if(modal==='gifts')presents.tick();
    if(modal==='hunt'&&now-hudAt>200){updateChest();hudAt=now}
    tidyField(now);
    const live=combatLive(),browsing=live&&!!modal;
    const nextTier=sampleField(!modal&&!layoutDirty&&!pacer.saving?dt:0);
    if(nextTier!==tier){tier=nextTier;sizeField()}
    let advanced=false;
    if(live){
      accum+=dt;
      advanced=accum>=1/120;
      battle.browsing=browsing||onboarding.busy;
      while(accum>=1/120){battle.tick(1/120);accum-=1/120}
      if(battle.state==='won')next();
      if(battle.state==='lost')lost();
      if(now-savedAt>15000){save(p);savedAt=now}
    }
    // Enable the level button before the guide checks the XP earned this tick.
    if(browsing)menus.sync(now/1000);
    // A high-refresh display can fire more callbacks than there are game ticks.
    // A skipped presentation never skips simulation ticks, saves or rewards.
    // Render the opening frame even if a raid began during this very tick.
    const updateField=pacer.saving?present||battle.hunt?.event||battle.trance?.active:
      advanced&&menuFrame(now,browsing&&!battle.lane);
    if(updateField||layoutDirty||battle!==drawn||battle.info!==lastStage){
      battle.renderTier=tier;
      battle.resting=pacer.saving;
      const refreshMap=layoutDirty||now-mapAt>=1000/15||lastStage!==battle.info;
      if(layoutDirty)fieldLayout(browsing);
      paint(canvas,p.showMap&&refreshMap?$('map'):null,battle,w,h);
      if(refreshMap)mapAt=now;
      drawn=battle;lastStage=battle.info;
      if(battle.arena)meterHud(battle);
      if(now-hudAt>(pacer.saving?98:44)||!live){hud();hudAt=now}
      else if(battle.bounty&&advanced)bountyHud.draw(battle);
      else if(advanced&&battle.lane&&(!battle.trial||battle.relay))dodgeHud(battle);
    }
  }
  requestAnimationFrame(loop);
}
let drawn,lastStage,mapAt=-100,hudAt=-100,savedAt=0;
function updateStart(){
  write($('start').querySelector('span'),p.won?'결말 보기':p.kills||p.step?'강호 이어하기':'게임 시작');
}
function progress(label,value){
  const pct=Math.floor(value);
  write($('loadStatus'),label);
  write($('loadPct'),pct+'%');
  $('loadTrack').setAttribute('aria-valuenow',String(pct));
  $('loadFill').style.width=pct+'%';
}
const nextFrame=()=>new Promise(requestAnimationFrame);
async function enter(fitting=false){
  if(saveData.status.blocked)return records.open();
  const loading=$('loading'),error=$('loadError');
  if(battle||modal||(!loading.hidden&&error.hidden))return;
  // Fullscreen and audio both need the original tap, before any network wait.
  warmGrowth();
  if(!fitting){
    if(touchScreen&&!triedImmersive&&!installed&&!expanded())void toggleFullscreen();
    lockPortrait();
    scoreFor(null);switchAudio(p);
  }
  const current=appearance(p),skin=skins[current.skin].id,forms=formSheets(current.skin);
  const list=fitting?[...skins.map(s=>s.id),'mounts',...aspectArt]:ready?forms:[skin,...battleArt.filter(sharedArt),...forms,'passgate','arena-arts','expedition-items'];
  const replay=new URLSearchParams(location.search).has('intro');
  const opening=replay||(!p.introSeen&&!p.read.includes(0)&&!p.step&&!p.kills&&!motionPreference.matches);
  if(!fitting&&replay)list.push(foeSheet(0));
  if(!fitting&&opening)prepareOpening();
  if(!fitting)list.push(stageOf(p).act.map,foeSheet(stageOf(p).map),foeArt(stageOf(p).map),'defeat',tranceSheet(p.path));
  if(!ready||list.some(key=>!atlas[key])){
    const label=fitting?'의상 준비 중':'전장 준비 중';
    loading.hidden=false;error.hidden=true;cover.classList.add('busy');
    $('system').hidden=$('welcome').inert=true;
    $('loadTrack').hidden=$('loadStatus').parentElement.hidden=false;
    progress(label,0);
    let frame,pose=-1;
    const ctx=$('traveller').getContext('2d');
    const run=t=>{
      const step=motionPreference.matches?0:[1,2,3,2][Math.floor(t/100)%4];
      if(atlas[skin]&&step!==pose){
        ctx.clearRect(0,0,180,136);cell(ctx,skin,0,step,90,132,123);pose=step;
      }
      frame=requestAnimationFrame(run);
    };
    frame=requestAnimationFrame(run);
    try{
      const effects=!fitting&&!ready;
      // Decode alongside the base artwork. Optional HD files must never
      // hold up a slow connection or keep a player out of combat.
      const hunt={...p,preset:presetFor(p,'hunt')},initial=deck(hunt).slice(0,openSlots(p));
      debuts.prepare(hunt,activePairs(hunt));
      const hdReady=!fitting&&Promise.all([
        ...p.transcended.filter(id=>hasTranscendence(p,id)&&initial.includes(id)).map(id=>prepareAscent(id)),
        equipHD(initial,p.transcended,activePairs(hunt)),
        encounterHD(null,{p,info:stageOf(p)})
      ]);
      await loadArt(list,(done,total)=>progress(label,(effects?70:99)*done/total));
      if(effects){
        progress('무공 준비 중',70);
        await nextFrame();
        await prepareEffects((done,total)=>progress('무공 준비 중',70+29*done/total));
        cell($('guideFace').getContext('2d'),'cast',0,0,82,215,211);
        await Promise.race([hdReady,new Promise(resolve=>setTimeout(resolve,800))]);
        ready=true;refresh();
      }
      progress('준비 완료',100);
      await nextFrame();
      const bar=$('loadFill').getAnimations?.()||[];
      await Promise.allSettled(bar.filter(a=>a.transitionProperty==='width').map(a=>a.finished));
    }catch(err){
      diagnostics?.capture('loading',err);
      if(!fitting)switchAudio({...p,sound:false});
      $('loadTrack').hidden=$('loadStatus').parentElement.hidden=true;
      error.hidden=false;
      $('retryLoad').onclick=()=>enter(fitting);
      $('retryLoad').focus({preventScroll:true});
      console.error(err);return;
    }finally{cancelAnimationFrame(frame)}
    loading.hidden=true;cover.classList.remove('busy');
    $('system').hidden=$('welcome').inert=false;
  }
  if(fitting)return wardrobe('dress');
  if(opening){
    modal='prologue';$('system').inert=cover.inert=true;
    prologue(view,p,sound,()=>{
      modal='';$('system').inert=cover.inert=false;
      if(p.step||p.read.includes(0))releaseArt(['chronicle-0']);
      p.introSeen=true;save(p);start();
    });
  }else start();
}
updateStart();$('start').disabled=false;$('fitting').disabled=false;
function storageIncident(reason){
  if(reason&&reason!=='changed')diagnostics?.capture('storage',null,{reason});
}
storageIncident(saveData.status.blocked||saveData.status.notice);
saveData.onProblem(reason=>{
  storageIncident(reason);
  queueMicrotask(()=>{if(!reloading)records.open()});
});
saveData.onWarning(({failed,degraded})=>{
  if(failed||degraded)storageIncident(failed?'write':'mirror');
  const warning=$('saveWarning');
  warning.hidden=!failed&&!degraded;
  if(!warning.hidden)write(warning,(failed?'저장 실패':'자동 백업 실패')+' · 메뉴에서 파일로 저장해 주세요');
});
records.startup();
requestAnimationFrame(loop);
