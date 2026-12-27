import {atlas} from './actors.js';

const unit=n=>Math.max(0,Math.min(1,n));
const ease=n=>unit(n)**2*(3-2*unit(n));
const pi=Math.PI;

// One anatomical drawing per instant. The centre of a folded wing is not
// the pivot of the bird. Register the drawings at the breast or the beak.
export function cel(c,key,row,frame,x,y,size,dir,angle,alpha,ax=.5,ay=.5){
  const name=key==='wingbeats'?['crane','raven'][row]:key==='twin-spirits'?['wyrm','tiger'][row-2]:null;
  const spirit=name&&atlas['hd-'+name];
  const img=spirit||atlas[key];
  if(spirit){
    // Lock the birds' breast to the same point throughout the wing cycle.
    if(name==='crane')ay=frame<3?.55:.49;
    if(name==='raven')ay=frame<3?.59:.47;
    row=0;
  }
  if(!img||alpha<=.005)return;
  const step=img.width/(key==='jade-dive'?4:6);
  c.save();c.translate(x,y);c.scale(dir,1);c.rotate(angle);c.globalAlpha*=unit(alpha);
  c.drawImage(img,frame*step+1,row*step+1,step-2,step-2,-size*ax,-size*ay,size,size);
  c.restore();
}
const breast=[
  [.56,.52,.44,.44,.39,.44],[.58,.54,.44,.40,.36,.44],
  [.55,.53,.45,.42,.37,.45],[.66,.59,.51,.44,.41,.51]
];
export function flap(c,row,beats,x,y,size,dir,tilt,alpha){
  const p=beats%1,frame=Math.floor(p*6);
  const lift=Math.sin(2*pi*p-.58);
  cel(c,'wingbeats',row,frame,x,y+size*.037*lift,size,dir,tilt+.046*lift,alpha,.61,breast[row][frame]);
}
export function rushSpirit(c,row,k,x,y,size,dir,tilt,alpha){
  const dragon=row%2===0;
  const frame=Math.min(5,Math.floor(6*unit(k)));
  const lift=Math.sin(pi*k);
  const rise=dragon?.066*Math.sin(3*pi*k):-.18*lift;
  cel(c,'twin-spirits',row,frame,x,y+size*rise,size,dir,tilt+(dragon?-.11*Math.cos(3*pi*k):.18*(2*k-1)),alpha,.54,.5);
}

// Multiple overlapping streams follow the *previous path* of the moving
// spirit. They converge at the current chest and separate as the tail fades.
export function streamers(c,point,k,span,color,width,opacity){
  if(k<.015||opacity<.01)return;
  c.save();
  for(let j=-1;j<=1;j++){
    const n=9;
    c.beginPath();
    for(let edge=1;edge>=-1;edge-=2){
      for(let i=0;i<=n;i++){
        const v=edge>0?i/n:1-i/n,t=Math.max(0,k-span*v);
        const {x,y}=point(t);
        const bend=width*v*Math.sin(t*22+v*3+j*.6);
        const dy=j*(v*width*2.4+bend)+edge*(1-v)*width*(j?.19:.52);
        c.lineTo(x,y+dy);
      }
    }
    c.closePath();c.fillStyle=j===0?color:'#fffbd3';c.globalAlpha=unit(opacity*(j?.79:.6));c.fill();
  }
  c.restore();
}

// Original cel registration in the packed, square tiles. After the turn
// the beak becomes the leading point, rather than the middle of the wings.
const beak=[[.87,.54],[.85,.50],[.85,.38],[.85,.30],
 [.88,.30],[.87,.36],[.88,.38],[.87,.52],
 [.86,.46],[.84,.5],[.86,.74],[.87,.86],
 [.80,.87],[.78,.86],[.67,.85],[.68,.79]];
export function jadeFlight(z,k){
  const {dir,focus:x,y,ox,oy}=z;
  const flap=unit(k/.60),bank=unit((k-.60)/.4);
  const frame=k<.60?Math.floor(flap*8):8+Math.min(7,Math.floor(bank*8));
  const distance=Math.max(66,Math.min(186,Math.abs(x-ox)*.55));
  const start=ox+dir*19;
  // Lift off, bank over the mark and dive. The final point is fixed in
  // world space even when the hero leaves the warning.
  const turn=x-dir*distance*.38;
  const px=start+(turn-start)*ease(flap)+(x-turn)*(1-(1-bank)**2);
  const crest=y-132,py=oy-10+(crest-oy+10)*(1-(1-flap)**2)
    -11*Math.sin(flap*2*pi)-18*Math.sin(pi*bank)+114*bank**2;
  return {x:px,y:py,frame};
}
export function jadeBird(c,z,k,age,reduced){
  const pos=jadeFlight(z,k),i=pos.frame,dir=z.dir;
  const strength=unit(k*10)*unit(1-age/.092);
  if(!strength)return;
  const size=z.id===4?194:177;
  if(!reduced)streamers(c,v=>jadeFlight(z,v),k,.24,'#59ffba',12,strength);
  const [ax,ay]=beak[i];
  const tilt=i<8?-.15*Math.cos(k*7):i<=10?.08:i<14?.13:0;
  cel(c,'jade-dive',i>>2,i%4,pos.x,pos.y,size,dir,tilt,strength,ax,ay);
}
