import {clamp as unit,ease,tau,glow,lance,star,wake,spray} from './link-strokes.js';
import {hd,hdRow,hdStream} from './hd-effects.js';
import {frames,burstArt} from './impact-art.js';
import {ink} from './finishing-arts.js';
import {rider} from './actors.js';
import {castMotion} from './choreography.js';
import {demonSlam} from './quake-rig.js';
import {trail} from './opening-arts.js';

const pi=Math.PI;
const tones={12:'jade',14:'rose',16:'ice',17:'amber',22:'night',24:'plum',27:'ice',30:'sapphire',31:'plum',36:'lava',26:'ice',4:'amber',40:'amber',44:'plum',2:'sapphire'};
export function chargeLink(c,f,t,g,decal,quiet){
  const {action:act}=f,{id,wind}=act;
  if(act.cancelled)return;
  const age=t-f.at,k=unit(age/wind),after=age-wind;
  const face=act.facing??act.a,alpha=unit(1-after/.24)*ease(k*1.5);
  if(id===44)return demonSlam(c,f,act,t,quiet);
  const tone=tones[id],n=id===4?9:id===2?6:id===36?7:id===14?5:3;
  const rise=.48+.42*k;
  c.translate(0,g.p.ride===4?-27:-55);
  glow(c,tone,0,0,184,132,.83*alpha);
  if(id===17){
    c.rotate(face);
    const arm=ease(k),drive=ease(after/.16);
    for(const s of [-1,1]){
      c.save();c.translate(-20+75*drive,s*(75*(1-arm)+36));c.scale(1,s);
      lance(c,'lava',22,0,0,132,45,alpha);
      frames(c,'hand-forms',1,k*2+drive*2.9,4,0,155,141,alpha);c.restore();
    }
  }else if(id===4){
    for(let i=0;i<n;i++){
      const v=unit((age-(i%3)*.032)/(wind+.034)),strength=alpha*unit((1-v)*6);
      const path=h=>{
        const a=tau*i/n+h*(1.44+i%3*.39),d=(1-h*h)*(132+29*(i%3));
        return {x:d*Math.cos(a)+Math.cos(face)*42*h,y:d*Math.sin(a)*.63-29*(1-h)+Math.sin(face)*36*h};
      };
      const p=path(v),w=19+31*Math.sin(v*pi);
      if(!quiet)wake(c,'lava',path,v,v-.35,15,strength);
      decal(c,p.x,p.y,w,w,'nine-suns',4,0,(age*9+i*.31)%3,strength);
    }
  }else if(id===36){
    const width=120;
    for(let i=0;i<n;i++){
      const a=tau*i/n+age*3.5,d=width*(.53+.26*k+.26*unit(after/.28)),w=18+k*29;
      const x=Math.cos(a)*d,y=-24+Math.sin(a)*d*.68;
      decal(c,x,y,w,w,'nine-suns',4,0,(age*9+i*.31)%3,alpha);
      star(c,'amber',x,y,w*.8,alpha*.73,a);
    }
  }else if(id===30){
    for(let j=0;j<4;j++){
      const a=(j-1.5)*.35,d=55+39*k+unit(after/.25)*92;
      c.save();c.rotate(a-pi/2);
      lance(c,'sapphire',d+59,0,0,134,51,alpha);
      trail(c,'spiritBlade',unit(k*.7+after),d,0,160,131,alpha);
      c.restore();
    }
  }else if(id===40){
    // Eight points whistle into the foot of the new current. The actual
    // blades emerge once, from those points, as the cyclone starts.
    if(after>=.05)return;
    for(let i=0;i<8;i++){
      const v=unit((age-.01*(i%3))/(wind-.016)),a=i*tau/8+.35*Math.sin(i*2.4);
      const path=h=>{
        const d=73+82*(1-h),theta=a-1.52*(1-h);
        return {x:d*Math.cos(theta),y:d*.55*Math.sin(theta)-29-(1-h)*(22+15*(i%3))};
      };
      const p=path(v),power=alpha*unit((.05-after)*16);
      if(!quiet)wake(c,'jade',path,v,v-.55,13,power);
      star(c,'amber',p.x,p.y,42,power,a+v);
    }
  }else if(id===31){
    for(let i=0;i<n;i++){
      const a=i*tau/n+age*4,d=76+64*(1-k);
      c.save();c.translate(d*Math.cos(a),d*Math.sin(a)*.55-24*k);
      c.rotate(a+pi*.7);
      ink(c,0,0,0,78,1+k,alpha);
      c.restore();
    }
  }else if(id===14){
    frames(c,'bloom-fall',3,k*2+unit(after/.28)*3,0,0,227,227,alpha);
  }else if(id===16){
    for(const sign of [-1,1]){
      c.save();c.rotate(face+sign*rise);c.scale(1,sign);
      frames(c,'impact-wisp',3,.5+3*k,0,0,179,179,alpha);c.restore();
    }
  }else if(!quiet){
    for(let i=0;i<n;i++){
      const a=face+i*tau/n+k*1.2,d=26+77*(1-k)+unit(after/.22)*35;
      lance(c,tone,Math.cos(a)*d,Math.sin(a)*d,a+pi,65,26,alpha);
      star(c,tone,Math.cos(a)*d,Math.sin(a)*d,51,alpha,a);
    }
  }
}

