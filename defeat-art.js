import {atlas,rider,shadow} from './actors.js';
import {chiefCell,chiefStance,kneel} from './stances.js';
import {masterBody} from './duel-art.js';
import {poseTrack} from './choreography.js';
import {acts} from './codex.js';
import {relayCount,relayHealing,perfects,attackPercent} from './relay.js';
import {drawDragon} from './dragon.js';
import {trackDragon} from './dragon-rig.js';
import {burstArt,frames,storm} from './impact-art.js';
import {iceSpire} from './flow-art.js';
import {hd,hdRow,hdStream} from './hd-effects.js';
import {damageText} from './damage-art.js';
import {equipment} from './battle-stats.js';
import {gearGrade,gearSeries} from './codex.js';

const unit=v=>Math.max(0,Math.min(1,v)),mix=(a,b,k)=>a+(b-a)*k;
const ramp=(t,a,b)=>{const k=unit((t-a)/(b-a));return k*k*(3-2*k)};
const arc=t=>Math.sin(Math.PI*unit(t));
const tau=Math.PI*2;
const hues=['#ffa32e','#49caff','#ffbb29','#ff518b','#ff531b','#779bff','#45ff88','#67e2ff','#ad5dff','#ff4827'];
const blooms=['gold','ice','gold','plum','fire','ice','jade','ice','violet','fire'];
const shades=['#71301d','#0c4663','#76341d','#652045','#611023','#122957','#0b472f','#115297','#341458','#640f28'];

// The axes of each key are phase, painted cel, lateral recoil, height and
// body pitch. The final contact (phase 1) is also the VFX and sound cue.
const falls=[
  [[0,6,0,0,0],[.13,7,5,4,.07],[.36,8,17,26,.27],[.53,10,27,35,.54],[.77,9,46,18,.84],[.89,4,53,4,.21],[1,11,60,0,-.18],[1.22,5,75,0,-.23]],
  [[0,0,0,0,0],[.17,5,6,2,.08],[.36,6,14,29,.2],[.54,7,31,47,.4],[.72,10,54,61,.43],[.9,9,67,29,.18],[1,8,68,0,-.1],[1.26,3,53,-16,-.41]],
  [[0,6,0,0,0],[.21,7,6,2,.07],[.36,8,14,20,.13],[.55,4,19,31,.09],[.76,3,20,22,.15],[.88,0,19,8,0],[1,11,19,0,-.08],[1.16,2,20,7,-.08],[1.29,11,22,0,-.2]],
  [[0,1,0,0,0],[.17,2,13,12,-.12],[.39,3,36,47,.08],[.55,7,51,62,.35],[.69,10,49,74,.39],[.84,11,38,51,.15],[1,8,25,20,-.08],[1.31,4,22,6,-.21]],
  [[0,0,0,0,0],[.15,4,7,0,.13],[.31,10,16,4,.15],[.48,2,27,12,.16],[.62,7,32,29,.28],[.84,16,49,10,-.09],[1,8,56,0,-.13],[1.12,9,58,4,-.09],[1.26,20,60,0,-.18]],
  [[0,0,0,0,0],[.14,1,8,3,.12],[.29,4,17,8,.16],[.49,13,28,31,.29],[.69,16,32,52,.39],[.85,10,31,36,.26],[1,12,28,18,.18],[1.25,14,27,0,-.16]],
  [[0,12,0,0,0],[.15,13,8,5,.14],[.29,15,14,3,.21],[.47,16,16,4,.25],[.64,19,21,18,0],[.82,22,25,31,.13],[1,18,28,5,-.19],[1.31,23,26,0,-.31]],
  [[0,6,0,0,0],[.19,7,12,0,.17],[.35,14,28,7,.2],[.52,13,36,12,.13],[.71,20,38,23,.14],[.9,18,38,8,0],[1,19,38,4,-.05],[1.31,23,38,0,-.24]],
  [[0,0,0,0,0],[.15,7,11,17,-.12],[.31,17,42,45,.17],[.5,21,57,69,.37],[.63,19,32,71,.18],[.76,16,5,51,0],[.9,22,4,31,.14],[1,14,26,20,.16],[1.32,23,35,0,-.19]],
  [[0,1,0,0,0],[.13,2,6,0,.08],[.29,8,18,0,-.04],[.41,12,19,5,.17],[.57,13,21,24,.14],[.72,7,23,48,.12],[.86,22,24,66,.08],[1,19,24,72,.06],[1.16,17,24,8,-.07],[1.23,23,24,0,-.24]]
];
function pose(keys,t){
  let n=0;
  while(n+2<keys.length&&keys[n+1][0]<=t)n++;
  const a=keys[n],b=keys[n+1],u=unit((t-a[0])/(b[0]-a[0]));
  return {cell:u<.6?a[1]:b[1],x:mix(a[2],b[2],u),y:-mix(a[3],b[3],u),tilt:mix(a[4],b[4],u)};
}

