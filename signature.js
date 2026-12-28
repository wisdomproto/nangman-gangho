import {learnedSignature,rivalRun,rivals,signatureForm} from './rivals.js';
import {planDuel} from './duel.js';

// Every technique benefits from further victories, so the early ones stay useful.
export function signatureStats(p,id){
  const r=rivals[id],style=r.arts.at(-1).style;
  const cd=['dash','cut','punch','return','drop'].includes(style)?10:
    ['winter','eclipse','inferno','meteor','cage'].includes(style)?15:12;
  const power=Math.round((105+9*p.rivalWins+2*r.chapter)*cd);
  return {cd,power};
}
const valid=(e,t)=>e.hp>0&&!e.ore&&!(e.seal>t)&&!(e.wake>t);
function chooseTargets(g,limit){
  const targets=[];
  for(const e of g.mobs){
    if(!valid(e,g.time))continue;
    const d=Math.hypot(e.x-g.hero.x,e.y-g.hero.y);
    if(d>306)continue;
    const score=d-(e.boss?400:0);
    const index=targets.findIndex(entry=>entry.score>score);
    if(index<0&&targets.length===limit)continue;
    targets.splice(index<0?targets.length:index,0,{e,score});
    if(targets.length>limit)targets.pop();
  }
  return targets.map(entry=>entry.e);
}
export function castSignature(g){
  const id=g.p.signature,t=g.time;
  if(!learnedSignature(g.p,id)||g.preview||g.state!=='fight'||g.hero.hp<=0||
     g.signatureCast||g.hero.dash||g.signatureReady>t||g.lane?.entry>t)return false;
  const form=signatureForm(g.p,id),targets=chooseTargets(g,form==='spread'?3:form==='pursuit'?5:1),target=targets[0];
  if(!target)return false;
  const {x:ox,y:oy}=g.hero,angle=Math.atan2(target.y-oy,target.x-ox);
  const aim={x:Math.hypot(target.x-ox,target.y-oy),y:0};
  const run=rivalRun(id),art=run.arts.at(-1),zones=[];
  const a=planDuel(run,{x:0,y:0,size:84},aim,art,t,{left:-1000,end:1000,hazards:zones},false,true);
  if(form!=='base')zones.forEach((zone,index)=>{
    const e=form==='pursuit'?target:targets[index%targets.length];
    zone.mark={e,x:e.x,y:e.y};
  });
  const {cd,power}=signatureStats(g.p,id);
  const finish=Math.max(...zones.map(z=>z.impact+z.duration));
  // Split a cast's power across all actual contacts, including any simultaneous ones.
  g.signatureCast={a,zones,form,targets,ox,oy,angle,dx:Math.cos(angle),dy:Math.sin(angle),finish,
    group:g.lane?.group,power:power/zones.length};
  g.signatureReady=t+cd;
  g.sound('windup',art.cue,a.impact-t);
  return true;
}
export function stepSignature(g){
  const s=g.signatureCast,t=g.time;
  if(!s){
    if(g.p.signature!=null&&g.p.auto&&t>=g.signatureReady&&t>=g.nextSignatureScan){
      g.nextSignatureScan=t+.10;
      castSignature(g);
    }
    return;
  }
  if(s.group!==g.lane?.group){g.signatureCast=null;return}
  if(!s.a.released&&t>=s.a.impact-.08){
    g.sound('cast',s.a.art.cue,s.angle);s.a.released=true;
  }
  for(const z of s.zones){
    if(z.resolved)continue;
    if(z.mark){
      // Each beat has a single recipient. Never pull a fresh pack into the cast.
      const mark=z.mark;
      const reachable=e=>valid(e,t)&&Math.hypot(e.x-s.ox,e.y-s.oy)<=380;
      if(!reachable(mark.e)){
        const other=s.targets.find(reachable);
        if(!other){z.resolved=true;z.missed=true;continue}
        mark.e=other;
      }
      mark.x=mark.e.x;mark.y=mark.e.y;
      if(t<z.impact)continue;
      z.resolved=true;z.hit=true;
      g.damage(mark.e,s.power,-1,{discipline:true,credit:'signature',dir:Math.atan2(mark.y-s.oy,mark.x-s.ox),last:z.impact===s.a.last});
      continue;
    }
    if(t<z.impact)continue;
    z.resolved=true;
    const lo=Math.min(z.x,z.ex),hi=Math.max(z.x,z.ex);
    for(const e of g.mobs){
      if(!valid(e,t))continue;
      const x=e.x-s.ox,y=e.y-s.oy,along=x*s.dx+y*s.dy,side=y*s.dx-x*s.dy;
      if(Math.hypot(side,Math.max(0,lo-along,along-hi))>z.r+e.r*.7)continue;
      z.hit=true;
      g.damage(e,s.power,-1,{discipline:true,credit:'signature',dir:s.angle,last:z.impact===s.a.last});
    }
  }
  if(t>=s.finish)g.signatureCast=null;
}
