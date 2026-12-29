import {isRelic} from './gear-arts.js';
import {atlas} from './actors.js';
import {hd,hdRow,hdStream} from './hd-effects.js';
import {burstArt,frames,scatter,storm} from './impact-art.js';
import {trail} from './opening-arts.js';
import {comet,hammerFist,iceSpire,petals} from './flow-art.js';
import {drawDragon} from './dragon.js';
import {azureRig} from './twin-flight.js';

const pi=Math.PI,tau=2*pi,unit=x=>Math.min(1,Math.max(0,x));
const ease=u=>1-(1-unit(u))**3;
const tones=[
  'gold','jade','ice','violet','gold','fire',
  'fire','jade','ice','violet','gold','fire',
  'gold','jade','ice','plum','gold','fire',
  'feather','jade','ice','violet','gold','fire',
  'gold','jade','ice','violet','gold','fire',
  'plum','jade','ice','plum','gold','fire',
  'gold','jade','violet','jade','fire','ice'
];
// Each brush orbits the feet in two passes. The inner hot edge disappears
// behind the body, then curls back over the boots. No full-screen filters.
function star(c,x,y,size,color){
  c.beginPath();c.moveTo(x,y-size);c.quadraticCurveTo(x+.6,y-.6,x+size*.68,y);
  c.quadraticCurveTo(x+.6,y+.6,x,y+size);c.quadraticCurveTo(x-.6,y+.6,x-size*.68,y);
  c.quadraticCurveTo(x-.6,y-.6,x,y-size);c.fillStyle=color;c.fill();
}
// The silhouette comes from the family, while the orbit speed, light
// temperature and number of streamers follow the individual set.
function signature(c,id,r,t,color){
  if(id===38||id===40){
    for(let s=-1;s<=1;s+=2){
      c.save();c.scale(s,1);c.translate(29,-29+5*Math.sin(t*3+s));
      c.rotate(-1.24+.32*Math.sin(t*3));
      frames(c,'edge-flow',id===38?3:0,1.19+.38*Math.cos(t*4),0,0,82,54,.92);
      c.restore();
    }
  }else if(id===2||id===16||id===37){
    // A crest of scales rises from the waist to either shoulder, tapering
    // into whiskers. Each scale follows the preceding one a little later.
    for(let s=-1;s<=1;s+=2){
      for(let j=0;j<8;j++){
        const k=j/8,wave=t*4+s-k*4;
        const x=s*(r*(.48+.56*k)+5*Math.sin(wave)),y=-5-39*k+4*Math.cos(wave);
        c.save();c.translate(x,y);c.rotate(s*(.43+.43*Math.cos(wave)));
        wisp(c,0,0,s*.38,5+4*Math.sin(pi*k),color,'#eeffff');c.restore();
      }
    }
  }else if(id===8||id===14||id===32||id===41||id===39){
    for(let i=0;i<7;i++){
      const a=i*pi/6,u=Math.sin(t*2+i),h=14+10*Math.sin(a)+3*u;
      c.save();c.translate(Math.cos(a)*r*.88,-5-14*Math.sin(a));c.rotate(Math.cos(a)*.52);
      c.beginPath();c.moveTo(0,-h);c.lineTo(5,-6);c.lineTo(0,3);c.lineTo(-5,-6);c.closePath();
      c.fillStyle='#1c9be9';c.fill();c.strokeStyle='#bcfcff';c.lineWidth=1;c.stroke();
      c.beginPath();c.moveTo(0,-h);c.lineTo(-5,-6);c.lineTo(0,1);c.fillStyle=color;c.fill();
      c.restore();
    }
  }else if(id>=26&&id<=29){
    for(let i=0;i<2;i++){
      c.save();c.translate((i===0?1:-1)*r*.82,-24);
      c.rotate((i===0?-.7:.7)+.18*Math.cos(6*t));
      flash(c,id,1,0,0,39,66,(t*1.9+.52*i)%1);c.restore();
    }
  }else if(id===11||id===15||id>=30&&id<34){
    for(let j=-3;j<=3;j++)wisp(c,j*7,-6,j*.39,29+6*Math.cos(t*3+j)-Math.abs(j)*3,color,'#fffad0');
  }else if(id>=24&&id<26||id===36){
    for(let s=-1;s<=1;s+=2){
      c.save();c.scale(s,1);
      for(let j=0;j<3;j++){
        c.save();c.translate(28,-7-j*4);c.rotate(-.64+j*.24);
        frames(c,'edge-flow',1,1.9+Math.sin(t*2+j)*.65,7,-6,54,27,.93);
        c.restore();
      }
      c.restore();
    }
  }
}
const lights=new Map();
function gleam(c,x,y,size,color,alpha){
  let src=lights.get(color);
  if(!src){
    src=document.createElement('canvas');src.width=src.height=96;
    const ctx=src.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fffff2');g.addColorStop(.18,color+'eb');g.addColorStop(.58,color+'72');g.addColorStop(1,color+'00');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);lights.set(color,src);
  }
  const a=c.globalAlpha;c.globalAlpha*=alpha;
  c.drawImage(src,x-size/2,y-size/2,size,size);c.globalAlpha=a;
}
function wisp(c,x,y,spin,w,tint,light){
  c.save();c.translate(x,y);c.rotate(spin);c.scale(w,w);
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.46,-.52,-.44,-.84,0,-1.46);
  c.bezierCurveTo(.04,-.95,.63,-.64,0,0);
  c.fillStyle=tint;c.fill();
  c.beginPath();c.moveTo(0,-.08);c.quadraticCurveTo(.19,-.49,-.07,-1.1);
  c.quadraticCurveTo(-.24,-.48,0,-.08);c.fillStyle=light;c.fill();c.restore();
}
export function setAura(c,art,x,y,time,front=false,pulse=-Infinity,reduced=false,quiet=false){
  if(!art)return;
  const {id,color}=art,grade=isRelic(id)?5:id%6,tone=tones[id],family=Math.floor(id/6);
  const t=reduced?.6:time,age=time-pulse,flash=age<.8?Math.sin(Math.PI*ease(age/.8)):0;
  const k=quiet?.76:1,r=(39+grade*1.8+flash*14+Math.sin(t*3+id)*2)*k;
  c.save();c.translate(x,y-3);
  const base=c.globalAlpha*(quiet?.68:1)*(id===0?.76:1);
  c.globalAlpha=base;
  if(!front){
    c.save();c.scale(1,.41);gleam(c,0,2,r*2.65,color,.66);c.restore();
    // Seasonal motes rise from both sides and never cross the face.
    const n=reduced?2:6+grade;
    for(let i=0;i<n;i++){
      const u=(t*(.52+.07*(i%3))+i*.626+id*.137)%1,s=i%2?1:-1;
      const dx=s*(r*(.63+.19*Math.sin(i*33+u*6))+9*u),dy=-u*(44+21*(i%3)/2)*k;
      const life=Math.sin(pi*u);
      c.globalAlpha=base*life;
      if(family===3||family===5||id===4||id===14||id===37)wisp(c,dx,dy,s*(.2+1.25*u),7+life*4,color,'#fff6e2');
      else if(tone==='ice')star(c,dx,dy,3+life*6,'#ddffff');
      else if(family===4||tone==='fire')burstArt(c,tone,dx,dy,29+life*23,.22+u*.71,.96);
      else star(c,dx,dy,2+life*5,'#fffacf');
    }
    c.globalAlpha=base;
    if(!quiet&&!reduced){
      signature(c,id,r,t,color);
      for(let s=-1;s<=1;s+=2){
        c.save();c.scale(s,1);c.translate(r*.6,-9);c.rotate(-1.1+.26*Math.cos(t*3));
        if(family===3||id===4||id===17){
          for(let j=0;j<3;j++)wisp(c,j*4,0,.91+j*.31+.16*Math.sin(t*5+j),32-j*6,color,'#fffcdd');
        }else if(tone==='ice'&&id!==8)frames(c,'edge-flow',3,1.7+.75*Math.sin(t*3+s),8,0,64,44,.9);
        else burstArt(c,tone,0,-1,74,.32+.13*Math.sin(t*5+s),.81);
        c.restore();
      }
    }
    if(age<.62)burstArt(c,tone,0,-27,r*3.3,age/.62,reduced?.48:.91);
  }
  c.globalAlpha=base;
  // The brush width and tip height undulate independently for each orbit.
  const dir=id%2?-1:1,num=grade>3&&!reduced?3:2;
  for(let i=0;i<num;i++){
    const a=dir*(t*(2.65+.11*(id%5))+i*tau/num+flash*.65)+id;
    const depth=Math.sin(a),ax=r*Math.cos(a),ay=r*.335*depth-5+Math.sin(2*a+t*1.6)*4;
    if((depth>0)!==front)continue;
    const tail=a-dir*1.76,tx=r*Math.cos(tail),ty=r*.32*Math.sin(tail)-5;
    const mid=(tail+a)/2,mx=1.45*r*Math.cos(mid),my=.51*r*Math.sin(mid)-7;
    c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(mx,my-5-flash*4,ax,ay);
    c.quadraticCurveTo(mx,my+3,tx,ty);c.fillStyle=color;c.fill();
    c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(mx,my-1,ax,ay);
    c.strokeStyle='#fffde4';c.lineWidth=1.35;c.stroke();
    gleam(c,ax,ay,27+flash*20,color,.97);
    star(c,ax,ay,7+flash*4,'white');
  }
  c.restore();
}