export function defeatView(g,rect){
  const {x,y,vw,vh}=rect,q=g.lane.defeat,b=g.boss,t=q.age,v=t-q.impact;
  const k=q.quiet?1:ramp(t,0,.31),pulse=q.quiet?0:arc((v+.072)/.29);
  const ratio=vw/vh,target=Math.max(q.perfect?397:393,ratio*365);
  const w=mix(q.struck?Math.max(414,ratio*402):vw,target,k)*(1-.074*pulse+(q.quiet?0:.15*ramp(v,.09,.78))),h=w/ratio;
  const j=q.quiet||g.p.screenShake===false||v<0?0:(q.perfect?7:4)*unit(1-v/.24);
  const land=pose(falls[q.id],1).x;
  const aim=q.quiet?0:-16+(land+16)*.79*ramp(t,.14,q.impact-.09)*(1-ramp(v,.16,.94));
  return {x:mix(q.struck?b.x-16*q.dir:x+vw*.5,b.x+aim*q.dir,k)+j*Math.sin(179*v)-w*.5,
    y:mix(y+vh*.5,b.y-22,q.struck?1:k)+j*Math.cos(118*v)-h*.5,vw:w,vh:h};
}
function glow(c,x,y,r,tint,alpha){
  if(alpha<.005)return;
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'#fff9c7');grad.addColorStop(.23,tint);grad.addColorStop(1,tint+'00');
  c.save();c.fillStyle=grad;c.globalAlpha*=unit(alpha);c.globalCompositeOperation='lighter';
  c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
function slash(c,x,y,a,w,p,row=3){
  if(p<0||p>=1)return;
  c.save();c.translate(x,y);c.rotate(a);
  frames(c,'edge-flow',row,p*5,0,0,w,w*.36,unit((1-p)*5));c.restore();
}
function burst(c,kind,x,y,w,p){
  if(p<0||p>=1)return;
  burstArt(c,kind,x,y,w,p);
  for(let j=0;j<9;j++){
    const r=(j%4+4)*w*.094*(1-(1-p)**3),a=j*2.39;
    burstArt(c,j%3?kind:'gold',x+r*Math.cos(a),y+r*Math.sin(a)*.69+w*p*(p-.62)*.6,
      36+j%3*14,.045+.91*p,unit(4*(1-p)));
  }
}

