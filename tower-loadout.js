import {activeDeck,presetFor} from './codex.js';
import {gearFor,unlockedGear} from './gear-plans.js';
import {fullSet} from './gear-arts.js';
import {stats,attackRate} from './battle-stats.js';
import {activePairs} from './links.js';
import {artRole} from './masters.js';

// Compare actual attack, crit and cooldown on the tower preset. Do not trade
// a four-piece effect or a stronger build for a higher item grade.
export function towerWeapon(p){
  const preset=presetFor(p,'xp'),wear=gearFor(p,preset);
  if(fullSet(wear))return;
  const profile={...p,preset,wear};
  const current=stats(profile),from=wear[0];
  let best=attackRate(current),weapon=from;
  for(const [id,amount] of p.bag[0].entries()){
    if(!amount||id===from||!unlockedGear(p,id))continue;
    const next=stats({...profile,wear:[id,...wear.slice(1)]});
    const value=attackRate(next);
    if(value>best&&next.strength>=current.strength){best=value;weapon=id}
  }
  if(weapon===from)return;
  return {preset,weapon,from,fixed:wear!==p.wear};
}

// For a fixed preset only that preset's weapon changes. The normal equip
// action still owns all changes to the player's shared equipment.
export function towerWeaponChange(p,plan){
  const preset=presetFor(p,'xp'),wear=gearFor(p,preset);
  if(plan.preset!==preset||plan.fixed!==(wear!==p.wear))return;
  if(wear[0]===plan.weapon)return {...plan,done:true};
  if(wear[0]!==plan.from||!p.bag[0][plan.weapon]||!unlockedGear(p,plan.weapon))return;
  return {...plan,done:false};
}

// Never split an active pair or swap out a duelling art. Taiji's circle
// hits fewer times against a single opponent than it does against a crowd.
export function towerFormation(p){
  const preset=presetFor(p,'xp'),profile={...p,preset};
  const deck=activeDeck(profile),links=activePairs(profile);
  let replace=deck.indexOf(null);
  if(replace<0){
    const safe=id=>!links.some(q=>q.id===id||q.partner===id);
    replace=deck.findIndex(id=>id===0&&safe(id));
    if(replace<0)replace=deck.findIndex(id=>artRole(id)==='소탕'&&safe(id));
  }
  return {preset,deck,replace};
}
export function towerArt(p,floor){
  const {deck,replace}=towerFormation(p);
  if(replace<0)return;
  const ready=id=>p.owned[id]&&p.autoArts[id];
  const core=[26,30]; // 탄지신통, 어검술
  const missing=core.find(id=>ready(id)&&!deck.includes(id));
  if(missing!=null)return missing;
  if(floor===19&&core.some(id=>ready(id)&&deck.includes(id)))return;
  return [38,48,42,46,51,34,20,14].find(id=>ready(id)&&!deck.includes(id));
}
