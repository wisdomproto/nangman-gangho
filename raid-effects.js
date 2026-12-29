import {hd,hdRow} from './hd-effects.js';
import {atlas} from './actors.js';
import {release} from './foes.js';
import {stamp} from './foe-effects.js';
import {petals} from './flow-art.js';
import {jadeBird,streamers} from './spirit-flight.js';
import {cutMotion} from './technique-effects.js';
import {burstArt,scatter,storm} from './impact-art.js';

const unit=n=>Math.max(0,Math.min(1,n));
const ease=n=>1-(1-unit(n))**3;
const pi=Math.PI;

// The first three cels form the weapon. The last three begin exactly
// on the damage tick, even if the attacker has moved in the meantime.
function flight(c,raider,ox,oy,x,y,u,size,arc,curve,spin,reduced){
  const img=atlas[raider.art],dx=x-ox,dy=y-oy,d=dx<0?-1:1;
  function trace(k,alpha){
    const s=Math.sin(k*pi),cos=Math.cos(k*pi);
    const px=ox+dx*k,py=oy+dy*k-s*(arc+curve*cos);
    const tilt=Math.atan2(d*(dy-pi*(arc*cos+curve*Math.cos(2*pi*k))),Math.max(1,Math.abs(dx)));
    const w=size*(.68+.32*ease(k*2));
    // Coins turn edge-on. The point of a dart stays on the tangent of its path.
    const coin=raider.kind!=='chase'&&spin&&!reduced;
    const profile=coin?.32+.68*Math.abs(Math.cos(k*spin)):1;
    stamp(c,img,raider.row,2*k,px,py,w*profile,w,alpha,reduced?0:tilt,d);
    if(!reduced&&alpha===1&&spin)burstArt(c,coin?'gold':'violet',px-d*w*.32,py,w*.64,k*3%1,.72);
  }
  if(!reduced&&u>.13)trace(u-.085,.24);
  trace(u,1);
}

export function vaultWind(c,e,t,reduced){
  const a=e.cast,raider=e.raider,{row}=raider,img=atlas[raider.art];
  const d=Math.cos(e.angle)<0?-1:1;
  const tilt=e.angle-(d<0?pi:0);
  const ox=e.x+Math.cos(e.angle)*e.size*.34,oy=e.y-e.size*.5+Math.sin(e.angle)*10;
  const k=unit((t-a.at)/(a.impact-a.at)),x=a.x,y=a.y-34;
  if(row===1){
    const f=unit((t-release(e))/(a.impact-release(e)));
    if(f>0)flight(c,raider,ox,oy,x,y,f,72,27,0,pi*3,reduced);
    return;
  }
  const v=unit((k-(row===2?.4:.53))/(row===2?.60:.47)),s=ease(v);
  if(!s)return;
  if(row===2){
    const h=78+38*v;
    stamp(c,img,row,v*v*2,x,y-87*(1-v*v),h,h,s,(v-1)*.62*d,d);
  }else{
    const w=row===3?141:88,a=row===3?tilt:tilt+d*(v-1)*1.18;
    stamp(c,img,row,v*2,ox+(x-ox)*s,oy+(y-oy)*s-17*Math.sin(pi*v),w,w,s,a,d);
  }
}

export function raidContact(c,f,u,reduced){
  const {row,art,kind}=f.raider,img=atlas[art];
  const mine=kind==='mine',side=Math.cos(f.dir)<0?-1:1;
  const tilt=mine||row===2?0:f.dir-(side<0?pi:0);
  const w=(mine?f.size*2.73:[94,82,127,153][row])*(1+.14*ease(u));
  const fade=1-unit((u-.61)/.39),frame=3+2*unit((u-.06)/.85);
  stamp(c,img,row,frame,0,mine?-w*.34:-34-u*7,w,w,fade,tilt,side);
  if(!reduced&&(mine||row===2||row===3)){
    c.save();c.translate(0,mine?-28:-34);
    scatter(c,mine?minerals[row]:'gold',w*1.21,u);
    c.restore();
  }
}

