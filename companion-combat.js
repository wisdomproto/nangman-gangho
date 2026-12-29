import {bondGoals,bondLevel,maxBond,partnerPower,partners,friends,friendAvailable} from './companions.js';
import {isSupport} from './codex.js';
import {clamp} from './terrain.js';

export const duetDelay=13;
const unit=v=>clamp(v,0,1);
export const ease=v=>unit(v)**2*(3-2*unit(v));
export const point=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
export const toward=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
export const lerp=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const pos=p=>({x:p.x,y:p.y});
const chest=p=>({x:p.x,y:p.y-31});
const canHit=(g,e)=>e&&e.hp>0&&!e.ore&&!(e.seal>g.time)&&!(e.wake>g.time)&&(!e.camp||e.camp.awake);
const solo=kind=>kind==='career'||kind==='rival';
const teamKey=(id,duet)=>(duet?'duet:':'friend:')+id;

// Companions do not replace a duel opponent, solve a scroll puzzle or mine ore.
// Training uses the same attacks, but never writes to the player's bond.
export function summonPartner(g){
  const id=g.p.friend;
  if(g.pet&&g.pet.id!==id){
    g.partnerReady=g.pet.ready;g.duetAt=g.pet.duetAt;
  }
  if(!id||solo(g.trial?.kind)||g.trial?.encounter==='duel'||g.preview||!friendAvailable(g.p,id)){g.pet=null;return}
  if(g.pet?.id===id)return;
  const h=g.hero,dir=Math.cos(h.angle)<0?-1:1;
  const start=Math.max(g.time,g.lane?.entry||0);
  g.pet={id,x:h.x-62*dir,y:h.y+17,dir,following:dir,stride:0,ready:Math.max(start+.38,g.partnerReady||0),duetAt:Math.max(start+1.35,g.duetAt||0),play:null};
  g.contain(g.pet);
}
function closest(g,p,r,preferBoss=false){
  let target;
  for(const e of g.mobs){
    if(!canHit(g,e))continue;
    const d=dist(p,e);
    if(preferBoss&&e.boss&&d<=355)return e;
    if(d<r){r=d;target=e}
  }
  return target;
}
function levelHit(g,a){
  if(a.earned||!g.live||g.trial?.kind==='training'||g.preview||g.p.friend!==a.id)return;
  a.earned=true;
  const p=g.p,prior=bondLevel(p,a.id);
  if(prior>=maxBond)return;
  p.bonds[a.id]++;
  if(p.bonds[a.id]===bondGoals[prior]){
    const lv=prior+1;
    g.notify(friends[a.id][0]+' 친밀도 Lv.'+lv+(lv===maxBond?' · 합격기 개방!':''),1.65);
    g.sound('up');
  }
}