// Source polygons follow the actual props in each six-column stance
// sheet (220 x 180 reference coordinates). Each fragment has its own
// ballistic path. No duplicate, recolored copies of the whole actor.
const props=[
  [7,[145,40,169,41,169,80,153,77,153,57]],
  [6,[86,71,131,51,163,27,172,33,173,49,142,62,136,59,86,79]],
  [8,[43,35,51,22,76,19,87,42,82,50,68,50,55,63,43,49]],
  [2,[33,67,46,44,73,37,96,50,81,72,73,65,59,76]],
  [2,[141,50,149,41,169,48,171,63,163,79,143,75,140,62]],
  [4,[83,37,101,24,133,22,155,32,156,46,126,64,123,55,143,42,139,34,113,32,88,47]],
  [16,[45,78,43,58,55,54,52,45,68,50,64,60,72,68,63,80]],
  [3,[73,32,98,35,127,47,125,56,99,48]],
  [7,[127,19,145,20,153,30,144,53,136,51,140,34]],
  [1,[72,38,87,43,108,25,128,34,143,43,146,62,128,56,106,49,76,60]]
].map(([n,pts])=>{
  const mid=axis=>{
    const values=pts.filter((_,i)=>i%2===axis);
    return (Math.min(...values)+Math.max(...values))*.5;
  };
  return {n,pts,cx:mid(0),cy:mid(1)};
});
function pieces(c,id,x,y,p,count,reach,height,scale=1){
  const img=atlas[chiefStance(id)];
  if(!img||p<0||p>=1)return;
  const {n,pts,cx,cy}=props[id],k=img.width/1320;
  for(let i=0;i<count;i++){
    const u=unit(p*1.16-i*.046),dir=i%2?1:-1;
    const dx=dir*reach*(1-(1-u)**2)*(1-.14*(i%3)),dy=u*(27-y)-(height-i*11)*4*u*(1-u);
    const alpha=unit((1-u)*4);
    if(!u||!alpha)continue;
    glow(c,x+dx,y+dy,22,hues[id],alpha*.39);
    c.save();c.translate(x+dx,y+dy);c.rotate(dir*(u*(6+i)+i*.47));c.scale(scale,scale);
    c.translate(-cx,-cy);c.globalAlpha*=alpha;c.beginPath();
    for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
    c.closePath();c.clip();
    c.drawImage(img,n%6*220*k,Math.floor(n/6)*180*k,220*k,180*k,0,0,220,180);
    c.restore();
  }
}

