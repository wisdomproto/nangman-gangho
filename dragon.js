import {dragonShock} from './journey-combat.js';
import {chargeSpine} from './journey-evolution-art.js';
import {radiusFactor,directFactor} from './awakening.js';
import {solarMantle} from './link-art.js';
import {solarBite} from './links.js';
import {arts} from './codex.js';
import {dragonPose,trackDragon,releaseTime} from './dragon-rig.js';
import {pursuitCamp} from './transcendent-combat.js';
import {palmAnchor} from './forms.js';

const unit=v=>Math.max(0,Math.min(1,v));
const ease=v=>1-(1-unit(v))**3;
const smooth=v=>{const k=unit(v);return k*k*(3-2*k)};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const speed=1110;
const fx='dragon-burst';

const ahead=(p,a,d)=>({x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)});
const viable=(g,f,e)=>e&&e.hp>0&&!(e.seal>g.time)&&e.camp===f.camp&&g.mobs.includes(e);
function quarry(g,f){
  if(f.converge)f.camp=pursuitCamp(g,f.camp,f.origin,655);
  if(f.converge&&f.pass===3){
    const pack=f.converge;
    if(!viable(g,f,pack.mark)||gap(f.origin,pack.mark)>745){
      pack.mark=g.mobs.filter(e=>viable(g,f,e)&&gap(f.origin,e)<=745)
        .sort((a,b)=>Number(!!b.boss)-Number(!!a.boss)||b.hp-a.hp)[0];
    }
    return pack.mark;
  }
  let chosen,best=-Infinity;
  for(const e of g.mobs){
    if(!viable(g,f,e)||gap(f.origin,e)>745||gap(f,e)>836)continue;
    // Split the flanks and prefer fresh targets. All three may circle
    // back into the same boss when it is the only opponent left.
    const side=(e.y-f.origin.y)*Math.cos(f.heading)-(e.x-f.origin.x)*Math.sin(f.heading);
    const reserved=f.team.some(o=>o!==f&&!o.done&&!o.impactAt&&o.target===e);
    if(f.form==='focus'){
      if(e.boss)return e;
      if(!chosen||e.hp>chosen.hp)chosen=e;
      continue;
    }
    const spread=f.form==='sweep';
    const score=(e.boss&&!f.wing&&!spread?6000:0)-(reserved?2400:0)-(f.visited.has(e)?1300:0)
      -(e===f.target?500:0)+f.wing*side*(spread?1.2:.48)-Math.abs(gap(f,e)-287);
    if(score>best){chosen=e;best=score}
  }
  return chosen;
}
function dive(f,to,time,reroute=false){
  f.target=to;
  const opening=!f.pass&&!reroute;
  const a=Math.atan2(to.y-f.y,to.x-f.x),d=gap(f,to);
  const sign=f.wing||((f.pass%2)?1:-1);
  const span=opening?(f.wing?.52+.069*f.wing+d/2390:Math.min(.55,(d-8)/speed)):
    .75+.058*f.wing+Math.min(.20,d/2410);
  const seconds=reroute?Math.min(span,Math.max(.18+d/1700,f.leg.end-time)):span;
  const end=time+Math.max(.035,seconds);
  const from={x:f.x,y:f.y};
  let c1,c2;
  if(opening){
    const bow=f.wing*(145+Math.min(87,d*.22))*(f.form==='focus'?.59:f.form==='sweep'?1.22:1);
    c1=ahead(ahead(from,a,d*.28),a+Math.PI/2,bow);
    c2=ahead(ahead(from,a,d*.72),a+Math.PI/2,bow);
    f.face=Math.atan2(c1.y-f.y,c1.x-f.x);
    f.mirror=Math.cos(f.face)<-.05?-1:1;
  }else{
    // Exit on the incoming tangent. With just one foe, make a teardrop
    // turn beyond it so that the next hit really comes from another side.
    const reach=(d<130?361-44*Math.abs(f.wing):219+Math.min(99,d*.26))*(f.form==='focus'?.69:1);
    c1=ahead(from,f.dir,reach);
    const across=Math.sin(a-f.dir);
    const side=Math.abs(across)<.25?sign:Math.sign(across);
    c2=d<130?ahead(to,f.dir+side*1.99,reach*1.21):
      ahead(to,f.dir+side*1.42,reach*.84);
  }
  if(f.converge&&f.pass===3){
    const bearing=f.heading+Math.PI+f.wing*2.094;
    const bend=ahead(to,bearing+.88,310);
    f.leg={from,c1:bend,c2:ahead(to,bearing,308),start:time,end:Math.max(time+.24,f.converge.end)};
  }else f.leg={from,c1,c2,start:time,end};
}

