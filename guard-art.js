import {rider,shadow} from './actors.js';
import {poseTrack} from './choreography.js';
import {burstArt,frames,storm} from './impact-art.js';
import {hd} from './hd-effects.js';
import {damageText} from './damage-art.js';
import {breakSeconds,finishers} from './guard-break.js';

const unit=x=>Math.min(1,Math.max(0,x)),mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{const u=unit(x);return u*u*(3-2*u)};
const ramp=(t,start,end)=>smooth((t-start)/(end-start));
const arch=(t,start,end)=>Math.sin(Math.PI*unit((t-start)/(end-start)));
const hue=['#40dcca','#26eee3','#ff6e26','#985bff'];
const lastBeat=move=>finishers[move.path].beats.at(-1)[0];
const tail=f=>ramp(f.age,finishers[f.path].span-.23,finishers[f.path].span);
const weight=f=>ramp(f.age,0,.225)*(f.lethal?1:1-tail(f));

export function stoop(e,t){
  const left=e.brokenUntil-t;
  return left>0?ramp(breakSeconds-left,0,.09)*unit(left/.17):0;
}
export function brokenArt(c,b,t,quiet){
  const age=breakSeconds-(b.brokenUntil-t),x=b.x,y=b.y,w=b.size;
  const k=stoop(b,t);
  if(!quiet&&age<.46){
    const v=age/.46;
    burstArt(c,'gold',x,y-.48*w,256,v);
    for(const d of [-1,1])burstArt(c,'fire',x+77*d*v,y-8,92,v,.83);
  }
  for(let i=0;i<3;i++){
    const a=2*Math.PI*i/3+(quiet?0:age*6.3);
    burstArt(c,'gold',x+.46*w*Math.sin(a),y-w*.88-9+9*Math.cos(a),49,.085+.046*Math.cos(a),k);
  }
}
export function finishView(f,rect){
  if(f.short)return rect;
  const {x,y,vw,vh}=rect,b=f.target,t=f.age,u=t-lastBeat(f),k=weight(f);
  const pulse=unit(1-Math.abs(u-.035)/.16);
  const width=mix(vw,Math.max(414,vw/vh*402)-23*pulse,k),height=width*vh/vw;
  // Stay on the defeated chief as the hero lands. A surviving boss
  // still hands the camera back to the regular battlefield.
  const end=f.lethal?tail(f):0;
  const pan=mix([-47,-39+94*ramp(t,.22,.49),-42,-69][f.path],-16,end)*f.dir;
  const shake=f.shake?unit(1-u/.22)*(u>=0?7:0):0;
  return {vw:width,vh:height,
    x:mix(x+vw*.5,b.x+pan,k)-width*.5+shake*Math.sin(u*143),
    y:mix(y+vh*.5,b.y-mix(f.path===3?60:30,22,end),k)-height*.5+shake*Math.cos(u*113)};
}

// Motion keys sample the skin's attack drawings. Movement and afterimages
// use the same clock as the registered damage beats in guard-break.js.
const sword=[
  [0,'draw'],[.09,'block',-5,0,-.12],[.19,'rise',-7,6,-.19],
  [.275,'chop',3,10,.1],[.32,'thrust',13,6,.19],[.42,'chop',9,0,.18],
  [.5,'thrust',10,1,.08],[.605,'rise',-1,4,-.1],[.68,'draw',0,2],
  [.756,'block',-2,0,-.13],[.954,'block',-3,0,-.16],[1.105,'draw',-3,1,-.06],
  [1.168,'block',-3],[1.211,'drive',4,0,.13],[1.265,'tuck',5,3,.07],
  [1.33,'wings',0,1,-.14],[1.372,'chop',4,0,.09],[1.409,'draw']
];
const fist=[[0,'guard'],[.076,'block',-3],[.138,'drive',6,5,.14],[.203,'guard',-5]];
for(let i=0;i<7;i++){
  const hit=finishers[2].beats[i][0];
  fist.push([hit,i%2?'hook':'jab',13,2,i%2?-.09:.16],[hit+.042,i%2?'guard':'block',-3,0,-.11]);
}
fist.push([.81,'smash',7,8,-.06],[.88,'tuck',0,3,-.14],[.935,'lift',-3,5,-.18],
  [.99,'high',0,9,-.15],[1.037,'lower',8,4,.12],[1.06,'floor',14,0,.17],[1.236,'land',6],[1.34,'guard']);
