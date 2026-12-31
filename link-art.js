import {trail} from './opening-arts.js';
import {frames,burstArt} from './impact-art.js';
import {clamp as unit,ease,tau,star,lance,spray,glow} from './link-strokes.js';
import {chainFlash,frostShatter} from './link-rays.js';

// Two counter-rotating rings share the same pose at the moment of release.
function orbit(j,age,period){
  const sign=j%2?1:-1,phase=(age-.087)/period;
  const flare=Math.pow(Math.max(0,-Math.cos(phase*tau)),3);
  const a=j*tau/8+sign*age*7.4,depth=Math.sin(a);
  const lift=unit(age*3)*(92+sign*46+Math.sin(phase*3.15+j)*19);
  const r=(97+lift*.32+flare*31)*(.58+.42*ease(age*3));
  return {x:r*Math.cos(a),y:-lift+r*depth*.52,depth,
    dir:Math.atan2(Math.cos(a)*.52*sign,-depth*sign)+sign*(.26+flare*.52),flare};
}
function sword(c,x,y,a,w,t,fade,decal,quiet){
  c.save();c.translate(x,y);c.rotate(a);
  lance(c,'amber',w*.41,0,0,w*1.62,w*.43,fade);
  if(!quiet)decal(c,-w*.39,0,w*1.69,w*.62,'sword-fire',4,1,1.5+1.45*Math.sin(t*15),fade*.78);
  trail(c,'windSword',t*2.5%1,0,0,w*1.25,w*1.52,fade);
  star(c,'amber',w*.55,0,w*.48,fade,.3+t);
  c.restore();
}
export function windBlades(c,f,t,front,decal,quiet){
  const age=t-f.at,fade=unit(age*8);
  for(let j=0;j<8;j++){
    const {x,y,depth,dir,flare}=orbit(j,age,f.period);
    if((depth>0)!==front)continue;
    sword(c,f.x+x,f.y+y,dir,122+23*depth+32*flare,age+j*.22,fade*(front?1:.76),decal,quiet);
  }
}
function release(c,f,u,decal,quiet){
  const k=ease(u*1.2),out=unit((1-u)*2);
  for(let j=0;j<8;j++){
    const {x,y,dir}=orbit(j,f.age,f.period);
    const a=j*tau/8+f.dir,turn=Math.atan2(Math.sin(a-dir),Math.cos(a-dir));
    const dx=Math.cos(a)*f.radius,dy=Math.sin(a)*f.radius;
    sword(c,x+(dx-x)*k,y+(dy-y)*k,dir+turn*k,117-32*u,u+j,out,decal,quiet);
  }
  burstArt(c,'gold',0,-35,314,u,out);
  if(!quiet)spray(c,'amber',0,-53,f.radius,u,14,f.dir);
}

