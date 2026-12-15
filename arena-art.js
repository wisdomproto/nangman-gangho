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
  const pic=atlas.arenas,half=pic.width/2;
  const a=g.arena,dx=a.x-x,dy=a.y-y;
  const gold=!!a.vault;
  const w=vw*(vw>vh?1.08:1)+20,h=Math.max(2*dy,2*(vh-dy),Math.min(w*2,1000))+12;
  c.drawImage(pic,(gold?0:half)+3,1,half-6,pic.height-2,dx-w/2,dy-h/2,w,h);
  const shade=c.createLinearGradient(0,0,0,vh);
  shade.addColorStop(0,'#150b2844');shade.addColorStop(.29,'#42173200');
  shade.addColorStop(.63,'#43161700');shade.addColorStop(1,'#210f27a1');
  c.fillStyle=shade;c.fillRect(0,0,vw,vh);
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
  if(v){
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
