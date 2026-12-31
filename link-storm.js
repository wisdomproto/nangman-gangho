import {clamp as unit,ease,star,glow,lance,spray,wake} from './link-strokes.js';
import {frames,burstArt} from './impact-art.js';
import {hdStream} from './hd-effects.js';

const pi=Math.PI;

// Leader and return stroke share a conductor. Keep both ends anchored even
// as its middle writhes. Travel is in local +X, including the vertical arcs.
export function conductor(length,spread,seed,clock){
  return t=>{
    const q=seed*8.4+clock+t*11,range=spread*Math.sin(pi*t);
    return {x:length*t,y:range*(.49*Math.sin(q)+.31*Math.cos(t*31-seed-clock*1.53)+
      .28*Math.cos(q*6.34-clock*4.91))};
  };
}
export function discharge(c,tone,length,head,tail,seed,age,alpha,quiet,power=1){
  const span=length*(head-tail);
  if(span<3||alpha<.01)return;
  const clock=age*18,spread=Math.min(32,length*.16)*power;
  const phase=.49-.48*Math.cos(clock*1.65+seed);
  const path=conductor(length,spread,seed,clock),p=path(head);
  const width=power*(6.5+4*phase);
  const x=(head+tail)*length*.5;
  glow(c,tone,x,0,span*1.21,88*power,.84*alpha);
  const mid=path((head+tail)*.5);
  if(power>1.3){
    c.save();c.translate(x,mid.y*.54);c.rotate(-pi/2);
    frames(c,'storm-strokes',1,.9+phase*2.94,0,0,128*power,span*1.13,.96*alpha);c.restore();
  }else if(!hdStream(c,'jets',1,phase,x,mid.y*.54,span,125*power,.84*alpha))
    frames(c,'storm-strokes',3,phase*5,x,mid.y*.54,span,90*power,.91*alpha);
  wake(c,tone,path,head,tail,width,alpha,Math.min(39,Math.ceil(span/9)+5));
  star(c,'ice',p.x,p.y,width*4,alpha,clock*.1,.72);
  if(quiet)return;
  for(let i=0;i<(span>185?3:1);i++){
    const pos=.23+i*.23+.047*Math.sin(clock*.87+seed+i);
    const life=(age*5.8+i*.33+seed*.13)%1;
    if(pos<tail||pos>=head||life<=0)continue;
    const a=path(pos),side=(i+seed)%2?1:-1;
    const b=t=>({x:a.x+t*spread*(1.7+.52*Math.cos(seed+i+t*7)),
      y:a.y+t*spread*side*(1.57+.29*Math.sin(t*15+clock+i))});
    wake(c,i===1?'ice':tone,b,ease(life*1.84),life*life,7*power,alpha*(1-life*life),7);
  }
}

// The two diagonal cuts start immediately. Their electric aftershocks then
// travel over the hit path and retract independently towards the crossing.
export function crossSlash(c,f,u,decal,quiet){
  c.translate(0,-24);c.rotate(f.dir);
  const id=f.sequence,tone=id?'sapphire':'plum',len=f.size;
  const flash=unit(1-u*2.3),v=unit(u*1.58);
  const alpha=unit((1-u)*2.3);
  const edge=t=>({x:len*(t-.5),y:(id?-1:1)*41*Math.sin(t*pi*2)*(1-v)});
  if(flash>0)lance(c,tone,len*.5,0,0,len,45*flash,flash);
  wake(c,tone,edge,ease(u*6+.26),ease(u*.86),34,alpha);
  frames(c,'storm-strokes',id?3:2,v*5,0,0,len,112,alpha*.8);
  if(!quiet&&u<.73)spray(c,tone,0,0,127,u/.73,7,id);
}
export function liveCross(c,f,point,time,fade,quiet){
  const from=point(0),to=point(1),tone=f.index?'sapphire':'plum';
  const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
  const end=unit(time),retreat=unit((time-1.67)/.74),drain=retreat*retreat;
  c.translate(from.x,from.y);c.rotate(Math.atan2(dy,dx));
  const a0=drain*.5*len,b0=end*len-a0;
  discharge(c,tone,len,end-drain*.5,drain*.5,f.index,time*f.flight,fade,quiet,1.15);
  lance(c,tone,b0,0,0,b0-a0,37,fade);
  lance(c,tone,a0,0,pi,b0-a0,26,fade);
  const a=unit((1.32-time)*3.2);
  star(c,f.index?'ice':'rose',len*end,0,152,a,.21,.5);
  if(!quiet&&time>1.67){
    for(const sign of [-1,1]){
      const x=len*(.5+sign*.5*(1-drain));
      lance(c,'ice',x,0,sign<0?0:pi,74,21,fade);
      star(c,'ice',x,0,93,fade,.21);
    }
  }
}

export function thunderStrike(c,f,u,decal,quiet){
  c.translate(0,-24);
  const flash=unit(1-u*2.8),out=unit((1-u)*3.8);
  // Strike at t=0. Break the leader from the top once the return surge
  // reaches the sky. Ground branches run along the severed diagonals.
  c.save();c.rotate(pi*.5+.14);c.translate(-333,0);
  if(u<.58)discharge(c,'plum',333,1,ease((u-.14)/.44),3,u*.57,unit((.58-u)*4),quiet,1.62);
  c.restore();
  star(c,'ice',0,0,286,flash,.16,.71);
  burstArt(c,'violet',0,0,231,unit(u*1.23),out);
  for(let i=0;i<4;i++){
    const v=unit((u-.038*i)*1.16);
    if(!v||v===1)continue;
    const a=f.dir+(i%2?-.76:.76)+(i>1?pi:0);
    c.save();c.rotate(a);
    const len=i%2?193:178;
    const edge=len*ease(v*2.1);
    lance(c,i%2?'ice':'plum',edge,0,0,edge*(1-v*v),39,1-v*v);
    discharge(c,i%2?'ice':'plum',len,ease(v*1.76),v*v,i,v*.33,(1-v*v),true,.78);
    c.restore();
  }
  if(!quiet)spray(c,'sapphire',0,0,177,u,16,f.dir);
}
