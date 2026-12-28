import {hasFortune,spiritFriend} from './fortunes.js';
import {isSupport} from './codex.js';

export const moonPower=90,moonCadence=6,moonDelay=8;
export const healingThreshold=35,healingRate=3,healingDelay=45;

const alive=(g,e)=>e.hp>0&&!e.ore&&!(e.seal>g.time)&&!(e.wake>g.time);
function nearestTarget(g,origin,radius){
  let victim;
  for(const e of g.mobs){
    if(!alive(g,e))continue;
    const d=Math.hypot(e.x-origin.x,e.y-origin.y);
    if(d<radius){victim=e;radius=d}
  }
  return victim;
}

export function aidFromCave(g,a){
  if(a.id<0||g.preview||g.style?.repeating||!hasFortune(g.p,'cave')||isSupport(a.id))return;
  const group=g.lane?.group;
  const active=()=>g.hero.hp>0&&g.state==='fight'&&g.lane?.group===group;
  g.event(a.wind+.025,()=>{
    if(a.cancelled||!active())return;
    g.moonCount=Math.min(moonCadence,g.moonCount+1);
    if(g.moonCount<moonCadence||g.time<g.moonReady)return;
    const h=g.hero,victim=nearestTarget(g,h,320);
    if(!victim)return;
    g.moonCount=0;g.moonReady=g.time+moonDelay;
    const start={x:h.x,y:h.y-68},flight=.23+Math.hypot(h.x-victim.x,h.y-victim.y)/2400;
    g.visual('moonBlade',start,flight,{victim,group});
    g.sound('cast',0,a.a);
    function land(target,turns){
      if(!active())return;
      if(!alive(g,target)){
        // Bend the same blade through the missed target, never pay a second hit.
        const next=turns<3&&nearestTarget(g,target,180);
        if(!next)return;
        const from={x:target.x,y:target.y-target.size*.48};
        const span=.075+Math.hypot(next.x-target.x,next.y-target.y)/1400;
        g.visual('moonBlade',from,span,{victim:next,turn:true,group});
        g.event(span,()=>land(next,turns+1));
        return;
      }
      const dir=Math.atan2(target.y-start.y,target.x-start.x);
      g.visual('moonBloom',target,.38,{dir,lift:target.size*.48});
      g.damage(target,moonPower,-1,{dir,discipline:true,credit:'moon'});
    }
    g.event(flight,()=>land(victim,0));
  });
}

export function doctorPulse(g){
  const h=g.hero,max=g.status.max;
  if(g.preview||h.hp<=0||h.hp*100>max*healingThreshold||g.time<g.nextPulse||!hasFortune(g.p,'doctor'))return;
  const amount=Math.round(max*healingRate/100);
  h.hp+=amount;
  g.nextPulse=g.hunt?g.time+healingDelay:Infinity;
  g.visual('jadePulse',h,.72);
  g.text(h,'청명지체 +'+amount,'heal');
}

export function followSpirit(g,dt){
  if(g.p.friend!==spiritFriend||g.preview||!hasFortune(g.p,'spirit')){g.pet=null;return}
  const h=g.hero,dir=Math.cos(h.angle)<0?-1:1;
  const x=h.x-48*dir,y=h.y-14;
  let pet=g.pet;
  if(!pet||Math.hypot(x-pet.x,y-pet.y)>230){
    g.pet={x,y,dir};return;
  }
  const mix=1-Math.exp(-dt*6);
  pet.x+=(x-pet.x)*mix;pet.y+=(y-pet.y)*mix;
  if(Math.abs(h.x-pet.x)>8)pet.dir=h.x>pet.x?1:-1;
}
