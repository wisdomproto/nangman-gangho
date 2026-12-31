// The pursuit path and the swimming stroke use different measurements.
// Distance along the path drives the turn. Each vertebra keeps a fixed
// position in the stroke, even as the dragon uncoils out of the palms.
const unit=v=>Math.max(0,Math.min(1,v));
const smooth=t=>{const k=unit(t);return k*k*(3-2*k)};
const ease=t=>1-(1-unit(t))**3;
const tau=Math.PI*2;
const closeUp=f=>1-smooth((f.travel-118)/188);
export const releaseTime=f=>.315+.07*closeUp(f);
const links=32,neck=4;

// One continuous travelling bend, with a small roll in depth. Positive
// lag means a crest passes the jaw, shoulder, waist and tail in that order.
function stroke(beat,u,span,force){
  const phase=tau*(beat-1.45*u);
  const amplitude=span*force*(.098+.055*u+.016*smooth((u-.72)/.28));
  return {y:-amplitude*Math.sin(phase),z:amplitude*.36*Math.cos(phase),phase};
}

export function trackDragon(f,time,reduced){
  const p=f.progress,age=time-f.at,after=time-(f.impactAt??time);
  if(after>releaseTime(f))return;
  const ux=Math.cos(f.face),uy=Math.sin(f.face);
  const force=reduced?.16:1,near=closeUp(f);
  const dash=ease(after/.39)*(191+180*near)*(reduced?.34:1);
  const drive=dash*.64;
  const emerge=smooth(f.travel/107+p*.52);
  // Leave the guide free of the stroke so that the wave doesn't get
  // applied twice when the rest of the body passes an earlier position.
  const cx=f.x+f.palm.x*(1-emerge)+drive*ux;
  const cy=f.y+f.palm.y*(1-emerge)-f.lift*emerge+drive*uy;
  const last=f.path.at(-1);
  const s=last.s+Math.hypot(cx-(last.cx??last.x),cy-(last.cy??last.y));
  const span=f.solar?Math.min(f.wing?325:371,s*.94):Math.min(f.wing?209:269,s*.91);
  const beat=f.solar?age*1.52+Math.min(.63,age)*.26+.17+f.wing*.23-after*.31:
    age*3.29+Math.min(.63,age)*.83+.19+f.wing*.31-after*.55;
  const lift=force*(12*Math.sin(Math.PI*p)+(58+31*near)*smooth((after-.05)/.20));
  const bob=f.solar?-force*span*.055*Math.sin(beat*tau):stroke(beat,0,span,force).y;
  // Pin the fangs for the bite, but let the rest of the stroke pass on.
  const unpin=smooth((time-(f.biteAt??-1))/.12);
  const sway=bob*((1-smooth((p-.77)/.23))*unpin+smooth(after/.11))-lift;
  const x=cx-uy*sway*f.mirror,y=cy+ux*sway*f.mirror;
  f.path.push({x,y,cx,cy,s,span,beat,lift,sway});
  while(f.path.length>2&&s-f.path[1].s>(f.solar?454:376))f.path.shift();
}

// The three solar dragons make several tight turns in the same small area.
// Work along the route in world space. Turning the head cannot pivot the tail.
// A centred secant damps the normal on hairpins, so a crest travels through
// the turn rather than flipping to the other side of a nearly stationary jaw.
function swim(f,jaw,size,force,age,after,frame){
  const {path,mirror}=f,{s,span,beat,sway,lift}=jaw;
  const run=span/links,step=run*(1+.167*force);
  const ux=Math.cos(f.face),uy=Math.sin(f.face);
  const spine=[],guide=[];
  let j=path.length-1;
  for(let i=0;i<=links;i++){
    const distance=s-run*i;
    while(j>1&&path[j-1].s>distance)j--;
    const a=path[j-1],b=path[j],u=unit((distance-a.s)/(b.s-a.s||1));
    guide.push({x:(a.cx??a.x)*(1-u)+b.cx*u,y:(a.cy??a.y)*(1-u)+b.cy*u});
  }
  let last={x:jaw.x,y:jaw.y,z:0};
  const pin=sway+lift+span*.055*force*Math.sin(beat*tau);
  for(let i=1;i<=links;i++){
    const u=i/links,phase=tau*(beat-1.16*u);
    const a=guide[Math.max(i-3,0)],b=guide[Math.min(i+3,links)];
    const dx=a.x-b.x,dy=a.y-b.y;
    const length=Math.max(.01,Math.hypot(dx,dy),run*.85*Math.min(6,3+i,3+links-i));
    const envelope=smooth(u/.31);
    const amp=force*span*(.055+.044*envelope+.037*u);
    const offset=-amp*Math.sin(phase)+pin*(1-envelope)-lift*(1-smooth(u/.79));
    const tx=guide[i].x-mirror*dy*offset/length,ty=guide[i].y+mirror*dx*offset/length;
    const tz=amp*.32*Math.cos(phase)*envelope;
    // Keep scale plates connected even where the guide doubles back.
    const vx=tx-last.x,vy=ty-last.y,vz=tz-last.z;
    const ratio=Math.min(1.12,step/(Math.hypot(vx,vy,vz)||1));
    last={x:last.x+vx*ratio,y:last.y+vy*ratio,z:last.z+vz*ratio};
    if(i<neck)continue;
    const x=last.x-jaw.x,y=last.y-jaw.y;
    const r=size*.126*(1+.012*last.z)*(.68+.32*smooth((u-.11)/.13))*(1-.88*smooth((u-.31)/.71));
    spine.push({x:x*ux+y*uy,y:(y*ux-x*uy)*mirror,z:last.z,r,phase});
  }
  for(let i=0;i<spine.length;i++){
    const a=spine[Math.max(0,i-1)],b=spine[Math.min(i+1,spine.length-1)];
    spine[i].a=Math.atan2(a.y-b.y,a.x-b.x);
  }
  const p=spine[1],yaw=Math.atan2(-p.y,Math.max(17,-p.x));
  return {solar:true,jaw,spine,age,after,size,pitch:yaw*.51,frame,step};
}