// Telegraph the rupture with each enemy's own element. Ground effects
// paint behind the falling body. The weapon and fracture pass in front.
function chieftain(c,{p,v,x}){
  pieces(c,0,4,-64,(p-.23)/1.42,2,143,113,1.17);
  slash(c,25,-55,-.7,237,(p-.13)/.84);
  slash(c,44,-41,.73,213,(p-.45)/.91);
  hd(c,'crater',v/.69,x,2,212,88);
  burst(c,'gold',x,-28,181,v/.55);
}
function ferryman(c,{p,v,x}){
  pieces(c,1,6,-98,(p-.47)/1.28,1,117,83);
  for(const side of [-1,1]){
    const a=(p-.21)/1.47;
    if(a<0||a>1)continue;
    c.save();c.translate(x,0);c.scale(side,1);
    const dx=43+53*Math.cos(a*Math.PI);
    if(!hdRow(c,'duet',1,a*5,dx,-41,181,144,arc(a)))frames(c,'qi-currents',0,a*5,dx,-41,181,144,arc(a));
    c.restore();
  }
  const u=(v+.08)/.75;
  if(u>=0&&u<1)frames(c,'qi-currents',0,u*5,x,-31,300,139,unit((1-u)*4));
  burst(c,'ice',x,-12,162,v/.64);
}
function hammer(c,{p,v,x}){
  const fly=unit((p-.478)/.49);
  if(fly&&fly<1)pieces(c,2,3,-139,fly*.848,1,73,53,1.18);
  for(let i=-2;i<=2;i++){
    const u=(v-.064*Math.abs(i))/.62;
    if(u>=0&&!hd(c,'fault',u,x+58*i,-20,137,119,.95))burstArt(c,'gold',x+58*i,-10,167,u);
  }
  burst(c,'gold',x,-16,206,v/.53);
}
function mask(c,{p,v,x}){
  pieces(c,3,20,-60,(p-.37)/1.46,2,143,104,.92);
  for(let i=0;i<11;i++){
    const u=(p-.28-i*.032)/1.23;
    if(u<=0||u>=1)continue;
    const a=i*2.4+u*4,r=39+u*u*127;
    burstArt(c,'plum',x+Math.cos(a)*r,-61+Math.sin(a)*r*.54,55+u*44,u);
  }
  const shatter=(v+.26)/.68;
  if(shatter>=0&&shatter<1)frames(c,'relic-break',2,5*shatter,x,-86,139,135,arc(shatter));
  const f=(v+.14)/.89;
  if(f>=0&&f<1)frames(c,'bloom-fall',3,5*f,x,-64,267,228,unit(4*(1-f)));
}
function bear(c,{p,v,x}){
  pieces(c,4,29,-38,(p-.8)/1.16,2,114,95);
  hd(c,'crater',v/.77,x,4,286,139);
  for(let j=0;j<2;j++){
    const u=(v-j*.147)/.56;
    if(u<0||u>=1)continue;
    const r=93+219*Math.sqrt(u);
    frames(c,'impact-wisp',1,5*u,x,0,r,r*.4,unit(4*(1-u)));
    for(const d of [-1,1])burstArt(c,'fire',x+d*r*.39,-14,134,u);
  }
  burst(c,'fire',x,-24,214,v/.53);
}
function captain(c,{p,v,x}){
  const snap=ramp(v,0,.46),a=ramp(p,.08,.58);
  if(snap<1&&a)for(let i=0;i<12;i++){
    const angle=i*tau/12+4*p,r=59+21*Math.sin(p*5+1)+snap*115;
    const dx=x+Math.cos(angle)*r,dy=-58+(i-6)*8+Math.sin(angle)*r*.38+snap*45;
    c.save();c.translate(dx,dy);c.rotate(angle+.94);c.scale(.85,.85);c.globalAlpha*=a*(1-snap);
    const img=atlas[chiefStance(5)];
    if(img){
      const s=img.width/1320;
      c.drawImage(img,(880+99)*s,22*s,31*s,12*s,-15,-6,31,12);
    }
    c.restore();
  }
  for(let i=-1;i<=1;i++)storm(c,1,x+i*53,0,i?194:288,112,(v+.105-.105*Math.abs(i))/.52);
  burst(c,'ice',x,-45,189,v/.52);
}
function doctor(c,{p,v,x}){
  pieces(c,6,21,-45,(p-.52)/1.04,2,109,64,1.09);
  for(let j=0;j<7;j++){
    const a=j*tau/7+3*p,r=125*(1-ramp(p,.25,1));
    const u=unit((p-.16)/.84);
    if(u>0&&u<1)burstArt(c,'jade',x+Math.cos(a)*r,-56+Math.sin(a)*r*.67,83,.07+.22*u,arc(u));
  }
  const u=(v+.12)/.91;
  if(u>=0&&u<1)frames(c,'bloom-fall',0,u*5,x,-53,261,206,unit(4*(1-u)));
  burst(c,'jade',x,-33,181,v/.67);
}
function swordsman(c,{p,v,x}){
  for(let i=-2;i<=2;i++){
    const u=(p-.07*Math.abs(i)-.51)/1.05;
    if(u<=0||u>=1)continue;
    c.save();c.translate(x+i*23,4);c.rotate(.29*i+.43*i*ramp(v,0,.48));
    iceSpire(c,0,0,142-Math.abs(i)*15,u,(.19+.78*ramp(p,.77,1.12))*unit(5*(1-u)),.47);c.restore();
  }
  slash(c,x,-52,-.84,257,(v+.06)/.49);
  pieces(c,7,x,-76,(v+.08)/.64,4,147,112);
  burst(c,'ice',x,-52,205,v/.63);
}
function eclipse(c,{p,v,x}){
  pieces(c,8,x,-66,(p-.56)/1.28,2,162,94);
  for(let i=0;i<3;i++){
    const a=i*tau/3+p*3.4,r=141*(1-ramp(p,.38,1));
    const u=(p-.14*i)/1.39;
    if(u<0||u>1)continue;
    c.save();c.translate(x+Math.cos(a)*r,-60+Math.sin(a)*r*.6);c.rotate(a+Math.PI/2);
    const k=arc(u);
    if(!hd(c,'curve',u,0,0,156,107,k))frames(c,'edge-flow',2,5*u,0,0,158,106,k);
    c.restore();
  }
  const u=(v+.14)/.81;
  if(u>=0&&u<1&&!hdRow(c,'omen',0,5*u,x,-57,243,208,arc(u)))
    frames(c,'relic-break',3,5*u,x,-57,229,197,arc(u));
  burst(c,'violet',x,-44,219,v/.65);
}
function overlord(c,{p,v,x}){
  for(const d of [-1,1]){
    const u=(p-.17)/1.33;
    if(u>0&&u<1){
      c.save();c.translate(x+d*63,-58);c.scale(d,1);c.rotate(.21-.66*u);
      c.rotate(-Math.PI/2);
      if(!hdStream(c,'jets',0,u,0,0,216,85,arc(u)))burstArt(c,'fire',0,-32,174,u);
      c.restore();
    }
    storm(c,1,x+d*(145-134*ramp(p,.5,1)),4,297,99,(v+.29)/.61,.82);
  }
  pieces(c,9,x,-148,(v+.015)/.81,1,115,65,1.21);
  hd(c,'inferno',(v-.07)/.82,x,-18,338,142);
  burst(c,'fire',x,-83,259,v/.68);
}
const finales=[chieftain,ferryman,hammer,mask,bear,captain,doctor,swordsman,eclipse,overlord];

