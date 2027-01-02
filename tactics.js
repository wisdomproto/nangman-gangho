import {evolutions,evolvedKey} from './journey-scrolls.js';
import {validGear,sameGear,readGearPlans} from './gear-plans.js';
import {gearArts} from './gear-arts.js';
import {scrolls,paths as journeyModes} from './journey.js';
import {artForm} from './awakening.js';
import {experiencePatch} from './chapter-unlocks.js';
import {activeDeck,books,presetId,usable} from './codex.js';
export {usable,presetFor} from './codex.js';
import {pairs} from './links.js';
import {source} from './damage-source.js';
import {relayCount} from './relay.js';
import {partnerKeys} from './companions.js';

export const routes={
  hunt:'기본 사냥',gate:'관문 소탕',boss:'관문 보스',endless:'무한 연무대',
  gold:'황금전',xp:'연무탑',chase:'흑풍채',mine:'천철광산',archive:'장경각',
  journey:'강호행',bounty:'마교 잔당 추적전',career:'전직 시험',rival:'비무첩',hermit:'은둔 고수'
};
export const routeOf=(challenge,trial)=>trial?.kind==='relay'?'boss':trial?.fortune==='hermit'?'hermit':trial?.kind??(challenge?'gate':'hunt');
export function readRoutes(input){
  return Object.fromEntries(Object.keys(routes).filter(k=>presetId(input?.[k])).map(k=>[k,input[k]]));
}
// Routes and their equipment are applied together or not at all.
export function applyPlans(p,routes,gear,save){
  if(!Array.isArray(gear)||gear.length!==3)return false;
  const next=readGearPlans(p,gear);
  if(next.some((row,i)=>!row&&gear[i]!=null))return false;
  const patch={routes:readRoutes(routes),presetGear:next};
  if(Object.values(patch.routes).some(i=>usable(p,i)))patch.activities=experiencePatch(p,'setup');
  if(!save({...p,...patch}))return false;
  Object.assign(p,patch);
  return true;
}

const maxLogs=8;
const validKey=new Set([...evolutions.map(evolvedKey),...partnerKeys,...gearArts.map(a=>'set:'+a.id),...scrolls.flatMap((s,i)=>s.id==null?['journey:'+i]:[]),'basic','trance','counter','riposte','finisher','tempest','ascend','moon','signature','career',
  ...books.map((_,id)=>'art:'+id),...pairs.map(q=>'pair:'+q.id)]);
const positive=v=>Number.isFinite(v)&&v>=0;
function validPhase(s){
  return s&&presetId(s.preset)&&(s.wear==null||validGear(s.wear))&&typeof s.boss==='boolean'&&positive(s.time)&&positive(s.kills)&&positive(s.taken)&&
    Array.isArray(s.arts)&&s.arts.length<=8&&s.arts.every(id=>Number.isInteger(id)&&books[id])&&
    Array.isArray(s.rows)&&s.rows.length<=validKey.size&&s.rows.every(row=>Array.isArray(row)&&
      row.length===4&&validKey.has(row[0])&&row.slice(1).every(positive));
}
export function readHistory(input){
  if(!Array.isArray(input))return [];
  return input.slice(0,maxLogs).filter(r=>r&&Object.hasOwn(routes,r.route)&&
    (r.enhanced==null||Array.isArray(r.enhanced)&&r.enhanced.length<=4&&r.enhanced.every(k=>validKey.has(k)))&&
    typeof r.title==='string'&&typeof r.reason==='string'&&typeof r.won==='boolean'&&
    positive(r.time)&&positive(r.total)&&positive(r.kills)&&positive(r.counters)&&
    (r.left==null||positive(r.left))&&Array.isArray(r.phases)&&r.phases.length>0&&r.phases.length<=(r.relay===true&&r.route==='boss'?relayCount:4)&&
    r.phases.every(validPhase));
}

