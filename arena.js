import {duelistHeight} from './codex.js';

// Supply trials share the combat clock, hero and skills with the campaign.
// They occupy a fixed court. No wave can advance the story or pay kill XP.
const tau=2*Math.PI;
const bellCooldown=5;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const styles=[
  [2,'설산 검객','낙뢰',2],[0,'매화 검객','파암장',1],[1,'흑의 고수','화룡진',3]
];
export function openArena(g){
  const l=g.lane,h=g.hero,d=g.trial,gold=d.kind==='gold';
  const a=g.arena={x:1000,y:l.midY,wave:0,ready:l.entry,counters:0,broken:0,cast:0};
  l.left=a.x-249;l.end=a.x+249;
  g.camera={x:a.x,y:a.y};
  Object.assign(h,{x:a.x-92,y:a.y+45,angle:-.3,stride:0,guard:l.entry+.45});
  g.cooldown=l.entry+.05;g.cds.fill(0);
  if(d.kind==='chase'){
    a.chase=true;
    nextThief(g);
  }else if(d.kind==='mine'){
    a.mine=true;
    a.nextFall=l.entry+1.3;
    for(const [dx,dy] of [[-153,-58],[99,-111],[162,67],[-67,116]]){
      const e=g.spawn({x:a.x+dx,y:a.y+dy},3,false);
      e.ore=true;e.r=32;e.size=85;e.max=e.hp=Math.round(e.max*.35);
    }
  }else if(gold){
    const max=Math.round(g.status.max*1.85+64*d.attack);
    a.vault={x:a.x,y:a.y,hp:max,max,hurt:0};
    raid(g);
  }else{
    const [type,name]=styles[(d.level-1)%styles.length];
    const e=g.spawn({x:a.x+108,y:a.y-26},3,true);
    e.sheet='cast';e.type=type;e.r=26;e.size=duelistHeight;e.angle=Math.PI;e.next=l.entry+.08;
    e.max=e.hp=Math.round(e.max*3);
    g.name=name;g.boss=e;g.haveBoss=true;
  }
}
export function boundArena(g,p){
  const a=g.arena,dx=p.x-a.x,dy=p.y-a.y;
  const k=Math.hypot(dx/250,dy/193);
  if(k>1){p.x=a.x+dx/k;p.y=a.y+dy/k}
  if(!a.vault||!p.r)return;
  const d=Math.hypot(dx,dy),r=p.r+28;
  if(d<r){p.x=a.x+(d?dx/d:1)*r;p.y=a.y+(d?dy/d:0)*r}
}
export function arenaEntrance(g,dt){
  const a=g.arena,h=g.hero,t=(g.time-g.lane.opened)/(g.lane.entry-g.lane.opened);
  h.x=a.x-92-123*(1-t)**2;h.y=a.y+45+35*(1-t)**2;
  h.moving=t<.94;h.stride+=dt*2.4*(1-t);
}
// Reinforcements arrive on a schedule even if the last raiders are alive.
// A single camp keeps homing attacks and ongoing arts live across waves.
function raid(g){
  const a=g.arena,l=g.lane,n=l.groups[a.wave++],start=Math.max(l.entry,g.time);
  a.reinforce=start+4.6;
  const offset=(a.wave-1)*.71+g.trial.level*.37;
  a.camp??={awake:true};
  for(let i=0;i<n;i++){
    const dir=offset+i*tau/n,kind=i===4||i===8?2:i===2?1:0;
    const e=g.spawn({x:a.x+243*Math.cos(dir),y:a.y+189*Math.sin(dir)},kind,false);
    e.sheet='foes';e.type=kind;e.camp=a.camp;e.angle=dir+Math.PI;
    e.speed=(kind===0?78:kind===1?56:65)*(1+(i%3)*.06);
    e.wake=start+(i%3)*.18;e.next=e.wake;
    e.arrived=g.time;
  }
  if(a.wave>1)g.sound('dash');
}
function nextThief(g){
  const a=g.arena,i=a.wave++,dir=i*2.2-.5;
  const e=g.spawn({x:a.x+175*Math.cos(dir),y:a.y+127*Math.sin(dir)},0,false);
  e.sheet='foes';e.type=0;e.size=68+i*5;e.r=22;
  e.max=e.hp=Math.round(e.max*(4.1+.8*i));
  e.arrived=g.time;
  e.next=Math.max(g.lane.entry,g.time)+.87;
  a.target=e;
  if(i)g.sound('dash');
}
function escape(g,e,dt){
  const a=g.arena,t=g.time;
  e.moving=false;
  if(t<e.bound)return;
  if(t>=e.next){
    // Pick a point on the far side. A short tell lets the player time a snare.
    const dir=Math.atan2(e.y-a.y,e.x-a.x)+Math.PI+(a.wave%2?.83:-.83);
    e.flight={at:t+.58,x:a.x+205*Math.cos(dir),y:a.y+148*Math.sin(dir)};
    e.next=t+2.75;
  }
  const f=e.flight;
  if(!f)return;
  e.angle=Math.atan2(f.y-e.y,f.x-e.x);
  if(t<f.at)return;
  const step=Math.min(distance(e,f),dt*(290+Math.min(170,g.trial.level*9)));
  e.x+=Math.cos(e.angle)*step;e.y+=Math.sin(e.angle)*step;
  e.moving=true;e.stride+=step/74;
  if(distance(e,f)<1)e.flight=null;
}
function rockfall(g){
  const a=g.arena,t=g.time,h=g.hero;
  if(!g.mobs.length)return;
  if(t>=a.nextFall){
    a.rock={x:h.x,y:h.y,at:t,impact:t+1.48,r:73};
    a.nextFall=t+Math.max(2.55,4.05-.12*g.trial.level);
    g.sound('charge');
  }
  const z=a.rock;
  if(z&&!z.done&&t>=z.impact){
    z.done=t;
    if(distance(h,z)<=z.r)g.hurtHero(51,z);
    g.visual('danger',z,.44,{size:z.r,kind:2,dir:0});
    g.shake=4;
  }
}
export function updateArena(g){
  const a=g.arena;
  if(a.chase){
    if(!g.mobs.length&&a.wave<g.total)nextThief(g);
    return;
  }
  if(a.mine)return rockfall(g);
  if(!a.vault)return;
  if(a.vault.hp<=0){
    g.state='lost';g.reason='금고 파괴';g.lane.stop=g.time;return;
  }
  if(a.wave<g.lane.groups.length&&(g.time>=a.reinforce||!g.mobs.length))raid(g);
}
function raidStep(g,e,dt){
  const v=g.arena.vault,t=g.time,d=distance(e,v);
  e.moving=false;
  if(t<e.wake)return;
  e.angle=Math.atan2(v.y-e.y,v.x-e.x);
  const reach=e.kind===1?126:57+e.r*.42;
  if(e.cast){
    const c=e.cast;
    if(!c.done&&t>=c.impact){
      c.done=true;
      if(d<=reach+13){
        const power=[10,11,18][e.kind];
        const loss=Math.ceil(g.trial.attack*power*g.status.resist);
        v.hp=Math.max(0,v.hp-loss);v.hurt=t+.22;
        g.visual('danger',v,.32,{size:40,kind:e.kind,dir:e.angle});
        g.sound('hurt');g.shake=Math.max(g.shake,2);
      }
    }
    if(t>c.impact+.21)e.cast=null;
  }else if(d>reach){
    const step=Math.min(e.speed*dt,d-reach+.1);
    e.x+=Math.cos(e.angle)*step;e.y+=Math.sin(e.angle)*step;
    e.moving=true;e.stride+=step/65;
  }else if(t>=e.next){
    const impact=t+(e.kind===0?.69:.93);
    e.cast={x:v.x,y:v.y,at:t,impact,radius:39,done:false};
    e.next=impact+1.23;
  }
}
function duelStep(g,e,dt){
  const a=g.arena,t=g.time,h=g.hero,l=g.lane;
  e.moving=false;
  if(e.cast){
    if(t>=e.cast.impact)e.cast.done=true;
    if(t>e.cast.impact+.36)e.cast=null;
    return;
  }
  if(t<a.broken)return;
  e.angle=Math.atan2(h.y-e.y,h.x-e.x);
  if(t>=e.next){
    const [, ,spell,id]=styles[(g.trial.level-1+a.cast++)%styles.length];
    const wind=g.second?1.05:1.38,impact=t+wind;
    const zone={boss:e,id,at:t,impact,x:h.x,y:h.y,ex:h.x,r:id===1?78:95,hit:false,power:1.42,duration:.56};
    l.hazards.push(zone);
    e.cast={signature:id,at:t,impact,zone,parry:impact-(g.second?.58:.74),done:false};
    e.next=impact+(g.second?1.1:1.5);
    l.spell=spell;l.bannerUntil=impact;g.sound('charge');
  }else if(distance(e,h)>90){
    const step=dt*109;
    e.x+=step*Math.cos(e.angle);e.y+=step*Math.sin(e.angle);
    e.moving=true;e.stride+=step/68;
  }
}
export function arenaFoe(g,e,dt){
  if(g.arena.chase)escape(g,e,dt);
  else if(g.arena.vault)raidStep(g,e,dt);
  else duelStep(g,e,dt);
  g.contain(e);
}
export function arenaReady(g){
  const a=g.arena;
  if(!a||g.state!=='fight'||g.time<g.lane.entry)return false;
  if(a.chase)return g.time>=a.ready&&a.target.hp>0;
  if(a.mine)return !!a.rock&&!a.rock.done&&g.time>=a.rock.impact-.85&&g.time<a.rock.impact;
  if(a.vault)return a.vault.hp>0&&g.time>=a.ready;
  const c=g.boss.cast;
  return g.boss.hp>0&&!!c&&g.time>=c.parry&&g.time<c.impact;
}
export function arenaAction(g){
  if(!arenaReady(g))return false;
  const a=g.arena,t=g.time;
  if(a.chase){
    const e=a.target,fast=e.flight&&t>=e.flight.at;
    a.ready=t+4.5;
    a.counters++;
    e.bound=t+(fast?3:1.65);e.boundAt=t;
    e.flight=null;e.next=e.bound;e.slide=null;e.moving=false;
    g.sound('bell');g.shake=2;
  }else if(a.mine){
    const z=a.rock;
    z.done=t;z.smashed=true;a.counters++;
    g.sound('counter');g.shake=5;
    for(const e of g.mobs)g.damage(e,68,-1,{origin:z});
    g.mobs=g.mobs.filter(e=>e.hp>0);
    if(!g.mobs.length)g.finishLane();
  }else if(a.vault){
    a.ready=t+bellCooldown;
    a.ring=t;
    for(const e of g.mobs){
      const dir=Math.atan2(e.y-a.y,e.x-a.x);
      e.cast=null;e.next=t+1.18;e.stun=t+1;e.moving=false;
      e.slide={at:t,span:.27,x:96*Math.cos(dir),y:96*Math.sin(dir),progress:0};
      e.recoil={at:t,span:.39,dir,carry:0,up:22,sign:Math.sign(Math.cos(dir)),tilt:.23};
    }
    g.sound('bell');g.shake=4;
  }else{
    const e=g.boss;
    g.lane.hazards=g.lane.hazards.filter(z=>z!==e.cast.zone);
    g.lane.bannerUntil=0;
    e.cast=null;a.counterAt=t;a.broken=t+1.8;e.next=a.broken+.24;
    a.counters++;g.hero.guard=Math.max(g.hero.guard,t+.5);
    g.sound('counter');g.shake=5;
    g.damage(e,110,-1);
    // A tap can land between simulation ticks, even on the last frame.
    if(e.hp<=0){g.mobs.length=0;g.finishLane()}
  }
  return true;
}
