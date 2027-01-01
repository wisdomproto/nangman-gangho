import {limits} from './field-performance.js';
import {atlas,rider} from './actors.js';
import {frames,burstArt} from './impact-art.js';
import {poseTrack} from './choreography.js';
import {tranceStyles,socket} from './trance.js';

const unit=x=>Math.max(0,Math.min(1,x));
const ease=x=>unit(x)**2*(3-2*unit(x));
const sheets=['qi-currents','trance-sword','trance-fist','trance-storm'];
export const tranceSheet=path=>sheets[path];
const hues=['jade','ice','fire','violet'];

// The lightning enters through a burning seal. Feather the sky end once
// per atlas so lower targets never show a flat cut across the bolt.
let stormStrip;
function skySheet(art){
  if(!stormStrip){
    const layer=document.createElement('canvas');
    layer.width=art.width;layer.height=340;
    const ctx=layer.getContext('2d');
    ctx.drawImage(art,0,-342);
    const soft=ctx.createLinearGradient(0,0,0,88);
    soft.addColorStop(0,'#fff0');soft.addColorStop(.44,'#fff6');soft.addColorStop(1,'#fff');
    ctx.globalCompositeOperation='destination-in';ctx.fillStyle=soft;
    ctx.fillRect(0,0,layer.width,layer.height);
    stormStrip=layer;
  }
  return stormStrip;
}
// Painted at 384 x 341 per cel. Sample the authored rows independently,
// including the narrow top gutter above the bolts on the storm sheet.
function ink(c,path,row,phase,x,y,w,h,angle=0,alpha=1,flip=1){
  const art=atlas[sheets[path]];
  if(!art||alpha<.01)return;
  const bounds=path===3?[0,342,682,1024]:[0,341,683,1024];
  const bolt=path===3&&row===1,source=bolt?skySheet(art):art;
  const sy=bolt?1:bounds[row]+1,sh=bounds[row+1]-bounds[row]-2;
  const f=unit(phase)*3,i=Math.floor(f),k=f-i;
  c.save();c.translate(x,y);c.rotate(angle);
  if(flip<0)c.scale(-1,1);
  const opacity=c.globalAlpha*alpha;
  if(k<.99){
    c.globalAlpha=opacity*(1-k);
    c.drawImage(source,i*384+1,sy,382,sh,-w/2,-h/2,w,h);
  }
  if(k>.01){
    c.globalAlpha=opacity*k;
    c.drawImage(source,(i+1)*384+1,sy,382,sh,-w/2,-h/2,w,h);
  }
  c.restore();
}
export function tranceBadge(canvas,path){
  const c=canvas.getContext('2d'),w=canvas.width;
  c.setTransform(w/100,0,0,w/100,0,0);c.clearRect(0,0,100,100);
  c.imageSmoothingQuality='high';
  if(path===0)frames(c,'qi-currents',0,3,50,49,138,132,1);
  if(path===1)ink(c,1,0,.67,51,47,135,121,-.81);
  if(path===2)ink(c,2,0,1,45,47,132,104,-.42);
  if(path===3)ink(c,3,0,.67,52,44,121,110);
}

