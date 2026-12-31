import {clamp as unit,ease,tau,glow,lance,star,wake,spray} from './link-strokes.js';
import {burstArt,frames} from './impact-art.js';
import {trail} from './opening-arts.js';

const pi=Math.PI;

// Leave material behind the stroke. Airborne fragments have their own
// lift, drag and bank, even after the head of the attack has stopped.
function flake(c,x,y,theta,phase,w,alpha,flower){
  if(alpha<.01)return;
  const r=Math.sin(phase),back=Math.cos(phase)<0;
  c.save();c.translate(x,y);c.rotate(theta);
  c.scale(w,w*(.14+Math.abs(r)*.66));
  c.globalAlpha*=unit(alpha);
  const upper=flower?(back?'#ff8cae':'#fff3ed'):(back?'#a3eba1':'#f5ff99');
  const lower=flower?(back?'#dd1259':'#ff5477'):(back?'#017978':'#23ba68');
  c.fillStyle=flower?'#a50648':'#035d43';
  c.beginPath();c.moveTo(-.59,0);
  c.bezierCurveTo(-.1,-.47,.42,-.54,.57,-.19);
  if(flower)c.quadraticCurveTo(.62,-.04,.4,.04);
  c.quadraticCurveTo(.05,.67,-.59,0);c.fill();
  c.fillStyle=upper;c.beginPath();c.moveTo(-.47,-.01);
  c.bezierCurveTo(-.22,-.38,.35,-.45,.49,-.17);
  c.quadraticCurveTo(.07,r*.15,-.47,-.01);c.fill();
  c.fillStyle=lower;c.beginPath();c.moveTo(-.43,.024);
  c.quadraticCurveTo(.23,.46,flower?.44:.54,-.12);
  c.quadraticCurveTo(.17,.1*r,-.43,.024);c.fill();
  c.restore();
}

export function launchLeaves(c,face,k,after,alpha,quiet){
  c.rotate(face);
  const cut=unit((k-.27)*1.12+after*3.8);
  for(let i=0;i<(quiet?1:3);i++){
    const sweep=h=>{
      const a=-1.53+h*3.27+i*.18,d=71+18*i+27*Math.sin(pi*h);
      return {x:d*Math.cos(a),y:.83*d*Math.sin(a)};
    };
    const head=unit(cut*1.27-i*.09),p=sweep(head);
    const power=alpha*unit((.148-after)*9);
    wake(c,i?'jade':'amber',sweep,head,head-.57,36-i*6,power);
    star(c,'jade',p.x,p.y,58,power,head*3);
  }
  if(!quiet)trail(c,'leaves',cut*.72,32,0,212,226,alpha);
}
export function leaves(c,f,point,time,out,decal,quiet){
  const j=f.index,u=unit(time),p=point(u);
  const prev=point(unit(u-.01)),dir=u?Math.atan2(p.y-prev.y,p.x-prev.x):f.dir;
  const fade=unit((1.09-time)*9)*unit(time*9),tone=j?'jade':'amber';
  const ribbon=t=>{
    const a=point(t);
    const d=Math.sin(11*t+j*2)*Math.sin(pi*t)*19;
    return {x:a.x-Math.sin(f.dir)*d,y:a.y+Math.cos(f.dir)*d};
  };
  wake(c,tone,point,u,time-.55,24,out);
  if(!quiet){
    // Detach two painted flurries along the flight rather than carrying
    // a cluster on the leading edge for the entire cast.
    for(const h of [.17,.57]){
      const v=unit((time-h)*1.27);
      if(v<=0||v>=1)continue;
      const b=point(h);
      trail(c,'leaves',v,b.x+Math.cos(dir)*v*73,b.y+Math.sin(dir)*v*73-21*v,186,149,out*.91);
    }
  }
  if(!quiet)wake(c,'jade',ribbon,u,time-.38,16,out);
  const total=quiet?4:10;
  for(let i=0;i<total;i++){
    const e=(i+.61)/total,seed=i*2.395+j*5,t=(time-e)*1.55;
    if(t<=0||t>=1)continue;
    const b=point(e),s=seed+(i%2?4:-5)*t;
    const toss=23+21*Math.abs(Math.cos(seed));
    const x=b.x+Math.cos(f.dir)*52*ease(t)+toss*Math.sin(seed)*t+8*Math.cos(s);
    const y=b.y+Math.sin(f.dir)*58*ease(t)-toss*4*t*(1-t)+47*t*t;
    const light=unit(t*12)*unit((1-t)*3)*out;
    flake(c,x,y,dir+s*.58,s*1.63,14+7*Math.sin(seed),light,false);
    if(i%3===0)star(c,'amber',x,y,29,light,s);
  }
  if(fade>0){
    c.save();c.translate(p.x,p.y);c.rotate(dir);
    const bank=Math.sin(u*9+2*j),h=72+28*bank;
    glow(c,'jade',-12,0,145,93,fade*.47);
    c.rotate(.28*bank);
    frames(c,'edge-flow',0,.52+3.61*u,-38,0,161,h,fade);
    if(!quiet)trail(c,'arc',.12+.71*u,-42,0,157,114,fade*.84);
    decal(c,-18,0,93,h,'whirlwind',4,2,u*3,fade*.91);
    lance(c,tone,0,0,0,81,26,fade);
    star(c,tone,0,0,74,fade,.47+bank*.28);
    c.restore();
  }
  if(time>.82){
    const v=unit((time-.82)*1.34),end=point(1),reach=j?90:120;
    c.save();c.translate(end.x,end.y);c.rotate(dir+j*.45);
    frames(c,'impact-wisp',2,v*5,-12,0,133,119,out*.57);
    if(!quiet){
      trail(c,'leaves',v,-45,0,251,218,out);
      spray(c,tone,0,0,reach,v,6,j);
    }
    c.restore();
  }
}

