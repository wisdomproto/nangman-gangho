import {promote} from './invasion.js';
import {bounds,clamp} from './terrain.js';

// Each group lives independently. Vacancies are filled in open ground away
// from the camera, so a sweep never resets another group or the player.
const random=(a,b)=>a+Math.random()*(b-a);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const offset=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
const tau=2*Math.PI;
const population=11;
// Expand each encounter rather than scattering more distant patrols on the map.
// Every fourth camp is a bigger rush. Keep a ceiling on repeat campaigns.
const reinforcements=[0,2,4,6,8,11,14,17,20,24];
// Reference damage for gate 1 and gate 10 of each field, including typical
// critical hits. A better weapon never raises the HP of the next pack.
const fieldCurve=[
  [32,176],[200,350],[380,565],[590,900],[1110,1660],
  [1850,2750],[3400,4850],[5300,7200],[8000,10800],[12800,17800]
];
export function fieldHealth(step,round){
  if(round>=2){
    const unit=(11000+step*185)*1.25**(round-2);
    return [3.25,1,7.4].map(n=>Math.round(unit*n));
  }
  const [start,end]=fieldCurve[Math.floor(step/10)];
  const unit=(start+(end-start)*(step%10)/9)*1.56**(round-1);
  return [3.25,1,7.4].map(n=>Math.round(unit*n));
}
function site(g,initial){
  const f=g.hunt,h=g.hero;
  let best,score=-Infinity;
  for(let i=0;i<48;i++){
    const p={x:random(bounds.x+120,bounds.r-120),y:random(bounds.y+166,bounds.b-174)};
    const d=distance(h,p);
    if(d<(initial?315:725))continue;
    let gap=1000;
    for(const c of f.groups)gap=Math.min(gap,distance(c,p));
    if(!initial&&f.trail.some(q=>distance(p,q)<225))gap-=140;
    const value=Math.min(520,gap)+random(0,65);
    if(value>score){score=value;best=p}
  }
  return best;
}
function addGroup(g,p,initial){
  if(!p)return;
  const f=g.hunt;
  const regular=Math.floor(random(7,11))+Math.floor(g.info.map/4);
  const extra=f.extra+(++f.arrivals%4===0?Math.floor(f.extra/2):0);
  const count=regular+extra;
  const camp={...p,count,live:count,awake:false};
  f.groups.push(camp);
  const heading=random(0,tau);
  for(let i=0;i<count;i++){
    // Leave ranged enemies in the middle. A light outer rank reaches the
    // hero first, then closes in around the same point as the main pack.
    const flank=i>=regular;
    const home=offset(p,heading+i*2.4,14+Math.sqrt(i)*(extra?random(19,24):random(26,35)));
    home.x=clamp(home.x,bounds.x+34,bounds.r-34);
    home.y=clamp(home.y,bounds.y+34,bounds.b-34);
    const delay=.2+random(0,.36);
    const e=flank?g.footSoldier(home,delay):g.spawn(home,i%6===5?2:i%5===1?1:0,false,delay);
    if(g.p.round>=2&&i===0)promote(e,f.arrivals);
    e.patrolTick=i%8;
    e.camp=camp;e.home=home;
    e.patrol=heading+i*(extra?1.71:2.4);
    if(!initial)e.arrived=g.time;
  }
  g.total+=count;
  return camp;
}
function openField(g){
  const h=g.hero;
  const extra=reinforcements[g.info.crowd]+(g.p.round>=2?4+Math.floor(g.info.map/3):0);
  g.hunt={health:fieldHealth(g.p.step,g.p.round),groups:[],trail:[],focus:null,prey:null,refill:0,vx:0,vy:0,extra,arrivals:0,look:0};
  const a=random(0,tau);
  h.x=960+random(-200,200);h.y=1140+random(-200,200);h.angle=a;
  g.camera={x:h.x,y:h.y-25};g.total=0;
  addGroup(g,offset(h,a,184),true);
  for(let i=1;i<population;i++)addGroup(g,site(g,true),true);
  g.startCount=g.total;
}
function replenish(g){
  const f=g.hunt;
  if(g.time<f.refill)return;
  f.groups=f.groups.filter(c=>c.live>0);
  // Track surviving pursuers, not an empty patch of ground they left behind.
  for(const c of f.groups)if(c.awake){
    let x=0,y=0,count=0;
    for(const e of g.mobs)if(e.camp===c&&e.hp>0){x+=e.x;y+=e.y;count++}
    if(count){c.x=x/count;c.y=y/count}
  }
  // Nearby groups start to close in as the hero approaches. Limit this
  // advance so distant camps stay in place and the hero still crosses the map.
  if(f.extra&&g.p.auto&&f.groups.filter(c=>c.awake).length<(f.extra>=14?3:2)){
    let next,nearest=315+f.extra*18;
    for(const c of f.groups)if(!c.awake){
      const d=distance(g.hero,c);
      if(d<nearest){nearest=d;next=c}
    }
    if(next)next.awake=true;
  }
  if(f.groups.length<population){
    addGroup(g,site(g,false),false);
    f.refill=g.time+random(.28,.57)/(1+f.extra*.036);
  }else f.refill=g.time+.15;
}
// Walk around home until the hero reaches the group. A target selection
// across the map must not pull every enemy over to the hero.
function patrol(g,e,dt,d){
  const camp=e.camp;
  if(!e.home||camp.awake)return false;
  if(d<198||distance(g.hero,camp)<252){camp.awake=true;return false}
  const phase=g.time*.91+e.patrol;
  const dest=offset(e.home,phase,21+10*Math.sin(phase*2.1));
  const len=distance(dest,e);
  e.moving=len>6;
  if(e.moving){
    const n=Math.min(len,dt*e.speed*.38);
    e.angle=Math.atan2(dest.y-e.y,dest.x-e.x);
    e.x+=n*(dest.x-e.x)/len;e.y+=n*(dest.y-e.y)/len;e.stride+=n/66;
  }
  return true;
}
// Pick a real opponent at the leading edge of the next group. Attackers who
// have closed in take priority over an unengaged group across the map.
function choose(g){
  const f=g.hunt,h=g.hero;
  let focus=null,score=Infinity;
  for(const e of g.mobs){
    const c=e.camp;
    if(!c||!c.live||e.hp<=0)continue;
    const d=distance(e,h);
    const recent=!c.awake&&f.trail.some(q=>distance(q,c)<245);
    const cost=d+(recent?115:0)-(c.awake&&d<220?160:0);
    if(cost<score){focus=c;score=cost}
  }
  f.focus=focus;f.prey=null;
}
function navigate(g,dt){
  const f=g.hunt,h=g.hero;
  if(f.focus&&!f.focus.live){
    // Let the killing blow read before setting off, even on a one-shot.
    if(g.time-g.chain<.16){f.vx=f.vy=0;return null}
    f.trail.push({x:h.x,y:h.y});
    if(f.trail.length>5)f.trail.shift();
    f.focus=null;
  }
  if(!f.focus)choose(g);
  if(!f.focus)return null;
  // Keep the group until its last member falls, even if a knockback sends
  // a ranged enemy away. Only the individual being chased can change.
  let prey=null,best=Infinity;
  for(const e of g.mobs)if(e.camp===f.focus&&e.hp>0){
    const cost=distance(h,e)-(e===f.prey?24:0);
    if(cost<best){best=cost;prey=e}
  }
  if(!prey){f.focus=null;f.vx=f.vy=0;return null}
  f.prey=prey;
  const v=f.event;
  if(v?.kind==='raid'&&!v.result&&(g.time<v.ready||v.wave)){f.vx=f.vy=0;return null}
  const dx=prey.x-h.x,dy=prey.y-h.y,d=Math.hypot(dx,dy);
  const stationary=Math.hypot(f.vx,f.vy)<.04;
  if(d<=(stationary?84:65)||h.state&&g.time<h.state.at+h.state.wind+.1){
    f.vx=f.vy=0;
    if(!h.state)h.angle=Math.atan2(dy,dx);
    return null;
  }
  const k=1-Math.exp(-dt*15);
  f.vx+=(dx/d-f.vx)*k;f.vy+=(dy/d-f.vy)*k;
  const speed=clamp((d-50)/76,.42,1.19);
  return {x:f.vx*speed,y:f.vy*speed};
}
function recover(g){
  const h=g.hero;
  h.hp=g.status.max;h.guard=g.time+2.4;h.hurt=0;h.recoil=null;
  g.visual('inner',h,.9,{row:4,size:240,face:1,follow:true});
  g.notify('기력을 회복하고 사냥을 계속해요');
}

export {openField,replenish,patrol,navigate,recover};
