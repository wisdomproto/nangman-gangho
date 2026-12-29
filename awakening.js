import {awakened,canAwaken,rankedArts,studyOrder} from './codex.js';
import {tier} from './masters.js';

// A form changes a learned art's attack, never its level, material cost or pairing.
export const forms=['base','focus','sweep'];
export const formLabels=['기본','집중','광역'];
export const paths={
  4:{
    focus:['삼룡합일','세 용이 두목 한 명을 우선 추적해요. 직격 피해가 20% 늘고 폭발 반경은 30% 줄어요.'],
    sweep:['군룡난무','첫 파동이 두 번에 걸쳐 퍼져요. 반경이 20% 늘고 주변 적도 직격의 83%를 받아요.']
  },
  48:{
    focus:['일검귀원','비검과 대검이 두목에게 모여요. 지목한 적에게 24% 더 강하고 타격 반경은 절반이에요.'],
    sweep:['유성검우','비검이 흩어지고 대검은 적들 머리 위에서 떨어져요. 반경이 25% 늘고 주변 피해는 18% 증가해요.']
  },
  50:{
    focus:['마심폭렬','세 갈래 균열이 두목에게 모여요. 적의 발밑을 여섯 번 타격하고 두 배 위력으로 폭발해요.'],
    sweep:['팔황겁화','네 갈래씩 두 차례 지면을 가르고 불길을 회수해요. 분화 반경이 15% 커지고 최대 8타는 그대로예요.']
  }
};
export function radiusFactor(id,key){
  if(id===4)return key==='focus'?.7:key==='sweep'?1.2:1;
  if(id===48)return key==='focus'?.5:key==='sweep'?1.25:1;
  if(id===50)return key==='focus'?.62:key==='sweep'?1.15:1;
  return 1;
}
export function directFactor(id,key){
  return key==='focus'?(id===4?1.2:id===48?1.24:1):1;
}
export const hasPath=(p,id)=>!!paths[id]&&awakened(p,id,tier(p,id));
// Prefer an art the player can customize now. If none qualify yet,
// point at a learned candidate before previewing the first locked art.
export function awakeningExample(p){
  const eligible=id=>canAwaken(p,id);
  const owned=rankedArts(p).filter(eligible);
  return owned.find(id=>hasPath(p,id))??owned.find(id=>awakened(p,id,tier(p,id)))??
    owned.find(id=>paths[id])??owned[0]??studyOrder.find(eligible);
}
export function artForm(p,id){
  const key=p.artForms?.[p.preset]?.[id];
  return key&&forms.includes(key)&&hasPath(p,id)?key:'base';
}
export function restoreForms(p){
  return p.decks.map((_,preset)=>{
    const clean={};
    for(const id of Object.keys(paths)){
      const key=artForm({...p,preset},+id);
      if(key!=='base')clean[id]=key;
    }
    return clean;
  });
}
export function chooseForm(p,id,key){
  if(!hasPath(p,id)||!forms.includes(key)||!p.decks[p.preset])return false;
  p.artForms??=p.decks.map(()=>({}));
  const chosen=p.artForms[p.preset];
  if(key==='base')delete chosen[id];
  else chosen[id]=key;
  return true;
}
