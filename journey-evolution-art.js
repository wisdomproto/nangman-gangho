// World-space brushwork. Paths meet the same positions and timestamps as
// journey-combat. Small devices shed glints first, never a projectile or cue.
import {frames,burstArt,storm} from './impact-art.js';
import {clamp as unit,ease,tau,lance,star,spray,wake,glow} from './link-strokes.js';
import {trail} from './opening-arts.js';
import {hd} from './hd-effects.js';
import {discharge} from './link-storm.js';

const {cos,sin,PI}=Math;
const arc=k=>sin(PI*unit(k));
const blend=(a,b,t)=>a+(b-a)*t;
const tones={violet:'sapphire',ice:'ice',plum:'rose',gold:'amber',fire:'lava',jade:'jade'};
export function beatAccent(c,f,u,quiet){
  const tone=tones[f.tone],reach=f.force*116;
  const k=ease(u*1.6),flash=unit(1-u*4);
  c.rotate(f.dir);
  glow(c,tone,0,0,reach*2.2,reach*1.16,flash*.69);
  star(c,tone,0,0,reach*1.12,flash,.18,.64);
  // The thrust punches through first; a much smaller back spray follows.
  for(const sign of [-1,1]){
    const w=sign<0?.58:1;
    lance(c,tone,sign*reach*w*k,0,sign>0?0:PI,reach*w*(k+.2),32*(1-u),unit(1-u*1.46));
  }
  if(!quiet)spray(c,tone,0,0,reach,u,11,.39,.74);
  burstArt(c,f.tone,0,0,reach*1.25,u,.72);
}

// Anchor a travelling discharge to the articulated spine, including turns.
// No rotated dragon cut-out and no full-canvas hue filters.
export function chargeSpine(c,f,pose,opacity,quiet){
  if(opacity<.035||pose.step<1)return;
  const {age,spine,size}=pose;
  const clock=age*2.8+f.wing*.23+f.surge*.32;
  for(let j=0;j<(quiet?1:3);j++){
    const k=((clock+j*.34)%1+1)%1;
    const i=Math.floor((1-k)*(spine.length-1));
    const p=spine[i],q=spine[Math.max(0,i-5)];
    const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
    if(len<5)continue;
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
    storm(c,3,len*.5,sin(clock*8+i)*size*.105,len*1.4,size*.64,.1+k*.75,opacity);
    lance(c,'sapphire',len,0,0,len*1.4,size*.18,opacity*.85);
    c.restore();
  }
  if(!quiet)glow(c,'ice',size*.15,0,size*.94,size*.7,.46*opacity);
  star(c,'ice',size*.29,0,size*(.55+.24*sin(clock*7)),opacity,clock,.76);
}

