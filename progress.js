import {optionFee,optionLevel,optionGrade,optionTables} from './option-rules.js';
import {createSaveStore} from './save-data.js';
export {optionFee,optionLevel,optionGrade,optionTables};
import {learned,matchingGear,canCombine,protectedOption} from './field-lessons.js';
import {autoLook,restoreLook} from './attire.js';
import {talismans,ownsTalisman,seedInvasion} from './invasion.js';
import {readBest,seasonFor} from './endless-season.js';
import {gearArts,setOwned,relics,isRelic,firstRelic} from './gear-arts.js';
import {accessible,restoreRoutes,queueGrowth} from './chapter-unlocks.js';
import {worldAlert} from './village.js';
import {introductory} from './guidance.js';
import {passCost} from './gate-passes.js';
import {readRelay,relayOpen} from './relay.js';
import {readBounty} from './bounty.js';
import {readJourney} from './journey.js';
import {bossPlan} from './boss-loadout.js';
import {towerWeapon,towerWeaponChange} from './tower-loadout.js';
import {ownsGear,setPieces,readGearPlans,reserved,spareCount,gearFor} from './gear-plans.js';
import {readRoutes,readHistory,presetFor} from './tactics.js';
import {restoreForms} from './awakening.js';
import {friends,friendAvailable,partners,partnerNotice,restoreBonds} from './companions.js';
export {friends,friendAvailable};
import {readEncounters,fieldFortune} from './fortunes.js';
import {learnedSignature,rivals,canUseForm} from './rivals.js';
import {pairs,newPair,activePairs,maintainPairs,changePair} from './links.js';
import {emptyCareer,restoreCareer,paths,examState,careerRun,cleared,ranks,titles} from './career.js';
export {paths,cleared};
export {nextHuntGate} from './codex.js';
import {mainJob,recordTrainingSale,trainingCost,ledger,resetPeriods,record,drawCost,forgeFee,levelXP,gateXP,convertLegacyXP,migrateOrders,retireRetryOrders} from './economy.js';
import {canTranscend,hasTranscendence} from './transcend.js';
import {canTemper,canFuse,grades,gearGrade,variantOffset,gearLine,forgeIndex,openSlots,deck,syllabus,studyOrder,teachings,lessonGear,awakeningLevel,requirements,huntLevel,
  acts,books,techniques,parts,powerNames,trainingMax,growthCap,forgeMax,forgeNames,forgeState,forgeStep,forgeStages} from './codex.js';
export {grades,gearGrade,gearSeries,variantOffset,gearLine,forgeIndex,slotLevels,openSlots,deck,activeDeck,assigned,bookProgress,bookGroups,syllabus,teachings,studyOrder,artGrade,rankedArts,requirements,nextLesson,huntLevel} from './codex.js';
import {tier,bookProgress} from './masters.js';
export {parts,powerNames,trainingMax,growthCap,forgeMax,forgeNames,forgeState,forgeStep,drawCost,forgeFee,tier};

import {gear,equipment,forgePart,gearBonus,growthRate,growthBonus,stats,trainingLimit,trainingLimits} from './battle-stats.js';
export {gear,equipment,forgePart,gearBonus,growthRate,growthBonus,stats};
export {trainingRate,growthNames,forgeValue,gearPercent,setName,setSkill,sets} from './battle-stats.js';

