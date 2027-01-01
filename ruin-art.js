import {atlas} from './actors.js';
import {wisp} from './attire-art.js';
import {burstArt,storm} from './impact-art.js';
import {floorSheet,gustSheet} from './breakage.js';

// Source scanlines of the level rear and front lips of each 1024 x 1536
// painting. The moving floor is in world space. The sky can drift behind it.
const rear=[708,678,644,674,632,672,632,654,665,658];
const lip=[1165,1140,1188,1140,1164,1150,1165,1136,1110,1140];
const tint=['plum','jade','fire','plum','gold','ice','jade','ice','violet','fire'];
const heights=[119,145,86,129,118,143,100,136,127,170];
export const frontSize=map=>heights[map]*.88;
const {sin,cos,min,max,PI}=Math;
const unit=t=>max(0,min(1,t)),loop=t=>t-Math.floor(t);
const smooth=t=>{const u=unit(t);return u*u*(3-2*u)};
const detail=g=>g.reducedMotion||g.resting?4:max(g.visualLevel||0,g.renderTier||0,g.trance?.active?2:0);

// Eight separately painted poses. Interpolate briefly close to a cel
// boundary. Holding the very last drawing costs one blit per crater.
function exposure(c,pic,f,x,y,w,h,opacity,level){
  if(!pic||opacity<=.005)return;
  const n=Math.floor(f),k=level<2&&n<7?smooth((f-n-.27)/.73):0;
  const s=pic.width/4,alpha=c.globalAlpha;
  for(let j=0;j<=1;j++){
    const a=opacity*(j?k:1-k),m=n+j;
    if(a<=.005)continue;
    c.globalAlpha=alpha*a;
    // The unused sky in the last crater cel holds four 72px flying chips.
    const pad=m===7?84:0;
    const dy=h*pad/(s-2);
    c.drawImage(pic,(m%4)*s+1,(m>>2)*s+1+pad,s-2,s-2-pad,x-w*.5,y-h*.5+dy,w,h-dy);
  }
  c.globalAlpha=alpha;
}
function fault(c,pic,t,x,y,size,level,opacity=1){
  const calm=level>=3;
  const f=calm?7:min(7,t<.16?t*18.75:3+(t-.16)*8.2);
  const height=size*(calm?.62:.78);
  exposure(c,pic,f,x,y-height*(pic===atlas['breach-ice']?.22:.258),size,height,
    opacity*(calm?.61:1-.39*smooth((t-.35)*3)),level);
}
function chips(c,pic,m,t,budget){
  // Distinct launch velocities, weight, depth and one damped bounce.
  // The chips clear the impact, then drop back below the actors' feet.
  for(let j=0;j<budget;j++){
    const id=(j+m.spin)&3,dir=j%2?-1:1;
    const u=(t-.029-.011*id)/(.48+.068*id);
    if(u<=0||u>=1.29)continue;
    const v=min(1,u),tail=max(0,u-1);
    const d=m.size*(.083+.028*id),h=d*(.48+.52*Math.abs(cos(id+u*6)));
    const height=m.size*(.23+.13*id);
    const dx=dir*m.size*(.17+(.37+.09*id)*(1-(1-v)**2)+tail*.21);
    const dy=m.size*(j>1?.37:-.14)*v-4*height*v*(1-v)-height*tail*(.29-tail)*5;
    c.save();c.translate(m.x+dx,m.y+dy);
    c.rotate(dir*(u*(6+id)+j));
    c.globalAlpha=smooth(u*6)*smooth((1.29-u)*3.6)*.97;
    c.drawImage(pic,953+id*72,321,70,70,-d*.5,-h*.5,d,h);
    c.restore();
  }
}
export function drawFaults(c,g,x,y,vw,vh){
  const marks=g.scars;
  if(!marks?.length)return;
  const level=detail(g),pic=atlas[floorSheet(g.info.map)];
  if(!pic||g.resting)return;
  const first=max(0,marks.length-(level>=3?1:level>=2?2:level?4:6));
  for(let j=first;j<marks.length;j++){
    const m=marks[j],age=g.time-m.at;
    if(age<0||age>=3.2||m.x<x-140||m.x>x+vw+140||m.y<y-80||m.y>y+vh+170)continue;
    fault(c,pic,age,m.x,m.y,m.size,level,smooth((3.2-age)*.86));
    if(level<=1&&age<1&&j>=marks.length-2)chips(c,pic,m,age,level?2:4);
  }
}