const returns=[
  [[0,'draw'],[.17,'thrust',6],[.42,'block'],[.58,'rise'],[.86,'draw']],
  [[0,'draw'],[.21,'block'],[.4,'block',-4],[.69,'rise',-4],[.87,'sweep',9,2,.14],[1.09,'chop'],[1.36,'draw']],
  [[0,'guard'],[.19,'guard'],[.37,'block'],[.68,'chamber',-6],[.89,'double',7,0,.09],[1.14,'open'],[1.42,'guard']],
  [[0,'seal'],[.21,'open'],[.38,'wings'],[.67,'sky'],[.9,'aim',4],[1.1,'point'],[1.45,'seal']]
];
function victor(c,g,q,p){
  const h=g.hero,b=g.boss,from=(h.x-b.x)*q.dir,k=q.quiet||q.struck?1:ramp(p,0,.55);
  const x=mix(from,-106,k),y=mix(h.y-b.y,6,k);
  const far=Math.abs(from+106)>58||Math.abs(h.y-b.y)>59;
  shadow(c,x,y,31);
  c.save();c.translate(x,y-(far?28*arc(k):0));
  const motion=poseTrack(returns[q.path],0,q.quiet?2:p);
  rider(c,g.p.skin,4,q.age,0,0,false,motion);c.restore();
}
function falling(c,b,q,m,alpha){
  c.save();c.globalAlpha*=alpha;
  c.translate(m.x,m.y);c.rotate(m.tilt);
  const low=q.struck&&q.age<.06&&kneel(c,atlas,b,-1);
  if(!low&&!chiefCell(c,atlas,b,m.cell,-1))masterBody(c,b,-1,null);
  c.restore();
}