// Both branches of the split and the reunion follow the collision curve,
// including its rotation when the enemy is above or behind the hero.
function moving(c,f,age,decal,quiet){
  const {path,index,flight,kind}=f,time=age/flight,u=unit(time);
  const point=t=>{const p=path(t);return {x:p.x-f.x,y:p.y-f.y-24}};
  const p=point(u),b=point(Math.max(0,u-.012));
  const dir=u>0?Math.atan2(p.y-b.y,p.x-b.x):f.dir;
  const out=unit((f.duration-age)/(f.duration-flight)),fade=unit((1.15-time)*6.67);
  if(kind==='spark'){
    const a=point(0),z=point(1),mark=Math.min(1,time*1.38);
    const tone=index?'sapphire':'plum';
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(z.y-a.y,z.x-a.x));
    const length=Math.hypot(z.x-a.x,z.y-a.y)*mark;
    if(length>0){
      glow(c,tone,length*.5,0,length*1.3,122,out);
      if(!hdStream(c,'jets',1,unit(age/.56),length*.5,0,length*1.13,150,out))
        decal(c,0,0,length,133,'thunder',4,0,3*unit(age/.55),out,0);
      lance(c,tone,length,0,0,length,68,out);
      lance(c,tone,0,0,pi,length,34,out);
      if(!quiet)for(let i=1;i<6;i++){
        const k=(time*.45+i*.16)%1;
        star(c,tone,k*length,10*Math.sin(i*8+time*10),32+i*6,out,k);
      }
    }
    c.restore();
    star(c,index?'ice':'rose',p.x,p.y,137,fade,dir,.58);
    return;
  }
  if(kind==='needle'){
    const tone=index<8?'amber':'rose';
    if(!quiet||!(index%2))wake(c,tone,point,u,time-.41,17,out,8);
    if(fade<=0)return;
    c.save();c.translate(p.x,p.y);c.rotate(dir);
    lance(c,tone,21,0,0,118,34,fade);
    ink(c,0,-14,0,98,.44+u*2.31,fade);
    star(c,tone,21,0,47,fade,0,.63);c.restore();return;
  }
  const leaf=kind==='leaf',tone=leaf?(index?'jade':'amber'):index>0?'sapphire':'amber';
  wake(c,tone,point,u,time-.71,leaf?44:53,out);
  if(!quiet){
    for(let j=1;j<=(leaf?6:4);j++){
      const q=time-.066*j;
      if(q<0||q>1)continue;
      const m=point(q);
      c.save();c.translate(m.x,m.y);c.rotate(dir);
      const offset=22*Math.sin(8*q+index*2+j*3);
      if(leaf){
        c.translate(0,offset);c.rotate(-.67+q*9+j);
        decal(c,0,0,38+6*j,30+4*j,'whirlwind',4,2,3*unit(q),out*(1-j*.095));
      }else star(c,tone,0,offset,48-j*3,out,q*pi);
      c.restore();
    }
  }
  c.save();c.translate(p.x,p.y);c.rotate(dir);
  if(leaf){
    const w=index?146:191;
    glow(c,tone,-16,0,w,w*.65,fade);
    c.save();c.scale(1,index===1?-1:1);c.rotate(-.35+u*.59);
    decal(c,-w*.22,0,w,w*.79,'sword-aura',4,1,.55+2.35*u,fade);
    decal(c,-w*.15,0,w*.83,w*.56,'whirlwind',4,2,u*3,fade);
    c.restore();
    star(c,tone,8,0,67,fade,u);
    if(!index&&time>.72){
      const v=unit((time-.72)/.8);
      frames(c,'impact-wisp',2,v*5,-32,0,249,249,out);
      if(!quiet)trail(c,'leaves',v,-82,0,362,313,out);
    }
  }else{
    c.scale(1,index);
    const w=205+32*Math.sin(pi*u);
    glow(c,tone,-20,0,142,189,fade);
    if(!quiet){
      const phase=unit(time/1.53);
      trail(c,'moon',phase,-65,0,w*.93,w*.86,.79*out);
    }
    c.rotate(.62-u*1.09);
    if(index===1)decal(c,-43,0,w,w,'forces',4,0,u*2.2+.32,fade);
    else frames(c,'impact-wisp',3,1+u*2.94,-42,0,w,w,fade);
    star(c,tone,-4,0,84,fade,.4,1.34);
  }
  c.restore();
  if(!leaf&&index===1&&time>.81){
    const end=point(1),v=unit((time-.81)*1.35);
    if(!quiet)frames(c,'edge-flow',0,v*5,end.x,end.y,227,221,out*.92);
    star(c,'ice',end.x,end.y,236*Math.sin(pi*v),out,dir+.2,.63);
    if(!quiet)spray(c,'amber',end.x,end.y,122,v,12,dir);
    burstArt(c,'slash',end.x,end.y,197,v,out);
  }
}

