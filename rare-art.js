import {atlas} from './actors.js';
import {rareHeading,rareFrame,canRiposte,fan,coinFlight,coinReach,lungeTime} from './rare-events.js';
import {burstArt,scatter,slashArt,rakingCut} from './impact-art.js';

const tau=Math.PI*2;
const unit=x=>Math.min(1,Math.max(0,x));
const ink={gold:'gold',chest:'fire',mask:'violet'};
export function rareSprite(c,e,size,t,dead){
  const sheet=atlas['rare-'+e.guest];
  if(!sheet)return;
  const {row,flip}=rareHeading(e.angle);
  const w=sheet.width/12,h=sheet.height/5;
  const frame=dead&&row===0?11:rareFrame(e,t,dead);
  const s=size*[1.23,1.31,1.15][e.rare.index];
  c.save();
  if(flip)c.scale(-1,1);
  c.imageSmoothingQuality='medium';
  c.drawImage(sheet,frame*w+1,row*h+1,w-2,h-2,-s*.5,-s*.949,s,s);
  c.restore();
}

function lane(c,length,r,p,tint){
  const fade=c.createLinearGradient(0,0,length,0);
  fade.addColorStop(0,'#82174012');
  fade.addColorStop(.37,'#b410386a');fade.addColorStop(.89,'#9f0c3382');
  fade.addColorStop(1,'#c92d3a00');
  c.fillStyle=fade;c.fillRect(0,-r,length,2*r);
  c.fillStyle=tint;
  for(const sign of [-1,1]){
    c.beginPath();c.moveTo(0,sign*r);c.lineTo(length*.85,sign*(r-2));c.lineTo(length,sign*r);c.fill();
  }
  c.save();c.translate(length*(.22+.7*p),0);c.lineWidth=3;c.strokeStyle='#ffefaf';
  c.beginPath();c.moveTo(-8,-r*.64);c.lineTo(4,0);c.lineTo(-8,r*.64);c.stroke();
  c.restore();
}
export function rareWarning(c,w,t){
  if(w.fired)return;
  const p=unit((t-w.at)/(w.impact-w.at));
  c.save();
  c.globalAlpha*=.38+.62*unit(6*p);
  if(w.kind==='chest'){
    c.translate(w.x,w.y);
    const shadow=c.createRadialGradient(0,0,0,0,0,w.r);
    shadow.addColorStop(0,'#a52c1908');shadow.addColorStop(.76,'#a3282670');shadow.addColorStop(1,'#d5341700');
    c.fillStyle=shadow;c.fillRect(-w.r,-w.r,2*w.r,2*w.r);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      c.strokeStyle='#a9361b';c.lineWidth=5;
      c.beginPath();c.moveTo(w.r-8,-27);c.lineTo(w.r,0);c.lineTo(w.r-8,27);c.stroke();
      c.lineWidth=2.7;c.strokeStyle='#ffe49c';c.stroke();
      c.fillStyle='#fff292';
      const d=w.r*(1-.64*p);
      c.beginPath();c.moveTo(d,0);c.lineTo(d+9,-5);c.lineTo(d+9,5);c.fill();
    }
  }else{
    c.translate(w.from.x,w.from.y);c.rotate(w.dir);
    if(w.kind==='gold'){
      for(const a of fan){
        c.save();c.rotate(a);lane(c,coinReach,w.r,p,'#ffda56');c.restore();
      }
    }else lane(c,Math.hypot(w.x-w.from.x,w.y-w.from.y),w.r,p,'#ff98ee');
  }
  c.restore();
}
export function rareSignal(c,v,t,lettering,reduced){
  const e=v.troops[0];
  if(v.result||!e||e.hp<=0)return;
  const open=canRiposte(e,t),stun=e.stagger>t;
  if(!open&&!stun)return;
  c.save();c.translate(e.x,e.y-e.size-29-(e.lift||0));
  const k=open&&!reduced?1+.046*Math.sin(17*t):1;
  c.scale(k,k);
  c.fillStyle=open?'#971936':'#174454';c.strokeStyle=open?'#ffe19c':'#6cfbeb';c.lineWidth=2;
  c.beginPath();c.roundRect(-44,-18,88,29,14);c.fill();c.stroke();
  lettering(c,open?'반격!':'무력화',0,5,21,open?'#ffffd3':'#98fffa','#451124');
  if(open){
    const p=unit((e.tell.impact-t)/(e.rare.wind-.15));
    c.fillStyle='#602113';c.fillRect(-34,11,68,5);
    c.fillStyle='#ffcd52';c.fillRect(-34,11,68*p,4);
  }
  c.restore();
}
function throwFan(c,w,t,coin){
  const u=t/coinFlight;
  for(const a of fan){
    const d=w.dir+a,k=unit(u),dx=Math.cos(d),dy=Math.sin(d);
    c.save();c.translate(dx*k*coinReach,dy*k*coinReach-31+9*k);
    if(u<1){
      // The painted streak runs diagonally up and right in its source tile.
      c.save();c.rotate(d);c.translate(-Math.min(34,k*coinReach*.48),0);c.scale(1,.44);c.rotate(Math.PI/4);
      rakingCut(c,104,.18+.54*u,'#ffb222');c.restore();
      const r=13.5+2.5*k;
      c.rotate(d+k*4);c.scale(.27+.73*Math.abs(Math.cos(u*tau*2)),1);
      c.drawImage(coin,-r,-r,r*2,r*2);
    }else burstArt(c,'gold',0,0,74,(t-coinFlight)/.20);
    c.restore();
  }
}
export function rareFx(c,f,u,coin){
  if(f.type==='rareBreak'){
    burstArt(c,'jade',0,-47,213,u);
    c.rotate(f.dir);slashArt(c,195,u,'#95ffdc');
  }else if(f.type==='rarePrize'){
    const kind=ink[f.kind];
    burstArt(c,'gold',0,-46,221,u);
    for(let j=0;j<7;j++){
      const p=(u-j*.025)/.85;
      if(p<=0||p>=1)continue;
      const a=j*tau/7,r=28+p*82;
      burstArt(c,kind,r*Math.cos(a),r*Math.sin(a)*.54-33-74*Math.sin(p*Math.PI),66,p);
    }
  }else if(f.kind==='gold'){
    throwFan(c,f.w,u*f.duration,coin);
  }else if(f.kind==='chest'){
    burstArt(c,'fire',0,-8,258,u);
    scatter(c,'gold',301,u);
    for(let i=0;i<7;i++){
      c.rotate(tau/7);
      burstArt(c,i%2?'fire':'gold',f.w.r*unit(u*3.6),0,112,(u-.04*(i%3))/.91,.84);
    }
  }else{
    const p=unit(u*f.duration/lungeTime);
    c.translate((f.w.x-f.x)*p,(f.w.y-f.y)*p-33);c.rotate(f.dir);
    const n=Math.hypot(f.w.x-f.x,f.w.y-f.y);
    c.save();c.translate(-p*n*.51,0);c.scale(1,.59);c.rotate(Math.PI/4);
    rakingCut(c,Math.max(108,n*p*1.18),u*1.44,'#d054ff');c.restore();
    for(const sign of [-1,1]){
      c.save();c.rotate(.67*sign);c.scale(1,sign);
      slashArt(c,187,unit((u-(sign+1)*.062)*1.18),sign===1?'#fe5774':'#d572ff');
      c.restore();
    }
    burstArt(c,'violet',0,0,172,(u-.26)*1.37);
  }
}