export function launchDragon(g,origin,action,hit){
  const dir=action.a,team=[];
  const converge=action.transcendent?{end:g.time+3.48,mark:null}:null;
  action.releaseAt=g.time;
  const palm=palmAnchor(dir,g.p.ride,1);
  const wave=g.lane?.group,camp=action.target.camp;
  function school(wings,surge){
    if(g.state!=='fight'||wave!==g.lane?.group)return;
    for(const wing of wings){
      const start={x:origin.x+palm.x,y:origin.y+palm.y,s:0};
      const f=g.visual('dragon',origin,converge?5:4.05,{converge:surge?null:converge,dir,heading:dir,origin,wing,team,pass:0,visited:new Set(),
        hit,form:action.form,thunder:!!g.travel?.evolved.thunder,solar:!!action.link,group:wave,camp,start,path:[start],palm,travel:0,surge});
      const enemy=action.form!=='focus'&&!wing&&viable(g,f,action.target)?action.target:quarry(g,f);
      if(!enemy){f.done=true;continue}
      team.push(f);dive(f,enemy,g.time);
    }
  }
  school([0,-1,1],0);
  if(g.travel?.picks.has(0)){
    g.event(.17,()=>school([-.55,1.52,-1.48],1));
    g.event(.35,()=>school([.52,-.24,1.14],2));
  }
}
export function stepDragon(g,f,dt,strikeHeight){
  if(f.done)return;
  if(f.group!==g.lane?.group){f.done=true;return}
  if(f.impactAt!==undefined){trackDragon(f,g.time,g.reducedMotion);return}
  if(!viable(g,f,f.target)){
    const next=quarry(g,f);
    if(!next||g.time-f.at>(f.converge?3.56:3.22)){
      if(!f.progress){f.done=true;return}
      f.withdraw=true;f.impactAt=g.time;f.duration=g.time-f.at+.36;return;
    }
    dive(f,next,g.time,true);
  }
  const {from,c1,c2,start,end}=f.leg,e=f.target;
  const k=unit((g.time-start+dt)/(end-start)),v=1-k;
  const curve=key=>v**3*from[key]+3*v*v*k*c1[key]+3*v*k*k*c2[key]+k**3*e[key];
  const x=curve('x'),y=curve('y'),d=Math.hypot(x-f.x,y-f.y);
  if(d>.001)f.dir=Math.atan2(y-f.y,x-f.x);
  const turn=f.dir-f.face;
  f.face+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*29);
  f.x=x;f.y=y;f.travel+=d;f.progress=k;f.lift=strikeHeight(e);
  if(k<1){trackDragon(f,g.time,g.reducedMotion);return}
  const art=arts[4],first=!f.wing&&!f.pass;
  const final=f.converge?f.pass===3:f.pass===2||g.time-f.at>=3.18;
  f.visited.add(e);f.biteAt=g.time;
  if(final){f.impactAt=g.time;f.duration=g.time-f.at+.51}
  trackDragon(f,g.time,g.reducedMotion);
  const tight=f.form==='focus',wide=f.form==='sweep';
  const radius=(first?art.radius:final?237:160)*radiusFactor(4,f.form);
  const power=first?art.power:final&&f.converge?art.power*.44:art.power/(f.surge?5:4),splash=wide?.83:.61;
  const center={x,y};
  const opening=first&&wide?new Set():null;
  for(const other of g.mobs){
    if(other.hp<=0||other.seal>g.time||other.camp!==f.camp||gap(other,f)>radius+other.r)continue;
    const direct=other===e;
    if(opening&&!direct&&gap(other,f)>radius*.52+other.r)continue;
    opening?.add(other);
    f.hit(other,power*(direct?directFactor(4,f.form):splash),{origin:center,dir:direct?f.dir:undefined,
      glance:!first&&!final,wing:f.wing,pass:f.pass});
  }
  if(f.thunder&&!f.pass)dragonShock(g,center);
  if(opening){
    // The outer wave reaches the back line later. No double credit when
    // the inner wave pushes an enemy across the edge of the same strike.
    g.event(.26,()=>{
      if(g.state!=='fight'||g.lane?.group!==f.group)return;
      g.visual('dragonWave',center,.49,{radius,lift:f.lift,under:true});
      for(const other of g.mobs){
        if(opening.has(other)||other.hp<=0||other.seal>g.time||other.camp!==f.camp||
            gap(other,center)>radius+other.r)continue;
        f.hit(other,power*splash,{origin:center,wing:0,pass:0,outer:true});
      }
    });
  }
  if(final&&f.converge&&!f.converge.burst){
    f.converge.burst=true;
    g.visual('transcend',center,.68,{kind:'gold',group:f.group});
  }
  if(final&&tight)g.visual('dragonBurst',center,.43,{lift:f.lift,size:275});
  if(final&&f.solar)solarBite(g,center,f);
  g.visual('dragonWave',center,opening?.34:first?.56:.39,{radius:opening?radius*.52:radius,lift:f.lift,under:true});
  if(!final){
    g.visual('dragonBurst',center,first?.47:.34,{lift:f.lift,size:first?342:204});
    f.pass++;
    const next=quarry(g,f);
    if(next){
      dive(f,next,g.time);
      if(f.converge&&f.pass===3&&!f.converge.gather){
        f.converge.gather=true;
        g.visual('transcend',next,f.converge.end-g.time,{kind:'gather',group:f.group,pack:f.converge});
      }
    }
    else {
      if(f.solar)solarBite(g,center,f);
      f.withdraw=true;f.impactAt=g.time;f.duration=g.time-f.at+.36;
    }
  }
}

