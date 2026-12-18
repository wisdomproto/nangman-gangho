import {frames,burstArt,scatter,storm,slashArt} from './impact-art.js';

const unit=n=>Math.min(1,Math.max(0,n));
const ease=n=>1-(1-unit(n))**3;
const pi=Math.PI;
const hands='hand-forms',flow='qi-currents',bloom='bloom-fall',edges='edge-flow',relics='relic-break';

// Poses with recognisable silhouettes have a short transition near the
// midpoint. Longer dissolves on fast punches would show two sets of fingers.
export function poseAt(t){
  const i=Math.floor(t),v=unit((t-i-.32)/.36);
  return i+v*v*(3-2*v);
}
function edge(c,t,w,x=0,y=0,opacity=1){
  if(t<0||t>=1)return;
  frames(c,edges,0,5*t,x,y,w,w,opacity*unit((1-t)*5));
}
export function swordWheel(c,f,u,reduced){
  c.translate(0,-24);c.rotate(f.dir);
  // The two edges have different starting times and curve inwards
  // independently. Their tips skim past the centre on opposite sides.
  for(let i=0;i<2;i++){
    const k=unit((u-.08*i)*1.1);
    c.save();if(i)c.rotate(pi);
    const x=f.size*(.13-.2*ease(k*1.9)),y=f.size*(.19*k-.11);
    edge(c,k,f.size,x,y);
    if(!reduced)edge(c,(k-.14)*1.24,f.size*.64,-x,-y,.66);
    c.restore();
  }
  if(!reduced)scatter(c,'ice',f.size*1.12,u,.72);
}

// The shell is centred on the actor. Breaking waves travel around the rim
// even when the owner stands still, and a block launches a separate ripple.
export function guardWave(c,x,y,w,age,alpha,reduced){
  const phase=age*(reduced?5:12);
  frames(c,flow,2,phase,x,y,w,w,alpha,true);
}
function leaves(c,w,u,decal){
  for(let i=0;i<6;i++){
    const p=unit((u-i*.039)*1.24);
    if(!p||p>=1)continue;
    const a=i*2.4+p*1.24,d=w*(.06+.42*ease(p));
    const size=w*(.11+.04*Math.sin(p*8+i));
    c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d*.59-w*.2*Math.sin(pi*p));
    c.rotate(a+.5*Math.cos(i+7*p));
    decal(c,0,0,size,size,'whirlwind',4,2,1.5+1.5*Math.sin(p*10+i),Math.sin(pi*p));
    c.restore();
  }
}
export function innerArt(c,f,age,u,g,decal){
  const {row,face,size:w,sequence:j=0}=f,reduced=g.reducedMotion;
  const fade=unit((1-u)*4);
  if(f.follow)c.translate(g.hero.x-f.x,g.hero.y-f.y);
  if(row===0){
    if(f.kind===13){
      c.translate(0,-28);c.rotate(f.dir);
      if(!reduced)leaves(c,w,u,decal);
      burstArt(c,'jade',0,0,w*.9,u,.88);
    }else{
      c.scale(face,1);
      frames(c,flow,0,age*16,0,-18,w,w*.88,unit(u*6)*fade*.82,true);
      if(!reduced)for(let i=0;i<3;i++){
        const k=unit((u-.1*i)*1.2);
        const a=i*pi*2/3+2*k,d=w*(.46-.36*k);
        scatterWave(c,Math.cos(a)*d,-13+Math.sin(a)*d*.57,w*.48,k);
      }
    }
  }else if(row===1){
    const fist=f.kind===14;
    c.translate(0,-33);c.rotate(f.dir);c.scale(1,j%2?-1:1);
    const reach=ease(u/.34);
    const pose=u<.32?1.25+1.75*reach:3+2*unit((u-.32)/.61);
    if(fist){
      // End the wake in front of the caster and expose the knuckles over
      // the spark. Only the trailing, dissipating pose reaches past the hit.
      const x=w*(.21*reach-.405+.08*unit((u-.5)*2));
      if(!reduced)burstArt(c,'violet',w*.13,0,w*.6,u,.67);
      frames(c,hands,0,poseAt(pose),x,0,w*.84,w*.89,fade);
    }else{
      const x=w*(.48*reach-.61);
      // The near and far hands arrive on opposite sides of the target.
      for(const sign of [-1,1]){
        const ahead=sign>0?.09:0;
        c.save();c.scale(1,sign);
        frames(c,hands,3,poseAt(Math.max(0,pose-3*ahead)),x-w*ahead,
          -w*(.24-.13*reach),w*.62,w*.58,.91*fade);
        c.restore();
      }
      if(!reduced)scatter(c,'violet',w*.88,u,.85);
    }
  }else if(row===2){
    c.translate(0,-32);c.rotate(f.dir);c.translate(Math.min(age*1000,561),0);
    decal(c,0,0,w,w*.81,'meridians',4,2,3*u,fade);
    if(!reduced)for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      edge(c,(u*1.9+(sign>0?.18:0))%1,w*.65,-w*.27,14,fade);
      c.restore();
    }
  }else if(row===3){
    c.translate(0,g.p.ride===4?-35:-51);
    guardWave(c,0,0,w,age,unit(age/.13)*unit((f.duration-age)/.16)*.95,reduced);
    if(!reduced){
      const block=1-(g.hero.blocked-g.time)/.14;
      if(block>=0&&block<1)burstArt(c,'jade',0,0,w*1.11,block,.78);
      if(u>.84)scatter(c,'jade',w,(u-.84)/.16);
    }
  }else{
    const h=w*.74;
    decal(c,0,-.11*w,w,h,'meridians',4,4,3*ease(.8*u),fade);
    if(!reduced)for(let i=0;i<3;i++){
      const k=unit((u-.095*i)*1.28);
      if(k>0&&k<1)burstArt(c,'gold',w*(i-1)*.21*(1-k),-w*(.16+.53*k),w*.36,k,.86);
    }
  }
}
function scatterWave(c,x,y,w,t){
  if(t<=0||t>=1)return;
  frames(c,flow,3,5*t,x,y,w,w*.75,Math.sin(pi*t)*.82);
}

