import {accessible} from './chapter-unlocks.js';
import {acts,enemies} from './codex.js';

// Marks describe ONE run, in encounter order. Never combine perfects across attempts.
export const relayCount=10,relaySeconds=30,healPercent=15,attackPercent=8;
export const relayTitle='천하무쌍',relayAura='쌍룡승천';
export const relayOpen=p=>accessible(p,'relay');
export const perfects=marks=>marks.filter(Boolean).length;
export const crowned=s=>s?.best?.marks?.length===relayCount&&s.best.marks.every(v=>v===true);
const validTime=(ms,n)=>Number.isSafeInteger(ms)&&ms>=n&&ms<=n*relaySeconds*1000;
export function readRelay(data){
  const marks=data?.best?.marks,ms=data?.best?.ms;
  const best=Array.isArray(marks)&&marks.length>0&&marks.length<=relayCount&&marks.every(x=>typeof x==='boolean')&&
    validTime(ms,marks.length)?{marks:marks.slice(),ms}:null;
  const fastest=best?.marks.length===relayCount?
    (validTime(data.fastest,relayCount)?Math.min(ms,data.fastest):ms):null;
  const has=crowned({best});
  return {best,fastest,title:has&&data.title===true,aura:has&&data.aura===true};
}

// Early chiefs are rematches at endgame strength. Their story HP would let
// a returning hero erase the entire first half with a single hit per fight.
const hpMillions=[16,19,22,26,31,36,42,49,57,68];
const pressure=[63,69,75,81,89,99,108,120,134,150];
export function relayFight(p,run={marks:[],ms:0,life:1}){
  if(!relayOpen(p))return null;
  const map=run.marks.length;
  if(map>=relayCount||!(run.life>0&&run.life<=1))return null;
  return {kind:'relay',run,map,level:map+1,boss:true,groups:[1],span:relaySeconds,
    name:acts[map].boss,hp:hpMillions[map]*1e6/enemies[3].hp,attack:pressure[map],
    boost:perfects(run.marks)*attackPercent};
}
export function relayHealing(g){
  if(!g.lane.defeat?.perfect||g.trial.level>=relayCount)return 0;
  return Math.min(g.status.max-g.hero.hp,Math.round(g.status.max*healPercent/100));
}
export function relayOutcome(g){
  const {run}=g.trial,won=g.state==='won',perfect=won&&g.lane.defeat?.perfect===true;
  const ms=run.ms+Math.max(1,Math.round(g.elapsed()*1000));
  const marks=won?[...run.marks,perfect]:run.marks;
  const total=g.status.max,hp=g.hero.hp,complete=marks.length===relayCount;
  const recovered=won?relayHealing(g):0;
  return {marks,ms,life:(hp+recovered)/total,won,complete,perfect,recovered,
    reason:g.reason,foe:g.name,left:Math.max(0,Math.ceil(g.boss.hp/g.boss.max*100))};
}

// Save on each victory. Reloading ends the chain but keeps the last earned seal.
// Compare by depth, then perfects, then time. Fastest clear is independent.
export function recordRelay(p,run,save){
  if(!relayOpen(p)||!run.won)return null;
  const {marks,ms}=run,candidate=readRelay({best:{marks,ms}}).best;
  if(!candidate)return null;
  const s=readRelay(p.relay),old=s.best,wasCrowned=crowned(s);
  const record=!old||(marks.length-old.marks.length||perfects(marks)-perfects(old.marks)||old.ms-ms)>0;
  const fast=marks.length===relayCount&&(!s.fastest||ms<s.fastest);
  if(record)s.best=candidate;
  if(fast)s.fastest=ms;
  if(!save({...p,relay:s}))return null;
  p.relay=s;
  return {record,fast,unlocked:!wasCrowned&&crowned(s)};
}
export function wearRelay(p,slot,save){
  if(!relayOpen(p)||!crowned(p.relay)||!['title','aura'].includes(slot))return false;
  const relay={...p.relay,[slot]:!p.relay[slot]},patch={relay};
  if(relay[slot]){
    patch.bounty={...p.bounty,[slot]:null};
    if(slot==='title')patch.endlessSeason={...p.endlessSeason,title:null};
  }
  if(!save({...p,...patch}))return false;
  Object.assign(p,patch);
  return true;
}