export function gatherDragon(c,action,t,ride,decal,reduced){
  const age=t-action.at,k=unit(age/action.wind);
  const after=t-(action.releaseAt??action.at+action.wind);
  const thrust=smooth((k-.68)/.32);
  const palm=palmAnchor(action.a,ride,thrust);
  const power=smooth(k*2.8)*(1-smooth((after-.044)/.19));
  if(!power)return;
  if(ride===4&&!reduced){
    const dust=unit((after+.085)/.282);
    decal(c,0,-2,125+70*dust,64,fx,4,3,1.9+dust,Math.sin(dust*Math.PI)*.92);
  }
  c.translate(palm.x+7*Math.cos(action.a),palm.y+7*Math.sin(action.a));
  c.rotate(action.a+(reduced?0:-1.8+age*7));
  const w=(43+41*k+28*ease(after/.07))*(reduced?.81:1);
  decal(c,0,0,w,w,fx,4,0,k*2+smooth((after+.02)/.078),power);
}

// Only retain the small plate and tail sprites after loading the old atlas.
export function prepareDragon(sheet){
  function cut(x,y,w,h,edge){
    const img=document.createElement('canvas');
    img.width=w;img.height=h;
    const c=img.getContext('2d');
    c.drawImage(sheet,x,y,w,h,0,0,w,h);
    // These tiny cuts are all that we need from the old black-backed
    // atlas. Decode their alpha here and skip processing the full sheet.
    const pixels=c.getImageData(0,0,w,h),p=pixels.data;
    for(let j=0;j<p.length;j+=4){
      const light=Math.max(p[j],p[j+1],p[j+2]);
      p[j+3]=light<11?0:(light-8)*2.96;
      p[j]+=Math.max(0,92-light)*.67;
    }
    c.putImageData(pixels,0,0);
    c.globalCompositeOperation='destination-in';
    for(const vertical of [false,true]){
      const fade=c.createLinearGradient(0,0,vertical?0:w,vertical?h:0);
      const t=vertical?.095:edge;
      fade.addColorStop(0,'transparent');fade.addColorStop(t,'black');
      fade.addColorStop(1-t,'black');fade.addColorStop(1,'transparent');
      c.fillStyle=fade;c.fillRect(0,0,w,h);
    }
    return img;
  }
  const plates=[cut(223,717,46,73,.25),cut(836,716,46,74,.25),cut(221,717,46,73,.25)];
  const tuft=cut(7,118,131,65,.18);
  return {plates,tuft};
}