const tao=[
  [0,'seal'],[.105,'open',-4,0,-.1],[.213,'wings',0,6],[.298,'point',9,1,.08],
  [.36,'guide',7,4],[.434,'aim',0,3,-.07],[.555,'sky',0,6,-.13],[.735,'sky',-3,11,-.09],
  [.858,'wings',-2,5,-.06],[.94,'chamber',-4,0,-.13],[.997,'double',13,0,.13],
  [1.09,'press',10,0,.18],[1.225,'open',-2,2,-.06],[1.372,'seal']
];
const novice=[[0,'draw'],[.13,'rise',0,7,-.15],[.26,'chop',6,5,.12],[.32,'thrust',12,2,.14],
  [.452,'draw',-3],[.528,'rise',0,4,-.19],[.59,'chop',11,3,.18],[.709,'thrust',5],[.84,'draw']];
const tracks=[novice,sword,fist,tao];

function step(f,t){
  const d=(f.origin.x-f.target.x)*f.dir;
  if(f.short)return {x:d,y:f.origin.y-f.target.y,air:0};
  const back=ramp(t,finishers[f.path].span-.234,finishers[f.path].span);
  let x,air=0;
  if(f.path===1){
    x=-129+262*ramp(t,.205,.452);
    air=18*arch(t,.186,.464);
  }else if(f.path===2){
    x=-132+68*ramp(t,.089,.227)-15*arch(t,.808,1.05);
    air=72*arch(t,.8,1.06);
  }else x=f.path===3?-154:-115+44*ramp(t,.137,.31);
  const k=ramp(t,0,.166)*(1-back);
  return {x:mix(f.lethal?-106:d,x,k),y:(f.lethal?6:f.origin.y-f.target.y)*(1-k),
    air:air+(f.path===1?64:19)*Math.sin(Math.PI*back)};
}
function actor(c,g,f,t,opacity=1,ghost=false){
  const {x,y,air}=step(f,t);
  const returning=f.path===1&&t>=1.168&&t<1.372;
  const face=returning?(t<1.211||t>=1.33?Math.PI*.5:Math.PI):0;
  const m=poseTrack(tracks[f.path],face,t);
  if(!ghost)shadow(c,x,y,31-air*.125);
  c.save();c.translate(x,y-air);c.globalAlpha=opacity;
  rider(c,g.p.skin,4,t,face,0,false,m);
  if(f.path===1&&!ghost&&t>.73&&t<.95){
    const v=(t-.73)/.22;
    streak(c,18-16*v,-29,.22,76,26,v);
    spark(c,12-13*v,-29,29,'#ffdc91',arch(v,0,.8));
  }
  c.restore();
}
function spark(c,x,y,r,color,opacity){
  if(opacity<.01)return;
  const fill=c.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,'#fffbe8');fill.addColorStop(.17,color);fill.addColorStop(1,color+'00');
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=opacity;c.fillStyle=fill;
  c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}

function streak(c,x,y,rotation,length,h,v,alpha=1){
  if(v<0||v>=1)return;
  c.save();c.translate(x,y);c.rotate(rotation);
  const fade=alpha*unit(4*v+.3)*unit((1-v)*3);
  if(!hd(c,'ink0',v,0,0,length,h,fade))frames(c,'edge-flow',3,v*5,0,0,length,h,fade);
  c.restore();
}

