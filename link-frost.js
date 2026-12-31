import {clamp as unit,ease,glow,lance,star,wake} from './link-strokes.js';
import {frames,burstArt} from './impact-art.js';
import {trail} from './opening-arts.js';

const pi=Math.PI;

// A crystal turns about its long axis. Project the ridge of the prism
// separately from its silhouette, so the two reflecting faces trade light.
export function crystal(c,x,y,a,length,width,spin,alpha){
  if(alpha<.01||length<1)return;
  const s=Math.sin(spin),shine=Math.cos(spin);
  const r=width*(.69+.23*Math.abs(shine)),ridge=s*.85*r;
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=unit(alpha);
  const plane=(y,tone)=>{
    c.fillStyle=tone;
    c.beginPath();c.moveTo(-.21*length,0);c.lineTo(.22*length,y);
    c.lineTo(length,0);c.lineTo(.29*length,ridge);c.closePath();c.fill();
  };
  plane(-r,shine>0?'#e6ffff':'#549bff');
  plane(r,shine>0?'#2864cf':'#acfdff');
  c.fillStyle='#ffffff';c.beginPath();c.moveTo(.06*length,0);
  c.lineTo(.26*length,ridge);c.lineTo(length,0);c.lineTo(.28*length,ridge+r*.17);
  c.closePath();c.fill();c.restore();
}

// Break one spike into pieces with their own launch angle, hang time and
// spin. Height is world-up even on a diagonal cast.
export function chips(c,x,y,angle,t,span,seed,count){
  for(let i=0;i<count;i++){
    const v=unit((t-.036*(i%3))*(1+.17*(i%4)));
    if(v<=0||v>=1)continue;
    const b=seed*2.4+i*2.39996,dir=angle+Math.sin(b)*1.18;
    const r=span*(.32+.59*Math.abs(Math.cos(b*1.61)))*v;
    const lift=span*(.25+.14*(i%3))*4*v*(1-v);
    const dx=x+Math.cos(dir)*r,dy=y+Math.sin(dir)*r*.76-lift;
    const size=span*(.088+.024*(i%4))*(1-.44*v);
    crystal(c,dx,dy,dir+v*(i%2?-4:6),size,size*.21,b+v*7,unit(v*11)*unit((1-v)*4));
  }
}

// Along a wing, every integer rank is one of the five real ice contacts.
// The shoulder lifts and the elbow folds before the next primary unfolds.
export function wingJoint(rank,age,sign){
  const lag=age-.1-.075*rank;
  const span=unit(1+lag/.20),fold=ease((lag-.13)/.44);
  const stroke=Math.sin(unit((lag+.16)/.34)*pi);
  return {x:rank*rank*6+rank*(12*fold-10*stroke),
    y:sign*rank*(46*span+5*stroke-6*fold)};
}
export function iceWings(c,f,age,decal,quiet){
  const t=unit(age/.24),k=ease(t),fade=unit((f.duration-age)/.21);
  c.translate(0,-22);c.rotate(f.dir);
  const shoulder=-f.travel*(1-k);
  if(t<1){
    const p=v=>({x:-f.travel*(1-ease(v)),y:13*Math.sin(pi*v)});
    wake(c,'ice',p,t,t-.53,37,1-t*t);
    star(c,'ice',shoulder,0,132,1-t*t,.72);
  }
  const reach=4*unit((age-.036)/.36);
  for(const sign of [-1,1]){
    const path=v=>{
      const p=wingJoint(v*reach,age,sign);
      p.x+=shoulder*(1-v);
      return p;
    };
    if(reach>.05){
      wake(c,'sapphire',path,1,0,46,fade,14);
      const tip=path(1);
      star(c,'ice',tip.x,tip.y,77,fade*(1-unit((age-.41)/.16)),sign*.74);
    }
    // A second row of narrow primaries peels away from the wing bones.
    if(!quiet)for(let j=0;j<8;j++){
      const rank=(j+.5)*.5,u=unit((age-.075*rank-.04)/.39);
      if(!u||u>=1)continue;
      const p=wingJoint(rank,age,sign),flex=Math.sin(u*pi);
      const a=sign*(2.41-1.38*ease(u*1.37)-.12*rank);
      const d=(49+16*rank)*flex;
      const feather=v=>({x:p.x+v*d*Math.cos(a)+19*v*v,y:p.y+v*d*Math.sin(a)});
      wake(c,'ice',feather,1,0,16,flex*fade,6);
    }
  }
  const shock=unit((age-.24)/.43);
  if(shock>0){
    glow(c,'sapphire',0,0,268,220,fade*.74);
    decal(c,0,0,220,218,'frost-wing',4,2,1+2*shock,fade*(1-shock));
    if(!quiet)frames(c,'bloom-fall',1,5*shock,0,0,178,176,1-shock);
  }
}