// Each 362px cel has its own shoulder or fang pivot. Keep the eye in
// register while biting. Drawing just one skull avoids ghost teeth.
const skull=[
  [324,229,.31],[325,197,.15],[332,153,-.025],[326,132,-.135],
  [334,101,-.235],[325,198,.20],[327,218,.234],[329,211,.125]
];
const arm=[[113,116],[94,112],[96,112],[95,111]];
function cel(c,sheet,anchors,frame,size,angle,alpha){
  const d=sheet.width/4,n=Math.round(frame);
  const [x,y,tilt=0]=anchors[n],index=anchors===arm?n+8:n;
  c.save();c.rotate(angle-tilt);
  c.globalAlpha=alpha;
  c.drawImage(sheet,index%4*d+1,Math.floor(index/4)*d+1,d-2,d-2,
    -x*size/362,-y*size/362,size,size);
  c.restore();
}

function paw(c,sheet,pose,p,far,alpha){
  const {spine,age,after,size}=pose;
  const joint=spine[far?5:8];
  const spread=smooth((p-(far?.28:.42))/.49),grab=smooth((after-.018)/.084);
  const k=2*spread+grab;
  c.save();
  const x=joint.x+size*(far?.014:0);
  const y=joint.y+size*(far?-.025:.035);
  c.translate(x,y);
  const swing=.61-.62*spread+.55*grab-.29*smooth((after-.128)/.12);
  cel(c,sheet,arm,k,size*(far?.518:.695),swing+joint.a*.39+(far?.17:0),
      alpha*smooth((age-.04)/.09)*(far?.71:1));
  c.restore();
}

function drawSpine(c,art,pose,alpha,decal,reduced){
  const {plates,tuft}=art;
  const {spine,after,step}=pose;
  const end=spine.length-1,tip=spine[end];
  const flutter=reduced?0:1;
  const taper=smooth(step/9);
  const span=taper*(53+26*smooth(after/.1));
  c.save();
  c.translate(tip.x,tip.y);
  c.rotate(tip.a*(pose.solar?1:.62)-.27*flutter*Math.cos(tip.phase-.68));
  decal(c,6,0,span,49*taper,fx,4,1,1.9,alpha*taper,.88);
  c.globalAlpha=.85*alpha*taper;
  c.drawImage(tuft,-.81*span,-14*taper,span,28*taper);
  c.restore();
  // Each flame is rooted on its own vertebra, with secondary motion
  // delayed toward the tip. It streams behind the bend of the ridge.
  for(let i=3;i<end;i+=4){
    const p=spine[i],flare=flutter*Math.sin(p.phase-.45);
    const w=Math.min(1,p.r/20)*smooth((end-i)/6)*taper;
    c.save();
    c.translate(p.x,p.y);c.rotate(p.a*(pose.solar?1:.64));
    c.translate(0,-p.r*.77);c.rotate(.26+flare*.15);
    decal(c,0,0,104*w,76*w,fx,4,1,1.52+.85*flare,alpha*(pose.solar?.6:.98)*w,.91);
    c.restore();
  }
  for(let i=end;i>=0;i--){
    const p=spine[i],w=i?Math.hypot(p.x-spine[i-1].x,p.y-spine[i-1].y):step;
    const r=Math.max(3,p.r);
    c.save();c.translate(p.x,p.y);c.rotate(p.a);
    c.globalAlpha=alpha*alpha*smooth((end-i+.8)/3);
    const width=Math.max(3,w*2.75);
    c.drawImage(plates[i%3],-width/2,-r*1.35,width,r*2.7);
    c.restore();
  }
}