// Each object has an intact 362px illustration followed by six jagged
// sections with transparent gutters. No clipping, readback or temporary
// canvases during combat. The lower sections stay on the broken ledge.
function smash(c,map,pic,x,y,size,dir,t,level,ground){
  if(!pic)return;
  c.save();c.translate(x,y);c.scale(dir,1);
  const k=size/362,low=level>=3;
  if(t<0){
    if(!low&&t>-.13)c.rotate(-.068*sin((t+.13)*PI/.13));
    c.drawImage(pic,1,1,360,360,-size*.5,-size,size,size);
  }else{
    if(level<3&&t<.61){
      fault(c,ground,t,0,0,size*1.23,level,.9);
      if(level<2)burstArt(c,tint[map],0,-size*.43,size*1.62,t/.61,.87);
    }
    // Opposite recoil on the two halves. The dark shrine flies upwards,
    // timber tumbles, frozen crystal bursts high. Settle after one bounce.
    const floating=map===8;
    for(let j=low||t>1.27?4:0;j<6;j++){
      const col=j%2,row=j>>1,sign=col?1:-1;
      const life=.72+(5-j)*.106;
      if(row<2&&t>life)continue;
      const u=unit(t/life),v=1-(1-u)**2;
      const dx=(col*181-90)*k,dy=(row*121-301)*k;
      const fall=dy*(1-u*u);
      const arc=4*u*(1-u)*(map===7?1.44:1);
      const height=size*(row===2?.16:.34+col*.17);
      const up=floating&&row<2?dy-size*u*1.64:fall-arc*height;
      const slide=row===2?size*.105:size*(.74+.28*cos(j*4+map));
      const px=dx+v*(sign*slide+size*.079);
      const py=up-(row===2?size*(.09*u*u+.07*Math.abs(sin(PI*u*2))):0);
      c.save();c.translate(px,py);
      c.rotate(sign*v*(row===2?.51:2.7+.67*j));
      c.globalAlpha=row===2?.91:1-smooth((u-.62)/.38);
      c.drawImage(pic,363+228*col,1+160*row,226,158,-113*k,-79*k,226*k,158*k);
      c.restore();
    }
  }
  c.restore();
}

// Motion is behind the warning plane, including the waves at the wharf.
// Nothing is projected onto the actual dodge controls.
function horizon(c,map,t,w,top,level,ground){
  if(level>=3||top<8)return;
  const gust=atlas[gustSheet(map)];
  const edge=level<2?2:1;
  for(let j=0;j<edge;j++){
    const s=j?-1:1,x=w*(j?.9:.1);
    const u=loop(t*.61+.57*j+.23);
    switch(map){
      case 0:case 3:{
        const k=map===3?1-u:u;
        const y=map===3?top-31-top*u*.54:top*.64-41*sin(PI*u);
        c.save();c.translate(w*(k*1.32-.16),y);c.scale(map===3?-1:1,1);
        exposure(c,gust,u*7,0,0,243,145,sin(PI*u)*.95,level);
        c.restore();break;
      }
      case 1:case 5:{
        const a=loop(t*(map===5?.69:.54)+.28*j+.25);
        c.save();c.translate(x+s*(a-.5)*115,top);c.scale(s,1);
        exposure(c,gust,a*7,0,-68,288,199,smooth(a*6)*smooth((1-a)*6),level);
        c.restore();
        if(map===5&&!j)storm(c,0,w*.69,top*.85,top*.73,119,loop(t*.38)*3,.78);
        break;
      }
      case 2:case 9:
        wisp(c,atlas['silk-flame'],2,t+.49*j+1,x,top+6,153+32*sin(5*t+j),s*.22,.95);
        if(map===9&&j===0&&level===0)fault(c,ground,u,w*(u*.64+.2),top-3,135,level,sin(PI*u));
        break;
      case 4:
        storm(c,1,w*(j?.26:.71),top,top*.85,173,loop(t*.62+j*.43)*2.55,.91);
        if(level===0)fault(c,ground,u,x,top,130,level,sin(PI*u));
        break;
      case 6:
        exposure(c,gust,u*7,x+sin(t*3+j)*27,top-92,215,233,sin(PI*u)*.92,level);break;
      case 7:{
        const a=loop(t*.56+.31*j);
        fault(c,ground,a*.76,x+s*59,top,186,level,sin(PI*a));
        break;
      }
      case 8:
        c.save();c.translate(x,top*.56);c.scale(s,1);
        exposure(c,gust,7*u,0,0,190,265,.88*sin(PI*u),level);c.restore();break;
    }
  }
}

