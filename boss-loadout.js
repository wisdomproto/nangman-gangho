import {activeDeck,canFuse,presetFor,requirements} from './codex.js';
import {tier} from './masters.js';
import {activePairs,neededSlots,pairLevel,pairs} from './links.js';
import {gearArts,fullSet,isRelic} from './gear-arts.js';
import {gearFor,setPieces,spareCount,unlockedGear} from './gear-plans.js';
import {stats,attackRate} from './battle-stats.js';

// Work backwards from one missing piece. Every intermediate output is
// consumed by its parent, so only the listed copies leave the bag.
function ingredients(p,target){
  const cost=[];
  for(let slot=0;slot<4;slot++){
    if(p.bag[slot][target])continue;
    if(isRelic(target))return;
    let needed=3;
    for(let id=target-1;needed;id--){
      if(id<0||!canFuse(id,needed,p.level))return;
      const count=Math.min(needed,Math.max(0,spareCount(p,slot,id)));
      if(count>0)cost.push({slot,id,count});
      needed=(needed-count)*3;
    }
  }
  return cost;
}
function chooseSet(p,preset){
  const wear=gearFor(p,preset);
  if(fullSet(wear))return;
  const base={...p,preset,wear},before=stats(base);
  let best=attackRate(before),plan;
  for(const {id} of gearArts){
    if(!unlockedGear(p,id))continue;
    const cost=ingredients(p,id);
    if(!cost)continue;
    const next=stats({...base,wear:setPieces(id)}),rate=attackRate(next);
    if(next.strength<before.strength||rate<=best)continue;
    best=rate;
    plan={id,preset,from:wear.slice(),fixed:wear!==p.wear,cost};
  }
  return plan;
}

// Single-target follow-ups to the tower deck. Keep its linked arts,
// 탄지신통 and the player's automatic casting preferences intact.
const finishers=[26,30,2,22].map(id=>pairs.find(q=>q.id===id));
function choosePair(p,preset){
  const profile={...p,preset},deck=activeDeck(profile),links=activePairs(profile);
  const linked=new Set(links.flatMap(q=>[q.id,q.partner]));
  if(links.some(q=>q.id===26||q.id===30))return;
  for(const q of finishers){
    const ids=[q.id,q.partner];
    if(!ids.every(id=>p.owned[id]&&p.autoArts[id]&&!linked.has(id))||!ids.some(id=>deck.includes(id)))continue;
    const need=neededSlots(profile,q);
    const spare=deck.filter(id=>id!=null&&id!==26&&!linked.has(id)&&!ids.includes(id))
      .sort((a,b)=>tier(p,a)-tier(p,b));
    if(need>spare.length||(need&&tier(p,spare[0])>tier(p,ids.find(id=>!deck.includes(id)))))continue;
    const missing=q.need-pairLevel(p,q);
    let upgrade=null;
    if(missing>0){
      if(missing>1)continue;
      const options=ids.map(art=>({art,...requirements(p,art)})).filter(r=>r.ready)
        .sort((a,b)=>a.left-b.left||a.need-b.need);
      if(!options.length)continue;
      const {art,level,have,left,fund}=options[0];
      upgrade={art,level,have,left,fund};
    }
    return {id:q.id,preset,from:deck.slice(),removed:spare.slice(0,need),upgrade};
  }
}

export function bossPlan(p,event){
  const preset=presetFor(p,'boss');
  if(event==='bossSet')return chooseSet(p,preset);
  if(event==='bossPair')return choosePair(p,preset);
}
export function bossPreparation(p){
  for(const event of ['bossSet','bossPair']){
    if(p.activities.journey[event+'Done'])continue;
    const plan=bossPlan(p,event);
    if(plan)return {event,plan,goal:1,finalBoss:true};
  }
}

// Cheap HUD check. A manual equipment/formation edit can satisfy the
// order or invalidate it. An obsolete plan must never block a challenge.
const sameSlots=(a,b)=>Array.isArray(a)&&a.length===b.length&&b.every((id,i)=>id===a[i]);
export function bossState(p,job){
  const {plan,event}=job,preset=presetFor(p,'boss');
  if(event==='bossSet'){
    const wear=gearFor(p,preset);
    if(fullSet(wear))return 1;
    if(!plan||preset!==plan.preset||!sameSlots(plan.from,wear)||plan.fixed!==(wear!==p.wear))return -1;
    if(!unlockedGear(p,plan.id)||!Array.isArray(plan.cost))return -1;
    const cost=ingredients(p,plan.id);
    if(!cost||cost.length!==plan.cost.length||cost.some(({slot,id,count},i)=>
        plan.cost[i].slot!==slot||plan.cost[i].id!==id||plan.cost[i].count!==count))return -1;
    return 0;
  }
  const profile={...p,preset};
  if(activePairs(profile).some(q=>q.id===plan?.id))return 1;
  if(!plan||preset!==plan.preset||!sameSlots(plan.from,activeDeck(profile)))return -1;
  const q=finishers.find(q=>q.id===plan.id);
  if(!q||!p.autoArts[q.id]||!p.autoArts[q.partner])return -1;
  if(plan.upgrade){
    const {art,level,have}=plan.upgrade,r=requirements(p,art);
    if(!r.ready||r.level!==level||r.have!==have)return -1;
  }
  return 0;
}