export function dragonWave(c,f,u,decal,reduced){
  const size=f.radius*(.35+1.91*ease(u*1.22));
  const fade=1-smooth((u-.57)/.43);
  const core=Math.min(394,size),frame=3*ease(u*.85);
  decal(c,0,-13,core,core*.68,fx,4,3,frame,fade*(reduced?.53:1));
  if(size>core&&!reduced){
    const a=fade*.68*smooth((size-core)/85);
    for(const side of [-1,1])decal(c,side*size*.318,-17,size*.43,size*.31,fx,4,3,frame,a);
  }
}

// The three pearls follow the same rig as their dragons. A ribbon winds
// over and under the spine, tightening towards the jaw on the final dive.
const pearlTone=wing=>wing<0?4:wing>0?3:0;
function scaleLight(c,f,pose,fade,decal,front){
  const {age,spine,step}=pose,colour=pearlTone(f.wing);
  const glow=fade*smooth(step/4),rush=f.pass===3?smooth(f.progress):0;
  if(glow<.015)return;
  const spin=age*9+f.wing*2.1;
  for(let i=2;i<spine.length;i+=4){
    const p=spine[i],u=i/spine.length,phase=spin+u*9.6;
    const height=Math.sin(phase);
    if((height>0)!==front)continue;
    const radius=(24-10*u)*(1-rush*.55)*Math.cos(phase);
    c.save();c.translate(p.x,p.y);c.rotate(p.a);c.translate(0,radius);
    c.rotate(.43*height);
    const len=Math.min(95,step*12+26);
    decal(c,0,0,len,46-18*u,'prism',4,colour,1.5+1.4*Math.sin(phase),glow*(.62+.33*Math.abs(height)));
    c.restore();
  }
}
export function drawDragon(c,f,t,decal,art,sheet,reduced){
  if(f.done||f.progress===undefined)return;
  const p=f.progress,landed=f.impactAt!==undefined,after=landed?t-f.impactAt:0;
  if(landed&&!f.withdraw){
    const k=unit(after/.51),size=85+219*ease(k*1.16);
    decal(c,0,-f.lift,size,size,fx,4,2,Math.min(3,k<.24?k/.24:1+2*(k-.24)/.76),
      (1-smooth((k-.58)/.42))*(reduced?.69:1));
  }
  const end=releaseTime(f);
  if(after>=end)return;
  const pose=dragonPose(f,t,reduced);
  const {jaw,size,age,pitch,spine,frame}=pose;
  const alpha=smooth(age/.05+(.6*Number(landed)));
  const fade=alpha*smooth((end-after)/.147);
  const stream=alpha*smooth((end-after-.006)/.138)*(f.surge?.72:1);
  if(f.surge&&stream>.03){
    const i=f.surge===1?3:1;
    decal(c,jaw.x-f.x,jaw.y-f.y,size*1.55,size*1.38,'dragon-burst',4,i,(age*12)%3,stream*.91);
  }
  const flow=stream*(1-smooth((age-.095)/.145));
  if(flow>.01)decal(c,f.start.x-f.x,f.start.y-f.y,72,72,fx,4,0,2.94,flow*.9);
  c.save();
  c.translate(jaw.x-f.x,jaw.y-f.y);c.rotate(f.face);c.scale(1,f.mirror);
  if(f.solar&&pose.step>2)solarMantle(c,f,pose,stream,decal,reduced,false);
  if(!f.solar&&!reduced&&pose.step>2){
    const mid=spine[Math.floor(spine.length*.54)];
    c.save();c.translate(mid.x,mid.y);c.rotate(mid.a*.55);
    const size=Math.min(190,pose.step*15);
    decal(c,0,0,size,size*.62,fx,4,1,2.2+.69*Math.sin(age*23),.87*stream,.86);
    c.restore();
  }
  c.imageSmoothingQuality='medium';
  if(f.converge&&!reduced)scaleLight(c,f,pose,stream,decal,false);
  paw(c,sheet,pose,p,true,fade);
  drawSpine(c,art,pose,stream,decal,reduced);
  cel(c,sheet,skull,frame,size,pitch,fade);
  paw(c,sheet,pose,p,false,fade);
  if(f.thunder)chargeSpine(c,f,pose,stream,reduced);
  if(f.solar&&pose.step>2)solarMantle(c,f,pose,stream,decal,reduced,true);
  if(f.converge){
    if(!reduced)scaleLight(c,f,pose,stream,decal,true);
    const charge=smooth((p-.74)/.26),tone=pearlTone(f.wing);
    const r=18+8*charge,light=(reduced?.54:1)*fade;
    c.save();c.rotate(pitch);c.translate(11*(1-charge),2);
    decal(c,0,0,r*3,r*3,'prism',4,12+tone,1.32+.71*Math.cos(age*17),light);
    decal(c,0,0,r,r,'nine-suns',4,0,1.5+1.4*Math.sin(age*12),light);
    c.restore();
  }
  if(!reduced){
    const flash=smooth((p-.63)/.37)*(1-smooth(after/.082));
    decal(c,-4,7,55+flash*41,55+flash*41,fx,4,0,2.98,fade*flash*.79);
  }
  c.restore();
}

