import {atlas,shadow} from './actors.js';
import {arenaReady} from './arena.js';

const tau=2*Math.PI;
export function arenaView(g,w,h,shake){
  const portrait=h>w;
  const vw=portrait?Math.max(572,w/h*826):Math.max(966,w/h*596),vh=vw*h/w;
  return {vw,vh,x:g.arena.x-(portrait?.5:.46)*vw+shake*Math.sin(g.time*164),
    y:g.arena.y-(portrait?.461:.535)*vh+shake*Math.cos(g.time*157)};
}
export function court(c,g,x,y,vw,vh){
  const a=g.arena,dx=a.x-x,dy=a.y-y;
  const pic=a.chase||a.mine?atlas.expeditions:atlas.arenas,half=pic.width/2;
  const left=a.vault||a.chase;
  const w=vw*(vw>vh?1.08:1)+20,h=Math.max(2*dy,2*(vh-dy),Math.min(w*2,1000))+12;
  c.drawImage(pic,(left?0:half)+3,1,half-6,pic.height-2,dx-w/2,dy-h/2,w,h);
  const shade=c.createLinearGradient(0,0,0,vh);
  shade.addColorStop(0,'#150b2844');shade.addColorStop(.29,'#42173200');
  shade.addColorStop(.63,'#43161700');shade.addColorStop(1,'#210f27a1');
  c.fillStyle=shade;c.fillRect(0,0,vw,vh);
  const z=a.rock;
  if(z&&!z.done){
    const k=(g.time-z.at)/(z.impact-z.at);
    const glow=c.createRadialGradient(0,0,0,0,0,z.r);
    glow.addColorStop(0,'#380a14ed');glow.addColorStop(.65,'#8315209c');glow.addColorStop(1,'#ff611100');
    c.save();c.translate(z.x-x,z.y-y);c.fillStyle=glow;
    c.fillRect(-z.r,-z.r,z.r*2,z.r*2);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);c.fillStyle=i%2?'#ff602e':'#ffe88c';
      c.beginPath();c.moveTo(0,71-59*k);c.lineTo(4,81-59*k);c.lineTo(-4,81-59*k);c.fill();
    }
    c.restore();
  }
}
export function expeditionItem(c,index,x,y,size){
  const pic=atlas['expedition-items'],cell=pic.width/2;
  c.drawImage(pic,index%2*cell+2,(index>>1)*cell+2,cell-4,cell-4,x-size/2,y-size/2,size,size);
}
export function deposit(c,e,t){
  const hit=Math.max(0,(e.hurt-t)/.088),size=e.size*(.82+.21*e.hp/e.max);
  shadow(c,e.x,e.y,39);
  c.save();c.translate(e.x,e.y-size*.42);
  c.rotate(Math.sin(13*hit)*.065);
  expeditionItem(c,0,0,0,size);
  if(hit){
    c.globalAlpha=hit*.76;c.globalCompositeOperation='lighter';
    expeditionItem(c,0,0,0,size);
  }
  c.restore();
  glint(c,e.x-11,e.y-size*.55,10,.46+.43*Math.sin(t*4+e.x));
}
function mineFx(c,g,decal){
  const {rock:z,shards=[]}=g.arena,t=g.time;
  for(const s of shards){
    const k=(t-s.at)/.53;
    if(k<1)decal(c,s.x,s.y-24,147,138,'arena-arts',4,3,k*3.7,1-k);
  }
  if(!z)return;
  const k=z.done?(t-z.done)/.54:(t-z.at)/(z.impact-z.at);
  if(!z.done){
    const dy=37+(g.reducedMotion?78:368*(1-k*k));
    c.save();c.translate(z.x,z.y-dy);c.rotate(g.reducedMotion?0:k*2);
    expeditionItem(c,1,0,0,55+36*k);c.restore();
    for(let i=-2;i<=2;i++)glint(c,z.x+16*i,z.y-dy-50-(t*174+i*i*33)%47,6,.85);
  }else if(k<1){
    if(z.smashed){
      const y=z.y-41;
      c.save();c.translate(z.x,y);c.rotate(.85-1.62*(1-k)**4);
      c.globalAlpha=Math.min(1,(1-k)*2);
      expeditionItem(c,3,-25,-29,133);c.restore();
      decal(c,z.x,y,215,215,'arena-arts',4,3,k*3.9,1-k);
      for(const e of g.mobs)for(let j=0;j<5;j++){
        const u=Math.max(0,Math.min(1,2*k-j*.075));
        glint(c,z.x+(e.x-z.x)*u,y+(e.y-38-y)*u-37*Math.sin(Math.PI*u),12-j,1-k);
      }
    }
    for(let i=0;i<9;i++){
      const d=i*tau/9,r=(55+17*(i%3))*Math.sqrt(k);
      c.save();c.globalAlpha=1-k;
      expeditionItem(c,1,z.x+r*Math.cos(d),z.y+r*.63*Math.sin(d)-68*Math.sin(k*Math.PI),21-k*9);
      c.restore();
    }
  }
}
function ropeFx(c,g,decal){
  const e=g.arena.target,h=g.hero,t=g.time;
  if(e.hp<=0)return;
  if(e.flight){
    const k=Math.min(1,Math.max(0,(t-e.flight.at+.58)/.58));
    for(let i=1;i<5;i++){
      const u=i*.17;
      glint(c,e.x+(e.flight.x-e.x)*u,e.y+(e.flight.y-e.y)*u,6,k*(1-u));
    }
  }
  if(!(e.bound>t))return;
  const age=t-e.boundAt,k=Math.min(1,age/.17),x=e.x,y=e.y-e.size*.37;
  c.save();c.lineCap='round';
  if(age<.45){
    c.globalAlpha=Math.min(1,(.45-age)*5);
    c.beginPath();c.moveTo(h.x,h.y-32);
    c.quadraticCurveTo((x+h.x)/2,(y+h.y)/2+17,x,y);
    c.strokeStyle='#914221';c.lineWidth=6;c.stroke();
    c.strokeStyle='#fff38a';c.lineWidth=3;c.stroke();
    decal(c,x,y,120,120,'arena-arts',4,0,age*8,.63*(1-age/.45));
  }
  for(let i=-1;i<2;i++){
    c.beginPath();c.ellipse(x,y+i*8,53-27*k,11,i*.23,0,Math.PI);
    c.strokeStyle='#a64b29';c.lineWidth=6;c.stroke();c.strokeStyle='#ffe474';c.lineWidth=3;c.stroke();
  }
  expeditionItem(c,2,x+19,y+9,39);
  c.restore();
}
function glint(c,x,y,r,alpha){
  c.save();c.translate(x,y);c.globalAlpha=alpha;c.fillStyle='#fffbd6';
  c.beginPath();c.moveTo(0,-r);c.lineTo(r*.18,-r*.16);c.lineTo(r*.78,0);
  c.lineTo(r*.18,r*.14);c.lineTo(0,r);c.lineTo(-r*.18,r*.14);c.lineTo(-r*.78,0);c.lineTo(-r*.18,-r*.16);
  c.fill();c.restore();
}
export function treasure(c,g){
  const v=g.arena.vault,t=g.time,part=atlas.objects.width/4;
  const hurt=Math.max(0,(v.hurt-t)/.22),now=g.reducedMotion?0:t;
  c.save();c.translate(v.x,v.y);
  shadow(c,0,0,49);
  c.translate(3*hurt*Math.sin(now*67),-4*hurt);
  c.drawImage(atlas.objects,part*2+4,part+4,part-8,part-8,-52,-82,104,104);
  if(hurt){
    c.globalCompositeOperation='lighter';c.globalAlpha=hurt*.68;
    c.drawImage(atlas.objects,part*2+4,part+4,part-8,part-8,-52,-82,104,104);
  }
  c.restore();
  for(let i=0;i<5;i++){
    const k=(i*.383+now*.8)%1;
    glint(c,v.x+[-26,34,14,-10,39][i],v.y-48-k*41,5+i,Math.sin(k*Math.PI));
  }
}
export function arenaFlare(c,g,decal,line,lettering){
  const a=g.arena,t=g.time,v=a.vault;
  c.save();
  if(a.chase)ropeFx(c,g,decal);
  else if(a.mine){
    mineFx(c,g,decal);
    for(const e of g.mobs)if(e.hp>0&&e.hp<e.max)line(c,e.x,e.y-e.size-4,62,5,e.hp/e.max,'#6eeeff');
  }
  else if(v){
    line(c,v.x,v.y-78,85,7,v.hp/v.max,v.hp>v.max*.3?'#ffca32':'#fa4242');
    const u=(t-a.ring)/.71;
    if(u>=0&&u<1){
      const size=130+474*(1-(1-u)**3),bell=139+48*Math.sin(Math.PI*u);
      c.save();c.translate(v.x,v.y-12);c.scale(1,.78);c.rotate(u*1.45);
      decal(c,0,0,size,size,'arena-arts',4,1,Math.min(3,u*4.2+.48),Math.min(1,(1-u)*3.6));
      c.restore();
      decal(c,v.x,v.y-bell*.39,bell,bell,'arena-arts',4,0,Math.min(3,u*3.5+.33),Math.min(1,(1-u)*4));
      for(let i=0;i<16;i++){
        const dir=i*tau/16+u*.16;
        glint(c,v.x+size*.42*Math.cos(dir),v.y+size*.34*Math.sin(dir)-13,13,1-u);
      }
    }
  }else{
    const e=g.boss,h=g.hero;
    if(arenaReady(g)){
      const f=(t-e.cast.parry)/(e.cast.impact-e.cast.parry);
      const size=135+24*f;
      decal(c,h.x,h.y-38,size,size,'arena-arts',4,2,.6+f*1.4,.77);
    }
    if(a.broken>t){
      const u=(t-a.counterAt)/.53;
      if(u<1){
        decal(c,h.x,h.y-38,164+96*u,164+96*u,'arena-arts',4,2,2+u*5,Math.max(0,.83-1.5*u));
        c.save();c.translate(h.x,h.y-37);
        c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
        const len=Math.hypot(e.x-h.x,e.y-h.y);
        decal(c,len*.5,-5,len+125,124,'forces',4,2,3*u,.6*(1-u));
        c.restore();
        decal(c,e.x,e.y-41,215+60*u,215+60*u,'arena-arts',4,3,4.3*u,Math.min(1,(1-u)*3));
      }
      if(e.hp>0){
        for(let i=0;i<3;i++){
          const k=t*6+i*tau/3;
          glint(c,e.x+32*Math.cos(k),e.y-e.size-13+9*Math.sin(k),10,.95);
        }
        lettering(c,'무방비',e.x,e.y-e.size-46,20,'#fff7a3');
      }
    }
  }
  c.restore();
}