function blades(c,f,t,decal){
  const novice=f.path===0;
  if(novice){
    for(let i=0;i<2;i++){
      const u=(t-finishers[0].beats[i][0]+.096)/.37;
      if(u<0||u>=1)continue;
      c.save();c.translate(-12,-42);c.scale(1,i?1:-1);c.rotate(-.63);
      frames(c,'edge-flow',0,5*u,0,0,228,214,1);
      decal(c,0,0,246,105,'sword-aura',4,3,3*u,unit((1-u)*4));c.restore();
    }
    return;
  }
  // Cut through, hold the blade, then let the delayed cuts fracture on
  // successive beats as the hand comes back to the scabbard.
  const k=(t-.182)/.42;
  if(k>=0&&k<1){
    const reach=unit(k*1.55),span=272*reach;
    frames(c,'edge-flow',3,5*k,-132+span*.5,-46-11*Math.sin(k*Math.PI),span+33,118,1);
    streak(c,-132+span*.5,-41,-.03,span+20,88,k);
  }
  if(t>1.177&&!f.short){
    const phase=(t-1.177)/.24;
    frames(c,'edge-flow',0,phase*5,1,-46,253,160,.55*(1-phase));
  }
  if(t>.32&&t<.81){
    const u=(t-.32)/.49;
    const flare=Math.sin(Math.PI*u);
    c.save();c.translate(0,-43);c.rotate(-.33);
    decal(c,0,0,212,34,'sword-aura',4,3,.65+u,flare*.86);
    c.restore();
    spark(c,138,-35,57,'#8bfff2',flare*.71);
  }
  const v=t-.786;
  if(v>=0&&v<.48){
    burstArt(c,'gold',137,-31,116,v/.32,.96);
    // Two intersecting fans. Each channel opens along its own trajectory.
    for(let j=0;j<6;j++){
      const u=(v-(j>>1)*.055-(j%2)*.022)/.303;
      if(u<0||u>=1)continue;
      const side=j%2?1:-1;
      const delta=(j>>1)-1,ang=side*(.73+delta*.21);
      c.save();c.translate(0,-43+delta*17);c.rotate(ang);
      c.scale(j%2===0?1:-1,1);
      const d=(ramp(u,0,.6)-.5)*90;
      if(j===2||j===3){
        decal(c,d,0,368,89,'sword-aura',4,3,u*3,unit((1-u)*3));
      }else streak(c,d,0,0,322,115,u);
      c.restore();
    }
  }
  const u=(t-.966)/.406;
  if(u>=0&&u<1){
    c.save();c.translate(2,-38);c.rotate(.05);
    frames(c,'edge-flow',0,5*u,0,0,296,266,.92);
    c.restore();
  }
}

function fists(c,f,t,height){
  for(let i=0;i<8;i++){
    const u=(t-finishers[2].beats[i][0]+.061)/.173;
    if(u<0||u>1)continue;
    const angle=i===7?-1.12:i%2?.32:-.41;
    const start=-56+(i%2?6:0);
    c.save();c.translate(start,-34-(i%2?19:0));c.rotate(angle);
    const x=13+65*ramp(u,0,.61);
    frames(c,'hand-forms',i%3===1?0:1,u*5,x,0,91,81,unit((1-u)*3));
    c.restore();
  }
  const p=(t-.952)/.318;
  if(p>=0&&p<1){
    const fall=ramp(p,0,.39);
    c.save();c.translate(-19+20*fall,-114+101*fall);c.rotate(.38);
    frames(c,'hand-forms',1,p*5,0,0,171,186,unit((1-p)*4));
    c.restore();
  }
  const k=(t-1.06)/.428;
  if(k<0||k>=1)return;
  // Erupt outwards from the fist's contact point, following gravity.
  const limit=f.short?3:9;
  for(let j=0;j<limit;j++){
    const side=j%2?1:-1;
    const v=unit((k-.016*j)*1.23);
    const x=side*(34+(98+j*6)*v),y=-4-(31+j%4*23)*4*v*(1-v);
    burstArt(c,j%3?'fire':'gold',x,y,62+j%3*24,v,.85);
  }
  for(const d of [-1,1]){
    c.save();c.translate(d*(28+104*ramp(k,0,.71)),-14);c.scale(d,1);
    frames(c,'hand-forms',1,k*5,0,0,142,96,unit((1-k)*2));c.restore();
  }
  spark(c,0,-height*.16,138,'#ff6e12',.93*unit(1-k*2.7));
}