// Punch, flower contact and scattering use separate clocks. Each punch
// touches the mark at 48 ms (also for the longer third follow-through).
export function blossomPunch(c,f,u,decal,quiet){
  const j=f.sequence,side=[-1,1,0][j],age=f.duration*u;
  const k=unit(age/.048),follow=unit((age-.048)/(f.duration-.048));
  const len=f.length||86,fade=1-follow*follow;
  c.translate(0,-27);c.rotate(f.dir);
  const sweep=t=>({x:(t*t-1)*len,y:Math.sin(pi*t)*side*27});
  const p=sweep(k);
  wake(c,j===2?'rose':'plum',sweep,k,follow,49,fade);
  if(!quiet){
    const speed=unit(age/.119);
    c.save();c.scale(1,side||1);
    trail(c,'petals',speed,-len*.49,0,len*1.79,176,fade);
    c.restore();
  }
  c.translate(p.x,p.y);c.rotate(-side*.32*k);
  frames(c,'hand-forms',0,k*2.1+follow*2.9,-f.size*.16-24*follow,0,f.size*1.16,f.size,fade);
  if(k>=1){
    star(c,'amber',0,0,f.size*.81,1-follow,-side*.42,.56);
    if(j===2)decal(c,0,0,231,156,'forces',4,1,3*follow,fade*.93);
  }
}

export function petals(c,f,u,quiet){
  const last=f.index===2,w=f.size,fade=unit((1-u)*3.3);
  c.translate(0,-24);
  glow(c,'rose',0,0,w*1.52,w*1.42,fade);
  if(last){
    for(let j=0;j<5;j++){
      const v=unit((u-.046*j)*1.29),radius=w*(.52+.09*Math.cos(j*4.23));
      if(!v||v===1)continue;
      const angle=f.dir+tau*j/5;
      const petal=t=>{
        const a=angle-.71*(1-t)+.14*Math.sin(pi*t),d=radius*(1-(1-t)**3);
        return {x:d*Math.cos(a),y:d*Math.sin(a)-17*t*t};
      };
      const tip=petal(v),shine=unit(v*9)*unit((1-v)*3);
      wake(c,'rose',petal,v,v-.43,34,shine);
      c.save();c.translate(tip.x,tip.y);c.rotate(angle-.5+.64*v);
      frames(c,'bloom-fall',3,5*v,0,0,114,98,shine);
      star(c,'amber',0,0,59,shine,angle);
      c.restore();
    }
    if(!quiet)trail(c,'petals',u,0,0,381,372,fade);
  }
  frames(c,'bloom-fall',3,5*unit(u*1.29),0,0,w*1.48,w*1.35,fade);
  burstArt(c,'plum',0,0,w,unit(u*1.4),fade);
  star(c,'amber',0,0,w*.79,unit((.42-u)*4),f.dir,.67);
  for(let j=0;j<(quiet?4:last?23:9);j++){
    const v=unit((u-.051*(j%4))*1.2);
    if(!v||v===1)continue;
    const a=f.dir+j*2.39996,r=w*(.33+.14*(j%5))*ease(v*.84);
    const s=j+v*(j%2?6:-6);
    const x=r*Math.cos(a)+Math.sin(s)*14*v;
    const y=r*Math.sin(a)*.87-55*4*v*(1-v)+31*v*v;
    flake(c,x,y,a+s*.52,s*1.55,13+j%6,fade*unit(v*9),true);
  }
}

