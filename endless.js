// A survival run has a single continuous combat phase. Crossing a wave never
// invalidates a bolt, a persistent skill or a previously selected target.
import {W,H,clamp} from './terrain.js';
import {seasonFor,weekAt,conditionFor,honors} from './endless-season.js';
import {onSlain,invade,eliteInterval} from './endless-powers.js';
export {readBest} from './endless-season.js';

const x=W/2,y=H/2;
export const waveSize=200,chargeCost=50,crowdLimit=224;
export const startingPacks=8,packSize=8;
export const foeSizes=[42,44,62];
export const invadingRegion=map=>map===9?7:9;
export const endlessTrial={kind:'endless',name:'무한 연무대',span:Infinity,groups:[0],enter:open};
export const weeklyTrial=(now)=>({...endlessTrial,name:'주간 연무대',week:weekAt(now)});
export const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
export const waveOf=kills=>1+Math.floor(kills/waveSize);
export function finishEndless(g,now){
  const {kills,endless:s,p}=g,season=seasonFor(p,now);
  const weekly=s.week!=null,expired=weekly&&s.week!==season.week;
  const previous=weekly?season.best:p.endlessBest;
  const run={kills,peak:s.peak,time:g.elapsed()};
  const record=!expired&&kills>(previous?.kills??0);
  const unlocked=honors.filter(t=>season.high<t.goal&&kills>=t.goal);
  if(record){
    if(weekly)season.best=run;
    else p.endlessBest=run;
  }
  season.high=Math.max(kills,season.high);
  p.endlessSeason=season;
  return {...run,previous,record,weekly,week:s.week,expired,unlocked,bursts:s.bursts,rages:s.rages,defeated:s.defeated,preset:g.loadout.preset};
}

function open(g){
  const l=g.lane;
  const week=g.trial.week,rule=week==null?{}:conditionFor(week);
  g.endless={week,rule,raging:0,ascended:0,chain:0,rages:0,arrivals:0,defeated:0,
    cost:rule.charge||chargeCost,wave:1,peak:0,charge:0,bursts:0,ready:l.entry,pack:0,next:l.entry,
    attack:.44,grid:[],sparks:new Float64Array(32*32)};
  l.midY=y;
  g.info.crowd=9;
  Object.assign(g.hero,{x,y,angle:Math.PI/2,stride:0,guard:l.entry+1});
  g.camera={x,y};
  g.cooldown=l.entry+.03;
  // Eight advancing ranks, already visible when the curtain rises.
  for(let i=0;i<startingPacks;i++)reinforce(g,packSize,true);
}

export function confine(g,p){
  const hero=p===g.hero;
  p.x=clamp(p.x,x-(hero?288:550),x+(hero?288:550));
  p.y=clamp(p.y,y-(hero?228:550),y+(hero?228:550));
}

function reinforce(g,count,opening=false){
  const s=g.endless,pack=s.pack++,wave=s.wave;
  // Alternate a spiral, pincers and flanking columns. A pack is a wedge
  // with a shared heading, so broad cuts can catch the whole front row.
  const pattern=(wave-1)%3;
  const angle=opening?pack*Math.PI/4:pattern===1?pack*Math.PI+.16*pack:
    pattern===2?pack*Math.PI/2+.45*Math.sin(pack*.6):pack*2.4;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const distance=opening?230:Math.max(373,210+(g.hero.x-x)*dx+(g.hero.y-y)*dy);
  const pressure=wave-1;
  const life=20*1.145**pressure*(s.rule.health||1);
  const width=opening?4:5;
  for(let i=0;i<count;i++){
    const lateral=(i%width-(width-1)/2)*34+(Math.random()-.5)*12;
    const radial=distance+Math.floor(i/width)*36+Math.abs(lateral)*.28+Math.random()*11;
    const heavy=(i===0&&pack%3===0)||(wave>=5&&i===width);
    const kind=heavy?2:i===3?1:0;
    const e=g.spawn({x:x+dx*radial*.94-dy*lateral,y:y+dy*radial*1.18+dx*lateral},kind,false);
    if(pattern===1){e.sheet='foes';e.type=kind}
    else e.region=pattern===2?invadingRegion(g.info.map):g.info.map;
    e.footSoldier=kind!==2;
    e.r=[13,14,19][kind];e.size=foeSizes[kind];
    e.hp=e.max=Math.ceil(life*[1,.94,2.8][kind]);
    e.speed*=(1.54+Math.min(1.18,pressure*.1))*(kind===2?1.26:1)*(s.rule.speed||1);
    e.arrived=g.time;
  }
  g.total+=count;
}