// Each timed strike is also its own drawing instruction. Coordinates are fixed
// at release except for guided feathers. Segment tests use the same endpoints.
export function planAttack(id,pet,hero,enemy,duet,at,targets=[enemy]){
  const from=pos(pet),aim=pos(enemy),h=pos(hero),dir=toward(from,aim),side=Math.cos(dir)<0?-1:1;
  const a={id,duet,at,from,aim,h,dir,side,strikes:[],span:1.25,boost:1};
  const add=(type,time,start,end,r,power,props={})=>{
    a.strikes.push({type,time,start,end,r,power,dir:toward(start,end),...props});
  };
  const pi=Math.PI,origin=chest(h);
  if(id===1){
    const count=duet?5:2;
    for(let i=0;i<count;i++){
      const angle=dir+(duet?i*2*pi/count:(i?1:-1)*1.24);
      add('shadow',.31+i*.093,point(aim,angle,-92),point(aim,angle,64),46,duet?20:16,{i});
    }
    add('sickle',duet ? .83 : .53,duet?h:from,aim,duet?121:74,duet?64:23);
    if(duet)a.span=1.48;
  }else if(id===2){
    const n=duet?10:4;
    for(let i=0;i<n;i++){
      const start=duet&&i%2?origin:{x:from.x,y:from.y-64};
      const target=targets[i%targets.length],flight=.25+Math.min(.23,dist(target,start)/1280);
      add('feather',.26+i*.046+flight,start,pos(target),duet?61:49,duet?16:14,
        {target,flight,bend:(i%2?1:-1)*(54+19*(i%5)),pos:start});
    }
    a.span=duet?1.54:1.35;
  }else if(id===3){
    a.crash=point(aim,dir,23);
    add('charge',.2,from,a.crash,74,18,{victims:new Set()});
    add('hammer',.59,from,a.crash,114,42);
    if(duet)for(let i=-1;i<=1;i++){
      const end=point(a.crash,dir+i*.82,92);
      add('fault',.77+.11*Math.abs(i),h,end,126,38,{i});
    }
    if(duet)a.span=1.55;
  }else if(id===4){
    const tip=point(aim,dir,62);
    add('petal',.29,from,tip,57,28);
    add('petal',.55,tip,point(from,dir,16),62,32,{reverse:true});
    if(duet){
      add('twin',.61,h,point(aim,toward(h,aim),86),78,42);
      add('bloom',.81,h,aim,123,69);a.span=1.53;
    }
  }else if(id===5){
    const mouth={x:from.x+side*29,y:from.y-47};
    const angle=toward(mouth,chest(aim)),n=duet?6:4;
    for(let i=0;i<n;i++){
      const start=duet&&i%2?origin:mouth;
      const phi=toward(start,chest(aim))+(i/(n-1)-.5)*.29;
      add('breath',.32+i*.125,start,point(start,phi,duet?407:341),duet?62:51,duet?24:15,{i});
    }
    a.mouth=mouth;a.beam=angle;a.span=duet?1.61:1.39;
  }else{
    const n=duet?5:3;
    for(let i=0;i<n;i++){
      const offset=i-(n-1)/2;
      const start=point(from,dir+pi/2,offset*(duet?55:21));
      add('lance',.29+i*.095,start,point(aim,toward(start,aim),132),32,21,{i});
    }
    if(duet){
      add('glacier',.86,h,aim,129,75);
      a.span=1.57;
    }
  }
  return a;
}

