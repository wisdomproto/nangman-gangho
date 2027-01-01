import {completed,evolvedKey} from './journey-scrolls.js';
// Extra impacts use world coordinates, the same fixed clock as the parent
// skill, and the current wave. They never follow the player into a new pack.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=e=>({x:e.x,y:e.y});
const live=(g,e)=>e&&e.hp>0&&!(e.seal>g.time)&&g.mobs.includes(e);
const visible=(g,e)=>e.hp>0&&!(e.seal>g.time);
const visual=(g,place,art,duration,args)=>g.visual('itinerant',place,duration,{art,group:g.lane?.group,...args});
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
  picks:new Set(d.picks),evolved:Object.fromEntries(completed(d.picks).map(q=>[q.key,q])),
  ready:{},hits:0,casts:0,swords:0,flash:0,lotus:0,thorns:0,ice:0
}:null;

function prism(g,e,power,dir){
  const sun=g.travel.evolved.sun;
  if(sun&&ready(g,'ignite',.085))ignite(g,point(e),.21);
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
    visual(g,here,'split',duration+.23,{bend,turn,end,side:i,flight:duration,sun:!!sun});
    if(target)later(g,duration,()=>{
      const victim=live(g,target)?target:next(g,end);
      if(!victim||dist(victim,end)>115)return;
      strike(g,victim,power*(e.boss?.56:.8),26,here);
      if(sun)ignite(g,point(victim),.12);
      else visual(g,victim,'gem',.31,{side:i});
    });
  }
}

// Keep secondary hits on the same wave and outside the travel proc loop.
// Clocks are shared by the whole volley, not by each victim of an area hit.
const offset=(p,a,d)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
function ready(g,key,delay){
  const clocks=g.travel.ready;
  if(clocks[key]>g.time)return false;
  clocks[key]=g.time+delay;
  return true;
}
function mend(g,portion){
  const h=g.hero,heal=Math.min(g.status.max-h.hp,Math.round(g.status.max*portion));
  if(h.hp>0&&heal>0){h.hp+=heal;g.text(h,'+'+heal,'heal')}
}
// One impact voice per burst, even when the whole pack is in range.
const voices={thunder:42,sun:3,frost:43,lotus:45,earth:17,wind:40,meteor:37,shadow:31,jade:13,stars:48};
function blast(g,key,at,r,power,pull=false){
  const q=g.travel.evolved[key];
  const element=key==='frost'?43:key==='thunder'||key==='wind'?42:null;
  let hits=0;
  for(const e of g.mobs){
    if(!visible(g,e)||dist(at,e)>r+e.r)continue;
    g.damage(e,power,-1,{origin:at,journey:true,credit:evolvedKey(q),evolution:key,
      element,discipline:element==null,pull,accent:!pull&&hits===0});
    hits++;
  }
  if(hits&&!pull&&ready(g,'voice',.23))g.sound('impact',voices[key],at.x-g.hero.x);
  if(hits&&q.a>=6&&ready(g,'name',1.4))g.visual('name',g.hero,.78,{txt:'진화 · '+q.name,action:{id:-1},evolution:q});
  return hits;
}
function targets(g,at,r){
  return g.mobs.filter(e=>visible(g,e)&&dist(at,e)<r)
    .sort((a,b)=>dist(a,at)-dist(b,at));
}
// Branch from the actual bite, hopping between unvisited enemies. When a
// boss is alone the bolt comes from the sky instead of drawing a zero-length arc.
export function dragonShock(g,at){
  if(!ready(g,'fork',.17))return;
  const visited=new Set();
  function jump(start,i){
    const pool=targets(g,start,318);
    const victim=pool.find(e=>!visited.has(e)&&dist(start,e)>32)??(!i?pool[0]:null);
    if(!victim)return;
    visited.add(victim);
    const end=point(victim);
    if(dist(start,end)>32)visual(g,start,'bridge',.27,{end,index:i});
    if(!i)visual(g,end,'thunder',.43,{index:i});
    later(g,.072,()=>{
      blast(g,'thunder',end,68,i?127:164);
      if(i<2)jump(end,i+1);
    });
  }
  jump(at,0);
}
function ignite(g,at,flight){
  visual(g,at,'ignition',flight+.49,{flight});
  later(g,flight,()=>blast(g,'sun',at,126,258));
}
function iceRain(g,at){
  if(!ready(g,'rain',.92))return;
  const start=point(at),pool=targets(g,start,470);
  if(!pool.length)return;
  visual(g,start,'crown',.63,{});
  for(let i=0;i<7;i++){
    const side=[0,-1,1,-2,2,-3,3][i];
    const from={x:start.x+side*66,y:start.y-302+side*side*14};
    const flight=.59+Math.abs(side)*.099+(side>0?.054:0);
    const target=pool[i%pool.length];
    const blade=visual(g,start,'iceSword',flight+.32,{from,end:point(target),target,flight,side});
    later(g,flight*.48,()=>{
      if(!live(g,blade.target))blade.target=next(g,blade.end);
    });
    later(g,flight,()=>{
      if(live(g,blade.target))blade.end=point(blade.target);
      blade.target=null;
      blast(g,'frost',blade.end,51,192);
    });
  }
}
function ambush(g,e){
  const at=point(e),dir=angle(g.hero,e),full=!!g.travel.evolved.shadow;
  const strikes=full?4:1;
  for(let i=0;i<strikes;i++)later(g,i*.072,()=>{
    visual(g,at,'shade',.41,{dir:dir+i*Math.PI/2,full});
    later(g,.155,()=>{
      if(full)blast(g,'shadow',at,116,121);
      else area(g,at,108,192,'journey:14');
    });
  });
  if(full)later(g,.43,()=>{
    visual(g,at,'cross',.42,{dir});
    later(g,.065,()=>blast(g,'shadow',at,165,212));
  });
}
function grove(g,e){
  const at=point(e),from=point(g.hero),dir=angle(from,at);
  visual(g,from,'needle',.27,{end:at,dir});
  later(g,.15,()=>{
    if(!g.travel.evolved.jade){area(g,at,99,171,'journey:16');return}
    for(let i=-2;i<=2;i++)later(g,(i+2)*.065,()=>{
      const p=offset(at,dir,i*64);
      visual(g,p,'bamboo',.54,{dir,index:i});
      later(g,.065,()=>blast(g,'jade',p,94,143));
    });
  });
}
function squall(g,e){
  const p=point(e),full=!!g.travel.evolved.wind;
  visual(g,p,'storm',.54,{});
  if(!full){later(g,.09,()=>area(g,p,158,314,'journey:11'));return}
  visual(g,p,'cyclone',1.04,{});
  for(let i=0;i<3;i++)later(g,.09+.18*i,()=>blast(g,'wind',p,220,111,true));
  later(g,.59,()=>{
    visual(g,p,'thunder',.5,{index:0});
    later(g,.072,()=>blast(g,'wind',p,177,434));
  });
}
function comets(g,e){
  const pool=targets(g,e,377),full=!!g.travel.evolved.meteor;
  for(let i=0;i<(full?5:1);i++){
    const target=pool[i%pool.length],at=point(target),from=offset(at,-1.08-i*.23,358+i*11);
    const flight=.36+i*.108;
    visual(g,at,'comet',flight+.49,{from,flight,index:i});
    later(g,flight,()=>{
      if(full)blast(g,'meteor',at,120,196);
      else area(g,at,132,332,'journey:12');
    });
  }
}
function stars(g,e){
  const at=point(e),full=!!g.travel.evolved.stars;
  visual(g,at,'stars',full?1.12:.58,{full});
  if(!full){later(g,.186,()=>area(g,at,95,245,'journey:18'));return}
  later(g,.61,()=>{
    if(blast(g,'stars',at,212,650))mend(g,.04);
  });
}
function sword(g,e){
  if(g.travel.evolved.frost){iceRain(g,e);return}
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
  s.ice=g.time+(s.evolved.frost?.65:e.boss?.55:.08);
  const center=point(e);
  visual(g,center,'crystal',.69,{});
  later(g,.135,()=>{
    g.sound('shatter');
    area(g,center,174,288,43);
    if(s.evolved.frost)iceRain(g,center);
  });
}

