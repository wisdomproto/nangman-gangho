import {atlas} from './actors.js';
import {gustCenter,reactionNames} from './resonance.js';
import {burstArt,scatter,frames,storm} from './impact-art.js';
import {discharge} from './link-storm.js';
import {star,spray,glow,clamp as unit} from './link-strokes.js';

const tint={ice:'#b6f8ff',rain:'#8bf4ff',gust:'#ffcf71',rend:'#ff94ab',venom:'#cbff78'};
const pi=Math.PI;
const tone=['','jade','sapphire','lava','amber'];
const debris=['','jade','ice','fire','gold'];
// Interpolate neighbouring painted silhouettes. Registration stays in
// weapon/ground space and is shared with the gameplay collision positions.
function cel(c,key,row,frame,x,y,w,h,opacity=1){
  const img=atlas[key];
  if(!img||frame<0||frame>=4||opacity<=0)return;
  const i=Math.floor(frame),mix=frame-i,alpha=c.globalAlpha;
  for(let j=0;j<2&&i+j<4;j++){
    const a=opacity*(j?mix:1-mix);
    if(a<.006)continue;
    c.globalAlpha=alpha*unit(a);
    c.drawImage(img,384*(i+j)+2,row*341+2,380,337,x-w*.5,y-h*.5,w,h);
  }
  c.globalAlpha=alpha;
}
export function forgedArc(c,n,w,h,u,quiet,alpha=1){
  if(!n||u>=1)return;
  c.save();
  c.globalAlpha*=alpha;
  const k=u<.36?u*5:1.8+(u-.36)*3.31;
  const len=w*(1+n*.074),depth=h*(1+n*.08);
  c.rotate((u-.4)*.44);
  const dx=len*(-.28+u*.13);
  if(!quiet)glow(c,tone[n],dx,0,len,depth,.26*Math.sin(pi*u));
  cel(c,n===4?'chain-cinder':'temper-wave',n===4?2:n-1,k,dx,0,len,depth);
  if(!quiet){
    if(n===4&&u>.18){
      c.save();c.scale(1,-1);c.rotate(.3);
      cel(c,'chain-cinder',2,(u-.18)*4.69,dx,0,len*.84,depth*.81,.7);
      c.restore();
    }
    const a=pi*(u-.53);
    star(c,tone[n],dx+len*.37*Math.cos(a),depth*.39*Math.sin(a),36+n*11,Math.sin(pi*u),a,.28);
    if(n>1)scatter(c,debris[n],len*.87,u,.56);
  }
  c.restore();
}
function vortex(c,f,u,quiet){
  const p=gustCenter(f,u*f.duration);
  c.translate(p.x-f.x,p.y-f.y);
  const alpha=unit((1-u)*6),grow=unit(u*5),height=206+34*grow;
  c.save();c.scale(1,.39);
  frames(c,'impact-bloom',1,(u*16)%6,0,0,191,197,.88*alpha,true);
  c.restore();
  // Front/back streams orbit independently of the rising painted column.
  for(const back of [true,false]){
    if(!back){
      const phase=u<.26?u*7.5:u<.76?1.92+.14*Math.sin(u*25):2+(u-.76)*8;
      cel(c,'chain-storm',1,phase,0,-height*.38,246,height,alpha);
    }
    if(quiet)continue;
    for(let j=0;j<6;j++){
      const rise=(u*1.8+j/6)%1,a=u*19+j*2.4;
      if((Math.sin(a)<0)!==back)continue;
      const r=29+rise*67;
      c.save();c.translate(Math.cos(a)*r,-rise*height*.78+Math.sin(a)*r*.21);
      c.rotate(-.35*Math.sign(Math.sin(a)));
      frames(c,'edge-flow',3,5*rise,0,0,60+62*rise,28,.87*grow*alpha);
      star(c,'amber',0,0,46,.8*grow*alpha,a,.2);
      c.restore();
    }
  }
  if(!quiet)spray(c,'lava',0,-55,196,u,10,3);
}
export function drawChain(c,f,u,quiet,lettering){
  c.save();
  const k=unit(u/.46)*2+unit((u-.46)/.54)*1.93;
  if(f.kind==='ice'){
    if(f.from){
      const dx=f.from.x-f.x,dy=f.from.y-f.y,len=Math.hypot(dx,dy);
      c.translate(dx,dy-24);c.rotate(Math.atan2(-dy,-dx));
      if(len>3)discharge(c,'ice',len,1,u*u,3,u*.33,1-u*u,quiet,1.2);
      burstArt(c,'ice',len,0,102,u);
    }else{
      glow(c,'sapphire',0,-41,240,135,.55*(1-u));
      cel(c,'chain-storm',0,k,0,-59,242,216);
      if(!quiet)scatter(c,'ice',239,u);
    }
  }else if(f.kind==='rain'){
    const w=f.small?113:179;
    c.save();c.scale(1,.43);
    frames(c,'qi-currents',0,5*u,0,0,w,w,.88*(1-u));
    c.restore();
    const z=u<.15?u*9:1.35+(u-.15)*3.1;
    cel(c,'chain-storm',2,z,0,-w*.47,w,1.24*w);
    if(u<.64&&!f.small)storm(c,1,0,-19,277,72,u/.64,.86);
    if(!quiet&&u>.12)scatter(c,'ice',w,(u-.12)/.88,.64);
  }else if(f.kind==='gust')vortex(c,f,u,quiet);
  else if(f.kind==='venom'){
    const w=172+f.beat*24;
    glow(c,'jade',0,-32,w,w*.75,.6*(1-u));
    cel(c,'chain-cinder',0,k,0,-w*.18,w,w*.9);
    burstArt(c,'fire',0,-21,w*.56,unit(u*1.58),.75);
    if(!quiet)spray(c,'jade',0,-30,w*.83,u,9,f.beat);
  }else if(f.kind==='rend'){
    c.translate(0,-24);c.rotate(f.dir+pi*.5);
    const w=220+f.stacks*36;
    for(let j=0;j<f.stacks;j++){
      const v=(u-.071*j)/(1-.071*j);
      if(v<0)continue;
      c.save();c.rotate((j===1?-1:j===2?1:0)*.23);
      if(j===1)c.scale(-1,1);
      cel(c,'chain-cinder',1,Math.pow(v,.74)*3.96,(v-.34)*w*.2,0,w,153,j?.78:1);
      c.restore();
    }
    if(!quiet)spray(c,'rose',0,0,w*.55,u,8,0);
  }
  c.restore();
  if(f.lead){
    const life=unit(u*f.duration/.48);
    c.globalAlpha*=unit((1-life)*3);
    lettering(c,reactionNames[f.kind],-43,-108-18*life,20,tint[f.kind],'#271629');
  }
}
