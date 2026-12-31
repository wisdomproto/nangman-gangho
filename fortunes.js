import {cleared} from './career.js';
import {accessible} from './chapter-unlocks.js';

export const fortunes=['cave','doctor','hermit','spirit'];
export const huntInterval=1500, discoveryChance=.15, guaranteedRoll=10;
export const spiritFriend=5;
export const openFortunes=p=>accessible(p,'fortunes');
// A discovery that was saved before the change can still be claimed.
export const fortuneBookOpen=p=>openFortunes(p)||(cleared(p)>=50&&!!p.encounters?.found.length);
export const hasFortune=(p,id)=>fortuneBookOpen(p)&&!!p.encounters?.done.includes(id);
export const nextFortune=p=>fortuneBookOpen(p)&&p.encounters?.found.findLast(id=>!p.encounters.done.includes(id));
export function readEncounters(data){
  const found=[...new Set(Array.isArray(data?.found)?data.found:[])].filter(id=>fortunes.includes(id));
  const count=(n,max)=>Number.isInteger(n)&&n>=0&&n<max?n:0;
  return {found,done:found.filter(id=>Array.isArray(data.done)&&data.done.includes(id)),
    kills:count(data?.kills,huntInterval),misses:count(data?.misses,guaranteedRoll)};
}

// Count real field kills only. Even a postponed duel leaves the other stories discoverable.
export function fieldFortune(p,random=Math.random){
  const s=p.encounters;
  if(!s||s.found.length===fortunes.length||!openFortunes(p)||++s.kills<huntInterval)return;
  s.kills=0;
  if(++s.misses<guaranteedRoll&&random()>=discoveryChance)return;
  const choices=fortunes.filter(id=>!s.found.includes(id));
  const id=choices[Math.floor(random()*choices.length)];
  s.found.push(id);s.misses=0;
  return id;
}

export function receiveFortune(p,id,save,duelWon=false){
  const s=p.encounters;
  if(!fortuneBookOpen(p)||!s?.found.includes(id)||s.done.includes(id)||id==='hermit'&&!duelWon)return false;
  const encounters={...s,done:[...s.done,id]};
  if(!save({...p,encounters}))return false;
  p.encounters=encounters;
  return true;
}
