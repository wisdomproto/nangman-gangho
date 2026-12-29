import {hd,hdRow} from './hd-effects.js';
import {atlas} from './actors.js';
import {enemyColors,foeArt} from './keepers.js';
import {release} from './foes.js';
import {lightPool} from './lighting.js';
import {cel,flap} from './spirit-flight.js';
import {cutMotion} from './technique-effects.js';
import {burstArt,scatter,storm} from './impact-art.js';
const keeperRows={2:['lord1',0],4:['lord1',1],5:['lord2',0],8:['lord2',1],9:['lord3',0]};
const fragments=['plum','jade','fire','gold','violet','ice','jade','ice','violet','fire'];

const unit=v=>Math.max(0,Math.min(1,v)),ease=v=>1-(1-unit(v))**3;
const pi=Math.PI;
// Source frames are centred with a shared baseline for the grounded row.
// Interpolate between the six drawings on the simulation clock, including when scrubbing.
export function stamp(c,source,row,frame,x,y,w,h,opacity,angle=0,dir=1){
  if(opacity<.005)return;
  const field=typeof source==='number';
  const f=unit(frame/5)*5,i=Math.floor(f),mix=f-i;
  c.save();c.translate(x,y);
  if(angle)c.rotate(angle);
  if(dir<0)c.scale(-1,1);
  if(field){
    const keeper=row===3&&keeperRows[source];
    const sheet=keeper?keeper[0]:row===0||row===2?'field'+source:null;
    if(sheet&&hdRow(c,sheet,keeper?keeper[1]:row/2,f,0,0,w,h,unit(opacity))){
      c.restore();return;
    }
  }
  const img=field?atlas[foeArt(source)]:source,s=img.width/6;
  const alpha=c.globalAlpha*unit(opacity);
  function draw(n,weight){
    if(weight<.005)return;
    c.globalAlpha=alpha*weight;
    c.drawImage(img,n*s+1,row*s+1,s-2,s-2,-w*.5,-h*.5,w,h);
  }
  draw(i,1-mix);draw(i+1,mix);
  c.restore();
}
function flash(c,map,x,y,r,a){
  if(a<.01)return;
  c.save();c.globalAlpha*=a;c.globalCompositeOperation='lighter';
  c.drawImage(lightPool(enemyColors[map]),x-r,y-r,r*2,r*2);c.restore();
}

// Horizontal trajectory, lob height and weave distinguish a thrown fan,
// a steamed bun, bat flight, ice quill and fire beast. All reach the saved aim.
const flight=[[32,14],[6,0],[66,0],[14,16],[21,22],[34,0],[46,12],[9,0],[16,18],[12,5]];
function projectile(c,map,x,y,tx,ty,f,size,reduced,lob=0,row=1){
  const [arc,sway]=flight[map],d=Math.sign(tx-x)||1;
  const point=u=>{
    const s=Math.sin(pi*u);
    return [x+(tx-x)*u+d*s*sway*.32,y+(ty-y)*u-s*(lob||arc)+s*sway*Math.sin(2*pi*u)];
  };
  const [px,py]=point(f),[lx,ly]=point(f-.024);
  const a=Math.atan2((py-ly)*d,(px-lx)*d);
  if(map===4&&row===1&&atlas.wingbeats){
    flap(c,3,1.92*f,px-d*size*.18,py,size*1.23,d,a*.57,1);
    return;
  }
  const phase=f*(lob&&row===3?2.94:4.91);
  if(!reduced&&f>.12){
    const [bx,by]=point(f-.105);
    stamp(c,map,row,Math.max(0,phase-.46),bx,by,size*.84,size*.78,.21,a,d);
    if(lob)for(let i=0;i<3;i++){
      const age=(f*2.2+i/3)%1;
      const [x,y]=point(Math.max(0,f-.2*age));
      burstArt(c,fragments[map],x+12*Math.sin(i*11)*age,y+21*age*age,size*.39,age,.75);
    }
  }
  // Keep the leading edge aimed along the trajectory throughout the flight.
  const tip=lob?0:([.13,.29,.20,.18,.17,.18,.13,.23,.21,.16][map])*size;
  stamp(c,map,row,phase,px-tip*d*Math.cos(a),py-tip*d*Math.sin(a),size,size,1,a,d);
}