// Both jaws meet at the rupture frame. Resample their short flight paths
// in animation time so 30 Hz and 120 Hz devices get the same curved tails.
function converge(c,q,x,y,decal,art,sheet){
  const flight=q.impact-.16,p=(q.age-.16)/flight;
  if(!art||!sheet||p<0||p>1.37)return;
  // Dive, skim the ground or take opposite banks, to clear the focal prop.
  const [height,bank]=[[145,0],[59,63],[152,45],[66,-102],[146,-34],
    [85,146],[76,0],[156,32],[51,164],[135,71]][q.id];
  for(const side of [-1,1]){
    const f={at:0,progress:unit(p),start:{x:-418,y:88},travel:435,path:[{x:-418,y:88,s:0}],
      palm:{x:0,y:0},lift:0,mirror:1,wing:0,withdraw:true};
    if(p>=1)f.impactAt=flight;
    for(let j=0;j<=32;j++){
      const u=Math.min(1,p)*j/32,a=Math.PI*(u*1.3-.3);
      f.progress=u;
      f.x=-418*(1-u);
      f.y=88*(1-u)-(height*Math.sin(a)+side*bank)*Math.sin(u*Math.PI);
      const last=f.path.at(-1);
      f.face=j?Math.atan2(f.y-last.cy,f.x-last.cx):0;
      trackDragon(f,flight*(j===32?p:u),false);
    }
    c.save();c.translate(x,y);c.scale(.76*side,.76);c.translate(f.x,f.y);
    drawDragon(c,f,p*flight,decal,art,sheet,false);
    c.restore();
  }
}

function shower(c,q,x,y,v){
  const img=atlas.badges;
  if(!img||v<=0||q.quiet)return;
  const cell=img.width/4;
  for(let i=0;i<(q.perfect?30:17);i++){
    const t=(v-.032*(i%7))/(.62+.081*(i%5));
    if(t<=0||t>=1)continue;
    const dir=i%2?1:-1,dx=(46+(i*79%161))*dir*(1-(1-t)**1.48);
    const dy=t*(83-y)-(69+i*57%93)*4*t*(1-t);
    const size=12+(i*13%15);
    c.save();c.translate(x+dx,y+dy);c.rotate(i+t*dir*5);
    c.scale(.24+.76*Math.abs(Math.cos(t*11+i)),1);
    c.globalAlpha=unit(t*12)*unit((1-t)*4);
    c.beginPath();c.arc(0,0,size*.46,0,tau);
    c.strokeStyle='#813a10';c.lineWidth=2.6;c.stroke();
    c.strokeStyle='#ffe67a';c.lineWidth=1.2;c.stroke();c.clip();
    c.drawImage(img,cell+2,cell*3+2,cell-4,cell-4,-size*.5,-size*.5,size,size);
    c.restore();
    if(i%4===1)burstArt(c,'gold',x+dx,y+dy,size*2,.035+.92*t,.75);
  }
}
function prize(c,q,lettering,startX,startY){
  const {id,slot}=q.drop,v=q.age-q.impact;
  if(v<.16)return;
  const k=q.quiet?1:ramp(v,.16,.63),grade=gearGrade(id);
  const img=atlas[gearSeries(id)===1?'armory-blade':'armory-fist'];
  const rim=['#eeedf7','#84ff93','#6edaff','#e2a5ff','#ffba42'][grade];
  const w=q.perfect?58:50;
  c.save();c.globalAlpha=ramp(v,.16,.37);
  c.translate(startX*(1-k),mix(startY,82,k)-arc(k)*27);
  if(!q.quiet){
    glow(c,0,0,95,'#ffaf21',.72);
    burstArt(c,'gold',0,0,166,(v-.38)/.83);
  }
  c.save();c.rotate(-.67*(1-k));const z=q.quiet?1:.54+.46*k+.12*arc((v-.53)/.21);
  c.scale(z,z);
  if(img){
    const sw=img.width/6,sh=img.height/4;
    c.beginPath();c.roundRect(-w/2,-w/2,w,w,11);
    c.strokeStyle='#37172b';c.lineWidth=10;c.stroke();
    c.strokeStyle=rim;c.lineWidth=5.6;c.stroke();c.clip();
    c.drawImage(img,grade*sw+1,slot*sh+1,sw-2,sh-2,-w/2,-w/2,w,w);
  }
  c.restore();
  c.globalAlpha*=q.quiet?1:ramp(v,.41,.55);
  lettering(c,equipment[slot][id],0,img?w*.5+27:6,20,'#fff4c5','#341228');
  c.restore();
}

