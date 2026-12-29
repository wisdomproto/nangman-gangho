import {validGear,sameGear,readGearPlans} from './gear-plans.js';
import {gearArts} from './gear-arts.js';
import {scrolls,paths as journeyModes} from './journey.js';
import {artForm} from './awakening.js';
import {activeDeck,books} from './codex.js';
import {pairs} from './links.js';
import {source} from './damage-source.js';
import {partnerKeys} from './companions.js';

export const routes={
  hunt:'기본 사냥',gate:'관문 소탕',boss:'관문 보스',endless:'무한 연무대',
  gold:'황금전',xp:'연무탑',chase:'흑풍채',mine:'천철광산',archive:'장경각',
  journey:'강호행',bounty:'마교 잔당 추적전',career:'전직 시험',rival:'비무첩',hermit:'은둔 고수'
};
export const routeOf=(challenge,trial)=>trial?.fortune==='hermit'?'hermit':trial?.kind??(challenge?'gate':'hunt');
const presetId=n=>Number.isInteger(n)&&n>=0&&n<3;
export function readRoutes(input){
  return Object.fromEntries(Object.keys(routes).filter(k=>presetId(input?.[k])).map(k=>[k,input[k]]));
}
export function usable(p,n){
  return presetId(n)&&activeDeck({...p,preset:n}).some(id=>id!=null&&p.owned[id]);
}
// Never move the selected tab. Only the combat view follows this rule.
export function presetFor(p,route){
  const id=p.routes?.[route];
  if(usable(p,id))return id;
  return route==='boss'?presetFor(p,'gate'):p.preset;
}

// Routes and their equipment are applied together or not at all.
export function applyPlans(p,routes,gear,save){
  if(!Array.isArray(gear)||gear.length!==3)return false;
  const next=readGearPlans(p,gear);
  if(next.some((row,i)=>!row&&gear[i]!=null))return false;
  const patch={routes:readRoutes(routes),presetGear:next};
  if(!save({...p,...patch}))return false;
  Object.assign(p,patch);
  return true;
}

const maxLogs=8;
const validKey=new Set([...partnerKeys,...gearArts.map(a=>'set:'+a.id),...scrolls.flatMap((s,i)=>s.id==null?['journey:'+i]:[]),'basic','counter','tempest','ascend','moon','signature','career',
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
    (r.left==null||positive(r.left))&&Array.isArray(r.phases)&&r.phases.length>0&&r.phases.length<=4&&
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
  return {title:hunt?'기본 사냥':title(g),route:hunt?'hunt':g.trial?g.route:'gate',
    ...(g.travel?{enhanced:g.trial.picks.filter(i=>scrolls[i].id!=null).map(i=>'art:'+scrolls[i].id)}:{}),
    round:g.p.round,revived:!!g.lane?.revived,signature:g.p.signature,path:g.p.path,reason:g.reason,won,time:time-(hunt?g.phase.at:0),
    kills:phases.reduce((v,s)=>v+s.kills,0),total:hunt?0:g.total,counters:g.endless?.bursts??g.bounty?.breaks??g.arena?.counters??0,
    left:g.boss?Math.ceil(Math.max(0,g.boss.hp)*100/g.boss.max):null,phases};
}
export function rememberBattle(g,won){
  if(!g.phase||!g.lane)return;
  const report=battleReport(g,won);
  g.p.battleLog=[report,...g.p.battleLog.filter(r=>r!==g.lastReport)].slice(0,maxLogs);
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
