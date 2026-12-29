import {hdStream} from './hd-effects.js';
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
  if(f.type==='linkForm')return drawForm(c,f,u,decal);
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
      if(!hdStream(c,'jets',1,u,len*.5,0,len*1.19,142,out))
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

function drawForm(c,f,u,decal){
  const {kind,dir,size:w,path}=f,out=unit((1-u)*4),v=5*u;
  if(path){
    const leaf=kind==='leaf',moon=kind==='moon',arc=kind==='spark';
    const q=path(u),b=path(Math.max(0,u-.018));
    const angle=Math.atan2(q.y-b.y,q.x-b.x);
    for(let j=kind==='needle'?1:3;j>0;j--){
      const t=u-j*.055;if(t<0)continue;
      const p=path(t),s=path(t-.01);
      c.save();c.translate(p.x-f.x,p.y-f.y);c.rotate(Math.atan2(p.y-s.y,p.x-s.x));
      if(arc)decal(c,0,0,133,74,'thunder',4,0,u*3,out*.65);
      else frames(c,'impact-wisp',leaf?2:moon?3:1,1+j,0,0,106,moon?90:44,out*.48);
      c.restore();
    }
    c.translate(q.x-f.x,q.y-f.y);c.rotate(angle);
    if(leaf){
      frames(c,'impact-wisp',2,1+v*.64,0,0,118,94,out);
      for(let j=0;j<3;j++){
        c.save();c.translate(-j*21,j===1?-19:j*9);c.rotate(Math.sin(u*15+j)*.57);
        c.scale(1-j*.19,(.6+.4*Math.cos(u*21+j))*(1-j*.16));
        c.globalAlpha=out;c.fillStyle=j?'#afe536':'#0caf62';c.strokeStyle='#fcffb2';c.lineWidth=2;
        c.beginPath();c.moveTo(-29,0);c.quadraticCurveTo(2,-23,27,-3);c.quadraticCurveTo(-2,23,-29,0);c.fill();c.stroke();
        c.beginPath();c.moveTo(-28,0);c.lineTo(16,-3);c.stroke();c.restore();
      }
    }else if(moon){
      frames(c,'edge-flow',0,1+v*.65,0,0,163,173,out);
      frames(c,'impact-wisp',3,v,0,0,146,167,out);
    }else if(arc)burstArt(c,'violet',0,0,130,u);
    else{
      frames(c,'impact-wisp',1,1+v*.6,0,0,127,51,out);
      ink(c,0,0,0,79,.94+.14*Math.sin(v),out);
    }
    return;
  }
  switch(kind){
    case 'petals':
      c.rotate(dir);frames(c,'bloom-fall',3,v,0,0,w*1.44,w*1.44,out);
      burstArt(c,'plum',0,0,w,u);
      break;
    case 'earth':
      decal(c,0,-.16*w,w,w*.96,'fissure',4,1,3*u,out*.72);
      burstArt(c,'gold',0,-w*.18,w*.9,u,.74);
      break;
    case 'claw':
      c.rotate(dir);
      decal(c,-w*.28,0,w*1.65,w*.76,'blink',4,1,3*u,out);
      for(let j=-1;j<=1;j++)frames(c,'edge-flow',1,5*unit(u*1.26-.1*(j+1)),0,25*j,w,w*.46,out);
      burstArt(c,'violet',0,0,w,u,.68);
      break;
    case 'bolt':
      frames(c,'storm-strokes',1,v,0,-116,215,326,out);
      decal(c,0,-w*.22,w,w,'thunder',4,3,u*3,out);
      break;
    case 'wing':
      c.rotate(dir);
      decal(c,0,-w*.16,w,w*1.18,'glacier',4,2,3*u,out);
      burstArt(c,'ice',0,0,w*.85,u);
      break;
    case 'sleet':case 'meteor':{
      const ice=kind==='sleet';
      c.rotate(dir);c.translate(0,-236*(1-u*u));c.rotate(Math.PI/2);
      if(ice){
        decal(c,-65,0,227,97,'glacier',4,3,3*u,unit(6*u));
        sword(c,0,0,0,125,u,unit(5*u),decal);
      }else{
        decal(c,-w*.56,0,w*1.76,w*.81,'fissure',4,3,3*u,unit(6*u));
        frames(c,'bloom-fall',2,1+3*u,0,0,w,w,unit(5*u));
      }
      break;
    }
    case 'flare':case 'ice':case 'nova':
      burstArt(c,kind==='flare'?'fire':kind==='ice'?'ice':'violet',0,-w*.09,w,u);
      if(kind==='nova')frames(c,'impact-wisp',1,v,0,0,w*1.35,w*1.35,out);
      break;
  }
}
