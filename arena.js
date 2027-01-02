import {duelistHeight} from './codex.js';
import {raiders} from './raiders.js';

// Supply trials share the combat clock, hero and skills with the campaign.
// They occupy a fixed court. No wave can advance the story or pay kill XP.
const tau=2*Math.PI;
const bellCooldown=5;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
export function openArena(g){
  const l=g.lane,h=g.hero,d=g.trial,gold=d.kind==='gold';
  const a=g.arena={x:1000,y:l.midY,wave:0,ready:l.entry,counters:0,broken:0,cast:0};
  l.left=a.x-249;l.end=a.x+249;
  g.camera={x:a.x,y:a.y};
  Object.assign(h,{x:a.x-92,y:a.y+45,angle:-.3,stride:0,guard:l.entry+.45});
  g.cooldown=l.entry+.05;g.cds.fill(0);
  if(d.kind==='citadel'){a.citadel=true;formation(g)}
  else if(d.kind==='archive'){a.archive=true;startBooks(g)}
  else if(d.kind==='chase'){
    a.chase=true;
    nextThief(g);
  }else if(d.kind==='mine'){
    a.mine=true;
    a.nextFall=l.entry+1.3;
    for(const [dx,dy] of [[-153,-58],[99,-111],[162,67],[-67,116]]){
      const e=g.spawn({x:a.x+dx,y:a.y+dy},3,false);
      e.raider=raiders.mine[g.mobs.length-1];
      e.ore=true;e.r=32;e.size=83;e.max=e.hp=Math.round(e.max*.35);
    }
  }else if(gold){
    const max=Math.round(g.status.max*1.85+64*d.attack);
    a.vault={x:a.x,y:a.y,hp:max,max,hurt:0};
    raid(g);
  }else{
    const master=raiders.xp[(d.level-1)%raiders.xp.length];
    const e=g.spawn({x:a.x+108,y:a.y-26},3,true);
    e.raider=master;e.sheet='cast';e.type=[2,0,1,0][master.row];e.r=26;e.size=duelistHeight;e.angle=Math.PI;e.next=l.entry+.08;
    e.max=e.hp=Math.round(e.max*3);
    g.name=master.name;g.boss=e;g.haveBoss=true;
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
    e.raider=raiders.gold[a.wave===l.groups.length&&i===8?3:kind];
    if(e.raider.row===3)e.size=76;
    e.sheet='foes';e.type=kind;e.camp=a.camp;e.angle=dir+Math.PI;
    e.speed=(kind===0?78:kind===1?56:65)*(1+(i%3)*.06);
    e.wake=start+(i%3)*.18;e.next=e.wake;
    e.arrived=g.time;
  }
  if(a.wave>1)g.sound('dash');
}
// Each new rank closes from a different direction. A timed strike breaks
// the CURRENT formation, so a late hit can't erase the following wave.
function formation(g){
  const a=g.arena,d=g.trial,n=d.groups[a.wave++],t=Math.max(g.time,g.lane.entry);
  g.lane.group=a.wave-1;
  a.ready=t+.25;a.broken=0;
  const camp={awake:true};
  for(let i=0;i<n;i++){
    const dir=(i+.5)*tau/n+a.wave*.73;
    const x=a.wave===1?195-52*Math.abs(Math.sin(dir)):a.wave===2?(i%2?185:-185):217*Math.cos(dir);
    const y=a.wave===1?143*Math.cos(dir):a.wave===2?245*(i/(n-1)-.5):152*Math.sin(dir);
    const e=g.spawn({x:a.x+x,y:a.y+y},i===0?2:i%3===1?1:0,false);
    e.region=g.info.map;e.camp=camp;e.arrived=g.time;e.next=t+1.15+i*.07;
    if(i===0){e.size*=1.22;e.max=e.hp=Math.round(e.hp*1.35);a.leader=e}
  }
}
function shatter(g,perfect){
  const a=g.arena,t=g.time;
  a.counters++;a.ring=t;a.broken=t+(perfect?3.5:2);
  a.impact={x:g.hero.x*.4+a.x*.6,y:g.hero.y*.4+a.y*.6};
  g.sound('counter');g.shake=perfect?5:2;
  for(const e of g.mobs){
    e.cast=null;e.stun=t+(perfect?1.2:.6);e.next=e.stun+.25;
    g.damage(e,perfect?115:45,-1,{credit:'counter'});
    e.slide={at:t,span:.26,x:(a.impact.x-e.x)*.83,y:(a.impact.y-e.y)*.83,progress:0};
  }
}
function nextThief(g){
  const a=g.arena,i=a.wave++,dir=i*2.2-.5;
  if(a.target?.caughtRunning)a.ready=g.time;
  const e=g.spawn({x:a.x+175*Math.cos(dir),y:a.y+127*Math.sin(dir)},0,false);
  e.raider=raiders.chase[i===2&&g.trial.hard?3:i];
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
    // A short throw before taking off. The locked attack is still interruptible
    // during the first part of the sprint, when the rope gives the longer stun.
    const {x,y}=g.hero,raider=e.raider,release=t+.21,impact=t+[1.16,.98,1.05,1.12][raider.row];
    const side=x>=e.x?1:-1;
    const zone={boss:e,raider,id:1,x,y,ex:x,ox:e.x+side*e.size*.36,oy:e.y-e.size*.53,
      dir:side,r:[53,38,49,61][raider.row],at:t,release,impact,hit:false,duration:.43,
      power:Math.min(.26+.035*raider.row,g.status.max*.05/(28*g.trial.attack))};
    e.cast={signature:'throw',at:t,impact,release,zone};
    g.lane.hazards.push(zone);
    g.sound('windup',raider.cue,release-t);
  }
  const f=e.flight;
  if(!f)return;
  if(e.cast&&t<f.at){
    e.angle=Math.atan2(e.cast.zone.y-e.y,e.cast.zone.x-e.x);
    return;
  }
  e.cast=null;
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
  if(a.rock?.done&&t>a.rock.done+.27)a.rock.source.cast=null;
  if(t>=a.nextFall){
    // Only surviving guardians may start a new fall. An airborne meteor
    // keeps its own source and landing point even if that vein is mined.
    const source=g.mobs.find(e=>e.raider.row>=a.cast)??g.mobs[0];
    const raider=source.raider;
    a.cast=(raider.row+1)%raiders.mine.length;
    a.rock={source,raider,x:h.x,y:h.y,at:t,impact:t+1.48,r:73};
    source.angle=Math.atan2(h.y-source.y,h.x-source.x);
    source.cast={signature:'rock',at:t,impact:a.rock.impact,release:t+1.37,done:false};
    a.nextFall=t+Math.max(2.55,4.05-.12*g.trial.level);
    g.sound('windup',raider.cue,1.48);
  }
  const z=a.rock;
  if(z&&!z.done&&t>=z.impact){
    z.done=t;
    if(z.source.cast)z.source.cast.done=true;
    if(distance(h,z)<=z.r)g.hurtHero(51,z);
    g.visual('danger',z,.49,{size:z.r,kind:2,dir:0,raider:z.raider});
    g.sound('impact',z.raider.cue,z.x-h.x);
    if(!g.reducedMotion)g.shake=4;
  }
}
export function updateArena(g){
  const a=g.arena;
  if(a.citadel){
    if(!g.mobs.length&&a.wave<g.trial.groups.length)formation(g);
    return;
  }
  if(a.archive){
    if(!g.mobs.length&&a.wave<g.trial.groups.length)startBooks(g);
    return;
  }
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
        const breach=g.trial.level>=5&&!(g.arena.surge>t)?v.max*.018:0;
        const loss=Math.ceil(g.trial.attack*power*g.status.resist+breach);
        v.hp=Math.max(0,v.hp-loss);v.hurt=t+.22;
        g.visual('danger',v,.32,{size:40,kind:e.kind,dir:e.angle,raider:e.raider});
        g.sound('impact',e.raider.cue,e.x-v.x);
        if(!g.reducedMotion)g.shake=Math.max(g.shake,2);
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
    const raider=e.raider,sweep=a.cast++%2===1;
    const id=sweep?4:[3,1,1,2][raider.row];
    const wind=g.second?1.4:1.65,impact=t+wind;
    const dir=h.x<e.x?-1:1,reach=sweep?94:0;
    const zone={boss:e,raider,id,at:t,impact,x:h.x-dir*reach,y:h.y,ex:h.x+dir*reach,dir,focus:h.x,
      ox:e.x,oy:e.y-e.size*.52,r:sweep?45:id===1?78:95,hit:false,power:1.42,duration:.56};
    l.hazards.push(zone);
    e.cast={signature:id,at:t,impact,zone,release:impact-.105,parry:t+.05,done:false};
    e.next=impact+(g.second?1.1:1.5);
    l.spell=raider.skill+(sweep?' · 횡격':'');l.bannerUntil=impact;g.sound('windup',raider.cue,wind);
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
  if(a.archive)return false;
  if(a.citadel)return g.time>=a.ready&&g.mobs.length>0;
  if(a.chase)return g.time>=a.ready&&a.target.hp>0;
  if(a.mine)return !!a.rock&&!a.rock.done&&g.time>=a.rock.impact-.85&&g.time<a.rock.impact;
  if(a.vault)return a.vault.hp>0&&g.time>=a.ready;
  const c=g.boss.cast;
  return g.boss.hp>0&&!!c&&!c.attempted&&g.time>=c.parry&&g.time<c.impact;
}
// Combat time is also the HUD clock. Pausing cannot move the needle.
export function arenaMeter(g){
  const a=g.arena;
  if(!a||a.chase||a.mine||!arenaReady(g))return null;
  const cast=g.boss?.cast;
  const repeat=a.vault||a.citadel;
  const elapsed=g.time-(repeat?a.ready:cast.parry);
  const sweep=a.citadel?(.88-g.trial.level*.015):a.vault ? .82 : (cast.impact-cast.parry)/2;
  const position=1-Math.abs(elapsed/sweep%2-1);
  const delta=Math.abs(position-.5);
  const grade=delta<=.09?'perfect':delta<=.22?'good':'miss';
  if(repeat){
    const toCentre=(.5+Math.floor(elapsed/sweep+.5))*sweep-elapsed;
    return {position,grade,cue:grade==='perfect'?'now':toCentre<=.2?'soon':'ready'};
  }
  // One sweep out and one back. Use the combat clock and the same perfect
  // window as arenaAction, including the second pass on a faster boss.
  const toCentre=(elapsed<sweep ? .5 : 1.5)*sweep-elapsed;
  const cue=grade==='perfect'?'now':toCentre>0&&toCentre<=.2?'soon':
    position>.5?'return':elapsed<sweep?'ready':'late';
  return {position,grade,cue};
}
export function arenaAction(g){
  if(!arenaReady(g))return false;
  const a=g.arena,t=g.time;
  const meter=arenaMeter(g),perfect=meter?.grade==='perfect';
  if(meter){
    // A bullseye changes the presentation only. It pays the same perfect hit.
    a.verdict={...meter,at:t,center:Math.abs(meter.position-.5)<=.025};
    if(a.citadel)a.ready=t+3.8;
    else if(a.vault)a.ready=t+bellCooldown;
    else g.boss.cast.attempted=true;
    if(meter.grade==='miss')return true;
    if(perfect)a.perfect=(a.perfect||0)+1;
  }
  if(a.citadel){
    shatter(g,perfect);
  }else if(a.chase){
    const e=a.target,fast=e.flight&&t>=e.flight.at;
    a.ready=t+4.5;
    a.counters++;
    if(fast){
      e.caughtRunning=true;
      a.runningCatches=(a.runningCatches||0)+1;
    }
    e.bound=t+(fast?3:1.65);e.boundAt=t;
    e.flight=null;e.cast=null;e.next=e.bound;e.slide=null;e.moving=false;
    g.lane.hazards=g.lane.hazards.filter(z=>z.boss!==e||z.hit);
    g.sound('bell');g.shake=2;
  }else if(a.mine){
    const z=a.rock;
    z.done=t;z.smashed=true;a.counters++;
    z.source.cast=null;
    g.sound('counter');g.shake=5;
    for(const e of g.mobs)g.damage(e,68,-1,{origin:z,credit:'counter'});
    g.mobs=g.mobs.filter(e=>e.hp>0);
    if(!g.mobs.length)g.finishLane();
  }else if(a.vault){
    a.ring=t;a.counters++;a.surge=t+(perfect?3:2.4);a.boost=perfect?2.4:1.95;
    if(perfect)a.vault.hp=Math.min(a.vault.max,a.vault.hp+Math.ceil(a.vault.max*.15));
    // A green bell used to scatter the first packs out of reach and cost
    // more time than ignoring the button. Give it a lighter opening pulse.
    // Apply damage first so the bell, not normal hit recoil, sets the push.
    const pulse=perfect?85:g.trial.level<5?18:0;
    for(const e of g.mobs){
      if(pulse)g.damage(e,pulse,-1,{origin:a.vault,credit:'counter'});
      if(e.hp<=0)continue;
      const dir=Math.atan2(e.y-a.y,e.x-a.x);
      e.cast=null;e.next=t+(perfect?2:1.18);e.stun=t+(perfect?1.8:1);e.moving=false;
      const push=perfect?96:54;
      e.slide={at:t,span:.27,x:push*Math.cos(dir),y:push*Math.sin(dir),progress:0};
      e.recoil={at:t,span:.39,dir,carry:0,up:22,sign:Math.sign(Math.cos(dir)),tilt:.23};
    }
    if(pulse){
      g.mobs=g.mobs.filter(e=>e.hp>0);
      if(!g.mobs.length&&a.wave===g.lane.groups.length)g.finishLane();
    }
    g.sound('bell');g.shake=perfect?4:2;
  }else{
    const e=g.boss;
    g.lane.hazards=g.lane.hazards.filter(z=>z!==e.cast.zone);
    g.lane.bannerUntil=0;
    e.cast=null;a.counterAt=t;a.broken=t+(perfect?2.25:1.8);a.exposed=perfect?2.35:1.65;e.next=a.broken+.24;
    a.counters++;g.hero.guard=Math.max(g.hero.guard,t+.5);
    g.sound('counter');g.shake=perfect?5:2;
    g.damage(e,perfect?220:110,-1,{credit:'counter'});
    // A tap can land between simulation ticks, even on the last frame.
    if(e.hp<=0){g.mobs.length=0;g.finishLane()}
  }
  return true;
}

