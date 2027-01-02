import {clamp} from './terrain.js';
import {chargeBreak} from './guard-break.js';
import {dashId} from './codex.js';
import {reverseStage,advanceReversal} from './reversal.js';

// Keep the gold interval on the same clock as the contact. This gives a
// player reacting to the cue 13–14 frames at 30 fps without slowing combat.
export const windowSeconds=.45;
export const counterRatio=.05;
export const opening=1.2;
export const exposure=1.35;
export const counters=[
  {name:'청풍반격',beats:[.165],cue:0},
  {name:'배후일섬',beats:[.203],cue:24},
  {name:'파진삼련',beats:[.126,.224,.342],cue:14},
  {name:'환영폭진',beats:[.286],cue:42}
];
const smooth=t=>{const u=clamp(t,0,1);return u*u*(3-2*u)};
const point=p=>({x:p.x,y:p.y});

export function damageZone(z,h,margin=0){
  const nearest=clamp(h.x,Math.min(z.x,z.ex),Math.max(z.x,z.ex));
  return Math.hypot(h.x-nearest,h.y-z.y)<=z.r+h.r*.32+margin;
}

const autoMoving=g=>g.p.auto&&!g.input.x&&!g.input.y;
// A real threat to the feet must start the cue. Once gold, allow one
// auto-run step out of this exact zone while the player reaches for dash.
// Steering manually, a different hit or a cancelled cast has no grace.
export function threat(g){
  if(!g.lane||g.lane.parry||(g.trial&&!g.relay)||g.state!=='fight'||!g.boss||g.boss.hp<=0||g.hero.hp<=0||
    g.boss.seal>g.time||g.boss.brokenUntil>g.time||g.cds[dashId]>g.time||g.lane.dodge||g.boss.openUntil>g.time)return;
  let first;
  for(const z of g.lane.hazards){
    if(z.boss!==g.boss||z.hit||z.at>g.time||z.impact<=g.time)continue;
    // Crossing an earlier blast in a flurry must not replace the beat
    // already shown to the player with a different, nearly expired one.
    if(z===g.lane.goldZone&&damageZone(z,g.hero,autoMoving(g)?g.status.speed*windowSeconds:0))return z;
    if((!first||z.impact<first.impact)&&damageZone(z,g.hero))first=z;
  }
  return first;
}
export const onBeat=(g,z)=>z.impact>g.time&&z.impact-g.time<=windowSeconds+1e-8;

// Don't flash "지금 경공!" for a few frames when a cooldown ends or a
// moving hero clips the edge at the last instant. A manual read still
// works until impact, whether or not there was time for a visible cue.
export function dodgeSignal(g){
  const z=threat(g);
  if(z&&(z===g.lane.goldZone||z.impact-g.time>=.30))return z;
}
export function trackGold(g){
  const z=dodgeSignal(g);
  g.lane.goldZone=z&&onBeat(g,z)?z:null;
}

// Record before the dash moves the player. Recheck the exact attack at
// impact, so killing or sealing a boss during the wind-up voids the riposte.
export function armDodge(g){
  const zone=threat(g);
  if(!zone||!onBeat(g,zone))return false;
  g.lane.dodge={zone,origin:point(g.hero),path:g.p.path||0};
  // The earliest input can land exactly one normal dodge before impact.
  // Cover the simulation tick which crosses that contact as well.
  g.hero.guard=Math.max(g.hero.guard,zone.impact+1/120);
  return true;
}
function destination(g,boss,side,distance){
  const dest={x:boss.x+side*distance,y:boss.y};
  g.contain(dest);
  if(Math.abs(dest.x-boss.x)<boss.r+g.hero.r+3){
    dest.x=boss.x-side*distance;
    g.contain(dest);
  }
  return dest;
}
export function resolveDodge(g){
  const l=g.lane,d=l.dodge;
  if(!d)return;
  const z=d.zone,e=z.boss;
  if(!l.hazards.includes(z)||e.hp<=0||e!==g.boss||e.seal>g.time||g.hero.hp<=0){
    l.dodge=null;return;
  }
  if(!z.hit)return;
  l.dodge=null;
  // Show the blow that just missed. Interrupt only the remaining beats of
  // the same sequence, never another wave or a dungeon counter.
  const cast=z.duel||z.keeper;
  l.hazards=l.hazards.filter(q=>q.hit||q.boss!==e||(q.duel||q.keeper)!==cast);
  if(e.cast===cast)e.cast=null;
  const h=g.hero,t=g.time,{path,origin}=d,{beats,cue}=counters[path];
  e.openUntil=t+opening;
  chargeBreak(g,e,0,true);
  e.moving=false;
  e.next=Math.max(e.next,e.openUntil);
  l.bannerUntil=t;
  const side=origin.x<e.x?-1:1,behind=Math.cos(e.angle)<0?1:-1;
  const retreat=clamp(Math.abs(e.x-origin.x)+96,182,285);
  const end=destination(g,e,path===1?behind:side,[78,103,63,retreat][path]);
  const face=Math.atan2(e.y-end.y,e.x-end.x);
  const from=point(h);
  const finish=beats.at(-1)+.137;
  l.riposte={path,origin,boss:e,at:t,from,end,face,finish,count:0,
    span:[.14,.167,.112,.193][path],damage:Math.round(e.max*counterRatio)};
  reverseStage(g,d,l.riposte);
  h.state=null;h.dash=null;h.moving=false;
  h.guard=Math.max(h.guard,t+l.riposte.finish);
  h.angle=face;
  if(!l.riposte.reversal){
    g.sound('counter');
    g.sound('cast',cue,face);
  }
}

// The camera, footsteps, silhouette trail and hit coordinates all sample
// the same continuous route, including the sword crossing behind the chief.
export function footwork(a,age){
  const k=smooth(age/a.span);
  return {x:a.from.x+(a.end.x-a.from.x)*k,y:a.from.y+(a.end.y-a.from.y)*k};
}
export function advanceRiposte(g){
  const a=g.lane?.riposte;
  if(!a)return false;
  const e=a.boss,h=g.hero,age=g.time-a.at;
  if(e!==g.boss||e.hp<=0||e.seal>g.time||h.hp<=0||!a.reversal&&age>=a.finish){
    g.lane.riposte=null;
    return false;
  }
  Object.assign(h,footwork(a,age));
  h.angle=a.face;h.moving=false;
  const {beats}=counters[a.path];
  while(a.count<beats.length&&age>=beats[a.count]&&e.hp>0&&!(e.seal>g.time)){
    const i=a.count++,last=a.count===beats.length;
    const damage=Math.round(a.damage*a.count/beats.length)-Math.round(a.damage*i/beats.length);
    g.visual('riposteHit',e,.35,{path:a.path,index:i,face:a.face,last,lift:e.size*.4});
    g.damage(e,0,-1,{riposte:damage,credit:'riposte',discipline:true,last,dir:a.face,origin:point(h)});
    if(last&&!g.reducedMotion)g.shake=Math.max(4.8,g.shake);
  }
  if(a.reversal)advanceReversal(g,a.reversal);
  if(age>=a.finish){
    g.lane.riposte=null;
    return false;
  }
  return true;
}

// A short accent in simulation time. Like the victory slow-down it advances
// the countdown, the animation clocks and all projectiles at the same rate.
export function counterSpeed(g){
  const a=g.lane?.riposte;
  if(!a||g.reducedMotion)return 1;
  const age=g.time-a.at;
  if(a.reversal&&age>=a.reversal.peak)return .46+.54*smooth((age-a.reversal.peak)/.117);
  return .37+.63*smooth(age/.19);
}