export function forgeDisplay(p,i){
  const s=forgePart(i),worn=forgeIndex(s,p.wear[s])===i;
  const match=id=>forgeIndex(s,id)===i;
  const id=worn?p.wear[s]:equipmentOrder.findLast(g=>match(g)&&p.bag[s][g])??gearOrder.find(match);
  return {s,id,worn,owned:!!p.bag[s][id]};
}
export const gearOrder=gear[0].map((_,id)=>id).sort((a,b)=>gearGrade(a)-gearGrade(b));
const equipmentOrder=gearOrder.concat(relics.map((_,i)=>i+firstRelic));
export const inventoryOrder=p=>accessible(p,'hunt')?equipmentOrder:gearOrder;
export {canFuse,fusionLevel,rareFusionLevel,mythicFusionLevel} from './codex.js';
export {saveKey} from './save-data.js';
const empty=n=>Array(n).fill(0);
const bagRow=()=>[1,...empty(gear[0].length-1)];
const initialDeck=()=>[12,13,null,null,null,null,null,null];
export const huntLimit=12*60*60*1000;
// Match the faster clear rate of larger packs. Repeat runs retain the
// final chapter's density. No timer contributes to this requirement.
const huntTargets=[150,300,450,540,600,690,780,900,1200,1500];
export const nextHuntTarget=p=>huntTargets[Math.min(huntTargets.length-1,Math.floor(cleared(p)/10))];
export const huntTarget=p=>p.huntLoot.target??nextHuntTarget(p);
const emptyHunt=()=>({kills:0,target:null,at:null,elapsed:0,carry:0,coins:0,xp:0,ore:0,stones:0});
export function fresh(){
  // Actual releases only. Learning a manual and linking arts have their own flags.
  const player={legacyRoutes:[],encounters:readEncounters(),signature:null,signatureForms:{},rivalWins:0,step:0,round:1,level:1,xp:0,xpRemainder:0,coins:500,stones:1000,activities:ledger(),school:2,insight:0,skin:0,look:autoLook,ride:4,auto:true,sound:true,music:true,effects:true,damageNumbers:true,screenShake:true,
    debuts:{},autoArts:techniques.map(()=>true),fieldKills:0,continuous:false,owned:books.map((_,i)=>Number(i===12||i===13)),pages:empty(books.length),bag:parts.map(bagRow),wear:empty(4),
    draws:0,summon:defaultSummon(),kills:0,read:[],won:false,training:empty(6),growth:empty(6),growthBreaks:0,rank:0,path:0,career:emptyCareer(),
    optionTarget:'A',optionPage:0,optionSets:[null,null,null],options:empty(5),optionLevels:Array(5).fill(1),locks:Array(5).fill(false),forge:empty(forgeNames.length),miss:empty(forgeNames.length),forgeBreaks:0,ore:20,
    journey:readJourney(),bounty:readBounty(),relay:readRelay(),endlessBest:null,endlessSeason:seasonFor({}),routes:{},presetGear:[null,null,null],battleLog:[],huntLoot:emptyHunt(),seenPairs:{},legacyAwakened:[],artForms:[{},{},{}],linkedArts:[[],[],[]],preset:0,decks:[initialDeck(),initialDeck(),initialDeck()],friend:0,bonds:empty(partners.length),metFriends:0,
    cinders:0,talisman:0,temper:[],transcended:[],showHints:true,showMap:false,haptics:false,combatHaptics:false,keepAwake:true,batterySaver:true,challengeTaught:false,huntCapTaught:false,xpCurve:3};
  resetPeriods(player);return player;
}
function hydrate(prior){
    const p=Object.assign(fresh(),prior);
    if(!p.debuts||typeof p.debuts!=='object'||Array.isArray(p.debuts))p.debuts={};
    p.career=restoreCareer(prior);
    restoreRoutes(p,prior);
    seedInvasion(p);
    if(!ownsTalisman(p,p.talisman))p.talisman=ownsTalisman(p,1)?1:0;
    if(prior.cinders===undefined&&p.round>=2){
      // Restore missed second-round materials once, even on a partial chapter.
      const gates=Math.min(100,cleared(p)-100);
      p.cinders=3*Math.floor(gates/10)+Number(gates%10>=5);
    }
    if(!Number.isSafeInteger(p.cinders)||p.cinders<0)p.cinders=0;
    if(!Array.isArray(p.temper))p.temper=[];
    p.encounters=readEncounters(prior.encounters);
    if(!optionTargets.includes(p.optionTarget))p.optionTarget='A';
    restoreBonds(p);
    if(!friendAvailable(p,p.friend))p.friend=0;
    if(!Number.isInteger(p.rivalWins)||p.rivalWins<0||p.rivalWins>rivals.length)p.rivalWins=0;
    if(!learnedSignature(p,p.signature))p.signature=null;
    p.signatureForms=Object.fromEntries(Object.entries(prior.signatureForms??{}).filter(([key,form])=>
      String(Number(key))===key&&learnedSignature(p,Number(key))&&canUseForm(p,form)));
    restoreSummon(p,prior);
    p.huntLoot={...emptyHunt(),...prior.huntLoot};
    if(prior.huntLoot&&prior.huntLoot.kills===undefined){
      // Old chests record ore at every 30th field kill. Exclude timed ore,
      // and only credit kills we can establish since the last collection.
      const h=p.huntLoot;
      const batches=h.ore-Math.floor((h.elapsed+h.carry)/600000);
      const minutes=Math.floor((h.elapsed+h.carry)/60000)-Math.floor(h.carry/60000);
      const timedMax=minutes*(6+Math.min(10,Math.floor(cleared(p)/10))*2);
      const fromCoins=Math.floor((h.coins-timedMax-batches*30)/2);
      const fromOre=batches>0?(batches-1)*30+1+p.fieldKills%30:0;
      h.kills=Math.min(p.fieldKills||0,Math.max(0,fromCoins,fromOre));
    }
    const h=p.huntLoot;
    // Honour the old 150-kill requirement for a chest already in progress.
    // An empty chest (including time-only bonuses) has no chapter locked in.
    if(!h.kills)h.target=null;
    else if(!Number.isSafeInteger(h.target)||h.target<=0)h.target=huntTargets[0];
    // Older chests pooled kill XP and timed XP. Move the mixed balance once,
    // keeping purely timed rewards in place. Only old chests had a remainder.
    if(h.xpRemainder!==undefined){
      if(h.kills>0){p.xp+=h.xp;h.xp=0}
      p.xpRemainder+=h.xpRemainder;
      p.xp+=Math.floor(p.xpRemainder/100);
      p.xpRemainder%=100;
      delete h.xpRemainder;
    }
    if(prior.level&&!(prior.xpCurve>=3)){
      // Price cumulative balances, so a level split between the backpack,
      // the loot chest and a pending return gift stays a full level.
      const convert=amount=>convertLegacyXP(p.level,amount,prior.xpCurve);
      const bank=p.xp+h.xp,total=convert(bank);
      const away=p.gifts?.away;
      if(away?.xp)away.xp=convert(bank+away.xp)-total;
      p.xp=convert(p.xp);
      h.xp=total-p.xp;
      p.xpCurve=3;
    }
    if(prior.level&&!(prior.xpCurve>=2)){
      p.legacySlots=[1,1,3,6,10,20,30,40].filter(n=>p.level>=n).length;
      const job=p.activities.journey;
      if(job?.event==='level'&&job.goal>p.level&&job.goal>huntLevel(p)){
        if(p.level<huntLevel(p))job.goal=huntLevel(p);
        else Object.assign(job,{event:'stage',goal:cleared(p)+1});
      }
    }
    // Preserve an already-earned legacy reward, but never pay a future one twice.
    const pending=p.activities.journey;
    if(pending?.event==='stage'&&pending.xp&&pending.goal>cleared(p))pending.xp=0;
    restoreLook(p,prior);
    delete p.pathSeen;
    delete p.autoWear;
    // The old weapon slot applied to all three families. Preserve its levels once.
    const shared=p.forge.length===4;
    for(const key of ['forge','miss']){
      const old=p[key];
      p[key]=forgeNames.map((_,i)=>{
        const value=old[shared&&i>=4?0:i];
        return Number.isInteger(value)?Math.max(0,Math.min(key==='forge'?forgeMax:3,value)):0;
      });
    }
    const stages=Math.floor(forgeState(p).total/forgeStep);
    p.forgeBreaks=Number.isInteger(p.forgeBreaks)?Math.max(0,Math.min(stages,forgeStages,p.forgeBreaks)):0;
    // Keep old uncapped allocations and their full effects. Never grant a stage on load.
    const earned=Math.floor(Math.min(...p.growth)/growthCap);
    p.growthBreaks=Number.isInteger(p.growthBreaks)?Math.max(0,Math.min(earned,p.growthBreaks)):0;
    p.autoArts=techniques.map((_,i)=>p.autoArts?.[i]??true);
    // Keep old accessory IDs in position 2, append rings without reindexing inventory.
    if(!prior.decks){
      if(p.bag.length===3){p.bag.push(bagRow());p.wear.push(0)}
      p.ore+=3*cleared(p);
      p.decks=p.decks.map(()=>{
        const known=books.map((_,i)=>i).filter(i=>p.owned[i]);
        return [...known,...Array(8).fill(null)].slice(0,8);
      });
    }
    const made=accessible(p,'hunt')&&p.bag.some(row=>row.length>firstRelic);
    p.bag=(made?equipment:gear).map((names,s)=>names.map((_,id)=>
      isRelic(id)?Number(p.bag[s]?.[id]===1):p.bag[s]?.[id]??0));
    p.wear=p.wear.map((id,s)=>isRelic(id)&&!p.bag[s][id]?0:id);
    p.pages=books.map((_,i)=>p.pages[i]??0);
    p.owned=books.map((_,i)=>p.owned[i]??0);
    if(prior.owned&&!prior.school){
      // Only the two starting arts are granted. Older saves keep their learned arts.
      for(const id of studyOrder){
        if(teachings[id]>cleared(p)||p.owned[id])continue;
        if(teachings[id]===0){
          p.owned[id]=1;
          for(const slots of p.decks){
            const free=slots.indexOf(null);
            if(free>=0)slots[free]=id;
          }
        }else if(syllabus[id][0]>0&&!p.pages[id])p.pages[id]=1;
      }
    }
    // Old implicit pairings have no confirmation. Keep their slots unchanged.
    p.journey=readJourney(prior.journey);
    p.bounty=readBounty(prior.bounty);
    p.relay=readRelay(relayOpen(p)?prior.relay:null);
    if(p.relay.aura)p.bounty.aura=null;
    if(p.relay.title)p.bounty.title=null;
    p.endlessBest=readBest(prior.endlessBest);
    p.endlessSeason=seasonFor(p);
    if(p.relay.title||p.bounty.title!=null)p.endlessSeason.title=null;
    p.routes=readRoutes(prior.routes);
    p.presetGear=readGearPlans(p,prior.presetGear);
    p.battleLog=readHistory(prior.battleLog);
    // Only saves predating chapter gates can inherit an early awakening.
    p.legacyAwakened=accessible(p,'awakening')?[]:books.flatMap((_,i)=>
      lessonGear[i]!==undefined&&tier(p,i)>=awakeningLevel&&
      (prior.legacyAwakened===undefined||Array.isArray(prior.legacyAwakened)&&prior.legacyAwakened.includes(i))?[i]:[]);
    p.artForms=restoreForms(p);
    p.linkedArts=p.decks.map((_,preset)=>activePairs({...p,preset}).map(q=>q.id));
    resetPeriods(p);
    retireRetryOrders(p);
    migrateOrders(p);
    storeObsoleteDrop(p);
    p.transcended=Array.isArray(p.transcended)?[...new Set(p.transcended)].filter(i=>Number.isInteger(i)&&hasTranscendence(p,i)):[];
    return p;
}
function validProgress(p){
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const counts=(list,size)=>Array.isArray(list)&&list.length===size&&list.every(count);
  const dict=a=>!!a&&typeof a==='object'&&!Array.isArray(a);
  if(![p.round,p.step,p.level,p.rank,p.path,p.coins,p.stones,p.ore,p.xp,p.kills,p.skin,p.ride,p.preset].every(count)||p.step>99||
    !p.round||!p.level||p.rank>=ranks.length||p.path>3||p.skin>=3||p.ride>4||p.preset>2||
    !counts(p.training,6)||!counts(p.growth,6)||!counts(p.owned,books.length)||!counts(p.pages,books.length)||
    !counts(p.options,5)||!counts(p.optionLevels,5)||!Array.isArray(p.locks)||p.locks.length!==5||
    !Array.isArray(p.optionSets)||p.optionSets.length!==3||!count(p.optionPage)||p.optionPage>2||
    !counts(p.wear,parts.length)||!Array.isArray(p.bag)||p.bag.length!==parts.length||!p.bag.every(row=>Array.isArray(row)&&counts(row,row.length))||
    p.wear.some((id,s)=>id>=p.bag[s].length)||!Array.isArray(p.read)||!p.read.every(count)||
    !Array.isArray(p.decks)||p.decks.length!==3||!p.decks.every(a=>Array.isArray(a)&&a.length===8&&
      a.every(id=>id===null||count(id)&&id<books.length)))return false;
  const a=p.activities;
  if(![a,a.keys,a.best,a.views,a.daily,a.weekly,a.repeat].every(dict)||
    ![a.daily,a.weekly,a.repeat].every(period=>dict(period.counts)&&dict(period.claimed)))return false;
  return true;
}
export const saveData=createSaveStore({storage:()=>globalThis.localStorage,fresh,hydrate,valid:validProgress});
export const restore=saveData.load;
export const save=saveData.save;
function swapPlayer(p,next){
  if(!next)return false;
  for(const key of Object.keys(p))delete p[key];
  Object.assign(p,next);
  return true;
}
export const replaceProgress=(p,raw)=>swapPlayer(p,saveData.replace(p,raw));
export function resetProgress(p){
  const next=fresh();
  for(const key of ['sound','music','effects','damageNumbers','screenShake','showHints','showMap','keepAwake','batterySaver'])next[key]=p[key];
  // Commit only this game's save. The pagehide handler also saves the live object.
  return saveData.reset(next)&&swapPlayer(p,next);
}

