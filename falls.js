import {hitMark} from './elements.js';

export function sweepBeat(g,v){
  if(!g.hunt||g.reducedMotion||v?.wave||g.time<g.nextFieldBeat)return;
  g.fieldSlow=g.time+.09;g.nextFieldBeat=g.time+3;
  g.shake=Math.max(g.shake,5.4);
  g.sound('boom');
}

function crater(g,p,size){
  g.visual('crater',p,.51,{under:true,size});
}

export function fall(g,e,type,impact,crit){
  const surge=impact?.surge,quiet=g.reducedMotion;
  const dir=impact?.dir??e.recoil?.dir??Math.atan2(e.y-g.hero.y,e.x-g.hero.x);
  const fire=hitMark(impact?.element??type)==='火'||e.burn||impact?.credit==='trance'&&g.trance?.active?.path===2;
  const phase=e.stride%1;
  if(!e.boss&&fire&&!g.preview&&(!surge||e.number%5===0)){
    g.visual('ashes',e,.55+phase*.15,{actor:e,size:e.size,dir,side:e.recoil?.sign||1});
    return;
  }
  const force=Math.hypot(e.slide?.x||0,e.slide?.y||0);
  const heavy=!quiet&&!e.boss&&!g.preview&&!impact?.periodic&&(crit||force>=39||impact?.last);
  const fan=!quiet&&e.footSoldier&&!impact?.periodic;
  const arc=surge&&!quiet;
  const front=arc&&e.number%4===1;
  const toss=front?131+phase*96:arc?83+phase*65:Math.min(98,Math.max(24,force*.83))+(fan?22+phase*45:heavy?54:0);
  const span=front?.45+phase*.11:arc?.42+phase*.25:.39+(fan||heavy?phase*.14:0);
  g.visual('fade',e,span,{actor:e,tap:impact?.tap,front,
    dir:dir+(arc?(phase-.5)*.93:0)+(type===5?Math.PI:0)+(fan?(phase-.5)*1.15:0),side:e.recoil?.sign||1,
    travel:toss,lift:Math.max(28,e.recoil?.up||0)+(front?42+phase*66:arc?25+phase*48:fan?30-phase*21:heavy?18:0),
    collide:!!g.hunt&&heavy&&!surge&&!impact?.tap});
  if(arc?e.number%9===0:heavy&&!surge&&!(g.dustUntil>g.time)){
    crater(g,e,arc?122:141);
    g.dustUntil=g.time+.08;
  }
}

// Match the airborne sprite's ground projection. A body can shove one
// nearby survivor, never chain damage into another kill or interrupt a boss.
export const flight=(f,u)=>f.travel*u*(2-u);
export function bump(g,f){
  const u=(g.time-f.at)/f.duration;
  if(u>.76){f.collide=false;return}
  const progress=flight(f,u);
  if(progress-(f.lastSweep||0)<9)return;
  f.lastSweep=progress;
  const dx=Math.cos(f.dir),dy=Math.sin(f.dir);
  const x=f.x+dx*progress,y=f.y+dy*progress;
  for(const m of g.mobs){
    if(m.hp<=0||m.boss||m.ore||m.eliteKind!=null||m.guest||m.frozen>g.time||m.seal>g.time||m.slide||m.cast)continue;
    if(Math.abs(x-m.x)>30||Math.hypot(x-m.x,y-m.y)>m.r+10)continue;
    f.collide=false;
    m.slide={at:g.time,span:.21,x:dx*28,y:dy*28,progress:0};
    m.recoil={at:g.time,span:.23,dir:f.dir,carry:0,up:12,tilt:.31,sign:dx<0?-1:1};
    m.stun=g.time+.12;
    crater(g,m,85);
    g.visual('spark',m,.18,{size:70});
    break;
  }
}