export function blossomPunch(c,f,u,decal,quiet){
  const j=f.sequence,a=(j-1)*.56,k=ease(u*1.76),out=unit((1-u)*2.7);
  c.translate(0,-27);c.rotate(f.dir);
  const len=f.length||86;
  const path=t=>({x:(t-1)*len,y:Math.sin(pi*t)*a*75});
  wake(c,'rose',path,k,u-.71,47,out);
  c.translate(path(k).x,path(k).y);c.rotate(a*(1-2*k));
  frames(c,'hand-forms',0,.3+3.85*u,0,0,f.size*1.15,f.size,out);
  if(!quiet)decal(c,-f.size*.39,0,f.size*1.8,f.size,'forces',4,1,u*3,out);
}

function petals(c,f,u,decal,quiet){
  const last=f.index===2,w=f.size,k=ease(u*1.7),out=unit((1-u)*3.3);
  c.translate(0,-24);c.rotate(f.dir);
  glow(c,'rose',0,0,w*1.42,w*1.42,out);
  if(last){
    for(let j=0;j<5;j++){
      c.save();c.rotate(j*tau/5+.47*k);
      const d=k*.28*w;
      c.translate(d,0);c.rotate(-.36+.86*k);
      decal(c,0,0,w*.96,w*.66,'forces',4,1,3*u,out);
      lance(c,'rose',d*.82,0,0,d*2,46,out);
      star(c,'amber',d*.71,0,w*.27,out,.45);
      c.restore();
    }
    if(!quiet){
      spray(c,'rose',0,0,w*.78,u,13,0);
      trail(c,'petals',u,0,0,387,378,out);
    }
  }
  frames(c,'bloom-fall',3,u*5,0,0,w*1.63,w*1.63,out);
  burstArt(c,'plum',0,0,w,u);
  star(c,'amber',0,0,w*.75,out,.7+u);
}

