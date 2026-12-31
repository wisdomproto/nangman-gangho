import {clamp as unit,ease,star,lance,glow,tau,spray,wake} from './link-strokes.js';
import {crystal,chips} from './link-frost.js';
import {conductor,discharge} from './link-storm.js';
import {burstArt,frames} from './impact-art.js';

const pi=Math.PI;
const spectrum=['lava','amber','amber','jade','ice','plum'];

// Follow the live hand -> victim segment while a surviving target absorbs
// the shot. The two ice threads wind in opposite phases around that axis.
export function frostRay(c,f,age,decal,quiet){
  const len=f.front*f.view.scale,u=unit(age/f.duration),fade=unit((1-u)*4);
  const grip=f.lock?age+f.at-f.lockAt:-1;
  const pulse=grip<0?0:unit(1-(grip%.064)/.064);
  glow(c,'sapphire',len*.52,0,len*1.12,97,fade);
  decal(c,0,0,len,134,'meridian-rays',4,2,3*ease(u),fade,0);
  lance(c,'ice',len,0,0,len,37+pulse*22,fade);
  for(const sign of [-1,1]){
    const twist=t=>({x:t*len,y:sign*(19+12*pulse)*Math.sin(pi*t)*Math.sin(t*11-age*55)});
    const start=unit((age-.032)*4.3);
    wake(c,sign>0?'ice':'sapphire',twist,1,start,quiet?9:14,fade,21);
    if(!quiet)for(let j=0;j<4;j++){
      const v=(age*5.3+j*.25)%1,p=twist(v),a=Math.atan2(twist(v+.03).y-p.y,len*.03);
      const d=Math.min(len*(1-v),28);
      crystal(c,p.x,p.y,a,d,5,j+20*age,fade*unit(v*7));
    }
  }
  const w=83+42*pulse;
  star(c,'ice',len,0,w*1.17,fade,.14,1.19);
  if(grip<0)return;
  for(let j=0;j<4;j++){
    const k=(grip-.064*j)/.137;
    if(k<0||k>=1)continue;
    c.save();c.translate(len,0);c.rotate(j*2.4+.46);
    decal(c,21*k,0,132,83,'glacier',4,2,k*3,1-k);
    c.restore();
  }
}

export function frostShatter(c,f,u,decal,quiet){
  const last=f.finish||f.frozen||f.order===3,seed=f.order??4;
  const size=f.finish?f.size:f.radius*(last?1.58:1.15);
  const fade=unit((1-u)*3);
  c.translate(0,-(f.lift||25));
  glow(c,'sapphire',0,0,size*1.14,size*.86,fade*.89);
  // A travelling fracture builds facets in sequence. The bits continue in
  // world space after the spear that sent them flying has shattered.
  const n=last?7:4;
  for(let i=0;i<n;i++){
    const v=(u-.032*((i*3+seed)%n))*1.19;
    if(v<=0||v>=1)continue;
    const a=f.dir+(i+.32*seed)*tau/n+.18*Math.sin(i*3.5+seed);
    const d=size*(.31+.061*((i+seed)%4)),k=ease(v*2.95);
    const dir=a-.28*(1-k),x=d*Math.cos(dir),y=d*Math.sin(dir)*.84;
    const crack=unit((v-.21)*1.42),shine=unit((.43-v)*6);
    if(shine>0){
      c.save();c.rotate(Math.atan2(y,x));
      const r=Math.hypot(x,y)*k;
      lance(c,'sapphire',r,0,0,r,38,shine);
      crystal(c,r*.09,0,0,r*.87,size*.043,k*3.4+i+v*9,shine);
      star(c,'ice',r,0,49,shine,.25);
      c.restore();
    }
    if(crack>0)chips(c,x*.71,y*.71,a,crack,d*.83,i+seed,quiet?2:5);
  }
  if(last)frames(c,'bloom-fall',1,.5+4.5*unit(u*1.47),0,0,size*1.11,size,unit((.73-u)*4));
  if(!quiet)decal(c,0,-size*.13*u,size*1.17,size,'glacier',4,2,3*unit(u*1.16),fade*.74);
  burstArt(c,'ice',0,0,size*.83,unit(u*1.37),fade);
  star(c,'ice',0,0,size*.97,unit((.36-u)*4),f.dir+.42,.49);
}

