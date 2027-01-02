// Passes buy a successful clear. The gate checks the balance on entry, but
// does not debit on a failed run, a retreat or an interrupted loading screen.
export const passInterval=4*3600000;
// The first formation and first daily allowance unlock together after 2-10.
const freeChapters=2;
export const formationLevel=p=>Math.max(0,Math.min(20,10*(p.round-1)+1+Math.floor(p.step/10))-freeChapters);
const price=level=>level?Math.ceil((level+freeChapters)/2):0;
export const passCost=p=>price(formationLevel(p));
export const passStage=p=>Math.floor(p.step/10)+1+'-'+(p.step%10+1);
export const dailyPasses=p=>5*passCost(p);
export const adPasses=dailyPasses;
export const adWait=(p,time=Date.now())=>Math.max(0,(p.activities.passAdAt||0)-time);

export function restorePasses(p){
  const a=p.activities;
  if(!a.passVersion){
    // The old, permanent stamps were progress markers. Give returning
    // players two entries plus one per stamp, even on the second journey.
    const stamps=Math.min(7,a.seals||0);
    a.seals=passCost(p)?passCost(p)*(2+stamps):stamps;
    a.citadel=Math.max(0,formationLevel(p)-1);
    a.passVersion=1;
    if(a.practice?.event==='seal')delete a.practice;
  }
}

// A chapter unlocks one formation. Replaying a cleared formation always
// works, including at zero balance. Only the first win earns the bonus.
const durability=[72,280,760,1850,4000,9500,19500,38500,
  76500,99000,121000,154000,201000,251000,327000,416000,535000,712000];
export function citadel(p,level){
  const a=p.activities,best=a.citadel||0,cap=Math.min(best+1,formationLevel(p));
  level??=a.failedFormation===cap&&cap>1?cap-1:cap;
  if(!Number.isInteger(level)||level<1||level>cap)return null;
  const first=level>best,size=5+Math.min(8,Math.floor((level+freeChapters)/2));
  return {kind:'citadel',name:'철패진',level,first,amount:(first?4:2)*price(level),
    groups:[size,size+1,size+2],span:30,hp:durability[level-1],attack:.55*(level+freeChapters)**1.6,
    goal:'세 겹의 진을 돌파하세요',help:'바늘이 금빛에 닿을 때 파진을 누르세요. 적을 한곳에 모아 호신강기를 깨뜨려요.'};
}

export function payFormation(p,run){
  const d=citadel(p,run.level);
  if(!d||run.kind!==d.kind||run.first!==d.first)return 0;
  const a=p.activities;
  if(d.first)a.citadel=d.level;
  if(a.failedFormation===d.level)delete a.failedFormation;
  a.seals+=d.amount;
  return d.amount;
}
