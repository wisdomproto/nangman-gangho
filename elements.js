// Elemental state is local to each spawned enemy. These are Gangho tuning
// values, independent of the source game's internal units and resistances.
export const fire=new Set([3,37,44,45,49,50]);
export const electric=new Set([32,42,52,53]);
export const frost=new Map([[27,.78],[43,.66]]);
export function hitMark(id){
  return fire.has(id)?'火':electric.has(id)?'雷':frost.has(id)?'氷':'';
}
const tick=.5;
export function statusText(id){
  if(fire.has(id))return '화상 · 0.5초마다 최근 강한 타격의 6%씩 3회. 다시 맞으면 시간이 갱신돼요.';
  if(frost.has(id))return '빙결 · 일반 적의 행동을 '+frost.get(id)+'초 멈춰요. 두목은 얼지 않아요.';
  if(electric.has(id))return '감전 · 1.2초 안에 다음 직접 타격의 피해가 12% 늘어요.';
  return '';
}
export function onContact(g,e,id,base,link){
  const t=g.time;
  if(e.shocked>t){
    e.shocked=0;
    g.visual('spark',e,.185,{size:e.size*1.9});
  }
  if(electric.has(id))e.shocked=t+1.2;
  if(frost.has(id)&&!e.boss){
    if(!(e.frozen>t))e.frostAt=t;
    e.frozen=t+frost.get(id);
    e.stun=Math.max(e.stun,e.frozen);
    e.moving=false;e.cast=null;e.slide=null;e.recoil=null;
  }
  if(e.frozen>t){e.slide=null;e.recoil=null}
  if(fire.has(id)&&e.hp>0){
    // Preserve the next tick on refresh. Rapid hits must never suppress a tick
    // or create a separate repeating timer for each overlapping eruption.
    const b=e.burn;
    if(!b||base>=b.base)e.burn={base,id,link,left:3,next:b?.next??t+tick};
    else b.left=3;
  }
}
export function shatter(g,e,defeated){
  if(!e.frozen)return false;
  e.frozen=0;
  g.visual('shatter',e,defeated?.49:.33,{size:e.size,defeated});
  g.sound('shatter');
  return true;
}
export function updateElements(g,e){
  if(e.frozen&&e.frozen<=g.time)shatter(g,e,false);
  const burn=e.burn;
  if(burn&&g.time+1e-7>=burn.next){
    burn.next+=tick;
    if(--burn.left===0)e.burn=null;
    g.damage(e,burn.base*.06,burn.id,{periodic:true,burnLink:burn.link});
  }
}
