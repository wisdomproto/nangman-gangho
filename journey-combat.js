// Extra impacts use world coordinates, the same fixed clock as the parent
// skill, and the current wave. They never follow the player into a new pack.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=e=>({x:e.x,y:e.y});
const live=(g,e)=>e&&e.hp>0&&!(e.seal>g.time)&&g.mobs.includes(e);
const visible=(g,e)=>e.hp>0&&!(e.seal>g.time);
const visual=(g,place,art,duration,args)=>g.visual('itinerant',place,duration,{art,...args});
function later(g,delay,task){
  const lane=g.lane,wave=lane.group;
  g.event(delay,()=>{
    if(g.lane===lane&&lane.group===wave&&g.state==='fight')task();
  });
}
function next(g,point){
  let chosen,d=Infinity;
  for(const e of g.mobs)if(visible(g,e)){
    const n=dist(e,point);
    if(n<d){chosen=e;d=n}
  }
  return chosen;
}
function strike(g,e,power,credit,origin){
  if(visible(g,e))g.damage(e,power,credit===43?43:-1,
    {origin,journey:true,discipline:credit!==43,credit});
}
function area(g,pos,r,power,credit){
  for(const e of g.mobs)if(dist(pos,e)<r+e.r)strike(g,e,power,credit,pos);
}
export const createTravel=d=>d?.kind==='journey'?{
  picks:new Set(d.picks),hits:0,casts:0,swords:0,flash:0,lotus:0,thorns:0,ice:0
}:null;

function prism(g,e,power,dir){
  const here=point(e);
  if(e.boss){
    if(e.refract)return;
    e.refract=true;later(g,.5,()=>e.refract=false);
  }else if(e.hp>0)return;
  const pool=g.mobs.filter(o=>visible(g,o)&&dist(o,here)<445);
  const direction=dir??Math.atan2(e.y-g.hero.y,e.x-g.hero.x);
  const dx=Math.cos(direction),dy=Math.sin(direction);
  // Aim into three separate sectors. No repeated target until every
  // living foe has a ray. Against a lone foe the fan folds back inward.
  const used=new Set();
  for(let i=-1;i<=1;i++){
    const a=direction+i*.94;
    const pos={x:here.x+Math.cos(a)*245,y:here.y+Math.sin(a)*245};
    let target,least=Infinity;
    if(used.size===pool.length)used.clear();
    for(const foe of pool){
      if(used.has(foe))continue;
      const score=dist(foe,pos);
      if(score<least){least=score;target=foe}
    }
    if(target)used.add(target);
    const end=target?point(target):pos;
    const loop=pool.length===1;
    // Two tangents keep returning light from retracing a straight line.
    const arm=(origin,angle,d)=>({x:origin.x+d*Math.cos(angle),y:origin.y+d*Math.sin(angle)});
    const bend=arm(here,a+(loop?-.69:0),loop?258:136);
    const turn=arm(end,a+(loop?.69:i*1.14),loop?254:95);
    const duration=(loop?.37:.26)+.034*(i+1);
    visual(g,here,'split',duration+.23,{bend,turn,end,side:i,flight:duration});
    if(target)later(g,duration,()=>{
      const victim=live(g,target)?target:next(g,end);
      if(!victim||dist(victim,end)>115)return;
      strike(g,victim,power*(e.boss?.56:.8),26,here);
      visual(g,victim,'gem',.31,{side:i});
    });
  }
}
function sword(g,e){
  const start=point(e),order=g.travel.swords++;
  const angle=(order*2.4)%6.2832;
  const crown={x:start.x+Math.cos(angle)*154,y:start.y-194+52*Math.sin(angle)};
  const delay=.26+(order%4)*.038;
  const blade=visual(g,start,'sword',delay+.35,{crown,flight:delay,side:order%2?1:-1});
  later(g,delay,()=>{
    const target=next(g,start);
    if(!target)return;
    blade.end=point(target);
    later(g,.265,()=>{
      const victim=live(g,target)?target:next(g,blade.end);
      if(!victim||dist(victim,blade.end)>115)return;
      visual(g,victim,'pierce',.35,{});
      strike(g,victim,victim.boss?236:175,48,blade.end);
    });
  });
}
function crystal(g,e){
  const s=g.travel;
  if(s.ice>g.time)return;
  s.ice=g.time+(e.boss?.55:.08);
  const center=point(e);
  visual(g,center,'crystal',.69,{});
  later(g,.135,()=>{
    g.sound('shatter');
    area(g,center,174,288,43);
  });
}

export function travelContact(g,e,id,power,impact){
  const s=g.travel;
  if(impact?.journey||impact?.periodic)return;
  if(s.picks.has(1)&&id===26)prism(g,e,power,impact?.dir);
  if(s.picks.has(2)&&(e.hp<=0||e.boss&&id===48&&(e.swordHits=(e.swordHits||0)+1)%6===0))sword(g,e);
  if(s.picks.has(3)&&(e.hp<=0&&e.frozen>g.time||id===43&&(e.boss||impact?.iceBreak)))crystal(g,e);
  s.hits++;
  if(s.picks.has(4)&&s.hits%6===0&&g.time>=s.flash){
    s.flash=g.time+.19;
    const center=point(e);
    visual(g,center,'storm',.54,{});
    later(g,.09,()=>area(g,center,124,193,'journey:4'));
  }
  if(s.picks.has(7)&&s.hits%12===0&&g.time>=s.lotus){
    s.lotus=g.time+1.8;
    const center=point(g.hero);
    visual(g,center,'flower',.81,{});
    later(g,.15,()=>{
      const h=g.hero,heal=Math.min(g.status.max-h.hp,Math.round(g.status.max*.06));
      if(h.hp>0&&heal>0){h.hp+=heal;g.text(h,'+'+heal,'heal')}
      area(g,center,234,249,'journey:7');
    });
  }
}
export function travelCast(g,act){
  if(act.id<0)return;
  later(g,act.wind,()=>{
    if(act.cancelled)return;
    const s=g.travel,target=live(g,act.target)&&act.target!==g.hero?act.target:next(g,g.hero);
    if(!target)return;
    s.casts++;
    if(s.picks.has(5)&&s.casts%2===0){
      const center=point(target);
      for(let i=0;i<3;i++){
        const a=act.a+2.094*i,end={x:center.x+87*Math.cos(a),y:center.y+51*Math.sin(a)};
        const flight=.32+.07*i;
        visual(g,center,'sun',flight+.47,{side:i,flight,end});
        later(g,flight,()=>area(g,end,129,192,'journey:5'));
      }
    }
    if(s.picks.has(6)&&s.casts%3===0){
      const center=point(target);
      for(const side of [-1,1])later(g,side<0?.025:.18,()=>{
        visual(g,center,'moon',.51,{side});
        later(g,.13,()=>area(g,center,210,339,'journey:6'));
      });
    }
  });
}
export function travelRetort(g){
  if(!g.travel.picks.has(8)||g.travel.thorns>g.time)return;
  g.travel.thorns=g.time+1.4;
  const center=point(g.hero);
  visual(g,center,'retort',.75,{under:true});
  later(g,.17,()=>area(g,center,295,520,'journey:8'));
}
