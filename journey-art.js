import {evolutionArt} from './journey-evolution-art.js';
import {lance,star} from './link-strokes.js';
import {burstArt,frames,storm} from './impact-art.js';
import {trail} from './opening-arts.js';
import {hd} from './hd-effects.js';

const unit=n=>Math.max(0,Math.min(1,n));
const ease=t=>1-(1-unit(t))**3;
const hues=['gold','ice','plum','jade'];
const tau=Math.PI*2;

// A small orbit at the character's feet. Each wisp moves behind the
// character on its back arc, using a different phase of the painted strip.
export function regalia(c,style,x,y,t,front,reduced){
  if(style==null)return;
  const angle=t*(reduced?.95:2.62),n=reduced?2:3;
  for(let i=0;i<n;i++){
    const a=angle+tau*i/n;
    if((Math.sin(a)>0)!==front)continue;
    for(let j=reduced?0:3;j>=0;j--){
      const b=a-j*.26,axis=43+6*Math.cos(t*3+i);
      const w=(j===0?39:29-j*4)*(1+.13*Math.sin(b*3));
      const color=hues[style],phase=.36+.17*Math.sin(3*a+j*.39)+j*.058;
      burstArt(c,color,x+axis*Math.cos(b),y+axis*.29*Math.sin(b)-7-8*Math.cos(b*2.12),w,phase,j===0?.88:.48);
    }
  }
}
function split(c,f,t,u,reduced){
  const k=unit(t/f.flight),fade=1-unit((t-f.flight)/.225);
  const bx=f.bend.x-f.x,by=f.bend.y-f.y-27,dx=f.end.x-f.x,dy=f.end.y-f.y;
  const cx=f.turn.x-f.x,cy=f.turn.y-f.y-27;
  const tone=f.sun?'fire':['ice','plum','gold'][f.side+1];
  // The tail contracts along the arc after contact.
  c.translate(0,-28);
  const count=reduced?5:9;
  for(let j=0;j<count;j++){
    const r=k*(1-j/count*fade),v=1-r;
    const x=r*(3*v*v*bx+3*v*r*cx+r*r*dx),y=r*(3*v*v*by+3*v*r*cy+r*r*dy);
    const a=Math.atan2(v*v*by+2*v*r*(cy-by)+r*r*(dy-cy),v*v*bx+2*v*r*(cx-bx)+r*r*(dx-cx));
    c.save();c.translate(x,y);c.rotate(a);
    const opacity=fade*(1-j/count*.87);
    if(f.sun){
      lance(c,'lava',12,0,0,137,34,opacity);
      if(!j)star(c,'amber',0,0,122,opacity,u*7,.6);
    }
    trail(c,f.sun?'sunEdge':['nightEdge','talon','sunEdge'][f.side+1],.11+.53*u,-25,0,123,57,opacity);
    if(!j)burstArt(c,tone,0,0,146,.06+u*.36,opacity);
    else if(!reduced&&j%2===0)burstArt(c,tone,0,0,58,.17+u*.38,opacity*.75);
    c.restore();
  }
}
function reborn(c,f,t,decal){
  const k=unit(t/f.flight),a=unit((t-f.flight)/.265);
  const up=ease(k),x=f.crown.x-f.x,y=f.crown.y-f.y;
  const vx=f.end?f.end.x-f.crown.x:0,vy=f.end?f.end.y-f.crown.y:0;
  const turn=Math.atan2(vy,vx)+Math.PI*.5;
  const lean=f.side*.49,dir=lean+(turn-lean)*ease(a*3);
  if(k<1){
    burstArt(c,'plum',0,-20,162,k);
    burstArt(c,'gold',x*up,y*up-18,111,k);
  }
  c.translate(x*up+vx*a*a,y*up+vy*a*a-18);
  c.rotate(dir);
  const opacity=unit(8*k)*(1-unit((t-f.flight-.265)/.075));
  decal(c,0,0,68,129,'sword-aura',4,0,Math.min(2.88,k*2+.8*a),opacity);
  c.rotate(-Math.PI/2);
  trail(c,'spiritBlade',.06+.2*k+.56*a,-23,0,203,101,opacity);
  if(k===1){
    trail(c,'sunEdge',.05+.67*a,-93,0,228,102,opacity);
    burstArt(c,'gold',6,0,105,.09+.5*a,opacity);
  }
}

export function drawJourney(c,f,t,u,decal,reduced){
  const opacity=unit((1-u)*4);
  switch(f.art){
    default:evolutionArt(c,f,t,u,decal,reduced);break;
    case 'split':split(c,f,t,u,reduced);break;
    case 'gem':burstArt(c,['ice','plum','gold'][f.side+1],0,-31,140,u);break;
    case 'sword':reborn(c,f,t,decal);break;
    case 'pierce':
      burstArt(c,'gold',0,-26,146,u);
      burstArt(c,'slash',0,-28,190,u,.82);break;
    case 'crystal':{
      const count=reduced?4:7;
      decal(c,0,-8,406,206,'glacier',4,3,3*u,opacity);
      for(let j=0;j<count;j++){
        const v=unit((t-j*.014)/.54),a=j*tau/count,r=133*ease(v*1.6);
        if(v<=0||v>=1)continue;
        c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.58-36*Math.sin(v*Math.PI));
        c.rotate(a+Math.PI/2);
        decal(c,0,-18,94,151,'glacier',4,1,v*3,Math.sin(v*Math.PI));
        c.restore();
      }
      if(!reduced)frames(c,'bloom-fall',0,5*u,0,-46,379,243,.68*opacity);
      frames(c,'bloom-fall',1,5*unit((t-.08)/.6),0,-51,309,274,opacity);
      burstArt(c,'ice',0,-17,233,(t-.12)/.45);break;
    }
    case 'storm':
      storm(c,1,0,-17,468,214,u);
      if(!reduced)storm(c,0,13,-27,327,185,u*1.29,.71);
      burstArt(c,'violet',0,-15,246,(t-.084)/.43);break;
    case 'sun':{
      const k=unit(t/f.flight),after=unit((t-f.flight)/.47);
      const a=f.side*tau/3+4*k,spiral=1-k;
      c.translate((f.end.x-f.x)*k+Math.cos(a)*162*spiral,(f.end.y-f.y)*k-(148+Math.sin(a)*71)*spiral-25);
      if(k<1)decal(c,0,0,151,151,'nine-suns',4,2,2.95*k,Math.min(1,t*11));
      else{
        decal(c,0,0,251,226,'solar-burst',4,0,after*3,opacity);
        burstArt(c,'fire',0,0,208,after,.82);
      }
      break;
    }
    case 'moon':
      c.translate(0,-31);c.rotate(f.side*.62);
      trail(c,'nightEdge',u,183*ease(u*1.6)-82,0,395,151,opacity);
      trail(c,'cut',u,0,0,437,174,.78*opacity);
      burstArt(c,'jade',0,0,215,(t-.122)/.37);break;
    case 'flower':
      frames(c,'bloom-fall',0,u*5,0,-31,409,312,opacity);
      frames(c,'bloom-fall',3,u*5,0,-46,476,334,opacity);
      burstArt(c,'plum',0,-29,255,u,.6);break;
    case 'retort':
      if(!hd(c,'crater',u,0,0,549,326))decal(c,0,0,546,320,'fissure',4,0,3*u,opacity);
      for(let i=0;i<6;i++){
        const a=i*tau/6,r=ease(u*1.73)*191;
        burstArt(c,'gold',r*Math.cos(a),r*.62*Math.sin(a)-28,182,(u-.13)*1.16);
      }
      break;
  }
}