export function foeWindup(c,e,t,reduced){
  const map=e.region,a=e.cast;
  if(!atlas[foeArt(map)])return false;
  const k=unit((t-a.at)/(a.impact-a.at));
  const cos=Math.cos(e.angle),sin=Math.sin(e.angle);
  if(e.kind===1){
    const x=e.x+cos*e.size*.36,y=e.y-e.size*.58+sin*9;
    const f=unit((t-release(e))/(a.impact-release(e))),size=83*(.36+.64*ease(k/.3));
    projectile(c,e.region,x,y,a.x,a.y-24,f,size,reduced);
  }else if(e.kind===0){
    const u=unit((k-.57)/.43),v=ease(u);
    const d=cos<0?-1:1;
    const tilt=e.angle-(d<0?pi:0)-d*(1-v)*1.2;
    stamp(c,map,0,u*2.8,e.x+(a.x-e.x)*v,e.y-24+(a.y-e.y)*v-19*Math.sin(pi*v),109,94,v*.94,tilt,d);
  }else{
    const u=unit((k-.48)/.52);
    const side=cos<0?-1:1,drop=e.region===4||e.region===2;
    const py=drop?-46-76*(1-u*u):10-56*ease(u);
    const tilt=drop?-side*.98*(1-u*u):0;
    stamp(c,map,2,u*u*2.8,a.x-(drop?side*(1-u)*33:0),a.y+py,156,drop?135:31+104*u,ease(u)*.92,tilt,side);
  }
  return true;
}
export function foeStrike(c,f,u,reduced){
  const map=f.region;if(!atlas[foeArt(map)])return false;
  const fall=1-unit((u-.56)/.44),t=2.8+2.2*ease(u*.8),sign=Math.cos(f.dir)<0?-1:1;
  if(!reduced)flash(c,f.region,0,-18,f.size,.51*(1-unit(u*4)));
  const tilt=f.dir-(sign<0?pi:0);
  if(f.kind===0)stamp(c,map,0,t,0,-24,109+18*u,94+12*u,fall,tilt+sign*.14*u,sign);
  else if(f.kind===1){
    // Break the missile into a short radial spray at its actual contact point.
    burstArt(c,fragments[f.region],0,-24,109,u);
    if(!reduced)for(let i=0;i<3;i++){
      const a=i*pi*2/3+f.dir+.6,v=unit((u-i*.037)*1.13),d=ease(v)*f.size*.73;
      burstArt(c,fragments[f.region],Math.cos(a)*d,-24+Math.sin(a)*d+v*v*18,42,v,.78);
    }
  }else{
    stamp(c,map,2,t,0,-47-6*u,156+8*u,135+16*u,fall,0,sign);
    if(!reduced)scatter(c,fragments[f.region],148,u);
  }
  return true;
}