export function dragonBurst(c,f,u,decal){
  const size=Math.min(302,f.size)*(.26+.74*ease(u));
  decal(c,0,-f.lift,size,size,fx,4,2,Math.min(3,u*3.6),1-smooth((u-.42)/.58));
}
export function dragonContact(c,f,u,decal){
  const size=f.size*.53;
  c.translate(0,-f.lift);c.rotate(f.dir);
  const fade=1-smooth((u-.18)/.62);
  // A spark at each victim, followed by a spray in the knockback direction.
  // Only the primary point has a full-size explosion.
  decal(c,0,0,size,size,fx,4,0,3,1-smooth(u/.41));
  if(fade>0){
    c.translate(54*ease(u*1.4),0);
    decal(c,0,0,size*1.11,size*.68,fx,4,2,2+smooth(u*1.3),fade*.94);
  }
}

// Paired dragons climb from the heels, bow outward at the shoulders, then
// look up. Animate the spine in the same coordinates as the jaw and mane.
export function drawTwinMantle(c,x,y,t,still,decal,art,sheet){
  if(!art||!sheet)return;
  t=still?.55:t;
  c.save();c.translate(x,y);
  const wave=t*2.9;
  for(const side of [-1,1]){
    const a=wave+.45*side;
    c.save();c.scale(.47*side,.47);
    const jawX=138+8*Math.cos(a),jawY=-137+13*Math.sin(a);
    const pitch=-.5+.22*Math.sin(a+.2);
    const neckX=jawX-49*Math.cos(pitch),neckY=jawY-49*Math.sin(pitch);
    const spine=[];
    for(let i=0;i<=18;i++){
      const u=i/18,v=1-u,phase=a-u*3.65;
      const x=neckX*v**3+3*u*v*v*(29+18*Math.sin(phase))+
        3*v*u*u*(163+21*Math.cos(phase))+u**3*(19+12*Math.sin(phase));
      const y=neckY*v**3-3*u*v*v*91-3*v*u*u*47-u**3*(10+5*Math.cos(phase));
      const prev=spine.at(-1);
      spine.push({x,y,a:i?Math.atan2(prev.y-y,prev.x-x):pitch,r:15-11*u,phase});
    }
    decal(c,neckX,neckY,144,148,'dragon-burst',4,0,2.45+.45*Math.cos(a),.62);
    drawSpine(c,art,{spine,step:9,after:0},.94,decal,still);
    c.translate(jawX,jawY);
    cel(c,sheet,skull,[0,1,2,3,4,3,2,1][Math.floor(t*5)%8],91,pitch,1);
    c.restore();
  }
  for(let i=0;i<10;i++){
    const u=(t*.68+i*.31)%1;
    const h=7+9*Math.sin(Math.PI*u);
    decal(c,(i%2?1:-1)*(30+19*Math.sin(i*2.56+u*2)),-u*79,h,h,'dragon-burst',4,0,2.8,.86*Math.sin(Math.PI*u));
  }
  c.restore();
}