const opening=[
  [[0,'open',-6],[.09,'chamber',-8,3,-.12],[.21,'wings',0,12],[.28,'double',15,3,.15],[.43,'open',5,0,.08],[.5,'guard']],
  [[0,'draw',-7,0,-.07],[.09,'rise',-12,6,-.2],[.19,'sky',0,28,-.12],[.26,'guide',9,21,.1],[.31,'point',17,9,.19],[.41,'thrust',10,1,.1],[.5,'draw']],
  [[0,'guard',-5],[.07,'tuck',-11,-3,-.11],[.15,'claw',-6,4,-.16],[.23,'drive',1,7],[.28,'jab',19,0,.23],[.36,'guard',3,-1],[.41,'hook',13,10,.18],[.5,'guard']],
  [[0,'seal',-4],[.11,'sky',0,12,-.1],[.20,'wings',0,27,-.12],[.28,'toss',6,24,.04],[.34,'guide',12,17,.2],[.45,'point',7,8,.1],[.5,'seal']]
];
const combos=[
  [[0,'chamber',-6],[.09,'push',15,5,.17],[.23,'open',3],[.33,'guard']],
  [[0,'draw',-8,0,-.1],[.064,'rise',0,10,-.13],[.1,'chop',16,3,.22],[.2,'thrust',11,0,.13],[.3,'draw']],
  [[0,'guard',-6,-2],[.075,'drive',6,4],[.10,'jab',15,0,.21],[.17,'tuck',-4,-2],[.23,'hook',13,9,.19],[.32,'guard']],
  [[0,'seal',-3,5],[.07,'toss',3,13,-.1],[.12,'aim',6,9,.1],[.18,'point',10,5,.14],[.32,'seal']]
];
const finales=[
  [[0,'wings',0,13],[.11,'double',16,1,.14],[.36,'open',1,2]],
  [[0,'sky',-7,22,-.12],[.09,'rise',1,31,-.2],[.19,'chop',15,-2,.27],[.29,'thrust',11,0,.15],[.47,'draw']],
  [[0,'tuck',-7,-4,-.13],[.08,'hook',12,14,.13],[.17,'lift',7,23,-.12],[.24,'high',3,31],[.34,'press',11,5,.19],[.4,'floor',12,-4,.23],[.55,'guard']],
  [[0,'sky',0,21,-.06],[.13,'wings',0,30],[.27,'seal',-5,22],[.36,'double',12,9,.12],[.53,'open',3,0]]
];
export function trancePose(g,time=g.time){
  const a=g.trance?.active;
  if(!a||g.state!=='fight'||g.hero.dash||g.lane?.riposte)return null;
  const age=time-a.at,beat=time-a.beat+.094;
  if(age>=0&&age<.5)return poseTrack(opening[a.path],a.face,age);
  if(a.finale&&time>=a.finale&&time<a.finale+.55)
    return poseTrack(finales[a.path],a.face,time-a.finale);
  if(beat<0||beat>.30||a.until-time<.34)return null;
  return poseTrack(combos[a.path],a.face,beat);
}
export function tranceView(g,rect){
  const a=g.trance?.active;
  if(!a||g.state!=='fight'||g.reducedMotion||g.peek||g.dock||g.lane?.parry||g.lane?.finishing||g.lane?.fury)return rect;
  const t=g.time-a.at,left=a.until-g.time;
  const breath=ease(t/.16)*(1-ease((t-.19)/.44));
  const close=a.finale?ease((g.time-a.finale)/.17)*ease(left/.47):0;
  const k=.187*breath+.028*ease(t/.14)*ease(left/.52)+.072*close;
  return {x:rect.x+(g.hero.x-rect.x)*k,y:rect.y+(g.hero.y-48-rect.y)*k,vw:rect.vw*(1-k),vh:rect.vh*(1-k)};
}

export function tranceLight(c,g,rect){
  const a=g.trance.active,{x,y,vw,vh}=rect,h=g.hero;
  const t=g.time-a.at,left=a.until-g.time;
  const fade=ease(left/.46),flare=1-ease((t-.16)/.64),style=tranceStyles[a.path];
  c.save();
  const light=c.createRadialGradient(h.x,h.y-40,10,h.x,h.y-40,Math.max(vw,vh)*.62);
  light.addColorStop(0,style.color+'4a');
  light.addColorStop(.33,['#003534b0','#051e52bf','#4d1111b8','#24033ebf'][a.path]);
  light.addColorStop(1,'#0b061de6');
  c.globalAlpha=fade*(g.reducedMotion?.4:.45+flare*.54);
  c.fillStyle=light;c.fillRect(x,y,vw,vh);
  c.restore();
}