export function drawSetShot(c,f,age,u,decal,reduced,art,sheet){
  const {id,color}=f.outfit.art,{target:v,motif,side,seq,rig}=f;
  const x=v.x-f.x,y=v.y-f.y-v.size*.45;
  if(rig){
    if(rig.progress>0){
      const blue=id===2?azureRig(art,sheet):null;
      c.translate(0,-35);c.scale(.56,.56);c.translate(rig.x,rig.y);
      drawDragon(c,rig,f.at+age,decal,blue||art,blue?.sheet||sheet,reduced);
    }
    return;
  }
  if(motif==='meteor'){
    comet(c,x+149*(1-u*u),y-265*(1-u*u),184,age,2.08,unit(u*6),reduced);
    return;
  }
  const starfall=motif==='star',n=reduced?2:8;
  const arc=(reduced?26:68)+seq*15;
  let px,py;
  for(let i=n;i>=0;i--){
    const k=Math.max(0,u-i*.043),wave=Math.sin(pi*k);
    const dx=starfall?x+side*59*(1-k):x*k+side*wave*(32+seq*4);
    const dy=starfall?y-188*(1-k*k):-32+(y+32)*k-wave*arc;
    if(i){
      burstArt(c,tones[id],dx,dy,52-i*3,.17+i*.073,unit(k*7)*.76);
    }else{
      c.translate(dx,dy);c.rotate(Math.atan2(dy-py,dx-px));
      gleam(c,0,0,58,color,.94);
      if(starfall){
        star(c,0,0,24,'#fffcd8');
      }else{
        c.rotate(1.57);
        wisp(c,0,14,0,28,color,'#ffffeb');
        for(const s of [-1,1])wisp(c,s*4,18,s*.4,15+Math.cos(22*age)*4,color,'#fffde9');
      }
    }
    px=dx;py=dy;
  }
}