// The trailing horns are sampled back along the actual split trajectory.
// The cutting edge remains at the live front while the tips fold back,
// then overtake one another when the two crescents meet.
export function moonPoint(point,index,u,dir,s){
  const span=Math.sin(pi*u);
  const past=point(unit(u-s*s*(.14+.086*span)));
  const width=(46+34*span)*s*(1+.25*s*index*Math.cos(u*tau));
  return {x:past.x-Math.sin(dir)*width,y:past.y+Math.cos(dir)*width};
}
export function twinMoons(c,f,point,time,out,quiet){
  const side=f.index,u=unit(time),p=point(u),q=point(unit(u-.01));
  const a=u?Math.atan2(p.y-q.y,p.x-q.x):f.dir;
  const tone=side>0?'sapphire':'amber',light=side>0?'ice':'amber';
  const energy=unit(time*8)*unit((1.11-time)*8);
  const edge=t=>moonPoint(point,side,u,a,(t*2-1)*side);
  if(!quiet)wake(c,light,point,u,time-.35,9,out*.69);
  if(energy>0){
    c.save();c.translate(p.x,p.y);c.rotate(a);
    glow(c,tone,-23,0,129,176,energy*.74);
    const chord=111+76*Math.sin(pi*u);
    c.save();c.scale(1,side);
    c.rotate(.44-u*.72);
    if(side>0)frames(c,'edge-flow',0,.6+3.94*u,-chord*.38,0,chord*1.14,chord,energy);
    else frames(c,'impact-wisp',3,.36+3.87*u,-chord*.32,0,chord*1.08,chord,energy);
    c.restore();
    if(!quiet)trail(c,'moon',u,-24,0,117,134+44*Math.sin(pi*u),energy*.68);
    c.restore();
    wake(c,tone,edge,1,0,24,energy,19);
    wake(c,light,t=>edge(1-t),1,0,16,energy,19);
    const v=(time*1.92+(side>0?.52:0))%1,s=edge(v);
    star(c,light,s.x,s.y,72,energy*Math.sin(pi*v),a+.32);
    star(c,light,p.x,p.y,82,energy,a+.48,.61);
    if(!quiet)for(const sign of [-1,1]){
      const tip=edge(sign>0?1:0);
      for(let i=0;i<4;i++){
        const t=time-.053*i-.014;
        if(t<=0||t>=1)continue;
        const q=moonPoint(point,side,t,a,sign),v=unit(t*8)*energy;
        const phase=u*15+i*1.4,drift=(7+i*4)*Math.sin(phase);
        star(c,light,q.x,q.y+drift,35-i*4,v,a+phase);
      }
      star(c,light,tip.x,tip.y,46,energy,a+u);
    }
  }
  if(time>.78){
    const end=point(1),v=unit((time-.78)*1.29);
    const sweep=t=>{
      const r=113-20*Math.sin(pi*t),theta=a+side*(t-.5)*2.86;
      return {x:end.x+r*Math.cos(theta)-93*Math.cos(a),y:end.y+r*Math.sin(theta)-93*Math.sin(a)};
    };
    const k=ease(v*.93);
    wake(c,light,sweep,k,v*v,27,out,16);
    if(side===1&&time>=1){
      const t=unit((time-1)*1.83);
      star(c,'ice',end.x,end.y,231*(1-t*t),1-t,a+.25,.51);
      if(!quiet)spray(c,'amber',end.x,end.y,127,t,14,a);
      burstArt(c,'slash',end.x,end.y,203,t,out);
    }
  }
}