function earth(c,f,u,decal,quiet){
  const j=f.index,h=112+24*j,w=116+10*j,alpha=unit((1-u)*3.5);
  c.save();c.rotate(f.dir);
  decal(c,-24,0,188,82,'fissure',4,3,u*3,alpha);
  if(!quiet)lance(c,'amber',17,0,0,123,45,alpha);
  c.restore();
  const v=unit(u*1.2);
  // Feet stay planted while the crest races forward.
  glow(c,'lava',0,-h*.25,w*1.2,h,alpha*.83);
  decal(c,0,-h*.39,w*1.17,h,'fissure',4,1,3*v,alpha);
  const rise=ease(u*2.9);
  if(j%2===1){
    c.save();c.translate(0,-.55*h*rise);c.rotate(-pi*.50+Math.cos(f.dir)*.29);
    frames(c,'hand-forms',1,u*5,0,0,w*1.4,w*1.14,alpha);c.restore();
  }
  if(!quiet)for(let n=0;n<3;n++){
    const a=(n-1)*.52-pi/2,d=h*(.6+.31*Math.cos(j+n))*rise;
    lance(c,'amber',Math.cos(a)*d,Math.sin(a)*d,a,d*.66,31,alpha);
  }
  if(j===5){
    burstArt(c,'gold',0,-h*.39,w*1.6,u);
    spray(c,'amber',0,-h*.28,133,u,10,f.dir);
  }
}
function phantom(c,f,u,decal,g,quiet){
  const k=ease(u*3),out=unit((1-u)*2),dir=f.dir,side=f.index%2?-1:1;
  const dx=Math.cos(dir),dy=Math.sin(dir);
  const d=-127+153*k+36*u;
  const x=d*dx,y=d*dy-43*Math.sin(k*pi);
  glow(c,'night',x,y-23,189,151,out);
  // Independent in-between poses of the same costumed hero for each pass.
  if(!quiet){
    c.save();c.translate(x-25*dx,y-25*dy);c.scale(1.16,1.16);
    c.globalAlpha=out*.83;
    rider(c,g.p,4,f.at+.08+u*.16,dir,0,false,castMotion({state:f.action},f.action.at+.14+.16*u));
    c.restore();
  }
  c.translate(0,-28);c.rotate(dir);c.scale(1,side);
  const v=unit((u-.095)*1.12);
  lance(c,'night',d+35,0,0,188,84,out);
  decal(c,-31,0,253,119,'blink',4,1,3*u,out);
  if(!hdRow(c,'talons',1,5*v,0,0,242,241,out))
    for(let j=-1;j<=1;j++)frames(c,'edge-flow',1,5*v,0,31*j,206,90,out);
  star(c,'rose',d,-12,129,out,.75,.65);
  if(!quiet)spray(c,'plum',0,0,112,u,7,.32);
}
function iceFeather(c,f,u,decal,quiet){
  const {sign,index:j,size:w}=f,up=ease(u*2.6),out=unit((1-u)*3.1);
  c.translate(0,-20);c.rotate(f.dir);c.scale(1,sign);
  const turn=1.14-.139*j;
  c.rotate(turn-(1-up)*.69);
  // Spread the fan joint by joint, then break up from the root outwards.
  const leave=ease((u-.48)*2),length=w*(.43+.53*up);
  c.translate(leave*40,j%2?leave*16:0);
  glow(c,'sapphire',29,0,length,length*.7,out);
  decal(c,33,0,length*1.18,length*.66,'forces',4,2,2.7*u,out);
  lance(c,'ice',length*.58,0,0,length,37,out);
  if(j%2===0){
    c.save();c.translate(18,0);c.rotate(pi/2);
    decal(c,0,0,w*.71,w*.84,'glacier',4,0,3*u,out*.89);
    c.restore();
  }else{
    lance(c,'sapphire',length*.69,0,0,length*.94,59,out);
    lance(c,'ice',length*.74,-3,0,length*.81,23,out);
  }
  star(c,'ice',length*.48,0,70,up*out,0);
  if(!quiet)spray(c,'ice',27,0,w*.60,u,5,turn);
}
function bladeFall(c,f,u,decal,quiet){
  const ice=f.kind==='sleet',w=f.size,k=u*u,a=unit(u*9);
  const d=ice?252:f.last?357:260;
  c.translate(0,-23);c.rotate(f.dir);c.translate(0,-d*(1-k));c.rotate(pi/2);
  glow(c,ice?'sapphire':'lava',0,0,w*.99,w*.79,a);
  lance(c,ice?'ice':'lava',18,0,0,d*.82,w*.63,a);
  if(ice){
    decal(c,-62,0,w*1.24,w*.60,'forces',4,2,u*3,a);
    if(!quiet)frames(c,'edge-flow',3,1+u*2.9,-50,0,w,w*.74,a);
    trail(c,'spiritBlade',.1+.6*u,-55,0,203,173,a);
    star(c,'ice',0,0,115,a,pi*.48);
  }else{
    decal(c,-w*.48,0,w*1.9,w*.8,'fissure',4,3,3*u,a);
    c.rotate(pi*.24);
    frames(c,'bloom-fall',2,.52+2.7*u,0,0,w*1.14,w*1.14,a);
    c.rotate(-pi*.24);
    decal(c,0,0,w*.68,w*.68,'nine-suns',4,0,3*u,a);
    star(c,'amber',15,0,w*.58,a,u*pi);
  }
}
export function drawPairForm(c,f,u,decal,g,quiet){
  if(f.path)return moving(c,f,u*f.duration,decal,quiet);
  const w=f.size,out=unit((1-u)*3.1);
  switch(f.kind){
    case 'petals':return petals(c,f,u,decal,quiet);
    case 'breaker':{
      const k=ease(u*2.8);
      decal(c,0,0,291,183,'fissure',4,0,3*u,out);
      glow(c,'lava',0,-52,235,176,out*.83);
      c.save();c.translate(0,-24-61*k);c.rotate(-pi*.5+.23*Math.cos(f.dir));
      frames(c,'hand-forms',1,.13+4.61*u,0,0,213,205,out);c.restore();
      if(!quiet)spray(c,'amber',0,-34,158,u,14,f.dir,.73);
      return;
    }
    case 'earth':return earth(c,f,u,decal,quiet);
    case 'claw':return phantom(c,f,u,decal,g,quiet);
    case 'bolt':{
      glow(c,'plum',0,-44,357,249,out);
      for(const s of [-1,1]){
        c.save();c.rotate(s*.37);
        frames(c,'storm-strokes',1,5*u,0,-166,221,370,out);
        c.restore();
      }
      decal(c,0,0,282,191,'thunder',4,3,3*u,out);
      if(!quiet)spray(c,'sapphire',0,-31,175,u,13,f.dir);
      star(c,'ice',0,-32,260,out,.28+u*.56,.48);
      return;
    }
    case 'wing':return iceFeather(c,f,u,decal,quiet);
    case 'sleet':case 'meteor':return bladeFall(c,f,u,decal,quiet);
    case 'ice':
      c.rotate(f.dir);
      frames(c,'bloom-fall',1,5*u,0,-24,w*1.4,w*1.37,out);
      if(!quiet)spray(c,'ice',0,-28,w*.59,u,9,f.dir);
      lance(c,'ice',0,-5,pi/2,w*.98,36,out);
      c.save();c.rotate(pi/2);
      trail(c,'spiritBlade',.7+.3*u,-60+15*ease(u),0,203,173,out);
      c.restore();
      star(c,'ice',0,-23,w*.86,out,0,.53);return;
    case 'flare':
      c.save();c.scale(1,.64);
      decal(c,0,0,w*1.27,w*1.27,'solar-burst',4,0,15*u,out);
      c.restore();
      burstArt(c,'fire',0,-w*.21,w*.8,u,out);
      if(f.last){
        decal(c,0,-w*.35,w,w*1.25,'fissure',4,1,u*3,out);
        spray(c,'amber',0,-33,226,u,quiet?7:17,f.dir);
      }
      star(c,'amber',0,-w*.15,w*1.04,out,.28,.26);
      return;
    case 'nova':
      glow(c,'night',0,-18,w*1.45,w*1.32,out*.86);
      burstArt(c,'violet',0,-18,w,u,out);
      for(let j=0;j<12;j++){
        const a=j*tau/12,d=(j%2?142:203)*ease(u*1.8);
        lance(c,j%2?'plum':'amber',d*Math.cos(a),d*Math.sin(a)-23,a,d,36,out);
      }
      star(c,'rose',0,-23,277,out,u*.5,.65);
      if(!quiet)spray(c,'amber',0,-17,w*.7,u,15,0);return;
  }
}