export function hammerFist(c,w,k,u,reduced){
  const before=k<1;
  const phase=before?2.55*k:3+2*ease(u*.76);
  const height=w*(.16+.41*(1-k*k));
  frames(c,hands,1,poseAt(phase),0,-height,w*.63,w*.63,unit(k*5)*unit(4*(1-u)));
  if(before)return;
  burstArt(c,'gold',0,-14,w*.92,u,.95);
  if(!reduced)scatter(c,'fire',w,u);
}

// Set the leading edge of a missile independently of tassel length.
// The rock centre lies in the lower left of every comet frame.
export function comet(c,x,y,w,age,angle,alpha,reduced){
  c.save();c.translate(x,y);c.rotate(angle-Math.PI*.75);
  frames(c,bloom,2,age*18,w*.254,-w*.25,w,w,alpha,true);
  if(!reduced)for(let i=0;i<4;i++){
    const t=(age*3.92+i*.25)%1;
    const d=w*(.09+.47*t),s=w*(.07+.06*Math.sin(t*pi));
    const a=-.79+.38*Math.sin(i*13+age*8);
    burstArt(c,'fire',d*Math.cos(a),d*Math.sin(a),s,t,alpha*.94);
  }
  c.restore();
}
export function flyingArt(c,f,age,k,reduced){
  const {id,dir,size:w,sequence:j=0}=f;
  const alpha=unit(age/.038);
  if(id===44){
    comet(c,0,0,w*1.15,age,dir,alpha,reduced);
  }else if(id===30||id===33){
    const needle=id===33;
    c.rotate(dir);
    const len=needle?w*1.14:w*1.49;
    frames(c,edges,needle?2:3,age*18+j*1.17,-len*.33,len*(needle?.036:.058),len,len,alpha,true);
    if(!reduced)burstArt(c,needle?'plum':'ice',len*.07,0,len*.35,(age*4+j*.31)%1,.86*alpha);
  }else if(id===18){
    c.rotate(dir);
    edge(c,.057+.86*k,w*1.22,-w*.17,0);
    if(!reduced)edge(c,.03+.8*k,w*.72,-w*.25,7,.91);
  }else if(id===19){
    c.scale(Math.cos(dir)<0?-1:1,1);
    frames(c,hands,2,poseAt(.17+3.87*k),0,0,w*.83,w*.83,alpha);
    if(!reduced)scatter(c,'gold',w*.96,k,.9);
  }else return false;
  return true;
}

