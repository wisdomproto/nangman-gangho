import {hd} from './hd-effects.js';
import {atlas} from './actors.js';
import {burstArt,storm} from './impact-art.js';

const unit=v=>Math.min(1,Math.max(0,v));
const ease=v=>1-(1-unit(v))**3;
const pi=Math.PI;
export function ink(c,row,x,y,w,phase,alpha){
  const img=atlas['ink-blades'],sw=img.width/4,sh=img.height/4,h=w*sh/sw;
  if(hd(c,'ink'+row,Math.min(3,phase)*7/24,x,y,w,h,alpha))return;
  const col=Math.floor(phase),blend=phase-col;
  for(let i=0;i<2;i++){
    const a=(i?blend:1-blend)*alpha;
    if(a<.004||col+i>3)continue;
    c.globalAlpha=a;
    c.drawImage(img,(col+i)*sw+1,row*sh+1,sw-2,sh-2,x-w*.5,y-h*.5,w,h);
  }
}

// The glint starts at the sword hilt. The same brush stroke opens the thrust.
export function inkDraw(c,k,after,alpha){
  const out=unit(after/.094);
  ink(c,0,11+22*out,0,75+k*24,.72*k+2.28*out,alpha*(1-out));
}
// Three groups of three blades on the real damage pulses. Each stroke
// moves along its own cut and leaves broken ink behind the cutting edge.
export function nineBlades(c,f,u,reduced){
  const {beat,radius:r,dir}=f;
  c.translate(0,-31);c.rotate(dir);
  const fade=unit((1-u)*2.35);
  for(let i=-1;i<=1;i++){
    const t=unit((u-Math.abs(i)*.036)*1.11);
    const v=ease(t*1.61);
    const shift=(v-.52)*r*(reduced?.32:1);
    c.save();
    if(beat===0){
      c.rotate(i*.28);
      ink(c,0,shift*1.24,i*r*.17,r*1.32,.72+2.28*ease(t*.81),fade);
    }else if(beat===1){
      c.rotate(i*.93-.24);
      ink(c,1,shift*.64,i*r*.17,r*1.81,.72+2.28*t,fade);
    }else{
      c.rotate(Math.PI*.19+i*pi/3);
      ink(c,2,shift*.75,-shift*.48,r*1.72,.72+2.28*ease(t*.75),fade);
    }
    c.restore();
  }
  if(beat===2)ink(c,3,0,0,r*1.68,3*ease(u*.92),fade);
}
export function inkContact(c,size,u){
  ink(c,3,0,0,size*1.37,3*ease(u*.8),unit((1-u)*3));
}

function current(c,x,y,dx,dy,w,u,alpha){
  c.save();c.translate(x+dx*.5,y+dy*.5);c.rotate(Math.atan2(dy,dx));
  const length=Math.hypot(dx,dy);
  if(!hd(c,'dash',u,0,0,length,w,alpha))storm(c,3,0,0,length,w,u,alpha);
  c.restore();
}
// Carry the energy of the six individual strikes into the last impact.
// The vertices are the real world-space positions, including wall clamping.
export function thunderCage(c,f,age,reduced){
  const {vertices,radius:r}=f;
  const after=age-.085,u=unit(after/(f.duration-.085));
  c.translate(0,-24);
  if(!reduced)for(const [i,q] of vertices.entries()){
    const x=q.x-f.x,y=q.y-f.y;
    const s=unit((age-i*.004)/.157);
    if(s<1){
      current(c,x*(1-s),y*(1-s),x*s,y*s,r*.38,s,.83);
      burstArt(c,'violet',x*(1-s),y*(1-s),r*.43,s);
    }
    const v=unit((after-(i%3)*.026)/.46);
    if(v<=0||v>=1)continue;
    const a=Math.atan2(y,x),front=r*ease(v*1.31),tail=r*v*v;
    const dx=Math.cos(a),dy=Math.sin(a);
    current(c,dx*tail,dy*tail,dx*(front-tail),dy*(front-tail),r*.42,v,.91);
    burstArt(c,i%2?'violet':'ice',dx*front,dy*front,r*.46,v,.74);
  }
  if(after>=0&&!hd(c,'nova',u,0,0,1.67*r,1.67*r,reduced?.68:.96))burstArt(c,'violet',0,0,1.67*r,u,reduced?.68:.96);
}
