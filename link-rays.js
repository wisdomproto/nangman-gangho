import {clamp as unit,ease,star,lance,glow,tau,spray} from './link-strokes.js';
import {hdStream} from './hd-effects.js';
import {burstArt,frames} from './impact-art.js';

// Local coordinates are anchored to the moving fingertip. The beam can turn
// while locked on or stop short of the original target. Clip to its live tip.
export function frostRay(c,f,age,decal,quiet){
  const len=f.front*f.view.scale,u=unit(age/f.duration);
  const fade=unit((1-u)*4),pulse=Math.sin(age*44);
  const height=66+14*pulse;
  glow(c,'sapphire',len*.52,0,len*1.12,107,fade);
  decal(c,0,0,len,206,'meridian-rays',4,2,3*ease(u),fade,0);
  lance(c,'sapphire',len,0,0,len,height,fade);
  lance(c,'ice',0,0,Math.PI,len,height*.65,fade);
  if(!quiet){
    // Crystal teeth travel down both sides before peeling away from the core.
    for(let j=0;j<9;j++){
      const t=(j/9+age*2.6)%1,sign=j%2?1:-1,phase=age*25+j;
      const r=sign*(10+11*Math.sin(t*Math.PI))*(.57+.43*Math.sin(phase));
      const x=t*len,a=sign*.2*Math.cos(phase);
      const w=Math.min(x,64+33*Math.sin(t*Math.PI));
      lance(c,'ice',x,r,a,w,15,fade);
      if(j%3===0)star(c,'ice',x,r,48,fade,a);
    }
  }
  const w=99+22*pulse;
  decal(c,len,0,w,w,'meridian-rays',4,3,1.2+1.5*u,fade);
  star(c,'ice',len,0,w*1.17,fade,.14,1.19);
  if(!f.lock)return;
  const t=age+f.at-f.lockAt;
  c.save();c.translate(len,0);
  for(let j=0;j<4;j++){
    const k=(t-.064*j)/.137;
    if(k<0||k>=1)continue;
    c.save();c.rotate(j*Math.PI*.5+Math.PI*.25);
    decal(c,(1-k)*31,0,175,103,'glacier',4,2,k*3,1-k);
    c.restore();
  }
  c.restore();
}
export function frostShatter(c,f,u,decal,quiet){
  const last=f.finish||f.frozen||f.order===3;
  const size=f.finish?f.size:f.radius*(last?1.86:1.28);
  const t=unit(u*1.22),fade=unit((1-u)*3);
  c.translate(0,-(f.lift||25));c.rotate(f.dir);
  glow(c,'sapphire',0,0,size,size*.87,fade*.85);
  // The shards point out from each pierced contact, with a larger
  // six-point fracture on the surviving target. Leave the beam visible.
  const n=last?6:4;
  for(let j=0;j<n;j++){
    const a=j*tau/n+(last?.52:.81),d=size*.48*ease(u*1.57);
    c.save();c.rotate(a);
    const w=(j%2?.36:.49)*size*(.62+.38*ease(u*2));
    decal(c,d*.76,0,w,w*.53,'forces',4,2,.29+2.64*t,fade);
    lance(c,'ice',d,0,0,w,w*.29,fade);
    if(last&&!quiet)star(c,'ice',d,0,63,fade,.5);
    c.restore();
  }
  if(last)frames(c,'bloom-fall',1,.97+4.03*t,0,0,size*.9,size*.85,fade*.87);
  burstArt(c,'ice',0,0,size*.82,t,fade);
  if(!quiet)spray(c,'ice',0,0,size*.6,u,last?14:7,.21);
  star(c,'ice',0,0,size*.83,unit((.36-u)*4),.42,.43);
}

export function chargeRays(c,id,tip,k,after,dir,decal,quiet){
  const prism=id===2,n=prism?6:4;
  const gather=ease(k),alpha=gather*unit(1-after/(prism?.42:.22));
  c.translate(tip.x,tip.y);c.rotate(dir);
  const size=prism?135:88;
  glow(c,'sapphire',0,0,size*1.45,size*1.44,alpha);
  if(!quiet){
    for(let j=0;j<n;j++){
      const angle=tau*j/n+1.3*k+after*3;
      c.save();c.rotate(angle);
      const d=size*(.79-.6*gather+.41*unit(after*3));
      lance(c,prism&&j%2?'amber':'ice',d,0,Math.PI,size*.53,25,alpha);
      star(c,prism&&j%2?'plum':'ice',d,0,36,alpha);
      c.restore();
    }
  }
  decal(c,0,0,size,size,prism?'thunder':'glacier',4,prism?3:2,3*k,alpha);
  star(c,'ice',0,0,size,alpha,k*.59);
}

