import {hd} from './hd-effects.js';
import {atlas} from './actors.js';
import {trackDragon} from './dragon-rig.js';
import {drawDragon} from './dragon.js';
import {burstArt,scatter,slashArt,rakingCut} from './impact-art.js';

const unit=v=>Math.max(0,Math.min(1,v));
const smooth=v=>unit(v)**2*(3-2*unit(v));
const mix=(a,b,k)=>a+(b-a)*k;

// Both arrivals use the homing attack's deadline. The two bodies do not
// inherit its orientation or orbit. A turn by the target cannot flip them.
export function startPair(f,side){
  const first=!f.sequence,final=f.sequence===3;
  const tiger={x:first?f.x:f.x-side*(final?246:194),y:f.y,side};
  const start={x:first?f.x:f.x+side*(final?243:187),y:f.y-(first?54:107),s:0};
  const facing=first?side:-side;
  const dragon={...start,at:f.at,wing:0,travel:0,path:[start],palm:{x:0,y:0},
    start,face:facing>0?-.67:Math.PI+.67,mirror:facing,lift:0};
  f.pair={dragon,tiger,side,first,final,k:0,x:f.aim.x,y:f.aim.y};
}

export function advancePair(f,time,reduced){
  const pair=f.pair,{dragon:d,tiger:t,first,final}=pair;
  // Steer towards a replacement target over the remaining time rather
  // than teleporting the pouncing tiger back to its first crouch.
  const k=Math.max(pair.k,unit((time-f.at)/(f.start+f.flight-f.at)));
  const steer=k===1?1:unit((k-pair.k)*Math.max(15,3/(1-k)));
  pair.x=mix(pair.x,f.aim.x,steer);pair.y=mix(pair.y,f.aim.y,steer);
  const wave=Math.sin(Math.PI*k),power=reduced?.46:1;
  const run=smooth((k-.10)/.90);
  t.pawX=mix(t.x,pair.x,run);
  t.floor=mix(t.y,pair.y,run);
  t.pawY=t.floor-29-power*(8*Math.sin(run*2*Math.PI)**2+48*Math.sin(Math.PI*unit((k-.6)/.4)));
  const q=k*(.77+k*.23),height=first?122:final?164:f.sequence===1?76:127;
  const x=mix(d.start.x,pair.x,q)-d.mirror*wave*27;
  const y=mix(d.start.y,pair.y-36,q)-power*height*wave;
  const dx=x-d.x,dy=y-d.y,angle=Math.atan2(dy,dx)-d.face;
  d.face+=Math.atan2(Math.sin(angle),Math.cos(angle))*unit((k-pair.k)*16);
  d.x=x;d.y=y;d.travel+=Math.hypot(dx,dy);d.progress=k;pair.k=k;
  trackDragon(d,time,reduced);
}

// Share the articulated dragon's 32-link skeleton and biting skull. Apply
// the azure palette to the small body textures once, never on the hot path.
let azure;
function frost(source){
  const img=document.createElement('canvas');img.width=source.width;img.height=source.height;
  const c=img.getContext('2d');c.drawImage(source,0,0);
  const pixels=c.getImageData(0,0,img.width,img.height),p=pixels.data;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    p[i]=b*.88+g*.11;p[i+1]=g*.91+r*.19;p[i+2]=r*1.08;
  }
  c.putImageData(pixels,0,0);return img;
}
export function azureRig(art,sheet){
  if(azure)return azure;
  azure={sheet:frost(sheet),plates:art.plates.map(frost),tuft:frost(art.tuft)};
  return azure;
}

// Register the feet against the ground during stride, then follow the
// extended forepaws through takeoff and contact.
export const pawY=[.69,.69,.69,.68,.64,.53,.60,.65,.66,.66,.66,.59,.54,.52,.61,.52];
export function drawPair(c,f,art,sheet,reduced){
  const {dragon,tiger:t,k,final}=f.pair;
  if(k<=0||!dragon.progress)return;
  const texture=azureRig(art,sheet);
  const fade=unit(k*8);
  c.save();c.translate(-f.x,-f.y);
  // The shoulders, whiskers and tail are drawn in the dragon's local
  // coordinates. It folds down over the enemy while the cat stays low.
  c.save();c.translate(dragon.x,dragon.y);
  if(!reduced){
    c.save();c.rotate(dragon.face);
    burstArt(c,'ice',-48,0,164,k,.75);c.restore();
  }
  drawDragon(c,dragon,dragon.at+(f.start+f.flight-f.at)*k,()=>{},texture,texture.sheet,reduced);
  c.restore();
  const frame=Math.min(15,Math.floor(k*16));
  const img=atlas['tiger-leap'],cell=img.width/4;
  const size=final?206:169;
  c.save();c.translate(t.pawX,t.pawY);c.scale(t.side,1);
  if(!reduced){
    c.save();c.translate(-size*.74,-18);
    scatter(c,'gold',size*1.44,.16+.68*k,.84);c.restore();
  }
  c.globalAlpha=fade;
  c.drawImage(img,frame%4*cell+1,(frame>>2)*cell+1,cell-2,cell-2,
    -size*.89,-size*pawY[frame],size,size);
  c.restore();c.restore();
}

export function twinImpact(c,f,u,reduced){
  const {size,last,side,sequence}=f;
  c.translate(0,-30);c.scale(side,1);
  // Low parallel claw marks meet a descending azure cut on the final pass.
  const high=sequence%2===0;
  if(!reduced){
    if(high||last){
      c.save();c.rotate(1.05);
      if(!hd(c,'azure',u*1.34,0,0,size*.91))slashArt(c,size*.91,u*1.34,'#39cfff');c.restore();
    }
    if((!high||last)&&!hd(c,'claw',u*1.43,0,0,size*.86))rakingCut(c,size*.86,u*1.43,'#ffb52b');
  }
  if(high){
    if(!hd(c,'shatter',u*1.19,0,0,size*.73))burstArt(c,'ice',0,0,size*.73,u*1.19);
  }else{
    burstArt(c,'gold',0,0,size*.36,u*1.35);
    if(reduced)hd(c,'claw',u*1.43,0,0,size*.86);
  }
  if(last){
    if(!hd(c,'shatter',(u-.13)*1.15,0,-14,size*.77,size*.77,.77))
      burstArt(c,'ice',0,-14,size*.77,(u-.13)*1.15,.77);
    if(!reduced&&!atlas['hd-shatter'])scatter(c,'gold',size*1.1,u,.89);
  }
}