// Changing a form or link while hunting starts a new sample even with identical slots.
export function sameFormation(g){
  const old=g.phase;
  return sameGear(old.wear,g.loadout.wear)&&old.preset===g.loadout.preset&&old.signature===g.p.signature&&old.friend===g.p.friend&&old.path===g.p.path&&
    old.links===g.links.map(q=>q.id).join()&&
    old.arts.join()===activeDeck(g.loadout).filter(id=>id!=null).join()&&
    old.arts.every(id=>artForm(g.loadout,id)===(old.forms[id]??'base'));
}
export function newPhase(g,at){
  const arts=activeDeck(g.loadout).filter(id=>id!=null);
  const forms=Object.fromEntries(arts.map(id=>[id,artForm(g.loadout,id)]).filter(([,v])=>v!=='base'));
  return {at,kills:g.kills,taken:0,rows:new Map(),boss:!!g.boss,preset:g.loadout.preset,wear:g.loadout.wear.slice(),arts,forms,
    links:g.links.map(q=>q.id).join(),friend:g.p.friend,signature:g.p.signature,path:g.p.path};
}
export function trackDamage(phase,id,removed,impact,crit){
  if(removed<=0)return;
  const key=source(id,impact);
  let row=phase.rows.get(key);
  if(!row){row=[key,0,0,0];phase.rows.set(key,row)}
  row[1]+=removed;row[2]++;if(crit)row[3]++;
}
export function finishPhase(g,time){
  const {at,kills,taken,rows,boss,preset,wear,arts,forms}=g.phase;
  return {time:Math.max(0,time-at),kills:g.kills-kills,taken,boss,preset,wear:wear.slice(),arts,forms,rows:[...rows.values()].map(r=>r.slice())};
}
function title(g){
  const d=g.trial;
  if(!d)return (g.info.map+1)+'-'+g.info.stage+' '+(g.elite?g.name:g.info.act.name);
  if(d.kind==='relay')return '십대고수 연전';
  if(d.kind==='endless')return d.week==null?d.name:d.name+' · '+g.endless.rule.name;
  if(d.kind==='journey')return '강호행 · '+journeyModes[d.mode]+' '+d.level+'길 · '+d.name;
  if(d.kind==='career')return d.name+' · '+d.target;
  if(d.target)return routes[g.route]+' · '+d.target;
  return d.kind==='archive'?d.name+' · '+books[d.manual].name:d.name+' '+d.level+'층';
}
// Snapshot before rewards or returnField replace the active stage and enemies.
// Keep totals per source only. Reviving a gate continues the same attempt.
export function battleReport(g,won=false){
  const time=g.elapsed(),hunt=!g.lane;
  const phases=[...g.phases,finishPhase(g,time)];
  // Keep all rounds in one log slot. The previous report is an in-memory
  // reference, never part of the next saved report.
  if(g.relay){
    const prior=g.trial.run.report;
    phases[0].perfect=!!g.lane.defeat?.perfect;
    if(prior)phases.unshift(...prior.phases);
    const kills=phases.reduce((n,f)=>n+f.kills,0);
    return {title:title(g),route:'boss',relay:true,round:g.p.round,signature:g.p.signature,path:g.p.path,
      reason:won&&kills<relayCount?'중단':g.reason,won:won&&kills===relayCount,time:(prior?.time||0)+time,
      kills,total:relayCount,counters:phases.filter(f=>f.perfect).length,
      left:won?null:Math.ceil(Math.max(0,g.boss.hp)*100/g.boss.max),phases};
  }
  return {title:hunt?'기본 사냥':title(g),route:hunt?'hunt':g.trial?g.route:'gate',
    ...(g.trial?.kind==='xp'?{floor:g.trial.level,perfect:g.arena?.perfect||0,missed:g.arena?.missed||0}:{}),
    ...(g.travel?{enhanced:g.trial.picks.filter(i=>scrolls[i].id!=null).map(i=>'art:'+scrolls[i].id)}:{}),
    round:g.p.round,revived:!!g.lane?.revived,signature:g.p.signature,path:g.p.path,reason:g.reason,won,time:time-(hunt?g.phase.at:0),
    kills:phases.reduce((v,s)=>v+s.kills,0),total:hunt?0:g.total,counters:g.endless?.bursts??g.bounty?.breaks??g.arena?.counters??0,
    left:g.boss?Math.ceil(Math.max(0,g.boss.hp)*100/g.boss.max):null,phases};
}
export function rememberBattle(g,won){
  if(!g.phase||!g.lane)return;
  const report=battleReport(g,won);
  const previous=g.lastReport??(g.relay?g.trial.run.report:null);
  g.p.battleLog=[report,...g.p.battleLog.filter(r=>r!==previous)].slice(0,maxLogs);
  g.lastReport=report;
}
export function totals(phases){
  const sources=new Map();
  let time=0,taken=0,damage=0,hits=0,crits=0,kills=0;
  for(const part of phases){
    time+=part.time;taken+=part.taken;kills+=part.kills;
    for(const [key,n,count,crit] of part.rows){
      const entry=sources.get(key)??{key,damage:0,hits:0,crits:0};
      entry.damage+=n;entry.hits+=count;entry.crits+=crit;
      sources.set(key,entry);
      damage+=n;hits+=count;crits+=crit;
    }
  }
  return {damage,hits,crits,kills,time,taken,rows:[...sources.values()].sort((a,b)=>b.damage-a.damage)};
}