// Coalesce simultaneous overlapping impact flashes, never damage or reactions.
export function showSpark(g,e){
  const index=Math.floor(e.y/60)*32+Math.floor(e.x/60);
  const sparks=g.endless.sparks;
  if(sparks[index]>g.time)return false;
  sparks[index]=g.time+.095;
  return true;
}

export function endlessKill(g,impact,e){
  const s=g.endless;
  s.peak=Math.max(s.peak,g.sweep?.count??1);
  onSlain(g,e);
  // Kills from the shock wave count toward the score, never its own charge.
  if(impact?.credit!=='tempest')s.charge=Math.min(s.cost,s.charge+1);
  if(g.kills%waveSize===0){
    s.wave++;
    const gained=Math.min(g.status.max-g.hero.hp,Math.round(g.status.max*.12));
    g.hero.hp+=gained;
    if(g.kills%eliteInterval!==0&&gained>0&&!(g.time<s.notice))g.notify(s.wave+'차 공세  ·  체력 +'+gained,.86);
  }
}

export const waveRadius=age=>400*clamp(age/.39,0,1);
export function advanceEndless(g){
  const s=g.endless,t=g.time;
  // Attack pressure keeps rising even if a heavily defensive build stalls.
  s.attack=.44*1.11**(s.wave-1+g.elapsed()/16)*(s.rule.attack||1);
  if(s.charge>=s.cost&&t>=s.ready){
    s.charge-=s.cost;s.bursts++;s.ready=t+1;
    s.pulse=g.visual('tempest',g.hero,.68,{under:true});
    g.sound('cast',17);
    if(!g.reducedMotion)g.shake=Math.max(g.shake,4.5);
  }
  const pulse=s.pulse;
  if(pulse){
    const r=waveRadius(t-pulse.at);
    for(const e of g.mobs){
      if(e.hp<=0||e.burst===s.bursts||(e.x-pulse.x)**2+(e.y-pulse.y)**2>(r+e.r)**2)continue;
      e.burst=s.bursts;
      g.damage(e,142,17,{origin:pulse,credit:'tempest',discipline:true});
    }
    if(r>=400)s.pulse=null;
  }
}

// Reinforce after casualties, including a complete board wipe. A large sweep
// brings in fresh ranks from multiple sides instead of one lonely target.
export function refillEndless(g){
  const s=g.endless,target=Math.min(crowdLimit,124+16*(s.wave-1));
  if(g.kills>=(s.arrivals+1)*eliteInterval&&g.mobs.length<crowdLimit)invade(g);
  const missing=target-g.mobs.length;
  if(missing<=0||(g.time<s.next&&g.mobs.length>=36))return;
  const batch=14+Math.min(s.wave,6);
  const groups=g.mobs.length<36?3:missing>90?2:1;
  for(let i=0;i<groups;i++)reinforce(g,Math.min(target-g.mobs.length,batch));
  s.next=g.time+.18;
}

// Two-dimensional broad phase. Keep the existing collision response, checking
// only adjacent bins. Reuse rows on each pass and keep insertion order stable.
export function crowdBins(g){
  const grid=(g.endless??g.hunt).grid??=[];
  // An active pack occupies a small fraction of the world grid.
  const used=grid.used??=[];
  for(const row of used)row.length=0;
  used.length=0;
  return grid;
}
export function neighbors(grid,a,i,list){
  const cell=(Math.floor(a.y/46)+1)*48+Math.floor(a.x/46)+1;
  list.length=0;
  for(let k=cell-48;k<=cell+48;k+=48)for(let j=k-1;j<=k+1;j++){
    const row=grid[j];
    if(row)for(const index of row)list.push(index);
  }
  const row=grid[cell]??=[];
  if(!row.length)grid.used.push(row);
  row.push(i);
}
