import {clamp} from './terrain.js';
import {duelistHeight} from './codex.js';
import {openArena,boundArena,arenaEntrance} from './arena.js';
import {castDuel,advanceDuel} from './duel.js';
import {chapterBoss} from './chiefs.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const passes=['혈풍참','파암지옥','자전낙뢰','화룡유성','적룡포효'];
const midBossPatterns=[[0,1],[1,2],[0,3],[2,0],[1,0],[0,2],[1,3],[2,1],[3,4],[4,0]];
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
  [ 1000,  18500,  38500, 2.90],
  [ 2300,  69200, 163000, 5.10],
  [ 6500, 201000, 445000, 8.20],
  [10300, 639000, 956000,12.30],
  [15500,1150000,1575000,20.10],
  [21500,1850000,2350000,32.00],
  [27200,2800000,3950000,53.00],
  [33200,3900000,6050000,88.00],
  [56000,7800000,12100000,135.0]
];
// One front-line guard per wave at a mountain pass. Keep the rest of the
// crowd fragile enough for a well placed area attack.
const guards={24:49400,26:46000,36:102000,49:234000,53:283000,56:495000,64:795000};
export const hasGuard=step=>!!guards[step+1];
export function challengeStats(step,round=1){
  const chapter=Math.floor(step/10),stage=step%10+1;
  const current=chapterTargets[chapter],prev=chapterTargets[chapter-1]||[25,0,0,.54];
  const blend=i=>prev[i]+(current[i]-prev[i])*stage/10;
  const hpFactor=1.56**(round-1);
  return {common:blend(0)*hpFactor,boss:current[stage===5?1:2]*hpFactor,guard:(guards[step+1]||0)*hpFactor,
    attack:blend(3)*1.29**(round-1)};
}
// Keep the three/four encounters and the shared deadline. Wider late
// formations give area attacks whole ranks to cut through at once.
function gateGroups(scale,stage){
  const waves=stage%5===0?2:stage%2?4:3;
  const total=scale===9?180:60+scale*12;
  return waves===2?[total/6,total/6,1]:Array(waves).fill(total/waves);
}
function makeLane(g,intro=entry){
  const {map,stage}=g.info;
  const groups=g.trial?g.trial.groups:gateGroups(g.info.crowd,stage);
  const span=g.trial?.span??timeLimit;
  const lane=g.lane={groups,group:0,midY,frozen:0,opened:g.time,entry:g.time+intro,span,finish:g.time+intro+span,
    halfDepth:g.trial?74:gateDepth,
    end:0,left:90,patterns:midBossPatterns[map],hazards:[],turn:0,spell:'',bannerUntil:0};
  if(!g.trial)lane.stats=challengeStats(g.p.step,g.p.round);
  g.total=groups.reduce((a,b)=>a+b);
  g.startCount=g.total;g.name=g.elite?(stage===5?g.info.act.mid:g.info.act.boss):'';
  if(g.trial)g.name=g.trial.name;
  g.cds.fill(0);g.nextEnemy=lane.entry+.25;
  if(g.trial&&g.trial.kind!=='career')return openArena(g);
  const h=g.hero;
  Object.assign(h,{x:110,y:midY,angle:0,hp:g.status.max,stride:0,guard:lane.entry+.5});
  g.camera={x:h.x+96,y:midY};g.cooldown=lane.entry+.05;
  release(g);
}
function release(g){
  const l=g.lane,n=l.groups[l.group],boss=g.elite&&(!!g.trial||l.group===l.groups.length-1);
  // Avoid long empty runs when a wide attack wipes the pack at maximum range.
  const crowd=g.info.crowd;
  const x=!l.group?630-crowd*10:!crowd?l.end+390:
    clamp(g.hero.x+1020-crowd*52,l.end+40,l.end+390);
  l.end=x+405;
  // Advance the left boundary only after the hero has finished a section.
  l.left=Math.max(90,Math.min(g.hero.x-200,x-970));
  const camp={awake:false};
  if(boss){
    const e=g.spawn({x,y:midY},3,true);
    if(g.trial?.kind==='career'){
      e.sheet='cast';e.type=g.trial.portrait;e.master=g.trial.path;
      e.size=duelistHeight;e.r=30;
    }else if(!g.trial&&g.info.stage===10){
      e.chief=chapterBoss(g.info.map);
      e.size=g.info.map<5?114+g.info.map*3:duelistHeight;
      e.r=34+g.info.map*.66;
    }else{
      e.size=e.sheet==='cast'?duelistHeight:111;e.r=32;
    }
    e.camp=camp;e.next=g.time+.65;
    g.second=false;g.boss=e;g.haveBoss=true;
  }else{
    const regular=g.elite?10:l.groups.length===4?15:20;
    const cols=n===10?4:Math.max(6,Math.ceil(n/6)),rows=Math.ceil(n/cols);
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
      e.camp=camp;
    }
  }
}
function constrain(g,p){
  if(g.arena)return boundArena(g,p);
  const l=g.lane;
  p.x=clamp(p.x,l.left,l.end);
  p.y=clamp(p.y,midY-l.halfDepth,midY+l.halfDepth);
}
function entrance(g,dt){
  if(g.arena)return arenaEntrance(g,dt);
  const h=g.hero,l=g.lane,k=clamp((g.time-l.opened)/(l.entry-l.opened),0,1);
  h.x=110+185*k;h.moving=true;h.stride+=dt*2.7;
  g.camera.x=h.x+(g.trial?119:262+g.info.crowd*3)*k;
}
function laneClear(g){
  const l=g.lane;
  if(l.group===l.groups.length-1)return true;
  l.group++;g.pending=-1;
  release(g);
  return false;
}
function castBoss(g,e){
  if(e.master||e.chief)return castDuel(g,e);
  const l=g.lane,h=g.hero;
  const id=l.patterns[l.turn++%l.patterns.length];
  const dir=h.x<e.x?-1:1;
  const delay=[.87,.92,.87,1.05,1.15][id]*(g.second?.84:1);
  const at=g.time,impact=at+delay;
  const x=h.x,y=h.y;
  const add=(tx,ty,r,offset,power,ex=tx)=>{
    l.hazards.push({boss:e,id,dir,focus:x,at:at+offset*.45,impact:impact+offset,x:clamp(tx,l.left,l.end),y:ty,r,ex:clamp(ex,l.left,l.end),hit:false,power,
      duration:[.48,.64,.53,.58,.78][id]});
  };
  const count=g.info.stage===5?1:2;
  if(id===0){
    const end=clamp(x+dir*105,l.left,l.end);
    add(e.x,y,36,0,1,end);
    e.rush={from:e.x,to:end,start:impact-.11,y};
  }else if(id===1){
    for(let k=-count;k<=count;k++)add(x+k*dir*76,y,48,(k+count)*.126,.83);
  }else if(id===2){
    for(let j=0;j<count+1;j++)add(x+[0,84,-84][j],clamp(y+[0,-30,32][j],midY-60,midY+60),56,j*.24,.78);
  }else if(id===3){
    add(x,y,77,0,1.08);
    for(let k=0;k<count;k++)add(x+(k?-1:1)*114,midY,65,.27+k*.14,.78);
  }else{
    add(e.x,y,51,0,1.2,clamp(e.x+dir*460,l.left,l.end));
  }
  e.cast={at,impact,x,y,done:false,signature:id};
  l.spell=passes[id];l.bannerUntil=Math.max(...l.hazards.map(z=>z.impact))+.34;
  e.angle=dir<0?Math.PI:0;e.next=impact+(g.second?.97:1.4);
  g.sound('charge');
}
function bossStep(g,e,dt){
  const t=g.time,h=g.hero;
  e.moving=false;
  if(e.cast){
    if(e.master||e.chief){advanceDuel(g,e);constrain(g,e);return}
    if(e.rush){
      const r=e.rush,u=clamp((t-r.start)/.24,0,1);
      e.x=r.from+(r.to-r.from)*u;
      e.y+=(r.y-e.y)*(1-Math.exp(-dt*8));
    }
    if(t>=e.cast.impact)e.cast.done=true;
    if(t>e.cast.impact+.36){e.cast=null;e.rush=null}
  }else if(!(e.seal>t)){
    const d=distance(e,h);
    if(d<=270&&t>=e.next)castBoss(g,e);
    else if(d>117){
      e.angle=Math.atan2(h.y-e.y,h.x-e.x);
      const step=e.speed*dt;
      e.x+=Math.cos(e.angle)*step;e.y+=Math.sin(e.angle)*step;e.stride+=step/70;e.moving=true;
    }
  }
  constrain(g,e);
}
function damageZone(z,h){
  const nearest=clamp(h.x,Math.min(z.x,z.ex),Math.max(z.x,z.ex));
  return Math.hypot(h.x-nearest,h.y-z.y)<=z.r+h.r*.32;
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
    if(t<z.impact)return true;
    z.hit=true;
    if(z.duel){
      const final=z.duel.last===z.impact;
      if(!g.reducedMotion)g.shake=Math.max(g.shake,final?(z.duel.grand?8:4):2);
      g.sound('impact',z.duel.art.cue,z.focus-z.boss.x);
    }else{
      g.shake=Math.max(g.shake,z.id===4?9:4);g.sound(z.id===0?'cut':'boom');
    }
    if(damageZone(z,h))g.hurtHero(28*z.power,z.boss);
    return true;
  });
}
function remaining(g){
  return clamp(g.lane.finish-(g.lane.stop??g.time)-g.lane.frozen,0,g.lane.span);
}

export {makeLane,constrain,entrance,laneClear,bossStep,damageZone,resolve,remaining};