export const stageOf=p=>({map:Math.floor(p.step/10),stage:p.step%10+1,act:acts[Math.floor(p.step/10)]});
export const xpPerArt=2;
export const xpBonus=p=>p.owned.filter(Boolean).length*xpPerArt;
export {levelXP};
export const fee=(p,i)=>trainingCost(p.training[i],i);
export const spare=p=>p.level-1-p.growth.reduce((a,b)=>a+b,0);
// growth[] is lifetime investment, also used by quests. Each rank exposes a new
// ten-point band. Rank-up never clears the totals or returns spent points.
export function growthState(p){
  const stage=p.growthBreaks+1,limit=stage*growthCap;
  const levels=p.growth.map(total=>Math.min(growthCap,Math.max(0,total-(limit-growthCap))));
  const carry=p.growth.reduce((n,total)=>n+Math.max(0,total-limit),0);
  const filled=levels.reduce((n,l)=>n+l,0),total=levels.length*growthCap;
  return {stage,levels,carry,filled,total,ready:filled===total,bonus:p.growthBreaks*growthBonus};
}
export function investGrowth(p,i,many=false){
  if(!Number.isInteger(i)||i<0||i>=growthRate.length)return 0;
  const room=(p.growthBreaks+1)*growthCap-p.growth[i];
  const amount=Math.min(spare(p),room,many?growthCap:1);
  if(!(amount>0))return 0;
  p.growth[i]+=amount;
  return amount;
}
export function advanceGrowth(p){
  if(!growthState(p).ready)return false;
  p.growthBreaks++;
  return true;
}
export function refundGrowth(p){
  p.growth.fill(0);p.growthBreaks=0;
}
export {ranks,titles};
// Trial equipment is a temporary loadout. Keep both the campaign set and
// inventory intact, including on defeat, retreat or an interrupted session.
export function trialWeapon(p,path){
  const s=examState(p,path).school,match=g=>gearLine(g)===s.family;
  const weapon=gearFor(p,presetFor(p,'career'))[0];
  if(match(weapon))return {id:weapon,label:weapon===p.wear[0]?'착용 중':'편성 무기'};
  const owned=inventoryOrder(p).findLast(g=>match(g)&&p.bag[0][g]>0);
  return {id:owned??s.family*grades.length,label:owned===undefined?'시험용 대여':'시험 중 장착'};
}
// With the trial loadout gone, compare real inventory including enhancement
// and set effects. A different profession never changes the player's gear.
export function schoolWeapon(p,path){
  const {family}=examState(p,path).school;
  const current=p.wear[0],power=stats(p).strength;
  let best;
  for(const [id,qty] of p.bag[0].entries()){
    if(!qty||gearLine(id)!==family)continue;
    const strength=stats({...p,wear:[id,...p.wear.slice(1)]}).strength;
    if(!best||strength>best.strength||strength===best.strength&&id===current)
      best={id,strength,delta:strength-power};
  }
  return best;
}
export function prepareExam(p,path){
  if(!examState(p,path)?.open)return null;
  return careerRun(p,path,trialWeapon(p,path).id);
}
export function examProfile(p,run){
  if(run?.kind!=='career')return p;
  return {...p,wear:[run.weapon,...p.wear.slice(1)]};
}
export function commitCareer(p,next){
  if(!next)return false;
  next={...next,activities:structuredClone(next.activities)};
  queueGrowth(next);
  if(!save(next))return false;
  Object.assign(p,next);return true;
}
export const trainingAlerts=p=>trainingLimits(p).map((max,i)=>p.training[i]<max&&p.coins>=fee(p,i));
export function characterAlerts(p,{guided=false}={}){
  const level=p.xp>=levelXP(p);
  const growth=spare(p)>0||growthState(p).ready;
  const rank=cleared(p)>=ranks[p.rank+1];
  const newPaths=paths.map((_,id)=>id>0&&examState(p,id).open);
  const career=guided&&p.path?newPaths[p.path]:newPaths.some(Boolean);
  const tabs=[level||trainingAlerts(p).some(Boolean),growth,rank,career];
  // Count only tabs the player can open. Earned points are usable even at 1-1.
  if(guided&&introductory(p)){
    const job=mainJob(p);
    tabs.length=p.path||job.event==='career'||job.growth==='career'||p.step>=5?4:
      p.step>=2||p.rank||rank?3:p.step||job.event==='points'||p.level>1?2:1;
  }
  return {level,tabs,newPaths,any:tabs.some(Boolean)};
}
function rollOption(level){
  let pick=Math.random()*100;
  for(const [,chance,min,max] of optionTables[level]){
    pick-=chance;
    if(pick<0)return min+Math.floor(Math.random()*(max-min+1));
  }
}
export function train(p,i){
  const cost=fee(p,i);
  if(!(p.training[i]<trainingLimit(p,i))||p.coins<cost)return false;
  p.training[i]++;p.coins-=cost;record(p,'train');return true;
}
export function selectOptions(p,index){
  if(!p.rank||![0,1,2].includes(index)||p.optionPage===index)return false;
  p.optionSets[p.optionPage]={options:p.options,locks:p.locks,levels:p.optionLevels};
  const saved=p.optionSets[index];
  p.options=saved?.options??Array(5).fill(2);
  p.optionLevels=saved?.levels??Array(5).fill(1);
  p.locks=saved?.locks??Array(5).fill(false);
  p.optionPage=index;p.optionSets[index]=null;return true;
}
export function roll(p){
  const cost=optionFee(p);
  if(!p.rank||p.coins<cost||p.locks.every(Boolean))return false;
  const level=optionLevel(p);
  p.options=p.options.map((n,i)=>{
    if(p.locks[i])return n;
    p.optionLevels[i]=level;
    return rollOption(level);
  });
  p.coins-=cost;learned(p,'reroll');return true;
}
// Only the target is a preference. A running session never survives leaving the dialog.
export const optionTargets=['C','B','A','S'];
export function optionPlan(p,target=p.optionTarget){
  const threshold=optionTargets.indexOf(target);
  if(threshold<0||!p.rank)return null;
  const locks=p.locks.map((kept,i)=>kept||optionTargets.indexOf(optionGrade(p,i))>=threshold);
  const open=locks.filter(kept=>!kept).length;
  return {locks,open,fee:open?optionFee({locks}):0};
}
export function startOptionRoll(p,store=save){
  const target=p.optionTarget,page=p.optionPage;
  if(!p.rank||!optionTargets.includes(target)||p.locks.every(Boolean))return null;
  const run={count:0,spent:0,reason:'',step,stop};
  function stop(reason='stopped'){
    if(!run.reason)run.reason=reason;
  }
  function step(batch=1){
    if(run.reason)return;
    if(p.optionPage!==page||p.optionTarget!==target||!p.rank)return stop();
    // Each roll pays the current lock price. Publish the new options, locks
    // and balance together, even when several rolls share one visual update.
    const next={...p,activities:{...p.activities},optionLevels:p.optionLevels.slice()};
    let count=0,plan=optionPlan(next,target);
    next.locks=plan.locks;
    while(count<batch&&plan.open&&roll(next)){
      count++;
      const previous=plan.open;
      plan=optionPlan(next,target);
      next.locks=plan.locks;
      if(plan.open<previous)break;
    }
    if(count||next.locks.some((locked,i)=>locked!==p.locks[i])){
      if(protectedOption(next))learned(next,'protect');
      if(!store(next))return stop('save');
      run.spent+=p.coins-next.coins;
      run.count+=count;
      Object.assign(p,next);
    }
    if(!plan.open)stop('locked');
    else if(p.coins<plan.fee)stop('gold');
  }
  step(0);
  return run;
}
export const forgeOdds=(p,i)=>p.miss[i]>=3?100:Math.max(30,100-5*Math.max(0,p.forge[i]-4));
export function advanceForge(p){
  if(!forgeState(p).ready)return false;
  p.forgeBreaks++;
  return true;
}
function canEnhance(p,i,cap){
  return Number.isInteger(i)&&i>=0&&i<forgeNames.length&&p.forge[i]<cap&&p.ore>=forgeFee(p,i);
}
export function forgeAlerts(p){
  const state=forgeState(p);
  // The breakthrough takes the place of the strike button until claimed.
  const available=forgeNames.map((_,i)=>!state.ready&&canEnhance(p,i,state.cap));
  return {...state,available,any:state.ready||available.some(Boolean)};
}
export function enhance(p,i){
  if(!canEnhance(p,i,forgeState(p).cap))return '';
  p.ore-=forgeFee(p,i);
  if(Math.random()*100<forgeOdds(p,i)){
    p.forge[i]++;p.miss[i]=0;return '강화 성공 · '+forgeNames[i]+' +'+p.forge[i];
  }
  p.miss[i]++;return '강화 실패 · 단계 유지';
}
export const gearNames=['공격력','최대 체력','재사용 가속','치명타 피해'];
export function put(p,i,index){
  const count=openSlots(p);
  if(!(index>=0&&index<count)||!Number.isInteger(index)||!p.owned[i])return false;
  const list=deck(p),before=list.indexOf(i);
  if(before!==-1)list[before]=before<count?list[index]:null;
  list[index]=i;maintainPairs(p,i);return true;
}
// Check the chosen payment again before consuming anything, including spare equipment.
export function learn(p,i,fund=''){
  const {level,have,need,left}=bookProgress(p,i);
  if(!level){
    const r=requirements(p,i);
    if(!r.ready||fund!==(r.advanced?'materials':''))return false;
    if(r.advanced){p.bag[r.slot][r.item]--;p.pages[i]--}
    p.owned[i]=1;
    return true;
  }
  if(left){
    if(fund!=='insight'||p.insight<left)return false;
    p.insight-=left;
  }else if(fund)return false;
  // Older saves can include partial progress in owned. Keep only complete levels there.
  p.pages[i]=have+left-need;
  p.owned[i]=need*(need+1)/2;
  return true;
}
function highest(row,current){
  // Keep a current piece if it ties for first. For new upgrades use the catalog order.
  let best=-1;
  for(const id of equipmentOrder){
    if(!row[id])continue;
    if(best<0||gearGrade(id)>gearGrade(best)||id===current)best=id;
  }
  return best;
}
export const recommended=p=>p.bag.map((row,i)=>highest(row,p.wear[i]));
export const gearAlert=p=>forgeAlerts(p).any||canCombine(p)||
  recommended(p).some((id,s)=>id!==p.wear[s]);