export function travelContact(g,e,id,power,impact){
  const s=g.travel;
  if(impact?.journey||impact?.periodic)return;
  if(s.picks.has(1)&&id===26)prism(g,e,power,impact?.dir);
  if(s.picks.has(2)&&(e.hp<=0||e.boss&&id===48&&(e.swordHits=(e.swordHits||0)+1)%6===0))sword(g,e);
  if(s.picks.has(3)&&(e.hp<=0&&e.frozen>g.time||id===43&&(s.evolved.frost||e.boss||impact?.iceBreak)))crystal(g,e);
  s.hits++;
  if(s.picks.has(14)&&s.hits%10===0&&ready(g,'moon',.55))ambush(g,e);
  if(s.picks.has(16)&&s.hits%8===0&&ready(g,'needle',.52))grove(g,e);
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
    if(s.casts%4===0){
      if(s.picks.has(11))squall(g,target);
      if(s.picks.has(12))comets(g,target);
    }
    if(s.picks.has(18)&&s.casts%3===0)stars(g,target);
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
      if(s.evolved.lotus){
        visual(g,center,'lotus',.94,{under:true});
        later(g,.435,()=>{if(blast(g,'lotus',center,207,420))mend(g,.04)});
      }
      for(const side of [-1,1])later(g,side<0?.025:.18,()=>{
        visual(g,center,'moon',.51,{side});
        later(g,.13,()=>{
          for(const e of g.mobs)if(visible(g,e)&&dist(center,e)<210+e.r)
            g.damage(e,339,-1,{origin:center,journey:true,discipline:true,credit:'journey:6',pull:!!s.evolved.lotus});
        });
      });
    }
  });
}
export function travelRetort(g,source){
  if(!g.travel.picks.has(8)||g.travel.thorns>g.time)return;
  g.travel.thorns=g.time+1.4;
  const center=point(g.hero);
  visual(g,center,'retort',.75,{under:true});
  later(g,.17,()=>area(g,center,295,520,'journey:8'));
  if(g.travel.evolved.earth){
    const target=source??next(g,center);
    if(!target)return;
    const dir=Math.atan2(target.y-center.y,target.x-center.x);
    const step=Math.min(155,Math.max(55,dist(center,target)/3));
    for(let i=1;i<=3;i++)later(g,.135*i,()=>{
      const end=offset(center,dir,i*step);
      visual(g,end,'fault',.59,{dir,index:i});
      later(g,.092,()=>blast(g,'earth',end,116+i*13,255));
    });
  }
}