// Stagger the near and far planes of embers. The long sparks radiate
// from the two jaws, then turn and drift past the victory lettering.
function sparks(c,x,y,t){
  if(t<=0)return;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<59;i++){
    const u=(t-(i%11)*.023)/(1.03+.104*(i%5));
    if(u<=0||u>=1)continue;
    const a=i*2.39996,d=(93+i*47%271)*(1-(1-u)**4);
    const dx=Math.cos(a)*d+14*Math.sin(a+u*8),dy=Math.sin(a)*d+185*u*(u-.83);
    const r=(i%5+3)*.23;
    c.save();c.translate(x+dx,y+dy);c.rotate(a+u*u*5);
    c.globalAlpha=unit((1-u)*3)*(.74+.23*Math.cos(i+u*17));
    c.fillStyle=i%3?'#ffad30':'#fff2a4';
    c.beginPath();c.ellipse(0,0,r*(2+21*(1-u)**9),r,0,0,tau);c.fill();
    c.restore();
  }
  c.restore();
}
function headline(c,g,q,v,lettering){
  const perfect=q.perfect,t=q.quiet?.82:v;
  if(t<.02)return;
  const a=ramp(t,.02,.17),size=perfect?72:55;
  const msg=perfect?'완벽 격파':'격파';
  c.save();c.globalAlpha=a;
  glow(c,0,0,151,perfect?'#ff6b1e':hues[q.id],.42);
  if(perfect){
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.rotate(-.125);
      if(!q.quiet)for(let j=0;j<3;j++){
        const k=(t-.053*j)/.78;
        slash(c,83,-4-15*j,-.07-j*.14,258-j*13,k,3);
        burstArt(c,'gold',49+115*ramp(k,0,.63),-j*22,116,k);
      }
      c.restore();
    }
  }
  c.save();c.transform(1,-.045,-.13,1,0,0);
  c.font=size+'px Jua, sans-serif';c.textAlign='center';c.lineJoin='round';
  const g1=c.createLinearGradient(0,-size*.52,0,size*.51);
  g1.addColorStop(0,'#fffffa');g1.addColorStop(.32,'#fff5b8');
  g1.addColorStop(.53,perfect?'#ffe172':'#ffe7a6');
  g1.addColorStop(.57,perfect?'#ffae18':'#ffc744');g1.addColorStop(1,'#fff4a0');
  const step=size*.925,advance=step*(msg.length-1)/2;
  for(let i=0;i<msg.length;i++){
    if(msg[i]===' ')continue;
    const u=t-.036*i;if(u<=0)continue;
    const k=ramp(u,0,.122),bounce=1+.44*(1-k)-.13*arc((u-.113)/.14);
    const left=i<2;
    c.save();c.globalAlpha*=unit(u*14);
    c.translate(i*step-advance+(perfect?(left?21:-21):0),-16*(1-k));c.scale(bounce,bounce);
    const y=size*.38;
    for(const [width,tint,dy] of [[12,'#250d20',5],[9,perfect?'#ff9131':'#d5944d',2],[6,'#69201c',2]]){
      c.strokeStyle=tint;c.lineWidth=width;c.strokeText(msg[i],0,y+dy);
    }
    c.fillStyle=g1;c.fillText(msg[i],0,y);
    c.restore();
  }
  c.restore();
  if(!q.quiet&&perfect){
    const shine=unit((t-.26)/.53);
    burstArt(c,'gold',-144+284*shine,-23-shine*13,100,.063+.87*shine,arc(shine));
  }
  c.globalAlpha*=ramp(t,.23,.38);
  lettering(c,g.name,0,perfect?67:57,21,'#fff7dc','#32172a');
  c.restore();
}

