import {techniques,sixSwords,fingerRay} from './codex.js';
import {drawPrism} from './prism.js';
import {pointPose} from './forms.js';
import {artScale} from './masters.js';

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
  const power=spec.power*artScale(id,g.status.points[id]);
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
    const fire=index=>{
      if(!valid())return;
      const angle=ray.angle+spread(art,index),ux=Math.cos(angle),uy=Math.sin(angle);
      const vx=ux-dx/ray.length,vy=uy-1.38*dy/ray.length;
      const view={x:tip.x,y:tip.y,a:Math.atan2(vy,vx),scale:Math.hypot(vx,vy),dy};
      g.sound('cast',id,angle);
      // The early colours linger until the fan opens. Hit timing still ends
      // at the advancing front, and the final ray keeps its original lifetime.
      const afterglow=(art.pulses-1-index)*art.interval*.82;
      g.visual('beam',origin,art.life+afterglow,{id,dir,index,ray,wave,angle,ux,uy,view,
        speed:art.speed,width:art.width,power,front:0,hit:new Set()});
    };
    fire(0);
    for(let i=1;i<art.pulses;i++)g.event(i*art.interval,()=>fire(i));
  });
}
function stepRay(g,f){
  if(f.wave!==g.lane?.group){f.done=true;return}
  const {ray,ux,uy}=f;
  if(f.front>=ray.length)return;
  const next=Math.min(ray.length,(g.time-f.at)*f.speed);
  for(const e of g.mobs){
    if(e.hp<=0||e.seal>g.time||f.hit.has(e))continue;
    const dx=e.x-ray.x,dy=e.y-ray.y,along=dx*ux+dy*uy;
    if(along<f.front-e.r-12||along>next+e.r)continue;
    if(Math.abs(dx*uy-dy*ux)>e.r+f.width)continue;
    f.hit.add(e);
    const offset=f.view.dy*(1-1.38*Math.max(0,along)/ray.length);
    g.damage(e,f.power,f.id,{dir:f.angle,raise:Math.min(e.size*.4,-offset),index:f.index});
  }
  f.front=next;
}
function drawRay(c,f,age,decal,reduced){
  if(f.done||f.front<1)return;
  c.translate(f.view.x,f.view.y);
  c.rotate(f.view.a);
  if(f.id===2)return drawPrism(c,f,age,decal,reduced);
  const front=f.front*f.view.scale,k=age/f.duration;
  const fade=1-Math.min(1,Math.max(0,(k-.43)/.57));
  const phase=1.5+1.49*Math.sin(age*23);
  decal(c,front*.5,-2.3,front*1.015,113*(.5+.5*fade),'meridian-rays',4,0,phase,fade);
  decal(c,front,0,64,64,'meridian-rays',4,1,Math.min(3,.56+3.1*k),fade);
}

export {fingertip,linearTarget,castRays,stepRay,drawRay};
