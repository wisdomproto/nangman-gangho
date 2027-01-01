import {refract} from './transcendent-combat.js';
import {iceBlast,thunderChain} from './links.js';
import {techniques,sixSwords,fingerRay} from './codex.js';
import {meridianBurst} from './masters.js';
import {burstArt,frames} from './impact-art.js';
import {frostRay,lightningRay} from './link-rays.js';
import {drawPrism} from './prism.js';
import {pointPose} from './forms.js';

// Each ray has its own direction and one advancing hit front. Positions are
// ground coordinates. A mount raises the muzzle in the view, never the hitbox.
const lift=25;
const profile=id=>id===2?sixSwords:fingerRay;
function fingertip(angle,ride){
  const p=pointPose(angle);
  const mounted=ride!==4,scale=mounted?56/69:1;
  const x=((p.x+p.dx)*scale+(mounted?[0,-8,-8,-10][ride]:0))*p.sign;
  const y=(p.y+p.dy)*scale-(mounted?[42,28,29,31][ride]:0);
  return {x,y};
}
function geometry(h,dir,aim,art){
  const tip=fingertip(dir,4);
  const x=h.x+tip.x,y=h.y+tip.y+lift;
  const dx=aim.x-x,dy=aim.y-y;
  const ux=Math.cos(dir),uy=Math.sin(dir);
  // Extremely close targets can overlap the extended hand. Keep the
  // finger pointed forward in this case, never bend a ray back at the caster.
  const angle=dir+Math.atan2(ux*dy-uy*dx,Math.max(art.reach*.52,ux*dx+uy*dy));
  const length=art.reach-Math.max(0,tip.x*ux+(tip.y+lift)*uy);
  return {x,y,angle,length};
}
function linearTarget(g,id,group){
  const h=g.hero,art=profile(id);
  let selected,best=-1;
  for(const aim of group){
    const dir=Math.atan2(aim.y-h.y,aim.x-h.x);
    const ray=geometry(h,dir,aim,art);
    let score=0;
    for(let j=0;j<art.pulses;j++){
      const a=ray.angle+spread(art,j),ux=Math.cos(a),uy=Math.sin(a);
      for(const e of group){
        const dx=e.x-ray.x,dy=e.y-ray.y;
        if(dx*ux+dy*uy>=-e.r&&Math.abs(dx*uy-dy*ux)<=art.width+e.r)score++;
      }
    }
    if(score>best){selected=aim;best=score}
  }
  return selected;
}
const spread=(art,i)=>art.spread?(i*2/(art.pulses-1)-1)*art.spread:0;
function castRays(g,id,target){
  const h=g.hero,art=profile(id),spec=techniques[id],wave=g.lane?.group;
  const action=g.stance(id,target,Math.atan2(target.y-h.y,target.x-h.x),spec.wind,spec.hold);
  const power=spec.power*action.scale;
  const valid=()=>!action.cancelled&&wave===g.lane?.group&&g.state==='fight';
  g.event(spec.wind,()=>{
    if(!valid())return;
    const dir=action.a,origin={x:h.x,y:h.y};
    const ray=geometry(h,dir,action.target,art);
    // Project from the rider's hand down towards chest height. Keep the
    // same path on the ground for targeting, damage and every mount.
    const tip=fingertip(dir,g.p.ride);
    const dx=h.x+tip.x-ray.x,dy=h.y+tip.y+lift-ray.y;
    action.releaseAt=g.time;
    const burst=action.burst;
    let preceding;
    const fire=index=>{
      if(!valid())return;
      const angle=ray.angle+spread(art,index),ux=Math.cos(angle),uy=Math.sin(angle);
      const vx=ux-dx/ray.length,vy=uy-1.38*dy/ray.length;
      const view={x:tip.x,y:tip.y,a:Math.atan2(vy,vx),scale:Math.hypot(vx,vy),dy};
      if(!index)g.onRelease?.(action);
      if(!action.link||index===0)g.sound(action.link?'linkCast':'cast',id,angle);
      // The early colours linger until the fan opens. Hit timing still ends
      // at the advancing front, and the final ray keeps its original lifetime.
      const final=burst&&index===meridianBurst.shots.length-1;
      const life=burst?(final?.23:.111):art.life+(art.pulses-1-index)*art.interval*.82;
      const beam=g.visual('beam',origin,life,{id,dir,index,ray,wave,angle,ux,uy,view,link:action.link,burst,final,
        speed:art.speed,width:final?meridianBurst.width:art.width,power:final?power*meridianBurst.finisher:power,front:0,hit:new Set()});
      if(id===2&&action.link){beam.preceding=preceding;preceding=beam}
    };
    fire(0);
    if(burst){
      for(let i=1;i<meridianBurst.shots.length;i++)g.event(meridianBurst.shots[i],()=>fire(i));
      return;
    }
    if(action.transcendent)refract(g,action,ray,art,power);
    for(let i=1;i<art.pulses;i++)g.event(i*art.interval,()=>fire(i));
  });
}
// Sweep in entry order even when a frame crosses several bodies. A survivor
// permanently absorbs the shot, including when another skill finishes it.
function focusRay(g,f,next,strikeHeight){
  const {ray,ux,uy}=f;
  if(f.lock){
    const e=f.lock;
    if(e.hp<=0||e.seal>g.time||!g.mobs.includes(e)){f.done=true;return}
    const x=e.x-f.x-f.view.x,y=e.y-strikeHeight(e)-f.y-f.view.y;
    f.view.a=Math.atan2(y,x);
    f.view.scale=Math.hypot(x,y)/f.front;
    // Each shot of the awakening spends its own power on contact. The
    // following shot traces the line again, even if this blocker has died.
    if(f.burst)return;
    while(f.count<fingerRay.hits&&g.time-f.lockAt>=f.count*.064){
      if(e.hp<=0||e.seal>g.time)break;
      f.count++;
      const last=f.count===fingerRay.hits;
      g.damage(e,f.power,26,{link:f.link?.name,dir:f.angle,last});
      if(last)g.visual(f.link?'linkIce':'fingerBreak',e,f.link?.46:.31,{lift:strikeHeight(e),dir:f.view.a,size:e.boss?282:203,finish:true});
    }
    return;
  }
  const contacts=[];
  for(const e of g.mobs){
    if(e.hp<=0||e.seal>g.time||f.hit.has(e))continue;
    const x=e.x-ray.x,y=e.y-ray.y,d=x*ux+y*uy;
    if(d<f.front-e.r-12||d>next+e.r||Math.abs(x*uy-y*ux)>e.r+f.width)continue;
    contacts.push({e,d});
  }
  contacts.sort((a,b)=>(a.d-a.e.r)-(b.d-b.e.r));
  for(const {e,d} of contacts){
    f.hit.add(e);
    const frozen=e.frozen>g.time;
    g.damage(e,f.power,26,{link:f.link?.name,dir:f.angle,last:!!f.final});
    if(f.link)iceBlast(g,f,e,frozen);
    if(f.final)g.visual('fingerBreak',e,.32,{lift:strikeHeight(e),dir:f.view.a,size:e.boss?310:222,finish:true});
    if(e.hp<=0)continue;
    f.front=Math.max(1,Math.min(ray.length,d));
    f.lock=e;f.lockAt=g.time;f.count=1;
    if(!f.burst)f.duration=g.time-f.at+.29;
    return focusRay(g,f,next,strikeHeight);
  }
  f.front=next;
}
function stepRay(g,f,strikeHeight){
  if(f.wave!==g.lane?.group){f.done=true;return}
  const {ray,ux,uy}=f;
  if(f.front>=ray.length&&!f.lock)return;
  const next=Math.min(ray.length,(g.time-f.at)*f.speed);
  if(f.id===26)return focusRay(g,f,next,strikeHeight);
  for(const e of g.mobs){
    if(e.hp<=0||e.seal>g.time||f.hit.has(e))continue;
    const dx=e.x-ray.x,dy=e.y-ray.y,along=dx*ux+dy*uy;
    if(along<f.front-e.r-12||along>next+e.r)continue;
    if(Math.abs(dx*uy-dy*ux)>e.r+f.width)continue;
    f.hit.add(e);
    if(f.link&&!ray.chained){ray.chained=true;thunderChain(g,e,f.power)}
    const offset=f.view.dy*(1-1.38*Math.max(0,along)/ray.length);
    g.damage(e,f.power,f.id,{link:f.link?.name,dir:f.angle,raise:Math.min(e.size*.4,-offset),index:f.index});
  }
  f.front=next;
}
// The last shot opens out from the fingertip. A short taper also keeps the
// muzzle smaller than the character's hand at very close range.
function flare(c,length,r){
  const neck=Math.min(length*.58,r*3.4);
  c.beginPath();
  c.moveTo(0,-r*.18);c.quadraticCurveTo(neck*.65,-r,neck,-r);
  c.lineTo(length,-r*.8);c.lineTo(length,r*.8);c.lineTo(neck,r);
  c.quadraticCurveTo(neck*.65,r,0,r*.18);c.fill();
}
function drawRay(c,f,age,decal,reduced){
  if(f.done||f.front<1)return;
  c.translate(f.view.x,f.view.y);
  c.rotate(f.view.a);
  if(f.id===2){
    drawPrism(c,f,age,decal,reduced||!!f.link);
    if(f.link)lightningRay(c,f,age,decal,reduced);
    return;
  }
  if(f.link)return frostRay(c,f,age,decal,reduced);
  const front=f.front*f.view.scale,k=age/f.duration;
  const fade=1-Math.min(1,Math.max(0,(k-.53)/.47));
  const reach=Math.min(1,f.front/f.ray.length);
  // The painted core takes up only ~2% of its tile. Keep a crisp white
  // axis inside its corona, even on the zoomed-out road. The leading
  // edge and the glints never travel beyond the simulated front.
  const phase=3*(1-(1-k)**2),height=(reduced?188:222+52*Math.sin(Math.PI*reach))*(.5+.5*fade)*(f.final?1.32:1);
  const core=(reduced?6:7.2+2*Math.sin(k*Math.PI))*(.58+.42*fade)*(f.final?2.45:1);
  decal(c,0,-height*.02,front,height,'meridian-rays',4,0,phase,fade,0);
  if(f.burst){
    burstArt(c,f.final?'gold':'plum',0,0,f.final?128:70,k,fade);
    if(f.final&&!reduced){
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);
        frames(c,'edge-flow',3,5*k,front*.5,core*.82,front,height*.34,fade*.96);
        c.restore();
      }
    }
  }
  c.save();
  c.globalAlpha=fade*.88;c.fillStyle=f.final?'#ff941e':f.burst&&f.index?'#af45ff':'#fd178e';
  if(f.final)flare(c,front,core*.82);
  else c.fillRect(0,-core*.9,front,core*1.8);
  c.globalAlpha=fade;c.fillStyle='#fff6ff';
  if(f.final)flare(c,front,core*.49);
  else c.fillRect(0,-core*.5,front,core);
  if(!reduced){
    // Short bright splinters travel along the beam and peel off near its tip.
    for(let i=0;i<6;i++){
      const s=(k*1.85+i*.317)%1,side=i%2?1:-1;
      const x=front*s,y=side*(core+26*s*s),tail=Math.min(x,26+38*s);
      c.globalAlpha=fade*reach*Math.sin(Math.PI*s);
      c.beginPath();c.moveTo(x,y);c.lineTo(x-tail,y-side*11);c.lineTo(x-tail*.28,y+side*1.8);c.fill();
    }
  }
  c.restore();
  if(f.final){
    const w=72+18*Math.sin(Math.PI*k);
    decal(c,0,0,w,w,'meridian-rays',4,1,1+1.65*k,fade);
  }
  if(f.lock){
    const t=age+f.at-f.lockAt;
    c.save();c.translate(front,0);
    if(f.burst&&!f.final)burstArt(c,'plum',0,0,109,t/.1,.96);
    for(let j=0;!f.burst&&j<fingerRay.hits;j++){
      const u=(t-j*.064)/.145;
      const last=j===fingerRay.hits-1;
      if(!reduced&&j&&u>=-.44&&u<0){
        const w=46+j*14;
        decal(c,-front*(-u/.44),0,w,w*.72,'meridian-rays',4,1,2+u*3,.9);
      }
      burstArt(c,last?'gold':'plum',0,0,last?185:88+j*15,u,.95);

    }
    c.restore();
  }
  const tip=(82+34*Math.sin(Math.PI*reach))*(f.final?1.45:1);
  decal(c,front,0,tip,tip,'meridian-rays',4,1,Math.min(3,1.25+2*k),fade);
}

export {fingertip,linearTarget,castRays,stepRay,drawRay};
