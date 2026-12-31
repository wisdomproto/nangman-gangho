// Render policy only. Combat, timers, targeting and loot always use the same ticks.
export const restDelay=60_000;
const frame=1000/30;
// The background strip under an open menu does not need high-refresh
// presentation. Inputs, previews, simulation and the timing gauge are separate.
export function menuPacer(){
  let next=0;
  return (now,browsing)=>{
    if(!browsing){next=0;return true}
    if(now+1<next)return false;
    next=next&&now-next<frame?next+frame:now+frame;
    return true;
  };
}
export function huntPacer(){
  let lastInput=null,next=0,saving=false;
  function wake(now){
    lastInput=now;next=0;saving=false;
  }
  return {
    wake,
    get saving(){return saving},
    due(now,eligible,interrupt=false){
      if(!eligible||lastInput==null||now<lastInput){wake(now);return true}
      if(interrupt||now-lastInput<restDelay){saving=false;next=0;return true}
      saving=true;
      if(now+1<next)return false;
      // Preserve cadence at 60, 90, 120 and 144 Hz without catch-up bursts.
      next=next&&now-next<frame?next+frame:now+frame;
      return true;
    }
  };
}

// Count visible actors, not every sleeping group in the chapter. Retain
// a busy tier briefly so a changing camera can't toggle it on every frame.
export function detailLevel(previous,now,count,effects,slow,resting=false){
  const busy=count>=105||effects>=175?3:count>=58||effects>=95?2:count>=25||effects>=48?1:0;
  const target=Math.max(busy,slow,resting?1:0);
  if(target>=previous.level){
    previous.level=target;
    previous.until=now+.55;
  }else if(now>=previous.until||now<previous.until-1){
    previous.level--;
    previous.until=now+.38;
  }
  return previous.level;
}

const caps=[
  {numbers:Infinity,accents:4,lights:8,ghosts:2,motes:19},
  {numbers:14,accents:3,lights:6,ghosts:2,motes:12,mist:12,spark:14,crater:8,coin:20,contact:24,shatter:16},
  {numbers:9,accents:2,lights:4,ghosts:1,motes:7,mist:6,spark:7,crater:5,coin:12,contact:14,shatter:10},
  {numbers:6,accents:1,lights:2,ghosts:0,motes:3,mist:3,spark:4,crater:3,coin:7,contact:9,shatter:6}
];
export const limits=level=>caps[level]||caps[0];

// Never drop a projectile, death pose, warning, or primary area effect.
// Once an overlapping cosmetic is skipped, don't flash it back mid-flight.
const cosmetics=new Set(['mist','spark','crater','coin','contact','shatter']);
const suppressed=new WeakSet();
export function simplifyEffects(effects,level,visible){
  if(!level)return;
  const cap=limits(level),counts=Object.create(null);
  for(const f of effects){
    if(!cosmetics.has(f.type)||suppressed.has(f)||f.essential||f.boss||f.actor?.boss||!visible(f))continue;
    const n=counts[f.type]=(counts[f.type]||0)+1;
    if(n>cap[f.type])suppressed.add(f);
  }
}
export const skipped=f=>suppressed.has(f);