function iceSword(c,f,t,decal,quiet){
  const u=unit(t/f.flight),k=unit((u-.49)/.51),v=ease(u/.36);
  const dest=f.target?.hp>0?f.target:f.end;
  const sx=f.from.x-f.x,sy=f.from.y-f.y;
  const dx=dest.x-f.x,dy=dest.y-f.y-28;
  const path=a=>{
    const w=a*a;
    return {x:blend(sx*v,dx,w)+f.side*12*sin(a*PI),
      y:blend(-20+(sy+20)*v,dy,w)-44*sin(a*PI)};
  };
  const p=path(k),angle=blend(-PI*.5+f.side*.22,Math.atan2(dy-sy,dx-sx),ease((u-.115)/.38));
  if(u<1){
    const opacity=unit(u*8);
    if(k>.02)wake(c,'ice',path,k,k-.58,quiet?8:13,opacity,quiet?4:9);
    c.save();c.translate(p.x,p.y);c.rotate(angle);
    glow(c,'night',-11,0,209,62,opacity*.82);
    glow(c,'sapphire',-11,0,174,52,opacity*.84);
    trail(c,'spiritBlade',.065+u*.79,0,0,172,86,opacity);
    trail(c,'nightEdge',.1+u*.68,0,0,145,56,opacity*.89);
    lance(c,'ice',66,0,0,133+59*k,25,opacity);
    lance(c,'ice',-27,16,PI*.5,32,9,opacity);
    star(c,'ice',37,0,49,opacity,u*2);
    c.restore();
  }else{
    const a=(t-f.flight)/.32;
    burstArt(c,'ice',dx,dy,163,a,.86);
    if(!quiet)spray(c,'ice',dx,dy,95,a,6,angle);
  }
}
function ignite(c,f,t,decal,quiet){
  const flight=f.flight,k=unit(t/flight),v=(t-flight)/.49;
  c.translate(0,-31);
  if(v<0){
    for(let i=0;i<4;i++){
      const a=i*PI*.5+2*k,r=82*(1-k);
      star(c,'amber',r*cos(a),r*sin(a),45,1,a);
    }
    glow(c,'lava',0,0,216,180,.86*k);
    decal(c,0,0,113,113,'nine-suns',4,0,k*3,unit(k*5));
    return;
  }
  if(!hd(c,'sunflare',v,0,0,304,271,1))burstArt(c,'fire',0,0,273,v);
  if(!quiet)spray(c,'amber',0,0,152,v,13,v*.24);
  star(c,'amber',0,0,224,unit(1-v*4),.21,.52);
}
function comet(c,f,t,u,quiet){
  const k=unit(t/f.flight),v=(t-f.flight)/.49;
  const ax=f.from.x-f.x,ay=f.from.y-f.y;
  const path=a=>({x:ax*(1-a*a)-42*sin(a*PI),y:ay*(1-a*a)-33});
  if(k<1){
    const pos=path(k);
    wake(c,'lava',path,k,k-.5,25,1,quiet?5:11);
    c.save();c.translate(pos.x,pos.y);c.rotate(Math.atan2(-ay,-ax)-PI*.5);
    frames(c,'bloom-fall',2,.35+3.4*k,0,-40,130,226,unit(k*5));
    c.restore();
    burstArt(c,'fire',pos.x,pos.y,113,k*.65,unit(k*5));
  }else{
    burstArt(c,'fire',0,-22,254,v);
    if(!quiet)spray(c,'lava',0,-26,161,v,10,f.index,.67);
    frames(c,'impact-wisp',0,5*v,0,-21,303,137,.8);
  }
}
function stars(c,f,t,u,quiet){
  const n=f.full?7:1,delay=f.full?.61:.186,phase=unit(t/delay);
  const radius=177*ease(phase/.38)*(1-unit((phase-.64)/.36)**2);
  const a0=-PI*.5-.67*(1-phase),fade=unit((1-phase)*8);
  c.translate(0,-35);
  if(phase<1)for(let i=0;i<n;i++){
    const a=a0+tau*i/n,x=radius*cos(a),y=radius*sin(a)*.86;
    const on=unit(phase*6-i*.32);
    if(n===7){
      const b=a+tau*3/n,dx=radius*cos(b)-x,dy=radius*sin(b)*.86-y;
      const angle=Math.atan2(-dy,-dx),length=Math.hypot(dx,dy);
      lance(c,'night',x,y,angle,length*on,28,fade*on);
      lance(c,'amber',x,y,angle,length*on,12,fade*on);
      glow(c,'amber',x,y,92,92,fade*on);
      if(!quiet)star(c,'amber',x+dx*phase,y+dy*phase,44,fade*on,-a);
    }
    star(c,'amber',x,y,126*(.82+.18*sin(a+t*22)),fade*on,a+t*3);
    star(c,'ice',x,y,56,fade*on,a+.75);
    if(phase>.64)lance(c,'ice',x,y,a+PI,(177-radius)*.95,14,fade);
  }
  if(phase===1){
    const k=(t-delay)/(f.duration-delay);
    burstArt(c,'gold',0,0,f.full?364:172,k);
    if(f.full){
      frames(c,'edge-flow',3,k*5,0,0,395,350,unit(1.6-k*1.6));
      if(!quiet)spray(c,'ice',0,0,220,k,18,.7);
    }
  }
}
function twister(c,t,u,quiet){
  // Successive coils rise, tighten, and unravel in different planes.
  const fade=unit(u*7)*unit((1-u)*4),count=quiet?3:6;
  for(let j=0;j<count;j++){
    const k=(u*1.75+j/count)%1,phase=t*12+j*2.4;
    const r=53+k*103+20*sin(t*11+k*3);
    const y=-13-202*k,alpha=arc(k)*fade;
    c.save();c.translate(27*sin(t*6+k*2),y);c.scale(1,.35);
    c.rotate(phase);trail(c,'gust',.085+.84*k,0,0,r*2.55,r*2.17,alpha);
    if(j%2===0)frames(c,'edge-flow',0,5*k,0,0,r*2.52,r*2.68,alpha*.87);
    c.restore();
    star(c,'jade',cos(phase)*r,y+sin(phase)*r*.28,53,alpha,t);
  }
  // Keep a continuous helix visible between the rising bands. A second
  // current wraps the other way while the tip accelerates into the sky.
  for(let i=0;i<(quiet?1:2);i++){
    const helix=k=>{
      const h=unit(k),a=h*10.4+t*10+i*PI,r=(39+h*127)*(.76+.24*fade);
      return {x:r*cos(a)+sin(t*6+h*2)*22,y:-14-247*h+sin(a)*r*.24};
    };
    const head=helix(1);
    wake(c,i?'ice':'jade',helix,1,0,32,fade,quiet?12:23);
    star(c,'ice',head.x,head.y,88,fade,t*5);
  }
  if(!quiet)storm(c,1,0,0,302,142,u,.85);
}

