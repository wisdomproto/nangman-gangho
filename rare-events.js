// Rare hunters share the ordinary field incident slot and the loot chest.
// Only the selected visitor is decoded, a few seconds before it walks in.
export const rares={
  gold:{name:'황금 도적',attack:'금화 삼연투',index:0,span:14,size:94,hp:9,speed:139,reach:180,wind:.91,delay:1.41,loot:['coins',560,75,'금화']},
  chest:{name:'보물 운반꾼',attack:'보물함 강타',index:1,span:18,size:123,hp:13,speed:116,reach:94,wind:1.15,delay:1.62,loot:['stones',150,15,'소환석']},
  mask:{name:'마교 자객',attack:'쌍월섬',index:2,span:15,size:98,hp:10,speed:182,reach:202,wind:.78,delay:1.33,loot:['ore',5,1,'강화석']}
};
const keys=Object.keys(rares);
const unit=x=>Math.min(1,Math.max(0,x));
const shift=(o,a,r)=>({x:o.x+Math.cos(a)*r,y:o.y+Math.sin(a)*r});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// One roll in a quiet interval between normal incidents. The image may
// finish loading in a lane, but cannot spawn or spend time there.
export function rareSlot(g,clock){
  if(g.p.round===1&&g.p.step<2||!clock.last)return;
  if(!clock.rolled&&clock.left<clock.rollAt){
    clock.rolled=true;
    if(Math.random()<.38||clock.misses>=2){
      const options=keys.filter(k=>k!==clock.previous);
      const kind=options[Math.floor(Math.random()*options.length)];
      clock.wait={kind,ready:!g.prepareRare};
      if(g.prepareRare){
        const wait=clock.wait;
        g.prepareRare('rare-'+kind).then(()=>{wait.ready=true},()=>{wait.failed=true});
      }
    }else clock.misses=(clock.misses||0)+1;
  }
  const request=clock.wait;
  if(!request||request.failed||!request.ready||clock.left>clock.rollAt-5)return;
  if(g.trance.active||g.hero.dash||g.hero.state?.leap||clock.left<10)return;
  clock.previous=request.kind;clock.misses=0;clock.wait=null;
  return request.kind;
}