// Colour the six lightning cels once. Keep the white-hot core, and keep
// the existing atlas for the vertical and the branching horizontal stroke.
const lightning=new Map();
function flash(c,id,row,x,y,w,h,u){
  if(u>=1)return;
  const phase=5*ease(u*.85),alpha=unit(4*(1-u));
  if(row===1&&h>140&&hdRow(c,id===28?'volts0':'volts1',id===27?0:1,phase,x,y,w,h,alpha))return;
  const src=atlas['storm-strokes'],key=id*4+row;
  if(!src)return;
  let strip=lightning.get(key);
  if(!strip){
    strip=document.createElement('canvas');strip.width=src.width;strip.height=src.width/6;
    const ctx=strip.getContext('2d');
    ctx.drawImage(src,0,-row*strip.height);
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=id===28?'#ffb810':id===29?'#ff4628':'#952bff';ctx.fillRect(0,0,strip.width,strip.height);
    ctx.globalCompositeOperation='lighter';ctx.drawImage(src,0,-row*strip.height);
    lightning.set(key,strip);
  }
  frames(c,strip,0,phase,x,y,w,h,alpha);
}
export function drawSetBurst(c,f,age,u,decal,reduced){
  const {motif,radius,seq,lift,from}=f,{id,color}=f.outfit.art,tone=tones[id];
  const w=Math.max(112,radius*2.14),fade=unit((1-u)*4);
  const focus=motif==='ice'||motif==='snow'||motif==='lotus'?12:lift;
  if(from){
    const dx=from.x-f.x,dy=from.y-f.y,d=Math.hypot(dx,dy);
    if(d>24&&u<.72){
      c.save();c.translate(dx/2,dy/2-focus);c.rotate(Math.atan2(dy,dx));
      if(motif==='bolt')flash(c,id,3,0,0,d*1.16,102,u/.84);
      else trail(c,'sunEdge',u/.72,0,0,d*1.28,80,.88);
      c.restore();
    }
  }
  c.save();c.translate(0,-focus);
  switch(motif){
    case 'quake':
      decal(c,0,focus,w*1.18,w*.72,'fissure',4,0,3*ease(u*.85),fade);
      hammerFist(c,w*.93,1,u,reduced);
      for(let j=-2;j<=2;j++){
        const k=unit(u*1.34-Math.abs(j)*.07);
        decal(c,j*w*.095*ease(k),18-w*(.22+.12*Math.sin(6*j))*Math.sin(pi*k),w*.31,w*.36,'fissure',4,2,3*k,unit((1-k)*4));
      }
      break;
    case 'venom':{
      // The first pulse gathers inward. The remaining four travel out
      // along the floor, leaving the centre clear between the strikes.
      c.translate(0,focus-6);
      c.save();c.scale(1,.56);c.rotate(seq*.73);
      frames(c,'qi-currents',1,5*u,0,0,w,w,.8*fade);c.restore();
      const n=reduced?3:6;
      for(let j=0;j<n;j++){
        const a=(j+(seq?-.62:.93)*u)*tau/n+seq*1.7;
        const d=w*(seq?.12+.32*ease(u):.47-.36*u);
        const x=d*Math.cos(a),y=d*.52*Math.sin(a);
        burstArt(c,'jade',x,y,w*.36,u,.91);
        if(!reduced)wisp(c,x,y,Math.sin(a)*.9,22*Math.sin(pi*u),color,'#f7ffc4');
      }
      c.restore();return;
    }
    case 'moon':
      c.save();c.rotate(seq*1.04);
      for(let j=0;j<2;j++){
        c.rotate(pi);
        frames(c,'edge-flow',3,u*5,0,w*.16,w*1.56,w*.92,fade);
        burstArt(c,'violet',-w*.13,w*.22,w,u,.93);
      }
      c.restore();break;
    case 'steel':
      c.save();c.scale(1,.55);
      const r=w*.41*ease(u);
      for(let i=0;i<6;i++){
        c.rotate(pi/3);
        frames(c,'hand-forms',1,5*u,r,0,w*.4,w*.4,fade);
      }
      frames(c,'qi-currents',0,u*5,0,0,w,w,fade);
      c.restore();break;
    case 'mirror':
      c.save();c.rotate(seq*tau/3-.25);
      trail(c,'sunEdge',u,-51,0,257,117,fade);
      if(!hdRow(c,'talons',1,5*u,0,0,270,136,fade))frames(c,'edge-flow',1,5*u,0,0,270,136,fade);
      burstArt(c,'fire',-94*(1-ease(u)),0,147,u);
      c.restore();break;
    case 'icicle':{
      // Four narrow hits, then a fan of pillars. Avoid stacking five full
      // burst and debris pairs over the same target in half a second.
      const last=seq===4,v=unit(u*(last?1.9:2.55)),len=last?259:192;
      if(v<1){
        c.save();c.rotate((seq%2?1:-1)*(.16+.36*Math.cos(seq*1.5)));
        c.translate(0,len*(-.42+.14*ease(v)));c.rotate(pi/2);
        if(!hd(c,'party-lance',.26+.74*v,0,0,len,last?145:82,unit(3-3*v))){
          c.rotate(-pi/2);decal(c,0,0,105,len,'sword-aura',4,0,3*v,1-v);
        }
        c.restore();
      }
      if(last){
        for(let i=-1;i<=1;i++){
          const phase=u-.075*Math.abs(i);
          if(phase>=0)iceSpire(c,i*53,28,w*(i?.43:.62),phase,fade);
        }
        if(!reduced)scatter(c,'ice',w,u,.54);
      }else burstArt(c,'ice',0,0,w*.67,u*1.72,.78);
      c.restore();return;
    }
    case 'cut':case 'claw':{
      const rake=motif==='claw';
      c.rotate((seq%2?1:-1)*(.32+(id%4)*.21)+(seq===2?1.4:0));
      const k=unit(u*1.34);
      if(rake)for(let i=-1;i<=1;i++){
        const v=k-.064*(i+1);
        if(v>0&&!hdRow(c,'talons',0,5*v,0,17*i,w*1.18,w*.63,unit(5*(1-k))))
          frames(c,'edge-flow',1,v*5,0,17*i,w*1.18,w*.63,unit(5*(1-k)));
      }
      else{
        frames(c,'edge-flow',id===1?3:0,k*5,0,0,w*1.26,w*.87,fade);
        trail(c,id===1?'leaves':'cut',k,0,0,w*1.15,w*.8,.96);
      }
      if(id===26&&!hdStream(c,'jets',1,u,0,0,w*1.26,w*.7,fade))
        storm(c,3,0,0,w*1.18,w*.7,u);
      break;
    }
    case 'ice':case 'snow':{
      if(motif==='snow')petals(c,0,-20,w*1.25,u,.79);
      for(let i=-1;i<=1;i++){
        const v=u-Math.abs(i)*.085;
        if(v<0||reduced&&i)continue;
        c.save();c.translate(w*.184*i,12);c.rotate(i*.27);
        iceSpire(c,0,0,w*(i?.48:.69),v,fade);c.restore();
      }
      break;
    }
    case 'lotus':
      frames(c,'bloom-fall',0,u*5,0,-w*.16,w,w*.87,fade);
      if(!reduced)petals(c,0,-21,w*1.17,u,.92);
      break;
    case 'wave':case 'qi':
      c.save();c.scale(1,.58);c.rotate(seq*pi+.22);
      frames(c,'qi-currents',motif==='qi'?1:0,u*5,0,0,w*1.25,w*1.25,fade);
      c.restore();
      for(let i=0;i<3;i++){
        c.rotate(tau/3);
        burstArt(c,tone,w*.41*ease(u),0,w*.43,u,.8);
      }
      break;
    case 'sword':
      decal(c,0,-64,w*.81,226,'sword-aura',4,0,3*u,fade);
      decal(c,0,8,w,w*.41,'fissure',4,0,3*u,fade);
      break;
    case 'fist':hammerFist(c,Math.max(w,160),1,u,reduced);break;
    case 'sun':
      decal(c,0,0,w,w,'nine-suns',4,2,3*u,fade);
      if(!reduced){
        // Keep the 16-frame moving core inside the separately drawn corona.
        const rim=hdRow(c,'lord3',1,5*u,0,0,w*1.12,w,fade*.8);
        const core=rim?w*.89:w*1.12;
        decal(c,0,0,core,core/1.12,'solar-burst',4,0,15*u,fade*(rim?.69:.91));
      }
      break;
    case 'fire':case 'thunder':
      decal(c,0,focus,w,w*.52,'fissure',4,0,3*ease(u*.82),fade);
      if(id===11)frames(c,'bloom-fall',0,u*5,0,-w*.13,w,w*.82,fade);
      if(motif==='fire')decal(c,0,-.24*w,w*.65,w*.82,'fissure',4,1,3*u,fade);
      else flash(c,id,1,0,-87,138,234,u);
      break;
    case 'bolt':
      c.save();c.rotate((seq%2?-1:1)*.13);
      flash(c,id,1,0,-85,148,218,u);
      if(!reduced&&u<.63)flash(c,id,1,0,-85,110,208,1.41*u);
      c.restore();
      break;
  }
  const layered=motif==='sun'||motif==='lotus'||motif==='snow'||motif==='ice';
  burstArt(c,tone,0,0,w*(layered?.57:.81),u,layered?.51:reduced?.58:.95);
  if(!reduced){
    gleam(c,0,0,w*.6,color,unit(1-u*3)*.82);
    if(u>.04)scatter(c,tone,w*1.13,u,layered?.42:.84);
  }
  c.restore();
}
