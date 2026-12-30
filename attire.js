import {skins} from './codex.js';

// A choice is purely cosmetic. The active school, trial gear and realm
// remain the authority for all combat calculations.
export const robes=[
  {school:'무인',skin:0,ink:'#65edac',names:['매화 소협','청죽 매듭','청죽 협객','비취 유협','벽림검수','죽림은사','청연선인']},
  {school:'검객',skin:1,ink:'#64eaff',names:['설산 검객','빙정 검객','설화 검사','한빙 검호','창천검주','천상검성','만검귀일']},
  {school:'권사',skin:2,ink:'#ff994c',names:['적호 권사','적호 금관','화염 권사','열화 권호','홍련권왕','염제','불멸투신']},
  {school:'도사',skin:0,ink:'#d2a6ff',names:['자하 도사','초승달 도사','자운 도인','월하진인','태음도군','월궁천사','구천신선']}
];
export const autoLook='auto';
export const looks=robes.flatMap(({skin,school,names,ink},path)=>
  names.map((name,rank)=>({id:path*7+rank,path,rank,skin,school,name,ink})));
export const originals=skins.map(({name},skin)=>({id:28+skin,path:-1,rank:0,skin,school:'기본',name,ink:'#ffe39e'}));
export const collection=[...looks,...originals];
export const jobLook=(path,rank)=>looks[(robes[path]?path:0)*7+Math.max(0,Math.min(6,Math.trunc(rank)||0))];
export const liveLook=p=>jobLook(p.path,p.rank);
export function unlockedLook(p,look){
  return !!look&&(look.path<0||look.rank<=(p.rank||0)&&
    (!look.path||p.path===look.path||p.career?.legacy===look.path||p.career?.levels?.[look.path-1]>0));
}
export function appearance(p){
  if(p==null)return originals[0];
  if(collection[p.id]===p)return p;
  if(typeof p==='number')return originals[p]??originals[0];
  const pinned=Number.isInteger(p.look)&&collection[p.look];
  if(unlockedLook(p,pinned))return pinned;
  if(p.look===undefined&&originals[p.skin]&&p.skin)return originals[p.skin];
  return liveLook(p);
}
export function restoreLook(p,prior){
  // Preserve a classic outfit that the player explicitly picked before growth existed.
  if(!originals[p.skin]||!Number.isInteger(p.skin))p.skin=0;
  p.look=prior.look===undefined&&p.skin?originals[p.skin].id:
    Number.isInteger(prior.look)&&unlockedLook(p,collection[prior.look])?prior.look:autoLook;
}
export function wearLook(p,id,save){
  const chosen=id===autoLook?liveLook(p):Number.isInteger(id)&&collection[id];
  if(!unlockedLook(p,chosen))return false;
  const change={look:id,skin:chosen.skin};
  if(!save({...p,...change}))return false;
  Object.assign(p,change);return true;
}
export const aspectArt=['gauntlets','vestments','mantles','silk-flame'];
export const greatRealm=look=>look.path>=0&&look.rank===6;
export const noTrim=look=>look.path<0||look.id===0;
export function lookNote({path,rank}){
  if(path<0)return '처음 모습 그대로 입어요.';
  const weapon=['비취 잎','비검','화염 권갑','호신부'][path];
  const halo=['청죽 화관','빙륜','불사조','월륜'][path];
  return [!path?'매화 산문을 떠난 연우':weapon+' · '+['','설백 검복','흑금 무복','자색 도포'][path],
    ['청죽','빙정','적호','초승달'][path]+' 머리 장식','금실을 수놓은 망토','바람을 가르는 옷자락과 잔상',
    weapon+'의 기운이 강해져요.',halo+'의 기운이 몸을 감싸요.','공중부양과 '+halo+'의 빛'][rank];
}