// The launch heading is fixed on tell, so walking away really dodges it.
export const fan=[-.37,0,.37];
export const coinReach=260;
export const coinFlight=.43;
export const lungeTime=.195;
const rows=[0,1,2,1,0,3,4,3];
export function rareHeading(a){
  const dir=(Math.round(a*4/Math.PI)%8+8)%8;
  return {row:rows[dir],flip:dir>=3&&dir<=5};
}
function windup(g,v,e,range){
  const spec=e.rare,from={x:e.x,y:e.y},dir=e.angle;
  const point=shift(e,dir,spec.index===2?Math.min(260,range+64):spec.index===1?61:coinReach);
  g.contain(point);
  v.warning=e.tell={...point,dir,from,at:g.time,impact:g.time+spec.wind,kind:e.guest,r:[19,97,38][spec.index]};
  e.windBrace=v.warning.impact+.56;
  e.moving=false;
}
export function rareFrame(e,t,dead){
  if(dead||t<e.stagger)return 10;
  const w=e.tell;
  if(!w){
    if(e.moving)return Math.floor(e.stride*4)%4;
    if(e.hurt>t)return 10;
    return rareHeading(e.angle).row===0?4:11;
  }
  const f=(t-w.at)/(w.impact-w.at);
  if(f<.31)return 4;
  if(f<.62)return 5;
  // The box is already moving down on 7. The fan and knives release on 7.
  if(e.guest==='chest')return f<.89?6:f<1?7:t<w.impact+.21?8:9;
  return f<1?6:t<w.impact+.12?7:t<w.impact+.26?8:9;
}
export function canRiposte(e,t){
  return !!e.tell&&!e.tell.fired&&t<e.tell.impact&&t>=e.tell.at+.15;
}
export function touchRare(g,x,y){
  const v=g.hunt?.event,e=v?.troops[0],t=g.time;
  if(!v?.rare||v.result||!e||e.hp<=0||g.state!=='fight'||!canRiposte(e,t))return false;
  if(Math.abs(x-e.x)>e.size*.62||y>e.y+18||y<e.y-e.size-e.lift-55)return false;
  e.stagger=t+1.08;e.windBrace=e.stagger;e.lift=0;
  v.next=e.stagger+.72;v.warning=e.tell=null;
  g.visual('rareBreak',e,.64,{dir:e.angle,kind:e.guest});
  g.sound('counter');
  if(!g.reducedMotion){g.shake=Math.max(g.shake,4);g.hold=.036}
  g.damage(e,1,-1,{discipline:true,riposte:Math.ceil(e.max*.32),dir:e.angle+Math.PI});
  return true;
}
function across(a,b,p,r){
  const dx=b.x-a.x,dy=b.y-a.y;
  const k=unit(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(p.x-a.x-k*dx,p.y-a.y-k*dy)<=r;
}
function strike(g,v,e,w,dt){
  const h=g.hero,age=g.time-w.impact;
  if(!w.fired){
    w.fired=true;
    const slam=e.guest==='chest';
    g.sound('rareAttack',e.rare.index,w.dir);
    g.visual('rareStrike',slam?w:w.from,slam?.58:.63,{kind:e.guest,w,dir:w.dir});
    if(slam){
      if(!g.reducedMotion)g.shake=Math.max(g.shake,4);
      if(distance(h,w)<=w.r)g.hurtHero(46,e);
    }
  }
  if(e.guest==='gold'&&age-dt<coinFlight&&!w.hit){
    for(const angle of fan){
      const a=w.dir+angle;
      const coin=t=>shift(w.from,a,coinReach*unit(t/coinFlight));
      if(across(coin(age-dt),coin(age),h,w.r)){
        w.hit=true;g.hurtHero(22,e);break;
      }
    }
  }
  if(e.guest==='mask'&&age-dt<lungeTime){
    const k=unit(age/lungeTime),p={x:w.from.x+(w.x-w.from.x)*k,y:w.from.y+(w.y-w.from.y)*k};
    if(!w.hit&&across(e,p,h,w.r)){
      w.hit=true;g.hurtHero(34,e);
    }
    Object.assign(e,p);
  }
  if(age>.49){
    e.tell=v.warning=null;e.windBrace=g.time;
    v.next=g.time+e.rare.delay;v.turn++;
  }
}
export function stepRare(g,e,dt){
  const spec=e.rare,t=g.time,v=g.hunt.event,h=g.hero,w=e.tell;
  e.moving=false;e.lift=0;
  if(t<e.wake||t<e.stagger)return;
  if(!w?.fired&&(e.frozen>t||e.bound>t)){
    // Crowd control interrupts the wind-up, never a projectile already released.
    e.tell=v.warning=null;v.next=t+.32;return;
  }
  const dx=h.x-e.x,dy=h.y-e.y,dist=Math.hypot(dx,dy);
  if(w){
    e.angle=w.dir;
    if(spec.index===2)e.lift=19*Math.sin(Math.PI*unit((t-w.impact+.23)/.425));
    if(t>=w.impact)strike(g,v,e,w,dt);
  }else{
    const face=Math.atan2(dy,dx);
    if(t>=v.next&&dist<=spec.reach){
      e.angle=face;
      windup(g,v,e,dist);
    }else if(dist>spec.reach||(spec.index===1?dist>72:v.next-t>.115)){
      // Walk the box straight in. The other two ease into their orbit,
      // then plant and face the target before the attack.
      const side=v.turn%2?1:-1;
      const turn=spec.index===1||dist>spec.reach?0:Math.min(2.08,Math.max(0,1.55+(128-dist)*.021));
      e.angle=face+side*turn;
      const step=dt*spec.speed;
      Object.assign(e,shift(e,e.angle,step));e.stride+=step/53;e.moving=true;
    }else e.angle=face;
  }
  g.contain(e);v.camp.x=e.x;v.camp.y=e.y;
}
