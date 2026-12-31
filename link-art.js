import {releaseBlades} from './sword-gale.js';
import {frames,burstArt} from './impact-art.js';
import {clamp as unit,ease,tau,star,lance,spray,glow,wake} from './link-strokes.js';
import {chainFlash,frostShatter} from './link-rays.js';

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
// Draw three separate streams of plasma along fractional vertebrae.
// Sparks are born at the tail, cross the body and feed the next bite.
function comet(spine,size,j,time,wing){
  const t=time*(1.31+j*.083)+j/3+wing*.083;
  const k=t-Math.floor(t),f=(1-k)*(spine.length-1);
  const i=Math.floor(f),a=spine[i],b=spine[Math.min(i+1,spine.length-1)],u=f-i;
  const phase=k*tau*1.31+time*3.4+j*1.71+wing;
  const d=size*(.23+.109*Math.sin(k*Math.PI))*Math.sin(phase);
  const x=a.x*(1-u)+b.x*u,y=a.y*(1-u)+b.y*u;
  const nx=Math.cos(a.a)*(1-u)+Math.cos(b.a)*u,ny=Math.sin(a.a)*(1-u)+Math.sin(b.a)*u;
  return {x:x-ny*d,y:y+nx*d,k,depth:Math.cos(phase)};
}
export function solarMantle(c,f,pose,fade,decal,quiet,front){
  const {spine,size,age}=pose;
  if(!front)glow(c,'lava',0,0,size*1.19,size*.91,fade*.71);
  for(let j=0;j<3;j++){
    const p=comet(spine,size,j,age,f.wing);
    if((p.depth>0)!==front)continue;
    const power=fade*unit(p.k*6)*unit((1-p.k)*9);
    if(power<.01)continue;
    const r=size*(.107+.03*p.depth+.024*p.k);
    if(!quiet){
      const tail=Math.min(p.k/(1.31+j*.083),.123);
      const path=k=>comet(spine,size,j,age-tail*(1-k),f.wing);
      const prev=path(.75),a=Math.atan2(p.y-prev.y,p.x-prev.x);
      wake(c,'lava',path,1,0,r*1.25,power,9);
      c.save();c.translate(p.x,p.y);c.rotate(a);
      decal(c,-1.48*r,0,r*5.3,r*1.98,'nine-suns',4,1,1.5+1.49*Math.sin(age*19+j),power);
      c.restore();
    }
    glow(c,'lava',p.x,p.y,r*3.85,r*3.4,power*.76);
    c.save();c.translate(p.x,p.y);
    solarOrb(c,r*.86,power);
    decal(c,0,0,r*2.38,r*2.38,'nine-suns',4,0,(age*8+j)%3,power);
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
// A running fracture joins the six chains of contact points. The leading
// edge reaches each target when that wave of damage actually resolves.
function faults(c,f,age,decal,quiet){
  let start=0;
  for(const {contact,cracks} of f.faults){
    if(age<=start)break;
    const k=unit((age-start)/(contact-start)),life=unit((age-contact)/.46);
    const fade=1-life*life;
    if(fade>0)for(const q of cracks){
      const span=Math.hypot(q.dx,q.dy),l=span*k;
      c.save();c.translate(q.x-f.x-q.dx,q.y-f.y-q.dy);
      c.rotate(Math.atan2(q.dy,q.dx));
      // Reveal painted fissures at full scale rather than stretching them.
      c.save();c.beginPath();c.rect(-10,-55,l+11,110);c.clip();
      decal(c,span*.51,0,span*1.39,91,'fissure',4,3,3*life,fade);
      c.restore();
      if(!quiet&&life<.44){
        const hot=fade*(1-life/.44);
        lance(c,'plum',l,0,0,l+9,23,hot);
        const fork=unit((k-.48)*2);
        const a=.62*Math.sin(q.dir*3.5+contact*11);
        lance(c,'lava',.5*span+fork*42*Math.cos(a),fork*42*Math.sin(a),a,42*fork,12,hot);
        star(c,'amber',l,0,56,hot,0,.56);
      }
      c.restore();
    }
    start=contact;
  }
}
function rift(c,f,u,decal,quiet){
  const {branch,beat,dir}=f;
  const seed=branch*2.4+beat*5.72,sway=Math.sin(seed),side=Math.cos(dir);
  const h=(82+beat*51)*(1+.24*sway);
  // Each eruption lifts and tears downwind. The initial ground shock
  // shares the hit time, while the plume, embers and rubble lag behind.
  const k=unit((u-.063*(1+sway))*(1.21+.18*Math.cos(seed)));
  const out=unit((1-u)*3),width=86+beat*28,jet=ease(k*4.6);
  const dx=(side*48+sway*25)*k,dy=-h*.34*k;
  c.save();c.scale(1,.49);
  burstArt(c,'violet',0,-5,width*1.62,u,out);
  c.restore();
  if(!k||k>=1)return;
  const intensity=unit((1-k)*2.5)*out;
  c.save();c.translate(dx,dy);c.rotate(.39*side+sway*.27);
  c.scale(branch%2?1:-1,1);
  decal(c,0,-h*.33*jet,width*(.66+.57*k),h*jet,'fissure',4,1,k*3,intensity*.91);
  c.restore();
  if(!quiet){
    const fall=4*k*(1-k);
    c.save();c.translate(dx*1.77,-h*(.39+.14*sway)*fall);
    c.rotate(sway*k*2.1);
    decal(c,0,0,width*.78,width*.91,'fissure',4,2,3*k,intensity);
    c.restore();
    spray(c,branch%2?'amber':'plum',dx,dy-13,h*.69,k,6,dir+sway,.84);
    if(beat===2)frames(c,'impact-wisp',1,5*k,dx*1.54,-.49*h*fall,width*1.02,h,intensity*.93);
  }
}
export function drawLink(c,f,u,decal,quiet){
  switch(f.type){
    case 'linkFan':return releaseBlades(c,f,u,decal,quiet);
    case 'linkIce':return frostShatter(c,f,u,decal,quiet);
    case 'linkArc':return chainFlash(c,f,u,decal,quiet);
    case 'linkFault':return faults(c,f,u*f.duration,decal,quiet);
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