// The wind-up and follow-through are two parts of one flipbook. Frame 3
// is the strike. We render it at the damage instant even on a slow device.
export function keeperStrike(c,z,t,reduced){
  const {keeper:a,style,x,y,ex,dir,row,r}=z;
  if(t<z.at)return;
  const map=a.map;if(!atlas[foeArt(map)])return;
  const k=unit((t-z.at)/(z.impact-z.at)),dt=t-z.impact,u=unit(dt/z.duration);
  const fade=1-unit((u-.62)/.38);
  const side=r*(row===3?3.52:3.04);
  const scale=row===3?1:.9;
  const spin=style==='spin',drop=style==='drop',jump=style==='dive';
  const rise=style==='rise'||style==='pool';
  if(style==='dash'||style==='stream'){
    const length=Math.abs(ex-x);
    if(!z.hit){
      const f=unit((t-z.impact+.22)/.22),w=75+48*k;
      const px=style==='dash'?z.boss.x:x,py=style==='dash'?z.boss.y:y;
      stamp(c,map,row,.23+2.35*f,px+dir*(18+f*22),py-40,w,w,.2+.77*k,0,dir);
      return;
    }
    // Overlap short, staggered echoes along the full damage line. A single
    // stretched cell turns the leading edge into a blur on a long dash.
    const travel=ease(u*1.55),f=3+2*unit(u*1.2);
    const at=unit((a.x-x)/(ex-x||1)),front=at+(1-at)*travel;
    const dash=style==='dash',lean=dash?dir*(a.move ? .16 : -.16):0;
    const span=length+2*r+46,n=Math.max(1,Math.ceil(span/180));
    const w=span/(1+.68*(n-1));
    for(let j=0;j<n;j++){
      const dx=(j-(n-1)*.5)*w*.68;
      stamp(c,map,row,f+.18*(n-1-j),(x+ex)*.5+dx*dir,y-32,w,102+28*u,fade*(.73-.32*travel),lean,dir);
    }
    stamp(c,map,row,f,x+(ex-x)*front,y-37-18*Math.sin(pi*travel),150,126,fade,.8*lean,dir);
    return;
  }
  if(!z.hit){
    if(style==='shot'||style==='lob'){
      if(t<z.launch)return;
      const f=z.launch==null?unit((k-.15)/.85):unit((t-z.launch)/(z.impact-z.launch));
      const py=z.launch==null?z.oy-54:z.oy;
      const grow=z.launch==null?k/.19:f/.22;
      projectile(c,a.map,z.ox,py,x,y-25,f,(style==='lob'?118:99)*(.4+.6*ease(grow)),reduced,style==='lob'?109:0,row);
    }else if(style==='rain'){
      const v=1-k*k;
      stamp(c,map,1,k*4,x-74*dir*v,y-27-205*v,114,114,unit(k*4),Math.atan2(205,dir*74));
    }else if(drop||jump){
      const v=1-k*k;
      const cx=jump?z.boss.x:x,cy=jump?z.boss.y-(a.air||0)-35:y-43-192*v;
      const w=side*(jump?.42+.39*k:.77);
      if(!reduced&&jump&&a.map===4&&atlas.wingbeats){
        for(const d of [-1,1])flap(c,1,k*1.7,cx+d*58*(1-k*k),cy-46,125,dir,.95*k,.85);
      }
      if(!reduced&&jump&&a.map===7&&atlas['gate-beasts']){
        cel(c,'gate-beasts',2,Math.min(3,Math.floor(k*3.45)),cx,cy,183,dir,(k-.52)*1.2,ease(k*4));
        return;
      }
      stamp(c,map,row,jump?2.82*k:1.9*k,cx,cy,w,w,unit(k*4)*(jump?.62:1),dir*v*.23,dir);
    }else if(style==='bolt'){
      const h=side*(1.2+1.04*k);
      if(!hd(c,'bolt',.29*k,x,y-h*.46-104*(1-k),side*.85,h,k*k)){
        if(k>.44&&!reduced)storm(c,1,x,y-31-(1-k)*130,235,153,(k-.44)*1.11,k*.86);
        stamp(c,map,row,2*k*k,x,y-h*.43-104*(1-k),side*(.48+.24*k),h,k*k,0,dir);
      }
    }else{
      const v=unit((k-.24)/.76),w=side*(.62+.33*ease(v)),h=w*(rise?.45+.55*v:1);
      if(!reduced&&v>0){
        c.save();c.translate(x,y-24);
        if(spin)cutMotion(c,0,w*1.13,v,enemyColors[a.map],dir<0);
        else for(const d of [-1,1]){
          const offset=side*(.42-.31*v);
          stamp(c,map,row,4.9-2.7*v,d*offset,-41*Math.sin(pi*v),side*.35,side*.39,.78*Math.sin(pi*v),-.28*d,d);
        }
        c.restore();
      }
      stamp(c,map,row,2.76*v,x,y-h*(row===2?.38:.28),w,h,.79*ease(v),0,dir);
    }
    return;
  }
  const frame=3+2*unit((u-.06)/.83);
  if(!reduced)flash(c,a.map,x,y-20,r*1.4,.67*(1-unit(u*4)));
  if(!reduced){
    c.save();c.translate(x,y-23);
    scatter(c,fragments[a.map],side*1.18,u);
    if(spin)cutMotion(c,0,side*1.08,u,enemyColors[a.map],dir>0);
    c.restore();
  }
  if(style==='shot'||style==='rain'){
    stamp(c,map,row,4+u,x,y-25,108,108,1-unit(u*2.3),style==='rain'?pi*.5:0,dir);
    stamp(c,map,0,frame,x,y-25,side,side*.83,fade,dir*(u-.4)*.9,dir);
    return;
  }
  const w=side*(1+.09*ease(u)),h=style==='bolt'?side*(2.13-.54*u):w*scale;
  if(style==='bolt'&&hd(c,'bolt',.29+.71*u,x,y-h*.44,w,h,fade)){
    stamp(c,map,row,frame,x,y-w*.29,w,w*.74,fade,0,dir);
    return;
  }
  const anchor=style==='bolt'?.395:row===2?.355:.265;
  stamp(c,map,row,frame,x,y-h*anchor,w,h,fade,0,dir);
  if(!reduced&&row===3&&style!=='bolt'){
    for(const sign of [-1,1]){
      const age=unit((u-(sign===dir?.09:0))*1.1),d=r*(.35+.86*ease(age));
      burstArt(c,fragments[a.map],x+sign*d,y-24-r*.61*Math.sin(pi*age),side*.5,age,.86);
    }
  }
}

// Bring the player back through the foreground only where a large incoming
// effect covers the body. The original pose stays in sync with recoil and mounts.
export function heroVisibility(g){
  const t=g.time,h=g.hero;
  let strength=0;
  function cover(x,y,r,opacity){
    if(opacity<=0||Math.abs(h.x-x)>r+33||Math.abs(h.y-y)>r+33)return;
    const w=unit((r+33-Math.hypot(h.x-x,h.y-y))/47);
    strength=Math.max(strength,w*opacity);
  }
  if(g.lane)for(const z of g.lane.hazards){
    if(!(z.keeper||z.raider)||t<z.at)continue;
    const k=unit((t-z.at)/(z.impact-z.at)),u=unit((t-z.impact)/z.duration);
    const x=Math.min(Math.max(z.x,z.ex),Math.max(Math.min(z.x,z.ex),h.x));
    cover(x,z.y,z.r*1.26,unit((k-.59)/.38)*(1-unit((u-.63)/.37)));
  }
  for(const f of g.fx)if(f.type==='danger'&&(f.region!=null||f.raider?.kind==='mine')&&f.kind!==1){
    cover(f.x,f.y,f.size,(f.kind===2?.86:.52)*(1-unit(((t-f.at)/f.duration-.42)/.48)));
  }
  return strength*.68;
}