const handTips=[[0,0],[0,0],[15,-71],[24,-55],[31,-39],[35,-26]];
function thunder(c,f,t,height){
  if(t>=.297&&t<.855){
    const m=poseTrack(tao,0,t);
    const tip=handTips[m.frame];
    const hand=step(f,t);
    const x=hand.x+m.x+tip[0],y=hand.y+m.y+tip[1];
    const dx=-x,dy=-height-y,u=(t-.297)/.558;
    const length=Math.hypot(dx,dy)*ramp(t,.297,.36);
    c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
    storm(c,3,length*.5,0,length,63,.06+.63*u,unit((1-u)*4));
    c.restore();
    spark(c,x,y,26,'#6ad8ff',unit((1-u)*3));
  }
  for(const side of [-1,1]){
    const start=side<0?.555:.7,v=(t-start)/.28;
    if(v<0||v>=1)continue;
    c.save();c.translate(0,-height+8);c.rotate(side*.41);
    storm(c,1,0,0,234,139,v,.9);c.restore();
  }
  if(t<.945)return;
  const k=(t-.945)/.517;
  if(k>=1)return;
  const width=100+130*arch(k,.03,.64),len=398;
  const drop=118*(1-ramp(k,0,.154));
  const n=f.short?1:3;
  for(let i=0;i<n;i++){
    c.save();c.translate(0,-drop);c.rotate([0,-.19,.19][i]);
    const u=k-.05*i;
    if(i===0){
      if(!hd(c,'bolt',u,0,-.465*len,width,len,1))storm(c,1,0,0,len,width,u);
    }else storm(c,1,0,0,len*.82,width*.88,u,.91);
    c.restore();
  }
  const v=(t-1.025)/.46;
  if(v>=0&&v<1){
    for(const d of [-1,1])storm(c,3,d*77,-16,158,114,v,.96);
    if(!hd(c,'nova',v,0,-17,261,207,.88))burstArt(c,'violet',0,-17,231,v);
    spark(c,0,-32,149,'#6644ff',unit(1-v*2));
  }
}

function ground(c,f,t,air){
  const u=(t-lastBeat(f))/.44;
  if(f.path===2&&u>=0&&u<1){
    if(!hd(c,'crater',u,0,0,358,154,1))burstArt(c,'fire',0,0,251,u);
  }else if(f.path===3&&t>.201&&t<1.112){
    const v=(t-.201)/.911;
    frames(c,'qi-currents',1,v*13%6,0,0,230,84,unit(v*5)*unit((1-v)*6),true);
    for(const side of [-1,1]){
      const a=v*7+side*Math.PI*.5,x=Math.sin(a)*77;
      storm(c,1,x,3,air+61,83,(v*2+(side>0?.5:0))%1,.79);
    }
    spark(c,0,-air-39,114,'#652bbd',.53);
  }
}

function sparks(c,f,t){
  for(let i=0;i<f.hit;i++){
    const age=t-finishers[f.path].beats[i][0],last=i===finishers[f.path].beats.length-1;
    const u=age/(last?.384:f.path===2?.148:.215);
    if(u<0||u>=1)continue;
    const pos=opponent(f,t-age);
    const size=last?234:(f.path===2?92:119);
    const x=pos.x+(last?0:10*Math.sin(4*i)),y=-pos.air-38+(last?0:11*Math.cos(4*i));
    burstArt(c,['jade','jade','fire','violet'][f.path],x,y,size,u,.92);
    burstArt(c,'gold',x,y,size*.62,u*1.22,.92);
    if(last)spark(c,x,y,147,hue[f.path],.77*unit(1-u*3));
  }
}

