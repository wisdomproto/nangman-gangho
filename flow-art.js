import {hd} from './hd-effects.js';
import {atlas} from './actors.js';
import {danceTurns} from './choreography.js';
import {frames,burstArt,scatter,storm,slashArt,rakingCut} from './impact-art.js';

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
import {trail} from './opening-arts.js';
export function innerArt(c,f,age,u,g,decal){
  const {row,face,size:w,sequence:j=0}=f,reduced=g.reducedMotion;
  const fade=unit((1-u)*4);
  if(f.follow)c.translate(g.hero.x-f.x,g.hero.y-f.y);
  if(row===0){
    if(f.kind===13){
      c.translate(0,-28);c.rotate(f.dir);
      if(!reduced)trail(c,'leaves',u,0,0,w*1.46,w*1.46);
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
      if(!reduced){
        const span=Math.max(24,(f.length||w)-24);
        c.save();c.scale(1,[.22,.88,-.45][j]);
        trail(c,'hook',u,-span*.5,0,span*1.31,180);
        c.restore();
        burstArt(c,j===2?'gold':'violet',w*.13,0,w*.72,u,.83);
        if(j===2)scatter(c,'violet',w*1.27,u);
      }
      c.rotate([.12,-.41,.07][j]);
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
  }else if(id===30){
    // Follow the sampled flight curve, leaving the blade itself unobscured.
    if(!reduced)for(const [i,p] of (f.trail||[]).entries()){
      c.save();c.translate(p.x-f.x,p.y-f.y);c.rotate(p.dir);
      trail(c,j%2?'sunEdge':'nightEdge',.3+i*.085,-w*.33,0,w*.69,w*.51,.74-i*.12);
      c.restore();
    }
    c.rotate(dir);
    frames(c,edges,3,age*21+j*1.17,-w*.34,w*.05,w,w,.55*alpha,true);
    trail(c,'spiritBlade',(age*3+j*.27)%1,-w*.35,0,w*.97,w*1.05,alpha);
    burstArt(c,j%2?'gold':'ice',w*.12,0,w*.23,.14+.27*k,alpha);
  }else if(id===33){
    c.rotate(dir);
    const len=w*1.24;
    frames(c,edges,2,age*18+j*1.17,-len*.54,len*.036,len,len,alpha,true);
    trail(c,'needle',k,-len*.47,0,len,len,alpha);
    if(!reduced)burstArt(c,'plum',0,0,len*.17,(age*4+j*.31)%1,.86*alpha);
  }else if(id===18){
    c.rotate(dir);
    if(f.returning)c.scale(1,-1);
    if(!reduced)trail(c,'moon',k,-w*.13,0,w,w*1.19);
    edge(c,.06+.77*k,w*1.12,-w*.17,0);
    if(f.returning)burstArt(c,'ice',0,0,w*.62,.1+.49*k,.86);
  }else if(id===19){
    c.rotate(dir);
    const span=w*(.48+.68*k);

    c.scale(1,Math.cos(dir)<0?-1:1);
    frames(c,hands,2,poseAt(.17+3.87*k),-w*.12,0,span*.92,span*.92,alpha);
    if(!reduced){
      trail(c,'pressure',k,w*.035,0,w,span*1.16);
      scatter(c,'gold',span,k,.9);
    }
  }else if(id===21){
    c.rotate(dir);
    if(!reduced)for(const p of f.trail||[]){
      c.save();c.rotate(-dir);
      const t=unit((k-p.phase)*1.8);
      frames(c,edges,2,1+3*t,p.x-f.x,p.y-f.y+33*(Math.sin(pi*k)-Math.sin(pi*p.phase)),w*.5,w*.37,(1-t)*.63);
      c.restore();
    }
    if(!reduced)trail(c,'cut',.09+.48*k,-w*.32,0,w*1.27,w*.74);
    frames(c,edges,2,k*5,-w*.18,0,w*1.24,w*.87,1);
    burstArt(c,'gold',0,0,w*.56,.12+.19*k);
    burstArt(c,'plum',0,0,w*.62,.08+.26*k);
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

// The three breakers arrive at the hit point at 190 ms. Foam continues
// past the crest, even while the next wave begins behind it.
export function tidalPalm(c,f,age,u,reduced,decal){
  const {size:w,sequence:j,dir}=f;
  const sign=Math.cos(dir)<0?-1:1;
  c.rotate(dir-(sign<0?pi:0));c.scale(sign,1);
  const k=unit(age/.19),tail=unit((age-.19)/(f.duration-.19));
  if(j>0){
    // Stored force winds in, then vents at the marked actor's feet.
    const crest=unit(age/.19),release=unit((age-.19)/.39);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const d=w*(.23*(1-crest)+.16*ease(release));
      const height=w*(.15+.12*j)*Math.sin(pi*release);
      decal(c,d,-height*.51,w*.48,w*(.21+.47*release),'silk-bell',4,0,3*k+4*tail,
        unit(u*11)*unit((1-u)*4)*.74);
      if(!reduced){
        const a=side*(age*10+j);
        burstArt(c,'ice',d*Math.cos(a),d*.51*Math.sin(a)-height,w*.43,u);
      }
      c.restore();
    }
    if(age>=.19){
      burstArt(c,j===2?'jade':'ice',0,0,w*.68,release);
      if(!reduced){
        // Split the last crest into staggered jets with independent arcs.
        for(let i=0;i<7;i++){
          const v=unit((release-.037*i)*1.38);
          if(!v||v===1)continue;
          const a=i*2.4,reach=w*(.12+.36*ease(v));
          const h=w*(.11+.039*(i%4))*4*v*(1-v);
          const x=reach*Math.cos(a),y=reach*.57*Math.sin(a)-h;
          burstArt(c,'ice',x,y,w*(.21+.06*(i%3)),v,.93);
        }
      }
    }
    return;
  }
  const x=-(f.travel??w*.36)*(1-k*k)+w*(.14*tail-.06);
  const y=(j===1?1:-1)*w*.065*Math.sin(pi*u);
  if(!reduced){
    for(let i=0;i<5;i++){
      const t=(age-.145-.02*i)/.36;
      if(t<=0||t>=1)continue;
      const d=w*(.14+.34*t),h=w*(.22+i*.038)*4*t*(1-t);
      const side=i%2?-1:1;
      burstArt(c,'ice',d*(1-.19*i),side*d*.37-h,w*(.15+.05*i),t);
    }
    frames(c,flow,3,5*u,x-w*.15,16-y,w*1.16,w*.61,.78*unit(u*9));
    for(const side of [-1,1]){
      const t=(age-.17-.035*side)/.39;
      burstArt(c,'ice',x+w*.21,side*w*(.06+.23*t)-w*.14*Math.sin(pi*t),w*.48,t,.76);
    }
  }
  decal(c,x,y-8,w*.84,w*.64,'silk-bell',4,0,3*k+4*tail,unit((1-u)*5));
}

export function frostBreak(c,f,age,u,reduced,decal){
  const w=f.size,fade=unit((1-u)*6);
  if(age<.24&&f.travel){
    c.save();c.rotate(f.dir);
    const k=age/.24;
    for(let i=0;i<(reduced?1:4);i++){
      const t=unit(k*1.36-i*.11);
      if(!t||t===1)continue;
      const x=-f.travel*(1-t),y=Math.sin(pi*t)*w*.09*Math.sin(t*6-i);
      decal(c,x,y,w*.45,w*.20,'impacts',4,2,2.4*t,Math.sin(pi*t));
    }
    c.restore();
  }
  const phase=age<.24?3*(age/.24)**1.55:3+4*unit((age-.24)/.55);
  decal(c,0,-w*.03,w*.75,w*.75,'frost-wing',4,2,phase,fade);
  if(age<.24&&f.travel){
    c.save();c.rotate(f.dir);
    const z=unit(age/.24);
    trail(c,'nightEdge',z*.72,-f.travel*(1-z*.5),0,f.travel*z,128);
    c.restore();
  }
  if(reduced)return;
  // Spires erupt outwards from the impact, then fracture at different times.
  for(let i=0;i<6;i++){
    const t=(age-.19-i*.045)/.42;
    if(t<0||t>=1)continue;
    const a=i*2.4+f.dir,d=w*(.17+i*.055),x=d*Math.cos(a),y=d*Math.sin(a)*.84+w*.09;
    iceSpire(c,x,y,w*(i<2?.48:.34),t,unit((1-t)*6),.24);
    burstArt(c,'ice',x*1.15,y-w*.2,w*.46,(t-.29)*1.42);
  }
}

export function craneWings(c,f,age,u,reduced,decal){
  const w=f.size,open=unit(age/.204),release=unit((age-.204)/.376);
  c.rotate(f.dir);
  // The wing roots lead from the palms to the centre of the two hit discs.
  c.save();
  c.translate(-85*(1-open)**2+release*48,0);c.rotate(pi/2);
  const fold=ease((age-.204)/.19);
  decal(c,0,0,w*(.93-.41*fold),w*.74,'frost-wing',4,0,3*open+4*release,unit((1-u)*6));
  c.restore();
  if(reduced)return;
  for(const side of [-1,1]){
    const y=side*(104-97*fold);
    const slash=unit((age-.15)/.25);
    if(slash>0&&slash<1){
      c.save();c.translate((slash-.21)*w*.22,y);c.rotate(-side*.68);
      slashArt(c,w*.58,slash,'#fff1a5');c.restore();
    }
    burstArt(c,'feather',0,y,w*.3,(age-.191)/.25,.95);
    if(side===1)burstArt(c,'gold',0,0,w*.57,(age-.39)/.19);
    for(let i=0;i<3;i++){
      const t=(age-.107-i*.051)/.36;
      if(t<=0||t>=1)continue;
      c.save();
      c.translate(w*(-.15+.32*t),y*ease(t*3)+side*w*(.15-i*.09)*Math.sin(pi*t));
      c.rotate(side*(.88-1.75*t));
      frames(c,edges,0,5*t,0,0,w*.32,w*.19,unit(t*7)*unit((1-t)*5));
      c.restore();
    }
  }
}

// Two cuts converge on the target, then break apart into radiating fronts.
// The counter crosses the first strike at a steeper angle.
let shieldRow;
function goldenShield(){
  if(shieldRow||!atlas[flow]||typeof document==='undefined')return shieldRow;
  const img=atlas[flow],s=img.width/6;
  const row=document.createElement('canvas');
  row.width=6*160;row.height=160;
  const ctx=row.getContext('2d');
  ctx.drawImage(img,0,s*2,img.width,s,0,0,row.width,row.height);
  const pixels=ctx.getImageData(0,0,row.width,row.height),p=pixels.data;
  for(let i=0;i<p.length;i+=4){
    const light=p[i+1],white=Math.min(p[i],p[i+2]);
    p[i]=light;p[i+1]=.62*light+.38*white;p[i+2]=white*.83;
  }
  ctx.putImageData(pixels,0,0);shieldRow=row;
  return row;
}
export function goldenReprisal(c,f,age,reduced){
  const {size:w,delay,counter,dir}=f;
  if(f.guard){
    const strength=unit(age*12)*unit((f.duration-age)*7);
    const flash=f.block===undefined?0:unit(1-(age+f.at-f.block)/.21);
    c.translate(0,-6);
    frames(c,goldenShield(),0,age*(reduced?6:14),0,0,w*.83,w*.91,strength*(age<.45?.98:.66),true);
    if(!reduced&&age<.45)scatter(c,'gold',w*.87,age/.45,.74);
    if(flash)burstArt(c,'gold',0,0,w*1.24,1-flash);
    return;
  }
  const inwards=unit(age/delay),out=unit((age-delay)/.42);
  if(counter&&f.reach&&age<delay+.137){
    c.save();c.rotate(dir);
    const d=f.reach*inwards;
    trail(c,'sunEdge',.26+.72*unit((age-delay)/.137),-f.reach+d*.5,0,d*1.14,f.perfect?225:148);
    c.restore();
  }
  const count=counter?4:2;
  for(let j=0;j<count;j++){
    const angle=dir+pi*2*j/count+(counter?.78:-.36);
    const r=w*(.42*(1-inwards**2)+.04);
    c.save();c.rotate(angle);
    const t=unit((age-.5*delay)/.24);
    frames(c,'impact-wisp',3,inwards*2+3*t,-r,0,w*.64,w*.54,
      unit(age*38)*unit((1-t)*4));
    c.restore();
  }
  if(age<delay)return;
  burstArt(c,'gold',0,0,w*(counter?1.05:.66),out);
  if(f.perfect)burstArt(c,'fire',0,0,w*.63,out);
  if(reduced)return;
  for(let i=0;i<(counter?6:4);i++){
    const t=unit((out-.025*(i%3))*1.08);
    if(!t||t===1)continue;
    const angle=dir+i*2.4+.32*t;
    const d=w*(.07+.29*ease(t));
    c.save();c.rotate(angle);
    frames(c,'impact-wisp',3,5*t,d,0,w*.27,w*.14,unit((1-t)*3));
    c.restore();
    burstArt(c,'gold',d*Math.cos(angle),d*Math.sin(angle)-w*.21*4*t*(1-t),w*.24,t,.87);
  }
}

export function dancingCuts(c,f,age,u,reduced,decal){
  if(f.cross){
    if(hd(c,'cross',u,0,0,f.size))return;
    c.rotate(f.dir);
    for(const side of [-1,1]){
      const t=(age-(side+1)*.021)/.34;
      c.save();c.scale(side,1);
      const d=f.size*(ease(t*2)-.68)*.17;
      c.translate(d,-d);
      rakingCut(c,f.size,t,side>0?'#ff459e':'#24ffdf');c.restore();
    }
    if(!reduced)scatter(c,'jade',f.size*1.14,u);
    return;
  }
  const w=f.size,beat=age/.2,j=Math.floor(beat);
  const fade=unit(age*18)*unit((1-u)*10);
  // Each half turn snaps through contact at 90 ms. Alternate the cutting
  // plane and open the final stroke into a broad crossing slash.
  const turn=danceTurns(age)*2;
  c.save();
  if(!reduced)c.rotate(.24*Math.sin(pi*turn));
  const painted=hd(c,'dance',turn/2,0,-9,w,w,fade);
  if(!painted)decal(c,0,-9,w,w,'sword-dance',4,0,(turn*8)%16,fade);
  c.restore();
  if(reduced)return;
  for(let i=Math.max(0,j-1);i<=Math.min(j,7);i++){
    const p=(beat-i)/1.53;
    if(p>=1)continue;
    c.save();c.rotate(f.dir+i*2.4);
    const span=w*.95;
    if(!painted)edge(c,p,span,w*(.27*ease(p)-.14),0,fade);
    burstArt(c,i%2?'plum':'jade',w*.36,0,w*.45,(p-.25)*1.4,fade);
    c.restore();
  }
}

function whirlpool(c,f,age,u,reduced){
  const {size:w,sequence:j,period}=f,pull=f.id===31;
  if(f.restore){
    burstArt(c,'jade',0,0,w,u,.72);
    return;
  }
  if(f.drain){
    const dx=f.hero.x-f.x,dy=f.hero.y-f.y;
    const dist=Math.hypot(dx,dy);
    c.rotate(Math.atan2(dy,dx));
    for(let i=0;i<(reduced?1:3);i++){
      const v=unit(u*1.33-i*.13);
      const y=Math.sin(pi*v)*(i-1)*36;
      const x=dist*v;
      burstArt(c,i===1?'violet':'jade',x,y,w*.58,.12+.42*v,unit((1-u)*5));
      if(!reduced){
        for(let n=1;n<5;n++){
          const p=v-n*.04;
          if(p>0)burstArt(c,'jade',dist*p,Math.sin(pi*p)*(i-1)*36,w*(.39-.05*n),.18+.13*n,.7*unit((1-u)*5));
        }
      }
    }
    return;
  }
  const fading=unit((f.duration-age)/.26),alpha=unit(age/.095)*fading;
  // Consecutive pulses continue the same flow at the seam. The spokes
  // travel out with the breakers or disappear into the mouth of the vortex.
  const clock=j*period+age,phase=clock*(reduced?6:15);
  const y=pull?24:10;
  const beat=period?(age%period)/period:0;
  const strength=pull?.35+.46*Math.sin(pi*beat):unit((period+.13-age)/.17);
  if(pull){
    c.translate(0,y);c.scale(1-.57*ease((u-.7)/.3),.86-.42*ease((u-.7)/.3));c.translate(0,-y);
  }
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
  const {stars,period}=f;
  const fade=unit((f.duration-age)/.34);
  for(let j=0;j<7;j++){
    const t=age-period*j;
    if(t<0)break;
    const {x,y}=stars[j],k=unit(t/.093);
    if(j){
      const a=stars[j-1],dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);
      c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx));
      trail(c,'nightEdge',.33,k*d*.5,0,k*d*1.26,72,fade);
      if(!reduced)storm(c,3,d*.5,0,d,60,t/.32,.7*fade);
      c.restore();
    }
    burstArt(c,'gold',x,y,72,.1+.13*Math.sin(t*10)**2,fade);
  }
}