export function drawDefeat(c,g,rect,decal,lettering,art,sheet){
  const {x,y,vw,vh}=rect,q=g.lane.defeat,b=g.boss,id=q.id;
  const t=q.age,p=t/q.impact,v=t-q.impact,k=q.quiet||q.struck?1:ramp(t,0,.22);
  const center=x+vw*.5,mid=y+vh*.5,scale=Math.min(vw/458,vh/459);
  const scene=c.createRadialGradient(b.x,b.y-37,10,b.x,b.y-38,Math.min(vh,vw)*.88);
  scene.addColorStop(0,shades[id]);scene.addColorStop(.57,'#1b1029');scene.addColorStop(1,'#0c0717');
  c.save();c.fillStyle=scene;c.globalAlpha=k*(q.quiet?.53:q.perfect?.87:.72);c.fillRect(x,y,vw,vh);c.restore();

  const keys=falls[id],m=pose(keys,q.quiet?1:p),hit=pose(keys,1);
  const z=hit.x,h=hit.y-b.size*.39;
  c.save();c.translate(b.x,b.y);c.scale(q.dir,1);
  if(!q.quiet){
    glow(c,m.x,m.y-b.size*.47,148,hues[id],.4*unit(1-v*2));
    if(id===3||id===8){
      for(const d of [-1,1]){
        const r=arc(p);
        falling(c,b,q,{...m,x:m.x+d*126*r,y:m.y-34*r},.57*r);
      }
    }
    if(id===0||id===1||id===8)for(let i=3;i>0;i--){
      if(p>.065*i&&p<1)falling(c,b,q,pose(keys,p-i*.065),.23*arc(p));
    }
  }
  const fade=1-ramp(v,.055,.355);
  if(fade>0){
    c.save();c.globalAlpha=fade;
    shadow(c,m.x,0,b.size*.34+m.y*.14);
    falling(c,b,q,m,1);c.restore();
  }
  if(!q.quiet){
    burstArt(c,blooms[id],0,-b.size*.49,165,t/.37);
    if(q.perfect){
      converge(c,q,z,h,decal,art,sheet);
      glow(c,z,h,146,'#ffcb2f',.53*arc((v+.044)/.155));
      sparks(c,z,h,v);
    }
    finales[id](c,{p,v,x:z});
    if(q.perfect)burstArt(c,'gold',z,h,192,v/.31,.8);
    if(!g.relay)shower(c,q,z,h,v-(q.perfect?.21:.11));
  }
  victor(c,g,q,p);
  c.restore();

  c.save();c.translate(center,mid);c.scale(scale,scale);
  if(!q.quiet&&!q.struck&&v<0&&q.amount>0&&g.p.damageNumbers!==false){
    c.save();c.globalAlpha=unit(7*(-v))*unit(9*(q.impact-t-.07));
    lettering(c,damageText(q.amount,q.roll),0,86-21*ramp(p,0,.82),30,'#ffdf6f','#321322');
    c.restore();
  }
  c.save();c.translate(0,-Math.min(211,vh/scale*.352));headline(c,g,q,v-(q.perfect?.13:.03),lettering);c.restore();
  if(g.relay){
    const n=g.trial.level,final=n===relayCount;
    const text=final?'십대고수 연전 완주':(n+1)+'전  ·  '+acts[n].boss;
    const percent=hp=>Math.ceil(hp/g.status.max*100)+'%';
    const after=percent(g.hero.hp+relayHealing(g)),before=percent(g.hero.hp);
    const line=final?'완벽 격파 '+(perfects(g.trial.run.marks)+Number(q.perfect))+' / '+relayCount:
      q.perfect?'체력 '+(before===after?after:before+' → '+after)+'  ·  공격력 +'+(g.trial.boost+attackPercent)+'%':'남은 체력 '+after;
    c.globalAlpha=ramp(v,.12,.34);
    const lift=q.quiet?0:16*(1-c.globalAlpha);
    lettering(c,line,0,98+lift,23,q.perfect?'#99ffce':'#fff3cb','#271427');
    lettering(c,text,0,135+lift,28,'#ffdc88','#271427');
  }else prize(c,q,lettering,(b.x+z*q.dir-center)/scale,(b.y+h-mid)/scale);
  c.restore();
}