// The same orbit drives painting and hit testing, independent of frame rate.
function startBooks(g){
  const a=g.arena,d=g.trial,n=d.groups[a.wave++],t=Math.max(g.lane.entry,g.time);
  a.open=false;a.step=0;a.ready=t;a.wrong=0;
  a.order=Array.from({length:d.seals},(_,i)=>i+1);
  for(let i=d.seals-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a.order[i],a.order[j]]=[a.order[j],a.order[i]];
  }
  a.phase=Math.random()*tau;
  g.lane.group=a.wave-1;
  const camp={awake:true};
  for(let i=0;i<n;i++){
    const b=i*tau/n+.6*a.wave;
    const e=g.spawn({x:a.x+203*Math.cos(b),y:a.y+139*Math.sin(b)},i%3,false);
    e.region=1;e.camp=camp;e.angle=b+Math.PI;e.next=t+1.4;
    e.max=e.hp=Math.round(d.hp*640*3.4/(d.groups.length*Math.sqrt(n)));
    e.arrived=g.time;
  }
}
export function flyingBooks(g){
  const a=g.arena,dt=Math.max(0,g.time-g.lane.entry);
  const turn=a.phase+(g.reducedMotion?0:dt*g.trial.tempo*(a.wave%2?1:-1));
  return a.order.map((num,i)=>{
    const dir=turn+i*tau/a.order.length;
    return {num,x:a.x+211*Math.cos(dir),y:a.y+6+160*Math.sin(dir)};
  });
}
export function touchBook(g,x,y){
  const a=g.arena,t=g.time;
  if(!a?.archive||a.open||g.state!=='fight'||t<g.lane.entry)return false;
  const q=flyingBooks(g).find(b=>b.num>a.step&&Math.hypot(x-b.x,y-b.y)<=52);
  if(!q)return false;
  if(t<a.ready)return true;
  if(q.num!==a.step+1){
    a.step=Math.max(0,a.step-1);a.ready=t+.52;a.wrong=a.ready;
    g.visual('linkForm',q,.36,{kind:'flare',size:123});g.sound('hurt');
    return true;
  }
  a.step++;a.ready=t+.09;
  g.visual('linkForm',q,.46,{kind:'petals',size:150,dir:q.num});
  g.sound('up');
  if(a.step===a.order.length){
    a.counters++;a.open=true;
    g.hero.guard=Math.max(g.hero.guard,t+1.25);
    g.visual('linkForm',a,.59,{kind:'nova',size:465});
    for(const e of g.mobs){
      if(e.hp<=0)continue;
      e.cast=null;e.stun=t+1.2;e.next=t+1.5;
      g.visual('linkForm',e,.41,{kind:'petals',size:129,dir:e.angle});
      g.damage(e,Math.max(1,.28*e.max/g.status.attack),-1,{credit:'counter'});
    }
    g.sound('shatter');
  }
  return true;
}