// Return true only when an entire base sprite is replaced.
export function pairRite(c,f,age,u,decal,quiet){
  const {id,size:w,dir}=f,out=unit((1-u)*4);
  if(id===44&&f.impact){
    // Leave the two knuckles visible as the ground gives way under them.
    burstArt(c,'violet',0,-8,w*.43,u,.65);
    if(!quiet&&age<.24){
      const k=age/.24;
      for(const side of [-1,1]){
        const dx=side*(85+ease(k)*56);
        frames(c,'impact-wisp',1,5*k,dx,-22*k,153,99,1-k*k);
      }
    }
    return true;
  }
  if(id===44&&f.ground){
    decal(c,0,0,w*.89,w*.55,'fissure',4,0,3*ease(u*.94),out*.89);
    return true;
  }
  if(id===22){
    if(f.pass)return false;
    c.translate(0,-28);c.rotate(dir);
    glow(c,'night',0,0,244,168,out);
    decal(c,0,0,242,198,'blink',4,2,3*u,out);
    burstArt(c,'violet',0,0,166,u,out);return true;
  }
  if(id===24){
    c.translate(0,-27);c.rotate(dir);
    const length=w*1.24;
    glow(c,f.sequence?'ice':'plum',0,0,length,116,out*.96);
    if(!hd(c,'dash',u,0,0,length,149,out))decal(c,0,0,length,144,'thunder',4,0,3*u,out);
    star(c,'ice',0,0,w*.6,out,0,.38);return true;
  }
  if(id===27){
    c.translate(0,-19);c.rotate(dir);
    const spread=ease(age/.33),collapse=ease((age-.35)/.44);
    c.translate(-f.travel*(1-spread)+collapse*54,0);
    c.rotate(pi/2);
    glow(c,'sapphire',0,0,384,249,out*.74);
    decal(c,0,0,428*spread,338,'frost-wing',4,0,3*spread+3*collapse,out);
    star(c,'ice',0,0,171*spread,out,u*.69);
    if(!quiet)decal(c,0,0,322,283,'frost-wing',4,2,3*u,out);
    return true;
  }
  if(id===30&&f.trail){
    c.translate(0,-23);c.rotate(dir);
    const a=unit(age/.071);
    lance(c,'ice',0,0,0,153,63,a);
    frames(c,'edge-flow',3,age*18,-37,0,159,119,a,true);
    trail(c,'spiritBlade',(age*3+f.sequence*.27)%1,-39,0,147,142,a);
    star(c,'ice',0,0,57,a,age*5);return true;
  }
  if(id===31&&f.vortex){
    glow(c,'night',0,0,w*1.25,w,out);
    if(!hd(c,'drain',age*.95,0,-8,w,w*.89,out,true))
      frames(c,'qi-currents',1,age*11,0,-8,w,w*.8,.9*out,true);
    const k=unit(age/.2)*unit((1.03-age)/.19);
    if(k>0){
      c.save();c.scale(1,.87);
      glow(c,'night',0,0,224,224,k);
      decal(c,0,0,152*k,152*k,'nine-suns',4,2,3*(age*2%1),k);
      star(c,'rose',0,0,115*k,k,age*4);
      c.restore();
    }
    return true;
  }
  if(id===36){
    if(f.stars){
      const {stars,period}=f;
      for(let j=0;j<7;j++){
        const p=stars[j],prev=stars[j-1],k=unit((age-j*period)/.31);
        const v=unit((age-.006*j)/.11);
        if(j&&v){
          const dx=p.x-prev.x,dy=p.y-prev.y;
          lance(c,'amber',prev.x+dx*v,prev.y+dy*v,Math.atan2(dy,dx),v*Math.hypot(dx,dy)+7,23,out*.85);
        }
        if(v){
          const pulse=Math.sin(pi*k);
          glow(c,'lava',p.x,p.y,86+45*pulse,77,v*out);
          decal(c,p.x,p.y,43+pulse*41,43+pulse*41,'nine-suns',4,0,3*k,v*out);
          star(c,'amber',p.x,p.y,72+63*pulse,v*out,j*.23+age);
        }
      }
    }else{
      c.translate(0,-18);
      glow(c,'lava',0,0,w,w*.72,out);
      c.save();c.rotate(f.turn);
      decal(c,0,0,w,w*.78,'nine-suns',4,1,u*3,out);
      c.restore();star(c,'amber',0,0,w*.52,out,.4+u);
    }
    return true;
  }
  return false;
}
