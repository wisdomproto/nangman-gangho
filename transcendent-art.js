import {atlas,loadArt} from './actors.js';
import {frames,burstArt,scatter,storm} from './impact-art.js';

const unit=t=>Math.min(1,Math.max(0,t));
const smooth=t=>{const k=unit(t);return k*k*(3-2*k)};
const tau=Math.PI*2;
const sides=['','-frontangle','-side','-backangle','-back'].map(s=>'transcendent-lord'+s);
export function prepareLord(full=true){
  const keys=(full?sides:sides.slice(0,1)).filter(k=>!atlas[k]);
  if(keys.length)loadArt(keys).catch(()=>{});
}
// Angles are ground directions. The spirit faces down in the frontal sheet.
// The two middle cels are held for the overhead wind-up and the first contact.
export function spirit(c,dir,phase,x,y,size,alpha){
  const side=Math.round(Math.acos(Math.max(-1,Math.min(1,Math.sin(dir))))*4/Math.PI);
  const image=atlas[sides[side]]||atlas[sides[0]];
  if(!image||alpha<=0)return;
  const w=image.width/3,h=image.height/2;
  c.save();c.translate(x,y);
  if(Math.cos(dir)<-.01)c.scale(-1,1);
  const first=Math.floor(phase),mix=smooth((phase-first-.34)/.32);
  const fade=c.globalAlpha*alpha;
  for(let i=0;i<2;i++){
    const k=first+i,a=i?mix:1-mix;
    if(a<.001||k>5)continue;
    c.globalAlpha=fade*a;
    c.drawImage(image,k%3*w+2,Math.floor(k/3)*h+2,w-4,h-4,-size/2,-size/2,size,size);
  }
  c.restore();
}
export function sword(c,x,y,a,w,t,opacity=1){
  c.save();c.translate(x,y);c.rotate(a);
  frames(c,'edge-flow',3,t*16+10,0,0,w,w,opacity,true);
  c.restore();
}
function portal(c,x,y,w,h,t,opacity){
  frames(c,'qi-currents',0,t*12,x,y,w,h,opacity,true);
}
function vault(c,f,a,u,decal,reduced){
  const open=smooth(a/.36),end=unit((1-u)*6),opacity=open*end;
  const w=560*(.54+.46*open);
  portal(c,0,0,w,163,a,opacity);
  decal(c,0,0,w*.76,127,'sword-aura',4,0,a*4%3,.86*opacity);
  // Each blade descends through the near and far arcs of the vault in turn.
  for(let i=0;i<(reduced?6:14);i++){
    const angle=tau*i/(reduced?6:14)+a*.62;
    const beat=(a*1.6+i*.33)%1,s=Math.sin(angle);
    const d=(s>0?1:.74)*opacity;
    const x=w*.353*Math.cos(angle),y=36*s-21+32*beat*beat;
    sword(c,x,y,Math.PI*.5+.14*Math.cos(angle),84+14*s,a+i*.176,d*(1-.6*beat));
    if(!reduced)burstArt(c,'gold',x,y+34,40,beat,d);
  }
}
function arrow(c,f,u,decal,reduced){
  const dx=f.enemy.x-f.x,dy=f.enemy.y-f.enemy.size*.43-f.y;
  const bend=Math.cos(f.theta)*85;
  const pos=t=>[dx*t+bend*Math.sin(Math.PI*t),dy*t*t-26*Math.sin(Math.PI*t)];
  const k=u*(.55+.45*u),[x,y]=pos(k),[px,py]=pos(Math.max(0,k-.34));
  const w=f.last?170:123;
  c.translate(x,y);c.rotate(Math.atan2(2*dy*k-26*Math.PI*Math.cos(Math.PI*k),dx+bend*Math.PI*Math.cos(Math.PI*k)));
  const len=Math.min(235,Math.hypot(x-px,y-py)+85);
  if(!reduced)decal(c,-len*.55,0,len*1.56,w,'sword-aura',4,1,3*u,.92);
  sword(c,-w*.34,0,0,w,f.theta+u,unit(u*9));
  burstArt(c,'jade',0,0,59,u*.65,.79);
}
function refocus(c,f,u,decal,reduced){
  c.translate(0,-26);
  for(let i=0;i<6;i++){
    const t=smooth(u),q=f.tips[i];
    const dx=q.x-f.x,dy=q.y-f.y;
    const l=Math.max(1,Math.hypot(dx,dy));
    const bow=(i-2.5)*(reduced?10:46);
    const arc=s=>Math.sin(s*Math.PI)*bow/l;
    const px=s=>dx*(1-s)-dy*arc(s),py=s=>dy*(1-s)+dx*arc(s);
    const tail=Math.max(0,t-.52),x=px(t),y=py(t),vx=x-px(tail),vy=y-py(tail);
    const len=Math.hypot(vx,vy);
    c.save();c.translate(x,y);c.rotate(Math.atan2(vy,vx));
    decal(c,-len*.5,0,len+15,62,'prism',4,i,u*3,.99);
    decal(c,0,0,99,74,'prism',4,i+6,1.5+1.49*Math.sin(12*u+i),1);
    c.restore();
  }
  burstArt(c,'violet',0,0,85+75*u,u*.31,.92);
}
function rainbow(c,u,decal,reduced){
  c.translate(0,-26);
  for(let j=0;j<6;j++){
    const a=tau*j/6+.16;
    const r=(reduced?80:158)*(1-(1-u)**3);
    c.save();c.rotate(a);
    decal(c,r,0,152,87,'prism',4,12+j,3*u,unit((1-u)*2));
    c.restore();
  }
  decal(c,0,0,336,321,'prism',4,18,u*3,1);
  burstArt(c,'ice',0,0,311,u,.85);
  if(!reduced)scatter(c,'violet',330,u);
}
function fire(c,f,a,u,decal,reduced){
  const off=f.index*2.39;
  const w=2.36*f.radius,rise=unit(a*8),fade=unit(6*(1-u))*rise;
  const beat=(a%.4)/.4;
  decal(c,0,0,w,w*.75,'fissure',4,0,1.52+.49*Math.sin(off+6*a),.91*fade);
  decal(c,0,-6,w,w*.65,'nine-suns',4,2,1.5+1.45*Math.sin(off+6*a),.76*fade);
  // Flames desynchronise between tiles but the bright pulses share the damage clock.
  for(let j=-1;j<=1;j++){
    const sway=off+4.2*a+1.9*j;
    const h=w*(.57+.124*Math.sin(7*a+j*2+off)+.077*Math.sin(sway)-.127*Math.abs(j));
    decal(c,(j*.20+.047*Math.sin(sway))*w,-h*.33+9,w*.59,h,'fissure',4,1,1.4+1.04*Math.sin(off+a*12+j*2.4),fade*.88);
  }
  if(a<2.4&&!reduced){
    burstArt(c,'fire',0,-21,w*.75,beat,fade*.68);
    const flare=(a*1.76+f.index*.37)%1;
    decal(c,Math.sin(off+a)*w*.18,-w*(.18+.31*flare),w*.86,w*.91,'fissure',4,2,3*flare,fade*Math.sin(Math.PI*flare));
  }
}
// Fist centres in each 512px impact cel. Profile fists land on the
// same side. A mirrored frame needs the mirrored contact points too.
const fists=[
  [[-.26,.38],[.26,.38]], [[-.1,.38],[.27,.36]],
  [[.21,.38],[.34,.31]], [[.03,.166],[.30,.19]], [[-.29,.238],[.29,.238]]
];
function landing(dir,width,index){
  const row=Math.round(Math.acos(Math.max(-1,Math.min(1,Math.sin(dir))))*4/Math.PI);
  const [x,y]=fists[row][index];
  return [24*Math.cos(dir)+(Math.cos(dir)<-.01?-x:x)*width,
    width*(y-.45)+20-Math.sin(dir)*21];
}
function demon(c,f,a,reduced){
  if(f.casting.cancelled&&!f.casting.incarnateAt)return;
  const wind=f.wind,k=unit(a/wind),post=Math.max(0,a-wind),dir=f.casting.a;
  const rise=smooth(k*2.4),strike=smooth((k-.67)/.33);
  const anchor=f.casting.incarnateAt??f.hero;
  const x=anchor.x-f.x,y=anchor.y-f.y;
  const fade=unit((.65-post)/.37);
  const dx=Math.cos(dir),dy=Math.sin(dir);
  const width=reduced?249:337;
  const tx=-48*dx*(1-strike)+dx*24*strike;
  const ty=-width*.45-56*rise+76*strike+37*(1-fade)-dy*21;
  c.translate(x,y);
  frames(c,'relic-break',3,1+2.9*strike,0,-23,width*1.45,width*.67,fade*rise);
  frames(c,'qi-currents',1,a*10,tx,ty,width*1.28,width*1.28,rise*fade*.85,true);
  const phase=k<.5?4*k:k<.65?2:k<1?2+2*(k-.65)/.35:4+smooth(post/.24);
  spirit(c,dir,phase,tx,ty,width,(.94-.14*strike)*unit(a/.055)*fade);
  if(!reduced)for(const side of [-1,1]){
    const attack=unit((k-.66)/.34);
    const reach=width*.28;
    const [ix,iy]=landing(dir,width,side>0?1:0);
    const ox=(side*reach*dy+tx)*(1-attack)+attack*ix;
    const oy=(ty-width*.38-side*dx*31)*(1-attack)+attack*iy;
    burstArt(c,'violet',ox,oy,127,unit(k*.48+post*2),fade*rise);
    if(k>.66&&post<.21)storm(c,1,ox,oy+32,228,97,attack*.44+post*2.5,fade);
  }
}
export function drawTranscend(c,f,a,u,g,decal){
  if(f.group!==g.lane?.group)return;
  const quiet=g.reducedMotion;
  switch(f.kind){
    case 'lord':demon(c,f,a,quiet);break;
    case 'wrath':
      for(let index=0;index<2;index++){
        const [x,y]=landing(f.dir,quiet?249:337,index);
        frames(c,'relic-break',3,5*u,x,y+20,329,155,.89);
        burstArt(c,'violet',x,y,213,u);
        if(!quiet)burstArt(c,'gold',x,y,138,u*2.3,.68);
      }
      if(!quiet)scatter(c,'violet',435,u);
      break;
    case 'flame':fire(c,f,a,u,decal,quiet);break;
    case 'sky':vault(c,f,a,u,decal,quiet);break;
    case 'blade':arrow(c,f,u,decal,quiet);break;
    case 'impale':
      decal(c,0,-23,147,121,'sword-aura',4,3,u*3,.88);
      burstArt(c,f.last?'gold':'jade',0,-20,f.last?195:98,u);break;
    case 'focus':refocus(c,f,u,decal,quiet);break;
    case 'prism':rainbow(c,u,decal,quiet);break;
    case 'gather':{
      const e=f.pack.mark;
      if(!e||e.hp<=0)return;
      c.translate(e.x-f.x,e.y-f.y-27);
      const t=smooth(u),w=244-128*t;
      decal(c,0,0,w,w,'dragon-burst',4,0,2.83*u,.85);
      for(let j=0;j<3;j++){
        c.save();c.rotate(tau*j/3+1.3*t);
        const r=(1-t)*186;
        storm(c,2,r*.5,0,r+43,64,u,.89);
        burstArt(c,'gold',r,0,114,.1+.67*u,.95);
        c.restore();
      }
      break;
    }
    case 'gold':
      c.translate(0,-26);
      decal(c,0,0,532,428,'dragon-burst',4,2,3*u,1);
      burstArt(c,'gold',0,0,373,u,.9);
      if(!quiet)scatter(c,'gold',487,u);
      break;
  }
}
