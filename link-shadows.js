import {clamp as unit,ease,tau,glow,lance,star,wake,spray} from './link-strokes.js';
import {burstArt,frames} from './impact-art.js';
import {hdRow,hd} from './hd-effects.js';
import {rider} from './actors.js';
import {poses} from './choreography.js';
import {ink} from './finishing-arts.js';

const pi=Math.PI;
const shadows=[
  ['tuck','claw','rake','drive','guard'],
  ['block','hook','smash','rake','tuck'],
  ['open','drive','claw','rake','block']
];

// A copy has its own clock. The original actor is already in recovery by
// the second cut. Sample the claw's contact at +80ms in each local pass.
export function shadowPose(index,age,dir){
  const k=age<.034?0:age<.08?1:age<.144?2:age<.204?3:4;
  const tilt=[-.25,-.16,.24,.13,-.08][k]*Math.cos(dir);
  return {sheet:'pose',frame:poses[shadows[index][k]],tilt,facing:dir,x:0,y:0,up:0,after:0,fall:0};
}
export function shadowPass(c,dist,age,u){
  const v=unit(age/.108),reach=1-(1-v)**2;
  for(const side of [-1,1]){
    const path=t=>({x:t*dist,y:21*side*Math.sin(t*tau)});
    const alpha=unit((1-u)*1.7);
    wake(c,'night',path,reach,unit((age-.05)/.185),36,alpha);
    const p=path(reach);
    star(c,'plum',p.x,p.y,73,1-v,side*.16);
  }
  frames(c,'edge-flow',1,5*u,dist*.49,0,dist,95,unit((1-u)*2)*.72);
}
export function phantom(c,f,u,decal,g,quiet){
  const age=f.duration*u,i=f.index,a=f.dir,sign=i===1?-1:1;
  const dx=Math.cos(a),dy=Math.sin(a),v=unit(age/.29);
  const path=t=>{
    const along=t*.29-.08;
    const reach=along<0?134*along/.08:126*ease(along/.21);
    const side=sign*(19+8*i)*Math.sin(reach*.022);
    return {x:dx*reach-dy*side,y:dy*reach+dx*side-22-28*Math.sin(pi*t)*(i===2?1.3:.73)};
  };
  const p=path(v),out=unit((1-u)*2.6),power=unit(age*57)*unit((.31-age)*10);
  glow(c,'night',p.x,p.y,172,127,power);
  if(!quiet)wake(c,'night',path,v,(age-.14)/.29,77,power);
  if(power>0){
    c.save();c.translate(p.x-dx*24,p.y-dy*24+25);
    c.globalAlpha*=power*.93;
    rider(c,g.p,4,f.at+age,a,0,false,shadowPose(i,age,a),quiet);
    c.restore();
  }
  c.translate(0,-25);c.rotate(a+.44*sign);c.scale(1,sign);
  const cut=unit((age-.031)/.32);
  if(!cut)return;
  const strike=unit((age-.08)*3.1);
  if(!hdRow(c,'talons',1,cut*5,42*strike,0,203,196,out*.89))
    frames(c,'edge-flow',1,5*cut,33*strike,0,206,178,out);
  for(let n=-1;n<=1;n++){
    if(n&&quiet)continue;
    const t=(age-.032-.012*n)/.235;
    const scratch=h=>({x:(h-.5)*205+13*n,y:19*n+35*Math.sin(tau*h)+23*h*(n+1)});
    const head=ease(t*1.2),m=scratch(head);
    wake(c,n?'rose':'plum',scratch,head,t*t,n?14:22,out);
    star(c,'rose',m.x,m.y,79,unit(1-t)*unit(t*9),.19);
  }
  if(!quiet&&strike>0)spray(c,'plum',0,0,128,strike,10,i);
}

