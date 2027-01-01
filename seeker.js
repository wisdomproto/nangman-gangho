import {seekerId,techniques} from './codex.js';
import {artScale} from './masters.js';

const art=techniques[seekerId];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const valid=(g,e)=>e&&e.hp>0&&!(e.seal>g.time)&&g.mobs.includes(e);

// Prefer enemies not already pursued by a blade in this cast. The last
// enemy can receive the full volley. Do not leak into a newly spawned wave.
function choose(g,cast,from,reach){
  let best,score=Infinity;
  for(const e of g.mobs){
    if(e.camp!==cast.camp||e.hp<=0||e.seal>g.time)continue;
    const d=distance(from,e);
    if(d>reach+e.r)continue;
    const cost=d+cast.blades.filter(b=>b.target===e).length*1000;
    if(cost<score){score=cost;best=e}
  }
  return best;
}

export function launchBlades(g,target){
  const h=g.hero,act=g.stance(seekerId,target,angle(h,target),art.wind,art.hold);
  const cast={camp:target.camp,blades:[],power:art.power*artScale(seekerId,g.status.points[seekerId])};
  for(let i=0;i<art.count;i++){
    g.event(art.wind+i*art.interval,()=>{
      if(act.cancelled)return;
      const victim=i===0&&valid(g,target)?target:choose(g,cast,h,art.range);
      if(!victim)return;
      const side=[-1,1,-.56,.56,0][i],dir=angle(h,victim);
      const reach=Math.min(distance(h,victim)*.58,46+17*Math.max(0,-Math.sin(act.a)));
      const hand={x:h.x+reach*Math.cos(act.a),y:h.y+reach*Math.sin(act.a)};
      const blade=g.visual('seeker',hand,art.lifetime,{dir,target:victim,cast,side,ride:g.p.ride});
      cast.blades.push(blade);
      if(cast.blades.length===1)g.onRelease?.(act);
      g.sound('cast',seekerId,dir);
    });
  }
}

export function guideBlade(g,f,dt){
  if(!valid(g,f.target))f.target=choose(g,f.cast,f,art.retarget);
  const e=f.target;
  if(!e){f.done=true;return}
  const age=g.time-f.at,step=dt*art.speed;
  // Bank the outer pair away from each other, then steer every simulation
  // step towards the live position. Damage only occurs on actual contact.
  const arc=Math.max(0,1-age/.21);
  const desired=angle(f,e)+f.side*1.56*arc*arc;
  const delta=desired-f.dir;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  // Bank through a turn after retargeting without circling a close target.
  f.dir=age<=dt*1.1?desired:f.dir+turn*(1-Math.exp(-dt*(21+art.speed/Math.max(6,distance(f,e)))));
  if(distance(f,e)<=step+e.r*.35){
    f.done=true;
    g.damage(e,f.cast.power,seekerId,{dir:f.dir});
    return;
  }
  f.x+=Math.cos(f.dir)*step;f.y+=Math.sin(f.dir)*step;
}