function orbit(c,g,a,t,fade){
  const path=a.path,h=g.hero,ride=g.p.ride,y=h.y-(ride===4?36:58);
  const quiet=g.reducedMotion;
  if(path===2){
    for(const side of [-1,1]){
      const k=(t*1.8+(side>0?.5:0))%1;
      ink(c,2,2,.19+.64*k,h.x+side*48,y-6,132,149,side*.19,fade*(.46+.35*Math.sin(k*Math.PI)),side);
    }
  }else if(path===1||path===3){
    const swords=path===1,n=swords?18:8;
    for(let i=0;i<n;i++){
      if(quiet&&i%2)continue;
      const p=socket(path,h,t,i,ride),lift=ease((t-(i%9)*.013)/.16);
      const z=a.shots.find(z=>z.mark===i&&g.time>=z.start);
      const reform=z?ease((g.time-z.start-.16)/.21):1;
      const k=lift*reform,cycle=Math.sin(t*6+i*1.2);
      const x=h.x+(p.x-h.x)*(.64+.36*k),py=p.y+(1-k)*41;
      if(swords)ink(c,1,0,.13+.11*cycle,x,py,i<9?64:77,54,p.dir,fade*k*(i<9?.88:.68));
      else ink(c,3,0,.27+.24*cycle,x,py,44+cycle*4,50+cycle*4,p.dir,fade*k);
    }
  }else frames(c,'qi-currents',0,t*14,h.x,y-6,182,150,fade*.83,true);
  if(t<.46)burstArt(c,hues[path],h.x,y,238,t/.46,quiet?.32:.92);
  if(quiet)return;
  // Directional echoes are sampled from the real outfit and eight-way pose bank.
  const age=t<.5?t-.22:g.time-a.beat+.02;
  if(age>0&&age<.17){
    for(let i=limits(g.visualLevel).ghosts;i>0;i--){
      const motion=trancePose(g,g.time-.034*i);
      if(!motion)continue;
      c.save();c.globalAlpha=(1-age/.17)*.27;
      c.translate(h.x-i*13*Math.cos(a.face),h.y-i*10*Math.sin(a.face)-(ride===4?0:24));
      rider(c,g.p,4,g.time,motion.facing,0,false,motion,true);
      c.restore();
    }
  }
}

