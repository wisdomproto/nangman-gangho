import {atlas} from './actors.js';
import {burstArt,frames} from './impact-art.js';
import {hd,hdRow} from './hd-effects.js';
import {drawSpirit,whiteTiger} from './technique-effects.js';

const tau=2*Math.PI,unit=n=>Math.min(1,Math.max(0,n));
const enter=t=>1-(1-unit(t))**3;

// A fixed launch, airborne reach and planted paws. Sampling the height at
// the trail's own time keeps its fur streamers attached on target changes.
function leap(k){
  return 19+71*Math.sin(Math.PI*unit((k-.06)/.94))**1.4;
}
function flutter(k,i){
  return 24+Math.sin(Math.PI*k)*(44+14*Math.sin(2.25*tau*k+i*1.73));
}
function stream(c,f,i,h,tiger){
  const p=f.trail[i];
  if(!p)return;
  const x=p.x-f.x,y=p.y-f.y+h-(tiger?leap(p.phase):flutter(p.phase,f.sequence));
  const len=Math.hypot(x,y);
  if(len<9)return;
  c.save();
  c.rotate(Math.atan2(-y,-x));
  frames(c,tiger?'edge-flow':'qi-currents',tiger?3:1,
    (p.phase*7+f.sequence)%5,-len*.54,0,len+42,tiger?108:46,tiger?.91:.85);
  c.restore();
}

// Flight and the landing both face the target exactly once. The six new
// frontal poses start only after impact, as the roar rises behind the claws.
export function huntFlight(c,f,age,quiet,decal){
  const k=f.flightPose??0,i=f.sequence;
  const tiger=f.id===38;
  const h=tiger?leap(k):flutter(k,i);
  c.save();c.translate(0,-h);
  if(!quiet)stream(c,f,4,h,tiger);
  const fade=unit(age/.046);
  if(!(tiger?atlas['tiger-leap']:atlas['hd-butterfly'])){
    drawSpirit(c,f,age,k,decal,quiet);
    c.restore();return;
  }
  if(tiger){
    const side=f.facing??1;
    if(!quiet){
      const p=f.trail[3];
      if(p){
        c.save();c.translate(p.x-f.x,p.y-f.y+h-leap(p.phase));
        frames(c,'impact-wisp',2,2+p.phase*3,-side*90,-27,215,99,.71);
        c.restore();
      }
      if(k>.45)talons(c,side,unit((k-.45)/.79),4,-16,127,.83);
    }
    const pose=k<.46?Math.floor(k/.092):k<.72?5:k<.89?6:7;
    whiteTiger(c,pose,f.size,side,fade);
  }else{
    const beat=age*(4.45+i*.14)+.26*i;
    const bank=Math.atan2(Math.sin(f.dir),.3+Math.abs(Math.cos(f.dir)));
    c.rotate(.71*Math.cos(f.dir)+.27*bank+.23*Math.sin(beat*tau));
    const span=f.size*(.79+.24*Math.sin(k*Math.PI));
    if(!quiet){
      frames(c,'impact-wisp',1,1.6+1.75*k,0,8,span*1.31,span,fade*.4);
      frames(c,'impact-wisp',2,3.1-2*k,0,2,span*.93,span,fade*.57);
    }
    butterfly(c,decal,span,wing(beat),fade);
  }
  c.restore();
}