// Alternate silver-gold and crimson banks. A needle's point is on the
// collision spiral. Only the back pitches as it plunges into the centre.
export function silverNeedle(c,f,point,time,out,quiet){
  const n=f.index%5,gold=Math.floor(f.index/5)%2===0,tone=gold?'amber':'rose';
  const phase=2.4*n+(gold?0:1.71),u=unit(time);
  const tail=.22+.18*(1+Math.sin(phase+u*5))*.5;
  const p=point(u),prev=point(unit(u-.015));
  const dir=u===0?f.dir:Math.atan2(p.y-prev.y,p.x-prev.x);
  const fade=out*unit(time*14)*unit((1.045-time)*11);
  const light=.5+.5*Math.cos(phase+u*12);
  if(!quiet||!(n%2))wake(c,tone,point,u,time-tail,(14+10*light)*(1-.24*u),out,7);
  if(!quiet){
    const v=unit((time-.062*n)*1.55);
    if(v>0&&v<1){
      const e=point(.062*n),dx=point(.062*n+.02).x-e.x;
      star(c,'plum',e.x+dx*v*2,e.y-54*v,35*(1-v),1-v,phase+v*3);
    }
  }
  if(!fade)return;
  c.save();c.translate(p.x,p.y);c.rotate(dir);
  const length=66+15*Math.cos(phase+pi*u)-23*u;
  const lift=(1-u)*Math.sin(pi*u)*(26+9*Math.sin(phase));
  c.rotate(lift/length*(gold?1:-1));
  c.save();c.translate(-length*.55,0);c.scale(1,.46+.29*light);
  ink(c,0,0,0,length*1.25,.55+u*2.1,fade);c.restore();
  lance(c,tone,0,0,0,length*1.31,18,fade);
  lance(c,'ice',0,0,0,length*.85,7,fade*.83);
  star(c,tone,0,0,31+19*light,fade,.22,.61);
  c.restore();
}
export function sink(c,f,age,quiet){
  const phase=(age-.087)/f.period;
  const beat=phase-Math.floor(phase);
  const pull=unit(age/.10)*unit((1.22-age)/.25);
  if(!pull)return;
  const pulse=Math.cos(beat*tau)*.5+.5;
  const w=163+94*pulse;
  c.translate(0,-17);
  glow(c,'night',0,0,332,239,pull);
  if(!hd(c,'drain',age*1.59,0,0,w,w*.91,pull*.84,true))
    frames(c,'qi-currents',1,age*14,0,0,w,w*.9,pull*.91,true);
  // Inflow has a different velocity from the passing metal. Each ribbon
  // narrows into the well, exposing open space between the two volleys.
  for(let j=0;j<(quiet?3:6);j++){
    const t=(age*(1.49+.15*(j%3))+j*.41)%1,dir=j*2.4,sign=j%2?1:-1;
    const funnel=h=>{
      const a=dir+sign*(h*.73+h*h*1.87),r=(1-h)*(198+22*(j%3));
      return {x:r*Math.cos(a),y:r*.78*Math.sin(a)+12-41*Math.sin(h*pi)};
    };
    const p=funnel(t);
    const shine=pull*unit(t*7)*unit((1-t)*4);
    wake(c,j%2?'night':'plum',funnel,t,t-.55,24,shine);
    if(!quiet){
      const h=funnel(unit(t-.045));
      lance(c,'plum',p.x,p.y,Math.atan2(p.y-h.y,p.x-h.x),37,23,shine);
    }
    star(c,j%3?'plum':'rose',p.x,p.y,43,shine,dir+t);
  }
  star(c,'rose',0,0,w*.62,pull*pulse,.25,.75);
}

export function needleBreak(c,f,u,quiet){
  const out=unit((1-u)*2.9),k=unit(u*1.22);
  c.translate(0,-24);
  glow(c,'night',0,0,349,306,out);
  burstArt(c,'violet',0,0,f.size,k,out);
  frames(c,'impact-wisp',1,5*k,0,-42*k,254,246,out);
  if(!quiet)for(let j=0;j<3;j++){
    const v=unit((u-.083*j)*1.29);
    const whirl=t=>{
      const a=j*tau/3+2.4*t,d=208*(1-(1-t)**2);
      return {x:d*Math.cos(a),y:d*Math.sin(a)*.74-13*t};
    };
    const p=whirl(v);
    wake(c,j===1?'rose':'plum',whirl,v,v-.42,23,out);
    const shine=out*unit(v*8);
    star(c,'amber',p.x,p.y,48,shine,j+v*4);
    frames(c,'impact-wisp',1,v*5,p.x,p.y,92,86,shine*.67);
  }
  star(c,'rose',0,0,311,unit(1-u*2.8),.14,.52);
  for(let j=0;j<(quiet?6:13);j++){
    const a=j*2.39996,r=113+39*(j%4),v=(u-.031*(j%5))*1.23;
    if(v<0||v>1)continue;
    const burst=t=>{
      const theta=a+.42*Math.sin(pi*t),d=r*(1-(1-t)**2);
      return {x:d*Math.cos(theta),y:d*Math.sin(theta)*.74-72*t*(1-t)};
    };
    const p=burst(v),back=burst(v-.012),theta=Math.atan2(p.y-back.y,p.x-back.x);
    const tone=j%2?'plum':'amber',shine=out*unit(v*9)*(1-v*v);
    if(j%2===0)wake(c,tone,burst,v,v-.32,21,shine,7);
    lance(c,tone,p.x,p.y,theta,57*(1-v*v),15,shine);
    star(c,'rose',p.x,p.y,56,shine,theta+v);
  }
}