// The flash is tied to the contact time, while the falling feathers keep
// moving after the phoenix has disappeared. Each branch has its own path.
function jadeThunder(c,z,k,age,u,reduced){
  const {focus:x,y,dir}=z;
  jadeBird(c,z,k,age,reduced);
  if(!z.hit)return;
  const wide=z.id===4;
  // The same contact as the beak. The white core disappears before the
  // emerald feathers fall. On a sweep the two outer forks strike in turn.
  function fork(px,py,height,width,life,alpha){
    if(life<0||life>=1)return;
    if(!hdRow(c,'volts0',0,life*5,px,py-height*.45,width,height,alpha*unit(6*(1-life))))
      storm(c,0,px,py,height,width,life,alpha);
  }
  fork(x,y-16,291,wide?235:198,age/.315,reduced?.72:1);
  if(wide&&!reduced){
    for(const side of [-1,1]){
      const at=x+side*94,v=age-(side===dir?.026:.052);
      fork(at,y-13,268,128,v/.232,.77);
      burstArt(c,'feather',at,y-25,142,v/.39,.86);
    }
  }
  burstArt(c,'feather',x,y-36,wide?256:228,u,reduced?.68:.96);
}
export function raidStrike(c,z,t,reduced){
  if(t<z.at)return;
  const {raider,dir,x,y,ox,oy}=z,{row}=raider,img=atlas[raider.art];
  const age=t-z.impact,k=unit((t-z.at)/(z.impact-z.at)),u=unit(age/z.duration);
  const frame=3+2*unit((u-.07)/.85),fade=1-unit((u-.64)/.36);
  if(raider.kind==='chase'){
    if(!z.hit){
      if(t<z.release)return;
      const v=unit((t-z.release)/(z.impact-z.release));
      flight(c,raider,ox,oy,x,y-24,v,[85,74,98,96][row],[77,5,24,44][row],
        [0,0,17,-28][row],[0,4*pi,0,2*pi][row],reduced);
    }else{
      const w=z.r*(2.54+.35*ease(u));
      stamp(c,img,row,frame,x,y-27-8*u,w,w,fade,row===3?-.22*dir:0,dir);
    }
    return;
  }

  // Tower masters alternate a centred strike and a transverse sweep.
  const center=z.focus,sweep=z.id===4,wide=sweep?Math.abs(z.ex-x)+z.r*2:z.r*2.45;
  if(row===3)return jadeThunder(c,z,k,age,u,reduced);
  if(!z.hit){
    const v=unit((k-.22)/.78),w=wide*(.7+.14*ease(v));
    if(row===0){
      const fall=1-v**3;
      const h=w*(sweep?.75:1);
      const tilt=dir*.42*fall*Math.cos(pi*v);
      const top=y-h*.37-112*fall;
      if(!reduced)for(const side of [-1,1]){
        const spin=v*6+side*pi*.5;
        const dist=(sweep?98:68)*fall;
        stamp(c,img,row,v,center+Math.sin(spin)*dist,top+Math.cos(spin)*dist*.36,w*.56,h*.56,.79*Math.sin(pi*v),-tilt,side);
      }
      stamp(c,img,row,2*v**4,center,y-h*.37-112*fall,w,h,.94*ease(v*3),tilt,dir);
    }else{
      const fan=row===1,f=unit((v-.24)/.76)**(fan?1.25:2.45),h=w*(sweep?.72:1);
      const path=q=>({x:ox+(center-ox)*q,y:oy+(y-h*.27-oy)*q-(fan?70:19)*Math.sin(pi*q)});
      const {x:px,y:py}=path(f);
      if(!reduced){
        streamers(c,path,f,.45,raider.color,11,ease(v*3));
        c.save();c.translate(px,py);
        if(fan)petals(c,0,0,w*1.27,v);
        else for(let j=0;j<9;j++){
          const q=(j/9+v*1.42)%1,a=j*2*pi/9+v*3.7;
          const bx=Math.cos(a)*w*(.3+.19*q),by=Math.sin(a)*h*.27;
          burstArt(c,'gold',bx,by,33+12*Math.sin(a),q,Math.sin(pi*v));
        }
        c.restore();
      }
      stamp(c,img,row,2.45*v,px,py,w,h,.94*ease(v*3),dir*(f-1)*(fan?.24:.53),dir);
    }
    return;
  }
  const w=wide*(1+.12*ease(u)),h=sweep?w*.65:w;
  if(row!==0||!hd(c,'icebreak',(.16+.81*u)*.875,center,y-h*.36,w,h,fade))
    stamp(c,img,row,frame,center,y-h*(row===0?.36:.27),w,h,fade,0,dir);
  if(!reduced){
    c.save();c.translate(center,y-29);
    if(row===2)cutMotion(c,0,w,u,raider.color);
    else scatter(c,row===0?'ice':'plum',w*1.26,u);
    c.restore();
  }
  if(sweep){
    for(const side of [-1,1]){
      const width=119+24*u;
      stamp(c,img,row,frame,center+side*(85+29*ease(u)),y-32,width,width,fade*.88,side*.22,side);
    }
  }
}

const minerals=['ice','violet','fire','gold'];
export function fallingOre(c,g,z){
  const k=unit((g.time-z.at)/(z.impact-z.at)),img=atlas[z.raider.art];
  const source=z.source,cast=unit(k*4);
  if(source.hp>0){
    const w=83+30*k;
    stamp(c,img,z.raider.row,1+3*k,source.x,source.y-57-10*k,w,w,cast*(1-k)*.61);
  }
  const high=g.showcase?132:281,side=source.x>z.x?1:-1;
  const {row,color}=z.raider,w=137+15*k;
  const path=v=>({x:z.x+side*((1-v*v)*high*.44+16*Math.sin(v*pi)),
    y:z.y-38-high*(1-v*v)});
  const {x,y}=g.reducedMotion?{x:z.x,y:z.y-71}:path(k);
  if(!g.reducedMotion){
    streamers(c,path,k,.31,color,17,cast);
    // Small chips break free, tumble and lag behind the heavier core.
    for(let j=0;j<5;j++){
      const u=(k*2+j*.2)%1,angle=j*2.4+u*1.25;
      const dist=20+u*(row===3?64:44),h=(1-u)*39;
      const dx=Math.cos(angle)*dist,dy=Math.sin(angle)*dist*.56-55*u;
      stamp(c,img,row,2.04+2.94*u,x+dx,y+dy,h,h,cast*Math.sin(pi*u),angle,side);
    }
    if(row===1)storm(c,1,x+side*29*Math.sin(pi*k*3),y+67,148,91,k*3%1);
  }
  stamp(c,img,row,k*2.39,x,y,w,w,cast,g.reducedMotion?0:side*.32*(k-1),side);
}

export function brokenOre(c,raider,x,y,u,size,reduced){
  const w=size*(1+u*.23);
  stamp(c,atlas[raider.art],raider.row,3+2*unit(u*1.22),x,y-w*.34,w,w,1-unit((u-.42)/.58));
  if(!reduced){
    c.save();c.translate(x,y-29);scatter(c,minerals[raider.row],size*1.49,u);c.restore();
  }
}