export function dragonPose(f,time,reduced=false){
  const age=time-f.at,after=time-(f.impactAt??time),p=f.progress;
  const path=f.path,jaw=path.at(-1);
  const {span,beat,sway,lift}=jaw;
  const ux=Math.cos(f.face),uy=Math.sin(f.face),force=reduced?.16:1;
  const near=closeUp(f);
  const emerge=19+span*(.542+.13*near*smooth(after/.054));
  const breath=.048*Math.sin(p*4.1)+.088*Math.sin(Math.PI*unit(after/.19));
  const size=Math.min(emerge,(f.surge?147:204)*(.19+.81*ease(age/.234)))*(1+force*breath);
  const bite=time-(f.biteAt??-1);
  // A lost target also starts the fade. Only a completed dive reached
  // the bite pose that the closing and reopening frames start from.
  const frame=after>0&&p===1?5.22+1.78*smooth(after/.082)-near*3.1*smooth((after-.077)/.119):
    Math.max(5.22*p,(5.22+1.78*smooth(bite/.082))*(1-smooth((bite-.09)/.21)));

  if(f.solar)return swim(f,jaw,Math.min(size,(f.wing?133:161)*(f.surge?.78:1)),force,age,after,frame);

  // A link has a fixed length at a given extension. A steeper bend uses
  // more of it vertically and less forward, instead of stretching the skin.
  const run=span/links,step=run*(1+.295*force);
  const head=stroke(beat,0,span,force);
  let prevY=0,prevZ=head.z;
  const spine=[];
  let j=path.length-1,d=0,y=0,z=0;
  for(let i=1;i<=links;i++){
    const u=i/links,roll=stroke(beat,u,span,force);
    const shoulder=smooth((u-.11)/.21)*(1-smooth((u-.30)/.33));
    const pin=(sway+lift-head.y)*(1-smooth(u/.46));
    const goal=roll.y+pin-sway-lift*(1-smooth((u-.1)/.84))+size*.1*shoulder;
    const dy=goal-prevY,dz=roll.z-prevZ;
    prevY=goal;prevZ=roll.z;
    const scale=step/(Math.hypot(run,dy,dz)||1);
    y+=dy*scale;z+=dz*scale;d+=run*scale;
    if(i<neck)continue;
    // Bend the chain around the same path taken during pursuit. This
    // transform is the identity in straight flight.
    const target=Math.max(0,jaw.s-d);
    while(j>1&&path[j-1].s>target)j--;
    const a=path[j-1],b=path[j],k=unit((target-a.s)/(b.s-a.s||1));
    const dx=(a.cx??a.x)*(1-k)+b.cx*k-jaw.cx;
    const dyGuide=(a.cy??a.y)*(1-k)+b.cy*k-jaw.cy;
    const turn=smooth((u-.095)/.37);
    const x=-d+(dx*ux+dyGuide*uy+jaw.s-target)*turn;
    const offset=(dyGuide*ux-dx*uy)*f.mirror*turn;
    const r=size*.148*(1+.006*z)*(.47+.53*smooth((u-.115)/.15))*(1-.88*smooth((u-.35)/.68));
    // Carry the travelling wave around the bend using the local path normal.
    // Limit stretch on hairpin turns so neighbouring scale plates stay joined.
    const tx=b.cx-(a.cx??a.x),ty=b.cy-(a.cy??a.y);
    const length=Math.hypot(tx,ty)||1;
    const sine=(ty*ux-tx*uy)*f.mirror/length,cosine=(tx*ux+ty*uy)/length;
    const joint={x:x-y*sine*turn,y:offset+y*(1+turn*(cosine-1)),z,r,phase:roll.phase};
    const prior=spine.at(-1);
    if(prior){
      const len=Math.hypot(joint.x-prior.x,joint.y-prior.y,z-prior.z)||1;
      const ratio=step/len;
      joint.x=prior.x+(joint.x-prior.x)*ratio;
      joint.y=prior.y+(joint.y-prior.y)*ratio;
      joint.z=prior.z+(z-prior.z)*ratio;
    }
    spine.push(joint);
  }
  for(let i=0;i<spine.length;i++){
    const a=spine[Math.max(0,i-1)],b=spine[Math.min(i+1,spine.length-1)];
    spine[i].a=Math.atan2(a.y-b.y,a.x-b.x);
  }
  const neckJoint=spine[3];
  const pitch=.58*Math.atan2(-neckJoint.y,Math.max(12,-neckJoint.x))
    +force*(.20*smooth((p-.67)/.33)-.32*smooth((after-.013)/.17));
  return {jaw,spine,age,after,size,pitch,frame,step};
}
