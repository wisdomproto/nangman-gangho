import {clamp as unit,ease,glow,lance,star,wake,spray,tau} from './link-strokes.js';
import {frames,burstArt} from './impact-art.js';

const pi=Math.PI;

// Dust, clinker and cinders leave the same fracture at different speeds.
// Debris falls back through a rising jet rather than moving with the plume.
function scatterRocks(c,decal,u,side,reach,index){
  for(let i=0;i<3;i++){
    const k=unit((u-.046*i)*(1+.12*i));
    if(!k||k>=1)continue;
    const spin=index*2.41+3.93*i,dx=(side*.55+Math.cos(spin)*.63)*reach;
    const up=(.39+.35*Math.abs(Math.sin(spin)))*reach;
    const x=dx*k,y=reach*.17*Math.sin(spin)*k-4*up*k*(1-k);
    const r=reach*(.24+.13*i),alpha=unit(k*14)*unit((1-k)*3.7);
    c.save();c.translate(x,y);c.rotate(spin+k*(i-1)*3.14);
    decal(c,0,0,r,r,'fissure',4,2,k*3,alpha);
    c.restore();
    if(k<.52)lance(c,'amber',x,y,Math.atan2(up*(8*k-4),dx),r*.64,12,alpha);
  }
}

export function chargeFist(c,face,k,after,alpha,quiet){
  const drive=ease(after/.12),load=1-k;
  c.rotate(face);
  for(const side of [-1,1]){
    const hook=v=>({x:-43+80*v+43*drive,y:side*(71*(1-v)+17*Math.sin(pi*v))});
    if(!quiet)wake(c,'lava',hook,k,k-.67,33,alpha*(1-drive));
    const p=hook(k);
    star(c,'amber',p.x,p.y,68,alpha*(1-drive),side*k);
  }
  const slam=unit((after+.085)/.232);
  c.translate(72*drive-16*load,-51*Math.sin(pi*slam));
  c.rotate(-1.05+slam*1.11);
  frames(c,'hand-forms',1,5*slam,0,0,149,144,alpha);
}

export function breaker(c,f,u,decal,quiet){
  const a=unit(1-u*1.4);
  c.save();c.rotate(f.dir);
  decal(c,0,0,222,139,'fissure',4,0,3*ease(u),a);
  lance(c,'lava',41,0,0,131,60,a);
  c.restore();
  burstArt(c,'gold',0,-12,174,u,a);
  if(!quiet)scatterRocks(c,decal,u,Math.cos(f.dir),85,2);
}
export function earth(c,f,u,decal,quiet){
  const j=f.index,last=j===5,side=Math.cos(f.dir);
  const pressure=unit(1-u*1.48);
  c.save();c.rotate(f.dir);
  // Link each patch of ground to the one that just broke open.
  decal(c,-27,0,146+17*j,68,'fissure',4,3,u*3,unit((1-u)*4));
  lance(c,'amber',-46+107*ease(u*5),0,0,143,29,pressure);
  c.restore();
  const h=(72+j*23)*(j%2?1.12:.89),k=unit((u-j*.005)*1.26);
  const width=104+j*15,up=ease(4*k),peel=Math.sin(pi*k),out=unit((1-k)*3.6);
  const slip=h*(side*.37+.14*Math.sin(3.8*j));
  glow(c,'lava',slip*k,-h*.33*peel,width,h,out*.72);
  // Ground, crest and cap have distinct anchors. The leading bank
  // collapses while the trailing bank is still venting.
  c.save();c.rotate(.23*side);c.scale(j%2?-1:1,1);
  decal(c,0,-h*up*.27,width,h*up,'fissure',4,1,3*k,out);
  c.restore();
  if(!quiet)scatterRocks(c,decal,u,side,h*.72,j);
  if(last){
    const punch=unit((u-.032)/.74);
    const p=v=>({x:slip*v*.68,y:-8-h*.69*Math.sin(pi*v*.78)});
    const hand=p(punch);
    wake(c,'amber',p,punch,punch-.44,47,unit((1-punch)*4));
    c.save();c.translate(hand.x,hand.y);c.rotate(-pi*.5+side*(.17+.37*punch));
    frames(c,'hand-forms',1,5*punch,0,0,width*1.31,width*1.18,out);
    c.restore();
    burstArt(c,'fire',slip*k,-h*.43*peel,width*1.38,u);
    if(!quiet)spray(c,'amber',0,-44,166,u,13,f.dir);
  }
}