export function iceFeather(c,f,u,decal,quiet){
  const {sign,index:j,size:w}=f;
  const lift=ease(u*4),breakAt=.32+.035*j,fracture=unit((u-breakAt)/(1-breakAt));
  const out=unit((1-u)*3),h=w*(.31+.22*lift);
  // Impact fixed at the ground. The long feather has an articulated
  // base and an independently delayed tip, then splinters away.
  c.translate(0,-18);
  const bloom=unit(u*1.45),alpha=unit(1.4-2.3*fracture);
  if(j||sign>0){
    const pulse=4*bloom*(1-bloom);
    decal(c,0,-w*.12*pulse,w*.9,w*(.39+.52*pulse),'glacier',4,0,3*bloom,out*.92);
  }
  const a=f.dir+sign*(2.12-.19*j-1.35*lift+.37*fracture);
  const fan=k=>{
    const r=h*k*lift,theta=a+sign*(1-k)*(.83-u);
    return {x:r*Math.cos(theta),y:r*Math.sin(theta)};
  };
  const tip=fan(1),mid=fan(.44);
  if(alpha>0){
    wake(c,'sapphire',fan,1,0,36,alpha,8);
    const angle=Math.atan2(tip.y-mid.y,tip.x-mid.x);
    crystal(c,mid.x,mid.y,angle,h*.6*lift,11+2*j,sign*(u*8+j),alpha);
    star(c,'ice',tip.x,tip.y,68,alpha*lift,angle);
  }
  if(fracture>0){
    const x=tip.x*(1+.24*fracture),y=tip.y*(1+.24*fracture);
    decal(c,x,y,w*.81,w*.81,'glacier',4,2,1+2*fracture,out);
    if(!quiet)chips(c,tip.x,tip.y,a,fracture,.54*w,j*sign,4);
  }
}

// Four separate curved falls. Fast at the point of entry, all terminate
// at the actual assigned target, even if the target has since moved.
export function sleetPath(index,u){
  const side=index%2?1:-1,k=1-u;
  return {x:side*k*((index<2?93:146)+66*Math.sin(u*pi)),
    y:-23-(1-u*u)*(222+19*(index%3))-24*Math.sin(pi*u)};
}
export function sleet(c,f,u,decal,quiet){
  const j=f.index,path=v=>sleetPath(j,v),p=path(u),prev=path(u-.03);
  const dir=Math.atan2(p.y-prev.y,p.x-prev.x),fade=unit(u*8);
  glow(c,'sapphire',0,-12,103,48,fade*.72);
  wake(c,'sapphire',path,u,u-.49,44,fade);
  for(const side of [-1,1]){
    const ribbon=v=>{
      const q=path(v),phase=v*10+j;
      return {x:q.x+side*(1-v)*39*Math.cos(phase),y:q.y+side*15*Math.sin(phase)};
    };
    wake(c,'ice',ribbon,u,u-.54,13,fade);
  }
  if(!quiet)chips(c,p.x,p.y,dir+pi,u,116,j,5);
  c.save();c.translate(p.x,p.y);c.rotate(dir);
  const roll=Math.cos(2.8*pi*u+j);
  if(!quiet)frames(c,'edge-flow',3,u*5,-76,0,189,132,fade*.82);
  glow(c,'sapphire',-42,0,175,90,fade*.86);
  trail(c,'spiritBlade',.07+.78*u,-49,0,196,105+65*Math.abs(roll),fade);
  lance(c,'ice',4,0,0,101,13+11*Math.abs(roll),fade);
  star(c,'ice',-32*(1-u),0,83,fade,pi*.5,.69);
  c.restore();
}
export function sleetImpact(c,f,u,decal,quiet){
  const j=f.index,w=f.size,fade=unit((1-u)*3.5);
  const a=sleetPath(j,.97),dir=Math.atan2(-23-a.y,-a.x);
  const split=unit((u-.13)*1.64),hold=unit(1-u*3.7);
  if(hold>0){
    c.save();c.translate(0,-23+ease(u*6)*27);c.rotate(dir);
    trail(c,'spiritBlade',.85+.14*u,-49,0,196,135,hold);
    c.restore();
  }
  if(!quiet)chips(c,0,-17,dir-pi,split,117,j,10);
  decal(c,0,0,w,w*.71,'glacier',4,3,u*3,fade);
  const rise=ease(u*5);
  frames(c,'bloom-fall',1,5*u,0,-14-22*rise,w*1.24,w*1.27,fade);
  if(split>0)burstArt(c,'ice',0,-54,w*1.19,split,fade);
  star(c,'ice',0,-19,w*.94,hold,dir,.52);
}
// Use the actual samples including the old trajectory after a retarget.
export function seekingBlade(c,f,age,decal,quiet){
  const samples=f.trail,n=samples.length,head=unit(age/.067);
  if(n>0){
    const path=v=>{
      const q=(1-v)*n,i=Math.floor(q),k=q-i;
      const a=i?samples[i-1]:f,b=samples[i]??a;
      return {x:a.x-f.x+(b.x-a.x)*k,y:a.y-f.y+(b.y-a.y)*k-23};
    };
    wake(c,'ice',path,1,0,23,head,8);
    if(!quiet)for(let j=1;j<n;j+=2){
      const p=path(j/n);
      star(c,'ice',p.x,p.y,35,head*(j/n),j+age*6);
    }
  }
  c.translate(0,-23);c.rotate(f.dir);
  const roll=Math.sin(age*19+f.sequence*2.4);
  if(!quiet)frames(c,'edge-flow',3,(age*15+f.sequence)%6,-48,0,136,96,head*.81,true);
  lance(c,'ice',6,0,0,96,28,head);
  trail(c,'spiritBlade',(age*2.1+f.sequence*.27)%1,-29,0,127,82+48*Math.abs(roll),head);
  star(c,'ice',0,0,51,head,age*5);
}