export function best(p){
  const next=recommended(p),changed=next.filter((id,i)=>p.wear[i]!==id).length;
  if(changed){p.wear=next;storeObsoleteDrop(p)}
  return changed;
}
export function craftRelic(p,slot,id,commit=save){
  if(!accessible(p,'hunt')||!isRelic(id)||!Number.isInteger(slot)||!parts[slot]||
    p.bag[slot][id]||!Number.isSafeInteger(p.bounty.souls)||p.bounty.souls<1)return false;
  const bag=equipment.map((row,s)=>row.map((_,n)=>p.bag[s][n]??0));
  bag[slot][id]=1;
  const bounty={...p.bounty,souls:p.bounty.souls-1};
  if(!commit({...p,bag,bounty}))return false;
  Object.assign(p,{bag,bounty});
  return true;
}
export function equipSet(p,id){
  if(isRelic(id)&&!accessible(p,'hunt'))return false;
  if(!Number.isInteger(id)||!gearArts[id]||setOwned(p,id)!==4||p.wear.every(item=>item===id))return false;
  p.wear=parts.map(()=>id);
  storeObsoleteDrop(p);
  return true;
}
export function equip(p,i,id){
  if(!p.bag[i]?.[id]||isRelic(id)&&!accessible(p,'hunt'))return false;
  p.wear[i]=id;storeObsoleteDrop(p);return true;
}
export function equipTowerWeapon(p,plan){
  const change=towerWeaponChange(p,plan);
  if(!change||change.done)return false;
  // An automatic summon can improve the bag between the order and the tap.
  // Refresh the comparison without equipping a different weapon unseen.
  const best=towerWeapon(p);
  if(best?.weapon!==change.weapon){
    const task=p.activities.practice;
    if(task?.weaponPlan?.weapon===change.weapon)task.weaponPlan=best;
    return false;
  }
  if(!change.fixed)return equip(p,0,change.weapon);
  p.presetGear[change.preset]=[change.weapon,...p.presetGear[change.preset].slice(1)];
  return true;
}
// Commit exactly the materials and replacements shown on the confirmation
// sheet. A failed save, a new summon or a changed preset cannot spend them.
export function applyBossPlan(p,preview){
  const job=mainJob(p),{event,plan}=job;
  if(!preview||!plan||!job.finalBoss||job.count||preview.n!==job.n||preview.event!==event)return false;
  const current=bossPlan(p,event);
  if(!current||JSON.stringify(current)!==JSON.stringify(preview.plan)||current.id!==plan.id){
    // Refresh an outdated offer (e.g. another item has since been forged).
    // Never silently substitute a different recipe in a paid action.
    delete p.activities.practice;
    migrateOrders(p);
    return false;
  }
  const {preset,id}=current;
  const next={...p};
  if(event==='bossSet'){
    next.bag=p.bag.map(row=>row.slice());
    next.summon={...p.summon};
    for(const c of current.cost)next.bag[c.slot][c.id]-=c.count;
    for(const row of next.bag)if(!row[id])row[id]=1;
    if(current.fixed){
      next.presetGear=p.presetGear.slice();
      next.presetGear[preset]=setPieces(id);
    }else if(!equipSet(next,id))return false;
  }else{
    const {upgrade,removed}=current;
    if(upgrade){
      next.owned=p.owned.slice();next.pages=p.pages.slice();
      if(!learn(next,upgrade.art,upgrade.fund))return false;
    }
    next.preset=preset;
    if(!changePair(next,pairs.find(q=>q.id===id),true,removed,()=>true))return false;
    next.preset=p.preset;
  }
  if(!save(next))return false;
  Object.assign(p,next);
  return true;
}
export function fusionPlan(p){
  const bag=p.bag.map(items=>items.slice());
  const steps=[];
  let count=0,blockedGrade=null;
  for(const [slot,arr] of bag.entries()){
    for(let i=0;i<arr.length-1;i++){
      if(arr[i]<3)continue;
      const available=arr[i]-Number(reserved(p,slot,i));
      if(!canFuse(i,available,p.level)){
        const target=gearGrade(i)+1;
        if(available>=3&&target<(blockedGrade??grades.length))blockedGrade=target;
        continue;
      }
      const n=Math.floor(available/3);
      // A batch may use output of a previous step together with existing copies.
      steps.push({slot,id:i,n,fromPrevious:arr[i]-p.bag[slot][i]});
      arr[i]-=3*n;arr[i+1]+=n;count+=n;
    }
  }
  // Only replace a worn piece if the batch actually consumed its last copy.
  const wear=p.wear.map((id,s)=>bag[s][id]?id:highest(bag[s],id));
  const list=[];
  for(const {slot,id:source} of steps){
    const id=source+1,qty=bag[slot][id]-p.bag[slot][id];
    if(qty>0)list.push({slot,id,qty,grade:gearGrade(id),equipped:id===wear[slot],first:!p.bag[slot][id]});
  }
  return {bag,count,wear,steps,list,blockedGrade};
}
export function combine(p,{bag,wear,count}=fusionPlan(p)){
  if(count){learned(p,'fusion');p.bag=bag;p.wear=wear;storeObsoleteDrop(p);save(p)}
  return count;
}
// Break down a single spare. Counts include the equipped copy.
export function salvageValue(p,slot,id){
  return gear[slot]?.[id]&&p.bag[slot]?.[id]>1?gearGrade(id)+1:0;
}
export function salvage(p,slot,id){
  const ore=salvageValue(p,slot,id);
  if(!ore)return 0;
  p.bag[slot][id]--;p.ore+=ore;
  if(save(p))return ore;
  p.bag[slot][id]++;p.ore-=ore;
  return 0;
}
// The equipment pool follows the hero. Only the highest *earned* old tier
// survives the move from three independent counters to one shared pool.
export const summonLevels=[1,10,20,35,50,70,95,125,160,200];
export const maxDrawLevel=summonLevels.length;
export const drawLevel=p=>Math.max(p.summon.floor,summonLevels.findLastIndex(lv=>lv<=p.level)+1);
export const drawBatches=[1,2,4,6];
export const batchUnlock=[1,3,5,8];
const defaultSummon=()=>({floor:1,pending:null,grade:2,batch:1,watch:-1,stat:-1,sets:true,sell:true,fusion:true});
function restoreSummon(p,prior){
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  const s=p.summon=defaultSummon(),old=prior.summon;
  if(Array.isArray(prior.draws)){
    const milestones=[0,20,50,100,180,300,500,800,1200,1800];
    p.draws=count(prior.draws[0]);
    for(let i=1;i<=3;i++){
      const n=count(prior.draws[i]);
      const points=Array.isArray(prior.drawCredit)?n+count(prior.drawCredit[i]):0;
      const lv=points?milestones.filter(t=>t<=points).length:Math.min(10,1+Math.floor(n/10));
      s.floor=Math.max(s.floor,lv);
    }
    delete p.drawCredit;
    return;
  }
  p.draws=count(prior.draws);
  if(!old)return;
  if(count(old.floor)<=maxDrawLevel)s.floor=count(old.floor)||1;
  // Retire the old per-run limit even on devices that saved a non-default cap.
  for(const key of ['grade','batch','watch','stat','sets','sell','fusion']){
    if(validPreference(p,key,old[key]))s[key]=old[key];
  }
  const r=old.pending;
  if(r&&Number.isInteger(r.slot)&&Number.isInteger(r.id)&&gear[r.slot]?.[r.id])
    s.pending={slot:r.slot,id:r.id};
}
function validPreference(p,key,value){
  switch(key){
    case 'grade':return Number.isInteger(value)&&!!grades[value]&&gradeOpensAt(value)<=drawLevel(p);
    case 'batch':return batchUnlock[drawBatches.indexOf(value)]<=drawLevel(p);
    case 'watch':return value===-1||Number.isInteger(value)&&!!parts[value];
    case 'stat':return [-1,0,1,2,3,4,5].includes(value);
    case 'sets':case 'sell':case 'fusion':return typeof value==='boolean';
    default:return false;
  }
}
export function setDrawPreference(p,key,value){
  if(!validPreference(p,key,value))return false;
  const summon={...p.summon,[key]:value};
  if(!save({...p,summon}))return false;
  p.summon=summon;
  return true;
}
export function drawProgress(p){
  const level=drawLevel(p);
  return {level,next:summonLevels[level],untilStudy:10-p.draws%10};
}
// One ticket = 0.001%. The study counter never changes the equipment roll.
const tickets=100000;
const drawWeights=[
  [89800,10000, 200,   0,  0, 0],
  [86500,12000,1500,   0,  0, 0],
  [83900,14000,2000, 100,  0, 0],
  [81250,16000,2500, 250,  0, 0],
  [78450,18000,3000, 500, 50, 0],
  [75100,20000,4000, 800,100, 0],
  [71600,22000,5000,1200,200, 0],
  [68095,24000,6000,1600,300, 5],
  [64530,26000,7000,2000,450,20],
  [60900,28000,8000,2400,650,50]
];
export const drawOdds=(level,grade)=>drawWeights[level-1][grade]/tickets;
export const gradeOpensAt=grade=>drawWeights.findIndex(row=>row[grade]>0)+1;
export function rollGrade(level,roll=Math.random()){
  let ticket=Math.floor(roll*tickets);
  return drawWeights[level-1].findIndex(weight=>(ticket-=weight)<0);
}
export const canDraw=(p,n=1)=>!p.summon.pending&&(n===1||n===10)&&p.stones>=drawCost*n;
export const manualAlert=(p,i)=>requirements(p,i).ready||canTemper(p,i)||canTranscend(p,i);
export function menuAlerts(p,{guided=false}={}){
  const character=characterAlerts(p,{guided}).any;
  const book=pairs.some(q=>newPair(p,q))||studyOrder.some(i=>manualAlert(p,i));
  const world=(!guided||!introductory(p))&&worldAlert(p);
  return {character,book,gear:gearAlert(p)||partnerNotice(p),world,shop:!!p.summon.pending||(!guided&&canDraw(p))};
}
export function compareDraw(p,{slot,id}){
  const worn=p.wear[slot],wear=p.wear.slice();
  wear[slot]=id;
  const before=stats(p).strength,after=stats({...p,wear}).strength;
  return {wear,worn,before,after,difference:after-before};
}
export function saleValue(p,{id}){
  const grade=gearGrade(id);
  return {gold:[20,40,80,160,320,640][grade],xp:Math.min(grade+1,huntRoom(p))};
}
function sellDraw(p,r){
  const value=saleValue(p,r);
  recordTrainingSale(p,value.gold);
  p.coins+=value.gold;p.xp+=value.xp;
  return value;
}
function shouldCompare(p,{slot,id,first}){
  const worn=p.wear[slot],s=p.summon;
  // Forge levels belong to slots. Equal IDs have identical stats and set effects.
  if(worn===id)return false;
  const grade=gearGrade(id),current=gearGrade(worn);
  if(grade>current||grade===current&&grade>=s.grade)return true;
  if(s.watch===slot||grade>0&&s.stat===gearBonus(id).stat)return true;
  // A small increase in estimated power (or a new set piece) must not
  // interrupt a run for a downgrade unless the player asked to inspect it.
  if(grade<current)return false;
  if(first&&s.sets&&p.wear.includes(id))return true;
  return compareDraw(p,{slot,id}).difference>0;
}
export function applyPairGear(p,wear,store=save){
  if(!ownsGear(p,wear)||wear.some(isRelic)||!matchingGear(wear))return false;
  const next={...p,wear:wear.slice(),activities:{...p.activities},summon:{...p.summon},bag:p.bag.map(row=>row.slice())};
  learned(next,'pairGear');
  storeObsoleteDrop(next);
  if(!store(next))return false;
  Object.assign(p,next);
  return true;
}
// A pre-update comparison, or a change of outfit while the panel is closed.
// Keep that already paid-for drop rather than selling it behind the player's back.
function storeObsoleteDrop(p){
  const r=p.summon.pending;
  if(!r)return;
  const {slot,id}=r,worn=p.wear[slot];
  if(id!==worn&&(gearGrade(id)>=gearGrade(worn)||shouldCompare(p,{...r,first:!p.bag[slot][id]})))return;
  p.bag[slot][id]++;
  p.summon.pending=null;
}
// Only the incoming copy can be sold. Neither pending comparisons nor
// automatic sales ever expose an extra item to fusion, salvage or lessons.
function autoChoice(p,r){
  const {slot,id,first}=r,s=p.summon;
  if(shouldCompare(p,r))return 'compare';
  // Bag counts include the equipped copy and earlier drops in this batch.
  if(first||!s.sell||(s.fusion&&p.bag[slot][id]<3+Number(reserved(p,slot,id))))return 'keep';
  const spare=spareCount(p,slot,id);
  if(!spare&&lessonGear.some((item,i)=>item===id%variantOffset&&!p.owned[i]&&syllabus[i][2]===slot))return 'keep';
  return 'sell';
}
function rollEquipment(p,mode){
  const lv=drawLevel(p),study=++p.draws%10===0;
  if(study)p.insight++;
  const slot=Math.floor(Math.random()*parts.length);
  const grade=rollGrade(lv);
  const id=grade+Math.floor(Math.random()*(gear[slot].length/grades.length))*grades.length;
  const r={text:gear[slot][id],slot,id,grade,first:!p.bag[slot][id],study};
  r.action=mode==='auto'?autoChoice(p,r):mode==='compare'&&id===p.wear[slot]?'keep':mode;
  if(r.action==='compare')p.summon.pending={slot,id};
  else if(r.action==='sell')Object.assign(r,sellDraw(p,r));
  else p.bag[slot][id]++;
  return r;
}
function stagedDraw(p){
  return {...p,bag:p.bag.map(row=>row.slice()),summon:{...p.summon},wear:p.wear.slice()};
}
export function draw(p,n,mode='keep'){
  if(!canDraw(p,n)||!['keep','compare','auto'].includes(mode)||mode!=='keep'&&n!==1)return [];
  return commitDraws(p,n,mode);
}
// Commit a batch as one save, stopping the random rolls at the first match.
function commitDraws(p,n,mode,saleOrder=false){
  const next=stagedDraw(p),results=[];
  next.activities=structuredClone(p.activities);
  for(let i=0;i<n&&!next.summon.pending;i++){
    const drop=rollEquipment(next,mode);
    results.push(drop);
    if(saleOrder&&drop.action==='sell'&&!saleDrawsLeft(next))break;
  }
  next.stones-=drawCost*results.length;
  record(next,'draw',results.length);
  if(!save(next))return [];
  Object.assign(p,next);
  return results;
}
export function resolveDraw(p,action){
  const r=p.summon.pending;
  if(!r||!['keep','sell','equip'].includes(action))return false;
  const next=stagedDraw(p),{slot,id}=r;
  next.summon.pending=null;
  if(action==='sell'){
    if(next.activities.journey?.funding?.sale)next.activities=structuredClone(p.activities);
    sellDraw(next,r);
  }
  else{
    next.bag[slot][id]++;
    if(action==='equip')equip(next,slot,id);
  }
  if(!save(next))return false;
  Object.assign(p,next);
  return true;
}
function saleDrawsLeft(p){
  const j=mainJob(p);
  return j.fundTraining&&j.event==='draw'?j.drawsLeft:0;
}
// Only a comparison from this live run can restart it after a decision.
export function createAutoSummon(p){
  let run=null,comparison=null,limit=Infinity;
  function stop(){
    comparison=null;
    if(run)run.active=false;
  }
  function remaining(){
    if(!run)return 0;
    const left=Math.min(limit-run.count,Math.floor(p.stones/drawCost));
    return run.saleOrder?Math.min(left,saleDrawsLeft(p)):left;
  }
  // Only a run explicitly started from an order has a stopping point.
  // A comparison can interrupt even the last draw of the last batch.
  function start(count=Infinity){
    if(run?.active||!canDraw(p))return false;
    if(count!==Infinity&&(!Number.isSafeInteger(count)||count<=0))return false;
    limit=count;
    run={active:true,count:0,sold:0,kept:0,gold:0,xp:0,drops:[]};
    return true;
  }
  function startOrder(){
    const job=mainJob(p);
    if(job.event!=='draw')return false;
    if(job.retryGate)return start(job.goal-job.count);
    if(!job.fundTraining||!start(job.drawsLeft))return false;
    run.saleOrder=true;
    return true;
  }
  function resume(){
    if(!run||run.active||!remaining()||!canDraw(p))return false;
    run.active=true;
    return true;
  }
  function step(){
    if(!run?.active)return;
    run.drops=[];
    const count=Math.min(p.summon.batch,remaining());
    if(!canDraw(p)||count<=0){stop();return 'end'}
    const results=commitDraws(p,count,'auto',run.saleOrder);
    if(!results.length){stop();return 'error'}
    run.drops=results;
    run.count+=results.length;
    for(const r of results){
      if(r.action==='compare'){
        run.active=false;
        comparison=p.summon.pending;
        return 'compare';
      }
      tally(r.action,r);
    }
    if(!remaining()||!canDraw(p)){stop();return 'end'}
    return 'running';
  }
  function tally(action,reward){
    if(action==='sell'){run.sold++;run.gold+=reward.gold;run.xp+=reward.xp}
    else run.kept++;
  }
  function decide(action){
    if(!p.summon.pending)return false;
    const fromRun=comparison===p.summon.pending;
    const reward=saleValue(p,p.summon.pending);
    if(!resolveDraw(p,action))return false;
    comparison=null;
    if(fromRun){
      tally(action,reward);
      resume();
    }
    return true;
  }
  return {
    get run(){return run},
    get remaining(){return remaining()},
    get afterComparison(){return comparison&&comparison===p.summon.pending?remaining():0},
    start,startOrder,resume,step,stop,decide,clear(){stop();run=null}
  };
}
// Count unspent XP and the unclaimed time bonus too. Neither banking XP
// nor delaying a level-up can restart the same stage's hunting allowance.
export function huntRoom(p){
  const limit=huntLevel(p);
  let room=-p.xp-p.huntLoot.xp-(p.gifts?.away.xp||0);
  for(let level=p.level;level<limit;level++)room+=levelXP({level});
  return Math.max(0,room);
}
// Online and offline use the same clock. A reload never simulates kills or claims.
export function accrueHunt(p,now=Date.now()){
  const h=p.huntLoot;
  if(h.at===null)h.at=now;
  if(now<=h.at||h.elapsed>=huntLimit)return h;
  const start=h.elapsed+h.carry;
  h.elapsed=Math.min(huntLimit,h.elapsed+now-h.at);
  h.at=now;
  const end=h.elapsed+h.carry;
  const intervals=ms=>Math.floor(end/ms)-Math.floor(start/ms);
  const minutes=intervals(60000);
  if(minutes){
    const chapter=Math.min(10,Math.floor(cleared(p)/10));
    h.coins+=(6+chapter*2)*minutes;
    h.xp+=Math.min(huntRoom(p),chestXP(p)*minutes);
    h.stones+=intervals(120000);
    h.ore+=intervals(600000);
  }
  return h;
}
// A late chest remains relevant alongside combat. Use the lesser of actual
// and field level, and never bypass the combined hunting allowance.
export function chestXP(p){
  const level=Math.min(p.level,huntLevel(p));
  return Math.max(2+Math.min(10,Math.floor(cleared(p)/10)),Math.floor(levelXP({level})*.015));
}
import {canCollect} from './economy.js';
export {canCollect};
export function collectHunt(p,now=Date.now(),double=false){
  const h=accrueHunt(p,now);
  if(!canCollect(h))return null;
  const loot={coins:h.coins,xp:h.xp,ore:h.ore,stones:h.stones};
  if(double){
    loot.coins*=2;loot.ore*=2;loot.stones*=2;
    loot.xp+=Math.min(h.xp,huntRoom(p));
  }
  // Persist both halves of the transfer together. Keep partial timed drops.
  const next={...p,huntChestTaught:true,huntLoot:{...emptyHunt(),at:Math.max(now,h.at),carry:(h.elapsed+h.carry)%600000}};
  for(const key of Object.keys(loot))next[key]+=loot[key];
  if(!save(next))return false;
  Object.assign(p,next);
  return loot;
}
const huntXP=[2,2,3,4,6,9,12,15,19,24];
export function gain(p,elite,field=false,now=Date.now()){
  p.kills++;record(p,'kill',1,now);
  const wanted=p.gifts?.wanted;
  if(wanted&&now<wanted.end&&wanted.kills<700)wanted.kills++;
  const wallet=field?accrueHunt(p,now):p;
  if(field){
    // The first field kill fixes the goal until collection, even across
    // chapters. Keep adding every drop after the chest is ready.
    wallet.target??=nextHuntTarget(p);
    p.fieldKills++;
    wallet.kills++;
    if(p.fieldKills%30===0)wallet.ore++;
  }
  const goldRate=p.activities.fortune>now?2:1;
  wallet.coins+=((elite?37:2)+(field&&p.fieldKills%30===0?30:0))*goldRate;
  // Field and gate kills share one XP balance, including fractional art bonuses.
  const units=huntXP[Math.floor(p.step/10)]*(elite?10:1)*(100+xpBonus(p))*(p.activities.training>now?5:1)+p.xpRemainder;
  const room=huntRoom(p),earned=Math.min(room,Math.floor(units/100));
  p.xp+=earned;
  if(room)p.xpRemainder=earned===room?0:units%100;
  if(field&&fieldFortune(p))save(p);
  return earned;
}
// Reaching the threshold unlocks a manual level, preserving surplus XP.
export function levelUp(p,learned=[]){
  const cost=levelXP(p);
  if(p.xp<cost)return false;
  p.xp-=cost;p.level++;record(p,'level');
  queueGrowth(p,'level');
  // Gate-only lessons and older unclaimed books remain in the library.
  for(const id of studyOrder){
    if(p.owned[id]||syllabus[id][1]!==p.level)continue;
    const r=requirements(p,id);
    if(r.ready&&learn(p,id,r.fund))learned.push(id);
  }
  return true;
}
// A chapter cut can show the rolled gear before the normal settlement.
export function rollGateGear(p){
  const {stage,map}=stageOf(p);
  const bonus=stage%5===0;
  const grade=Math.min(4,(bonus?1:0)+Math.floor((map+Math.random()*3)/5));
  // Keep boss rewards and rotate the new sets through regular gates.
  const series=bonus?1+map%2:stage%3===0?3+(map+stage/3-1)%3:0;
  return {kind:'gear',slot:(map+stage)%4,id:grade+series*grades.length,qty:1};
}
export function reward(p,drop=rollGateGear(p)){
  const {stage}=stageOf(p),bonus=stage%5===0;
  p.bag[drop.slot][drop.id]++;
  const loot=[drop];
  const give=(kind,qty)=>{p[kind]+=qty;loot.push({kind,qty})};
  const step=cleared(p)+1,lesson=teachings.indexOf(step);
  const xp=!p.won&&step>(p.lastGateXP||0)?gateXP(step):0;
  const invaded=p.round>=2&&xp>0;
  give('ore',bonus?10:3);
  give('coins',(bonus?150:38)+(invaded?(bonus?95000:30000):0));
  if(bonus)give('insight',1);
  if(invaded&&bonus){
    p.cinders??=0;
    give('cinders',stage===10?2:1);
    const relic=talismans.findIndex(v=>v.gate===step)+1;
    if(relic){
      if(!p.talisman)p.talisman=relic;
      loot.push({kind:'talisman',id:relic,qty:1});
    }
  }
  // Opening gates can award zero XP. Settle each gate once even there.
  if(!p.won&&step>(p.activities.paidThrough||0)){
    p.activities.seals=Math.max(0,p.activities.seals-passCost(p));
    p.activities.paidThrough=step;
  }
  if(xp){
    give('xp',xp);
    p.lastGateXP=step;
  }
  record(p,'stage');
  // A clear unlocks the lesson in the library. Only materials can drop here.
  if(lesson>=0?syllabus[lesson][0]>0:stage%2===0){
    const pool=studyOrder.filter(id=>teachings[id]<=step);
    const pick=lesson>=0?lesson:pool[Math.floor(Math.random()*pool.length)];
    p.pages[pick]++;
    loot.push({kind:'page',id:pick,qty:1});
  }
  if(bonus)give('stones',stage===10?1000:500);
  return loot;
}