// Seven independent entry bearings. The last core plunges nearly vertically.
const entries=[-174,122,-97,163,-115,149,-57];
export function firePath(index,t){
  const dx=entries[index],dy=index===6?292:206+16*(index%3);
  return {x:dx*(1-t)*(.78+.22*t)+Math.sin(t*pi)*35*Math.cos(index*2.4),
    y:-dy*(1-.17*t-.83*t*t)-13};
}
export function meteor(c,f,u,decal,quiet){
  const j=f.index,path=t=>firePath(j,t),p=path(u),q=path(u-.04);
  const angle=Math.atan2(p.y-q.y,p.x-q.x),alpha=unit(u*6),r=f.last?65:35;
  // Small hot fragments are shed from earlier points along the curve.
  wake(c,'lava',path,u,u-.72,r*1.32,alpha,13);
  for(const side of [-1,1]){
    const curl=v=>{
      const o=path(v),s=side*r*(u-v);
      return {x:o.x+s*(1.31+.8*Math.sin(v*11+j)),y:o.y+s*.55};
    };
    wake(c,'amber',curl,u,u-.49,r*.42,alpha*.94,8);
  }
  if(!quiet)for(let i=0;i<7;i++){
    const k=(i*.618+u*1.8)%1,t=u-.46*k;
    if(t<=0)continue;
    const b=i*2.4+j,o=path(t),x=o.x+Math.cos(b)*r*k*1.63,y=o.y+Math.sin(b)*r*k;
    const burn=alpha*Math.sin(pi*k)*unit(t*8);
    if(i%2)lance(c,'amber',x,y,angle+.34*Math.sin(b),35,10,burn);
    else star(c,'lava',x,y,r*.83,burn,b);
  }
  glow(c,'lava',p.x,p.y,r*3.27,r*2.42,alpha);
  // Register the hot end of the diagonal meteor cel to the trajectory.
  c.save();c.translate(p.x,p.y);c.rotate(angle);
  const w=f.size*(.71+.27*u);
  c.save();c.rotate(-.75*pi);
  frames(c,'bloom-fall',2,5*u,w*.23,-w*.23,w,w,alpha);
  c.restore();
  for(let i=0;i<3;i++){
    const a=i*tau/3+u*4.7+j;
    const d=r*(1-u*.65);
    const radius=r*(.67+.24*Math.cos(a));
    decal(c,Math.sin(a)*d*.54,Math.cos(a)*d*.74,radius,radius,'nine-suns',4,0,3*u,alpha*.88);
  }
  star(c,'amber',r*.19,0,r*1.44,alpha,u*2,.7);
  c.restore();
}

export function flare(c,f,u,decal,quiet){
  const w=f.size,out=unit((1-u)*3.1),side=entries[f.index]>0?-1:1;
  const jet=ease(3.3*u),lift=4*u*(1-u);
  c.save();c.scale(1,.58);
  decal(c,0,0,w*1.19,w,'solar-burst',4,0,15*u,out);
  c.restore();
  const x=w*.13*u*side,y=-w*.21*lift;
  burstArt(c,'fire',x,y,w*.93,u,out);
  if(!quiet)scatterRocks(c,decal,u,side,w*.51,f.index);
  if(f.last){
    for(const s of [-1,0,1]){
      const k=unit((u-.083*Math.abs(s))*1.3);
      const h=w*(s?.66:1.13)*ease(k*4);
      c.save();c.rotate(s*.56);
      decal(c,0,-.38*h,h*.71,h,'fissure',4,1,k*3,unit((1-k)*3));
      c.restore();
    }
    if(!quiet)spray(c,'amber',0,-33,226,u,16,f.dir);
  }
  star(c,'amber',x,-w*.15*jet,w,unit((.53-u)*3),.14*side,.22);
}

// Fill the constellation in order. As a star ignites its light runs to
// the next point. Fade spent stars instead of leaving a diagram over play.
export function ignition(c,f,age,decal,quiet){
  if(!f.stars){
    const k=age/.093,start=unit(k),v=unit((age-.093)/.18);
    c.translate(0,-18);
    if(k<1)for(let i=0;i<3;i++){
      const a=f.turn+i*tau/3+k*.84,d=(1-start)*63;
      star(c,'amber',d*Math.cos(a),d*Math.sin(a),55,1-k*k,a);
    }
    if(v>0)burstArt(c,'gold',0,0,139,v,.84);
    return;
  }
  const {stars,period}=f;
  for(let j=0;j<stars.length;j++){
    const p=stars[j],prev=stars[j-1];
    const elapsed=age-period*j;
    const fade=unit((elapsed+period)/period)*unit((.33-elapsed)*7);
    if(!fade)continue;
    if(j){
      const x=p.x-prev.x,y=p.y-prev.y,v=unit(1+elapsed/period);
      lance(c,'amber',prev.x+x*v,prev.y+y*v,Math.atan2(y,x),v*Math.hypot(x,y),22,fade);
    }
    const heat=unit(elapsed/.31);
    star(c,'amber',p.x,p.y,71+44*Math.sin(pi*heat),fade,age*.82+j,.79);
    if(!quiet)glow(c,'lava',p.x,p.y,87,59,fade);
  }
}
