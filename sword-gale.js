import {bladeSpeed} from './links.js';
import {clamp,ease,tau,glow,star,lance,spray,wake} from './link-strokes.js';
import {burstArt,frames} from './impact-art.js';
import {trail} from './opening-arts.js';

// z is altitude. The foot stays on the hit point. Wind shear bends the top
// behind the foot, while a shorter travelling curl passes up the waist.
export function galePoint(z,a,clock,dir,band=1){
  const bend=clock*8.25-z*5.9,lean=z*z;
  const radius=(20+49*z+59*lean)*band*(1+.083*Math.sin(2*a-z*3+clock*3.1));
  const depth=Math.sin(a);
  return {
    x:radius*Math.cos(a)+z*26*Math.sin(bend)-lean*49*Math.cos(dir),
    y:-z*230+radius*depth*.326+z*14*Math.cos(bend*.82)-lean*28*Math.sin(dir),
    depth
  };
}

// A passing crest is made of a long, fine edge and a painted stream of
// vapour. New arcs grow from the ground, overtake the ones above and shed
// their tips. Project the brush into the tangent plane of each arc.
function current(c,clock,dir,j,front,alpha,quiet,sheet){
  const speed=1.07+.112*(j%4),birth=(clock*speed+j*.618034)%1;
  const head=1.38*birth,length=.31+.14*(j%3),offset=j*2.4+clock*(7.4+j%4);
  const pitch=4.7+.52*(j%3),band=.89+.077*(j%4);
  const point=u=>galePoint(clamp(head-length*(1-u)),offset+u*pitch,clock,dir,band);
  // Split on the depth plane; the swords and monsters can pass through.
  const from=Math.max(0,1-head/length),to=Math.min(1,1+(1-head)/length);
  if(from>=to)return;
  const n=Math.floor((offset+from*pitch)/Math.PI);
  for(let i=n;i<=n+2;i++){
    if(!!(i%2)!==front)continue;
    const l=Math.max(from,(i*Math.PI-offset)/pitch),h=Math.min(to,((i+1)*Math.PI-offset)/pitch);
    if(h-l<.01)continue;
    const mid=(h+l)/2,p=point(mid),power=alpha*(front?1:.7)*clamp(birth*8)*clamp((1-birth)*4.3);
    const shine=power*(.54+.46*Math.abs(p.depth));
    if(j%2){
      wake(c,j%4===1?'ice':'jade',point,h,l,6+5*head,shine,quiet?6:10);
      continue;
    }
    const tile=sheet.width/4,th=sheet.height/4;
    // Wind texture runs across the silhouette, bulges along the outer
    // bank, and contracts to a hairline at each end of the same arc.
    const slices=Math.ceil((h-l)*(quiet?10:18)),step=(h-l)/slices;
    const cel=Math.floor(clock*speed+j*.618034+j)%4;
    let a=point(l);
    for(let k=0;k<slices;k++){
      const u=l+k*step,b=point(u+step);
      const thickness=Math.sin(Math.PI*(u+.5*step));
      const width=(82+116*head)*(.28+.72*thickness);
      const sx=tile*(cel+.032+.936*u);
      c.save();c.globalAlpha*=shine*thickness;
      c.transform(b.x-a.x,b.y-a.y,0,width,a.x,a.y);
      c.drawImage(sheet,sx,0,tile*.936*step,th,-.023,-.5,1.046,1);
      c.restore();a=b;
    }
  }
}