function opponent(f,t){
  const n=finishers[f.path].beats;
  const v=t-lastBeat(f);
  let air=0,x=0,tilt=0;
  if(f.short)return {air,x,tilt};
  if(f.path===3)air=106*ramp(t,.317,.683)*(1-ramp(t,.923,1.046))+6*arch(t,.707,.913);
  if(f.path===2)air=39*arch(t,.79,1.06);
  if(v>=0){
    x=(f.path===1?-1:1)*25*arch(v,0,.38);
    air+=24*arch(v,0,.31);tilt=.24*arch(v,0,.29);
  }else{
    for(let i=0;i<n.length;i++){
      const h=arch(t,n[i][0],n[i][0]+.095);
      x+=h*8;tilt+=h*(i%2?.13:-.13);
    }
  }
  return {air,x,tilt};
}

// Keep the fight's camera, terrain, costume and actual opponent in the cut.
// Everything below is sampled relative to that opponent's feet.
export function drawFinish(c,g,rect,foe,decal,lettering){
  const f=g.lane.finishing,b=f.target,t=f.age,role=f.path;
  const {x,y,vw,vh}=rect;
  const fade=weight(f),hit=t-lastBeat(f);
  const shade=c.createRadialGradient(b.x,b.y-40,20,b.x,b.y-40,vw*.76);
  shade.addColorStop(0,['#02454c','#023039','#48161d','#2c125c'][role]);
  shade.addColorStop(1,'#10091e');
  c.save();c.globalAlpha=fade*(f.short?.23:.81);c.fillStyle=shade;c.fillRect(x,y,vw,vh);c.restore();
  c.save();c.translate(b.x,b.y);c.scale(f.dir,1);
  const p=opponent(f,t);
  if(!f.short){
    spark(c,0,-22,188,hue[role],.22*fade);
    ground(c,f,t,p.air);
    if(role===1||t<.26||tail(f)>0){
      for(let i=4;i>0;i--){
        const v=t-i*.026;if(v<0)continue;
        const q=step(f,v),at=step(f,t);
        const alpha=unit(Math.abs(at.x-q.x)/39)*(.44-i*.079);
        if(alpha>.01)actor(c,g,f,v,alpha,true);
      }
    }
    if(role===2&&t>.114&&t<.97){
      frames(c,'qi-currents',2,t*13%6,-65,-30,134,66,.55,true);
      burstArt(c,'fire',-60,-35,111,(t*5)%1,.78);
    }
  }
  const lift=unit(p.air/32);
  shadow(c,p.x,0,b.size*(.36-lift*.13));
  c.save();c.translate(p.x,-p.air);c.rotate(p.tilt);
  // The boss straightens as it leaves the ground. Do not mutate its
  // collision position or interrupt the actor's own elemental effects.
  foe(c,{...b,x:0,y:0,hp:b.max,hurt:0,recoil:null,angle:Math.PI,invaded:false,
    brokenUntil:p.air>10?0:g.time+1},g.time+t*.19,[]);
  c.restore();
  if(t<.24)burstArt(c,'gold',step(f,t).x,-40,127,t/.25,.91);
  if(role<2)blades(c,f,t,decal);
  if(role===2)fists(c,f,t,b.size);
  if(role===3)thunder(c,f,t,p.air+40);
  sparks(c,f,t);
  actor(c,g,f,t);
  c.restore();
  if(g.p.damageNumbers!==false&&f.total>0){
    const delta=t-finishers[role].beats[f.hit-1][0];
    c.save();c.globalAlpha=unit((1-tail(f))*1.6);
    const scale=f.short?1:1+.14*arch(delta,0,.132);
    const yText=b.y+84-(hit>=0?16*unit(hit*3):0);
    lettering(c,damageText(f.total,b.label?.roll),b.x,yText,(hit>=0?32:24)*scale,hit>=0?'#ffe576':'#fff8e8','#361423');
    if(f.hit>1)lettering(c,f.hit+' 연격',b.x,yText+25,18,'#ffddb2','#512124');
    c.restore();
  }
}
