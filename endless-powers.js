import {dashId,isSupport} from './codex.js';
import {clamp,W,H} from './terrain.js';

export const rageCost=400,rageSpan=8,ascendSpan=5,eliteInterval=1000;
export const intruders=[
  {name:'흑영객',art:'암영돌진',color:'#ffbaff'},
  {name:'설월검사',art:'삼연빙참',color:'#acfaff'},
  {name:'적염군주',art:'홍염분화',color:'#ffcf86'}
];

export function onSlain(g,e){
  const s=g.endless,t=g.time;
  if(e.intruder){
    s.defeated++;
    // Keep the afterglow of strikes that already landed. A defeated enemy's
    // pending warnings and damage end immediately.
    const {pattern,id}=e.intruder;
    const zones=pattern?.zones.filter(z=>z.impact<=t&&z.impact+.46>t);
    if(zones?.length)g.visual('intruderEnd',e,.46,{id,zones});
    s.ascended=t+(s.rule.ascend||ascendSpan);
    s.notice=t+.9;
    g.notify('초월 · 검기 개방!',.9);
    g.visual('ascend',g.hero,.68);
    g.sound('cast',51);
  }
  if(t<s.raging)return;
  s.chain=g.combo===1?1:s.chain+1;
  if(s.chain<(s.rule.chain||rageCost))return;
  s.raging=t+(s.rule.rage||rageSpan);
  s.rages++;s.chain=0;
  if(!(s.notice>t)){
    s.notice=t+.9;
    g.notify('폭주 · 재사용 시간 −70%',.9);
  }
  // Shorten outstanding arts as well as new casts, leaving the dash and
  // animation locks untouched. No stat mutation survives an arena exit.
  for(let i=0;i<dashId;i++)if(g.cds[i]>t)g.cds[i]=t+(g.cds[i]-t)*.3;
  g.visual('rage',g.hero,.72);
  g.sound('cast',50);
}

// An extra crossing strike converges at the target's release position. Its
// aftershock cannot cast another art, proc a set or charge a career finisher.
export function ascendedCast(g,a){
  if(!(g.time<g.endless.ascended)||a.id<0||isSupport(a.id)||g.style?.repeating)return;
  g.event(a.wind,()=>{
    if(a.cancelled)return;
    const {x,y}=a.target??g.hero;
    const mark=g.visual('starCut',{x,y},.54,{dir:a.a});
    g.event(.17,()=>{
      for(const e of g.mobs)if((e.x-x)**2+(e.y-y)**2<=(152+e.r)**2)
        g.damage(e,164,51,{origin:mark,credit:'ascend',discipline:true});
    });
  });
}

export function invade(g){
  const s=g.endless,n=++s.arrivals,id=(n-1)%intruders.length;
  const dir=Math.atan2(g.hero.y-H/2,g.hero.x-W/2)+Math.PI+.48*(n%2?1:-1);
  const e=g.spawn({x:W/2+244*Math.cos(dir),y:H/2+294*Math.sin(dir)},2,false);
  e.sheet='cast';e.type=id+1;e.r=21;e.size=92;e.speed=186*(s.rule.speed||1);
  // An opening telegraph precedes the first hit. New attackers do not
  // replace active waves, interrupt auto-combat or inherit boss phase logic.
  e.seal=g.time+.72;e.arrived=g.time;
  e.hp=e.max=Math.round((218*1.81**(n-1)+g.status.attack*135*clamp(g.status.attack*.55,1,10))*(s.rule.elite||s.rule.health||1));
  e.intruder={id,next:g.time,round:0};
  g.total++;
  s.notice=g.time+.87;
  g.notify(intruders[id].name+' 난입!',.87);
  g.sound('windup',id===0?42:id===1?43:50,.67);
  return e;
}

function warningPattern(g,e){
  const {id,round}=e.intruder,h=g.hero,t=g.time;
  const a=Math.atan2(h.y-e.y,h.x-e.x);
  const zones=[];
  const circle=(x,y,r,lag)=>zones.push({x,y,r,at:t+lag,impact:t+.78+lag});
  if(id===0){
    const span=Math.hypot(h.x-e.x,h.y-e.y)+115;
    const ex=clamp(e.x+Math.cos(a)*span,W/2-335,W/2+335);
    const ey=clamp(e.y+Math.sin(a)*span,H/2-385,H/2+385);
    zones.push({x:e.x,y:e.y,ex,ey,r:51,at:t,impact:t+.75});
  }else if(id===1){
    for(const k of [0,-1,1])circle(h.x-k*108*Math.sin(a),h.y+k*108*Math.cos(a),74,zones.length*.14);
  }else{
    circle(h.x,h.y,94,0);
    for(let i=0;i<6;i++){
      const phi=i*Math.PI/3+round*.67;
      circle(h.x+Math.cos(phi)*155,h.y+Math.sin(phi)*155,85,.25+.04*i);
    }
  }
  e.angle=a;
  return {zones,at:t,finish:zones.at(-1).impact+.46};
}
function lunge(e,z,h,t){
  const dx=z.ex-z.x,dy=z.ey-z.y;
  const advance=clamp((t-z.impact)/.18,0,1),last=z.progress??0;
  const near=clamp(((h.x-z.x)*dx+(h.y-z.y)*dy)/(dx*dx+dy*dy||1),last,advance);
  e.x=z.x+dx*advance;e.y=z.y+dy*advance;
  z.progress=advance;
  return Math.hypot(h.x-z.x-dx*near,h.y-z.y-dy*near)<=z.r+h.r*.35;
}
export function stepIntruder(g,e,dt){
  const s=e.intruder,h=g.hero,t=g.time;
  e.slide=null;e.moving=false;
  if(!s.pattern){
    if(e.frozen>t)return;
    if(t<s.next){
      const d=Math.hypot(h.x-e.x,h.y-e.y);
      e.angle=Math.atan2(h.y-e.y,h.x-e.x);
      if(d>148){
        const v=dt*e.speed;
        e.x+=Math.cos(e.angle)*v;e.y+=Math.sin(e.angle)*v;
        e.moving=true;e.stride+=v/78;
      }
      return;
    }
    s.pattern=warningPattern(g,e);s.round++;
    e.windBrace=s.pattern.finish;
  }
  const pattern=s.pattern;
  for(const z of pattern.zones){
    if(t<z.impact||z.progress===1||z.done)continue;
    const contact=s.id===0?lunge(e,z,h,t):Math.hypot(h.x-z.x,h.y-z.y)<=z.r+h.r*.35;
    if(s.id!==0)z.done=true;
    if(!pattern.hit&&contact){
      pattern.hit=true;
      g.hurtHero([28,25,32][s.id],e);
    }
  }
  if(t>=pattern.finish){s.pattern=null;s.next=t+1.28}
}
