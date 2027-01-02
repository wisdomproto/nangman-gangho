import {invade,invasionStats,invasionCount,promote} from './invasion.js';
import {confine} from './endless.js';
import {clamp} from './terrain.js';
import {duelistHeight} from './codex.js';
import {openArena,boundArena,arenaEntrance} from './arena.js';
import {castDuel,advanceDuel} from './duel.js';
import {castKeeper,advanceKeeper} from './keepers.js';
import {bountyCast} from './bounty-combat.js';
import {chapterBoss} from './chiefs.js';
import {offerCounter} from './chief-counter.js';
import {damageZone,resolveDodge,trackGold} from './riposte.js';
import {breakStage} from './breakage.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const midY=1000;
// The wider gate road also leaves room to sidestep an incoming boss strike.
// Supply arenas and one-on-one exams have their own framing and bounds.
const gateDepth=112;
const entry=1.85;
export const timeLimit=30;
// End-of-chapter targets. The field and supply dungeons keep independent stats.
// Common HP (first enemy), gate 5 HP, gate 10 HP, incoming damage multiplier.
const chapterTargets=[
  [   80,   1550,   6200, 1.38],
  [ 1150,  20000,  55000, 3.15],
  [ 2800,  84000, 228000, 5.85],
  [ 7200, 247000, 560000, 9.00],
  [11500, 710000,1280000,14.10],
  [21500,1600000,2860000,25.00],
  [34000,4220000,7080000,45.00],
  [48000,8020000,12000000,66.00],
  [79000,13200000,23000000,94.00],
  [140000,28500000,51000000,158.0]
];
// One front-line guard per wave at a mountain pass. Keep the rest of the
// crowd fragile enough for a well placed area attack.
const guards={
  24:49400,26:46000,28:37000,
  32:51000,34:68000,36:102000,38:96000,
  42:117000,44:145000,46:162000,48:188000,49:234000,
  52:205000,53:283000,56:495000,64:795000
};
export const hasGuard=step=>!!guards[step+1];
export function chapterStats(step,round=1){
  if(round>=2)return invasionStats(step,round);
  const chapter=Math.floor(step/10),stage=step%10+1;
  const current=chapterTargets[chapter],prev=chapterTargets[chapter-1]||[25,0,0,.54];
  const blend=i=>prev[i]+(current[i]-prev[i])*stage/10;
  return {common:blend(0),boss:current[stage===5?1:2],guard:guards[step+1]||0,attack:blend(3)};
}
// Round two only. The three escort waves still share the chief's 30 seconds.
const invasionCaptains={50:14500000,60:17600000,70:26000000};
// Keeper and chief HP (millions), then their respective attack multipliers.
// A developed deck outgrows early HP much faster than late HP. Later chapters
// put pressure on dodging the marked strikes instead of extending the clock.
const invasionBosses=[
  [48,  76,1.8,2.9],
  [58,  94,2.1,3.1],
  [64, 113,2.4,3.5],
  [72, 132,2.7,4.6],
  [82, 152,3.0,4.5],
  [94, 176,3.3,5.1],
  [110,204,3.6,6.7],
  [130,244,3.9,7.5],
  [156,292,4.2,8.6],
  [192,360,4.5,9.0]
];
export function challengeStats(step,round=1){
  const stats=chapterStats(step,round),gate=step+1;
  // Gate-only tuning leaves the field, duels and curse curve intact.
  if(round===1){
    switch(gate){
      case 15:stats.boss=26000;break;
      case 20:stats.boss=80000;break;
      // The first guard should teach the two pairs, not be stronger than
      // the chapter boss. The second half now tests them in several waves.
      case 24:stats.guard=59000;break;
      case 25:stats.boss=203000;break;
      case 26:stats.guard=51000;break;
      case 28:stats.guard=53000;break;
      case 30:stats.boss=298000;break;
      case 60:stats.boss=2380000;break;
      case 70:stats.boss*=.88;break;
    }
  }else if(round===2&&gate%5===0){
    const [midHP,chiefHP,midPower,chiefPower]=invasionBosses[Math.floor(step/10)];
    const chief=gate%10===0;
    stats.boss=(chief?chiefHP:midHP)*1e6;
    stats.bossPower=chief?chiefPower:midPower;
    if(invasionCaptains[gate])stats.captain=invasionCaptains[gate];
  }
  return stats;
}
// Four encounters per campaign gate. A boss takes the fourth slot.
// Split the existing population evenly, with spare enemies in the first packs.
function gateGroups(scale,stage,invasion=0){
  const total=invasion||(scale===9?180:60+scale*12);
  if(stage%5)return Array(4).fill(total/4);
  const guards=total/3;
  return [...Array.from({length:3},(_,i)=>Math.floor(guards/3)+Number(i<guards%3)),1];
}
function makeLane(g,intro=entry){
  const {map,stage}=g.info;
  const groups=g.trial?g.trial.groups:gateGroups(g.info.crowd,stage,g.p.round>=2?invasionCount(map):0);
  const span=g.trial?.span??timeLimit;
  const lane=g.lane={groups,group:0,midY,frozen:0,opened:g.time,entry:g.time+intro,span,finish:g.time+intro+span,
    halfDepth:g.trial?74:gateDepth,
    end:0,left:90,hazards:[],turn:0,spell:'',bannerUntil:0};
  if(!g.trial)lane.stats=challengeStats(g.p.step,g.p.round);
  g.total=groups.reduce((a,b)=>a+b);
  g.startCount=g.total;g.name=g.elite?(stage===5?g.info.act.mid:g.info.act.boss):'';
  if(g.trial)g.name=g.trial.name;
  g.cds.fill(0);g.nextEnemy=lane.entry+.25;
  if(g.trial?.enter)return g.trial.enter(g);
  if(g.trial&&!g.travel&&!g.bounty&&!g.relay&&g.trial.kind!=='career'&&g.trial.kind!=='rival')return openArena(g);
  const h=g.hero;
  Object.assign(h,{x:110,y:midY,angle:0,hp:g.status.max,stride:0,guard:lane.entry+.5});
  g.camera={x:h.x+96,y:midY};g.cooldown=lane.entry+.05;
  release(g);
  if(g.relay)g.camera.x=(h.x+g.boss.x)/2;
}
function release(g){
  const l=g.lane,n=l.groups[l.group],boss=g.elite&&(!!g.trial||l.group===l.groups.length-1);
  // Avoid long empty runs when a wide attack wipes the pack at maximum range.
  const crowd=g.info.crowd;
  const x=g.relay?535:!l.group?630-crowd*10:!crowd?l.end+390:
    clamp(g.hero.x+1020-crowd*52,l.end+40,l.end+390);
  l.end=x+405;
  // Advance the left boundary only after the hero has finished a section.
  l.left=Math.max(90,Math.min(g.hero.x-200,x-970));
  const camp={awake:false};
  if(boss){
    const e=g.spawn({x,y:midY},3,true);
    if(g.trial?.kind==='career'||g.trial?.kind==='rival'||g.trial?.encounter==='duel'){
      e.rival=g.trial.rival;
      e.sheet='cast';e.type=g.trial.portrait;e.master=g.trial.path;
      e.size=duelistHeight;e.r=30;
    }else if((!g.trial||g.travel||g.bounty||g.relay)&&g.info.stage===10){
      e.chief=chapterBoss(g.info.map);
      e.size=g.info.map<5?114+g.info.map*3:duelistHeight;
      e.r=34+g.info.map*.66;
    }else{
      e.size=95;e.r=32;
    }
    if(g.bounty||g.relay)camp.awake=true;
    e.camp=camp;e.next=g.time+.65;
    if(!g.trial&&g.p.round>=2)invade(g,e);
    g.second=false;g.boss=e;g.haveBoss=true;
    if(!g.trial||g.relay)l.poise={value:0,spent:false};
  }else{
    const regular=g.elite?(l.group===2?6:7):15;
    const cols=n<=10?4:Math.max(6,Math.ceil(n/6)),rows=Math.ceil(n/cols);
    const gap=Math.min(40,184/(rows-1));
    for(let j=0;j<n;j++){
      const rank=Math.floor(j/cols),col=j%cols;
      // Spread the original fighters through the ranks. Extra foot soldiers
      // rush the front, without adding a wall of ranged casters at the back.
      const index=Math.floor(j*regular/n);
      const flank=index===Math.floor((j-1)*regular/n);
      const kind=flank?0:index%7===5?2:index%4===2?1:0;
      const pos={x:x+col*(cols>6?31:38)+(rank%2)*13,y:midY+gap*(rank-(rows-1)/2)};
      const delay=.15+rank*.09;
      const e=flank?g.footSoldier(pos,delay):g.spawn(pos,kind,false,delay);
      if(l.stats?.guard&&index===5&&!flank){
        e.guardCaptain=true;
        e.hp=e.max=Math.round(l.stats.guard);
        e.r=24;e.size=81;
      }
      if(!g.trial&&g.p.round>=2&&j===0)promote(e,g.p.step+l.group,l.stats.captain);
      e.camp=camp;
    }
  }
}
function constrain(g,p){
  if(g.endless)return confine(g,p);
  if(g.arena)return boundArena(g,p);
  const l=g.lane;
  p.x=clamp(p.x,l.left,l.end);
  p.y=clamp(p.y,midY-l.halfDepth,midY+l.halfDepth);
}
function entrance(g,dt){
  if(g.endless)return;
  if(g.arena)return arenaEntrance(g,dt);
  const h=g.hero,l=g.lane,k=clamp((g.time-l.opened)/(l.entry-l.opened),0,1);
  h.x=110+185*k;h.moving=true;h.stride+=dt*2.7;
  g.camera.x=g.relay?(h.x+g.boss.x)/2:h.x+(g.trial?119:262+g.info.crowd*3)*k;
}
function laneClear(g){
  const l=g.lane;
  if(l.group===l.groups.length-1)return true;
  l.group++;g.pending=-1;
  release(g);
  g.enterPack();
  return false;
}
function bossStep(g,e,dt){
  const t=g.time,h=g.hero;
  e.moving=false;
  if(g.bounty?.exposed>t||e.openUntil>t||e.brokenUntil>t)return;
  if(e.cast){
    if(e.master||e.chief)advanceDuel(g,e);
    else advanceKeeper(g,e);
  }else if(!(e.seal>t)){
    const d=distance(e,h);
    if(d<=270&&t>=e.next){
      if(g.bounty)bountyCast(g,e);
      else if(e.master||e.chief){
        castDuel(g,e);
        if(g.live&&e.chief&&!g.lane.counterSeen)offerCounter(g,e);
      }
      else castKeeper(g,e);
    }
    else if(d>117){
      e.angle=Math.atan2(h.y-e.y,h.x-e.x);
      const step=e.speed*dt;
      e.x+=Math.cos(e.angle)*step;e.y+=Math.sin(e.angle)*step;e.stride+=step/70;e.moving=true;
    }
  }
  constrain(g,e);
}
function resolve(g){
  const l=g.lane,t=g.time,h=g.hero;
  if(l.repel){
    const r=l.repel,k=clamp((t-r.at)/.26,0,1),offset=110*(1-(1-k)**3);
    h.x+=r.sign*(offset-r.offset);r.offset=offset;constrain(g,h);
    if(k===1)l.repel=null;
  }
  l.hazards=l.hazards.filter(z=>{
    if(z.hit)return t<z.impact+z.duration;
    if(z.boss.hp<=0||z.boss.seal>t)return false;
    if(z.raider?.kind==='chase'&&!z.launched){
      if(z.boss.cast?.zone!==z)return false;
      if(t>=z.release){
        z.launched=true;
        z.boss.cast.done=true;
      }
    }
    if(t<z.impact)return true;
    z.hit=true;
    // A successful counter removes the hazard before impact.
    if(g.trial?.kind==='xp'&&g.trial.level>=5&&z.boss===g.boss){
      const e=g.boss;
      e.hp=Math.min(e.max,e.hp+Math.ceil(e.max*.05));
      g.arena.healAt=t;
      g.arena.missed=(g.arena.missed||0)+1;
    }
    if(z.raider){
      if(!g.reducedMotion)g.shake=Math.max(g.shake,z.boss.boss?5:2);
      g.sound('impact',z.raider.cue,z.x-h.x);
    }else if(z.keeper){
      const a=z.keeper;
      if(a.sounded!==z.impact){
        a.sounded=z.impact;
        if(!g.reducedMotion)g.shake=Math.max(g.shake,a.last===z.impact?5:2);
        g.sound('impact',a.cue,z.focus-z.boss.x);
      }
    }else if(z.duel){
      const final=z.duel.last===z.impact;
      if(z.duel.transformed)breakStage(g,z,final);
      if(!g.reducedMotion)g.shake=Math.max(g.shake,final?(z.duel.grand?8:4):2);
      if(z.duel.sounded!==z.impact){
        z.duel.sounded=z.impact;
        g.sound('impact',z.duel.art.cue,z.focus-z.boss.x);
      }
    }else{
      g.shake=Math.max(g.shake,z.id===4?9:4);g.sound(z.id===0?'cut':'boom');
    }
    if(damageZone(z,h)){
      const scale=z.boss===g.boss?(l.stats?.bossPower??1):1;
      g.hurtHero(28*z.power*scale,z.boss);
    }
    return true;
  });
  if(l.dodge)resolveDodge(g);
  if(l.poise&&(l.hazards.length||l.goldZone))trackGold(g);
}
export function reviveGate(g){
  if(!g.lane||g.trial||g.state!=='lost'||g.lane.revived)return false;
  const lane=g.lane;
  lane.revived=true;
  lane.finish=g.time+lane.frozen+remaining(g)+10;
  lane.span+=10;
  delete lane.stop;
  g.hero.hp=g.status.max;g.hero.guard=g.time+2;
  g.state='fight';g.reason='';g.hold=0;
  return true;
}

function remaining(g){
  return clamp(g.lane.finish-(g.lane.stop??g.time)-g.lane.frozen,0,g.lane.span);
}

export {makeLane,constrain,entrance,laneClear,bossStep,damageZone,resolve,remaining};
