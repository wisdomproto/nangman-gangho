import {clamp as unit,ease,tau,glow,lance,star,wake} from './link-strokes.js';
import {launchLeaves,leaves,twinMoons,petals} from './link-blossoms.js';
import {phantom,silverNeedle,sink,needleBreak} from './link-shadows.js';
import {liveCross,thunderStrike,crossSlash,discharge} from './link-storm.js';
import {frames,burstArt} from './impact-art.js';
import {earth,breaker,chargeFist,flare,meteor,ignition} from './link-embers.js';
import {crystal,iceWings,iceFeather,sleet,sleetImpact,seekingBlade} from './link-frost.js';
import {demonSlam} from './quake-rig.js';
import {trail} from './opening-arts.js';

const pi=Math.PI;
const tones={12:'jade',14:'rose',16:'ice',17:'amber',22:'night',24:'plum',27:'ice',30:'sapphire',31:'plum',36:'lava',4:'amber',40:'amber'};
export function chargeLink(c,f,t,g,decal,quiet){
  const {action:act}=f,{id,wind}=act;
  if(act.cancelled)return;
  const age=t-f.at,k=unit(age/wind),after=age-wind;
  const face=act.facing??act.a,alpha=unit(1-after/.24)*ease(k*1.5);
  if(id===44)return demonSlam(c,f,act,t,quiet);
  if(id===26||id===2)return; // Their charge follows the moving fingertip.
  const tone=tones[id];
  const rise=.48+.42*k;
  c.translate(0,g.p.ride===4?-27:-55);
  glow(c,tone,0,0,184,132,(id===12?.41:.83)*alpha);
  if(id===12){
    launchLeaves(c,face,k,after,alpha,quiet);
  }else if(id===17){
    chargeFist(c,face,k,after,alpha,quiet);
  }else if(id===4){
    const n=9;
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
    const n=7;
    for(let i=0;i<n;i++){
      const v=unit((age-.016*i)/.24),a=i*tau/n;
      const p=h=>({x:Math.cos(a)*119*h+34*Math.cos(face)*h,
        y:-h*(92+67*Math.sin(a))+28*Math.sin(pi*h)});
      const tip=p(v),fade=alpha*unit(v*7)*unit((1-v)*4);
      if(!quiet)wake(c,'lava',p,v,v-.43,21,fade);
      star(c,'amber',tip.x,tip.y,66,fade,a);
    }
  }else if(id===30){
    for(let j=0;j<4;j++){
      const v=unit((age-.017*j)/.27),lift=ease(v),bank=(j-1.5)*.48;
      const path=h=>({x:Math.sin(bank)*141*h,y:-122*h*h+Math.sin(h*pi)*20});
      const p=path(lift),fade=alpha*unit(v*6)*unit((1-v)*4);
      wake(c,'ice',path,lift,lift-.43,19,fade);
      c.save();c.translate(p.x,p.y);c.rotate(bank*(1-v)-pi/2);
      trail(c,'spiritBlade',v,0,0,118,120,fade);c.restore();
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
    for(let i=0;i<5;i++){
      const v=unit((age-i*.016)/(wind+.067)),start=i*2.4;
      const path=t=>{
        const phi=start+1.2*t,d=38+119*(1-t*t);
        return {x:d*Math.cos(phi),y:d*Math.sin(phi)*.62-16*t};
      };
      const p=path(v),shine=alpha*unit((1-v)*5);
      if(!quiet)wake(c,'plum',path,v,v-.38,14,shine);
      lance(c,'amber',p.x,p.y,Math.atan2(-p.y,-p.x),55,16,shine);
      star(c,'rose',p.x,p.y,51,shine,start);
    }
  }else if(id===14){
    frames(c,'bloom-fall',3,k*2+unit(after/.28)*3,0,0,227,227,alpha);
  }else if(id===16){
    for(const sign of [-1,1]){
      c.save();c.rotate(face+sign*rise);c.scale(1,sign);
      frames(c,'impact-wisp',3,.5+3*k,0,0,179,179,alpha);c.restore();
    }
  }else if(id===22){
    c.rotate(act.a);
    for(let i=-1;i<=1;i++){
      if(quiet&&i)continue;
      const v=unit((age-.014*(i+1))/(wind+.074));
      const cut=t=>({x:137*t-75,y:i*(81*(1-t)+11)-24*Math.sin(pi*t)});
      const p=cut(v),fade=alpha*unit((1-v)*5);
      wake(c,'night',cut,v,v-.46,27,fade);
      star(c,'rose',p.x,p.y,57,fade,-i*.52);
    }
  }else if(id===24){
    c.rotate(face);c.translate(39,0);
    for(const sign of [-1,1]){
      const v=unit((age-(sign+1)*.016)/(wind+.07));
      c.save();c.rotate(sign*.76);c.translate(-75,0);
      discharge(c,sign>0?'sapphire':'plum',119,v,v*v*v*v,sign+1,age,alpha,true,.78);
      c.restore();
    }
  }else if(id===27){
    c.rotate(face);
    for(const sign of [-1,1])for(let i=0;i<(quiet?1:3);i++){
      const v=unit((age-.021*i)/(wind+.06));
      const q=t=>({x:-54-16*i+128*t*t,y:sign*(26+21*i)*Math.sin(pi*t)});
      const p=q(v),tilt=Math.atan2(q(v+.03).y-p.y,q(v+.03).x-p.x);
      const fade=alpha*unit((1-v)*5);
      if(!quiet)wake(c,'sapphire',q,v,v-.36,16,fade);
      crystal(c,p.x,p.y,tilt,24,5,i+v*5,fade);
      star(c,'ice',p.x,p.y,53,fade,tilt);
    }
  }
}

// Both branches of the split and the reunion follow the collision curve,
// including its rotation when the enemy is above or behind the hero.
function moving(c,f,age,decal,quiet){
  const {path,flight,kind}=f,time=age/flight;
  const point=t=>{const p=path(t);return {x:p.x-f.x,y:p.y-f.y-24}};
  const out=unit((f.duration-age)/(f.duration-flight));
  if(kind==='spark')return liveCross(c,f,point,time,out,quiet);
  if(kind==='needle')return silverNeedle(c,f,point,time,out,quiet);
  if(kind==='leaf')return leaves(c,f,point,time,out,decal,quiet);
  if(kind==='moon')return twinMoons(c,f,point,time,out,quiet);
}

export function drawPairForm(c,f,u,decal,g,quiet){
  if(f.path)return moving(c,f,u*f.duration,decal,quiet);
  switch(f.kind){
    case 'petals':return petals(c,f,u,quiet);
    case 'breaker':return breaker(c,f,u,decal,quiet);
    case 'earth':return earth(c,f,u,decal,quiet);
    case 'claw':return phantom(c,f,u,decal,g,quiet);
    case 'bolt':return thunderStrike(c,f,u,decal,quiet);
    case 'wing':return iceFeather(c,f,u,decal,quiet);
    case 'sleet':return sleet(c,f,u,decal,quiet);
    case 'ice':return sleetImpact(c,f,u,decal,quiet);
    case 'meteor':return meteor(c,f,u,decal,quiet);
    case 'flare':return flare(c,f,u,decal,quiet);
    case 'nova':return needleBreak(c,f,u,quiet);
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
  if(id===24){crossSlash(c,f,u,decal,quiet);return true}
  if(id===27){iceWings(c,f,age,decal,quiet);return true}
  if(id===30&&f.trail){seekingBlade(c,f,age,decal,quiet);return true}
  if(id===31&&f.vortex){sink(c,f,age,quiet);return true}
  if(id===36){ignition(c,f,age,decal,quiet);return true}
  return false;
}