export function petals(c,x,y,w,u,alpha=1){
  frames(c,bloom,3,5*u,x,y,w,w,alpha*unit((1-u)*4));
}
export function iceSpire(c,x,y,w,u,alpha,hit=.19){
  // All six cels share a common baseline at 86 percent of the cell.
  const phase=u<hit?2*u/hit:2+3*unit((u-hit)/(1-hit));
  frames(c,bloom,1,phase,x,y-w*.36,w,w,alpha);
}
export function bell(c,x,y,w,u,alpha,reduced){
  const phase=u<.21?2*u/.21:2+3*(u-.21)/.79;
  frames(c,relics,0,phase,x,y-w*.32,w,w,alpha*.8);
  if(reduced)return;
  for(const delay of [0,.27]){
    const t=unit((u-delay)*1.4);
    if(!t||t>=1)continue;
    const r=w*(.19+.53*ease(t));
    for(const side of [-1,1])burstArt(c,'gold',x+side*r*.7,y-14,w*.48,t,.89);
  }
}

function whirlpool(c,f,age,u,reduced){
  const {size:w,sequence:j,period}=f,pull=f.id===31;
  const fading=unit((f.duration-age)/.26),alpha=unit(age/.095)*fading;
  // Consecutive pulses continue the same flow at the seam. The spokes
  // travel out with the breakers or disappear into the mouth of the vortex.
  const clock=j*period+age,phase=clock*(reduced?6:15);
  const y=pull?-3:10;
  const strength=unit((period+.13-age)/.17);
  frames(c,flow,pull?1:0,phase,0,y,w,w*.8,alpha*(.27+.56*strength),true);
  if(!reduced){
    for(let i=0;i<4;i++){
      const p=(age*1.86+i*.25)%1;
      const angle=i*pi*.5+clock*2.3+(pull?-1:1)*1.3*p;
      const d=w*(pull?.49-.47*ease(p):.12+.36*ease(p));
      const x=d*Math.cos(angle),dy=y+d*.69*Math.sin(angle);
      if(pull)burstArt(c,'violet',x,dy,w*.27,p,alpha);
      else{
        c.save();c.translate(x,dy);c.scale(Math.cos(angle)<0?-1:1,1);
        frames(c,flow,3,p*5,0,-w*.06,w*.43,w*.35,alpha*Math.sin(pi*p));c.restore();
      }
    }
  }
  if(pull)burstArt(c,'violet',0,y,w*.34,u,.84);
  else scatter(c,'ice',w*1.1,u);
}

function constellation(c,f,age,reduced){
  const w=f.size*.3;
  // The seven star positions use the same angular step as the seven cuts.
  // Each point lights when its blade falls and sheds a separate trail.
  for(let j=0;j<7;j++){
    const t=age-.15*j;
    if(t<0)break;
    const a=j*2.4,d=j===6?0:w*.68,alpha=unit(t/.064)*unit((f.duration-age)/.23);
    const x=d*Math.cos(a),y=d*Math.sin(a);
    burstArt(c,'ice',x,y,w*.92,t/.43,alpha);
    if(reduced||j===0||t>.37)continue;
    const b=a-2.4,dx=w*.68*Math.cos(b)-x,dy=w*.68*Math.sin(b)-y;
    c.save();c.translate(x+dx*.5,y+dy*.5);c.rotate(Math.atan2(dy,dx));
    storm(c,3,0,0,Math.hypot(dx,dy),w*.29,t/.37,.68*alpha);
    c.restore();
  }
}

