import {tempered} from './codex.js';

// A single permanent unlock for each art, shared by every loadout.
export const transcendCost={cinders:3,stones:50000};
export const ascents={
  4:{name:'삼룡회천',note:'세 금룡이 아홉 번 물어뜯고 한 적에게 모여 세 번 더 공격해요.',cycle:4.7},
  48:{name:'천검성우',note:'첫 48자루에 이어 하늘에서 네 자루씩 여섯 번, 총 72자루가 날아가요.',cycle:4.65},
  2:{name:'육맥귀일',note:'관통한 여섯 빛줄기가 되돌아와 한 점에서 폭발해요.',cycle:2.12},
  3:{name:'구일겁화',note:'아홉 폭발 자리에 불길이 남아 2초간 5회 타격해요. 두 곳까지 중첩돼요.',cycle:3.45},
  50:{name:'천마강림',note:'발을 구르는 순간 거대한 천마가 함께 내리쳐 주변 적을 강타해요.',cycle:3.1}
};
export const hasTranscendence=(p,id)=>!!(ascents[id]&&p.transcended?.includes(id)&&tempered(p,id));
export const canTranscend=(p,id)=>!!(Number.isInteger(id)&&ascents[id]&&tempered(p,id)&&
  !p.transcended?.includes(id)&&p.cinders>=transcendCost.cinders&&p.stones>=transcendCost.stones);
export function transcend(p,id){
  if(!canTranscend(p,id))return false;
  p.cinders-=transcendCost.cinders;
  p.stones-=transcendCost.stones;
  (p.transcended??=[]).push(id);
  return true;
}