// The shift is hidden under the bright beat of the transformation. During
// the cut g.time is frozen, so bridge the two clocks at its exact end.
export function drawRuin(c,g,x,y,w,h,strip){
  const site=g.lane.ruin,q=g.lane.fury;
  if(!site||q&&!q.struck)return false;
  const i=g.info.map,pic=atlas['ruin-'+(i+1)];
  if(!pic)return false; // Ordinary lane stays usable during a slow download.
  const level=detail(g),relative=q?q.age-q.span:g.time-site.at;
  const t=level>=3?0:relative;
  const mid=g.lane.midY-y,top=mid-min(171,h*.23),base=mid+min(188,h*.282);
  const horizonLine=rear[i],edge=lip[i],center=x+w*.5-site.center;
  const roll=i===5&&level<2&&g.p.screenShake!==false?.027*sin(t*3.2):0;
  // On the live phone screen the gauges occupy the top 18%. Tuck the
  // skyline below them. Use a dark reflection in the header, never stretch
  // a sail, tower or moon across the height of the status area.
  const height=max(1,top+1),head=g.live&&!g.preview&&h>w*1.47?min(height*.36,h*.118):0;
  const width=max(w*1.055,(height-head)*1.52);
  const dx=(w-width)*.5-max((w-width)*.48,min((width-w)*.48,center*.113));
  c.save();
  if(roll){c.translate(w*.5,top);c.rotate(roll);c.translate(-w*.5,-top)}
  const extra=i===5?w*.029:0;
  // The wide inspection view crops a little sky, retaining the landmark.
  if(head){
    const under=head+extra*2;
    c.save();c.translate(dx,head+1);c.scale(1,-1);
    c.drawImage(pic,0,0,1024,under*1024/width,0,0,width,under+1);
    c.restore();
  }
  const sh=min(horizonLine,max(210,height/w*1260));
  const crop=(horizonLine-sh)*.49;
  c.drawImage(pic,0,crop,1024,sh,dx,head-(head?0:extra*2),width,height-head+extra*(head?1:3));
  if(head){
    const wash=c.createLinearGradient(0,0,0,head*1.5);
    wash.addColorStop(0,'#17091ff9');wash.addColorStop(.55,'#230f26d9');wash.addColorStop(1,'#230f2600');
    c.fillStyle=wash;c.fillRect(dx,-extra*2,width,head*1.5+extra*2);
  }
  c.restore();
  const road=max(w*1.06,678),off=center+(road-w)*.5;
  strip(c,pic,0,horizonLine,1024,edge-horizonLine,road,base-top+1,off,top,w);
  if(base<h)strip(c,pic,0,edge,1024,1536-edge,road,max(211,h-base+1),off,base,w);
  // Preserve strong contrast underneath the gauges and the lane markers.
  c.fillStyle=i===2||i===7?'#1b0d2e36':'#170e271c';c.fillRect(0,0,w,base);
  c.fillStyle='#13091f52';c.fillRect(0,base,w,max(h-base,0));
  const ground=atlas[floorSheet(i)],part=atlas['wreck-'+(i+1)];
  horizon(c,i,t,w,top,level,ground);
  for(let j=0;j<3;j++){
    const dir=j===1?-site.side:site.side,front=j===2;
    const px=w*.5+dir*(front?189:177)-center*(front?1:.69);
    const py=front?base-2:top+14;
    if(px< -180||px>w+180||py<0||py>h+158)continue;
    const dt=g.time-site.fall[j]+(q?relative:0);
    const size=front?frontSize(i):heights[i]*(j?1.05:1.13);
    if(front&&g.lane.reversal)continue;
    if(front&&level<3&&g.boss?.cast?.transformed){
      const u=loop(t*1.9);
      burstArt(c,'gold',px,py-size*.42,size*1.59,.11+.5*u,.50*sin(PI*u));
    }
    smash(c,i,part,px,py,size,dir,level>=3&&dt>=0?2:dt,level,ground);
  }
  return true;
}