export function drawSwordGale(c,f,t,front,quiet,decal,sheet){
  const age=t-f.at,release=age-.087-4*f.period,exit=clamp(release/.27);
  const clock=age,alpha=clamp(age/.085)*(1-exit*exit);
  const pulse=(1+Math.cos(tau*(age-.087)/f.period))*.5;
  c.save();c.translate(f.x,f.y-4);
  if(!front){
    glow(c,'jade',0,-14,208,91,alpha);
    // Skimming dust stays low while the broken wisps rise into the core.
    for(let j=0;j<4;j++){
      const k=(j*.25+clock*2.5)%1;
      const a=j*1.57-clock*5,span=91+122*k+29*pulse;
      c.save();c.translate(Math.cos(a)*32,Math.sin(a)*9-16*k);
      c.scale(j%2?1:-1,.3);
      frames(c,'edge-flow',0,5*k,0,0,span,span,alpha*Math.sin(k*Math.PI));
      c.restore();
    }
  }
  if(front&&release>=0){
    burstArt(c,'jade',0,-28,276,exit);
    if(!quiet)spray(c,'jade',0,-53,167,exit,13,f.dir,.53);
  }
  // Unwind from below. Fade the last high tip separately from the foot.
  c.translate(0,-125*exit);
  c.scale(.47+.53*ease(age/.27)+exit*.56,.14+.86*ease(age/.35));
  if(!front)for(let j=0;j<(quiet?4:7);j++){
    const z=(clock*(1.08+.06*j)+j*.38)%1,a=clock*9.2+j*2.4;
    const p=galePoint(z,a,clock,f.dir,.41);
    if(j%2===0)glow(c,'jade',p.x,p.y,116+z*94,138,.86*alpha*Math.sin(z*Math.PI));
    c.save();c.translate(p.x,p.y);c.rotate(-.35+.46*Math.sin(a));c.scale(j%2?1:-1,1);
    decal(c,0,0,97+z*165,114+91*z,'whirlwind',4,3,3*z,.58*alpha*Math.sin(z*Math.PI));
    c.restore();
  }
  const count=quiet?7:14;
  for(let i=0;i<count;i++)current(c,clock,f.dir,i,front,alpha,quiet,sheet);
  for(let i=0;i<(quiet?6:18);i++){
    const z=(i*.618+clock*(.9+.12*(i%5)))%1;
    const a=i*2.4+clock*(10+.74*(i%5));
    const p=galePoint(z,a,clock,f.dir,1.06+.14*(i%3)+exit);
    if((p.depth>0)!==front)continue;
    const opacity=alpha*clamp(z*8)*clamp((1-z)*6)*(front?1:.75);
    const w=(front?32:21)+4*Math.sin(i*1.8);
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(.31*Math.cos(a)-.28,-p.depth));
    if(i%3===0)lance(c,'ice',0,0,0,w*2.1,w*.46,opacity);
    else decal(c,0,0,w,w,'whirlwind',4,2,1.5+1.48*Math.sin(17*clock+i),opacity);
    c.restore();
  }
  // Each additional slicing hit is announced by one bright, short edge
  // travelling through the vortex on the same half-period as bladeWind.
  const hitPhase=(age-.087)/f.period;
  if(!quiet&&hitPhase>=0&&hitPhase<4){
    const i=Math.floor(hitPhase),k=hitPhase-i;
    const path=u=>galePoint(.12+.59*u,i*2.47+u*5.35,clock,f.dir,1.22);
    const tip=path(k);
    if((tip.depth>0)===front){
      const power=Math.sin(Math.PI*k);
      wake(c,'amber',path,k,k-.39,23,power,11);
      star(c,'amber',tip.x,tip.y,86*power,power,clock*6);
    }
  }
  c.restore();
}