let bead;
function solarOrb(c,r,fade){
  if(!bead){
    bead=document.createElement('canvas');bead.width=bead.height=128;
    const ctx=bead.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [k,tone] of [[0,'#fffbed'],[.39,'#ffdf2d'],[.68,'#ff6000'],[.78,'#ffbd13'],[.83,'#fffde1'],[.9,'#f84912'],[1,'#eb290000']])
      g.addColorStop(k,tone);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }
  const a=c.globalAlpha;c.globalAlpha*=fade;
  c.drawImage(bead,-r,-r,r*2,r*2);c.globalAlpha=a;
}
// The bead paths use the dragon's bent spine, not a fixed offset from its head.
export function solarMantle(c,f,pose,fade,decal,quiet,front){
  const {spine,size,age}=pose;
  if(!front)decal(c,0,0,size*1.86,size*1.86,'nine-suns',4,2,(age*8)%3,fade);
  if(!front&&!quiet)for(let j=2;j<spine.length;j+=6){
    const p=spine[j],w=size*(1-j/spine.length*.58);
    decal(c,p.x,p.y,w*1.54,w*1.18,'fissure',4,1,(age*10+j*.31)%3,.82*fade);
  }
  for(let j=0;j<3;j++){
    const p=spine[Math.floor(spine.length*(.11+.27*j))],a=age*7.1+j*2.4+f.wing;
    if((Math.cos(a)>0)!==front)continue;
    const dx=Math.cos(a)*size*.43,dy=Math.sin(a)*size*.76;
    const x=p.x+dx,y=p.y+dy,r=size*(.57-.049*j+.079*Math.cos(a));
    const theta=Math.atan2(dx,size*.49-dy*.56);
    glow(c,'lava',x,y,r*1.81,r*1.63,fade);
    c.save();c.translate(x,y);c.rotate(theta);
    if(!quiet){
      // Follow the orbit, so each flame curls away from the dragon differently.
      const bend=Math.sin(a+.7)*.98;
      c.save();c.translate(-r*.97,r*bend*.54);c.rotate(-bend*.61);
      decal(c,0,0,r*1.94,r*.72,'fissure',4,3,(age*8+j)%3,fade*.76);
      c.restore();
      decal(c,-r*.51,0,r*1.91,r*.84,'nine-suns',4,1,(age*9+j)%3,fade);
    }
    solarOrb(c,r*.34,fade);
    decal(c,0,0,r*1.22,r*1.22,'nine-suns',4,0,(age*8+j)%3,fade);
    c.restore();
  }
}
function sun(c,f,u,decal,quiet){
  // A three-body collapse ends precisely on the delayed solar contact.
  const k=unit(u*f.duration/.095),age=unit((u*f.duration-.095)/(f.duration-.095)),out=unit((1-u)*2.72);
  c.translate(0,-36);
  if(k<1)for(let j=0;j<3;j++){
    const a=j*tau/3+f.dir+k*1.28,d=120*(1-k*k);
    const x=d*Math.cos(a),y=d*Math.sin(a);
    lance(c,'lava',x,y,a+Math.PI-.65,141,54,k);
    decal(c,x,y,78,78,'nine-suns',4,0,k*3,k);
  }
  if(k<1)return;
  const w=154+241*ease(age*1.52);
  glow(c,'lava',0,0,w*1.14,w,out);
  decal(c,0,0,w,w,'solar-burst',4,0,age*15,out);
  c.save();c.rotate(.66*age);
  decal(c,0,0,w*.89,w*.89,'nine-suns',4,2,age*3,out);
  c.restore();
  if(age<.54)star(c,'amber',0,0,311,unit(1-age/.54),f.dir,.44);
  if(!quiet)spray(c,'amber',0,0,219,age,19,f.dir);
}
function rift(c,f,u,decal,quiet){
  const out=unit((1-u)*2.7),h=116+f.beat*37,len=Math.hypot(f.dx,f.dy);
  c.save();c.rotate(Math.atan2(f.dy,f.dx));
  decal(c,-len*.53,0,len*1.49,95,'fissure',4,3,u*3,out);
  lance(c,'plum',6,0,0,len*1.21,31,out*unit((.59-u)*3));
  c.restore();
  const lift=ease(u*3.5),sway=Math.sin(f.dir*4.1+f.beat*1.9);
  glow(c,'night',0,-h*.23,h,h,out*.76);
  c.save();c.rotate(.24*sway);
  decal(c,0,-h*.33,h*.87,h*1.12,'fissure',4,1,u*3,out);
  c.restore();
  if(!quiet){
    for(let j=-1;j<=1;j+=2){
      const a=-Math.PI*.5+j*(.15+.26*u+.17*Math.sin(f.dir*5));
      const d=h*lift*(.76+j*.18);
      lance(c,'plum',Math.cos(a)*d,Math.sin(a)*d,a,d*(1-u),31,out*unit((.6-u)*2.3));
    }
    // The molten seam stays at the foot. Debris has its own ballistic arc.
    const fall=4*u*(1-u);
    decal(c,sway*51*u,-h*.68*fall,h*.69,h*.66,'fissure',4,2,3*u,out);
    if(f.beat===2)burstArt(c,'violet',0,-h*.23,148,u,out*.84);
    spray(c,'lava',0,-27,h*.62,u,5,f.dir);
  }
}
export function drawLink(c,f,u,decal,quiet){
  switch(f.type){
    case 'linkFan':return release(c,f,u,decal,quiet);
    case 'linkIce':return frostShatter(c,f,u,decal,quiet);
    case 'linkArc':return chainFlash(c,f,u,decal,quiet);
    case 'linkRift':return rift(c,f,u,decal,quiet);
    case 'linkSun':return sun(c,f,u,decal,quiet);
  }
  // The arena also uses three unpaired impact cues.
  const {kind,dir,size:w}=f,out=unit((1-u)*4);
  if(kind==='petals'){
    c.rotate(dir);frames(c,'bloom-fall',3,5*u,0,0,w*1.44,w*1.44,out);
    burstArt(c,'plum',0,0,w,u);
  }else{
    burstArt(c,kind==='flare'?'fire':'violet',0,-w*.09,w,u);
    if(kind==='nova')frames(c,'impact-wisp',1,5*u,0,0,w*1.35,w*1.35,out);
  }
}
