import {atlas,releaseArt} from './actors.js';
import {edgeTier} from './temper.js';
import {chainSheets} from './resonance.js';
import {acts,skins} from './codex.js';
import {formSheets} from './forms.js';
import {foeSheet} from './foes.js';
import {chiefStance,keeperStance} from './stances.js';
import {furySheets} from './fury.js';
import {floorSheet,heavyArt,sceneSheets} from './breakage.js';
import {foeArt} from './keepers.js';
import {raidFiles,raiders} from './raiders.js';
import {partners} from './companions.js';
import {tranceSheet} from './trance-art.js';
import {trimAscents} from './transcendent-art.js';

// Night is also used by the endless arena and its live menu illustration.
const backdrops=new Set(acts.map(a=>a.map).filter(name=>name!=='night'));
// A fresh run needs none of these high-resolution atlases. Warm them
// once at the forge/lesson that enables them, before the next combat.
export const growthSheets=['temper-steel','temper-wave','chain-storm','chain-cinder'];
export function heavyFloor(p,map){
  if(p?.decks?.[p.preset]?.some(heavyArt))return floorSheet(map);
}
export function unlockedSheets(p){
  const sheets=new Set(chainSheets(p));
  for(const index of [0,4,5]){
    const n=edgeTier(p.forge?.[index]);
    if(!n)continue;
    sheets.add('temper-steel');
    sheets.add(n===4?'chain-cinder':'temper-wave');
  }
  return [...sheets];
}
export const sharedArt=key=>!backdrops.has(key)&&!growthSheets.includes(key);
export function dungeonArt(kind){
  if(kind==='citadel')return ['expeditions'];
  if(kind==='archive')return [foeSheet(1),foeArt(1)];
  return [...raidFiles(kind),kind==='chase'||kind==='mine'?'expeditions':'arenas'];
}
const dungeonSheets=['arenas','expeditions',...Object.keys(raiders).flatMap(raidFiles)];
export function releaseOtherMaps(map){
  for(const key of backdrops)if(key!==acts[map]?.map)releaseArt([key]);
  const keep=map==null?[]:sceneSheets(map);
  for(const key of Object.keys(atlas))if(/^(breach|squall)-/.test(key)&&!keep.includes(key))releaseArt([key]);
  for(let i=0;i<acts.length;i++)if(i!==map)releaseArt([foeSheet(i),foeArt(i),chiefStance(i),keeperStance(i),...furySheets(i)]);
}

// Run after settling back into ordinary hunting, or pass null on exit. HD packs have a
// separate request lifecycle in hd-effects, including in-flight cancellation.
export function trimHuntAssets(g,skin,ascents){
  const {p={},info,pet}=g||{};
  releaseOtherMaps(info?.map);
  releaseArt(dungeonSheets);
  releaseArt(['gate-beasts','armory-fist','armory-blade','chief-a','chief-b','duel-1','duel-2','duel-3']);
  const rival=p.signature==null?null:'rivals-'+Math.floor(p.signature/6);
  const partner=pet&&'party-'+partners[pet.id].key;
  const returning=g?.growthAt!==undefined&&g.time-g.growthAt<1.16;
  const floor=heavyFloor(g?.loadout||p,info?.map);
  if(!g)releaseArt(['field-army','field-guests','raid-waves']);
  for(const key of Object.keys(atlas)){
    if(/^(fury|wrath|glare|ruin|wreck|squall|turn)-/.test(key)||key.startsWith('breach-')&&key!==floor||
      key.startsWith('rise-')&&!returning||
      key.startsWith('rare-')&&key!=='rare-'+g?.hunt?.event?.kind&&key!=='rare-'+g?.fieldClock?.wait?.kind||
      key.startsWith('stance-')||key.startsWith('rivals-')&&key!==rival||
      key.startsWith('party-')&&key!==partner&&(!partner||key!=='party-effects')||
      key.startsWith('trance-')&&key!==tranceSheet(p.path))releaseArt([key]);
  }
  for(let i=0;i<skins.length;i++)if(i!==skin)releaseArt(formSheets(i));
  trimAscents(ascents,g?.links?.some(q=>q.id===44));
}
