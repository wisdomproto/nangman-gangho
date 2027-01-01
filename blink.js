import {blinkId,techniques} from './codex.js';
import {artScale} from './masters.js';

const art=techniques[blinkId];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);

// Alternate flanks for successive slashes. Try the opposite side if the
// intended landing is against a field boundary or the edge of the road.
function leap(g,act,target){
  const h=g.hero,dir=angle(h,target),side=act.struck.size%2?1:-1;
  const spread=distance(h,target)>115?.38:1.22;
  const reach=target.r+34;
  let end,best=-Infinity;
  for(const offset of [side*spread,-side*spread,0,Math.PI]){
    const a=dir+Math.PI+offset;
    const p={x:target.x+Math.cos(a)*reach,y:target.y+Math.sin(a)*reach};
    g.contain(p);
    const score=Math.min(reach,distance(target,p))+Math.min(55,distance(h,p))*.5;
    if(score>best+.01){best=score;end=p}
  }
  act.at=g.time;act.from={x:h.x,y:h.y};act.to=end;act.target=target;act.landed=false;
  act.a=angle(h,end);h.angle=act.a;h.moving=false;
  g.visual('blink',h,.235,{dir:act.a,len:distance(h,end),skin:g.p.skin,ride:g.p.ride});
  g.sound('cast',blinkId,act.a);
}

export function startBlink(g,target){
  const act=g.stance(blinkId,target,angle(g.hero,target),art.wind,.14);
  act.struck=new Set();act.camp=target.camp;
  if(g.hunt)g.hunt.vx=g.hunt.vy=0;
  leap(g,act,target);
  g.onRelease?.(act);
}

// The next victim is chosen at the end of each strike, after deaths and
// knockback. An expired target never causes an extra hit or a cross-wave jump.
export function stepBlink(g,act){
  const h=g.hero,e=act.target,age=g.time-act.at;
  if(h.hp<=0){h.state=null;return}
  if(!act.landed){
    const t=Math.min(1,age/art.wind),u=t*t*(3-2*t);
    h.x=act.from.x+(act.to.x-act.from.x)*u;
    h.y=act.from.y+(act.to.y-act.from.y)*u;
    g.contain(h);
    if(t<1)return;
    act.landed=true;
    if(e.hp>0&&g.mobs.includes(e)&&!(e.seal>g.time)&&distance(h,e)<=e.r+85){
      h.angle=act.a=angle(h,e);
      act.struck.add(e);
      const last=act.struck.size===art.hops;
      g.visual('blinkCut',e,.23,{dir:act.a,flip:act.struck.size%2===0,last,lift:e.size*.48});
      g.damage(e,art.power*artScale(blinkId,g.status.points[blinkId]),blinkId,{dir:act.a,last});
    }
  }
  if(act.stop){h.state=null;return}
  if(age<art.interval)return;
  let next,near=art.followRange;
  if(act.struck.size<art.hops){
    for(const foe of g.mobs){
      if(foe.camp!==act.camp||foe.hp<=0||foe.seal>g.time||act.struck.has(foe))continue;
      const d=distance(h,foe);
      if(d<=near){next=foe;near=d}
    }
  }
  if(next){leap(g,act,next);return}
  if(age>=art.interval+.055){
    h.state=null;
    g.cooldown=Math.max(g.cooldown,g.time+.04);
  }
}
