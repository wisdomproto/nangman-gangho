import {atlas,rider,shadow} from './actors.js';

const tau=2*Math.PI;
const unit=x=>Math.max(0,Math.min(x,1));
const smooth=x=>{x=unit(x);return x*x*(3-2*x)};
const gold='#ffe58b';
function label(c,text,y,size,color='#fff7de'){
  c.textAlign='center';c.lineJoin='round';c.font=size+'px Jua,sans-serif';
  c.lineWidth=size*.15;c.strokeStyle='#3e1724';c.strokeText(text,0,y+1);
  c.fillStyle=color;c.fillText(text,0,y);
}
function trail(c,stage,u,width){
  const gap=Math.min(width*.078,57),length=gap*9;
  const head=stage===1?0:stage-2+smooth((u-.09)/.56);
  c.save();c.translate(-length/2,0);
  const band=(end,y,color,h)=>{c.fillStyle=color;c.fillRect(0,y,end,h)};
  band(length,-4,'#301320',9);band(length,-2,'#bb8961',4);
  band(head*gap,-2,'#fff9a7',4);
  for(let i=0;i<10;i++){
    const boss=i===4||i===9,here=stage===i+1;
    const s=here?14:boss?11:6;
    c.save();c.translate(i*gap,0);
    if(here){
      const lift=4*Math.sin(Math.PI*unit((u-.48)/.36));
      c.translate(0,-lift);
      c.shadowColor='#fdbb50';c.shadowBlur=16;
    }
    c.fillStyle=here?'#be3024':i<head?'#ffc247':boss?'#6c2439':'#432232';
    c.strokeStyle=i<=head||here?'#fff09d':'#d69e6a';c.lineWidth=here?3:2;
    c.beginPath();
    if(boss||here){c.rotate(Math.PI/4);c.roundRect(-s,-s,s*2,s*2,3)}
    else c.arc(0,0,s,0,tau);
    c.fill();c.stroke();
    if(here||boss){
      c.rotate(-Math.PI/4);c.shadowBlur=0;
      label(c,''+(i+1),6,here?20:16);
    }
    c.restore();
  }
  c.restore();
}
function flare(c,x,y,r,k){
  if(k<=0)return;
  const flash=c.createRadialGradient(x,y,0,x,y,r);
  flash.addColorStop(0,'#fffef3');flash.addColorStop(.27,'#ffe594dc');flash.addColorStop(1,'#ff9f3d00');
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=k;c.fillStyle=flash;
  c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
// Pan through the actual destination, keeping the runner and the gate's
// threshold in the same scene, even when the phone rotates mid-crossing.
export function drawPassage(canvas,profile,info,progress,reduced,scenery){
  const c=canvas.getContext('2d'),ratio=canvas.width/canvas.height;
  const portrait=ratio<1,w=portrait?600:ratio*580,h=w/ratio;
  const {map,stage,act}=info;
  const u=reduced?.52:progress;
  const run=smooth((u-.025)/.63),walk=smooth((u-.57)/.3),dive=smooth((u-.76)/.24);
  const cx=w/2,ground=h*.623;
  const size=Math.min(w*.67,h*.50,418),gx=cx+Math.min(w*.31,310)*(1-run);
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  c.save();
  c.translate(cx,ground-size*.27);
  c.scale(1+dive*1.36,1+dive*1.36);
  c.translate(-cx,-ground+size*.27);
  scenery(c,{lane:{midY:ground},info},190+run*364,0,w,h);
  // The destination glows through the open arch.
  const glow=smooth((u-.47)/.31);
  flare(c,gx,ground-size*.22,size*.54,.24+.69*glow);
  for(const side of [-1,1]){
    c.save();c.translate(gx+side*size*.315,ground-size*.014);c.scale(size*.19,size*.04);
    const base=c.createRadialGradient(0,0,0,0,0,1);
    base.addColorStop(0,'#280d1db0');base.addColorStop(1,'#280d1d00');
    c.fillStyle=base;c.fillRect(-1,-1,2,2);c.restore();
  }
  c.drawImage(atlas.passgate,gx-size/2,ground-size,size,size);
  const x=cx-(1-run)*Math.min(w*.43,410);
  const y=ground+size*.23*(1-walk)-size*.13*walk;
  const scale=size*(profile.ride===4?.0046:.004)*(1-walk*.56);
  const jump=Math.sin(walk*Math.PI)*size*.076;
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.globalAlpha=1-smooth((u-.77)/.12);
  shadow(c,0,0,37);c.translate(0,-jump);
  const turn=smooth((u-.47)/.17);
  rider(c,profile.skin,profile.ride,u*1.54,-turn*Math.PI*.5,run*2.7+walk*1.25,!reduced);
  c.restore();
  for(let j=0;j<36;j++){
    const k=(u*1.46+j*.317)%1,drift=(j*83.45)%w;
    const px=drift-95*k+43*Math.cos(j*7+k*3);
    const py=h*(1-k);
    c.save();c.globalAlpha=Math.sin(Math.PI*k)*.95;
    c.fillStyle=j%3?'#ffdf6b':map===7?'#ecfeff':'#ff9cb8';
    c.translate(px,py);c.rotate(7*k+j);c.beginPath();c.ellipse(0,0,2+j%3,6+j%4,0,0,tau);c.fill();c.restore();
  }
  for(let i=0;i<22;i++){
    const dir=tau*i/22+u*.35,r=size*(.09+.65*glow)*(i%2?.74:1);
    const spark=Math.sin(Math.PI*glow);
    if(!spark)continue;
    c.save();c.translate(gx+r*Math.cos(dir),ground-size*.24+r*Math.sin(dir));
    c.rotate(dir);c.globalAlpha=spark;
    c.fillStyle='#fffab8';c.beginPath();c.ellipse(0,0,12*spark,2,0,0,tau);c.fill();c.restore();
  }
  c.restore();
  const tint=c.createLinearGradient(0,0,0,h);
  tint.addColorStop(0,'#1a0f2ae0');tint.addColorStop(.35,'#3d102200');
  tint.addColorStop(.64,'#3d102200');tint.addColorStop(1,'#150d23ef');
  c.fillStyle=tint;c.fillRect(0,0,w,h);
  c.save();c.translate(cx,0);c.globalAlpha=1-dive;
  const top=portrait?h*.151:h*.091;
  const special=stage===1?'새 전장':stage===5?'중간 보스':stage===10?'두목전':'관문';
  label(c,'◆   '+special+'   '+(map+1)+'-'+stage+'   ◆',top,26,gold);
  label(c,act.name,top+(portrait?61:55)-12*smooth(u/.26),portrait?46:39);
  c.save();c.translate(0,h*.835);
  trail(c,stage,u,w);c.restore();
  if(stage===5||stage===10)label(c,stage===5?act.mid:act.boss,h*.835+57,27,gold);
  c.restore();
  flare(c,cx,ground-size*.26,w*1.1,.87*dive);
}
