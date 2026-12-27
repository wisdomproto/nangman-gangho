import {ink} from './finishing-arts.js';
import {frames,burstArt} from './impact-art.js';
const unit=n=>Math.min(1,Math.max(0,n));
const tau=Math.PI*2;
function sword(c,x,y,dir,w,age,alpha,decal){
  c.save();c.translate(x,y);c.rotate(dir);
  decal(c,-w*.37,0,w*1.93,w,'sword-fire',4,1,1.5+1.48*Math.sin(age*14),alpha*.87);
  frames(c,'edge-flow',3,age*16,0,0,w*1.56,w*1.56,alpha*.65,true);
  ink(c,0,w*.1,0,w*1.24,.98+.17*Math.sin(age*17),alpha);
  c.restore();
}
// Split the helix into near and far halves just like the wind ribbons.
export function windBlades(c,f,t,front,decal){
  const age=t-f.at,k=unit(age/1.33),alpha=unit(age*8)*unit((1.36-age)*8);
  if(!alpha)return;
  for(let j=0;j<8;j++){
    const a=j*tau/8+age*8.6,s=Math.sin(a);
    if((s>0)!==front)continue;
    const radius=96+54*k+14*Math.sin(a*2);
    sword(c,f.x+Math.cos(a)*radius,f.y-60-67*k+s*radius*.52,
      Math.atan2(Math.cos(a)*.52,-s),108+19*s,age+j*.22,alpha*(front?1:.65),decal);
  }
}
export function drawLink(c,f,u,decal,reduced){
  const out=unit((1-u)*3),reach=1-(1-u)**3;
  if(f.type==='linkFan'){
    for(let j=0;j<8;j++){
      const a=j*tau/8+1.33*8.6+.44*reach,d=150+(f.radius-150)*reach;
      sword(c,d*Math.cos(a),d*Math.sin(a)*(.52+.48*reach)-124*(1-reach),a,103,u+j*.2,out,decal);
    }
  }else if(f.type==='linkIce'){
    c.translate(0,-26);
    frames(c,'bloom-fall',1,5*u,0,0,f.radius*2.6,f.radius*2.6,out);
    burstArt(c,'ice',0,0,f.radius*2,u);
    if(!reduced)for(let i=0;i<7;i++){
      const a=f.dir+i*tau/7+.25*Math.sin(i*3),d=f.radius*reach;
      c.save();c.translate(d*Math.cos(a),d*Math.sin(a)-45*Math.sin(u*Math.PI));c.rotate(a);
      decal(c,0,0,79,47,'glacier',4,2,u*3,out);
      c.restore();
    }
  }else if(f.type==='linkArc'){
    c.translate(0,-27);
    const len=Math.hypot(f.dx,f.dy);
    if(len>0){
      c.save();c.rotate(Math.atan2(f.dy,f.dx));
      decal(c,len*.5,0,len*1.19,142,'thunder',4,0,u*3,out);
      c.restore();
    }
    if(f.final)frames(c,'storm-strokes',1,u*5,0,-131,163,312,out);
    burstArt(c,'violet',0,0,f.final?242:147,u);
  }else if(f.type==='linkRift'){
    c.save();c.rotate(f.dir);
    decal(c,-51,0,174,82,'fissure',4,3,3*u,out);c.restore();
    const w=138+f.beat*18;
    decal(c,0,-w*.34,w,w*1.38,'fissure',4,1,u*3,out);
    if(!reduced)burstArt(c,'fire',0,-55,148,u,.75);
  }else if(f.type==='linkSun'){
    decal(c,0,-47,379,379,'solar-burst',4,0,u*15,out);
    burstArt(c,'fire',0,-42,341,u);
    if(!reduced)for(let i=0;i<5;i++){
      const a=f.dir+i*tau/5+reach,d=reach*145;
      burstArt(c,'gold',d*Math.cos(a),d*Math.sin(a)-31,135,u*1.17-.18);
    }
  }
}