// A guided quill can switch targets in flight. Keep the last position as
// the new launch point so the tail doesn't jump across the screen.
function fly(g,z,t){
  if(t<z.time-z.flight)return;
  if(!canHit(g,z.target)){
    const next=closest(g,z.pos,240);
    if(next){
      z.target=next;z.start=z.pos;z.flight=Math.max(.008,z.time-t);z.bend*=.42;
    }
  }
  if(canHit(g,z.target))z.end=pos(z.target);
  const u=unit(1-(z.time-t)/z.flight),end=chest(z.end);
  const at=point(lerp(z.start,end,u),toward(z.start,end)+Math.PI/2,Math.sin(Math.PI*u)*z.bend);
  if(dist(at,z.pos)>.01)z.dir=toward(z.pos,at);
  z.pos=at;
}
function crosses(e,start,end,r){
  const dx=end.x-start.x,dy=end.y-start.y;
  const k=unit(((e.x-start.x)*dx+(e.y-start.y)*dy)/(dx*dx+dy*dy||1));
  return (e.x-start.x-k*dx)**2+(e.y-start.y-k*dy)**2<=(r+e.r)**2;
}
function strike(g,a,z,t){
  const charge=z.type==='charge',ray=z.type==='breath';
  const end=charge?lerp(z.start,z.end,ease((t-.2)/.27)):z.end;
  const segment=charge||ray||['shadow','petal','twin','lance'].includes(z.type);
  const type=charge?40:partners[a.id].sound;
  for(const e of g.mobs){
    if(!canHit(g,e)||z.victims?.has(e))continue;
    const victim=ray?{x:e.x,y:e.y-31,r:e.r}:e;
    if(segment){
      if(!crosses(victim,z.start,end,z.r))continue;
    }else if(dist(end,e)>z.r+e.r)continue;
    z.victims?.add(e);
    const before=e.hp;
    const impact={credit:teamKey(a.id,a.duet),origin:z.start,dir:z.dir,discipline:true,
      partner:a.id,glance:ray&&z!==a.strikes.at(-1)};
    if(charge){impact.pull=true;impact.drift=a.crash}
    const splash=z.type==='feather'&&e!==z.target;
    g.damage(e,z.power*a.boost*(splash?.55:1),type,impact);
    if(e.hp<before)levelHit(g,a);
  }
  if(!charge||t>=.47)z.done=true;
}
export function advancePlay(g,a){
  const t=g.time-a.at;
  for(const z of a.strikes){
    if(z.done)continue;
    if(z.type==='feather')fly(g,z,t);
    if(t>=z.time)strike(g,a,z,t);
  }
}
function start(g,pet,target,duet){
  const id=pet.id,mate=partners[id];
  const others=id===2?g.mobs.filter(e=>e!==target&&canHit(g,e)&&dist(target,e)<178).slice(0,9):[];
  const play=planAttack(id,pet,g.hero,target,duet,g.time,[target,...others]);
  play.boost=partnerPower(g.p,id);
  play.group=g.lane?.group;
  pet.dir=play.side;pet.play=play;
  pet.ready=g.time+mate.delay;
  if(duet)pet.duetAt=g.time+duetDelay;
  g.sound('cast',mate.sound,play.dir);
}

export const duetReady=(p,pet,now)=>!pet.play&&now>=pet.duetAt&&p.bonds?.[pet.id]>=bondGoals.at(-1);
export function queueDuet(g,action){
  const p=g.pet;
  if(!p||g.style?.repeating||action.id<0||isSupport(action.id)||!duetReady(g.p,p,g.time+action.wind))return;
  const group=g.lane?.group;
  g.event(action.wind,()=>{
    if(action.cancelled||g.pet!==p||group!==g.lane?.group||!duetReady(g.p,p,g.time)||g.hero.hp<=0)return;
    const victim=canHit(g,action.target)&&dist(g.hero,action.target)<360?action.target:closest(g,g.hero,325,true);
    if(victim)start(g,p,victim,true);
  });
}

export function followPartner(g,dt){
  if(g.preview||!g.p.friend){if(g.pet)summonPartner(g);return}
  if(g.pet?.id!==g.p.friend)summonPartner(g);
  const p=g.pet,h=g.hero,t=g.time;
  if(!p)return;
  if(p.play){
    if(p.play.group!==g.lane?.group||t>=p.play.at+p.play.span)p.play=null;
    else{
      advancePlay(g,p.play);
      if(t<p.play.at+p.play.span-.42)return;
    }
  }
  const heading=Math.cos(h.angle);
  if(Math.abs(heading)>.22)p.following=Math.sign(heading);
  const goal={x:h.x-62*p.following,y:h.y+(p.id===2||p.id===5?-16:22)};
  g.contain(goal);
  // Turn toward the direction of travel when crossing behind the hero.
  if(Math.abs(goal.x-p.x)>16)p.dir=goal.x>p.x?1:-1;
  else p.dir=p.following;
  const d=dist(goal,p),v=Math.min(d,dt*Math.min(d>390?946:594,d*6));
  if(d>.05){p.x+=(goal.x-p.x)*v/d;p.y+=(goal.y-p.y)*v/d}
  p.moving=d>6;p.dash=d>82;
  p.stride+=v/91;
  if(p.play||t<p.ready||t<p.scan||d>147||h.hp<=0)return;
  p.scan=t+.095;
  const target=closest(g,h,270,true);
  if(target)start(g,p,target,false);
}