// Quadratic flight and its tangent use the same moving endpoint as combat.
// Place the blade tip, fist knuckles or the paper seal on the contact point.
function flight(c,path,z,u,x,y,alpha){
  const f=z.from,dx=x-f.x,dy=y-f.y,side=z.side;
  const k=path===3?u:u*u*.68+.32*u;
  const bend=path===1?59: path===3?76:17;
  const bx=-Math.sin(z.dir)*bend*side,by=Math.cos(z.dir)*bend*side-(path===3?90:0);
  const px=f.x+dx*k+bx*2*k*(1-k),py=f.y+dy*k+by*2*k*(1-k);
  const tangent=Math.atan2(dy+by*(2-4*k),dx+bx*(2-4*k));
  const turn=tangent-f.dir;
  const dir=tangent-Math.atan2(Math.sin(turn),Math.cos(turn))*(1-ease(u/.38));
  const boost=z.final?1.24:1;
  if(path===3){
    ink(c,path,0,u,px,py,60*boost,73*boost,dir+1.28*ease(u/.38)+side*1.56*Math.sin(Math.PI*u),alpha);
    return;
  }
  const w=(path===1?79+u*49:108+u*68)*boost;
  const tip=w*.385*ease(u*2);
  const ax=px-tip*Math.cos(dir),ay=py-tip*Math.sin(dir);
  if(path===0){
    c.save();c.translate(ax,ay);c.rotate(dir);
    frames(c,'edge-flow',0,u*4,0,0,w,w*.75,alpha);
    c.restore();
  }else ink(c,path,0,u,ax,ay,w,w*.78,dir,alpha);
}
function strike(c,path,z,time,quiet){
  const u=(time-z.start)/(z.hit-z.start);
  if(!z.from||u<0)return;
  const x=z.x,y=z.y-Math.max(18,z.target.size*.43);
  const age=time-z.hit,k=unit(age/.43),power=z.final?1.28:1;
  const fade=1-ease((k-.61)/.39);
  if(!z.done){
    if(!quiet&&u>.18)flight(c,path,z,u-.17,x,y,.23);
    flight(c,path,z,u,x,y,1);
    if(path!==3||age<-.064)return;
  }
  if(path===1){
    ink(c,1,1,.15+.85*ease(k*1.37),x,y,163*power,135*power,z.dir+.52*z.side,fade*.86,z.side);
    ink(c,1,2,unit(.08+k*1.4),x,y,126*power,113*power,z.dir*.44,fade);
  }else if(path===2){
    const l=165*power;
    ink(c,2,1,unit(.14+1.01*k),x,z.y-l*.25,l*1.24,l,0,fade,z.side);
    if(z.side<0||z.final)ink(c,2,2,.09+.91*k,x+z.side*l*.2,z.y-l*.47,l,l,0,fade*.89,z.side);
  }else if(path===3){
    // A thin leader precedes the hit. The white column blooms on the damage tick.
    const l=294*power;
    if(age<.24){
      const top=z.y-l*.81,alpha=1-ease((age-.09)/.15);
      ink(c,3,1,age<0?.33*ease(1+age/.064):.333+.667*ease(age/.24),
        x,z.y-l*.425,158*power,l,0,alpha,z.side);
      const seal=unit((age+.064)/.295);
      ink(c,3,0,.42+seal*.58,x,top,74*power,78*power,-.33*z.side,alpha);
      burstArt(c,'violet',x,top,121*power,seal,.94);
    }
    if(age>=0)ink(c,3,2,unit(.12+1.09*k),x,z.y-49*power,175*power,139*power,0,fade,z.side);
  }else{
    burstArt(c,'jade',x,y,162*power,k);
    c.save();c.translate(x,y);c.rotate(z.dir+.5);c.scale(z.side,1);
    frames(c,'edge-flow',0,k*5,0,0,147*power,132*power,fade);
    c.restore();
  }
  if(z.done&&k<.58)burstArt(c,hues[path],x,y,93*power,k/.58,quiet?.24:.64);
}
export function drawTrance(c,g){
  const a=g.trance.active,t=g.time-a.at;
  c.save();c.imageSmoothingQuality='medium';
  const finish=a.finale?unit((g.time-a.finale)/.64):0;
  orbit(c,g,a,t,ease((a.until-g.time)/.6)*(1-ease(finish)));
  if(finish>0&&finish<1)
    burstArt(c,hues[a.path],g.hero.x,g.hero.y-(g.p.ride===4?35:54),268,finish,g.reducedMotion?.26:.78);
  c.globalAlpha*=ease((a.until-g.time)/.20);
  for(const z of a.shots)strike(c,a.path,z,g.time,g.reducedMotion);
  c.restore();
}
export function titlePosition(g,rect){
  if(g.time-g.trance.active.at>1.19||g.peek)return null;
  const h=g.hero;
  const x=Math.max(rect.x+111,Math.min(h.x,rect.x+rect.vw-111));
  const y=Math.max(rect.y+rect.vh*.24,h.y-(g.p.ride===4?192:215));
  return {x,y};
}
export function tranceTitle(c,g,{x,y},lettering){
  const a=g.trance.active,t=g.time-a.at,style=tranceStyles[a.path];
  c.save();c.translate(x,y);
  c.globalAlpha=1-ease((t-.8)/.39);
  if(!g.reducedMotion){
    const k=1+.21*(1-ease(t/.18));c.scale(k,k);c.translate(0,-ease(t/1.19)*16);
  }
  const ink=c.createLinearGradient(-109,0,109,0);
  ink.addColorStop(0,'#140d2100');ink.addColorStop(.35,'#140d21db');ink.addColorStop(.65,'#140d21db');ink.addColorStop(1,'#140d2100');
  c.fillStyle=ink;c.fillRect(-109,-40,218,55);
  lettering(c,'◆  무 아 지 경  ◆',0,-22,16,'#ffe4a1','#22112d');
  lettering(c,style.name,0,6,33,style.color,'#1b1431');
  c.restore();
}