export function chargeRays(c,id,tip,k,after,dir,decal,quiet){
  const prism=id===2,n=prism?6:4;
  const alpha=ease(k)*unit(1-after/(prism?.42:.22));
  c.translate(tip.x,tip.y);c.rotate(dir);
  const size=prism?130:88;
  glow(c,'sapphire',0,0,size*1.45,size*1.44,alpha);
  for(let j=0;j<n;j++){
    const duration=prism?.38:.15;
    const v=unit((duration+after-.011*j)/(duration+.016*j));
    const curve=t=>{
      const a=tau*j/n+1.73*t+.32*Math.sin(j+t*5),r=size*(1-t*t)*(.57+.1*(j%3));
      return {x:r*Math.cos(a),y:r*Math.sin(a)*.83};
    };
    const p=curve(v),tone=prism?spectrum[j]:'ice',light=alpha*unit((1-v)*6);
    if(!quiet)wake(c,tone,curve,v,v-.44,16,light,8);
    if(!prism)crystal(c,p.x,p.y,Math.atan2(-p.y,-p.x),19,5,v*6+j,light);
    star(c,tone,p.x,p.y,54,light,v+j);
  }
  decal(c,0,0,size,size,prism?'thunder':'glacier',4,prism?3:2,3*k,alpha);
  star(c,'ice',0,0,size,alpha,k*.59);
}

export function lightningRay(c,f,age,decal,quiet){
  const len=f.front*f.view.scale,u=age/f.duration,j=f.index;
  const fade=unit((1-u)*4.4),tone=spectrum[j];
  // Keep the painted colours exposed between passing charges. Each pulse
  // rides its own conductor rather than painting over the entire fan.
  const path=conductor(len,23,j,age*14),v=age*3.65+.16;
  if(!quiet){
    wake(c,tone,path,v,v-.52,16,fade,15);
    const p=path(unit(v));
    star(c,tone,p.x,p.y,88,fade*unit((1.28-v)*4),.83);
    if(v>.85)wake(c,'ice',path,v-.85,v-1.26,11,fade*.92,13);
  }
  const prev=f.preceding;
  if(prev&&f.front>=f.ray.length){
    const a=prev.view.a-f.view.a,d=prev.front*prev.view.scale;
    const dx=d*Math.cos(a)-len,dy=d*Math.sin(a),w=Math.hypot(dx,dy);
    const t=age-f.ray.length/f.speed;
    c.save();c.translate(len,0);c.rotate(Math.atan2(dy,dx));
    discharge(c,tone,w,ease(t/.052),unit((t-.13)/.16),j,t,fade,quiet,.93);
    c.restore();
  }
  star(c,tone,len,0,108,fade,.72);
  if(!quiet&&len>110){
    c.save();c.translate(len-31,0);c.rotate(j%2?.92:-.92);
    frames(c,'storm-strokes',2+j%2,unit(u*1.35)*5,0,0,113,82,fade*.86);c.restore();
  }
}
export function chainFlash(c,f,u,decal,quiet){
  const len=Math.hypot(f.dx,f.dy),fade=unit((1-u)*3);
  c.translate(0,-25);
  if(len>0&&u<.79){
    // Each jump starts at the previous victim. A faint contact connects
    // instantly. The return stroke crosses it before the next .085 s jump.
    c.save();c.translate(f.dx,f.dy);c.rotate(Math.atan2(-f.dy,-f.dx));
    lance(c,'ice',len,0,0,len,19,unit((.31-u)*4));
    discharge(c,f.order%2?'sapphire':'plum',len,ease(u*5.1),ease((u-.29)*2),
      f.order,u*.38,fade,quiet,1.05);
    c.restore();
  }
  if(f.final){
    const wait=((f.stopAt??f.at)-f.at)/f.duration,v=unit((u-wait)/(1-wait));
    const flash=fade*unit((1-v)*1.9);
    c.save();c.rotate(pi*.5+(f.order%2?.23:-.23));c.translate(-288,0);
    discharge(c,'plum',288,1,ease((v-.47)*1.89),f.order,v*.33,flash,quiet,1.61);
    c.restore();
    decal(c,0,0,236,157,'thunder',4,3,v*3,flash);
    if(!quiet)spray(c,'amber',0,0,133,v,11,f.order);
  }
  burstArt(c,'violet',0,0,f.final?195:101,u,fade);
  star(c,f.order%2?'ice':'amber',0,0,f.final?202:98,fade,u+.14,.52);
}