function talons(c,side,t,x,y,size,alpha){
  c.save();c.translate(x,y);c.scale(side,1);
  if(!hdRow(c,'talons',0,t*5,0,0,size,size,alpha))
    frames(c,'storm-strokes',0,t*5,0,0,size,size,alpha);
  c.restore();
}
function roar(c,f,age,quiet){
  const side=f.mirror?-1:1;
  if(!f.impact){
    if(age<.225){
      const t=age/.225;
      const alpha=unit((1-t)*1.8);
      frames(c,'impact-wisp',0,1+3*t,0,0,266,97,alpha);
      if(atlas['tiger-leap']){
        c.save();c.translate(-5*side,-20+8*Math.sin(t*Math.PI));
        whiteTiger(c,t<.25?7:t<.53?8:9,f.size,side,alpha);
        c.restore();
      }
      talons(c,-side,t,12*side,-26,208,alpha);
    }
    if(age<.105)return;
    const t=age-.105;
    // Bared teeth on the first hit, open jaw exactly on the .31s shock.
    const pose=t<.205?t/.205*3:3+unit((t-.26)/.32)*2;
    const alpha=unit(t/.086)*unit((f.duration-age)/.16);
    const rise=enter(t/.20),fall=unit((t-.34)/.29);
    const y=-46-47*rise-45*fall;
    const s=217+24*rise+28*fall;
    if(!quiet)frames(c,'impact-wisp',1,1.1+3.6*t/.635,0,y,s*1.42,s*1.18,.59*alpha);
    if(!hd(c,'roar',pose/6,0,y,s,s,alpha)){
      if(atlas['tiger-leap']){
        c.save();c.translate(0,-26);
        whiteTiger(c,Math.min(15,10+Math.floor(pose)),f.size,side,alpha);
        c.restore();
      }
    }
    if(!quiet&&pose>=2.6&&pose<4.1){
      const v=(pose-2.6)/1.5;
      burstArt(c,'ice',10,y+13,91,v,.9);
    }
    return;
  }
  const u=unit(age/f.duration),radius=enter(u*1.23);
  const alpha=unit((1-u)*2.7);
  // The second hit expands from the pinned enemy, leaving the centre clear.
  if(!hd(c,'spark',.11+.88*u,0,-21,f.size*1.15,f.size*.88,alpha))
    burstArt(c,'ice',0,-22,f.size,u);
  for(const sign of [-1,1]){
    const d=sign*radius*f.size*.39;
    talons(c,sign,u,d,-15-43*u,156,alpha);
    if(quiet)continue;
    frames(c,'impact-wisp',0,1+4*u,d*.83,13-5*radius,133,74,alpha*.85);
    const angle=.44+u*.7;
    c.save();c.translate(d,-22-23*u);c.scale(sign,1);c.rotate(-angle);
    frames(c,'impact-wisp',0,1+4*u,8,0,124,94,alpha*.76);
    c.restore();
  }
}

const wing=beat=>1-Math.cos(tau*beat);
function butterfly(c,decal,size,pose,alpha){
  if(!hd(c,'butterfly',pose/6,0,size*.11,size,size,alpha))
    decal(c,0,0,size,size,'spirit-motion',4,2,Math.min(3,1.5*pose),alpha*unit(5-pose));
}
function poison(c,f,u,quiet,decal){
  const {size,stacks}=f;
  if(f.venom){
    if(f.follow.hp<=0)return;
    // Each living victim owns one chrysalis. Its wings fold in to signal
    // the impending detonation, even if several swarms overlap.
    c.translate(0,-38);
    const close=unit((u-.57)/.43),a=unit(u*6);
    if(!quiet){
      const n=Math.min(3,stacks);
      for(let j=0;j<n;j++){
        const angle=tau*(u+j/n),r=36*(1-close);
        frames(c,'impact-wisp',j%2?2:1,2+2*u,Math.cos(angle)*r,Math.sin(angle)*r*.66,36,39,a);
      }
    }
    butterfly(c,decal,43+5*stacks,wing(2.3*u)*(1-close),a);
    return;
  }
  if(f.hatch){
    const pop=unit(u/.24),bloom=unit((u-.21)/.65);
    c.translate(0,-37-45*u*u);
    const a=unit((1-u)*3);
    burstArt(c,'violet',0,0,size*1.1,u,.42);
    if(!quiet)hdRow(c,'splinters',1,5*u,0,0,size*1.41,size*1.06,.56*a);
    const frame=u<.24?3*enter(pop):3+2*unit((u-.31)/.54);
    butterfly(c,decal,size*(.64+.42*pop+.5*bloom),frame,a);
    burstArt(c,'jade',0,0,size*.62,u*.97,.85);
    if(!quiet&&u>.21){
      const n=stacks>3?4:2;
      for(let j=0;j<n;j++){
        const angle=tau*(j/n)+f.dir+.63*u,r=size*enter(bloom)*.66;
        c.save();c.translate(r*Math.cos(angle),r*.46*Math.sin(angle)-29*bloom);
        c.rotate(Math.sin(angle)*.8);
        butterfly(c,decal,38+8*(j%2),wing(2*u+j*.19),a*unit(bloom*6));
        c.restore();
      }
    }
    return;
  }
  // Deposits, below the targets. Save the bright core for the later hatch.
  c.save();c.translate(0,-7);c.rotate(.25*Math.sin(f.sequence*2.4));
  const a=unit((1-u)*2)*unit(9*u);
  frames(c,'qi-currents',1,1+4*u,0,0,size,size*.58,a*.65);
  if(!quiet)frames(c,'impact-wisp',2,2+3*u,0,1,size*.92,size*.54,a*.74);
  c.restore();
}
export function huntImpact(c,f,age,u,quiet,decal){
  if(f.id===38)roar(c,f,age,quiet);
  else poison(c,f,u,quiet,decal);
}