// Each blade climbs the outside jet, then dives through the eye. Sample
// the same orbit for its trail, its position at release and its exit velocity.
export function bladePose(j,age,period,dir){
  const k=clamp(age/.3),phase=(age-.087)/period;
  const crest=Math.max(0,-Math.cos(phase*tau))**3;
  const sweep=age*(5.13+(j%3)*.45)+j*2.4;
  const height=(.51+.405*Math.sin(sweep))*k;
  const band=1.07+.23*Math.cos(sweep)+.12*crest;
  const a=j*tau/8+age*(7.8+.47*(j%3))+.35*Math.sin(sweep);
  const p=galePoint(height,a,age,dir,band);
  const entry=1-ease(k);
  // The projected velocity crosses zero at the sides of the funnel.
  // Orient the blade by its 3D tangent, including pitch, even there.
  const angle=Math.atan2(.63*Math.cos(a)-.16*Math.cos(sweep),-p.depth);
  return {x:p.x+entry*53*Math.cos(a),y:p.y-4-entry*(59-24*p.depth),depth:p.depth,angle,
    width:(80+18*p.depth+18*crest+height*18)*(.8+.2*Math.abs(p.depth))};
}
export function releasedBlade(j,age,period,dir,radius,u,aim=null){
  const p=bladePose(j,age,period,dir);
  if(u<=0)return p;
  const before=bladePose(j,age-.025,period,dir);
  const radial=j*tau/8+age*7.8+1.94+.27*Math.sin(dir);
  const k=clamp(u*bladeSpeed(j)),v=1-k;
  const x=aim?.x??radius*Math.cos(radial),y=aim?.y??radius*Math.sin(radial);
  // Leave the funnel in eight distinct directions before turning towards
  // the marked bodies. Even a single boss sees a fan close in around them.
  const bow=aim?radius*.69*Math.sin(Math.PI*k)**2:0;
  const bendX=bow*Math.cos(radial),bendY=bow*Math.sin(radial);
  const a=aim?Math.atan2(y-p.y-radius*Math.sin(radial),x-p.x-radius*Math.cos(radial)):radial;
  return {x:p.x*v**3+3*k*v*v*(p.x+4*(p.x-before.x))+k*k*(3*v*.73+k)*x+bendX,
    y:p.y*v**3+3*k*v*v*(p.y+4*(p.y-before.y))+k*k*(3*v*.73+k)*y+bendY,
    width:p.width+(105-p.width)*k,depth:p.depth,
    angle:p.angle+Math.atan2(Math.sin(a-p.angle),Math.cos(a-p.angle))*k*k*(3-2*k)};
}
function sword(c,p,clock,fade,decal,quiet){
  const w=p.width;
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  lance(c,'amber',w*.43,0,0,w*1.18,w*.34,fade);
  if(!quiet)decal(c,-w*.39,0,w*1.38,w*.43,'sword-fire',4,1,1.5+1.45*Math.sin(clock*15),fade*.74);
  trail(c,'windSword',clock*2.5%1,0,0,w*1.25,w*1.5,fade);
  star(c,'amber',w*.47,0,w*.41,fade,.3+clock);
  c.restore();
}
export function windBlades(c,f,t,front,decal,quiet){
  const age=t-f.at,fade=clamp(age*8);
  c.save();c.translate(f.x,f.y);
  for(let j=0;j<8;j++){
    const path=k=>bladePose(j,Math.max(0,age-.112*(1-k)),f.period,f.dir);
    const p=path(1);
    if((p.depth>0)!==front)continue;
    const alpha=fade*(.86+.14*p.depth);
    if(!quiet)wake(c,'amber',path,.92,0,13,alpha*.95,7);
    sword(c,p,age+j*.22,alpha,decal,quiet);
  }
  c.restore();
}
export function releaseBlades(c,f,u,decal,quiet){
  const fade=clamp((1-u)*2.5);
  for(let j=0;j<8;j++){
    const intensity=f.aims?.[j]?clamp((1-u*bladeSpeed(j))*5+1):fade;
    if(!intensity)continue;
    const path=k=>k<0?bladePose(j,f.age+k*f.duration,f.period,f.dir):
      releasedBlade(j,f.age,f.period,f.dir,f.radius,k,f.aims?.[j]);
    const p=path(u);
    if(!quiet)wake(c,'amber',k=>path(u-(1-k)*.32),1,0,14,intensity,9);
    sword(c,p,f.age+f.duration*u+j*.22,intensity*(1-(1-u)*.14*(1-p.depth)),decal,quiet);
  }
  burstArt(c,'gold',0,-35,314,u,fade);
  if(!quiet)spray(c,'amber',0,-53,f.radius,u,14,f.dir);
}