export function evolutionArt(c,f,t,u,decal,quiet){
  const fade=unit((1-u)*4);
  switch(f.art){
    case 'bridge':{
      const dx=f.end.x-f.x,dy=f.end.y-f.y;
      c.translate(0,-33);c.rotate(Math.atan2(dy,dx));
      discharge(c,'ice',Math.hypot(dx,dy),unit(t/.072),unit((u-.29)*1.48),f.index,t,fade,quiet,1.05);
      break;
    }
    case 'thunder':
      storm(c,1,0,-17,451,200,u);
      burstArt(c,'violet',0,-22,f.index?164:265,(t-.068)/.36);
      if(!quiet)spray(c,'ice',0,-29,160,(t-.068)/.36,13,.68,.63);
      break;
    case 'iceSword':iceSword(c,f,t,decal,quiet);break;
    case 'crown':
      frames(c,'bloom-fall',1,5*u,0,-47,349,289,fade*.82);
      if(!quiet)frames(c,'edge-flow',3,u*5,0,-115,429,317,.66*fade);
      break;
    case 'ignition':ignite(c,f,t,decal,quiet);break;
    case 'lotus':{
      const k=unit((t-.12)/.8);
      frames(c,'bloom-fall',0,k*5,0,-36,394,360,fade);
      if(!quiet)frames(c,'bloom-fall',3,5*u,0,-46,452,372,fade);
      for(let j=0;j<(quiet?3:6);j++){
        const a=t*6+j*tau/(quiet?3:6),r=68+93*arc(k);
        star(c,'rose',r*cos(a),r*sin(a)*.53-42-73*k,55*arc(k),fade,a);
      }
      burstArt(c,'plum',0,-41,243,(t-.43)/.51);break;
    }
    case 'fault':
      hd(c,'crater',u,0,0,232,134,fade);
      frames(c,'impact-wisp',0,5*u,0,-36,227,194,fade);
      for(let i=-1;i<=1;i++){
        const k=unit((t-.04*Math.abs(i))/.43),h=(105+f.index*34)*arc(k);
        lance(c,'amber',i*42,-h,-PI/2+i*.27,h,34,fade);
        if(!quiet)burstArt(c,'gold',i*42,-h,76,k);
      }
      break;
    case 'cyclone':twister(c,t,u,quiet);break;
    case 'comet':comet(c,f,t,u,quiet);break;
    case 'shade':{
      const p=ease(t/.34),x=133-268*p;
      c.translate(0,-37);c.rotate(f.dir);
      trail(c,'talon',u,x,0,215,118,fade);
      trail(c,'nightEdge',u,x,0,198,70,fade);
      star(c,'plum',x,0,74,arc(u),u*2);break;
    }
    case 'cross':
      c.translate(0,-29);c.rotate(f.dir+.73);
      for(let i=0;i<2;i++){
        c.rotate(PI*.5);
        trail(c,'nightEdge',u,0,0,331,131,fade);
        lance(c,'plum',155,0,0,310,28,unit(1-1.4*u));
      }
      burstArt(c,'violet',0,0,214,u,.9);break;
    case 'needle':{
      const k=unit(t/.15),d=Math.hypot(f.end.x-f.x,f.end.y-f.y);
      c.translate(0,-33);c.rotate(f.dir);
      trail(c,'needle',u,d*k-45,0,145,73,fade);
      lance(c,'jade',d*k,0,0,137,16,fade);break;
    }
    case 'bamboo':{
      const h=(158+45*cos(f.index*1.4))*ease(t/.144),a=-PI*.5+.115*f.index+.18*cos(f.dir);
      frames(c,'impact-wisp',2,u*5,0,-29,167,128,fade);
      c.rotate(a);
      glow(c,'jade',h*.62,0,h*1.27,61,fade*.9);
      lance(c,'jade',h,0,0,h,53,fade);
      if(!quiet)for(let j=1;j<4;j++){
        const k=h*j*.23,side=(j+f.index)%2?1:-1;
        lance(c,'jade',k,side*3,side*.86,48,16,fade);
      }
      trail(c,'spiritBlade',u,h*.58,0,h*1.26,84,fade);
      if(!quiet)trail(c,'leaves',u,h*.55,0,161,133,fade);
      star(c,'jade',h,0,68,fade,u);break;
    }
    case 'stars':stars(c,f,t,u,quiet);break;
  }
}