// Each technique advances on the simulation clock, independently of scale.
export function groundedArt(c,f,age,u,reduced){
  const {id,size:w,dir,sequence:j=0}=f;
  const fade=unit((1-u)*3.7);
  if(id===18){
    burstArt(c,'ice',0,-10,w,u);
    if(!reduced&&!f.returning)scatter(c,'jade',w*1.25,u);
  }else if(id===19){
    c.rotate(dir);
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      burstArt(c,'gold',w*.1*u,w*.34*ease(u),w*.79,u,.83);
      c.restore();
    }
  }else if(id===20){
    c.rotate(dir+[.79,-.93,-.28][j]);
    if(j===1)c.scale(1,-1);
    const p=ease(u*1.8);
    frames(c,edges,1,.5+4.5*ease(u*.89),(p-.64)*w*.29,(p-.55)*w*.23,w*.86,w*.86,fade*.87);
    if(!reduced)trail(c,'talon',u,0,0,w,w);
    if(j===2)burstArt(c,'fire',w*.19,0,w*.76,u,.92);
  }else if(id===21){
    if(!reduced)trail(c,'petals',u,0,0,w*1.34,w*1.34);
    petals(c,0,0,w,u);
    burstArt(c,'plum',0,0,w*.84,u);
    if(f.final)burstArt(c,'gold',0,0,w*.53,u,.92);
  }else if(id===22){
    c.translate(0,25);
    c.scale(1,.44);
    for(const side of [-1,1]){
      c.save();c.rotate(side*pi*.5+u*2.7);
      const radius=w*(.21+.17*ease(u));
      edge(c,u,w*.78,radius,0);
      c.restore();
    }
    if(!reduced)scatter(c,'jade',w*1.12,u);
  }else if(id===24){
    c.rotate(dir);
    trail(c,j?'sunEdge':'nightEdge',u,0,0,w*1.16,w*.95);
    const tip=w*(ease(.32+u*3.6)-.5);
    burstArt(c,j?'gold':'ice',tip,0,w*.48,u);
    if(!reduced)scatter(c,j?'gold':'ice',w*.74,u,.76);
  }else if(id===31)whirlpool(c,f,age,u,reduced);
  else if(id===32){
    if(f.thunder){
      storm(c,1,0,12,286,214,u);
      if(!reduced){
        c.save();c.rotate(-pi*.5);
        storm(c,3,109,0,218,126,u,.81);
        c.restore();
      }
      const t=(age-.09)/.3;
      burstArt(c,'gold',0,0,w,t);
      if(!reduced&&t>0)scatter(c,'ice',w*1.23,t);
    }else{
      c.rotate(dir);
      const len=w-40,k=unit(age/.066);
      storm(c,3,-len*(1-k)/2,0,len*k,Math.min(157,74+w*.55),u);
      if(!reduced)storm(c,2,-len*(1-k)/2,0,len*k,128,(u-.13)*1.18,.56);
      burstArt(c,'gold',len*(k-.5),0,99,u,fade);
      if(!j)frames(c,hands,0,5*u,-len*.5+16,0,104,104,fade);
    }
  }else if(id===33){
    if(f.primed){
      for(let i=0;i<3;i++){
        c.save();c.rotate(i*2*pi/3+dir);
        trail(c,'needle',u,-w*(.82-.52*ease(u)),0,w*.87,w,fade);
        c.restore();
      }
    }else{
      burstArt(c,'plum',0,0,w,u);
      if(!reduced)trail(c,'petals',u,0,0,w*1.29,w*1.29);
    }
  }else if(id===34){
    c.rotate(dir);
    if(f.trace){
      if(!reduced)trail(c,'nightEdge',u,w*.5,0,w*1.21,95,.77);
    }else{
      c.scale(1,j%2?-1:1);
      c.rotate(f.last?-.34:.23);
      if(f.last){
        trail(c,'sunEdge',u,w*.12,0,w*1.41,w);
        if(!reduced)scatter(c,'gold',w*1.19,u);
      }else trail(c,'arc',u,-w*.12,0,w,w*.81,.93);
      burstArt(c,f.last?'gold':'jade',0,0,w*.76,u);
      if(f.last&&!reduced)scatter(c,'jade',w*1.3,u);
    }
  }else if(id===36)constellation(c,f,age,reduced);
  else if(id===41){
    if(f.wavefront){
      const radius=w*.5*Math.min(1,.34+.66*age/.195);
      for(let i=0;i<(reduced?4:10);i++){
        const a=i*pi*.2*(reduced?2.5:1),d=radius*(.92+.08*Math.sin(19*i));
        const x=d*Math.cos(a),y=d*Math.sin(a);
        c.save();c.translate(x,y);c.rotate(a+pi*.5);
        frames(c,edges,0,5*u,0,0,radius*.91,126,unit((.68-u)*5)*.83);
        c.restore();
        if(!reduced){
          const v=unit((age-.011*(i%5))/.43);
          const lift=(38+i%3*23)*4*v*(1-v);
          burstArt(c,'gold',x,y-lift,112,v,.8);
        }
      }
      return true;
    }
    const k=unit(age/.212),out=unit((age-.212)/(f.duration-.212));
    // The descending palm accelerates until the heel lands. The fingers
    // continue to spread as the shock travels past the hand.
    const phase=age<.212?3*k:3+2*ease(out*.85);
    const y=-w*(.23+.26*(1-k*k))+w*.13*ease(out*6);
    if(!reduced&&age<.212){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        frames(c,edges,0,k*5,-w*.19,y+38,w*.54,w*.69,.74);
        c.restore();
      }
    }
    frames(c,hands,2,poseAt(phase),0,y,w*.89,w*(.89-.36*ease(out*7)),unit(k*6)*unit(1-out*2));
    if(age>=.212){
      burstArt(c,'gold',0,-16,w*.79,out,.95);
      if(!reduced)for(let i=0;i<6;i++){
        const t=unit((out-.025*i)*1.32);
        if(!t||t===1)continue;
        const a=2.4*i,d=w*(.11+.35*ease(t));
        const height=(.11+.04*(i%4))*w*4*t*(1-t);
        burstArt(c,'gold',Math.cos(a)*d,Math.sin(a)*d*.48-height,w*.25,t);
      }
    }
  }else if(id===45){
    const phase=age<.093?2*age/.093:2+3*unit((age-.093)/(f.duration-.093));
    if(f.reach&&!reduced){
      // Corkscrew into the same heart from each ignition point.
      const v=unit((age-.06)/.42);
      c.save();c.rotate(f.turn);
      for(let i=0;i<3;i++){
        const t=unit(v-i*.078),theta=t*1.88,r=f.reach*(1-t);
        petals(c,r*Math.cos(theta)-f.reach,r*Math.sin(theta),w*.72,t,Math.sin(t*pi)*.91);
      }
      c.restore();
    }
    if(f.impact&&!reduced){
      const open=unit(age/.26);
      for(let i=0;i<6;i++){
        const a=f.turn+i*pi/3+.52*open,r=w*.29*ease(open);
        const v=unit((age-.035*(i%3))/.58);
        burstArt(c,'fire',Math.cos(a)*r,Math.sin(a)*r*.84-48*v,w*.39,v,.74);
      }
    }
    frames(c,bloom,0,phase,0,0,w,w,fade);
    if(!reduced){
      c.save();c.rotate(f.turn);
      petals(c,(ease(u)-.6)*w*.48,-w*.15*u,w*1.04,u,.86);
      c.restore();
      const heat=(age-.093)/(f.duration-.093);
      if(heat>=0){
        const d=f.impact?1:.64;
        burstArt(c,'fire',0,0,w*d,heat);
        for(let i=0;i<4;i++){
          const a=f.turn+i*pi*.5+heat*1.12,r=w*d*.45*ease(heat);
          burstArt(c,'plum',r*Math.cos(a),r*Math.sin(a)-w*.16*heat,w*.41,heat);
        }
      }
    }
  }else if(id===52)burstArt(c,'gold',0,0,w,u,f.accent?.61:.94);
  else return false;
  return true;
}
