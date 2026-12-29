import {gearArts,isRelic} from './gear-arts.js';
import {accessible} from './chapter-unlocks.js';

// A null entry follows the equipment screen. Fixed entries remember item IDs,
// so a later enhancement still applies and multiple decks can share one copy.
export const sameGear=(a,b)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((id,s)=>id===b[s]);
export const validGear=wear=>Array.isArray(wear)&&wear.length===4&&
  [0,1,2,3].every(s=>Number.isInteger(wear[s])&&!!gearArts[wear[s]]);
export const unlockedGear=(p,id)=>Number.isInteger(id)&&!!gearArts[id]&&(!isRelic(id)||accessible(p,'asura'));
export const ownsGear=(p,wear)=>validGear(wear)&&wear.every((id,s)=>unlockedGear(p,id)&&p.bag[s][id]>0);
export const setPieces=id=>[id,id,id,id];

export function readGearPlans(p,input){
  return [0,1,2].map(i=>Array.isArray(input)&&ownsGear(p,input[i])?input[i].slice():null);
}
export function gearFor(p,i){
  const fixed=p.presetGear?.[i];
  return ownsGear(p,fixed)?fixed:p.wear;
}
export const reserved=(p,s,id)=>p.presetGear?.some(row=>row?.[s]===id)??false;
export const spareCount=(p,s,id)=>p.bag[s][id]-Number(p.wear[s]===id||reserved(p,s,id));