// The six rays keep their rainbow tips. Paired currents run in opposite
// directions and the branching strike continues from the actual contact.
export function lightningRay(c,f,age,decal,quiet){
  const len=f.front*f.view.scale,u=age/f.duration,j=f.index;
  const fade=unit((1-u)*4.4),side=j%2?1:-1;
  const tint=['lava','amber','amber','jade','ice','plum'][j];
  glow(c,'night',len*.5,0,len,94,fade*.81);
  const t=.13+.75*(.5+.5*Math.sin(age*25+j));
  const w=quiet?88:126;
  if(!hdStream(c,'jets',j%3?1:0,t,len*.5,0,len,w,fade))
    decal(c,0,0,len,w,'thunder',4,2,3*t,fade,0);
  lance(c,tint,len,0,0,len,24,fade);
  const prev=f.preceding;
  if(prev&&f.front>=f.ray.length){
    // Neighbouring tips are projected separately by the camera. Connect
    // their screen positions only after both rays have reached full length.
    const a=prev.view.a-f.view.a,d=prev.front*prev.view.scale;
    const dx=d*Math.cos(a)-len,dy=d*Math.sin(a),w=Math.hypot(dx,dy);
    const strength=fade*ease((age-f.ray.length/f.speed)/.045);
    c.save();c.translate(len,0);c.rotate(Math.atan2(dy,dx));
    if(!hdStream(c,'jets',1,t,w*.5,0,w*1.39,138,strength))
      decal(c,w*.5,0,w*1.36,102,'thunder',4,0,t*3,strength);
    if(!quiet)lance(c,'ice',w,0,0,w,31,strength);
    c.restore();
  }
  decal(c,len,0,83,83,'thunder',4,3,t*3,fade);
  star(c,tint,len,0,97,fade,.72);
  if(quiet)return;
  const s=(age*3.2+j*.216)%1;
  star(c,'ice',s*len,4*side,75,Math.sin(s*Math.PI)*fade);
  const x=len*(.63+.14*Math.sin(age*19+j));
  if(x>80){
    c.save();c.translate(x,0);c.rotate(side*1.52);
    frames(c,'storm-strokes',2+j%2,5*t,0,0,114,71,fade*.95);c.restore();
  }
}
export function chainFlash(c,f,u,decal,quiet){
  const len=Math.hypot(f.dx,f.dy),fade=unit((1-u)*3);
  c.translate(0,-25);
  if(len>0){
    c.save();c.rotate(Math.atan2(f.dy,f.dx));
    glow(c,'night',len*.5,0,len*1.44,93,fade);
    const t=.5-.49*Math.cos(8.5*u+f.order*.5);
    if(!hdStream(c,'jets',1,t,len*.5,0,len*1.2,172,fade))
      decal(c,len*.5,0,len*1.18,137,'thunder',4,2,t*3,fade);
    if(!quiet)frames(c,'storm-strokes',2,u*5,len*.5,0,len*1.1,84,fade);
    star(c,'ice',len*(1-ease(u*3)),0,103,fade);c.restore();
  }
  if(f.final){
    const wait=((f.stopAt??f.at)-f.at)/f.duration,v=unit((u-wait)/(1-wait));
    const flash=fade*ease(v*7);
    c.save();c.rotate(f.order%2?.23:-.23);
    frames(c,'storm-strokes',1,v*5,0,-132,176,297,flash);
    c.restore();
    decal(c,0,0,244,151,'thunder',4,3,v*3,flash);
    if(!quiet)spray(c,'amber',0,0,127,v,9,f.order);
  }
  burstArt(c,'violet',0,0,f.final?218:107,u,fade);
  star(c,f.order%2?'ice':'amber',0,0,f.final?202:98,fade,u+.14,.52);
}