// Each technique advances on the simulation clock, independently of scale.
export function groundedArt(c,f,age,u,reduced){
  const {id,size:w,dir,sequence:j=0}=f;
  const fade=unit((1-u)*3.7);
  if(id===20){
    c.rotate(dir+f.turn);
    if(f.mirror)c.scale(1,-1);
    const p=ease(u*1.8);
    frames(c,edges,1,.5+4.5*ease(u*.89),(p-.64)*w*.29,(p-.55)*w*.23,w,w,fade);
    if(!reduced)scatter(c,'fire',w,u);
  }else if(id===21){
    c.rotate(dir);
    petals(c,(ease(u)-.66)*w*.67,-11,w*1.28,u);
    burstArt(c,'plum',0,0,w*.97,u);
  }else if(id===22){
    for(let i=0;i<3;i++){
      const t=unit((u-.084*i)*1.24);
      c.save();c.translate((i-1)*w*.068,w*(.22-.51*ease(t)));
      c.scale(i===1?-1:1,.52);
      edge(c,t,w);c.restore();
    }
    if(f.burst)burstArt(c,'jade',0,6,w*.85,u);
  }else if(id===24){
    const s=w*.89;
    c.rotate(dir+(j?-1:1)*.76);
    const travel=ease(u*1.8);
    frames(c,edges,3,u*5,s*(travel-.54),s*.053,s,s,fade);
    if(!reduced)slashArt(c,s*1.16,u,'#94acff');
    burstArt(c,'ice',0,0,w*.61,u,.77);
  }else if(id===25||id===31)whirlpool(c,f,age,u,reduced);
  else if(id===27){
    // A leading ridge and two delayed flanks split out of the frost field.
    for(let i=-1;i<=1;i++){
      if(reduced&&i)continue;
      const p=unit((age-Math.abs(i)*.064)/(f.duration-Math.abs(i)*.064));
      if(p<=0)continue;
      iceSpire(c,i*w*.235,w*(i?.16:.093),i?w*.51:w*.72,p,fade,.14);
    }
    if(!reduced)scatter(c,'ice',w,u);
  }else if(id===29)bell(c,0,37,w*.79,u,fade,reduced);
  else if(id===32){
    c.rotate(dir);
    storm(c,2,0,0,w-40,Math.min(w*.62,112),u);
    burstArt(c,'gold',w*.5-20,0,87,unit((age-.043)/.18),fade);
  }else if(id===36)constellation(c,f,age,reduced);
  else if(id===41){
    const k=unit(age/.212),out=unit((age-.212)/(f.duration-.212));
    const phase=age<.212?3*k:3+2*ease(out*.85);
    // The palm heel lands on the floor while the fingertips open above it.
    frames(c,hands,2,poseAt(phase),0,-w*.15+31*k,w*.89,w*.89,unit(k*6)*fade);
    if(age>=.212){
      burstArt(c,'gold',0,34,w*1.1,out,.94);
      if(!reduced)scatter(c,'fire',w*1.24,out,.72);
    }
  }else if(id===45){
    const phase=age<.093?2*age/.093:2+3*unit((age-.093)/(f.duration-.093));
    frames(c,bloom,0,phase,0,0,w,w,fade);
    if(!reduced){
      c.save();c.rotate(f.turn);
      petals(c,(ease(u)-.6)*w*.48,-w*.15*u,w*1.04,u,.86);
      c.restore();
      if(f.impact)burstArt(c,'fire',0,0,w*.74,u);
    }
  }else if(id===52)burstArt(c,'gold',0,0,w,u,f.accent?.61:.94);
  else return false;
  return true;
}
